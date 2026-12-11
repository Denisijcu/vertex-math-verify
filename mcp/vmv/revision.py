"""Herramientas para matemáticos: la parte que ninguna máquina puede decidir.

Lean y nanoda comprueban que una prueba es correcta *para el enunciado formal*. Si ese
enunciado dice de verdad lo que promete el artículo lo tiene que juzgar una persona.
Este módulo le facilita ese trabajo:

  inventario(reto)   las definiciones que OpenAI escribió para el reto (las que hay que leer)
                     y los nombres de Mathlib/Lean que usan (revisados por la comunidad)
  revisiones         veredictos humanos: FIEL, MAS_DEBIL o DUDOSO, con nombre y comentario
  informe(reto)      paquete para reproducirlo en otra máquina, sin fiarse de nadie
  prioridades()      dónde hace falta un matemático primero
"""
from __future__ import annotations

import json
import re
import threading
from datetime import datetime
from pathlib import Path

from . import __version__, catalogo, config, verificador

REVISIONES_FILE = config.RESULTS_DIR / "revisiones.json"
VEREDICTOS_HUMANOS = ("FIEL", "MAS_DEBIL", "DUDOSO")
PREGUNTAS = ("hipotesis", "definiciones", "fuerza", "cuantificadores")
RESPUESTAS = ("si", "no", "no_se")
_lock = threading.Lock()

# ---------------------------------------------------------------- inventario de definiciones
_DECL_RE = re.compile(
    r"^(?:@\[[^\]]*\]\s*)?"
    r"(?:(?:noncomputable|private|protected|partial|unsafe|scoped|local)\s+)*"
    r"(def|theorem|lemma|structure|class|inductive|abbrev|instance|axiom|opaque)\b\s*"
    r"([^\s:({\[⦃]*)"
)
_NS_RE = re.compile(r"^namespace\s+(\S+)")
_SECTION_RE = re.compile(r"^(?:noncomputable\s+)?section\b\s*(\S*)")
_END_RE = re.compile(r"^end\b\s*(\S*)")
_IDENT_RE = re.compile(r"(?<![\w.'])([A-Z][A-Za-z0-9_']*(?:\.[A-Za-z_][A-Za-z0-9_']*)*)")
_NO_SON_NOMBRES = {"Type", "Prop", "Sort", "True", "False", "OAI"}

TIPOS = {
    "def": "definicion", "abbrev": "definicion", "opaque": "definicion",
    "structure": "estructura", "class": "clase", "inductive": "inductivo",
    "instance": "instancia", "theorem": "teorema", "lemma": "teorema", "axiom": "axioma",
}


def _bloques(texto: str) -> list[dict]:
    """Parte el archivo del reto en declaraciones de primer nivel, con su espacio de nombres."""
    lineas = texto.splitlines()
    pila: list[tuple[str, str]] = []   # (tipo, nombre) de namespace/section abiertos
    out: list[dict] = []
    doc: list[str] = []
    en_doc = False
    i = 0
    while i < len(lineas):
        ln = lineas[i]
        st = ln.strip()
        if en_doc:
            doc.append(ln)
            if "-/" in ln:
                en_doc = False
            i += 1
            continue
        if ln.startswith("/--"):
            doc = [ln]
            en_doc = "-/" not in ln[3:]
            i += 1
            continue
        if m := _NS_RE.match(ln):
            pila.append(("ns", m.group(1)))
            doc = []
        elif m := _SECTION_RE.match(ln):
            pila.append(("sec", m.group(1)))
            doc = []
        elif (m := _END_RE.match(ln)) and pila:
            pila.pop()
            doc = []
        elif m := _DECL_RE.match(ln):
            tipo, nombre = m.groups()
            j = i + 1
            while j < len(lineas):
                sig = lineas[j]
                if sig and not sig[0].isspace() and not sig.startswith(("|", "deriving", "where", ":=")):
                    break
                j += 1
            fuente = "\n".join(lineas[i:j]).rstrip()
            ns = ".".join(n for t, n in pila if t == "ns" and n)
            if nombre.startswith("_root_."):
                completo = nombre[len("_root_."):]
            elif nombre:
                completo = f"{ns}.{nombre}" if ns else nombre
            else:
                completo = ""
            doc_txt = "\n".join(doc).strip()
            doc_txt = doc_txt.removeprefix("/--").removesuffix("-/").strip()
            out.append({"tipo": TIPOS.get(tipo, tipo), "palabra": tipo, "nombre": completo,
                        "corto": nombre.split(".")[-1] if nombre else "",
                        "doc": doc_txt, "fuente": ("\n".join(doc) + "\n" + fuente).strip() if doc else fuente})
            doc = []
            i = j
            continue
        elif st and not st.startswith("--"):
            doc = []
        i += 1
    return out


