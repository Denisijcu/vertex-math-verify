# vertex-math-verify - reintenta los retos que fallaron (FALLO_BUILD, TIMEOUT, ERROR)
$root = Split-Path -Parent $PSScriptRoot   # la carpeta del proyecto, esté donde esté
# Espera a que el lote inicial termine. Correr desde cualquier directorio:
#   powershell -ExecutionPolicy Bypass -File <carpeta del proyecto>\scripts\reintentar_fallidos.ps1
$Host.UI.RawUI.WindowTitle = "vertex-math-verify - reintentos"
$lote = "$root\resultados\logs\lote_inicial.txt"
function Texto($p) { "$([IO.File]::ReadAllText($p, [Text.Encoding]::Unicode))`n$([IO.File]::ReadAllText($p, [Text.Encoding]::UTF8))" }
Write-Host "Esperando a que termine el lote inicial..."
while (-not ((Texto $lote) -match "RESUMEN DEL LOTE")) { Start-Sleep -Seconds 30 }
$env:Path = "$env:USERPROFILE\.elan\bin;C:\Program Files\Git\cmd;" + $env:Path
Set-Location "$root\mcp"
& .\.venv\Scripts\python.exe verificar.py --reintentar-fallidos --timeout 240 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath "$root\resultados\logs\reintentos.txt"
Write-Host "=== REINTENTOS TERMINADOS $(Get-Date -Format s)" -ForegroundColor Green
