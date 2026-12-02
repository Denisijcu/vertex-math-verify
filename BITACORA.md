# Bitácora — vertex-math-verify

## 2026-11-29 — Día 1

**Origen.** Nota de Infobae sobre los ~700 trabajos matemáticos de OpenAI. Se confirmó con
varias fuentes: el 6 de octubre de 2026 OpenAI subió 722 manuscritos a GitHub (openai/math),
retiró 3 al día siguiente por un error de signo y recibió críticas de matemáticos por publicar
en bloque sin revisión.

**Lo que encontramos en el repo (estado al 29-nov):**
- Licencia Apache-2.0.
- 730 manuscritos, 375 familias. Sigue creciendo: el 24-nov añadieron familias 379 y 380
  (afirman ω = 9/4, ETH falsa, LP fuertemente polinomial).
- 425 retos Comparator; 247 familias tienen alguna formalización Lean.
- El propio catálogo Lean dice `review: status: unchecked`.

**Decisión.** Construir un verificador local (Windows, carpeta E:) expuesto como MCP.
Comparator no corre en Windows (usa landrun/Landlock), así que reproducimos su núcleo:
build + axiomas + comparación del enunciado con `isDefEq`.

**Problema 1 — CRLF.** `lake exe cache get` falló con
`iut: failed to apply compatibility patch ... lake-manifest.json: patch does not apply`.
Causa confirmada leyendo el clon: git en Windows convirtió todo a CRLF (1164 líneas CRLF en
el parche de iut). Solución: reclonar con `core.autocrlf=false` vía variables
`GIT_CONFIG_COUNT/KEY_0/VALUE_0`, solo para esa ventana. Tras reclonar, los 11 parches de
compatibilidad aplicaron bien.

**Problema 2 — mcp 2.x.** La versión actual de `mcp` (2.3.0) renombró FastMCP a MCPServer.
Fijamos `mcp>=1.20,<2` en el venv del proyecto (Python 3.12, sin tocar paquetes globales).

**Problema 3 — nombre de archivo imposible en Windows.** La dependencia AINTLIB (commit
160e446) trae en su raíz un archivo llamado `2026-07-16T07:39:08Z`. Los `:` no son válidos en
NTFS y git para Windows aborta con `invalid path`. Revisamos desde la nube las 59 dependencias
del manifiesto y AINTLIB es la única afectada. Arreglo, solo en ese repo:
`core.protectNTFS=false` (el índice acepta el nombre) + `sparse-checkout` que excluye ese
archivo (no se escribe a disco). Queda en el commit exacto y sin el archivo.

**Error mío — `lake update`.** Recomendé saltar `lake update` para no mover versiones. Estaba
mal: el lakefile de OpenAI aplica 16 de sus parches de compatibilidad en el hook
`post_update`, que solo corre con `lake update`. Todas las dependencias directas están fijadas
a commits, así que `lake update` no mueve nada. Se siguió el README oficial y los 16 parches
aplicaron.

**Primer resultado real (14:05).** `AbhyankarSathaye` (familia 049, contraejemplo de
coordenada estable en 4 variables): **VERIFICADO** en Windows. Compila, el enunciado coincide
con el oficial y solo usa propext, Classical.choice y Quot.sound.

**Problema 4 — memoria.** `PlaneColoring` dio FALLO_BUILD con
`failed to read file ... Mathlib/...olean.private` (cada vez un archivo distinto, aunque existen).
Cada proceso `lean` compromete unos 7.7 GB y lake corre varios en paralelo; con LM Studio
(`llama-server`, 5.3 GB) cargado quedaban unos 10 GB de memoria comprometida libre. No es un
fallo de la prueba. Arreglo: reintento automático (hasta 3) cuando sale ese error, y
`--reintentar-fallidos` en la CLI. Lo ya compilado se conserva entre intentos.