def inventario(reto: str) -> dict:
    """Qué hay que leer de un reto. Las definiciones propias son donde se esconde un enunciado
    más débil que el del artículo; lo que viene de Mathlib ya lo revisó la comunidad."""
    cat = catalogo.cargar()
    info = cat["retos"].get(reto)
    if info is None:
        return {"error": f"No existe el reto {reto}"}
    texto = catalogo.enunciado_lean(reto, info)
    decls = _bloques(texto)
    principales = set(info["teoremas"])
    for d in decls:
        d["principal"] = d["nombre"] in principales
    # Las definiciones que aparecen escritas en el enunciado de los teoremas principales van
    # primero: son las que deciden qué se demostró.
    texto_principal = "\n".join(d["fuente"] for d in decls if d["principal"])
    for d in decls:
        partes = d["nombre"].split(".") if d["nombre"] else []
        sufijos = {".".join(partes[i:]) for i in range(len(partes))} - {""}
        d["en_teorema"] = not d["principal"] and any(
            re.search(rf"(?<![\w.']){re.escape(x)}(?![\w'])", texto_principal) for x in sufijos)
    propios = {d["nombre"] for d in decls if d["nombre"]} | {d["corto"] for d in decls if d["corto"]}

    # Nombres de fuera (Mathlib y Lean) que aparecen en el texto. Es una lectura del texto,
    # no de Lean: puede colarse alguno de más (una variable con mayúscula, por ejemplo).
    cuenta: dict[str, int] = {}
    # Nombres ligados en binders ({Space : Type*}, (F : Formula)...) o con `variable`: son
    # variables, no definiciones de Mathlib.
    ligados = {n for grupo in re.findall(r"[({\[⦃]\s*((?:[A-Za-z_][\w']*\s+)*[A-Za-z_][\w']*)\s*:", texto)
               for n in grupo.split()}
    cuerpo = "\n".join(d["fuente"] for d in decls)
    cuerpo = re.sub(r"--[^\n]*|/-.*?-/", " ", cuerpo, flags=re.S)
    for nombre in _IDENT_RE.findall(cuerpo):
        cabeza = nombre.split(".")[0]
        if (nombre in propios or cabeza in propios or cabeza in ligados or nombre in _NO_SON_NOMBRES
                or len(cabeza) == 1 or nombre.startswith("OAI.") or nombre.split(".")[-1] in propios):
            continue
        cuenta[nombre] = cuenta.get(nombre, 0) + 1
    externos = [{"nombre": n, "veces": c,
                 "docs": f"https://leanprover-community.github.io/mathlib4_docs/find/?pattern={n}#doc"}
                for n, c in sorted(cuenta.items(), key=lambda kv: (-kv[1], kv[0]))]

    axiomas = [d for d in decls if d["tipo"] == "axioma"]
    return {
        "reto": reto,
        "origen": info.get("origen", "openai"),
        "familia": _familia_de(cat, reto),
        "teoremas": info["teoremas"],
        "imports": re.findall(r"^\s*import\s+(\S+)", texto, re.M),
        "principales": [d for d in decls if d["principal"]],
        "propias": sorted((d for d in decls if not d["principal"]), key=lambda d: not d["en_teorema"]),
        "externos": externos[:80],
        "axiomas_declarados": [d["nombre"] for d in axiomas],
        "lineas": len(texto.splitlines()),
        "alcance_openai": alcance(cat, reto),
    }


