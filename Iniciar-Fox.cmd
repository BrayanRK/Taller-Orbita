@echo off
setlocal
cd /d "%~dp0" || goto error
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Instala Node.js 22 o superior con npm. Luego vuelve a abrir este archivo.
  goto error
)
if not exist ".env" copy /y ".env.example" ".env" >nul
if not exist ".env" goto error
if not exist "node_modules\tiktok-live-connector\package.json" (
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto error
)
if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv || python -m venv .venv
  if errorlevel 1 (
    echo Instala Python 3 con pip y vuelve a abrir este archivo.
    goto error
  )
)
if not exist ".venv\Scripts\edge-tts.exe" (
  .venv\Scripts\python.exe -m pip install edge-tts==7.4.3
  if errorlevel 1 goto error
)
where ffmpeg.exe >nul 2>&1
if errorlevel 1 (
  if not exist ".venv\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg*.exe" (
    .venv\Scripts\python.exe -m pip install imageio-ffmpeg==0.6.0
    if errorlevel 1 goto error
  )
  for %%F in (".venv\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg*.exe") do set "FFMPEG_BIN=%%~fF"
)
echo Deja esta ventana abierta mientras usas Fox. Pulsa Ctrl+C para salir.
node --env-file=.env live/server.mjs
if errorlevel 1 goto error
exit /b 0

:error
echo No se pudo iniciar Fox. Revisa el mensaje anterior.
pause
exit /b 1
