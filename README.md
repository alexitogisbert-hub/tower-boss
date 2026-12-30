# Tower Boss

Juego web 3D para móvil: `index.html`, `css/`, `js/`, `fonts/`, `music/`, `img/` y `lib/` (Three.js r180). En local funciona tal cual, sin compilar. Al subirlo, Vercel ejecuta `build.mjs`, que lo junta en pocos archivos dentro de `dist/`.

- Probar en local: `python3 -m http.server 8123` y abrir `http://localhost:8123`
- Equilibrio (precios, vida, jefes, mejoras, qué trae cada nivel): `js/config.js`
- Torre infinita: números en `INF` (`js/config.js`), reglas en «Torre infinita» de `js/game.js` · los niveles no la usan
- Compartir: foto y enlace de reto (`?reto=84`) en `js/share.js`, encuadre de la foto en `shot()` de `js/main.js`
- Inglés: `js/text.js` (`?lang=en` o `?lang=es` para probar). Lo que falte por traducir lo avisa `node tools/viral.mjs`
- Contadores anónimos: `js/count.js`. Hay que activar Web Analytics en el panel de Vercel; cada paso sale como una página: `/juega`, `/infinita`, `/termina`, `/repite`, `/comparte`, `/reto`, `/ciudad`, `/zona` (batalla en una zona), `/zona1`… (zona conquistada)
- Sin internet: `sw.js` guarda el juego entero en el móvil la primera vez que se abre; `build.mjs` le pone la lista de archivos y `js/main.js` lo pone en marcha (en local no actúa) · prueba: `npm run build` y `node tools/offline.mjs`
- Icono de inicio y pantalla completa: `app.webmanifest`
- Música: tres canciones CC0 en `music/` (autores en `music/LICENCIAS.txt`); volumen `VOL` y cambios en `js/audio.js` · ajustes de música y sonidos: `#opts` en `index.html` · prueba: `node tools/music.mjs`
- Viento y cajas fuertes: `js/hazards.js` · celebración al ganar: `js/party.js` · logo: modelo en `tools/logo/modelo.py` (Blender) y montaje en `tools/logo/icono.py`; original en `tools/logo/logo-1024.png` · imagen al compartir: `img/portada.jpg`
- Tu ciudad (después del nivel 10): mapa desde arriba, tarjeta de cada barrio y cobros en `js/map.js` · reglas (`mod`, `rule`), sitios, precios, dificultad, jefes y lo que da cada torre en `js/lands.js` · plano de las calles, la costa y por dónde van los caminos entre las casas: `js/streets.js` · el suelo que los pinta, con el césped y la mezcla de un barrio a otro: `js/paths.js` · manzanas, cruces con sus pasos de cebra, muelle y mar: `js/blocks.js` · contra qué se choca al andar (casas, mobiliario y coches): `js/solid.js` · puertas de las plazas, por dónde se anda y montaje sobre la marcha: `js/town.js` · tráfico: `js/city.js` · paseo opcional, compras y cobros a pie: `js/stroll.js` · La Selva: `js/selva.js` · para probarla sin tocar la partida de verdad: `?ciudad` · prueba: `node tools/city.mjs` · probabilidad de ganar: `node tools/odds.mjs 20 "9:350000,L1:380000"`
- Nueve escenarios, uno por nivel (el 10 repite el primero con otra luz): `js/places.js` · suelos pintados: `js/ground.js` · montaje del nivel y obstáculos: `js/world.js` · rótulos y vallas: `js/signs.js` · tráfico y humo: `js/city.js` · balanceo de casas, árboles y banderas: `LIVE` en `js/gfx.js`
- Asalto a un barrio: tres rondas (`raid` en `js/game.js`, duración `ROUND_LEN` en `js/config.js`) · contratos: una línea por carta en `js/deals.js` y sus frases en `js/text.js` · prueba: `node tools/raid.mjs` · probabilidad de ganar con un contrato: `node tools/odds.mjs 20 "L1:380000:0.8:oro"`
- Bichos y jefes de cada barrio: quién sale en `js/lands.js` (el primero de `wild` es el suyo), sus números en `js/config.js`, qué hacen y el ataque de cada jefe en `js/wild.js`, su aspecto en `js/fauna.js` · prueba, también de la pausa: `node tools/wild.mjs`
- Pausa y salir a medias (paga como caer, sin contar el dinero inicial): `pause`, `take` y `quit` en `js/ui.js`
- Combos de dos negocios seguidos: una línea por combo en `js/combos.js` y su efecto en `updateFloors` (`js/game.js`) · derrape: `DRIFT` en `js/config.js` y `updateDrift` en `js/game.js`; el aviso en pantalla, el mismo que el del latigazo, es `guide` en `js/ui.js` · sorpresas, de una a tres por partida, elegidas por una ruleta (buenas, súper buenas y malas): cuántas y con qué probabilidad en `LUCK`, cada una en `EVENTS`, las dos en `js/config.js`; cómo se anuncian y la barra de lo que queda, `reel`, `hit` y `luck` en `js/ui.js`; lo que hacen y cuándo pueden salir (`CAN`) en `js/events.js` · prueba de todo: `node tools/extras.mjs`
- Siguiente objetivo: `next()` en `js/ui.js` · código para llevarse la partida (`TB1.…`): `code`, `read` y `clean` en `js/save.js`; si se añade un campo al guardado hay que añadirlo también en `clean` · prueba de los dos: `node tools/codigo.mjs`
- Fluidez del mapa: versión ligera de las manzanas (`far`) en `js/blocks.js`, escalón de calidad propio (`FINE`) y sombra bajo demanda (`still`) en `js/main.js` · prueba: `node tools/mapa.mjs`
- Portadores: `CARRIERS` en `js/config.js` (`perk` es lo que se lee en la tarjeta; `tips`, `guard`, `speed`, `light` y `firm`, lo que hace; no cuentan en la Torre infinita) · latigazo: `WHIP` en `js/config.js` y `updateWhip` en `js/game.js` · prueba: `node tools/rules.mjs` y `node tools/whip.mjs`
- Física de la torre: `js/tower.js` · banco de pruebas: `node tools/physics.mjs`
- Prueba de recorrido con toques: `node tools/e2e.mjs <carpeta de capturas>`
- Diseño en 24 pantallas, de móviles diminutos a tabletas, con muescas y barras del navegador: `node tools/mobile.mjs` (o solo algunas: `node tools/mobile.mjs 0,8`; `LANG2=en` para el inglés) · las de menos de 360 de lado corto se encogen enteras: primer `<script>` tras `viewport` en `index.html` · zoom en vertical: `WIDE` en `js/main.js`
- Partidas simuladas: `node tools/balance.mjs "$(cat tools/set.json)" 6`
- Reglas de niveles, negocios y mejoras: `node tools/rules.mjs`
- Progreso simulado de muchas partidas: `node tools/career.mjs 0.3,0.6,1 26`
- Idioma, reto, foto, Torre infinita y mejoras que salen poco a poco: `node tools/viral.mjs`
