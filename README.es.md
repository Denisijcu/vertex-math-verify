# Vertex Math Verify Studio

Español · **[English](README.md)**

Un auditor independiente y local para [openai/math](https://github.com/openai/math), el repositorio
donde OpenAI publicó 730 manuscritos de matemáticas escritos por un modelo que no ha lanzado. OpenAI
marca su propio catálogo Lean como `review: status: unchecked`. Este proyecto lo comprueba en tu propia
computadora, sin fiarse ni de OpenAI ni de nosotros, y da a los matemáticos herramientas para la única
parte que ninguna máquina puede decidir.

> La IA produce; Lean comprueba; tu sistema audita.

## Qué comprueba

A cada uno de los 425 retos Lean se le hacen cuatro comprobaciones, en orden. Un reto queda en verde
solo si pasa las tres primeras; la cuarta es una capa más de confianza.

| Comprobación | Cómo | Qué detecta |
|---|---|---|
| 1. ¿Compila? | `lake build <módulo de la solución>` | la prueba tiene un hueco lógico |
| 2. ¿Sin trampas? | `Lean.collectAxioms` sobre cada teorema; solo se permiten `propext`, `Classical.choice` y `Quot.sound` | `sorry` o axiomas inventados |
| 3. ¿Mismo enunciado? | el archivo oficial del reto se elabora en su propio espacio de nombres y cada teorema, definición y estructura que usa se compara con la de la solución, con `isDefEq` | una prueba correcta de *otro* teorema, más fácil |
| 4. ¿Otro verificador? | el teorema y todo lo que usa se exportan con [lean4export](https://github.com/leanprover/lean4export) y los revisa otra vez [nanoda](https://github.com/ammkrn/nanoda_lib), un núcleo de Lean independiente escrito en Rust | un error en el propio núcleo de Lean que deje pasar una prueba mala |

Cada corrida usa una etiqueta aleatoria (nonce) en sus marcas de salida, para que una prueba no pueda
imprimir de antemano un falso "el enunciado coincide".

## Resultados hasta ahora

23 retos comprobados en una PC con Windows, **los 23 en verde en las cuatro comprobaciones**; 9
familias completas. nanoda revisó **1.347.810 declaraciones** sin un solo error de tipos.

| Familia | Título (OpenAI) | Reto | Declaraciones revisadas por nanoda |
|---|---|---|---|
| 003 | The quasi-Riemann hypothesis | `DirichletSevenEighths` | 125.027 |
| 003 | The quasi-Riemann hypothesis | `HeckeSevenEighths` | 124.996 |
| 003 | The quasi-Riemann hypothesis | `QuasiRiemannHypothesis` | 125.201 |
| 003 | The quasi-Riemann hypothesis | `SiegelZeros` | 122.700 |
| 005 | Irrationality of Catalan’s constant | `Catalan` | 88.413 |
| 007 | Ordinary two-point correlations and the corrected Elliott conjecture | `OrdinaryElliott` | 81.216 |
| 007 | Ordinary two-point correlations and the corrected Elliott conjecture | `OrdinaryTwoPointCorrelations` | 96.644 |
| 012 | Independent largest prime factors of consecutive integers | `JointDickman` | 90.454 |
| 049 | A stable-coordinate counterexample in four variables | `AbhyankarSathaye` | 13.555 |
| 049 | A stable-coordinate counterexample in four variables | `CommutingDerivations` | 15.323 |
| 049 | A stable-coordinate counterexample in four variables | `StableCoordinateFour` | 35.247 |
| 104 | Quasipolynomial algorithms for mean-payoff, stochastic and parity games | `RandomizedMeanPayoff` | 24.491 |
| 104 | Quasipolynomial algorithms for mean-payoff, stochastic and parity games | `TruffetCounterexample` | 8.072 |
| 105 | Perfect completeness for 2-to-1 games | `PerfectCompleteness` | 65.206 |
| 157 | Graph coloring, clique minors, and Colin de Verdière invariants | `HadwigerCounterexample` | 40.877 |
| 158 | The Euclidean plane cannot be colored with five colors | `PlaneColoring` | 18.649 |
| 172 | Classification of finite Euclidean Ramsey configurations | `GrahamSpherical` | 36.409 |
| 197 | A torsion-free group algebra that is not directly finite | `KaplanskyDirectFiniteness` | 82.066 |
| 206 | Finite lattice representation and undecidability | `FiniteCongruenceGraph` | 3.375 |
| 261 | Localization and delocalization in the Anderson model | `PlanarAndersonSpectrum` | 40.738 |
| 266 | Exactly three mutually unbiased bases in dimension six | `HadamardCubeFiber` | 20.175 |
| 325 | The complete Crouzeix conjecture | `HilbertCrouzeix` | 51.819 |
| 380 | Strongly polynomial-time linear programming | `Hirsch` | 37.157 |

Los resultados completos, con fechas, axiomas y versiones, están en
[`resultados/verificaciones.json`](resultados/verificaciones.json).

## Lo que **no** quiere decir "verificado"

- **Enunciado formal frente al artículo.** Comparamos contra el enunciado Lean que escribió OpenAI, no
  contra el artículo. Si OpenAI formalizó algo más débil de lo que el artículo anuncia, ninguna máquina
  lo nota. Eso lo tiene que juzgar un matemático.
- **Relevancia.** Que una prueba compile no dice si el resultado es importante ni si resuelve el
  problema famoso que nombra.
- **Familias sin Lean.** 128 de las 375 familias no tienen versión en Lean; aquí no se auditan.
- **Aislamiento.** La compilación de Lean todavía no corre en un entorno aislado.

## Para matemáticos

Las máquinas ya pueden comprobar que una prueba es correcta. Si el enunciado en Lean dice lo que
promete el artículo lo deciden ustedes. La sección **Matemáticos** de la app está hecha para eso:

- **Inventario de definiciones.** En cada reto, las definiciones que escribió OpenAI, que son las que
  hay que leer, separadas de los nombres de Mathlib que ya revisó la comunidad. Las que aparecen en el
  teorema salen completas a su lado. (Por ejemplo, en el reto de Hecke el teorema habla de una función
  `LFunction` definida en el propio reto, no la de Mathlib: justo lo que merece una mirada.)
- **Revisión del enunciado.** El artículo y el texto "Scope" de la propia OpenAI frente al enunciado
  Lean, cuatro preguntas (hipótesis, definiciones, fuerza y cuantificadores) y un veredicto firmado:
  **Fiel**, **Más débil** o **Dudoso**. Las revisiones se quedan en su máquina; para compartirlas, se
  exportan.
- **Informe reproducible.** Un archivo Markdown por reto con el commit exacto, la versión de Lean, los
  resultados y los comandos para repetirlo todo por su cuenta, incluido el juez oficial de Lean,
  [comparator](https://github.com/leanprover/comparator).
- **Por dónde empezar.** Una cola que pone primero los retos que las máquinas ya aprobaron, con más
  definiciones propias y que dicen resolver un problema conocido.

Sin cuentas, sin telemetría: nada sale de su computadora.

## Requisitos

- Windows 10/11 (las rutas y los scripts suponen Windows; el código Python también corre en Linux).
- [elan](https://github.com/leanprover/elan) (Lean 4; el repositorio fija la `v4.34.1`) y git.
- Python 3.12. Los scripts buscan `VMV_PYTHON`, luego `D:\python312\python.exe` y luego `py -3.12`.
  Cada pieza se instala en su propio entorno virtual; no se toca nada global.
- Disco: varias decenas de GB para Mathlib y las pruebas compiladas. Memoria: cada proceso de Lean usa
  unos 8 GB y corren varios a la vez; se recomiendan 32 GB de RAM y una memoria virtual grande.
- Opcional, para la cuarta comprobación: WSL con Ubuntu y Rust (para nanoda).
- Opcional, para el Agente: [LM Studio](https://lmstudio.ai) con un modelo que sepa usar herramientas
  (Gemma 4 12B o más grande explica bien la matemática; los modelos pequeños se inventan cosas).

## Instalación

Desde la carpeta del proyecto, en PowerShell:

```powershell
# 1. El repositorio de OpenAI, sin los finales de línea de Windows (si no, fallan los parches de su lakefile)
git -c core.autocrlf=false clone https://github.com/openai/math openai-math

# 2. Lean: arreglo de Windows para el paquete AINTLIB, lake update, caché de Mathlib y compilación de prueba
powershell -ExecutionPolicy Bypass -File scripts\preparar_lean.ps1

# 3. Entorno del verificador y del servidor MCP
powershell -ExecutionPolicy Bypass -File scripts\instalar_mcp.ps1

# 4. La app (la interfaz Angular ya viene compilada en app\frontend\dist)
app\instalar.bat
```

### Segundo verificador (opcional)

Dentro de WSL Ubuntu: instala `build-essential` y Rust, y luego
`git clone https://github.com/ammkrn/nanoda_lib ~/nanoda && cd ~/nanoda && cargo build --release`.
Guarda la configuración de abajo como `nanoda_stdin.json` en la carpeta personal de Ubuntu.

En Windows, compila lean4export para la misma versión de Lean:

```powershell
mkdir tools; cd tools
git clone --branch v4.34.0 --depth 1 https://github.com/leanprover/lean4export
cd lean4export
Set-Content lean-toolchain "leanprover/lean4:v4.34.1" -NoNewline
lake build
```

nanoda recibe la exportación por la entrada estándar, así que la Ubuntu no necesita acceso a tus discos
de Windows. El comando se configura con `VMV_NANODA_CMD` (una lista JSON); por defecto es
`["wsl","-d","Ubuntu-24.04","--","/home/sandbox/nanoda/target/release/nanoda_bin","/home/sandbox/nanoda_stdin.json"]`.

```json
{ "use_stdin": true, "num_threads": 4, "permitted_axioms": ["propext", "Classical.choice", "Quot.sound"],
  "unpermitted_axiom_hard_error": false, "nat_extension": true, "string_extension": true,
  "print_success_message": true, "stack_size_bytes": 1073741824 }
```

## Uso

- **App:** `app\iniciar.bat` abre `http://localhost:8790`. Explora las 375 familias, verifica un reto
  con el progreso en vivo, revisa enunciados, descarga informes y pregúntale al Agente. En español y en
  inglés.
- **Línea de comandos**, desde `mcp\`:
  `.venv\Scripts\python verificar.py --reto Catalan` · `--familia 105 --verificar` ·
  `--lote A,B,C` · `--resumen` · `--historial`.
- **Servidor MCP** (`mcp\server.py`, stdio) para LM Studio o cualquier cliente MCP: búsqueda en el
  catálogo, fichas de familia, enunciados Lean, verificación, historial, inventario de definiciones y
  revisiones humanas.

Una sola verificación a la vez: dos compilaciones de Lean sobre la misma carpeta se pisan.

### Fuentes extra (desde la 0.5.0)

El verificador también puede leer otros proyectos Lean cuyos retos sigan el formato de OpenAI
(`ComparatorChallenges/<Nombre>.lean` + `.json`), como vertex-math-formalize, un proyecto compañero que escribe
enunciados para familias que OpenAI no formalizó. Crea `fuentes_extra.json` en la raíz del proyecto (está en el
`.gitignore`):

```json
{ "fuentes": ["E:\\vertex-math-formalize\\lean"] }
```

o define `VMV_FUENTES_EXTRA` (rutas separadas por `;`). Esos retos salen en la ficha de su familia con la etiqueta
"Vertex Math Formalize" y nunca cuentan como de OpenAI: `tiene_lean` y los 425 no cambian. El verificador solo lee
esos proyectos; `lake` sí guarda su compilación en el `.lake` de cada uno.

## Estructura

```
app/          backend FastAPI + interfaz Angular 22 / Material 3 (dist/ viene compilado)
mcp/          verificador (vmv/), línea de comandos (verificar.py), servidor MCP (server.py)
scripts/      scripts de instalación para Windows
resultados/   historial de verificaciones (los logs, los chequeos y las revisiones no se suben)
BITACORA.md   bitácora del desarrollo, con cada error y cómo se arregló
```

`openai-math/` (el clon) y `tools/` se descargan aparte y no forman parte de este repositorio.

## Atribución y licencia

Este proyecto no tiene relación con OpenAI. Descarga [openai/math](https://github.com/openai/math)
(Apache-2.0) y no redistribuye sus manuscritos ni sus archivos Lean; los títulos y resúmenes que muestra
la app se leen de ese repositorio al usarla. nanoda y lean4export son proyectos de sus autores. Ver
[NOTICE](NOTICE).

El código de este repositorio: Apache License 2.0, © 2026 Vertex Coders LLC.
