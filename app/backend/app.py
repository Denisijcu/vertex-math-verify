"""Vertex Math Verify Studio — backend FastAPI.

Sirve la interfaz Angular (frontend/dist/browser) y una API sobre el mismo paquete
`vmv` que usa el servidor MCP. El agente habla con LM Studio (API compatible con OpenAI).

Variables de entorno:
  VMV_PUERTO      puerto de la app            (por defecto 8790)
  VMV_LLM_URL     API de LM Studio            (por defecto http://127.0.0.1:1234/v1)
  VMV_NO_ABRIR=1  no abrir el navegador al arrancar
"""
from __future__ import annotations

import json
import os
import sys
import threading
import webbrowser
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

APP_DIR = Path(__file__).resolve().parents[1]          # ...\app
ROOT = APP_DIR.parent                                  # ...\vertex-math-verify
sys.path.insert(0, str(ROOT / "mcp"))                  # paquete vmv compartido con el MCP
os.environ.setdefault("VMV_ROOT", str(ROOT))

from vmv import __version__, catalogo, config, herramientas, revision, verificador  # noqa: E402

PUERTO = int(os.environ.get("VMV_PUERTO", "8790"))
LLM_URL = os.environ.get("VMV_LLM_URL", "http://127.0.0.1:1234/v1").rstrip("/")
DIST = APP_DIR / "frontend" / "dist" / "browser"

app = FastAPI(title="Vertex Math Verify Studio", version=__version__)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", f"http://localhost:{PUERTO}", f"http://127.0.0.1:{PUERTO}"],
    allow_methods=["*"], allow_headers=["*"],
)


# ------------------------------------------------------------------ catálogo
@app.get("/api/salud")
def salud() -> dict:
    repo_ok = (config.REPO / "CONTENTS.md").exists()
    try:
        lake = config.find_lake()
    except FileNotFoundError:
        lake = None
    return {"version": __version__, "repo": repo_ok, "lake": bool(lake), "llm_url": LLM_URL}


@app.get("/api/resumen")
def resumen() -> dict:
    return herramientas.resumen_repo()


@app.get("/api/familias")
def familias(texto: str = "", area: str = "", solo_lean: bool = False, semaforo: str = "",
             limite: int = 400) -> list[dict]:
    res = herramientas.buscar_resultados(texto, solo_lean, 10_000, True, area)
    if semaforo:
        res = [f for f in res if f["semaforo"] == semaforo]
    return res[:limite]


@app.get("/api/familias/{numero}")
def familia(numero: int) -> dict:
    f = herramientas.ver_familia(numero)
    if "error" in f:
        raise HTTPException(404, f["error"])
    f["revisiones"] = {r: revision.resumen_revisiones(r) for r in f.get("retos", []) + f.get("retos_vmf", [])}
    return f


@app.get("/api/retos/{reto}/enunciado")
def enunciado(reto: str) -> dict:
    r = herramientas.leer_enunciado_lean(reto)
    if "error" in r:
        raise HTTPException(404, r["error"])
    return r


@app.get("/api/pdf")
def pdf(ruta: str) -> FileResponse:
    base = (config.REPO / "preprints").resolve()
    destino = (config.REPO / ruta).resolve()
    if base not in destino.parents or destino.suffix.lower() != ".pdf" or not destino.exists():
        raise HTTPException(404, "PDF no encontrado")
    return FileResponse(destino, media_type="application/pdf")


# ------------------------------------------------------------------ para matemáticos
class PedidoRevision(BaseModel):
    reto: str
    veredicto: str
    revisor: str
    afiliacion: str = ""
    comentario: str = ""
    lista: dict[str, str] = {}
    idioma: str = "es"


@app.get("/api/retos/{reto}/inventario")
def inventario(reto: str) -> dict:
    r = revision.inventario(reto)
    if "error" in r:
        raise HTTPException(404, r["error"])
    return r


@app.get("/api/retos/{reto}/informe")
def informe(reto: str, idioma: str = "es") -> PlainTextResponse:
    try:
        texto = revision.informe(reto, idioma)
    except KeyError:
        raise HTTPException(404, f"No existe el reto {reto}") from None
    nombre = f"{'report' if idioma == 'en' else 'informe'}-{reto}.md"
    return PlainTextResponse(texto, media_type="text/markdown; charset=utf-8",
                             headers={"Content-Disposition": f'attachment; filename="{nombre}"'})


