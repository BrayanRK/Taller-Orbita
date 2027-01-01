# Fox pinta en TikTok LIVE

**Estado actual · Fase 1 terminada. Esperando el OK del usuario al plan.**

Rama local `fox-live`, creada desde `main` en `e949aa6`. Sin push. Solo se ha escrito este plan. Aún no hay propuestas visuales, elección de diseño ni código nuevo.

## Objetivo

Crear un LIVE vertical para OBS de **1080 × 1920**. Fox, una chica zorro pintora, conversa con cada persona del chat de TikTok mientras retrata a quienes escriben «píntame». El público debe poder seguir el movimiento del pincel, reconocer la foto en el resultado y ver cómo la obra terminada pasa a la galería.

## Reglas de trabajo

1. **Esperar el OK al plan** antes de generar imágenes. Después, entregar **tres imágenes** de la pantalla y **esperar la elección** antes de programar o borrar el proyecto anterior.
2. Escribir desde cero interfaz, escenas, animaciones, lógica, integraciones, textos, recursos y pruebas. El código anterior solo sirve para entender las conexiones de TikTok, Groq y voz. En la primera fase de código retirar todo lo anterior, incluidos personajes, audios, documentación, dependencias vendorizadas y configuraciones. Eliminar toda huella de Jorge del producto.
3. Conservar únicamente el archivo local `.env` intacto y la voz **`es-CO-SalomeNeural`**. Mantener `.env` fuera de Git y del navegador. No copiar secretos en este plan, pruebas, capturas ni registros. Crear de nuevo los manifiestos e instalar las dependencias necesarias desde sus distribuciones.
4. Trabajar solo en `fox-live`. Hacer **un commit local por fase**, con el plan actualizado, sin push. Antes de cada commit comprobar la rama y revisar los archivos preparados.
5. Al cerrar cada fase, marcar su casilla y actualizar estado, decisiones, rutas, pruebas ejecutadas, resultados, problemas abiertos y siguiente paso. Distinguir siempre lo simulado de lo verificado con servicios reales. Si hay una pausa, dejar aquí el punto exacto de reanudación.

## Diseño de pantalla y personaje

La referencia entregada está en `/mnt/data/fox-referencias/referencia-fox.jpg`, fuera del repositorio. Usarla para la identidad visual de Fox. Conservar su pelo cobrizo con mechón blanco, ojos ámbar, marcas en las mejillas, orejas y cola de punta blanca. Llevará camisa de trabajo, delantal con manchas de pintura, pantalón holgado y zapatos cerrados. Se verá de cuerpo entero en postura natural de trabajo, sin vestuario ni poses sugerentes.

El taller combina la luz cálida de una lámpara con un cielo nocturno estrellado. El lienzo y Fox son los protagonistas. Reservar espacio para el nombre y la foto original del turno, la cola, la invitación a escribir «píntame», subtítulos breves y las obras recientes. Evitar que los controles y comentarios de TikTok tapen lo importante. El panel de operación va en otra página, fuera de la captura de OBS.

### Tres propuestas por generar después del OK

Mostrar el mismo turno ficticio a medio pintar en tres imágenes verticales 9:16 independientes y comparables. Incluir en cada una la foto de referencia del turno y su retrato en proceso. Variar la composición, la luz y la relación de Fox con el lienzo.

| Opción | Composición |
| --- | --- |
| A · Ventanal | Fox a la izquierda, caballete grande a la derecha, luna detrás del ventanal y galería en una repisa. |
| B · Buhardilla | Lienzo frontal en el centro, Fox a la derecha, tragaluz estrellado y obras colgadas de una cuerda. |
| C · Terraza | Taller abierto bajo las estrellas, caballete en diagonal, Fox de tres cuartos y retratos iluminados por faroles. |

La elección del usuario fijará la dirección visual. Registrar aquí la opción, las imágenes, los ajustes solicitados y la ubicación de la referencia elegida antes de comenzar la fase 3.

## Experiencia del LIVE

