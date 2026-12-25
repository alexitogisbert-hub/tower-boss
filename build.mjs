// Prepara lo que se sube a la web: todo el código en un archivo, los estilos dentro de la página y nombres con huella,
// para que el navegador los guarde para siempre y las visitas siguientes solo pidan el HTML. En local no hace falta: basta servir esta carpeta.
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist', FILES = OUT + '/a', read = f => readFileSync(f);
rmSync(OUT, { recursive: true, force: true }); mkdirSync(FILES, { recursive: true });
const put = (name, data) => { const [base, ext] = name.split('.'), file = `${base}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${ext}`; writeFileSync(`${FILES}/${file}`, data); return 'a/' + file; };

// Dirección del contador de visitas, si Vercel la da al montar la web
const conf = Object.entries(process.env).find(([k, v]) => k.endsWith('VERCEL_OBSERVABILITY_CLIENT_CONFIG') && v)?.[1], insights = conf ? JSON.parse(conf).analytics || {} : {};
console.log('Contador:', insights.scriptSrc || 'ruta clásica');
const js = await build({ define: { INSIGHTS: JSON.stringify(insights) }, entryPoints: ['js/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', write: false }); let juego = js.outputFiles[0].text;
const fonts = readdirSync('fonts').filter(f => f.endsWith('.woff2')).map(f => [f, put(f, read('fonts/' + f))]), logo = put('logo.webp', read('img/logo.webp'));
let css = (await transform(read('css/style.css').toString(), { loader: 'css', minify: true, target: ['chrome100', 'safari15.4'] })).code, html = read('index.html').toString();
const swap = (s, from, to) => { if (!s.includes(from)) throw new Error('No encuentro ' + from); return s.replaceAll(from, () => to); };
for (const [f, url] of fonts) { css = swap(css, '../fonts/' + f, url); html = swap(html, 'fonts/' + f, url); }
for (const f of readdirSync('music').filter(f => f.endsWith('.mp3'))) juego = swap(juego, 'music/' + f, put(f, read('music/' + f)));
html = swap(html, '<link rel="stylesheet" href="css/style.css">', `<style>${css.trim()}</style>`); html = swap(html, 'img/logo.webp', logo); html = swap(html, 'js/main.js', put('juego.js', juego));
writeFileSync(OUT + '/index.html', html); cpSync('app.webmanifest', OUT + '/app.webmanifest'); cpSync('img', OUT + '/img', { recursive: true, filter: f => !f.endsWith('logo.webp') });
console.log(readdirSync(FILES).join('\n'));