def _familia_de(cat: dict, reto: str) -> dict | None:
    for f in cat["familias"]:
        if reto in f["retos"] or reto in f.get("retos_vmf", []):
            return {"familia": f["familia"], "titulo": f["titulo"], "area": f.get("area", ""),
                    "resumen": f["resumen"], "manuscritos": f["manuscritos"]}
    return None


def alcance(cat: dict, reto: str) -> str:
    """La sección "Scope" de lean/docs/NNN.md: lo que OpenAI dice que formalizó, en sus palabras."""
    fam = _familia_de(cat, reto)
    if not fam or cat["retos"].get(reto, {}).get("origen", "openai") != "openai":
        return ""   # el Scope es de OpenAI; los retos de una fuente extra no lo tienen
    doc = config.DOCS_DIR / f"{fam['familia']}.md"
    if not doc.exists():
        return ""
    m = re.search(r"^## Scope\s*\n(.*?)(?=^## |\Z)", doc.read_text(encoding="utf-8"), re.S | re.M)
    return m.group(1).strip() if m else ""


# ---------------------------------------------------------------- revisiones humanas
def _cargar() -> list[dict]:
    if not REVISIONES_FILE.exists():
        return []
    return json.loads(REVISIONES_FILE.read_text(encoding="utf-8"))


def revisiones(reto: str = "") -> list[dict]:
    return [r for r in _cargar() if not reto or r["reto"] == reto]


def commit_repo(repo: Path | None = None) -> str:
    """Commit de un repo (por defecto el clon de openai/math), leído de .git sin llamar a git."""
    git = (repo or config.REPO) / ".git"
    try:
        head = (git / "HEAD").read_text(encoding="utf-8").strip()
        if not head.startswith("ref:"):
            return head
        ref = head.split(" ", 1)[1]
        f = git / ref
        if f.exists():
            return f.read_text(encoding="utf-8").strip()
        for ln in (git / "packed-refs").read_text(encoding="utf-8").splitlines():
            if ln.endswith(" " + ref):
                return ln.split(" ")[0]
    except OSError:
        pass
    return ""


def guardar_revision(datos: dict) -> dict:
    """Valida y guarda un veredicto humano. Devuelve la revisión guardada o {"error": ...}."""
    cat = catalogo.cargar()
    reto = str(datos.get("reto", ""))
    if reto not in cat["retos"]:
        return {"error": f"No existe el reto {reto}"}
    veredicto = str(datos.get("veredicto", ""))
    if veredicto not in VEREDICTOS_HUMANOS:
        return {"error": "El veredicto tiene que ser FIEL, MAS_DEBIL o DUDOSO"}
    revisor = str(datos.get("revisor", "")).strip()
    if not 2 <= len(revisor) <= 80:
        return {"error": "Falta el nombre de quien revisa (entre 2 y 80 caracteres)"}
    lista = datos.get("lista") or {}
    lista = {p: (lista.get(p) if lista.get(p) in RESPUESTAS else "no_se") for p in PREGUNTAS}
    rev = {
        "id": f"{reto}-{datetime.now().strftime('%Y%m%d-%H%M%S')}",
        "reto": reto,
        "familia": (_familia_de(cat, reto) or {}).get("familia", ""),
        "veredicto": veredicto,
        "lista": lista,
        "revisor": revisor,
        "afiliacion": str(datos.get("afiliacion", "")).strip()[:120],
        "comentario": str(datos.get("comentario", "")).strip()[:4000],
        "idioma": "en" if datos.get("idioma") == "en" else "es",
        "fecha": datetime.now().isoformat(timespec="seconds"),
        "commit_openai_math": commit_repo(),
        "origen": cat["retos"][reto].get("origen", "openai"),
        "commit_origen": commit_repo(config.lean_dir_de(cat["retos"][reto]).parent)
        if cat["retos"][reto].get("origen", "openai") != "openai" else "",
        "version_vmv": __version__,
        "veredicto_maquina": verificador.estado_actual().get(reto, "SIN_VERIFICAR"),
    }
    with _lock:
        todas = _cargar()
        todas.append(rev)
        config.ensure_dirs()
        REVISIONES_FILE.write_text(json.dumps(todas, ensure_ascii=False, indent=2), encoding="utf-8")
    return rev


