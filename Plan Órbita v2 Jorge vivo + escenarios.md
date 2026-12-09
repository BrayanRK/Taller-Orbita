# Plan Órbita v2: Jorge vivo + escenarios

Meta: que Jorge se sienta vivo y que el LIVE pueda cambiar de escenario. Idea de fondo: Jorge pasa de ser un cuadro con rutinas sueltas a ser un personaje con estado (escena, humor y una fianza que el chat va pagando).

## 1. Lo que hay hoy en el código

- Toda la escena vive en un solo `artist.js` (32 KB) con los props colgando directo de `scene`. Hay que modularizar antes de poder cambiar de escenario.
- La boca es un seno falso (`mouth.scale.y` con `Math.sin`), no sigue la voz. Es lo que más resta vida.
- Los ojos están fijos: solo hay parpadeo, sin respiración ni mirada.
- El idle es una bolsa aleatoria de 10 rutinas cada `idleSeconds` (hoy 10). Las rutinas dependen de la puerta, la radio y la lámpara de este taller.
- `session.queue` no tiene tope: con el chat lleno se atrasa y quema Groq.
- El servidor sirve una lista fija de archivos: `scenes/` y `ambient/` necesitan ruta nueva.
- `valid()` en `live/session.mjs` es estricto: cada ajuste nuevo va en `defaults` y en `valid()`.
- Ya hecho: `live/groq-pool.mjs` (rotación de keys y modelos) y `live/jorge.mjs` parchado. En el `.env`: `GROQ_API_KEYS=gsk_a,gsk_b` y, opcional, `GROQ_MODELS=modelo1,modelo2`. Groq limita por organización, así que las keys solo ayudan si son de cuentas distintas.

## 2. Contexto base (pegar al inicio de cada prompt)

```
Proyecto Taller Órbita: overlay vertical 1080x1920 para LIVE de TikTok en OBS. Three.js local (vendor/three.js, ES modules, sin bundler), Node 22. Personaje: Jorge, pintor 3D atrapado en un taller orbital, humor seco, español latino. Entrega SIEMPRE archivos completos listos para pegar. No cambies los IDs #caption, #viewerCard, #telemetry ni el header. Cámara ortográfica. valid() en live/session.mjs es estricto: ajuste nuevo = defaults + valid(). Respeta el CONTRATO v1 adjunto.
```

## 3. Contrato v1 (pegar en cada IA)

Esto es lo que permite que varias IAs trabajen por separado y los archivos encajen.

```js
// public/live/scenes/<id>.js  (una escena = un archivo)
export default {
  id:'cocina', name:'Cocina orbital',
  hud:{tag:'COCINA · TOSTADORA EN LÍNEA', cmds:['tostada','radio','luz']},
  sky:{background:'#2a1d3a', accent:'#edbf75', mode:'estrellas'},
  anchors:{artist:[-1.2,-.4,.35], easel:[.67,.36,0], door:null, radio:[1.6,-1.3,1.2]},
  ambient:'/ambient/cocina.mp3',
  lines:{tostada:['…','…','…']},        // frases idle por rutina, 3 variantes
  build({T,root,lights,rig}){           // todo cuelga de root, nada directo en scene
    return {
      update(t,dt,world){},
      routines:{tostada(p,arc,rig){}},  // p 0→1, arc=sin(pi*p)
      dispose(){}                       // libera geometrías y materiales
    };
  }
};

// public/live/core/rig.js (Jorge)
rig = {troupe, head, tip, say(audioEl,text), emote('sorpresa'|'risa'|'guiño'|'harto'), lookAt(vec3|null)}

// servidor → obs (SSE)
event: scene  data:{id, reason:'panel'|'chat'|'regalo'|'auto'|'historia'}
event: world  data:{fianza, mood, scene, portraits}

// ajustes nuevos
scene:'taller', sceneAutoMinutes:0, sceneOrder:'seq'|'random'
```

## 4. Cómo cambias de escenario

1. Panel: un selector y un botón «cambiar ahora».
2. Auto-rotación: cada N minutos (0 = apagada). Nunca en medio de un retrato.
3. Chat: una palabra clave («cocina», «esclusa», «galería»). Solo de quien escribió «quiéreme», con 90 s de cooldown para que el chat no secuestre el directo. Un regalo grande también puede forzarla.
4. Historia: la rutina «puerta» lleva a la esclusa. Cuando la fianza llega a 0 aparece la escena final de libertad.

Transición: pincelada de tinta (wipe CSS de \~600 ms) mientras se desmonta una escena y se monta la otra. La siguiente se precarga y se hace `dispose()` de la anterior. Jorge suelta una frase que sabe en qué escena está.

