@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Apagar Fox LIVE
cd /d "%~dp0" || goto error

set "ORBITA_PORT=4175"
if exist ".env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
    for /f "tokens=* delims= " %%K in ("%%A") do (
      if /i "%%K"=="ORBITA_PORT" set "ORBITA_PORT=%%B"
    )
  )
)
for /f "tokens=1" %%P in ("%ORBITA_PORT%") do set "ORBITA_PORT=%%P"
if not defined ORBITA_PORT set "ORBITA_PORT=4175"

echo Apagando Fox LIVE ^(puerto %ORBITA_PORT%^)...
powershell -NoProfile -Command "$port=%ORBITA_PORT%; $clean=$false; try { Invoke-RestMethod -Method Post -Uri ('http://127.0.0.1:'+$port+'/shutdown') -Headers @{Origin=('http://127.0.0.1:'+$port)} -ContentType 'application/json' -Body '{}' -TimeoutSec 2 | Out-Null; $clean=$true; Start-Sleep -Milliseconds 700 } catch {}; $pids=@(); try { $pids += Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique } catch {}; try { $pids += Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*live/server.mjs*' -or $_.CommandLine -like '*live\server.mjs*' } | Select-Object -ExpandProperty ProcessId } catch {}; $pids = $pids | Where-Object { $_ -and $_ -gt 0 } | Select-Object -Unique; if ($pids.Count -gt 0) { foreach ($id in $pids) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }; Write-Host ('Fox apagado (PID: ' + ($pids -join ', ') + ')') } elseif ($clean) { Write-Host 'Fox apagado correctamente.' } else { Write-Host 'Fox no estaba encendido.' }"

echo.
timeout /t 2 /nobreak >nul
exit /b 0

:error
echo No se pudo apagar Fox. Revisa el mensaje anterior.
pause
exit /b 1
