# vertex-math-verify - crea el entorno virtual del MCP (no toca paquetes globales)
$root = Split-Path -Parent $PSScriptRoot   # la carpeta del proyecto, esté donde esté
# Correr desde cualquier directorio:  powershell -ExecutionPolicy Bypass -File <carpeta del proyecto>\scripts\instalar_mcp.ps1
$log = "$root\resultados\logs\instalar_mcp.log"
Set-Location "$root\mcp"
"=== inicio $(Get-Date -Format s)" | Out-File $log -Encoding utf8
$py = $env:VMV_PYTHON; $pyArgs = @()
if (-not $py) { if (Test-Path 'D:\python312\python.exe') { $py = 'D:\python312\python.exe' } else { $py = 'py'; $pyArgs = @('-3.12') } }
& $py @pyArgs -m venv .venv *>> $log
& .\.venv\Scripts\python.exe -m pip install --upgrade pip *>> $log
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt *>> $log
& .\.venv\Scripts\python.exe -c "import importlib.metadata as m; print('mcp', m.version('mcp')); from mcp.server.fastmcp import FastMCP; print('FastMCP OK')" *>> $log
& .\.venv\Scripts\python.exe verificar.py --reconstruir --resumen *>> $log
"=== VMV_FIN $(Get-Date -Format s)" | Out-File $log -Append -Encoding utf8
