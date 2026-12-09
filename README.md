# Taller Órbita

Piloto local del pintor 3D para un LIVE vertical. Requiere Node.js 22 o posterior.

Desde esta carpeta ejecuta `node --env-file=.env server.mjs` y abre http://127.0.0.1:4173. Usa «Elegir foto» y simula un follow o una rosa. La galería conserva seis retratos durante la sesión. Las voces se solicitan desde el servidor local al VPS.

Los eventos son simulados. La conexión al chat y las pruebas en el móvil pertenecen a la siguiente etapa. Three.js está incluido en vendor con su licencia.

## Instalación

1. Ejecuta `npm ci` en la carpeta del proyecto.
2. Copia `.env.example` a `.env`. Completa las variables de los servicios que uses. Guarda las claves reales únicamente en `.env`.
3. Ejecuta `npm run live` y abre el panel en http://127.0.0.1:4175/control.

## Automatización LIVE en desarrollo

Inicia `node --env-file=.env live/server.mjs`. El panel está en http://127.0.0.1:4175/control y la fuente de navegador para OBS en http://127.0.0.1:4175/obs (1080 × 1920). Ambas direcciones son locales a la máquina del servidor. El piloto anterior y la copia del teléfono siguen siendo herramientas de ensayo.

El panel expone ajustes. Para recibir eventos de TikTok, configura `TIKTOK_LIVE_USERNAME` y activa el adaptador incluido con `ORBITA_PROVIDER_MODULE=./tiktok-chat.mjs` en `.env`. El servidor también admite un adaptador local configurado mediante una URL `file:` absoluta. Esta interfaz es interna de Taller Órbita. Su mapeo tiene que derivarse del SDK o contrato efectivamente autorizado. Se espera un iterador asíncrono events(), con sessionStart y sessionEnd y eventos normalizados join, comment, follow o gift, un ID estable de evento, userId y nombre. Los avatares deben ser imágenes permitidas por el proveedor para esta visualización y accesibles desde el navegador. Para regalos hacen falta ID, nombre y monedas del evento final de la racha, sin doble conteo. El adaptador deberá ocuparse de autenticación, límites, reanudación y normalización según el proveedor.

El consentimiento se limita a la sesión. «quiéreme» activa al espectador y dispara un saludo por voz. Los follows posteriores de esa persona entran en la cola. Cada regalo entra con prioridad aunque el remitente nunca haya comentado. Si falta la foto, se conserva el agradecimiento. Las entradas solo incrementan un contador. Los dos motivos musicales se sintetizan en el navegador. Las pruebas de aceptación requieren una transmisión real con mensajes, consentimiento, follow, regalo, combo, baile, voz, lanzamiento y captura de OBS verificados desde otro dispositivo.
