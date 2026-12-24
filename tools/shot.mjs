// node tools/shot.mjs <ruta> <salida.png> [ancho] [alto] [espera ms]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const [,, url, out, w = 1400, h = 1000, wait = 1500] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => console.log(m.type() === 'error' || m.type() === 'warning' ? '!! ' + m.text() : m.text())); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8123/' + url); await p.waitForTimeout(+wait); await p.screenshot({ path: out }); console.log(await p.title()); await b.close();