Escenas propuestas (todas salen de tu lore):

1. Taller (la base).
2. Cocina, con la tostadora que contesta la radio.
3. Esclusa, con la puerta real, luz roja y la Tierra afuera.
4. Paseo espacial, con traje, cable y basura orbital.
5. Galería, con los retratos de la noche enmarcados.
6. Oficina del contrato, con la letra pequeña y los sellos.
7. Final «Libertad», con una playa pintada en la pared.

Cada escena se diseña para 9:16: deja libre aprox. el 25% de arriba y el 30% de abajo, que ocupan el header, la tarjeta y el caption.

## 5. Para que se sienta viva (5 capas)

1. Capa base continua: respiración, micro-balanceo, mirada que vaga y mira la tarjeta o el caption, y parpadeo con variación. Cuando exista, sube `idleSeconds` a 25–40.
2. Lip-sync real: un `AnalyserNode` sobre `voice` mueve la boca (apertura y ancho) y la cabeza acompaña. Reemplaza el seno falso.
3. Reacciones locales, sin gastar IA: join = saluda, follow = guiño, regalo = sorpresa o baile, «jaja»/«xd» = se ríe.
4. Humor y fianza: `mood` (aburrido, esperanzado, harto, eufórico) sube y baja con la actividad, el silencio y los regalos. Cambia qué rutina elige, su velocidad y el prompt de Groq. La fianza es una meta común visible que baja con follows y regalos, y se guarda entre directos en `live/state.json`.
5. Mundo con vida propia: el sol cruza (amanecer orbital que cambia la luz), una nave pasa por el ojo de buey, la tostadora contesta a veces, los objetos flotan de verdad cuando se apaga la gravedad y el dueño habla por intercom.

Cerebro con presupuesto:

- Jorge recibe `world` en el prompt (escena, fianza, últimos testigos, retratos de hoy).
- Tope de llamadas por minuto, descartar comentarios de más de 20 s en cola y limitar `queue` a 15.
- Los monólogos generados solo van si hay cupo; si no, líneas pregrabadas.
- Un script (`tools/make-idle-audio.mjs`) genera los `.ogg` que falten desde `idle-lines.json` con el mismo endpoint de voz, así agregar frases cuesta casi nada.
- Respaldo: pool de Groq, luego otro proveedor compatible con OpenAI, y al final las frases fijas.

## 6. Identidad visual (que no se sienta genérico)