@app.get("/api/revisiones")
def revisiones(reto: str = "") -> list[dict]:
    return revision.revisiones(reto)


@app.post("/api/revisiones")
def nueva_revision(p: PedidoRevision) -> dict:
    r = revision.guardar_revision(p.model_dump())
    if "error" in r:
        raise HTTPException(400, r["error"])
    return r


@app.get("/api/revisiones/exportar")
def exportar_revisiones() -> PlainTextResponse:
    texto = json.dumps(revision.revisiones(), ensure_ascii=False, indent=2)
    return PlainTextResponse(texto, media_type="application/json; charset=utf-8",
                             headers={"Content-Disposition": 'attachment; filename="revisiones-vertex-math-verify.json"'})


@app.get("/api/prioridades")
def prioridades(limite: int = 200) -> list[dict]:
    return revision.prioridades(limite)


# ------------------------------------------------------------------ verificaciones
class PedidoVerificacion(BaseModel):
    reto: str
    timeout_min: int = 240


@app.get("/api/historial")
def historial(reto: str = "") -> list[dict]:
    return herramientas.historial_verificaciones(reto)


@app.get("/api/verificaciones")
def verificaciones() -> dict:
    return {"trabajos": verificador.trabajos(), "ocupado": verificador.lake_ocupado()}


@app.post("/api/verificaciones")
def nueva_verificacion(p: PedidoVerificacion) -> dict:
    if p.reto not in catalogo.cargar()["retos"]:
        raise HTTPException(404, f"No existe el reto {p.reto}")
    ocupado = verificador.lake_ocupado()
    if ocupado:
        raise HTTPException(409, ocupado)
    return {"trabajo": verificador.iniciar(p.reto, p.timeout_min), "reto": p.reto}


@app.get("/api/verificaciones/{trabajo}")
def estado_verificacion(trabajo: str) -> dict:
    st = verificador.estado(trabajo)
    if st is None:
        raise HTTPException(404, "Trabajo desconocido (¿se reinició la app?). Mira el historial.")
    return st


# ------------------------------------------------------------------ agente (LM Studio)
SISTEMA = {
    "es": """Eres el asistente de Vertex Math Verify, de Vertex Coders. Respondes en español, \
claro y sencillo, para alguien que NO es matemático.

Contexto: OpenAI publicó 730 manuscritos matemáticos escritos por su IA (repo openai/math). \
Unos 250 traen una demostración en Lean, un lenguaje que una computadora puede comprobar \
paso a paso. OpenAI los marcó como "unchecked" (sin revisar). Esta app los revisa en la PC \
del usuario con tres preguntas: 1) ¿la prueba compila? 2) ¿hace trampa (sorry o axiomas \
extra)? 3) ¿demuestra exactamente lo que dice el enunciado oficial?

Reglas:
- Usa SIEMPRE las herramientas para datos del repo o de las verificaciones. Nunca inventes cifras.
- "familias_con_formalizacion_lean" son las que OpenAI formalizó, NO las verificadas aquí.
- VERIFICADO significa que la prueba en Lean es correcta para el enunciado formal de OpenAI; \
no garantiza que ese enunciado capture fielmente el paper.
- Al explicar un enunciado Lean: MvPolynomial (Fin n) ℂ son polinomios en n variables con \
coeficientes complejos; ≃ₐ[ℂ] es "isomorfo como álgebras"; ⧸ es un cociente; riemannZeta es \
la zeta de Riemann; s.re es la parte real de s. Si no estás seguro de algo, dilo.
- Si el usuario te escribe en inglés, responde en inglés.""",
    "en": """You are the assistant of Vertex Math Verify, by Vertex Coders. You answer in English, \
clearly and simply, for someone who is NOT a mathematician.

Context: OpenAI published 730 math manuscripts written by its AI (repo openai/math). About \
250 come with a proof in Lean, a language a computer can check step by step. OpenAI marked \
them "unchecked". This app checks them on the user's PC with three questions: 1) does the \
proof compile? 2) does it cheat (sorry or extra axioms)? 3) does it prove exactly what the \
official statement says?

Rules:
- ALWAYS use the tools for data about the repo or the verifications. Never make up numbers.
- "familias_con_formalizacion_lean" are the ones OpenAI formalized, NOT the ones verified here.
- VERIFICADO (verified) means the Lean proof is correct for OpenAI's formal statement; it does \
not guarantee that statement faithfully captures the paper.
- When explaining a Lean statement: MvPolynomial (Fin n) ℂ are polynomials in n variables with \
complex coefficients; ≃ₐ[ℂ] means "isomorphic as algebras"; ⧸ is a quotient; riemannZeta is \
the Riemann zeta function; s.re is the real part of s. If you are unsure of something, say so.
- Tool results use Spanish field names and verdicts; translate them for the user.
- If the user writes in Spanish, answer in Spanish.""",
}