def resumen_revisiones(reto: str) -> dict:
    rs = revisiones(reto)
    conteo = {v: sum(r["veredicto"] == v for r in rs) for v in VEREDICTOS_HUMANOS}
    return {"total": len(rs), "conteo": conteo, "ultima": rs[-1] if rs else None}


# ---------------------------------------------------------------- informe reproducible
_TXT = {
    "es": {
        "titulo": "Informe reproducible", "familia": "Familia", "maquina": "Lo que comprobaron las máquinas",
        "sin": "Todavía no se ha verificado en esta PC.", "veredicto": "Veredicto", "fecha": "Fecha",
        "axiomas": "Axiomas", "enunciado": "Enunciado igual al oficial", "nucleo": "Segundo verificador (nanoda)",
        "si": "sí", "no": "no", "nonucleo": "no ejecutado (resultado anterior a la v0.4)",
        "versiones": "Versiones exactas", "repetir": "Cómo repetirlo en tu máquina, sin fiarte de nadie",
        "pasos": "Con Lean 4 (elan) instalado; lo más sencillo es Linux, macOS o WSL. En Windows hay dos problemas conocidos: git convierte los finales de línea a CRLF y los parches del lakefile de OpenAI dejan de aplicar (por eso el clon lleva `-c core.autocrlf=false`), y el paquete AINTLIB trae un archivo con `:` en el nombre, que NTFS no admite.",
        "ax": "Comprobar los axiomas (crea este archivo dentro de `lean/` y ejecútalo con `lake env lean Axiomas.lean`):",
        "oficial": "La forma oficial, con el juez de Lean (leanprover/comparator), usa el archivo de configuración que publicó OpenAI:",
        "humano": "Revisiones humanas", "ninguna": "Ninguna todavía.",
        "nota": "Una prueba aceptada por Lean es correcta para el enunciado formal. Si ese enunciado dice lo que promete el artículo lo decide una persona.",
        "alcance": "Lo que OpenAI dice que formalizó", "props": "Definiciones propias del reto",
        "extra": "Este reto no lo publicó OpenAI: lo escribió {o} para una familia que OpenAI no formalizó. Su enunciado necesita, más todavía, la revisión de un matemático.",
        "pasos_extra": "Con Lean 4 (elan) instalado, desde la carpeta `lean` de {o} (misma versión de Lean y Mathlib que openai/math):",
        "ax_extra": "Comprobar los axiomas (crea este archivo dentro de `lean/` y ejecútalo con `lake env lean Axiomas.lean`):",
        "config_extra": "El archivo de configuración del reto, en el mismo formato que los de OpenAI:",
    },
    "en": {
        "titulo": "Reproducible report", "familia": "Family", "maquina": "What the machines checked",
        "sin": "Not verified on this PC yet.", "veredicto": "Verdict", "fecha": "Date",
        "axiomas": "Axioms", "enunciado": "Statement matches the official one", "nucleo": "Second checker (nanoda)",
        "si": "yes", "no": "no", "nonucleo": "not run (result from before v0.4)",
        "versiones": "Exact versions", "repetir": "How to reproduce it on your machine, trusting no one",
        "pasos": "With Lean 4 (elan) installed; Linux, macOS or WSL is easiest. Windows has two known problems: git converts line endings to CRLF and the patches in OpenAI's lakefile stop applying (hence `-c core.autocrlf=false` on the clone), and the AINTLIB package ships a file with `:` in its name, which NTFS does not allow.",
        "ax": "Check the axioms (create this file inside `lean/` and run it with `lake env lean Axioms.lean`):",
        "oficial": "The official way, with Lean's judge (leanprover/comparator), uses the configuration file OpenAI published:",
        "humano": "Human reviews", "ninguna": "None yet.",
        "nota": "A proof accepted by Lean is correct for the formal statement. Whether that statement says what the paper promises is for a person to decide.",
        "alcance": "What OpenAI says it formalized", "props": "Custom definitions in the challenge",
        "extra": "OpenAI did not publish this challenge: {o} wrote it for a family OpenAI did not formalize. Its statement needs a mathematician's review all the more.",
        "pasos_extra": "With Lean 4 (elan) installed, from the `lean` folder of {o} (same Lean and Mathlib versions as openai/math):",
        "ax_extra": "Check the axioms (create this file inside `lean/` and run it with `lake env lean Axioms.lean`):",
        "config_extra": "The challenge's configuration file, in the same format as OpenAI's:",
    },
}


