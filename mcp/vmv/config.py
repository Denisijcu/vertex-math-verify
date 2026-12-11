"""Rutas y entorno de vertex-math-verify.

Todo se puede sobrescribir con variables de entorno:
  VMV_ROOT   raíz del proyecto      (por defecto: la carpeta padre de mcp/)
  VMV_REPO   clon de openai/math    (por defecto: VMV_ROOT/openai-math)
  VMV_LAKE   ruta al ejecutable lake (por defecto: se busca en PATH y en ~/.elan/bin)
  VMV_LEAN4EXPORT  ruta a lean4export.exe (por defecto: VMV_ROOT/tools/lean4export/.lake/build/bin)
  VMV_NANODA_CMD   comando del segundo verificador como lista JSON (por defecto: nanoda en
                   WSL Ubuntu-24.04, que lee la exportación por stdin)
  VMV_FUENTES_EXTRA  otros proyectos Lean con retos en el formato de OpenAI
                   (ComparatorChallenges/*.json), separados por ";" en Windows. Si no está, se lee
                   fuentes_extra.json en la raíz: {"fuentes": ["E:\\vertex-math-formalize\\lean"]}.
                   Se leen sin escribir en ellos (lake sí guarda su compilación en su propio .lake).
"""
from __future__ import annotations

import json
import os
import shutil
from pathlib import Path

ROOT = Path(os.environ.get("VMV_ROOT", Path(__file__).resolve().parents[2]))
REPO = Path(os.environ.get("VMV_REPO", ROOT / "openai-math"))
LEAN_DIR = REPO / "lean"
CHALLENGES_DIR = LEAN_DIR / "ComparatorChallenges"
DOCS_DIR = LEAN_DIR / "docs"

RESULTS_DIR = ROOT / "resultados"
LOGS_DIR = RESULTS_DIR / "logs"
CHECKS_DIR = RESULTS_DIR / "checks"
CATALOG_FILE = RESULTS_DIR / "catalogo.json"
HISTORY_FILE = RESULTS_DIR / "verificaciones.json"

# Segundo verificador (nanoda, núcleo de Lean independiente escrito en Rust).
# La Ubuntu de WSL está aislada (sin discos de Windows): recibe la exportación por stdin.
LEAN4EXPORT = Path(os.environ.get(
    "VMV_LEAN4EXPORT",
    ROOT / "tools" / "lean4export" / ".lake" / "build" / "bin" / ("lean4export.exe" if os.name == "nt" else "lean4export"),
))
NANODA_CMD: list[str] = json.loads(os.environ["VMV_NANODA_CMD"]) if os.environ.get("VMV_NANODA_CMD") else [
    "wsl", "-d", "Ubuntu-24.04", "--",
    "/home/sandbox/nanoda/target/release/nanoda_bin", "/home/sandbox/nanoda_stdin.json",
]

# Tiempo propio del segundo verificador, aparte del build (minutos).
NANODA_TIMEOUT_MIN = int(os.environ.get("VMV_NANODA_TIMEOUT_MIN", "120"))

FUENTES_FILE = ROOT / "fuentes_extra.json"


def fuentes_extra() -> list[Path]:
    """Proyectos Lean extra (p. ej. vertex-math-formalize). Solo los que existen."""
    if os.environ.get("VMV_FUENTES_EXTRA"):
        rutas = [r for r in os.environ["VMV_FUENTES_EXTRA"].split(os.pathsep) if r.strip()]
    elif FUENTES_FILE.exists():
        rutas = json.loads(FUENTES_FILE.read_text(encoding="utf-8")).get("fuentes", [])
    else:
        rutas = []
    return [Path(r) for r in rutas if (Path(r) / "ComparatorChallenges").is_dir()]


def lean_dir_de(info: dict) -> Path:
    """Proyecto Lean donde vive un reto: el de OpenAI o una fuente extra."""
    return Path(info["lean_dir"]) if info.get("lean_dir") else LEAN_DIR


def ensure_dirs() -> None:
    for d in (RESULTS_DIR, LOGS_DIR, CHECKS_DIR):
        d.mkdir(parents=True, exist_ok=True)


def find_lake() -> str:
    explicit = os.environ.get("VMV_LAKE")
    if explicit:
        return explicit
    found = shutil.which("lake")
    if found:
        return found
    for name in ("lake.exe", "lake"):
        candidate = Path.home() / ".elan" / "bin" / name
        if candidate.exists():
            return str(candidate)
    raise FileNotFoundError(
        "No encuentro 'lake'. Instala elan o define VMV_LAKE con la ruta a lake.exe."
    )


def lean_env() -> dict[str, str]:
    """Entorno para lake.

    En Windows, git convierte a CRLF por defecto y los parches de compatibilidad
    del lakefile de OpenAI dejan de aplicar. Forzamos core.autocrlf=false solo
    para los procesos que lanzamos, sin tocar la configuración global.
    """
    env = dict(os.environ)
    env["GIT_CONFIG_COUNT"] = "1"
    env["GIT_CONFIG_KEY_0"] = "core.autocrlf"
    env["GIT_CONFIG_VALUE_0"] = "false"
    elan_bin = Path.home() / ".elan" / "bin"
    if elan_bin.exists():
        env["PATH"] = str(elan_bin) + os.pathsep + env.get("PATH", "")
    return env
