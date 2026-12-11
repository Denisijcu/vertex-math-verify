"""CLI de vertex-math-verify: para correr verificaciones viendo todo en tu terminal.

Ejemplos (desde E:\\vertex-math-verify\\mcp):
  .venv\\Scripts\\python verificar.py --resumen
  .venv\\Scripts\\python verificar.py --buscar riemann
  .venv\\Scripts\\python verificar.py --familia 3
  .venv\\Scripts\\python verificar.py --reto AbhyankarSathaye
  .venv\\Scripts\\python verificar.py --familia 3 --verificar
  .venv\\Scripts\\python verificar.py --historial
"""
from __future__ import annotations

import argparse
import json
import sys

from vmv import catalogo, verificador

COLORES = {
    "VERIFICADO": "\033[92m", "VERIFICADO_SIN_ENUNCIADO": "\033[96m",
    "ENUNCIADO_DISTINTO": "\033[93m", "CON_SORRY": "\033[91m", "AXIOMAS_EXTRA": "\033[91m",
    "FALLO_BUILD": "\033[91m", "TIMEOUT": "\033[93m", "ERROR": "\033[95m",
    "RECHAZADO_SEGUNDO_NUCLEO": "\033[91m",
}
FIN = "\033[0m"


def _imprimir(res: dict) -> None:
    c = COLORES.get(res["veredicto"], "")
    print(f"\n{c}== {res['reto']}: {res['veredicto']}{FIN}  {res.get('explicacion', '')}")
    for thm, axs in res["axiomas"].items():
        print(f"   axiomas  {thm}: {', '.join(axs) or '(ninguno)'}")
    for thm, ok in res["enunciado_coincide"].items():
        print(f"   enunciado {thm}: {'coincide' if ok else 'NO coincide'}")
    sn = res.get("segundo_nucleo")
    if sn:
        extra = f"{sn['declaraciones']} declaraciones, {sn.get('mb')} MB" if sn["estado"] == "ok" else sn.get("detalle", "")
        print(f"   2º núcleo (nanoda): {sn['estado']}  {extra}")
    print(f"   log: {res['log']}")


def main() -> int:
    ap = argparse.ArgumentParser(description="Verificador local de openai/math")
    ap.add_argument("--resumen", action="store_true")
    ap.add_argument("--reconstruir", action="store_true", help="vuelve a leer el repo")
    ap.add_argument("--buscar")
    ap.add_argument("--familia", type=int)
    ap.add_argument("--reto")
    ap.add_argument("--verificar", action="store_true", help="con --familia verifica todos sus retos")
    ap.add_argument("--timeout", type=int, default=180, help="minutos por reto")
    ap.add_argument("--historial", action="store_true")
    ap.add_argument("--lote", help="varios retos separados por coma, en orden")
    ap.add_argument("--solo-nanoda", metavar="RETO",
                    help="repite solo el segundo verificador sobre la última verificación VERIFICADO del reto")
    ap.add_argument("--reintentar-fallidos", action="store_true",
                    help="vuelve a verificar los retos cuyo último veredicto fue FALLO_BUILD, TIMEOUT o ERROR")
    a = ap.parse_args()
    if a.reintentar_fallidos:
        ultimo: dict[str, str] = {}
        for h in verificador.historial():
            ultimo[h["reto"]] = h["veredicto"]
        fallidos = [r for r, v in ultimo.items() if v in ("FALLO_BUILD", "TIMEOUT", "ERROR")]
        print(f"Retos a reintentar: {', '.join(fallidos) or '(ninguno)'}")
        a.lote = ",".join(fallidos) or None

    if sys.platform == "win32":
        import os
        os.system("")  # activa colores ANSI en la consola de Windows
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Lean imprime ∀, ℂ, etc.

    cat = catalogo.construir() if a.reconstruir else catalogo.cargar()

    if a.resumen:
        print(json.dumps(cat["resumen"], ensure_ascii=False, indent=2))
    if a.buscar is not None:
        for f in catalogo.buscar(cat, a.buscar):
            marca = "Lean" if f["tiene_lean"] else "    "
            print(f"{f['familia']}  [{marca}]  {f['titulo']}")
    if a.familia is not None:
        f = catalogo.familia(cat, a.familia)
        if f is None:
            print("No existe esa familia")
            return 1
        print(f"{f['familia']}. {f['titulo']}\n\n{f['resumen']}\n")
        for m in f["manuscritos"]:
            print(f"  - {m['titulo']}\n    {m['pdf']}")
        print(f"\nRetos Lean: {', '.join(f['retos']) or '(sin formalización)'}")
        if f.get("retos_vmf"):
            print(f"Retos de vertex-math-formalize: {', '.join(f['retos_vmf'])}")
        if a.verificar:
            for r in f["retos"] + f.get("retos_vmf", []):
                print(f"\n>>> verificando {r} ...")
                _imprimir(verificador.verificar_reto(r, timeout_min=a.timeout, eco=True))
    if a.reto:
        print(f">>> verificando {a.reto} ...")
        _imprimir(verificador.verificar_reto(a.reto, timeout_min=a.timeout, eco=True))
    if a.solo_nanoda:
        print(f">>> segundo verificador (nanoda) para {a.solo_nanoda} ...")
        _imprimir(verificador.solo_segundo_nucleo(a.solo_nanoda))
    if a.lote:
        resultados = []
        for r in [x.strip() for x in a.lote.split(",") if x.strip()]:
            print(f"\n>>> verificando {r} ...")
            res = verificador.verificar_reto(r, timeout_min=a.timeout, eco=True)
            _imprimir(res)
            resultados.append(res)
        print("\n===== RESUMEN DEL LOTE =====")
        for res in resultados:
            c = COLORES.get(res["veredicto"], "")
            print(f"{c}{res['veredicto']:<26}{FIN} {res['reto']}")
    if a.historial:
        for h in verificador.historial():
            print(f"{h['inicio']}  {h['reto']:<40} {h['veredicto']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