1. **Conversación.** Filtrar los mensajes y los nombres antes de mostrarlos, enviarlos a Groq o leerlos. Responder a cada persona con una o dos frases. Fox es colombiana, directa, burlona y curiosa. Bromea sin insultar y dice que es una IA si le preguntan. Volver a filtrar la respuesta antes de subtitularla o sintetizarla. Omitir insultos y datos personales, incluidos teléfonos, correos y direcciones.
2. **Cola.** Detectar la palabra «píntame» con o sin tilde, mayúsculas o signos alrededor. Mostrar el nombre seguro y la foto de perfil. Un comentario normal recibe respuesta sin crear un retrato. Una persona solo puede tener un turno pendiente o activo. Distinguir una petición repetida de un evento duplicado por reconexión.
3. **Regalos.** Dar prioridad y marco especial a quien regale. Se propone aplicar el beneficio al turno pendiente o al actual. Si llega antes de «píntame», reservarlo para la siguiente solicitud de esa persona durante el LIVE. Respetar el orden de llegada dentro de cada grupo, sin interrumpir una obra empezada ni duplicar turnos por rachas de regalos.
4. **Pintura.** Fox saluda por el nombre y alterna comentarios sobre la obra con respuestas al chat. Preparar localmente un mapa de color y contornos de la foto. Pintar primero masas de color, luego pinceladas curvas y empastadas al estilo de Van Gogh y finalmente detalles finos. Conservar proporciones, silueta, contraste y rasgos distintivos. Sincronizar la punta del pincel con cada trazo y levantarla entre zonas. Si falta la foto o falla su descarga, crear una ilustración inspirada en el nombre seguro.
5. **Estreno y galería.** Ampliar la obra acabada con el nombre y el marco correspondiente, dejar tiempo para verla y llevarla a la galería antes de iniciar el siguiente turno. Mantener la galería local durante la sesión. Descartar la foto de origen cuando deje de hacer falta.
6. **Silencio del chat.** A los 30 s Fox comenta, a los 60 s lanza un reto y a los 180 s se duerme. Contar desde el último mensaje o desde el inicio del LIVE. Activar cada hito una vez por intervalo, cancelar intervenciones pendientes al volver el chat y despertar a Fox con actividad. Si hay trabajo pendiente, terminarlo antes de dormir. Nunca interrumpir una frase con otra.

## Decisiones técnicas iniciales

- **Aplicación local.** Servidor Node.js nuevo, vista de emisión `/obs` y panel `/panel`. Una única sesión coordina cola, obra, conversación, galería y temporizadores. Enviar el estado vigente al recargar una vista sin duplicar turnos ni reproducir frases antiguas.
- **Entradas.** Adaptadores independientes para TikTok y el simulador. Ambos producen los mismos eventos con identificador de evento, identificador estable de persona, nombre, foto, hora y contenido o regalo. Conectar con `tiktok-live-connector` mediante `TIKTOK_LIVE_USERNAME`. Leer la foto también en comentarios, escuchar regalos, deduplicar rachas y reconectar sin repetir el historial.
- **Diálogo.** Cliente nuevo para las completaciones de chat de Groq. Admitir la configuración de claves y modelos por entorno (`GROQ_API_KEY` o `GROQ_API_KEYS`, `GROQ_MODEL` o `GROQ_MODELS`). Enviar solo contexto y texto filtrados. Ante demora o fallo, usar respuestas breves originales de Fox. El chat nunca ejecuta órdenes del panel.
- **Voz.** Síntesis con Edge TTS, exclusivamente `es-CO-SalomeNeural`. Una cola de voz para saludos, conversación, pintura e inactividad. Esperar el fin real del audio o su cancelación antes de reproducir otro. Si falla la síntesis, mantener subtítulos y continuar. El panel no reproduce audio.
- **Animación.** Dibujar el lienzo por trazos progresivos. Animar cuerpo, brazo, muñeca, mirada, boca, orejas y cola de Fox en coordinación con la pintura, la voz y el descanso. Medir fluidez en la composición elegida a resolución OBS.
- **Operación.** Pausar congela obra, voz y reloj de inactividad, conserva la cola y permite reanudar. Saltar descarta el turno actual y sus comentarios pendientes sin añadirlo a la galería. Callar corta la voz y la mantiene silenciada hasta reactivarla, sin acumular audio atrasado. Borrar elimina el retrato seleccionado de la sesión, sus archivos temporales y todas las vistas.

## Fases y criterios de cierre

