#!/usr/bin/env bash
set -u

cd "$(dirname "$0")" || exit 1
NO_PAUSE=0
[ "${1:-}" = "--no-pause" ] && NO_PAUSE=1

# Cargar Node.js >= 22 desde nvm si el del sistema falta o es inferior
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

ORBITA_PORT="4175"
if [ -f ".env" ]; then
  val="$(awk -F= '
    {
      line=$0
      sub(/^[ \t]+/, "", line)
      if (line ~ /^#/ || line !~ /=/) next
      name=substr(line, 1, index(line, "=")-1)
      sub(/[ \t]+$/, "", name)
      if (name == "ORBITA_PORT") {
        v=substr(line, index(line, "=")+1)
        sub(/^[ \t]+/, "", v)
        sub(/[ \t\r]+$/, "", v)
        out=v
      }
    }
    END { print out }
  ' .env)"
  [ -n "$val" ] && ORBITA_PORT="$val"
fi

echo "Apagando Fox LIVE (puerto ${ORBITA_PORT})..."

CLEAN=0
if command -v curl >/dev/null 2>&1; then
  if curl -fsS --max-time 2 -X POST "http://127.0.0.1:${ORBITA_PORT}/shutdown" \
    -H "Origin: http://127.0.0.1:${ORBITA_PORT}" \
    -H "Content-Type: application/json" \
    -d '{}' >/dev/null 2>&1; then
    CLEAN=1
    sleep 0.7
  fi
fi

find_fox_pids() {
  ps -eo pid=,comm=,args= | awk -v self="$$" '
    $1 != self && $2 == "node" && $0 ~ /live\/server\.mjs/ { print $1 }
  '
}

PIDS="$(find_fox_pids)"
if [ -n "$PIDS" ]; then
  # shellcheck disable=SC2086
  kill -TERM $PIDS 2>/dev/null || true
  for _ in 1 2 3 4 5; do
    sleep 0.3
    [ -z "$(find_fox_pids)" ] && break
  done
  REMAIN="$(find_fox_pids)"
  if [ -n "$REMAIN" ]; then
    # shellcheck disable=SC2086
    kill -KILL $REMAIN 2>/dev/null || true
  fi
  echo "Fox apagado correctamente (PID: $(echo "$PIDS" | tr '\n' ' '))."
elif [ "$CLEAN" -eq 1 ]; then
  echo "Fox apagado correctamente."
else
  echo "Fox no estaba encendido."
fi

if [ "$NO_PAUSE" -eq 0 ]; then
  echo ""
  sleep 1.5
fi
