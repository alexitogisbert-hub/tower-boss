# Tower Boss

Juego web 3D para móvil. Sin compilación: `index.html`, `css/`, `js/`, `img/` y `lib/` (Three.js r180).

- Probar en local: `python3 -m http.server 8123` y abrir `http://localhost:8123`
- Equilibrio (precios, vida, jefes, mejoras, qué trae cada nivel): `js/config.js`
- Viento y cajas fuertes: `js/hazards.js` · celebración al ganar: `js/party.js` · logo: modelo en `tools/logo/modelo.py` (Blender) y montaje en `tools/logo/icono.py`; original en `tools/logo/logo-1024.png` · imagen al compartir: `img/portada.jpg`
- Escenario: `js/world.js` · rótulos y vallas: `js/signs.js` · tráfico y humo: `js/city.js` · balanceo de casas, árboles y banderas: `LIVE` en `js/gfx.js`
- Física de la torre: `js/tower.js` · banco de pruebas: `node tools/physics.mjs`
- Prueba de recorrido con toques: `node tools/e2e.mjs <carpeta de capturas>`
- Diseño en 8 tamaños de móvil: `node tools/mobile.mjs` · zoom en vertical: `WIDE` en `js/main.js`
- Partidas simuladas: `node tools/balance.mjs "$(cat tools/set.json)" 6`
- Reglas de niveles, negocios y mejoras: `node tools/rules.mjs`
- Progreso simulado de muchas partidas: `node tools/career.mjs 0.3,0.6,1 26`
