# vertex-math-verify - primer lote de verificaciones reales
$root = Split-Path -Parent $PSScriptRoot   # la carpeta del proyecto, esté donde esté
# Espera a que preparar_lean.ps1 termine y luego verifica, del mas barato al mas pesado.
# Correr desde cualquier directorio:  powershell -ExecutionPolicy Bypass -File <carpeta del proyecto>\scripts\lote_inicial.ps1
$Host.UI.RawUI.WindowTitle = "vertex-math-verify - lote inicial"
$prep = "$root\resultados\logs\preparar_lean.log"
function PrepTexto {
  $u = [IO.File]::ReadAllText($prep, [Text.Encoding]::Unicode)
  $8 = [IO.File]::ReadAllText($prep, [Text.Encoding]::UTF8)
  return "$u`n$8"
}
Write-Host "Esperando a que termine la preparacion de Lean..."
while (-not ((PrepTexto) -match "VMV_FIN")) { Start-Sleep -Seconds 30 }
$t = PrepTexto
if (-not ($t -match "cache_exit=0")) { Write-Host "La cache de Mathlib fallo. Revisa $prep" -ForegroundColor Red; exit 1 }
$env:Path = "$env:USERPROFILE\.elan\bin;C:\Program Files\Git\cmd;" + $env:Path
Set-Location "$root\mcp"
$lote = "AbhyankarSathaye,PlaneColoring,HilbertCrouzeix,HadamardCubeFiber,TruffetCounterexample,FiniteCongruenceGraph,PlanarAndersonSpectrum,GrahamSpherical,KaplanskyDirectFiniteness,Hirsch,HadwigerCounterexample"
& .\.venv\Scripts\python.exe verificar.py --lote $lote --timeout 240 2>&1 | Tee-Object -FilePath "$root\resultados\logs\lote_inicial.txt"
Write-Host "=== LOTE TERMINADO $(Get-Date -Format s)" -ForegroundColor Green
