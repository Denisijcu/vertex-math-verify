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

**Video Manim (11:35).** `video/math_verify.py`, escenas `MathVerifyPromoES` y `MathVerifyPromoEN` (~60 s
cada una): el gancho ("review: status: unchecked" / ¿Quién revisa a la IA?), la constante de Catalan
(las sumas parciales saltando hacia G = 0.9159655…), el enunciado Lean de OpenAI, los cuatro sellos
encendiéndose, los resultados (23 retos, 9 familias, 1.347.810 declaraciones, 0 errores), la parte
honesta con las herramientas para matemáticos, y el cierre. Sin LaTeX (solo Text con Unicode).
No se pudo renderizar en el entorno de Claude (Manim necesita pango, no instalable allí) ni escribir en
F:\vertex-videos (acceso denegado): se comprobó con una ejecución simulada (52 animaciones por idioma,
sin errores de Python). Lo renderiza Denis con su venv. `video/media/` excluido del repo.

**Libro (12:20).** Dos ediciones con la maquinaria del libro de GovSec (copiada con robocopy, sin
manuscritos), en `libro\` (excluida del repo):
- English (principal): *Who Checks the AI? — Auditing OpenAI's AI-Written Mathematics with Lean on a
  Home PC*. Interior 6x9 de 89 páginas, EPUB, portada paperback (lomo 0,200 in) y eBook, `kdp-listing.md`.
- Spanish: *¿Quién revisa a la IA? — Auditar en tu PC, con Lean, las matemáticas que escribió la IA de
  OpenAI*. 90 páginas, EPUB, portadas, `kdp-ficha.md`.
- Dedicado a la madre de Denis. Diez capítulos, cada uno con "What to take away" / "Lo que te llevas de
  aquí"; apéndices A (los 23 retos), B (repítelo tú), C (glosario) y D (código del verificador, generado
  con `gen_apendice_c.py` desde `mcp\`). Narra Denis; los errores de Claude van con su nombre.
- Portada nueva (`portada\build_art.py`): 425 celdas, una por reto, 23 en cian; los cuatro sellos (el
  segundo núcleo en ámbar) y la serie de Catalan.
- Sin glifos faltantes ni líneas desbordadas. `⦃` no está en DejaVu Sans Mono: en el apéndice D del PDF se
  imprime `⦃`, que para `re` es lo mismo. En el EPUB la fórmula de Catalan va en texto plano.
- Correcciones antes de compilar: quité "los primeros fuera de OpenAI" (no lo sabemos), "sin más fallos de
  memoria tras el archivo de paginación" (OrdinaryElliott dio bad_alloc después) y "100 GB libres" (no medido).
- Los `cap-*.md` viejos de la carpeta English quedaron en `libro\_to_delete\` (el bridge no borra).
- Orden de cierre: bitácora ✓ → video (Manim escrito, falta render; guion de Clipchamp ✓) → libro
  (compilado, falta revisión de Denis y publicar en KDP).

**KDP (2 dic, 21:40).** Edición inglesa *Who Checks the AI?* enviada: eBook 9,99 USD (KDP Select) y
paperback 14,99 USD, los dos "In review". La española no se pudo crear: KDP marca el límite semanal de
títulos nuevos, que se reinicia el domingo a las 00:00 UTC (sábado 7:00 PM en Miami). Pendiente para
entonces: eBook en español y después, desde su ficha, "+ Create paperback" (90 páginas).

## Día 5 — 4 de diciembre de 2026

**Versión 0.5.0: fuentes extra (vertex-math-formalize).** Denis pidió probar en esta app los retos del proyecto aparte
`E:\vertex-math-formalize` sin mezclar los proyectos. Cambios:
- `config.py`: `fuentes_extra()` lee `VMV_FUENTES_EXTRA` o `fuentes_extra.json` en la raíz (gitignored, son rutas de esta
  PC) y solo acepta carpetas con `ComparatorChallenges/`. `lean_dir_de(info)` dice en qué proyecto Lean vive un reto.
- `catalogo.py`: los retos de una fuente extra llevan `origen`, `lean_dir` y `familia_vmf`, y van a `retos_vmf` de su
  familia. `tiene_lean` y `retos_comparator` (425) siguen siendo solo de OpenAI. Si un nombre choca con uno de OpenAI,
  se descarta y se anota. El catálogo se reconstruye si cambian las fuentes o sus `.json`.
- `verificador.py`: `lake build`, axiomas, enunciado y lean4export corren con `cwd` = el proyecto del reto. Los
  archivos de chequeo, logs y exportaciones siguen en `resultados/` de esta app: en la fuente extra solo escribe
  `lake`, en su propio `.lake`. El resultado guarda `origen`.
- `revision.py`: inventario, revisiones (con `origen` y `commit_origen`), prioridades e informe reproducible con
  instrucciones propias para la fuente extra (no habla de openai/math ni del Scope de OpenAI).
- `herramientas.py`, `app.py`, `verificar.py`: `retos_vmf` en la ficha, en las revisiones y en `--familia --verificar`.
  `resumen_repo` añade `retos_de_fuentes_extra`.
- Interfaz: en la ficha, aviso azul "OpenAI no formalizó esta familia…" y etiqueta "Vertex Math Formalize" en cada reto;
  en "Revisar el enunciado", aviso y texto de definiciones propias que no dice "las escribió OpenAI".
- Probado en el entorno de Claude con un clon de openai/math y la carpeta de vertex-math-formalize: 425 retos de
  OpenAI + 5 extra, sin choques; familias 029/164/201/239 con sus retos, la 005 igual que antes; sin errores de consola.
  Capturas revisadas (ficha 029 y revisión de ArtinNecessity). Lean no se pudo correr allí: lo prueba Denis.
- Despliegue: `dist` viejo movido a `_to_delete\dist-0.4.0` (el bridge no borra), `.gitignore` con
  `fuentes_extra.json` y `_to_delete/`. README (EN/ES) con la sección de fuentes extra.

**Verificaciones nocturnas de Denis (2–3 dic), apuntadas el 4 dic.** Cuatro retos más de OpenAI, todos `VERIFICADO` con
los cuatro sellos:
- `DeligneDrinfeld` (familia 008): nanoda ok, 63.913 declaraciones.
- `BogomolovPopInjectivity` (009): nanoda ok, 46.652.
- `OstmannComplete` (013): nanoda ok, 100.759.
- `OstmannPrimes` (013): nanoda ok, 148.846.
Total: **27 retos de OpenAI**, todos con los cuatro sellos; **12 familias completas** (las 9 de antes más 008, 009 y 013);
**1.707.980 declaraciones** revisadas por nanoda, sin errores.
**Prueba de regresión de la 0.5.0:** `AbhyankarSathaye` otra vez `VERIFICADO`, nanoda 13.555 declaraciones, igual que el
1 de diciembre.
**Pendiente detectado:** el contador "retos verificados aquí" de Inicio cuenta todo el historial; cuando se verifiquen
retos de vertex-math-formalize se mezclarían con los de OpenAI. Hay que contar aparte (va con el cambio de etiquetas).
**Prueba 2 de la 0.5.0 (10:09): `ArtinNecessity`, primer reto de vertex-math-formalize.** `VERIFICADO` con los cuatro
sellos: compila en `E:\vertex-math-formalize\lean`; axiomas `propext, Classical.choice, Quot.sound`; **enunciado:
coincide** (el comparador puso el reto en `VMVChallenge` y comparó `Admissible` y el teorema con los de `Necessity.lean`);
nanoda ok, 9263 declaraciones, 31,4 MB. Es la primera vez que este verificador revisa un reto que no es de OpenAI.

**0.5.1: etiquetas y contadores separados.** La etiqueta gris pasa a "Sin Lean de OpenAI" / "No Lean from OpenAI"; al
lado, una etiqueta azul "Vertex Math Formalize: N de M verificados". En Explorar, "N retos de Vertex Math Formalize" en la
fila. El contador de Inicio (`retos_verificados_aqui`) y el historial que ve el agente cuentan solo retos de OpenAI; los
de vertex-math-formalize van en campos aparte (`retos_extra_verificados_aqui`, `retos_vertex_math_formalize`).
- Error de la ficha encontrado antes de que lo viera Denis: solo cargaba el estado de `f.retos`, así que la tarjeta de un
  reto de formalize no habría mostrado su resultado después de verificarlo. Ahora carga `retos` + `retos_vmf`.
- Error mío en la prueba: en `resumen_repo` usé `r` como variable del bucle y pisé el resumen (500 en /api/resumen). Lo vi
  en la prueba local y lo corregí antes de subirlo.
- Probado en el entorno de Claude con un historial de prueba (Catalan + ArtinNecessity): Inicio cuenta 1 de OpenAI y 1
  aparte; ficha 029 con la etiqueta "1 de 2 verificados"; sin errores de consola.
**Prueba 3 y comprobación visual de la 0.5.1 (10:14).** `ArtinPrimitiveRoots` → `CON_SORRY` ("Tiene huecos (sorry)"):
compila, y en los axiomas aparece `sorryAx`; los sellos 3 y 4 no se corren, como debe ser. En la app, tras reiniciar:
ficha 029 con "Sin Lean de OpenAI" + "Vertex Math Formalize: 1 de 2 verificados", `ArtinNecessity` con los cuatro sellos
(nanoda 9263) y `ArtinPrimitiveRoots` en rojo en el sello 2. Las tres pruebas de la 0.5.0/0.5.1 pasan.
- Texto de la tarjeta de sellos (10:15): decía "Solo es verde si pasa las tres preguntas", de antes de nanoda. Ahora: "Solo
  es verde si pasa las tres preguntas de Lean y el segundo núcleo (nanoda) no la rechaza" (fiel a la regla: un fallo de
  herramientas no pone rojo, solo un rechazo). También las ayudas del semáforo verde y rojo hablan de sellos. ES y EN.
- Pendiente (4 dic, 15:04, acordado con Denis): en la ficha, para veredictos `CON_SORRY`, pintar el sello 3 en verde
  cuando `enunciado_coincide` es verdadero (hoy se queda gris porque la ficha corta en el primer sello que falla).

## Día 6 — 9 de diciembre de 2026 (confirmado el 11)

**Problema: `PattersonFirstMoment` salió con 3 sellos y nanoda no corrió.** Verificación nocturna del 8 al 9 de diciembre,
con `--timeout 240`:
- 1.ª corrida (20:38 → 00:39): `FALLO_BUILD`. Lean salió con código 1 compilando
  `OAI.NumberTheory.CubicMoment.Estimates.PublishedAngularHecke`. En la 2.ª corrida ese módulo compiló, así que
  probablemente fue un fallo pasajero (memoria).
- 2.ª corrida (01:14:39 → 05:14:39): `VERIFICADO` en Lean (compila; axiomas `propext, Classical.choice, Quot.sound`; los 3
  enunciados coinciden), pero `"segundo_nucleo": {"estado": "error", "detalle": "se acabó el tiempo"}`.
- Causa: el paso 4 llamaba `_segundo_nucleo(info, log, restante())`, o sea, nanoda solo tenía **lo que le sobraba al
  build**. El build se comió casi las 4 horas y a `lean4export` le quedaron unos 3 minutos. Terminó exactamente a los
  240 minutos, sin llegar a nanoda.
- Bug extra: al acabarse el tiempo, `subprocess.run(..., timeout=)` mataba `lake` pero no a su hijo `lean4export`. El
  `.ndjson` se quedó abierto, el `finally` no lo pudo borrar y quedó un `PattersonFirstMoment.ndjson` a medias de 694 MB
  en `resultados\checks\` (lo borró Denis a mano).

**Arreglo (aplicado por Claude el 9 dic; la versión sigue en 0.5.1):**
- `config.py`: `NANODA_TIMEOUT_MIN` (por defecto 120, variable de entorno `VMV_NANODA_TIMEOUT_MIN`). nanoda tiene ahora
  su propio tiempo, aparte del build.
- `verificador.py`:
  - el paso 4 usa `config.NANODA_TIMEOUT_MIN * 60` en vez de `restante()`;
  - `lean4export` corre con `Popen` y, si se acaba el tiempo, `_matar_arbol()` mata `lake` y todo lo que lanzó
    (`taskkill /T /F` en Windows), para que no queden huérfanos;
  - nueva `solo_segundo_nucleo(reto)`: toma la última verificación `VERIFICADO` del reto, repite solo lean4export +
    nanoda (Lean ya compilado en `.lake`) y reemplaza esa misma entrada del historial (mismo `id`, sin duplicar).
- `verificar.py`: nueva opción `--solo-nanoda RETO`.
- Comprobado por Denis: una sola línea `NANODA_TIMEOUT_MIN` en `config.py` y `py_compile` sin errores en los 3 archivos.

**Resultado: `PattersonFirstMoment` con los cuatro sellos.** `verificar.py --solo-nanoda PattersonFirstMoment` (9 dic,
11:26), corriendo a la vez que el build de `TotientAsymptotic`:
- `lean4export`: exportación completa de **1.154,3 MB** (la de la noche la cortaron en 694 MB, ~60 %).
- nanoda: `Checked 108517 declarations with no typechecker errors`, código 0 → `"estado": "ok"`, **108.517
  declaraciones**. Es el reto más grande revisado hasta ahora.
- nanoda también imprimió `1 pretty printer errors: ["Unable to print axioms"]`: es el impresor, que no pudo *mostrar*
  los axiomas. No afecta la revisión de tipos (los axiomas ya los comprobó Lean).
- Entrada `PattersonFirstMoment-20261209-011439` en `verificaciones.json`: `VERIFICADO` + `2º núcleo (nanoda): ok
  108517 declaraciones, 1154.3 MB`.

**Notas:**
- Las líneas `warning: <paquete>: repository ... has local changes` que salen al principio de `lake build` y de
  `lake env lean4export` son normales y no afectan la verificación.
- En la consola, `2Âº nÃºcleo` es un problema de codificación: Python escribe UTF-8 y PowerShell lo lee como
  Windows-1252. Se arregla con `[Console]::OutputEncoding = [Text.Encoding]::UTF8` (o poniéndolo en `$PROFILE`).
- Pendiente: el resultado de `TotientAsymptotic` (arrancó el 9 dic a las 10:35) no está apuntado aquí.

**Verificación nocturna del 10 al 11 dic: `EgyptianFractions` (familia 025, "Short Egyptian fractions").** `VERIFICADO`
con los cuatro sellos, revisado el 11 dic a las 3:11 a. m. (captura de la ficha en la app, enviada por Denis):
- 9 teoremas `OAI.Problem337.*` (`egyptian_length_is_minimum`, `main_double_log_order`,
  `one_expansions_finite_and_bounded`, `counting_double_log_order`, `exact_marker_padding`, `every_exact_marker_occurs`,
  `quantitative_marked_length`, `missing_denominator_semantics`, `prescribed_denominator_corollary`).
- Axiomas: `propext, Classical.choice, Quot.sound`.
- nanoda: ok, **50.816 declaraciones**, sin errores.
- Es la primera corrida nocturna completa con el arreglo de nanoda (`NANODA_TIMEOUT_MIN`): el segundo núcleo corrió en
  la misma corrida, sin tener que usar `--solo-nanoda`.
- La familia 025 queda "Verificado en parte": falta `ShortEgyptianFractions` (todavía sin verificar). Revisión humana:
  ninguna todavía.
