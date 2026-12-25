// Partidas simuladas en lote. node tools/balance.mjs "<escenarios JSON>" [n]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const SC = JSON.parse(process.argv[2]), N = +(process.argv[3] || 6);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all([0, 1, 2, 3].map(async w => {
  const p = await b.newPage({ viewport: { width: 195, height: 422 } }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 600)));
  await p.goto('http://localhost:8123/index.html?lang=es'); await p.waitForFunction(() => window.__dev, null, { timeout: 60000 }); await p.addScriptTag({ url: 'tools/bot.js' });
  for (let i = w; i < SC.length; i += 4) { const [name, z, sk, lvl, opt] = SC[i]; const r = await p.evaluate(([z, sk, lvl, opt, N]) => { __dev.pause(true); __dev.app.zone(z); const a = []; for (let i = 0; i < N; i++) a.push(__run(z, sk, lvl || {}, opt || {})); return a; }, [z, sk, lvl, opt, N]);
    const av = k => Math.round(r.reduce((s, x) => s + x[k], 0) / r.length); console.log(`\n${name}: gana ${r.filter(x => x.win).length}/${N} · valor ${av('val')} [${r.map(x => x.val).sort((a, b) => a - b).join(' ')}] · dur ${av('t')}s (jefe ${av('boss')}s) · máx pisos ${av('max')} · caídos ${av('falls')} perdidos ${av('lost')} salvados ${av('saved')} · bajas ${av('kills')}\n   ${r[0].lg}`); }
}));
await b.close();
