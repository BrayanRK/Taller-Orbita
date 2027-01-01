# El taller de Fox

Fox pinta retratos en directo, habla con la voz colombiana de Salomé y reacciona a comentarios y regalos. La rama `fox-live` incluye la escena de OBS, el panel, el simulador y el lector de eventos de TikTok. Puedes usar el taller directamente en tu PC.

## Windows

1. Instala [Node.js](https://nodejs.org/) 22 o superior con npm y [Python 3](https://www.python.org/downloads/windows/) con pip. En el instalador de Python activa la opción para añadir Python al PATH.
2. [Descarga la rama fox-live](https://github.com/BrayanRK/Taller-Orbita/archive/refs/heads/fox-live.zip) y extrae el ZIP en una carpeta donde puedas escribir.
3. Haz doble clic en **Iniciar-Fox.cmd**. La primera vez prepara las dependencias, Edge TTS y FFmpeg si hace falta. Copia la plantilla a `.env` solo si ese archivo aún no existe.
4. Deja la ventana abierta mientras emites. Para salir, pulsa **Ctrl+C**. Para volver a arrancar, usa el mismo archivo.

## Probar y emitir

1. En OBS añade una fuente **Navegador** de **1080 × 1920** con `http://127.0.0.1:4175/obs`. Para ensayar también puedes [abrir el taller en tu navegador](http://127.0.0.1:4175/obs). Mantén una sola vista activa para que el audio se escuche una vez.
2. Abre el [panel de control](http://127.0.0.1:4175/control). Pulsa **píntame** en el simulador y comprueba el retrato y la voz. Prueba **baila**, **cubo**, **café**, **estrella**, **susto** y **Regalo grande**.
3. Escribe tu usuario de TikTok sin `@` y pulsa **Conectar cuenta**. Inicia tu emisión desde la herramienta de transmisión de tu cuenta. El lector busca el directo y recibe sus eventos. Comprueba el estado en el panel y pide a alguien que comente «píntame».

La voz del chat requiere Internet. Si quieres respuestas con Groq, escribe tu clave en `GROQ_API_KEYS` dentro de `.env` y reinicia Fox. También puedes elegir el modelo con `GROQ_MODELS`. Sin clave, Fox usa respuestas locales.

## Linux y macOS

Con Node.js 22 o superior, Python 3 con venv y pip y FFmpeg con libopus en el PATH, ejecuta desde la carpeta del proyecto lo siguiente.

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install edge-tts==7.4.3
test -f .env || cp .env.example .env
npm run live
```

En los siguientes arranques basta con `npm run live`. Si reutilizas un `.env` anterior, comprueba que tenga `ORBITA_PROVIDER_MODULE=./tiktok-chat.mjs`, `ORBITA_VOICE=es-CO-SalomeNeural` y `ORBITA_HOST=127.0.0.1`. Guarda las claves solo en `.env`.

## Otros archivos

- [Guía de encendido y apagado](ENCENDIDO_Y_APAGADO.md) con opciones de red local.
- [Plan, inventario y pruebas](PLAN.md) de la remasterización.
- El piloto anterior se conserva en `server.mjs` y usa el puerto 4173. El LIVE de Fox arranca desde `live/server.mjs` en el puerto 4175.
- Three.js se incluye con [su licencia](vendor/LICENSE-three).
