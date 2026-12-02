# vertex-math-verify - prepara Lean en Windows: arreglo AINTLIB + lake update + cache de Mathlib + build de prueba
$root = Split-Path -Parent $PSScriptRoot   # la carpeta del proyecto, esté donde esté
# Correr desde cualquier directorio:  powershell -ExecutionPolicy Bypass -File <carpeta del proyecto>\scripts\preparar_lean.ps1
$Host.UI.RawUI.WindowTitle = "vertex-math-verify - preparando Lean"
$env:GIT_CONFIG_COUNT = "1"; $env:GIT_CONFIG_KEY_0 = "core.autocrlf"; $env:GIT_CONFIG_VALUE_0 = "false"
$env:Path = "$env:USERPROFILE\.elan\bin;C:\Program Files\Git\cmd;" + $env:Path
$log = "$root\resultados\logs\preparar_lean.log"
function Log { process { $_ | Out-File $log -Append -Encoding utf8; $_ } }
$lean = "$root\openai-math\lean"
"=== inicio $(Get-Date -Format s)" | Out-File $log -Encoding utf8

# PASO 0: AINTLIB trae un archivo con ':' en el nombre, imposible en Windows.
# Se excluye solo ese archivo con sparse-checkout; el resto del paquete queda igual.
$aint = "$lean\.lake\packages\AINTLIB"
$rev = "160e446617a2168c34c95bbe7a76c4105b392434"
if (Test-Path "$aint\.git") {
  "=== PASO 0: arreglo AINTLIB (sparse-checkout sin el archivo con ':')" | Log
  # protectNTFS=false SOLO en este repo: deja que el indice acepte el nombre; sparse evita escribirlo a disco
  git -C $aint config core.protectNTFS false
  git -C $aint sparse-checkout set --no-cone "/*" "!/2026-07-16T07:39:08Z" 2>&1 | ForEach-Object { "$_" } | Log
  git -C $aint checkout -f --detach $rev 2>&1 | ForEach-Object { "$_" } | Log
  "AINTLIB HEAD = $(git -C $aint rev-parse HEAD) (esperado $rev)" | Log
  "AINTLIB archivo problematico presente: $(Test-Path -LiteralPath "$aint\2026-07-16T07")" | Log
}

Set-Location $lean
"=== PASO 1: lake update (aplica los parches de compatibilidad, segun el README de OpenAI)" | Log
lake update 2>&1 | ForEach-Object { "$_" } | Log
"=== update_exit=$LASTEXITCODE $(Get-Date -Format s)" | Log
"=== PASO 2: lake exe cache get" | Log
lake exe cache get 2>&1 | ForEach-Object { "$_" } | Log
"=== cache_exit=$LASTEXITCODE $(Get-Date -Format s)" | Log
"=== PASO 3: build de prueba (Abhyankar-Sathaye)" | Log
lake build OAI.AlgebraicGeometry.AbhyankarSathaye.Counterexample 2>&1 | ForEach-Object { "$_" } | Log
"=== build_exit=$LASTEXITCODE $(Get-Date -Format s)" | Log
"=== VMV_FIN" | Log
