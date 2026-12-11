"""Verificación local de un reto Lean de openai/math (sin Comparator).

Pasos por reto:
  1. lake build <modulo_solucion>                -> ¿compila la prueba?
  2. Axiomas: collectAxioms sobre cada teorema   -> ¿usa sorry o axiomas no permitidos?
  3. Enunciado: el archivo oficial del reto se elabora dentro del namespace
     VMVChallenge y se compara su tipo con el del teorema demostrado (isDefEq).
     Así detectamos si la prueba demuestra exactamente lo que el reto enuncia.

Comparator (Linux) hace además una reexportación y chequeo independiente del
kernel; esto es lo más cercano que se puede hacer de forma nativa en Windows.
"""
from __future__ import annotations

import json
import os
import re
import secrets
import signal
import subprocess
import sys
import threading
import time
import uuid
from datetime import datetime
from pathlib import Path

from . import __version__, catalogo, config

VEREDICTOS = {
    "VERIFICADO": "Compila, el enunciado coincide con el oficial y solo usa axiomas permitidos.",
    "VERIFICADO_SIN_ENUNCIADO": "Compila y los axiomas están bien, pero no se pudo comparar el enunciado.",
    "ENUNCIADO_DISTINTO": "La prueba compila, pero demuestra algo distinto a lo que enuncia el reto.",
    "CON_SORRY": "La prueba tiene huecos (sorryAx).",
    "AXIOMAS_EXTRA": "Usa axiomas fuera de los permitidos por el reto.",
    "FALLO_BUILD": "El módulo de la solución no compila.",
    "TIMEOUT": "Se acabó el tiempo antes de terminar.",
    "ERROR": "Error interno del verificador.",
    "RECHAZADO_SEGUNDO_NUCLEO": "Lean la acepta, pero el segundo verificador (nanoda) la rechaza.",
}

# Marcadores con nonce: cada corrida inventa una etiqueta aleatoria (p. ej. VMV_3f9a…_AXIOMS).
# Una prueba maliciosa no puede llevar impreso de antemano un "coincide = true" que valga,
# porque no conoce la etiqueta de esta corrida.
def _marcas(nonce: str) -> dict[str, re.Pattern]:
    t = f"VMV_{nonce}"
    return {
        "match": re.compile(rf"{t}_STATEMENT_MATCH\s+(\S+)\s*=\s*(true|false)"),
        "axioms": re.compile(rf"{t}_AXIOMS\s+(\S+)\s*=\s*\[(.*?)\]", re.S),  # Lean parte listas largas
        "detail": re.compile(rf"{t}_DETAIL\s+(\S+)\s*::\s*(.+)"),
    }
_SCOPE_OPEN_RE = re.compile(r"^\s*(?:noncomputable\s+)?(?:section|namespace)\b", re.M)
_SCOPE_END_RE = re.compile(r"^\s*end\b", re.M)
_IMPORT_RE = re.compile(r"^\s*import\s+(\S+)", re.M)

# Comparador de enunciados (Lean). Renombra VMVChallenge.X -> X y compara el teorema y,
# recursivamente, cada estructura/def/instancia del reto que use con su gemela en la solución.
# (v0.1 comparaba solo el tipo del teorema: daba falso "ENUNCIADO_DISTINTO" con `structure`.)
_COMPARADOR = (Path(__file__).with_name("comparador.lean.txt")).read_text(encoding="utf-8")

# Fallos de memoria de Windows: no son errores de la prueba; se reintenta (lo compilado queda).
_TRANSITORIO = ("failed to read file", "std::bad_alloc", "failed to create thread")
MAX_REINTENTOS = 3

_lock = threading.Lock()
_trabajos: dict[str, dict] = {}


# ---------------------------------------------------------------- historial
def _cargar_historial() -> list[dict]:
    if config.HISTORY_FILE.exists():
        return json.loads(config.HISTORY_FILE.read_text(encoding="utf-8"))
    return []


