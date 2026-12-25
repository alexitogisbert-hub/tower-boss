// Carreras simuladas en paralelo. node tools/career.mjs "0.3,0.6,0.9,0.6" [partidas]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const SK = (process.argv[2] || '0.3,0.6,0.6,1').split(',').map(Number), N = +(process.argv[3] || 20);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(SK.map(async sk => { const p = await (await b.newContext({ viewport: { width: 195, height: 422 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 600))); await p.goto('http://localhost:8123/index.html?lang=es'); await p.waitForFunction(() => window.__dev, null, { timeout: 60000 }); await p.addScriptTag({ url: 'tools/bot.js' }); console.log(`\n== habilidad ${sk}\n` + (await p.evaluate(([s, n]) => { __dev.pause(true); return __career(s, n); }, [sk, N])).join('\n')); }));
await b.close();