def informe(reto: str, idioma: str = "es") -> str:
    t = _TXT["en" if idioma == "en" else "es"]
    cat = catalogo.cargar()
    info = cat["retos"].get(reto)
    if info is None:
        raise KeyError(reto)
    fam = _familia_de(cat, reto)
    ultima = next((h for h in reversed(verificador.historial(reto))), None)
    commit = commit_repo() or ("(desconocido)" if idioma != "en" else "(unknown)")
    toolchain = (config.LEAN_DIR / "lean-toolchain").read_text(encoding="utf-8").strip() \
        if (config.LEAN_DIR / "lean-toolchain").exists() else ""
    inv = inventario(reto)
    archivo_ax = "Axiomas.lean" if idioma != "en" else "Axioms.lean"
    L = [f"# {t['titulo']}: {reto}", ""]
    if fam:
        L += [f"**{t['familia']} {fam['familia']}:** {fam['titulo']}  ", f"{fam['resumen']}", ""]
    L += [f"_{t['nota']}_", "", f"## {t['maquina']}", ""]
    if ultima:
        sn = ultima.get("segundo_nucleo")
        sn_txt = (f"ok, {sn['declaraciones']} declaraciones" if sn and sn["estado"] == "ok"
                  else (f"{sn['estado']}: {sn.get('detalle', '')}" if sn else t["nonucleo"]))
        axs = sorted({a for v in ultima.get("axiomas", {}).values() for a in v})
        coincide = all(ultima.get("enunciado_coincide", {}).values()) and bool(ultima.get("enunciado_coincide"))
        L += [f"- {t['veredicto']}: **{ultima['veredicto']}**",
              f"- {t['fecha']}: {ultima.get('fin', ultima.get('inicio', ''))}",
              f"- {t['axiomas']}: {', '.join(axs) or '—'}",
              f"- {t['enunciado']}: {t['si'] if coincide else t['no']}",
              f"- {t['nucleo']}: {sn_txt}", ""]
    else:
        L += [t["sin"], ""]
    origen = info.get("origen", "openai")
    if origen != "openai":
        lean_dir = config.lean_dir_de(info)
        toolchain = (lean_dir / "lean-toolchain").read_text(encoding="utf-8").strip() \
            if (lean_dir / "lean-toolchain").exists() else toolchain
        commit_o = commit_repo(lean_dir.parent) or ("(sin git)" if idioma != "en" else "(no git)")
        L[L.index(f"_{t['nota']}_")] = f"_{t['nota']}_\n\n**{t['extra'].format(o=origen)}**"
        L += [f"## {t['versiones']}", "",
              f"- {origen}: `{commit_o}`", f"- Lean: `{toolchain}`",
              f"- vertex-math-verify: `{__version__}`",
              f"- {'Módulo de la solución' if idioma != 'en' else 'Solution module'}: `{info['modulo_solucion']}`",
              f"- {'Teoremas' if idioma != 'en' else 'Theorems'}: {', '.join(f'`{x}`' for x in info['teoremas'])}", ""]
        if inv.get("propias"):
            L += [f"## {t['props']}", ""] + [f"- `{d['nombre'] or d['palabra']}` ({d['palabra']})" for d in inv["propias"]] + [""]
        L += [f"## {t['repetir']}", "", t["pasos_extra"].format(o=origen), "", "```bash",
              "lake update", "lake exe cache get", f"lake build {info['modulo_solucion']}", "```", "",
              t["ax_extra"], "", "```lean", f"import {info['modulo_solucion']}", ""]
        L += [f"#print axioms {x}" for x in info["teoremas"]] + ["```", "",
              t["config_extra"], "", f"- `lean/ComparatorChallenges/{reto}.json`", "",
              f"## {t['humano']}", ""]
    else:
        L += [f"## {t['versiones']}", "",
              f"- openai/math: `{commit}`", f"- Lean: `{toolchain}`",
              f"- vertex-math-verify: `{__version__}`",
              f"- {'Módulo de la solución' if idioma != 'en' else 'Solution module'}: `{info['modulo_solucion']}`",
              f"- {'Teoremas' if idioma != 'en' else 'Theorems'}: {', '.join(f'`{x}`' for x in info['teoremas'])}", ""]
        if inv.get("alcance_openai"):
            L += [f"## {t['alcance']}", "", inv["alcance_openai"], ""]
        if inv.get("propias"):
            L += [f"## {t['props']}", ""] + [f"- `{d['nombre'] or d['palabra']}` ({d['palabra']})" for d in inv["propias"]] + [""]
        L += [f"## {t['repetir']}", "", t["pasos"], "", "```bash",
              "git clone -c core.autocrlf=false https://github.com/openai/math openai-math",
              "cd openai-math", f"git checkout {commit}", "cd lean",
              "lake update", "lake exe cache get", f"lake build {info['modulo_solucion']}", "```", "",
              t["ax"], "", "```lean", f"import {info['modulo_solucion']}", ""]
        L += [f"#print axioms {x}" for x in info["teoremas"]] + ["```", "",
              t["oficial"], "",
              f"- `lean/ComparatorChallenges/{reto}.json`",
              "- https://github.com/leanprover/comparator", "",
              f"## {t['humano']}", ""]
    rs = revisiones(reto)
    if not rs:
        L += [t["ninguna"], ""]
    for r in rs:
        quien = r["revisor"] + (f" ({r['afiliacion']})" if r.get("afiliacion") else "")
        L += [f"- **{r['veredicto']}** — {quien}, {r['fecha'][:10]}"]
        if r.get("comentario"):
            L += [f"  > {r['comentario'].replace(chr(10), ' ')}"]
    L += ["", "---", f"Vertex Math Verify Studio {__version__} · Vertex Coders LLC"]
    return "\n".join(L) + "\n"


