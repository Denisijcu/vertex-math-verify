"""Servidor MCP de vertex-math-verify (stdio).

Expone el catálogo de openai/math y el verificador Lean local a cualquier
cliente MCP (LM Studio, Claude Desktop, Vertex Agent).
"""
from __future__ import annotations

from mcp.server.fastmcp import FastMCP

from vmv import catalogo, herramientas, revision, verificador

mcp = FastMCP("vertex-math-verify")


@mcp.tool()
def resumen_repo() -> dict:
    """Cifras del repo openai/math y del estado de las verificaciones hechas en ESTA máquina.

    Ojo al leerlo: 'familias_con_formalizacion_lean' son las que OpenAI formalizó en Lean,
    NO las verificadas aquí. Lo verificado aquí está en 'retos_verificados_aqui'.
    """
    return herramientas.resumen_repo()


@mcp.tool()
def buscar_resultados(texto: str = "", solo_con_lean: bool = False, limite: int = 15,
                      palabra_completa: bool = True) -> list[dict]:
    """Busca familias de resultados por palabras (título, resumen, área o títulos de manuscritos).

    Ej.: texto="riemann", texto="kakeya", texto="matrix multiplication". Busca por palabra
    completa ("riemann" no trae "Riemannian"); si no hay nada, busca por fragmento.
    solo_con_lean filtra las que OpenAI formalizó en Lean. Cada resultado trae un semáforo:
    verde (verificado aquí), amarillo (pendiente/parcial), rojo (problema), sin_verificar, gris (sin Lean).
    """
    return herramientas.buscar_resultados(texto, solo_con_lean, limite, palabra_completa)


@mcp.tool()
def ver_familia(numero: int) -> dict:
    """Ficha completa de una familia (ej. 3): resumen, manuscritos (PDF), retos Lean y su veredicto local."""
    return herramientas.ver_familia(numero)


@mcp.tool()
def leer_enunciado_lean(reto: str) -> dict:
    """Enunciado oficial en Lean de un reto (el archivo de ComparatorChallenges con `sorry`).

    Úsalo para explicar en lenguaje humano QUÉ afirma exactamente el resultado.
    """
    return herramientas.leer_enunciado_lean(reto)


@mcp.tool()
def iniciar_verificacion(reto: str, timeout_min: int = 120) -> dict:
    """Lanza la verificación local de un reto en segundo plano y devuelve un id de trabajo.

    Pasos: compila la prueba (lake build), revisa axiomas (sorry o axiomas no permitidos)
    y compara el enunciado probado con el oficial. Puede tardar de minutos a horas.
    """
    cat = catalogo.cargar()
    if reto not in cat["retos"]:
        return {"error": f"No existe el reto {reto}"}
    ocupado = verificador.lake_ocupado()
    if ocupado:
        return {"error": ocupado}
    job = verificador.iniciar(reto, timeout_min)
    return {"trabajo": job, "reto": reto, "mensaje": "Verificación lanzada. Consulta con estado_verificacion."}


@mcp.tool()
def estado_verificacion(trabajo: str) -> dict:
    """Estado de un trabajo lanzado con iniciar_verificacion, con las últimas líneas del log."""
    st = verificador.estado(trabajo)
    if st is None:
        return {"error": "Trabajo desconocido (¿se reinició el servidor?). Revisa historial_verificaciones."}
    out = dict(st)
    if st["estado"] == "corriendo":
        logs = sorted(verificador.config.LOGS_DIR.glob(f"{st['reto']}-*.log"))
        if logs:
            out["log_reciente"] = verificador.cola_log(str(logs[-1]))
    return out


@mcp.tool()
def historial_verificaciones(reto: str = "") -> list[dict]:
    """Resultados guardados de verificaciones anteriores (todas, o las de un reto)."""
    return herramientas.historial_verificaciones(reto)


@mcp.tool()
def inventario_definiciones(reto: str) -> dict:
    """Lo que un matemático tiene que leer de un reto: las definiciones que escribió OpenAI
    (primero las que aparecen en el teorema) y los nombres de Mathlib/Lean que usa.
    Devuelve solo nombres y tipos; el código completo está en leer_enunciado_lean."""
    inv = revision.inventario(reto)
    if "error" in inv:
        return inv
    return {
        "reto": reto,
        "teoremas": inv["teoremas"],
        "lo_que_openai_dice_que_formalizo": inv["alcance_openai"],
        "definiciones_propias": [{"tipo": d["palabra"], "nombre": d["nombre"], "en_el_teorema": d["en_teorema"]}
                                 for d in inv["propias"]],
        "nombres_de_mathlib_y_lean": [e["nombre"] for e in inv["externos"]],
        "axiomas_declarados_en_el_reto": inv["axiomas_declarados"],
    }


@mcp.tool()
def revisiones_humanas(reto: str = "") -> list[dict]:
    """Veredictos de matemáticos sobre si el enunciado formal dice lo que promete el artículo:
    FIEL, MAS_DEBIL o DUDOSO. Ninguna máquina puede dar este veredicto."""
    return revision.revisiones(reto)


if __name__ == "__main__":
    mcp.run()
