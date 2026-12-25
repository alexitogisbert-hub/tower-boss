// Captura en formato móvil. node tools/play.mjs <salida> "<js en página>" [espera ms] [ancho] [alto]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const [,, out, js = '', wait = 800, w = 390, h = 844] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true });
p.on('console', m => { if (!/GPU stall/.test(m.text())) console.log(m.type(), m.text()); }); p.on('pageerror', e => console.log('ERR', e.stack));
await p.goto('http://localhost:8123/index.html?lang=es'); await p.waitForFunction(() => window.__dev, null, { timeout: 30000 }).catch(() => console.log('sin __dev'));
await p.waitForTimeout(500); if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log(JSON.stringify(r)); } await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close();