def _guardar_resultado(res: dict) -> None:
    with _lock:
        hist = [h for h in _cargar_historial() if h.get("id") != res["id"]]
        hist.append(res)
        config.HISTORY_FILE.write_text(json.dumps(hist, ensure_ascii=False, indent=2), encoding="utf-8")


def estado_actual() -> dict[str, str]:
    """Último veredicto de cada reto. Los ENUNCIADO_DISTINTO de antes de la v0.2 no son fiables."""
    ultimo: dict[str, dict] = {}
    for h in _cargar_historial():
        ultimo[h["reto"]] = h
    out = {}
    for reto, h in ultimo.items():
        v = h["veredicto"]
        if v == "ENUNCIADO_DISTINTO" and not h.get("version", "0.1").startswith(("0.2", "0.3", "1.")):
            v = "PENDIENTE_REVERIFICAR"
        out[reto] = v
    return out


def historial(reto: str | None = None) -> list[dict]:
    hist = _cargar_historial()
    return [h for h in hist if reto is None or h.get("reto") == reto]


# ---------------------------------------------------------------- procesos
# En pantalla se ocultan avisos esperados; el log en disco lo guarda todo.
#  - "has local changes": son los parches de compatibilidad de OpenAI, aplicados a propósito.
#  - "trace: .> LEAN_PATH=...": la línea de comando completa de lean, enorme.
_RUIDO = ("has local changes", "trace: .> LEAN_PATH=")


def _ES_RUIDO(line: str) -> bool:
    return any(r in line for r in _RUIDO)


def _resumir(line: str) -> str:
    # "failed to read file" es el fallo transitorio de memoria: se marca para que se entienda
    if "failed to read file" in line:
        return "   (memoria) " + line.split(": failed to read file")[0].replace("error: ", "") + \
               " -> no pudo leer un .olean por falta de memoria; se reintenta\n"
    return line


def _run(cmd: list[str], log: Path, timeout_s: int, eco: bool,
         cwd: Path | None = None) -> tuple[int | None, str]:
    """Corre un comando en el proyecto Lean del reto (por defecto, lean/ de openai-math), escribe el
    log y devuelve (código, salida).

    Código None significa timeout. En timeout se mata el árbol completo (lake lanza lean).
    """
    kwargs: dict = {}
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True
    proc = subprocess.Popen(
        cmd, cwd=cwd or config.LEAN_DIR, env=config.lean_env(),
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace", **kwargs,
    )
    chunks: list[str] = []

    def _reader():
        with open(log, "a", encoding="utf-8") as fh:
            for line in proc.stdout:  # type: ignore[union-attr]
                chunks.append(line)
                fh.write(line)
                fh.flush()
                if eco and not _ES_RUIDO(line):
                    sys.stdout.write(_resumir(line))
                    sys.stdout.flush()

    t = threading.Thread(target=_reader, daemon=True)
    t.start()
    try:
        code = proc.wait(timeout=timeout_s)
    except subprocess.TimeoutExpired:
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
        proc.wait()
        code = None
    # Esperar a que se lea TODA la salida antes de seguir. Antes eran 10 s: con retos grandes
    # (HeckeSevenEighths) la lectura iba atrasada, el veredicto se calculaba con el texto a
    # medias y las salidas de dos pasos se mezclaban en el log.
    t.join(timeout=600)
    return code, "".join(chunks)


# ---------------------------------------------------------------- archivos de chequeo
def _archivo_axiomas(info: dict, nonce: str) -> str:
    thms = info["teoremas"]
    lines = [f"import {info['modulo_solucion']}", "import Lean", "",
             "open Lean Elab Command in", "run_cmd do"]
    for i, thm in enumerate(thms):
        lines.append(f"  let axs{i} ← liftCoreM <| Lean.collectAxioms `{thm}")
        lines.append(f"  logInfo m!\"VMV_{nonce}_AXIOMS {thm} = {{axs{i}.toList}}\"")
    return "\n".join(lines) + "\n"


