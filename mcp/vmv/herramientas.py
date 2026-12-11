"""Lógica de las herramientas, compartida por el servidor MCP y la app web.

Funciones puras que devuelven dict/list listos para JSON.
"""
from __future__ import annotations

from . import catalogo, verificador

SEMAFORO = {
    "VERIFICADO": "verde",
    "VERIFICADO_SIN_ENUNCIADO": "amarillo",
    "PENDIENTE_REVERIFICAR": "amarillo",
    "TIMEOUT": "amarillo",
    "FALLO_BUILD": "rojo",
    "ERROR": "rojo",
    "ENUNCIADO_DISTINTO": "rojo",
    "CON_SORRY": "rojo",
    "AXIOMAS_EXTRA": "rojo",
    "RECHAZADO_SEGUNDO_NUCLEO": "rojo",
}


def _estado_familia(f: dict, estado: dict[str, str]) -> dict:
    vistos = {r: estado[r] for r in f["retos"] if r in estado}
    if not f["retos"]:
        color = "gris"          # OpenAI no la formalizó: no hay nada que verificar
    elif not vistos:
        color = "sin_verificar"
    else:
        colores = {SEMAFORO.get(v, "amarillo") for v in vistos.values()}
        if "rojo" in colores:
            color = "rojo"
        elif colores == {"verde"}:
            # todo lo verificado está bien; "parcial" si faltan retos de la familia
            color = "verde" if len(vistos) == len(f["retos"]) else "parcial"
        else:
            color = "amarillo"
    return {"semaforo": color, "veredictos": vistos}


def ficha(f: dict, estado: dict[str, str] | None = None, corta: bool = True) -> dict:
    estado = verificador.estado_actual() if estado is None else estado
    out = {
        "familia": f["familia"],
        "titulo": f["titulo"],
        "area": f.get("area", ""),
        "tiene_lean": f["tiene_lean"],
        "retos": f["retos"],
        "retos_vmf": f.get("retos_vmf", []),   # de una fuente extra (vertex-math-formalize), no de OpenAI
        **_estado_familia(f, estado),
    }
    if corta:
        out["resumen"] = f["resumen"][:300]
        out["num_manuscritos"] = len(f["manuscritos"])
    else:
        out["resumen"] = f["resumen"]
        out["manuscritos"] = f["manuscritos"]
    return out


def resumen_repo() -> dict:
    cat = catalogo.cargar()
    r = cat["resumen"]
    todo = verificador.estado_actual()
    # Los retos de OpenAI y los de las fuentes extra se cuentan aparte: los 27 de Inicio son de OpenAI.
    extra = {n for n, i in cat["retos"].items() if i.get("origen", "openai") != "openai"}
    estado = {r: v for r, v in todo.items() if r not in extra}
    conteo: dict[str, int] = {}
    for v in estado.values():
        conteo[v] = conteo.get(v, 0) + 1
    conteo_extra: dict[str, int] = {}
    for reto, v in todo.items():
        if reto in extra:
            conteo_extra[v] = conteo_extra.get(v, 0) + 1
    areas: dict[str, dict] = {}
    for f in cat["familias"]:
        a = areas.setdefault(f.get("area") or "Otras", {"area": f.get("area") or "Otras", "familias": 0, "con_lean": 0})
        a["familias"] += 1
        a["con_lean"] += int(f["tiene_lean"])
    return {
        "familias": r["familias"],
        "manuscritos_pdf": r["manuscritos"],
        "familias_con_formalizacion_lean": r["familias_con_lean"],
        "retos_lean_totales": r["retos_comparator"],
        "retos_de_fuentes_extra": r.get("retos_fuentes_extra", 0),
        "retos_extra_verificados_aqui": sum(1 for reto in todo if reto in extra),
        "veredicto_actual_por_reto_extra": conteo_extra,
        "retos_verificados_aqui": len(estado),
        "veredicto_actual_por_reto": conteo,
        "areas": sorted(areas.values(), key=lambda a: -a["familias"]),
        "nota": "Cada reto cuenta una vez, con su última verificación. retos_lean_totales son los de "
                "OpenAI; retos_de_fuentes_extra son enunciados de vertex-math-formalize para familias "
                "que OpenAI no formalizó. "
                "PENDIENTE_REVERIFICAR = veredicto de la v0.1 del comparador, que daba falsos "
                "ENUNCIADO_DISTINTO con `structure`; hay que volver a correrlo.",
    }


def buscar_resultados(texto: str = "", solo_con_lean: bool = False, limite: int = 15,
                      palabra_completa: bool = True, area: str = "") -> list[dict]:
    cat = catalogo.cargar()
    estado = verificador.estado_actual()
    hits = catalogo.buscar(cat, texto, solo_con_lean, 10_000, palabra_completa)
    if area:
        hits = [f for f in hits if f.get("area") == area]
    return [ficha(f, estado) for f in hits[:limite]]


def ver_familia(numero: int) -> dict:
    cat = catalogo.cargar()
    f = catalogo.familia(cat, numero)
    if f is None:
        return {"error": f"No existe la familia {numero}"}
    out = ficha(f, corta=False)
    out["detalle_retos"] = [cat["retos"][r] for r in f["retos"] + f.get("retos_vmf", [])]
    return out


def leer_enunciado_lean(reto: str) -> dict:
    cat = catalogo.cargar()
    if reto not in cat["retos"]:
        return {"error": f"No existe el reto {reto}"}
    return {"reto": reto, **cat["retos"][reto], "enunciado": catalogo.enunciado_lean(reto, cat["retos"][reto])}


def historial_verificaciones(reto: str = "") -> list[dict]:
    hist = verificador.historial(reto or None)
    return [
        {k: h.get(k) for k in ("id", "reto", "veredicto", "explicacion", "axiomas",
                                "enunciado_coincide", "diferencias", "inicio", "fin", "version",
                                "segundo_nucleo")}
        for h in hist
    ]