**Lote inicial (29-nov, 14:03–16:47).** 12 corridas sobre 11 retos:
- VERIFICADO (8 retos): AbhyankarSathaye, HilbertCrouzeix, HadamardCubeFiber, PlanarAndersonSpectrum,
  GrahamSpherical, KaplanskyDirectFiniteness (53 min), HadwigerCounterexample (43 min) y
  PlaneColoring (verificado al reintentar; el primer intento fue el fallo de memoria).
- ENUNCIADO_DISTINTO (3): TruffetCounterexample, FiniteCongruenceGraph, Hirsch.
- Todos usan solo propext, Classical.choice y Quot.sound. Ningún sorry.

**Error mío — falso "ENUNCIADO_DISTINTO" (v0.1).** Los 3 "distintos" son justo los únicos
retos del lote que declaran `structure`. Mi chequeo copiaba el archivo del reto en el
namespace `VMVChallenge`, lo que crea un tipo nuevo (`VMVChallenge...Row`) que Lean nunca
considera igual al de la solución, aunque sean idénticos. **No eran errores de OpenAI.**
Arreglo (v0.2, `comparador.lean.txt`): renombrar `VMVChallenge.X → X` (incluidas las
proyecciones `.proj`) y recorrer cada estructura/definición/instancia/constructor del reto
que use el teorema, comparándolo con su gemela en la solución. Probado con 8 casos: estructura
idéntica → VERIFICADO; definición cambiada → "definición distinta: Row.sum"; campo extra →
"tipo distinto: Row.mk"; los 5 casos anteriores siguen bien.

## 2026-11-30 — Día 2 (madrugada)

**LM Studio + MCP.** Con vertex-math-vision **Q4_K_M** el modelo no llama herramientas (inventa
respuestas). Con la **Q8_0** sí llama `resumen_repo` y `buscar_resultados`. La cuantización le
quitó la habilidad de usar herramientas. Al explicar un enunciado Lean real se equivoca (confunde
número de variables con grado, coeficientes complejos con enteros): nunca vio Lean al entrenar.

**Fallos de las herramientas (corregidos, v0.2):**
- `resumen_repo` contaba corridas, no retos, y nombraba ambiguo `familias_con_lean`. El modelo
  dijo "247 familias verificadas aquí", cuando son las que OpenAI formalizó. Ahora cuenta cada
  reto una vez, con nombres claros, y marca los veredictos v0.1 como PENDIENTE_REVERIFICAR.
- Error mío: dije "9 verificados" y eran **8 retos distintos** (Abhyankar contado dos veces).
- La búsqueda "riemann" traía 7 de geometría riemanniana. Ahora busca por palabra completa,
  y si no encuentra nada, por fragmento.

**Memoria, confirmado.** Con LM Studio cargado, la familia 003 fallaba sin parar
(`failed to read file`). Hubo un momento con dos `lake` a la vez y 0.4 GB de memoria
comprometida libre. Con LM Studio descargado: 32 GB libres y compila sin fallos.
La app y el MCP ahora se niegan a lanzar una verificación si ya hay un `lake` corriendo.

**Vertex Math Verify Studio (app).** Denis pidió una interfaz para entender y explicar el
proyecto. Angular 22 + Material 3 + FastAPI, servida desde `app\backend`, puerto 8790.
Pantallas: Inicio (qué pasó, por qué importa, ejemplo real con las tres preguntas), Explorar
(375 familias con semáforo), Ficha (resumen, PDFs, enunciado Lean, verificar con progreso en
vivo), Agente (chat con LM Studio usando las mismas herramientas) e Historial. El código de las
herramientas se movió a `vmv\herramientas.py`, compartido por el MCP y la app.

**Pruebas del verificador** (proyecto Lean de juguete, Lean 4.34.1). Los 5 veredictos
salieron correctos: VERIFICADO, VERIFICADO con sección sin cerrar, CON_SORRY,
ENUNCIADO_DISTINTO (la prueba demuestra `n ≤ n+1` cuando el reto pide `n < n+1`) y
AXIOMAS_EXTRA (un axioma `magic : False` inventado).