def _archivo_enunciado(info: dict, nonce: str) -> str:
    texto = catalogo.enunciado_lean(info["reto"], info)
    imports = _IMPORT_RE.findall(texto)
    cuerpo = _IMPORT_RE.sub("", texto)
    faltan = max(0, len(_SCOPE_OPEN_RE.findall(cuerpo)) - len(_SCOPE_END_RE.findall(cuerpo)))
    out = [f"import {info['modulo_solucion']}"]
    out += [f"import {m}" for m in imports if m != info["modulo_solucion"]]
    out += ["import Lean", "set_option linter.all false", "", "namespace VMVChallenge", cuerpo]
    out += ["end"] * faltan
    out += ["end VMVChallenge", "", _COMPARADOR.replace("VMV_", f"VMV_{nonce}_"), ""]
    out += [f"run_cmd vmvComparar `{thm}" for thm in info["teoremas"]]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- verificación
def verificar_reto(reto: str, timeout_min: int = 120, eco: bool = False) -> dict:
    """Verifica un reto de punta a punta, de forma síncrona."""
    config.ensure_dirs()
    cat = catalogo.cargar()
    info = cat["retos"].get(reto)
    if info is None:
        raise KeyError(f"No existe el reto {reto}")
    lake = config.find_lake()
    lean_dir = config.lean_dir_de(info)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    log = config.LOGS_DIR / f"{reto}-{stamp}.log"
    res = {
        "id": f"{reto}-{stamp}", "reto": reto, "version": __version__, "inicio": datetime.now().isoformat(timespec="seconds"),
        "origen": info.get("origen", "openai"),
        "modulo_solucion": info["modulo_solucion"], "teoremas": info["teoremas"],
        "axiomas_permitidos": info["axiomas_permitidos"], "log": str(log),
        "build_ok": None, "axiomas": {}, "enunciado_coincide": {}, "veredicto": None,
    }
    limite = time.monotonic() + timeout_min * 60
    nonce = secrets.token_hex(8)
    marcas = _marcas(nonce)

    def restante() -> int:
        return max(30, int(limite - time.monotonic()))

    try:
        # 1. build. En Windows, con mucha presión de memoria, lean puede fallar al mapear
        # .olean de Mathlib ("failed to read file"). Es transitorio: lo ya compilado queda
        # y se reintenta lo que faltó.
        intentos = 0
        while True:
            code, out = _run([lake, "build", info["modulo_solucion"]], log, restante(), eco, lean_dir)
            transitorio = code not in (0, None) and any(t in out for t in _TRANSITORIO)
            if not transitorio or intentos >= MAX_REINTENTOS:
                break
            intentos += 1
            with open(log, "a", encoding="utf-8") as fh:
                fh.write(f"\n=== VMV: fallo transitorio de lectura de .olean, reintento {intentos}/{MAX_REINTENTOS}\n")
        res["reintentos_build"] = intentos
        if code is None:
            res["veredicto"] = "TIMEOUT"
            return res
        res["build_ok"] = code == 0
        if code != 0:
            res["veredicto"] = "FALLO_BUILD"
            return res

        # 2. axiomas
        ax_file = config.CHECKS_DIR / f"{reto}_axiomas.lean"
        ax_file.write_text(_archivo_axiomas(info, nonce), encoding="utf-8")
        code, out = _run([lake, "env", "lean", str(ax_file)], log, restante(), eco, lean_dir)
        if code is None:
            res["veredicto"] = "TIMEOUT"
            return res
        for thm, axs in marcas["axioms"].findall(out):
            if thm in res["axiomas"]:
                raise RuntimeError(f"marcador de axiomas repetido para {thm}: posible suplantación")
            res["axiomas"][thm] = [a.strip() for a in axs.split(",") if a.strip()]

        # 3. enunciado
        en_file = config.CHECKS_DIR / f"{reto}_enunciado.lean"
        en_file.write_text(_archivo_enunciado(info, nonce), encoding="utf-8")
        code, out = _run([lake, "env", "lean", str(en_file)], log, restante(), eco, lean_dir)
        for thm, ok in marcas["match"].findall(out or ""):
            if thm in res["enunciado_coincide"]:
                raise RuntimeError(f"marcador de enunciado repetido para {thm}: posible suplantación")
            res["enunciado_coincide"][thm] = ok == "true"
        res["diferencias"] = [f"{t}: {d.strip()}" for t, d in marcas["detail"].findall(out or "")]
        if not res["enunciado_coincide"] and out:
            # el archivo de comparación no elaboró: guardar el primer error para diagnosticar
            errores = [l for l in out.splitlines() if "error" in l.lower()]
            res["error_enunciado"] = errores[:3]

        res["veredicto"] = _veredicto(res, info)

        # 4. segundo verificador: solo si Lean ya dijo que todo está bien
        if res["veredicto"] == "VERIFICADO":
            res["segundo_nucleo"] = _segundo_nucleo(info, log, config.NANODA_TIMEOUT_MIN * 60)
            if res["segundo_nucleo"]["estado"] == "rechaza":
                res["veredicto"] = "RECHAZADO_SEGUNDO_NUCLEO"
        return res
    except Exception as exc:  # noqa: BLE001
        res["veredicto"] = "ERROR"
        res["error"] = f"{type(exc).__name__}: {exc}"
        return res
    finally:
        res["fin"] = datetime.now().isoformat(timespec="seconds")
        res["explicacion"] = VEREDICTOS.get(res["veredicto"] or "ERROR")
        _guardar_resultado(res)


