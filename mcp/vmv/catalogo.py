"""Catálogo del repo openai/math: familias, manuscritos y retos Lean.

Fuentes:
  CONTENTS.md                    -> familias y manuscritos
  lean/docs/NNN.md               -> qué retos Comparator pertenecen a cada familia
  lean/ComparatorChallenges/*.json -> módulo solución, teoremas y axiomas permitidos
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from . import config

_FAM_RE = re.compile(r"^\*\*(\d{3})\.\s*(.+?)\*\*\s*(.*)$")
_PAPER_RE = re.compile(r"^&emsp;\[(.+?)\]\((preprints/[^)]+)\)")
_CHALLENGE_LINK_RE = re.compile(r"ComparatorChallenges/([A-Za-z0-9_]+)\.lean")
_TAG_RE = re.compile(r"<[^>]+>")
_ANCHOR_RE = re.compile(r"^<a name=\"[^\"]*\"></a>")


def _clean(text: str) -> str:
    # html.unescape: CONTENTS.md trae entidades como "c &gt; 0"; la app las mostraba tal cual.
    return html.unescape(_TAG_RE.sub("", text).replace("`", "")).strip()


def _parse_contents(repo: Path) -> list[dict]:
    families: list[dict] = []
    current = None
    for line in (repo / "CONTENTS.md").read_text(encoding="utf-8").splitlines():
        line = _ANCHOR_RE.sub("", line.strip())
        m = _FAM_RE.match(line)
        if m:
            num, title, desc = m.groups()
            current = {
                "familia": num,
                "titulo": html.unescape(title).rstrip("."),
                "resumen": _clean(re.sub(r"\(\[Lean\]\([^)]*\)\)", "", desc)),
                "manuscritos": [],
                "retos": [],
            }
            families.append(current)
            continue
        p = _PAPER_RE.match(line)
        if p and current is not None:
            title, path = p.groups()
            current["manuscritos"].append({"titulo": html.unescape(title), "pdf": path})
    return families


def _parse_challenges(lean_dir: Path) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for js in sorted((lean_dir / "ComparatorChallenges").glob("*.json")):
        data = json.loads(js.read_text(encoding="utf-8"))
        out[js.stem] = {
            "reto": js.stem,
            "archivo_enunciado": f"ComparatorChallenges/{js.stem}.lean",
            "modulo_solucion": data["solution_module"],
            "teoremas": data.get("theorem_names", []),
            "definiciones": data.get("definition_names", []),
            "axiomas_permitidos": data.get(
                "permitted_axioms", ["propext", "Quot.sound", "Classical.choice"]
            ),
        }
    return out


_SECTION_RE = re.compile(r"\\cataloguesection\{([^}]*)\}|\\resultentry\{(\d{3})\}")


def _parse_areas(repo: Path) -> dict[str, str]:
    """Área matemática de cada familia, según overview.tex de OpenAI."""
    tex = repo / "overview.tex"
    if not tex.exists():
        return {}
    areas, actual = {}, None
    for sec, num in _SECTION_RE.findall(tex.read_text(encoding="utf-8")):
        if sec:
            actual = sec
        elif num and actual:
            areas[num] = actual
    return areas


def construir(guardar: bool = True) -> dict:
    """Lee el repo y arma el catálogo completo."""
    repo, lean_dir = config.REPO, config.LEAN_DIR
    if not (repo / "CONTENTS.md").exists():
        raise FileNotFoundError(f"No encuentro el repo en {repo}")

    families = _parse_contents(repo)
    by_num = {f["familia"]: f for f in families}
    challenges = _parse_challenges(lean_dir)

    asignados: set[str] = set()
    for doc in sorted((lean_dir / "docs").glob("*.md")):
        fam = by_num.get(doc.stem)
        if fam is None:
            continue
        names = []
        for name in _CHALLENGE_LINK_RE.findall(doc.read_text(encoding="utf-8")):
            if name in challenges and name not in names:
                names.append(name)
        fam["retos"] = names
        fam["doc_lean"] = f"lean/docs/{doc.stem}.md"
        asignados.update(names)

    areas = _parse_areas(repo)
    for fam in families:
        fam["tiene_lean"] = bool(fam["retos"])
        fam["area"] = areas.get(fam["familia"], "")

    catalogo = {
        "resumen": {
            "familias": len(families),
            "manuscritos": sum(len(f["manuscritos"]) for f in families),
            "familias_con_lean": sum(f["tiene_lean"] for f in families),
            "retos_comparator": len(challenges),
            "retos_sin_familia": sorted(set(challenges) - asignados),
        },
        "familias": families,
        "retos": challenges,
    }
    if guardar:
        config.ensure_dirs()
        config.CATALOG_FILE.write_text(
            json.dumps(catalogo, ensure_ascii=False, indent=2), encoding="utf-8"
        )
    return catalogo


def cargar() -> dict:
    """Carga el catálogo guardado; lo reconstruye si falta o si el repo cambió."""
    contents = config.REPO / "CONTENTS.md"
    if config.CATALOG_FILE.exists() and (
        not contents.exists()
        or config.CATALOG_FILE.stat().st_mtime >= contents.stat().st_mtime
    ):
        return json.loads(config.CATALOG_FILE.read_text(encoding="utf-8"))
    return construir()


def familia(cat: dict, numero: str | int) -> dict | None:
    num = f"{int(numero):03d}"
    return next((f for f in cat["familias"] if f["familia"] == num), None)


def buscar(cat: dict, texto: str = "", solo_con_lean: bool = False, limite: int = 20,
           palabra_completa: bool = True) -> list[dict]:
    """Busca familias. Por defecto por palabra completa: "riemann" encuentra
    "Riemann hypothesis" y "quasi-Riemann", pero no "Riemannian". Si así no hay
    resultados, repite la búsqueda por fragmento."""
    palabras = [p for p in texto.lower().split() if p]

    def coincide(blob: str, completa: bool) -> bool:
        if completa:
            return all(re.search(rf"(?<![a-z0-9]){re.escape(p)}(?![a-z0-9])", blob) for p in palabras)
        return all(p in blob for p in palabras)

    def correr(completa: bool) -> list[dict]:
        hits = []
        for f in cat["familias"]:
            if solo_con_lean and not f["tiene_lean"]:
                continue
            blob = " ".join(
                [f["familia"], f["titulo"], f["resumen"], f.get("area", "")]
                + [m["titulo"] for m in f["manuscritos"]]
                + f["retos"]  # también por nombre de reto: "RandomizedMeanPayoff" -> familia 104
            ).lower()
            if coincide(blob, completa):
                hits.append(f)
        return hits

    hits = correr(palabra_completa)
    if not hits and palabra_completa:
        hits = correr(False)
    return hits[:limite]


def enunciado_lean(reto: str) -> str:
    """Texto del enunciado oficial (el archivo del reto, con `sorry`)."""
    path = config.CHALLENGES_DIR / f"{reto}.lean"
    return path.read_text(encoding="utf-8")