ERRORES = {
    "es": {"lm": "LM Studio no responde en {u}. Abre LM Studio, carga un modelo con herramientas y activa el servidor local.",
           "rondas": "Me pasé de rondas de herramientas. Prueba a preguntar más concreto."},
    "en": {"lm": "LM Studio is not responding at {u}. Open LM Studio, load a tool-capable model and start the local server.",
           "rondas": "Too many tool rounds. Try a more specific question."},
}

TOOLS = [
    {"type": "function", "function": {"name": "resumen_repo",
        "description": "Cifras del repo openai/math y de las verificaciones hechas en esta máquina.",
        "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "buscar_resultados",
        "description": "Busca familias de resultados por palabras (en inglés funciona mejor: 'riemann', 'kakeya', 'graph').",
        "parameters": {"type": "object", "properties": {
            "texto": {"type": "string"}, "solo_con_lean": {"type": "boolean"}}, "required": ["texto"]}}},
    {"type": "function", "function": {"name": "ver_familia",
        "description": "Ficha completa de una familia por número (ej. 3 o 49).",
        "parameters": {"type": "object", "properties": {"numero": {"type": "integer"}}, "required": ["numero"]}}},
    {"type": "function", "function": {"name": "leer_enunciado_lean",
        "description": "Enunciado oficial en Lean de un reto (ej. 'AbhyankarSathaye').",
        "parameters": {"type": "object", "properties": {"reto": {"type": "string"}}, "required": ["reto"]}}},
    {"type": "function", "function": {"name": "historial_verificaciones",
        "description": "Veredictos de TODAS las verificaciones hechas en esta PC, ya contados. / Verdicts of ALL verifications run on this PC, already counted. Deja 'reto' vacío para la lista completa / Leave 'reto' empty for the full list.",
        "parameters": {"type": "object", "properties": {"reto": {"type": "string", "description": "Opcional, solo para un reto concreto / optional, one challenge only"}}}}},
]

FUNCIONES = {
    "resumen_repo": lambda a: herramientas.resumen_repo(),
    "buscar_resultados": lambda a: herramientas.buscar_resultados(a.get("texto", ""), bool(a.get("solo_con_lean")), 10),
    "ver_familia": lambda a: herramientas.ver_familia(int(a.get("numero", 0))),
    "leer_enunciado_lean": lambda a: herramientas.leer_enunciado_lean(str(a.get("reto", ""))),
    "historial_verificaciones": lambda a: _historial_compacto(str(a.get("reto", ""))),
}


def _historial_compacto(reto: str = "") -> dict:
    """Para el modelo: el conteo ya hecho y los retos agrupados por veredicto.
    Siempre va el total de la PC; si el modelo pide un reto, se añade ese aparte.
    (En inglés el modelo de 2B pasó reto='AbhyankarSathaye' sin que nadie lo pidiera
    y contestó que solo había uno.)"""
    todo = verificador.estado_actual()
    extra = {n for n, i in catalogo.cargar()["retos"].items() if i.get("origen", "openai") != "openai"}
    estado = {r: v for r, v in todo.items() if r not in extra}
    grupos: dict[str, list[str]] = {}
    for r, v in sorted(estado.items()):
        grupos.setdefault(v, []).append(r)
    out = {
        "total_retos_probados_en_esta_pc": len(estado),
        "conteo_por_veredicto": {v: len(rs) for v, rs in grupos.items()},
        "retos_por_veredicto": grupos,
        "nota": "Usa estos números tal cual / use these numbers as they are. VERIFICADO = verified. "
                "Son retos de OpenAI; los de vertex-math-formalize van aparte / these are OpenAI's challenges; "
                "vertex-math-formalize ones are listed separately.",
    }
    propios = {r: v for r, v in sorted(todo.items()) if r in extra}
    if propios:
        out["retos_vertex_math_formalize"] = propios
    if reto:
        out["reto_consultado"] = {"reto": reto, "veredicto": estado.get(reto, "SIN_VERIFICAR / not verified")}
    return out


