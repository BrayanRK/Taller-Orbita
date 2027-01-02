#!/usr/bin/env bash
set -u

cd "$(dirname "$0")" || exit 1

# Cargar Node.js >= 22 desde nvm si el del sistema falta o es inferior (ej. v18 en /usr/bin)
node_is_22_plus() {
  [ -x "${1:-}" ] && "$1" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >/dev/null 2>&1
}

if ! node_is_22_plus "$(command -v node 2>/dev/null || true)"; then
  for dir in $(ls -1d "$HOME/.nvm/versions/node"/v*/bin 2>/dev/null | sort -V -r); do
    if node_is_22_plus "$dir/node"; then
      export PATH="$dir:$PATH"
      break
    fi
  done
fi

read_env_var() {
  local key="$1"
  local fallback="$2"
  local val=""
  if [ -f ".env" ]; then
    val="$(awk -F= -v k="$key" '
      {
        line=$0
        sub(/^[ \t]+/, "", line)
        if (line ~ /^#/ || line !~ /=/) next
        name=substr(line, 1, index(line, "=")-1)
        sub(/[ \t]+$/, "", name)
        if (name == k) {
          v=substr(line, index(line, "=")+1)
          sub(/^[ \t]+/, "", v)
          sub(/[ \t\r]+$/, "", v)
          out=v
        }
      }
      END { print out }
    ' .env)"
  fi
  printf '%s' "${val:-$fallback}"
}

ORBITA_PORT="$(read_env_var ORBITA_PORT 4175)"
ORBITA_HOST="$(read_env_var ORBITA_HOST 127.0.0.1)"

is_running() {
  node -e "
    const net = require('node:net');
    const s = net.connect({ host: '127.0.0.1', port: Number(process.argv[1]) });
    s.setTimeout(600);
    s.on('connect', () => { s.destroy(); process.exit(0); });
    s.on('error', () => process.exit(1));
    s.on('timeout', () => { s.destroy(); process.exit(1); });
  " "$ORBITA_PORT" >/dev/null 2>&1
}

lan_ips() {
  if command -v node >/dev/null 2>&1; then
    node -e "
      const os = require('node:os');
      const seen = new Set();
      for (const [name, list] of Object.entries(os.networkInterfaces())) {
        if (/^(docker|br-|veth|virbr|tun|tap)/i.test(name)) continue;
        for (const i of list || []) {
          if (i.family === 'IPv4' && !i.internal && /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(i.address)) {
            if (!seen.has(i.address)) { seen.add(i.address); console.log(i.address); }
          }
        }
      }
    " 2>/dev/null
  else
    hostname -I 2>/dev/null | tr ' ' '\n' | grep -E '^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)' || true
  fi
}

show_urls() {
  echo "  Panel PC:      http://127.0.0.1:${ORBITA_PORT}/control"
  echo "  Escena OBS:    http://127.0.0.1:${ORBITA_PORT}/obs"
  if [ "$ORBITA_HOST" = "127.0.0.1" ] || [ "$ORBITA_HOST" = "localhost" ] || [ "$ORBITA_HOST" = "::1" ]; then
    echo "  Móvil Wi-Fi:   DESACTIVADO (ORBITA_HOST=${ORBITA_HOST} en .env)"
  else
    local first_ip=""
    while IFS= read -r ip; do
      [ -z "$ip" ] && continue
      [ -z "$first_ip" ] && first_ip="$ip"
      echo "  Móvil escena:  http://${ip}:${ORBITA_PORT}/obs?movil=1"
      echo "  Móvil panel:   http://${ip}:${ORBITA_PORT}/control"
    done < <(lan_ips)
    if [ -n "$first_ip" ] && command -v qrcode-terminal >/dev/null 2>&1 && [ "${SHOW_QR:-1}" = "1" ]; then
      echo ""
      echo "  Escanea desde tu móvil (escena /obs?movil=1):"
      printf '%s\n' "http://${first_ip}:${ORBITA_PORT}/obs?movil=1" | qrcode-terminal 2>/dev/null || true
    fi
  fi
}

stop_fox() {
  bash "./Apagar-Fox.sh" --no-pause
}

fail_and_pause() {
  echo ""
  echo "No se pudo iniciar Fox. Revisa el mensaje anterior."
  read -r -p "Pulsa Enter para cerrar..." _
  exit 1
}

if ! command -v node >/dev/null 2>&1; then
  echo "Instala Node.js 22 o superior con npm. Luego vuelve a abrir este archivo."
  fail_and_pause
fi

if ! node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >/dev/null 2>&1; then
  echo "Tu versión de Node.js es inferior a 22 ($(node -v))."
  fail_and_pause
fi

if is_running; then
  echo ""
  echo "============================================"
  echo "  Fox LIVE ya está ENCENDIDO (puerto ${ORBITA_PORT})"
  echo "============================================"
  SHOW_QR=0 show_urls
  echo ""
  echo "  [A] Apagar Fox"
  echo "  [R] Reiniciar Fox"
  echo "  [Q] Ver código QR para el móvil"
  echo "  [S] Salir (dejar encendido)"
  echo ""
  read -r -p "Elige una opción (A/R/Q/S): " opt
  case "${opt,,}" in
    a)
      stop_fox
      sleep 1
      exit 0
      ;;
    r)
      stop_fox
      sleep 1
      ;;
    q)
      echo ""
      SHOW_QR=1 show_urls
      echo ""
      read -r -p "Pulsa Enter para cerrar..." _
      exit 0
      ;;
    *)
      exit 0
      ;;
  esac
fi

if [ ! -f ".env" ]; then
  cp ".env.example" ".env" || fail_and_pause
fi
if [ ! -f "node_modules/tiktok-live-connector/package.json" ]; then
  echo "Instalando dependencias de Node.js..."
  npm ci --no-audit --no-fund || fail_and_pause
fi
if [ ! -x ".venv/bin/python" ]; then
  echo "Creando entorno virtual de Python..."
  python3 -m venv .venv || fail_and_pause
fi
if [ ! -x ".venv/bin/edge-tts" ]; then
  echo "Instalando Edge TTS..."
  .venv/bin/python -m pip install edge-tts==7.4.3 || fail_and_pause
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Instala ffmpeg con libopus en el sistema (sudo apt install ffmpeg)."
  fail_and_pause
fi

echo ""
echo "============================================"
echo "  Iniciando Fox LIVE (puerto ${ORBITA_PORT})"
echo "============================================"
show_urls
echo ""
echo "Deja esta ventana abierta mientras usas Fox."
echo "Para apagarlo: Ctrl+C, Apagar-Fox.desktop, o el botón 'Apagar Fox' en /control."
echo ""

node --env-file=.env live/server.mjs
EXIT_CODE=$?
if [ "$EXIT_CODE" -ne 0 ]; then
  echo ""
  echo "Fox se detuvo con código ${EXIT_CODE}. Revisa el mensaje anterior."
  read -r -p "Pulsa Enter para cerrar..." _
  exit "$EXIT_CODE"
fi