**Hecho hoy:**
- `mcp\` con servidor MCP (7 herramientas) + CLI `verificar.py`.
- `scripts\preparar_lean.ps1` y `scripts\instalar_mcp.ps1`.
- venv del MCP instalado en Windows; catálogo construido en la máquina.
- Caché de Mathlib + build de prueba en curso (ventana visible, log en `resultados\logs`).

**Pendiente:**
- Primeras verificaciones reales.
- Conectar el MCP a LM Studio.
- Cierre: video promo (Manim) y libro.

**Pendiente — endurecer el auditor** (revisión con ojo de seguridad, 30-nov):
1. Marcadores con nonce aleatorio por corrida (hoy un módulo podría imprimir `VMV_STATEMENT_MATCH = true` al importarse y falsear el veredicto). Primero.
2. Segundo verificador independiente del kernel (como nanoda, usado en la certificación de Riemann).
3. Aislamiento (WSL/Docker) para pruebas de fuentes no confiables; Comparator usa landrun, que no existe en Windows.
Frase para video/libro: "La IA produce; Lean comprueba; tu sistema audita."

## 2026-11-30 — Día 2 (mañana y mediodía)

**Familia 003 — la hipótesis quasi-Riemann.** Compilaron 7,061 piezas (9,242 con SiegelZeros).
Con LM Studio cerrado igual hubo fallos de memoria (`failed to create thread`, `std::bad_alloc`,
`failed to read file`): 14 y luego 5, y los reintentos automáticos los recogieron. Veredictos:
- QuasiRiemannHypothesis: **VERIFICADO**. ζ(s) ≠ 0 si Re s > 7/8; solo axiomas estándar; enunciado coincide.
- DirichletSevenEighths: **VERIFICADO**. Lo mismo para todas las L-funciones de Dirichlet.
- SiegelZeros: **VERIFICADO**, con dos teoremas.
- HeckeSevenEighths: compiló, axiomas estándar, enunciado coincide, pero salió "ERROR". Repetido con v0.2.1.

**Error mío nº 4 — lector de axiomas.** Con nombres largos, Lean parte la lista de axiomas en
varias líneas y la expresión regular no tenía `re.S`. Arreglado en `verificador.py`, línea 41.

**Protocolo bilingüe.** Denis recordó que todo va en ES y EN. La app ya tiene selector ES/EN, que
recuerda la elección, y el agente responde en el idioma elegido. Pendiente: la versión EN de la
guía, el libro en ES y EN, y el video con los dos idiomas.

**Pendiente:** memoria virtual en E: (inicial 32768 MB, máximo 65536 MB) y reiniciar.

## 2026-11-30 — Día 2 (tarde)

**Lote corto.** TruffetCounterexample, FiniteCongruenceGraph e Hirsch (6 teoremas): **VERIFICADO**.
Los tres "ENUNCIADO_DISTINTO" de la v0.1 eran falsos positivos del comparador, no errores de OpenAI.

**Error mío nº 5 — el lector de salida esperaba solo 10 s.** En `_run()` el hilo que lee la salida de
Lean tenía `t.join(timeout=10)`. Con Hecke la lectura iba atrasada: el veredicto se calculó con el
texto a medias y en el log se mezclaron dos pasos, por eso salió un ERROR falso. Ahora
`t.join(timeout=600)`. Hecke repetido a las 13:40: **VERIFICADO** (build 7062 archivos, axiomas
estándar, enunciado coincide). El aviso `declaration uses sorry` de ese paso viene del archivo del
reto, que trae el enunciado con `sorry` a propósito; la solución no usa `sorryAx`.

**Agente de la app — 400 de LM Studio.** En la segunda vuelta el historial completo no cabía en el
contexto del modelo. Ahora el modelo recibe resultados compactos (máx. 6000 caracteres, sin la lista
de áreas) y, si LM Studio vuelve a fallar, la app muestra su mensaje exacto. Probado: responde.

**Agente — conteo.** El modelo de 2B dijo "13" y se saltó SiegelZeros. Ahora
`historial_verificaciones` entrega el conteo ya hecho y los retos agrupados por veredicto.

**Estado:** 15 retos probados, los 15 **VERIFICADO**.

**Memoria virtual en E: — hecho (20:47).** `E:\pagefile.sys` 32768–65536 MB, además del de C: (20 GB).
Tras reiniciar: memoria comprometible total 83.9 GB, libre 73.8 GB (antes 41.5 GB libres).
Error mío: el primer comando falló con `Type mismatch` porque los tamaños deben ser `[uint32]`.

**Agente en inglés — respondió "solo uno".** Con EN, el modelo de 2B llamó a `historial_verificaciones`
con `reto='AbhyankarSathaye'` (el ejemplo que aparece en otra herramienta) y contestó que solo había
uno. Arreglo: la herramienta siempre devuelve el total de la PC y, si se pide un reto, lo añade aparte;
la descripción de la herramienta ahora va en ES y EN y dice que deje `reto` vacío para la lista completa.

**Guía bilingüe (21:05).** La guía en Claude Docs ya tiene dos pestañas, Español y English, con el mismo contenido. En la pestaña EN el diagrama de las tres preguntas va como lista numerada, porque el diagrama tiene los textos en español. En la de ES se corrigió "Agente: chat en español" por "en español o en inglés".

**Endurecimiento 1 — nonce por corrida (v0.3.0, 21:40).** Antes el verificador creía cualquier línea
`VMV_STATEMENT_MATCH … = true` que apareciera en la salida. Ahora cada corrida inventa una etiqueta
aleatoria de 16 caracteres (`VMV_<nonce>_AXIOMS`, `_STATEMENT_MATCH`, `_DETAIL`), y solo valen las
líneas con esa etiqueta. Si un teorema aparece dos veces, el veredicto es ERROR ("posible
suplantación"). Probado con salida simulada: la línea falsa sin nonce se ignora. Falta la prueba real
con Lean (después de Catalan, con AbhyankarSathaye). Límite honesto: no frena a una solución que
instale su propio elaborador y lea el archivo de chequeo; para eso hacen falta el segundo verificador
y el aislamiento.

**Catalan — VERIFICADO (21:59).** La familia que se perdió al cerrar la ventana a las 13:29. Relanzada
desde la app a las 21:00; terminó en 59 min sin reintentos (lo compilado por la tarde quedó guardado).
Teorema `OAI.InternalCatalan.catalan_irrational`: build OK, axiomas estándar, enunciado coincide.
Van 16 retos, los 16 VERIFICADO. Denis decide que el video promo usará este ejemplo.
Prueba real del nonce (22:18–22:22): AbhyankarSathaye con v0.3.0 → **VERIFICADO**. En el log aparece
una sola marca de cada tipo con la etiqueta de la corrida (`VMV_dc89ef96eae4b73c_AXIOMS` y
`..._STATEMENT_MATCH`). Endurecimiento 1 cerrado.

**Familia 049 completa (22:50).** CommutingDerivations (22:31) y StableCoordinateFour (22:50),
**VERIFICADO** los dos con la v0.3.0, igual que AbhyankarSathaye. Es la primera familia con todos sus
retos verificados en esta PC. Van 18 retos probados, los 18 VERIFICADO.
Corrección (23:02): no fue la primera familia completa. En Explorar, con el filtro Verificado, salen 5
familias completas: 003 (quasi-Riemann, 4 retos), 005 (Catalan), 049, 206 (retículos finitos) y
261 (modelo de Anderson). Error mío por no contar las familias de un solo reto ni la 003.

## 2026-12-01 — Día 3 (madrugada)

**Familia 105 — PerfectCompleteness: VERIFICADO (00:38).** Conjetura 2 a 1 de Khot con completitud
perfecta. Teorema `OAI.PerfectCompleteness.Theorem11.exists_reduction`: build en 1 h 31 min sin
reintentos, axiomas estándar, enunciado coincide, nonce correcto (`VMV_5497be0704524274_…`, una marca
de cada tipo). Van 19 retos y 6 familias completas. En la ficha, la etiqueta de la familia seguía
"Sin revisar" justo después de terminar: pendiente comprobar si es solo falta de recargar la página.

**Video intermedio en Clipchamp (00:50).** Denis hace un paréntesis para un video de lo hecho, con voz en off. Guion en Claude Docs, en dos pestañas (Español y English): https://claude.ai/artifact/LoMW6FWTgyhgoYVXDy5scR . El video Manim de Catalan sigue siendo el de cierre.

**Endurecimiento 2 — segundo verificador (plan, 12:00).** Usar nanoda (núcleo de Lean independiente,
en Rust; github.com/ammkrn/nanoda_lib) además del núcleo de Lean. Piezas: lean4export en la etiqueta
v4.34.0 (no hay v4.34.1; desde v4.35.0 viene dentro de Lean) compilado con toolchain v4.34.1 en
`E:\vertex-math-verify\tools\lean4export`, y nanoda compilado con Rust dentro de WSL Ubuntu-24.04
(Windows lo llama con `wsl -d Ubuntu-24.04 -- …`; WSL lee E: como /mnt/e). Exportar solo el teorema del
reto y sus dependencias. Primera prueba a mano con AbhyankarSathaye; después, cuarto sello en la app.
Intenté compilar nanoda en el entorno de Claude para pasarlo hecho y no se permitió: lo compila Denis.

**RandomizedMeanPayoff: VERIFICADO (12:29).** **OrdinaryElliott: FALLO_BUILD falso (13:28).** El log muestra
`std::bad_alloc` (memoria) en dos archivos, no un error de la prueba; llegó a 9547/9551. Error mío nº 6:
los reintentos automáticos solo reconocían "failed to read file". Ahora también `std::bad_alloc` y
`failed to create thread`. Hay que repetir OrdinaryElliott con la app reiniciada.

**Segundo verificador — primera prueba a mano: OK (21:02).** Rust 1.100.1 y nanoda_lib v0.4.33 en WSL
Ubuntu-24.04; lean4export v4.34.0 compilado con toolchain v4.34.1 en `tools\lean4export`.
La Ubuntu-24.04 de Denis está aislada (automount e interop apagados, fstab vacío) y se deja así: nanoda
recibe la exportación por stdin (`cmd /c "wsl -d Ubuntu-24.04 -- nanoda_bin config < archivo"`), sin
ver ningún disco de Windows. Config en `/home/sandbox/nanoda_stdin.json` (copia de
`resultados\checks\nanoda_stdin.json`). AbhyankarSathaye: exportación de 64 MB (solo el teorema y sus
dependencias), **"Checked 13555 declarations with no typechecker errors"**. El aviso "1 pretty printer
errors: Unable to print axioms" es de la impresión del resumen, no de la verificación.
Errores míos: (1) el primer comando lo corrió dentro de Ubuntu porque no dije "en PowerShell";
(2) `cat > …` dentro de `cmd /c` lo tomó cmd como redirección suya; se cambió por `tee`.
Siguiente: meterlo en el verificador como cuarto sello.

**Cuarto sello — segundo verificador en la app (v0.4.0, 21:10).**
- `config.py`: `LEAN4EXPORT` (tools\lean4export) y `NANODA_CMD` (wsl -d Ubuntu-24.04 -- nanoda_bin config),
  los dos sobrescribibles con `VMV_LEAN4EXPORT` y `VMV_NANODA_CMD`.
- `verificador.py`: paso 4 `_segundo_nucleo`, solo si Lean ya dio VERIFICADO. Exporta el teorema y lo que
  usa, comprueba que el teorema está en la exportación, se la pasa a nanoda por stdin y borra el .ndjson
  al terminar. Estados: ok / rechaza / error / no_disponible. Solo "rechaza" (nanoda corrió y no aceptó
  la prueba) cambia el veredicto a RECHAZADO_SEGUNDO_NUCLEO (rojo). Un fallo de herramientas no tumba
  un VERIFICADO: queda anotado para revisarlo. El progreso tiene un paso nuevo, "segundo".
- App: cuarto sello "¿Otro verificador?" / "Second checker?", fila "Segundo verificador" en la ficha,
  ES y EN. Los 19 resultados anteriores muestran el cuarto sello vacío hasta repetirlos.
- CLI (`verificar.py`): imprime la línea del 2º núcleo.
Despliegue: el `tar` del frontend falló al principio porque el bridge no permite borrar archivos y tar
borra antes de escribir; con `--overwrite` funcionó. md5 de puertas.ts e index.html iguales a la build.
Prueba del cuarto sello (21:23–21:26): AbhyankarSathaye con v0.4.0 → VERIFICADO con
`segundo_nucleo = {estado: ok, nanoda, 61.2 MB, 13555 declaraciones}`; los cuatro sellos en verde en la
app; el .ndjson se borró solo. Endurecimiento 2 cerrado. Quedan 19 VERIFICADO de antes sin cuarto sello
y OrdinaryElliott por repetir (bad_alloc).

**Herramientas para matemáticos (21:50).** Idea de Denis: dar a los matemáticos recursos para la parte
que solo ellos pueden hacer: juzgar si el enunciado en Lean dice lo que promete el artículo.
- `mcp\vmv\revision.py` (nuevo): `inventario(reto)` (declaraciones del archivo del reto con su espacio de
  nombres; las que aparecen en el enunciado del teorema van primero; nombres de Mathlib/Lean detectados en
  el texto, con enlace a la documentación; sección "Scope" de lean/docs/NNN.md), revisiones humanas
  (FIEL / MAS_DEBIL / DUDOSO, cuatro preguntas, nombre, afiliación, comentario, commit de openai/math y
  veredicto de la máquina) en `resultados\revisiones.json` (excluido del repo: lleva nombres),
  `informe(reto, idioma)` en Markdown con versiones exactas y comandos para reproducir (incluido
  `#print axioms` y el comparator oficial), y `prioridades()`.
