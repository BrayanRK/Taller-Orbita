# Guía de encendido y apagado · Taller Órbita

Esta guía explica cómo iniciar, usar en OBS/celular y detener correctamente el servidor LIVE de **Taller Órbita** (`live/server.mjs`).

---

## 1. Cómo encenderlo

En Windows, haz doble clic en **Iniciar-Fox.cmd** cada vez que vayas a emitir. En la primera ejecución instala las dependencias y prepara la voz. Consulta los [requisitos del PC](README.md).

### Arranque manual con las dependencias instaladas

Abre una terminal en la carpeta del proyecto (`Taller-Orbita`) y ejecuta:

```bash
npm run live
```

*(Equivale a `node --env-file=.env live/server.mjs`.)*

Al iniciar, verás en consola las direcciones disponibles:

- **Panel de control (PC):** `http://127.0.0.1:4175/control`
- **Escena OBS (PC, 1080×1920):** `http://127.0.0.1:4175/obs`
- **Escena en celular (misma red Wi-Fi):** `http://<TU_IP_LOCAL>:4175/obs?movil=1` *(ejemplo: `http://192.168.1.2:4175/obs?movil=1`)*
- **Panel desde celular:** `http://<TU_IP_LOCAL>:4175/control`

> Si quieres iniciar en un puerto distinto sin tocar el código, usa `ORBITA_PORT=4180 npm run live`. Si quieres restringirlo solo a tu PC sin red local, usa `ORBITA_HOST=127.0.0.1 npm run live`.

### Verificar que está encendido

En otra terminal puedes comprobar que el puerto `4175` está escuchando:

```bash
ss -tlnp | grep 4175
```

Y comprobar la respuesta del servidor:

```bash
curl -i http://127.0.0.1:4175/state
```

---

## 2. Cómo abrirlo en OBS y en el celular

### En OBS Studio
1. Agrega una fuente **Navegador (Browser Source)**.
2. URL: `http://127.0.0.1:4175/obs`
3. Ancho: `1080`, Alto: `1920`.
4. En la rama `fox-live`, el taller se mantiene fijo aunque añadas un parámetro de escena.

### En el celular (mismo Wi-Fi)

La configuración inicial permite el acceso solo desde el PC. Para usar el celular en una red de confianza, escribe `ORBITA_HOST=0.0.0.0` en `.env` y reinicia Fox. El panel también quedará disponible en esa red y carece de contraseña.

1. Abre `http://<TU_IP_LOCAL>:4175/obs?movil=1`.
2. Toca el botón **«Pantalla completa y voz»** para activar el audio y la sincronización de los labios.
3. Si abres `/obs` sin `?movil=1` en un navegador que bloquee reproducción automática, aparecerá un botón **«Tocar para activar voz»** (o toca cualquier parte de la pantalla).

---

## 3. Cómo apagarlo correctamente

### Caso A: Lo tienes abierto en primer plano en una terminal
Pulsa **`Ctrl + C`** una sola vez en la terminal donde corre `npm run live`.

El servidor captura `SIGINT` y `SIGTERM` para:
1. Cerrar limpiamente las conexiones SSE (`/stream`) de OBS y del panel.
2. Cerrar el servidor HTTP y liberar el puerto `4175`.

### Caso B: Quedó corriendo en segundo plano
Busca el proceso que ocupa el puerto `4175`:

```bash
ss -tlnp | grep 4175
```

O busca el PID por nombre y envíale `SIGTERM` (apagado limpio):

```bash
pkill -TERM -f "live/server.mjs"
```

*(O con el PID exacto: `kill <PID>`.)*

Comprueba que ya se cerró:

```bash
ss -tlnp | grep 4175
```

> Evita usar `kill -9` salvo que el proceso no responda tras unos segundos, porque interrumpe el cierre ordenado de conexiones.

---

## 4. Cómo reiniciar después de editar `.env` o código del servidor

Los cambios en `.env` (como `GROQ_API_KEYS`, `GROQ_MODELS`, `TIKTOK_LIVE_USERNAME` o `LOQUENDO_LIVE_URL`) y en `live/*.mjs` solo se aplican al reiniciar el servidor:

1. Apaga el servidor (`Ctrl + C` o `pkill -TERM -f "live/server.mjs"`).
2. Vuelve a encenderlo con `npm run live`.
3. Recarga la pestaña de `/control` o actualiza la fuente de navegador en OBS.

---

## 5. Estado persistente y mantenimiento

Estos archivos guardan el estado entre reinicios:

- `live/settings.json`: diseño, tiempos, escenas y reglas de regalos.
- `live/state.json`: fianza actual, escena activa, humor (`mood`), conteo de retratos y últimos testigos.
- `live/greeted.ids` y `live/chat.ids`: historial para no repetir saludos de follow ni comentarios duplicados.

Para reiniciar la fianza a `100 CR` antes de un directo, abre `/control` y pulsa **«Reiniciar fianza (100 CR)»**.

Si agregas o cambias frases en `public/live/idle-lines.json` o en `public/live/scenes/*.js`, genera los audios `.ogg` faltantes con:

```bash
node --env-file=.env tools/make-idle-audio.mjs
```