def _para_modelo(nombre: str, resultado) -> str:
    if nombre == "resumen_repo" and isinstance(resultado, dict):
        resultado = {k: v for k, v in resultado.items() if k != "areas"}
    return json.dumps(resultado, ensure_ascii=False)[:6000]


class Mensaje(BaseModel):
    role: str
    content: str


class PedidoChat(BaseModel):
    mensajes: list[Mensaje]
    modelo: str = ""
    idioma: str = "es"


@app.get("/api/modelos")
async def modelos(idioma: str = "es") -> dict:
    try:
        async with httpx.AsyncClient(timeout=5) as c:
            r = await c.get(f"{LLM_URL}/models")
            r.raise_for_status()
            ids = [m["id"] for m in r.json().get("data", []) if "embed" not in m["id"]]
        return {"disponible": True, "modelos": ids}
    except Exception:  # noqa: BLE001
        return {"disponible": False, "modelos": [],
                "mensaje": ERRORES.get(idioma, ERRORES["es"])["lm"].format(u=LLM_URL)}


def _sse(obj: dict) -> str:
    return f"data: {json.dumps(obj, ensure_ascii=False)}\n\n"


@app.post("/api/chat")
async def chat(p: PedidoChat) -> StreamingResponse:
    async def flujo():
        idioma = p.idioma if p.idioma in SISTEMA else "es"
        err = ERRORES[idioma]
        mensajes = [{"role": "system", "content": SISTEMA[idioma]}] + [m.model_dump() for m in p.mensajes]
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(300, connect=5)) as c:
                for _ in range(6):  # como máximo 5 rondas de herramientas
                    cuerpo = {"messages": mensajes, "tools": TOOLS, "temperature": 0.2}
                    if p.modelo:
                        cuerpo["model"] = p.modelo
                    r = await c.post(f"{LLM_URL}/chat/completions", json=cuerpo)
                    r.raise_for_status()
                    msg = r.json()["choices"][0]["message"]
                    llamadas = msg.get("tool_calls") or []
                    if not llamadas:
                        yield _sse({"tipo": "texto", "texto": msg.get("content") or ""})
                        break
                    mensajes.append({"role": "assistant", "content": msg.get("content") or "",
                                     "tool_calls": llamadas})
                    for ll in llamadas:
                        nombre = ll["function"]["name"]
                        try:
                            args = json.loads(ll["function"].get("arguments") or "{}")
                        except json.JSONDecodeError:
                            args = {}
                        yield _sse({"tipo": "herramienta", "nombre": nombre, "args": args})
                        fn = FUNCIONES.get(nombre)
                        resultado = fn(args) if fn else {"error": f"Herramienta desconocida: {nombre}"}
                        mensajes.append({"role": "tool", "tool_call_id": ll.get("id", nombre),
                                         "content": _para_modelo(nombre, resultado)})
                else:
                    yield _sse({"tipo": "texto", "texto": err["rondas"]})
        except httpx.HTTPStatusError as exc:
            detalle = exc.response.text[:400]
            yield _sse({"tipo": "error", "mensaje": f"LM Studio {exc.response.status_code}: {detalle}"})
        except httpx.ConnectError:
            yield _sse({"tipo": "error", "mensaje": err["lm"].format(u=LLM_URL)})
        except Exception as exc:  # noqa: BLE001
            yield _sse({"tipo": "error", "mensaje": f"{type(exc).__name__}: {exc}"})
        yield _sse({"tipo": "fin"})

    return StreamingResponse(flujo(), media_type="text/event-stream")


# ------------------------------------------------------------------ interfaz
if DIST.exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="interfaz")


def main() -> None:
    import uvicorn

    if os.environ.get("VMV_NO_ABRIR") != "1":
        threading.Timer(1.5, lambda: webbrowser.open(f"http://localhost:{PUERTO}")).start()
    uvicorn.run(app, host="127.0.0.1", port=PUERTO, log_level="warning")


if __name__ == "__main__":
    main()
