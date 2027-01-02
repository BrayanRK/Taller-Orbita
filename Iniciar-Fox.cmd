@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Fox LIVE - Taller Órbita
cd /d "%~dp0" || goto error

rem Leer puerto y host desde .env si existe
set "ORBITA_PORT=4175"
set "ORBITA_HOST=127.0.0.1"
if exist ".env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
    for /f "tokens=* delims= " %%K in ("%%A") do (
      if /i "%%K"=="ORBITA_PORT" set "ORBITA_PORT=%%B"
      if /i "%%K"=="ORBITA_HOST" set "ORBITA_HOST=%%B"
    )
  )
)
for /f "tokens=1" %%P in ("%ORBITA_PORT%") do set "ORBITA_PORT=%%P"
for /f "tokens=1" %%H in ("%ORBITA_HOST%") do set "ORBITA_HOST=%%H"
if not defined ORBITA_PORT set "ORBITA_PORT=4175"
if not defined ORBITA_HOST set "ORBITA_HOST=127.0.0.1"

rem Comprobar si Fox ya está encendido en ese puerto
call :check_running
if "%RUNNING%"=="1" (
  echo.
  echo ============================================
  echo   Fox LIVE ya está ENCENDIDO ^(puerto %ORBITA_PORT%^)
  echo ============================================
  echo   Panel PC:      http://127.0.0.1:%ORBITA_PORT%/control
  echo   Escena OBS:    http://127.0.0.1:%ORBITA_PORT%/obs
  call :show_mobile_urls
  echo.
  echo   [A] Apagar Fox
  echo   [R] Reiniciar Fox
  echo   [S] Salir ^(dejar encendido^)
  echo.
  choice /c ARS /n /m "Elige una opción (A/R/S): "
  if errorlevel 3 exit /b 0
  if errorlevel 2 (
    call :stop_fox
    timeout /t 1 /nobreak >nul
    goto start_fox
  )
  call :stop_fox
  echo.
  timeout /t 2 /nobreak >nul
  exit /b 0
)

:start_fox
where node >nul 2>&1
if errorlevel 1 (
  echo Instala Node.js 22 o superior con npm. Luego vuelve a abrir este archivo.
  goto error
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Tu versión de Node.js es inferior a 22. Instala Node.js 22 o superior.
  goto error
)
if not exist ".env" copy /y ".env.example" ".env" >nul
if not exist ".env" goto error
if not exist "node_modules\tiktok-live-connector\package.json" (
  echo Instalando dependencias de Node.js...
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto error
)
if not exist ".venv\Scripts\python.exe" (
  echo Creando entorno virtual de Python...
  py -3 -m venv .venv || python -m venv .venv
  if errorlevel 1 (
    echo Instala Python 3 con pip y vuelve a abrir este archivo.
    goto error
  )
)
if not exist ".venv\Scripts\edge-tts.exe" (
  echo Instalando Edge TTS...
  .venv\Scripts\python.exe -m pip install edge-tts==7.4.3
  if errorlevel 1 goto error
)
where ffmpeg.exe >nul 2>&1
if errorlevel 1 (
  if not exist ".venv\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg*.exe" (
    echo Instalando FFmpeg local...
    .venv\Scripts\python.exe -m pip install imageio-ffmpeg==0.6.0
    if errorlevel 1 goto error
  )
  for %%F in (".venv\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg*.exe") do set "FFMPEG_BIN=%%~fF"
)

echo.
echo ============================================
echo   Iniciando Fox LIVE ^(puerto %ORBITA_PORT%^)
echo ============================================
echo   Panel PC:      http://127.0.0.1:%ORBITA_PORT%/control
echo   Escena OBS:    http://127.0.0.1:%ORBITA_PORT%/obs
call :show_mobile_urls
echo.
echo Deja esta ventana abierta mientras usas Fox.
echo Para apagarlo: Ctrl+C, Apagar-Fox.cmd, o el botón "Apagar Fox" en /control.
echo.

node --env-file=.env live/server.mjs
set "EXIT_CODE=%ERRORLEVEL%"
if "%EXIT_CODE%"=="0" exit /b 0
echo.
echo Fox se detuvo con código %EXIT_CODE%. Revisa el mensaje anterior.
pause
exit /b %EXIT_CODE%

:check_running
set "RUNNING=0"
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', %ORBITA_PORT%); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 set "RUNNING=1"
exit /b 0

:stop_fox
echo Apagando Fox LIVE ^(puerto %ORBITA_PORT%^)...
powershell -NoProfile -Command "$port=%ORBITA_PORT%; try { Invoke-RestMethod -Method Post -Uri ('http://127.0.0.1:'+$port+'/shutdown') -Headers @{Origin=('http://127.0.0.1:'+$port)} -ContentType 'application/json' -Body '{}' -TimeoutSec 2 | Out-Null; Start-Sleep -Milliseconds 700 } catch {}; $pids=@(); try { $pids += Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique } catch {}; try { $pids += Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*live/server.mjs*' -or $_.CommandLine -like '*live\server.mjs*' } | Select-Object -ExpandProperty ProcessId } catch {}; $pids = $pids | Where-Object { $_ -and $_ -gt 0 } | Select-Object -Unique; if ($pids.Count -gt 0) { foreach ($id in $pids) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }; Write-Host ('Fox apagado (PID: ' + ($pids -join ', ') + ')') } else { Write-Host 'Fox apagado correctamente.' }"
exit /b 0

:show_mobile_urls
if /i "%ORBITA_HOST%"=="127.0.0.1" (
  echo   Móvil Wi-Fi:   DESACTIVADO ^(ORBITA_HOST=127.0.0.1 en .env^)
  exit /b 0
)
if /i "%ORBITA_HOST%"=="localhost" (
  echo   Móvil Wi-Fi:   DESACTIVADO ^(ORBITA_HOST=localhost en .env^)
  exit /b 0
)
powershell -NoProfile -Command "$p=%ORBITA_PORT%; $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -match '^(10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|192\.168\.)' -and $_.InterfaceAlias -notmatch 'Loopback|vEthernet' } | Select-Object -ExpandProperty IPAddress -Unique; foreach ($ip in $ips) { Write-Host ('  Móvil escena:  http://' + $ip + ':' + $p + '/obs?movil=1'); Write-Host ('  Móvil panel:   http://' + $ip + ':' + $p + '/control') }"
exit /b 0

:error
echo.
echo No se pudo iniciar Fox. Revisa el mensaje anterior.
pause
exit /b 1