# ---------------------------------------------------------------- segundo verificador
_NANODA_OK_RE = re.compile(r"Checked (\d+) declarations with no (?:typechecker )?errors")
_MARCA_NUCLEO = "=== VMV: segundo verificador (nanoda)"
_MARCA_NUCLEO_FIN = "=== VMV: segundo verificador terminado"


def _matar_arbol(proc: subprocess.Popen) -> None:
    """Mata lake y todo lo que lanzó (lean4export), para que no quede un hijo huérfano."""
    import os
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
    else:
        proc.kill()
    proc.wait()


def solo_segundo_nucleo(reto: str, timeout_min: int | None = None) -> dict:
    """Repite solo nanoda sobre la última verificación VERIFICADO del reto (Lean ya compilado)."""
    previos = [h for h in _cargar_historial() if h["reto"] == reto and h.get("veredicto") == "VERIFICADO"]
    if not previos:
        raise ValueError(f"{reto} no tiene ninguna verificación VERIFICADO: corre primero --reto {reto}")
    res = dict(previos[-1])
    info = catalogo.cargar()["retos"][reto]
    log = Path(res["log"])
    with open(log, "a", encoding="utf-8") as fh:
        fh.write(f"\n=== VMV: repitiendo solo el segundo verificador ({datetime.now().isoformat(timespec='seconds')})\n")
    res["segundo_nucleo"] = _segundo_nucleo(info, log, (timeout_min or config.NANODA_TIMEOUT_MIN) * 60)
    if res["segundo_nucleo"]["estado"] == "rechaza":
        res["veredicto"] = "RECHAZADO_SEGUNDO_NUCLEO"
    res["explicacion"] = VEREDICTOS.get(res["veredicto"])
    _guardar_resultado(res)  # mismo id: reemplaza la entrada, no la duplica
    return res


