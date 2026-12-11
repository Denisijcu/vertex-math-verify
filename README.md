# Vertex Math Verify Studio

**[Español](README.es.md)** · English

An independent, local auditor for [openai/math](https://github.com/openai/math), the repository where
OpenAI published 730 mathematics manuscripts written by an unreleased model. OpenAI marks its own Lean
catalogue as `review: status: unchecked`. This project checks it on your own computer, without trusting
OpenAI or us, and gives mathematicians tools for the one part no machine can decide.

> AI produces; Lean checks; your system audits.

## What it checks

For each of the 425 Lean challenges, four checks, in order. A challenge is green only if the first three
pass; the fourth is an extra layer of trust.

| Check | How | What it catches |
|---|---|---|
| 1. Does it compile? | `lake build <solution module>` | the proof has a logical gap |
| 2. No cheating? | `Lean.collectAxioms` on each theorem; only `propext`, `Classical.choice`, `Quot.sound` are allowed | `sorry`, or invented axioms |
| 3. Same statement? | the official challenge file is elaborated in its own namespace and every theorem, definition and structure it uses is compared with the solution's, with `isDefEq` | a correct proof of a *different*, easier theorem |
| 4. Second checker? | the theorem and everything it depends on are exported with [lean4export](https://github.com/leanprover/lean4export) and re-checked by [nanoda](https://github.com/ammkrn/nanoda_lib), an independent Lean kernel written in Rust | a bug in Lean's own kernel letting a bad proof through |

Every run uses a random tag (nonce) in its output markers, so a proof cannot print a fake "statement
matches" in advance.

## Results so far

23 challenges checked on one Windows PC, **all 23 green on all four checks**; 9 families complete.
nanoda re-checked **1,347,810 declarations** with no type errors.

| Family | Title (OpenAI) | Challenge | Declarations checked by nanoda |
|---|---|---|---|
| 003 | The quasi-Riemann hypothesis | `DirichletSevenEighths` | 125,027 |
| 003 | The quasi-Riemann hypothesis | `HeckeSevenEighths` | 124,996 |
| 003 | The quasi-Riemann hypothesis | `QuasiRiemannHypothesis` | 125,201 |
| 003 | The quasi-Riemann hypothesis | `SiegelZeros` | 122,700 |
| 005 | Irrationality of Catalan’s constant | `Catalan` | 88,413 |
| 007 | Ordinary two-point correlations and the corrected Elliott conjecture | `OrdinaryElliott` | 81,216 |
| 007 | Ordinary two-point correlations and the corrected Elliott conjecture | `OrdinaryTwoPointCorrelations` | 96,644 |
| 012 | Independent largest prime factors of consecutive integers | `JointDickman` | 90,454 |
| 049 | A stable-coordinate counterexample in four variables | `AbhyankarSathaye` | 13,555 |
| 049 | A stable-coordinate counterexample in four variables | `CommutingDerivations` | 15,323 |
| 049 | A stable-coordinate counterexample in four variables | `StableCoordinateFour` | 35,247 |
| 104 | Quasipolynomial algorithms for mean-payoff, stochastic and parity games | `RandomizedMeanPayoff` | 24,491 |
| 104 | Quasipolynomial algorithms for mean-payoff, stochastic and parity games | `TruffetCounterexample` | 8,072 |
| 105 | Perfect completeness for 2-to-1 games | `PerfectCompleteness` | 65,206 |
| 157 | Graph coloring, clique minors, and Colin de Verdière invariants | `HadwigerCounterexample` | 40,877 |
| 158 | The Euclidean plane cannot be colored with five colors | `PlaneColoring` | 18,649 |
| 172 | Classification of finite Euclidean Ramsey configurations | `GrahamSpherical` | 36,409 |
| 197 | A torsion-free group algebra that is not directly finite | `KaplanskyDirectFiniteness` | 82,066 |
| 206 | Finite lattice representation and undecidability | `FiniteCongruenceGraph` | 3,375 |
| 261 | Localization and delocalization in the Anderson model | `PlanarAndersonSpectrum` | 40,738 |
| 266 | Exactly three mutually unbiased bases in dimension six | `HadamardCubeFiber` | 20,175 |
| 325 | The complete Crouzeix conjecture | `HilbertCrouzeix` | 51,819 |
| 380 | Strongly polynomial-time linear programming | `Hirsch` | 37,157 |

Raw results, with dates, axioms and versions: [`resultados/verificaciones.json`](resultados/verificaciones.json).

## What "verified" does **not** mean

- **Formal statement versus the paper.** We compare against the Lean statement OpenAI wrote, not
  against the paper. If OpenAI formalized something weaker than the paper claims, no machine notices.
  That is for a mathematician to judge.
- **Relevance.** A proof that compiles says nothing about whether the result is important or settles the
  famous problem it names.
- **Families without Lean.** 128 of the 375 families have no Lean version; nothing here audits them.
- **Isolation.** The Lean build does not yet run in a sandbox.

## For mathematicians

Machines can now check that a proof is correct. Whether the Lean statement says what the paper promises
is yours to decide. The app's **Mathematicians** section is built for that:

- **Definition inventory.** For each challenge, the definitions OpenAI wrote, which are the ones to read,
  kept apart from the Mathlib names the community has already reviewed. Those that appear in the theorem
  are shown in full beside it. (For example, in the Hecke challenge the theorem is about a function
  `LFunction` defined in the challenge itself, not Mathlib's; that is exactly what deserves a look.)
- **Statement review.** The paper and OpenAI's own "Scope" text against the Lean statement, four
  questions (hypotheses, definitions, strength, quantifiers) and a signed verdict: **Faithful**,
  **Weaker** or **Doubtful**. Reviews stay on your machine; export them to share.
- **Reproducible report.** One Markdown file per challenge with the exact commit, Lean version, results
  and the commands to repeat everything yourself, including Lean's official
  [comparator](https://github.com/leanprover/comparator).
- **Where to start.** A queue that puts first the challenges the machines have already accepted, with the
  most custom definitions and that claim to settle a known problem.

No account, no telemetry, nothing leaves your computer.

## Requirements

- Windows 10/11 (the paths and scripts assume Windows; the Python code also runs on Linux).
- [elan](https://github.com/leanprover/elan) (Lean 4; the repository pins `v4.34.1`) and git.
- Python 3.12. The scripts look for `VMV_PYTHON`, then `D:\python312\python.exe`, then `py -3.12`.
  Every component installs into its own virtual environment; nothing global is touched.
- Disk: several tens of GB for Mathlib and the compiled proofs. Memory: each Lean process uses about
  8 GB and several run at once; 32 GB of RAM plus a large page file is recommended.
- Optional, for the fourth check: WSL with Ubuntu and Rust (for nanoda).
- Optional, for the Agent: [LM Studio](https://lmstudio.ai) with a model that can call tools (Gemma 4 12B
  or larger explains the mathematics well; small models make things up).

## Install

From the project folder, in PowerShell:

```powershell
# 1. OpenAI's repository, with Windows line endings turned off (otherwise its lakefile patches fail)
git -c core.autocrlf=false clone https://github.com/openai/math openai-math

# 2. Lean: Windows fix for the AINTLIB package, lake update, Mathlib cache, test build
powershell -ExecutionPolicy Bypass -File scripts\preparar_lean.ps1

# 3. Verifier and MCP server environment
powershell -ExecutionPolicy Bypass -File scripts\instalar_mcp.ps1

# 4. The app (the Angular interface is already compiled in app\frontend\dist)
app\instalar.bat
```

### Second checker (optional)

Inside WSL Ubuntu: install `build-essential` and Rust, then
`git clone https://github.com/ammkrn/nanoda_lib ~/nanoda && cd ~/nanoda && cargo build --release`.
Save the configuration below as `nanoda_stdin.json` in the Ubuntu home folder.

On Windows, build lean4export for the same Lean version:

```powershell
mkdir tools; cd tools
git clone --branch v4.34.0 --depth 1 https://github.com/leanprover/lean4export
cd lean4export
Set-Content lean-toolchain "leanprover/lean4:v4.34.1" -NoNewline
lake build
```

nanoda receives the export on standard input, so the Ubuntu instance does not need access to your
Windows drives. The command is set with `VMV_NANODA_CMD` (a JSON list); the default is
`["wsl","-d","Ubuntu-24.04","--","/home/sandbox/nanoda/target/release/nanoda_bin","/home/sandbox/nanoda_stdin.json"]`.

```json
{ "use_stdin": true, "num_threads": 4, "permitted_axioms": ["propext", "Classical.choice", "Quot.sound"],
  "unpermitted_axiom_hard_error": false, "nat_extension": true, "string_extension": true,
  "print_success_message": true, "stack_size_bytes": 1073741824 }
```

## Use

- **App:** `app\iniciar.bat` opens `http://localhost:8790`. Explore the 375 families, verify a challenge
  with live progress, review statements, download reports, ask the Agent. English and Spanish.
- **Command line**, from `mcp\`:
  `.venv\Scripts\python verificar.py --reto Catalan` · `--familia 105 --verificar` ·
  `--lote A,B,C` · `--resumen` · `--historial`.
- **MCP server** (`mcp\server.py`, stdio) for LM Studio or any MCP client: catalogue search, family
  pages, Lean statements, verification, history, definition inventory and human reviews.

Only one verification at a time: two Lean builds on the same folder step on each other.

### Extra sources (since 0.5.0)

The verifier can also read other Lean projects whose challenges follow OpenAI's format
(`ComparatorChallenges/<Name>.lean` + `.json`), such as vertex-math-formalize, a companion project that
writes statements for families OpenAI did not formalize. Create `fuentes_extra.json` in the project root (it is gitignored):

```json
{ "fuentes": ["E:\\vertex-math-formalize\\lean"] }
```

or set `VMV_FUENTES_EXTRA` (paths separated by `;`). Those challenges appear on their family's page with a
"Vertex Math Formalize" label, never counted as OpenAI's: `tiene_lean` and the 425 stay as they are. The verifier
only reads those projects; `lake` still writes its build output to their own `.lake` folder.

## Layout

```
app/          FastAPI backend + Angular 22 / Material 3 interface (dist/ ships compiled)
mcp/          verifier (vmv/), CLI (verificar.py), MCP server (server.py)
scripts/      Windows setup scripts
resultados/   verification history (logs, checks and reviews are not committed)
BITACORA.md   development log, in Spanish, including every mistake and how it was fixed
```

`openai-math/` (the clone) and `tools/` are downloaded separately and are not part of this repository.

## Attribution and license

This project is not affiliated with OpenAI. It downloads [openai/math](https://github.com/openai/math)
(Apache-2.0) and does not redistribute its manuscripts or Lean files; titles and summaries shown in the
app are read from that repository at run time. nanoda and lean4export are their authors' projects.
See [NOTICE](NOTICE).

Code in this repository: Apache License 2.0, © 2026 Vertex Coders LLC.