- [x] **1 · Plan.** Crear la rama, localizar la referencia, identificar los contratos de conexión y guardar este documento. Esperar el OK.
- [ ] **2 · Propuestas.** Generar y entregar las tres imágenes originales A, B y C. Esperar la elección. Documentar y guardar la opción aprobada y los ajustes.
- [ ] **3 · Base limpia.** Resguardar los cambios locales previos fuera del producto. Retirar el proyecto anterior y crear desde cero servidor, rutas, configuración, simulador y pruebas mínimas. Verificar que `.env` sigue intacto e ignorado y que ambas vistas arrancan sin servicios externos.
- [ ] **4 · Taller y Fox.** Construir la composición elegida, personaje animado, caballete, subtítulos y galería. Revisar una captura vertical con un turno simulado, la legibilidad en móvil y el encuadre de cuerpo entero.
- [ ] **5 · Turnos y regalos.** Integrar comentarios y regalos de TikTok, cola, fotos y prioridad. Probar solicitudes repetidas, rachas, reconexión y foto inaccesible con eventos simulados.
- [ ] **6 · Retratos.** Implementar pinceladas y gestos sincronizados, alternativa por nombre, presentación ampliada, marcos y traslado a galería. Comparar originales con resultados y revisar la secuencia completa.
- [ ] **7 · Conversación y descanso.** Integrar Groq, moderación, voz, subtítulos y estados de inactividad. Probar ráfagas, silencios, interrupciones y fallos de proveedores.
- [ ] **8 · Panel.** Conectar pausa y reanudación, salto, silencio y borrado individual. Probar cada acción durante pintura, voz y presentación, también después de recargar.
- [ ] **9 · Ensayo y entrega local.** Ejecutar la batería completa con eventos simulados, revisar la salida a 1080 × 1920, documentar instalación, uso en OBS y límites de las pruebas. Confirmar historial por fases, árbol limpio y ausencia de secretos y recursos anteriores.

## Cómo probar

**Ahora**, solo comprobar `git branch --show-current`, `git status --short`, `git check-ignore .env` y que el commit de planificación incluya únicamente `PLAN.md`. No ejecutar la aplicación anterior.

**Desde la fase 3**, crear y mantener estos comandos. Aún no existen. Usar `npm ci` para instalar, `npm test` para las pruebas automatizadas y `npm run sim` para el ensayo local sin TikTok, Groq ni voz externa. El simulador tendrá fotos ficticias, reloj controlable y audio de prueba con duración conocida. Reservar `npm run live` para las integraciones reales. Documentar las URL definitivas y requisitos de voz al implementarlos.

| Ensayo simulado | Resultado que comprobar |
| --- | --- |
| Ana escribe «¡PÍNTAME!», repite y vuelve a llegar el primer evento | Un turno, nombre y foto correctos, sin repetir la respuesta al evento duplicado. |
| Fox pinta a Ana, Luis y Sol esperan y Sol envía varios regalos seguidos | Fox termina el retrato de Ana y pinta a Sol antes que a Luis con un solo marco especial. Probar también regalo previo a pedir turno y durante el turno propio. |
| Tres fotos distintas, un perfil sin foto y una descarga fallida | Obras reconocibles al comparar con las fotos. Para los otros dos perfiles, obras por nombre. Revisar inicio, mitad, detalles, ampliación y miniatura. |
| Varias personas hablan durante la pintura y una pregunta si Fox es IA | Cada persona recibe una respuesta de una o dos frases. Fox reconoce que es IA. Máximo un audio simultáneo. |
| Insulto, teléfono o correo en mensaje, alias o respuesta generada | El contenido filtrado no llega a pantalla, voz ni registros. |
| Avanzar a 29, 30, 59, 60, 179 y 180 s, luego enviar un mensaje | Sin anticipos ni repeticiones. Comentario, reto, sueño y despertar. Cancelar lo pendiente al regresar el chat. |
| Fallan Groq o la voz, se reconecta TikTok o se recarga OBS | La sesión continúa con respuestas locales o subtítulos, sin duplicados ni pérdida de cola. |
| Pausar, reanudar, saltar, callar, reactivar y borrar una obra | Estado coherente en ambas vistas. Sin voz atrasada ni reaparición de la obra eliminada. |

## Registro de avance y siguiente paso

**Fase 1.** Rama creada y referencia visual revisada. El conector anterior omitía el avatar en los comentarios y no escuchaba regalos. Se identificaron las conexiones de TikTok, Groq y Edge TTS. No se inició ningún servicio ni se hicieron pruebas de emisión.

Al empezar había modificaciones locales en `.env.example`, `.gitignore`, `live/server.mjs` y `server.mjs`, además de `live/edge-tts.mjs` sin seguimiento. Quedan intactas y fuera del commit del plan. Antes de la limpieza de la fase 3, guardar esos cambios por separado en Git local, sin incluir `.env` ni incorporarlos al nuevo producto.

**El siguiente paso es esperar el OK del usuario a este plan.** Al recibirlo, revisar la referencia indicada, generar las tres pantallas A, B y C y detenerse hasta que el usuario elija. No programar todavía.