- `app.py`: /api/retos/{reto}/inventario, /api/retos/{reto}/informe, GET/POST /api/revisiones,
  /api/revisiones/exportar, /api/prioridades; /api/familias/{n} trae el resumen de revisiones.
- `server.py` (MCP): herramientas `inventario_definiciones` y `revisiones_humanas`.
- App: página "Matemáticos / Mathematicians" (qué ofrece y cola "Por dónde empezar"), página
  "Revisar el enunciado" (artículo frente a Lean, definiciones que usa el teorema completas, inventario,
  sellos de las máquinas, informe, formulario y revisiones anteriores), y en cada ficha los botones
  "Revisar el enunciado" e "Informe" y la línea "Revisión humana". Todo en ES y EN.
- Probado en la nube con los datos reales del repo: API, validación, capturas de escritorio y móvil
  (ES/EN), sin errores de consola, y el formulario de punta a punta. Desplegado con md5 verificados.
Error mío corregido en la prueba: los radio con `[name]` de ngModel no ponían `name` en el HTML (el
navegador no los agrupaba); ahora usan `[attr.name]` y `(change)`.

**Lote del cuarto sello (21:31–23:31).** 20 retos repetidos con la v0.4.0: los 20 VERIFICADO.
OrdinaryElliott ya compila (era el bad_alloc; esta vez sin reintentos). En total 21 retos VERIFICADO y
**20 con nanoda ok: 1.136.221 declaraciones revisadas por el segundo núcleo, ni un error de tipos**. Las
exportaciones más grandes: QuasiRiemann, Dirichlet y Hecke, ~1,6 GB cada una (~125.000 declaraciones).
Los .ndjson se borraron solos.
**RandomizedMeanPayoff: nanoda "error", no rechazo.** `thread 'thread_3' has overflowed its stack`: la pila
de 32 MB por hilo no alcanzó (recursión profunda). El veredicto VERIFICADO de Lean se mantuvo, como estaba
diseñado. Arreglo: `stack_size_bytes = 1073741824` (1 GB por hilo) en `nanoda_stdin.json`, como
recomienda el README de nanoda para pruebas con recursión profunda. Hay que copiar la config a Ubuntu y
repetir ese reto.
RandomizedMeanPayoff repetido con 1 GB de pila (23:52): **nanoda ok, 24.491 declaraciones**. Quedan
**21 retos, los 21 con los cuatro sellos en verde; 1.160.712 declaraciones revisadas por nanoda**.
Buscador de Explorar: ahora también encuentra por nombre de reto (`catalogo.buscar` incluye `f["retos"]`).
Lo pidió Denis al buscar "RandomizedMeanPayoff" y no salir nada.
**Error mío nº 7:** `historial_verificaciones` (herramientas.py) devolvía una lista fija de campos y no
incluía `segundo_nucleo`, así que la app mostraba el cuarto sello vacío en todo lo verificado desde la
terminal (solo se veía en las verificaciones lanzadas desde la propia app). Añadido el campo.