def _segundo_nucleo(info: dict, log: Path, timeout_s: int) -> dict:
    """Exporta el teorema (y lo que usa) con lean4export y lo revisa con nanoda.

    Devuelve {"estado": ok | rechaza | error | no_disponible, ...}. Solo "rechaza" cambia el
    veredicto: significa que nanoda corrió y no aceptó la prueba. Un fallo de las herramientas
    (WSL apagado, falta de memoria, formato) se guarda como "error" para revisarlo a mano.
    """
    if not config.LEAN4EXPORT.exists():
        return {"estado": "no_disponible", "nucleo": "nanoda",
                "detalle": f"No encuentro lean4export en {config.LEAN4EXPORT}"}
    with open(log, "a", encoding="utf-8") as fh:
        fh.write(f"\n{_MARCA_NUCLEO}: exportando con lean4export\n")
    export = config.CHECKS_DIR / f"{info['reto']}.ndjson"
    inicio = time.monotonic()
    try:
        cmd = [config.find_lake(), "env", str(config.LEAN4EXPORT), info["modulo_solucion"], "--", *info["teoremas"]]
        with open(export, "wb") as out, open(log, "a", encoding="utf-8") as err:
            proc = subprocess.Popen(cmd, cwd=config.lean_dir_de(info), env=config.lean_env(),
                                    stdout=out, stderr=err)
            try:
                code = proc.wait(timeout=timeout_s)
            except subprocess.TimeoutExpired:
                _matar_arbol(proc)
                raise
        if code != 0:
            return {"estado": "error", "nucleo": "nanoda", "detalle": f"lean4export terminó con código {code}"}
        datos = export.read_bytes()
        mb = round(len(datos) / 1_048_576, 1)
        # Comprobar que el teorema de verdad está en la exportación (los nombres van por partes).
        faltan = [t for t in info["teoremas"] if f'"{t.split(".")[-1]}"'.encode() not in datos]
        if faltan:
            return {"estado": "error", "nucleo": "nanoda", "mb": mb,
                    "detalle": f"La exportación no contiene: {', '.join(faltan)}"}
        del datos
        with open(log, "a", encoding="utf-8") as fh:
            fh.write(f"{_MARCA_NUCLEO}: revisando {mb} MB con nanoda\n")
        restante = max(60, timeout_s - int(time.monotonic() - inicio))
        with open(export, "rb") as entrada:
            r = subprocess.run(config.NANODA_CMD, stdin=entrada, capture_output=True, timeout=restante)
        # wsl.exe escribe sus propios errores en UTF-16: quitar los ceros para poder leerlos
        salida = (r.stdout + r.stderr).decode("utf-8", errors="replace").replace("\x00", "")
        with open(log, "a", encoding="utf-8") as fh:
            fh.write(salida + f"\n{_MARCA_NUCLEO_FIN} (código {r.returncode})\n")
        m = _NANODA_OK_RE.search(salida)
        if r.returncode == 0 and m:
            return {"estado": "ok", "nucleo": "nanoda", "mb": mb, "declaraciones": int(m.group(1))}
        if "panicked" in salida:  # nanoda se detiene así al encontrar un error de tipos
            return {"estado": "rechaza", "nucleo": "nanoda", "mb": mb, "detalle": salida.strip()[-400:]}
        if "no distribution" in salida.lower() or r.returncode in (1, -1) and not salida.strip():
            return {"estado": "no_disponible", "nucleo": "nanoda", "detalle": salida.strip()[-300:] or "WSL no respondió"}
        return {"estado": "error", "nucleo": "nanoda", "mb": mb,
                "detalle": f"código {r.returncode}: {salida.strip()[-300:]}"}
    except subprocess.TimeoutExpired:
        return {"estado": "error", "nucleo": "nanoda", "detalle": "se acabó el tiempo"}
    except FileNotFoundError as exc:
        return {"estado": "no_disponible", "nucleo": "nanoda", "detalle": str(exc)}
    finally:
        try:
            export.unlink(missing_ok=True)  # puede pesar cientos de MB; ya no hace falta
        except OSError:
            pass