Lo que hoy se siente plantilla: título en Georgia cursiva con rayita dorada, pastillas de vidrio con blur, caja de vidrio abajo para el texto y viñeta oscura. En `settings.json` también conviene resetear `accent` (#000000) y el subtítulo de prueba.

Concepto: burocracia orbital, porque Jorge firmó sin leer la letra pequeña.

- Header como formulario («Formulario 27-B · Residencia artística orbital»).
- Contador «Fianza orbital» que baja con cada follow o regalo, en vez de «0 retratos».
- Texto de Jorge como globo anclado a su cabeza o transmisión de radio que se escribe letra por letra.
- Tarjeta del espectador como credencial con sello «Testigo #n».
- Tipografía: una monoespaciada de formulario y una display condensada; 3 colores y grano de papel.

## 7. Fases (una IA por fase, archivos completos)

Orden: la Fase 1 primero. Después 2, 3 y 5 en paralelo. Luego 4 y 6. Al final la 7.

### Fase 1: contrato + refactor sin cambios visuales

IA: la más fuerte en código y con más contexto. Adjuntar: `public/live/artist.js`, `idle.js`, `sky.js` y el contrato. Listo cuando: `?scene=taller` se ve idéntico a hoy y `scenes/taller.js` queda como plantilla.

```
[CONTEXTO BASE + CONTRATO v1]
Tarea: refactor SIN cambios visuales. Parte public/live/artist.js en: core/loop.js (renderer, cámara, loop, SSE), core/rig.js (Jorge: artist, head, ojos, boca, brazo, mano, pincel, troupe), scenes/taller.js (todos los props, luces del taller y rutinas de puerta, radio y lámpara) y scenes/manager.js (go(id), transición, dispose). Los props van en un Group por escena (root), no directo en scene. Mantén idle.js y sky.js compatibles. Entrega cada archivo completo. Debe verse idéntico a hoy.
```

### Fase 2: identidad visual

IA: Antigravity con tus skills de diseño (impeccable, taste) o la IA con más cupo. Adjuntar: `obs.html`, `settings.json` y una captura. Listo cuando: tienes el sistema visual de una página y `obs.html` completo.

```
[CONTEXTO BASE]
Paso A: dame un sistema visual de UNA página para un overlay de LIVE vertical. Concepto: burocracia orbital (Jorge firmó sin leer la letra pequeña). Paleta de 3 colores, 2 tipografías de Google Fonts (una monoespaciada de formulario y una display condensada) y reglas para: header como formulario, contador FIANZA ORBITAL, caption como transmisión de radio o globo, tarjeta del espectador como credencial «Testigo #n», grano de papel. Evita lo genérico: nada de pastillas de vidrio con blur ni título en Georgia cursiva.
Paso B: con ese sistema, entrégame public/live/obs.html completo, sin tocar #caption, #viewerCard, #telemetry ni el header.
```

### Fase 3: vida

IA: de código. Adjuntar: `core/rig.js` e `idle.js` (salida de la Fase 1). Listo cuando: respira, mira, mueve la boca con la voz y reacciona a join, follow y regalo sin llamar a ningún LLM.

```
[CONTEXTO BASE + CONTRATO v1]
Tarea: dame core/rig.js e idle.js completos con: (1) capa base continua: respiración, micro-balanceo, mirada que vaga y mira la tarjeta o el caption, parpadeo con variación; (2) lip-sync real con AnalyserNode sobre el elemento voice, en vez del seno falso; (3) rig.emote('sorpresa'|'risa'|'guiño'|'harto') y rig.lookAt(); (4) mood (aburrido, esperanzado, harto, eufórico) que pondera qué rutina se elige y su velocidad; (5) reacciones locales: join saluda, follow guiño, regalo sorpresa o baile, jaja/xd risa. Todo local, sin llamar a ningún LLM.
```

### Fase 5: servidor y panel

IA: de código (o pídeme esta a mí). Adjuntar: `live/server.mjs`, `live/session.mjs`, `live/jorge.mjs`, `public/live/control.html`. Listo cuando: puedes cambiar de escena desde el panel y por chat, y la cola ya no se desborda.

```
[CONTEXTO BASE + CONTRATO v1]
Tarea: dame live/server.mjs, live/session.mjs, live/jorge.mjs y public/live/control.html completos con: ajustes nuevos scene, sceneAutoMinutes y sceneOrder (en defaults y valid()); eventos SSE scene y world; fianza persistida en live/state.json; ruta estática genérica bajo public/live y vendor sin path traversal; comandos de chat de escena solo para quien dijo «quiéreme», con cooldown de 90 s; un regalo grande puede forzar escena; tope de cola de 15 y descartar comentarios de más de 20 s; tope de llamadas a Groq por minuto; world (escena, fianza, últimos testigos, retratos) dentro del prompt de Jorge; selector de escena y botón «cambiar ahora» en el panel.
```

### Fase 4: escenas 2 y 3 (cocina y esclusa)

IA: una por escena, en paralelo. Adjuntar: el contrato y `scenes/taller.js` como ejemplo. Listo cuando: la escena carga desde el panel sin tocar nada más y `dispose()` libera todo.

```
[CONTEXTO BASE + CONTRATO v1]
Adjunto scenes/taller.js como ejemplo. Dame scenes/cocina.js completo: cocina orbital con una tostadora que contesta la radio, 9:16 con 25% arriba y 30% abajo libres, rutinas propias (tostada, radio, luz), 3 frases por rutina en lines, sky propio y dispose() que libera todo.
```

### Fase 6: contenido

IA: la más barata y rápida. Listo cuando: cada escena tiene sus frases y los `.ogg` generados.

```
[CONTEXTO BASE]
Escribe en español latino, humor seco, máximo 185 caracteres por frase, sin emojis ni promesas. Para cada escena y rutina dame 3 variantes en JSON con el formato de idle-lines.json. Escenas: cocina, esclusa, paseo espacial, galería, oficina del contrato, libertad.
```

### Fase 7: escenas 4 a 7, pulido y prueba real

Prueba con una transmisión real: follow, regalo, «quiéreme» y comando de escena, mirando OBS desde otro dispositivo.

## 8. Reglas para no quemar tokens

- Cada IA recibe solo el contrato y los archivos de su fase. No le pidas «revisar todo».
- Siempre archivos completos. Si el archivo es largo y el cambio es chico, pide “busca esto / reemplázalo por esto” con anclas exactas.
- Commit entre fases, en texto plano:

```
git add -A && git commit -m "fase N: listo"
```

- Si una IA rompe algo, vuelve al commit anterior con `git checkout .` y pasa a la siguiente fase con otra IA.