## 2026-12-02 — Día 4

**Lote nocturno:** OrdinaryTwoPointCorrelations (familia 007 completa) y JointDickman (familia 012):
VERIFICADO con los cuatro sellos. Van **23 retos, los 23 con los cuatro sellos**.

**Pulido de la app (11:00).**
- Fórmulas LaTeX dibujadas con KaTeX (sin internet) en títulos, resúmenes, manuscritos, el "Scope" y la
  cola de prioridades (`latex.ts`, pipe que escapa el texto y solo deja pasar el HTML de KaTeX).
- `catalogo.py`: `html.unescape` en títulos y resúmenes ("c &gt; 0" salía tal cual); catálogo reconstruido.
- Ficha: al terminar una verificación vuelve a pedir la familia, para que su etiqueta (p. ej. "Sin
  revisar" → "Verificado") cambie sin recargar.
- Tarjeta de Inicio: los cuatro sellos pasan a 2 × 2 cuando no caben (container query); texto con
  "7.061 piezas" y "125.201 declaraciones" de nanoda.
- Agente: Gemma 4 12B por defecto si está en LM Studio, con una nota que explica por qué.
- Móvil: el selector ES/EN se salía de la pantalla con la sección nueva; ahora cabe.
Probado en la nube con capturas (escritorio, móvil, ES y EN), sin errores de consola.

**Guía actualizada (ES y EN).** Cuarto sello (nanoda) explicado tras las tres preguntas; "Un solo
verificador" pasa a "Aislamiento" (lo único que queda de endurecer); veredicto nuevo "Rechazado por el
segundo verificador"; "Los cuatro sellos"; sección nueva "Para matemáticos / For mathematicians"; tabla
de pantallas con Matemáticos, ficha con Revisar el enunciado e Informe, y el agente con Gemma 4 12B;
cuidados de memoria y LM Studio al día.

**Preparación del repo (11:20).**
- `README.md` (inglés) y `README.es.md` (español), pensados para matemáticos: qué comprueba, resultados
  (23 retos, 9 familias completas, 1.347.810 declaraciones revisadas por nanoda), lo que no garantiza,
  herramientas para matemáticos, requisitos, instalación (incluido el segundo verificador) y uso.
- `LICENSE` Apache-2.0 (la misma de openai/math; texto copiado de su LICENSE) y `NOTICE` con la
  atribución: sin relación con OpenAI, no se redistribuyen sus manuscritos ni sus archivos Lean.
- Scripts sin rutas fijas: los .ps1 usan la carpeta del proyecto (`$PSScriptRoot`), y `instalar_mcp.ps1`
  e `instalar.bat` buscan Python en `VMV_PYTHON`, luego `D:\python312` y luego `py -3.12`.
- `.gitignore`: además, `resultados/catalogo.json` (se regenera y lleva textos de OpenAI) y la copia
  vieja de la guía. Sin secretos en el código (revisado con grep).