def _veredicto(res: dict, info: dict) -> str:
    permitidos = set(info["axiomas_permitidos"])
    if len(res["axiomas"]) < len(info["teoremas"]):
        return "ERROR"
    todos = {a for axs in res["axiomas"].values() for a in axs}
    if "sorryAx" in todos:
        return "CON_SORRY"
    if todos - permitidos:
        return "AXIOMAS_EXTRA"
    coincide = res["enunciado_coincide"]
    if len(coincide) < len(info["teoremas"]):
        return "VERIFICADO_SIN_ENUNCIADO"
    if not all(coincide.values()):
        return "ENUNCIADO_DISTINTO"
    return "VERIFICADO"


# ---------------------------------------------------------------- trabajos en segundo plano (MCP)
def iniciar(reto: str, timeout_min: int = 120) -> str:
    job = uuid.uuid4().hex[:8]
    _trabajos[job] = {"trabajo": job, "reto": reto, "estado": "corriendo",
                      "inicio": datetime.now().isoformat(timespec="seconds")}

    def _worker():
        try:
            r = verificar_reto(reto, timeout_min=timeout_min)
            _trabajos[job].update(estado="terminado", resultado=r)
        except Exception as exc:  # noqa: BLE001
            _trabajos[job].update(estado="error", error=str(exc))

    threading.Thread(target=_worker, daemon=True).start()
    return job


def estado(job: str) -> dict | None:
    st = _trabajos.get(job)
    if st is not None and st["estado"] == "corriendo":
        st = {**st, "progreso": progreso(st["reto"])}
    return st


def trabajos() -> list[dict]:
    return [estado(j) for j in list(_trabajos)]


_PASO_RE = re.compile(r"\[(\d+)/(\d+)\]")


def progreso(reto: str) -> dict:
    """Lee el log más reciente de un reto y dice en qué paso va."""
    logs = sorted(config.LOGS_DIR.glob(f"{reto}-*.log"))
    if not logs:
        return {"paso": "preparando", "actual": 0, "total": 0}
    txt = logs[-1].read_text(encoding="utf-8", errors="replace")
    actual = total = 0
    for a, t in _PASO_RE.findall(txt[-20000:]):
        actual, total = int(a), int(t)
    if _MARCA_NUCLEO_FIN in txt:
        paso = "terminado"
    elif _MARCA_NUCLEO in txt:
        paso = "segundo"
    elif "_STATEMENT_MATCH" in txt:
        paso = "terminado"
    elif "_AXIOMS " in txt:
        paso = "enunciado"
    elif "Build completed successfully" in txt:
        paso = "axiomas"
    else:
        paso = "compilando"
    return {"paso": paso, "actual": actual, "total": total,
            "reintentos": txt.count("=== VMV: fallo transitorio"),
            "fallos_memoria": sum(txt.count(t) for t in _TRANSITORIO)}


def lake_ocupado() -> str | None:
    """Devuelve un mensaje si ya hay un lake corriendo (desde aquí o desde la terminal).

    Dos `lake` sobre la misma carpeta se pisan y agotan la memoria.
    """
    if any(t["estado"] == "corriendo" for t in _trabajos.values()):
        return "Ya hay una verificación corriendo desde la app. Espera a que termine."
    try:
        if os.name == "nt":
            out = subprocess.run(["tasklist", "/FI", "IMAGENAME eq lake.exe", "/NH"],
                                 capture_output=True, text=True, timeout=15).stdout
            corriendo = "lake.exe" in out.lower()
        else:
            out = subprocess.run(["pgrep", "-x", "lake"], capture_output=True, text=True, timeout=15)
            corriendo = out.returncode == 0
    except Exception:  # noqa: BLE001
        corriendo = False
    if corriendo:
        return ("Hay un `lake` corriendo en tu máquina (probablemente una verificación en la "
                "terminal). Espera a que termine: dos a la vez se pisan y agotan la memoria.")
    return None


def cola_log(path: str, lineas: int = 25) -> str:
    p = Path(path)
    if not p.exists():
        return ""
    return "".join(p.read_text(encoding="utf-8", errors="replace").splitlines(keepends=True)[-lineas:])