# ---------------------------------------------------------------- cola de prioridades
_FAMOSOS = re.compile(r"conjecture|hypothesis|problem|disprov|counterexample|irrational", re.I)


def prioridades(limite: int = 200) -> list[dict]:
    """Retos donde más falta hace un matemático. Primero los que las máquinas ya aprobaron
    (si la prueba es correcta, lo único que queda por juzgar es el enunciado), con más
    definiciones propias y que dicen resolver algo famoso. Los ya revisados van al final."""
    cat = catalogo.cargar()
    estado = verificador.estado_actual()
    revs = _cargar()
    out = []
    for f in cat["familias"]:
        for reto in f["retos"] + f.get("retos_vmf", []):
            try:
                decls = _bloques(catalogo.enunciado_lean(reto, cat["retos"][reto]))
            except OSError:
                continue
            principales = set(cat["retos"][reto]["teoremas"])
            propias = sum(1 for d in decls if d["nombre"] not in principales)
            maquina = estado.get(reto, "SIN_VERIFICAR")
            n_rev = sum(r["reto"] == reto for r in revs)
            famoso = bool(_FAMOSOS.search(f["titulo"] + " " + f["resumen"]))
            puntos = (100 if maquina == "VERIFICADO" else 0) + min(propias, 40) + (15 if famoso else 0) \
                - (200 if n_rev else 0)
            out.append({"reto": reto, "origen": cat["retos"][reto].get("origen", "openai"),
                        "familia": f["familia"], "titulo": f["titulo"], "area": f.get("area", ""),
                        "maquina": maquina, "definiciones_propias": propias, "famoso": famoso,
                        "revisiones": n_rev, "puntos": puntos})
    out.sort(key=lambda x: (-x["puntos"], x["familia"], x["reto"]))
    return out[:limite]
