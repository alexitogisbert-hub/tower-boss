// Capturas de momentos concretos. node tools/scenes.mjs <carpeta> [nombres,...]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const [,, dir, only] = process.argv;
const S = {
  combate: [0, 390, 844, `run(0,60*70)`],
  derrumbe: [0, 390, 844, `run(0,60*80);tower(11);run(0,30);g.stun=0;g.sim.kick(1,.3,26,.35);step(16)`],
  latigazo: [0, 390, 844, `run(0,60*60);tower(9);for(let i=0;i<12;i++)g.spawn('rival',g.x+Math.cos(i)*4,g.z+Math.sin(i)*4);g.sim.startWhip(.6,1);g.whipHit=new Set();step(22)`],
  jefe1: [0, 390, 844, `run(0,60*60);tower(10);g.t=134.9;run(0,60*6)`],
  jefe2: [1, 390, 844, `tower(9);g.t=134.9;run(0,60*8)`],
  jefe3: [2, 390, 844, `tower(12);g.t=134.9;run(0,60*8)`],
  zona2: [1, 390, 844, `run(0,60*55)`],
  zona3: [2, 390, 844, `run(0,60*65)`],
  treinta: [2, 390, 844, `g.setCarrier('exo');run(0,60*30);tower(29);step(20)`],
  menu3: [2, 390, 844, `__dev.save.d.carrier='exo';__dev.save.d.capital=54200;__dev.save.d.zone=2;__dev.save.d.sel=2;__dev.save.d.biz=['tesla'];__dev.save.d.owned=['bici','exo'];__dev.ui.tab='biz';__dev.app.menu();g.update(.016)`],
  gana1: [0, 390, 844, `tower(10);g.cash=800;g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};g.boss.land=true;g.boss.y=0;g.boss.x=5;g.boss.z=-3;g.damage(g.boss,1e7,{dx:1,dz:0});realtime(0.5)`],
  gana2: [0, 390, 844, `tower(10);g.cash=800;g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};g.boss.land=true;g.boss.y=0;g.boss.x=5;g.boss.z=-3;g.damage(g.boss,1e7,{dx:1,dz:0});realtime(2.2)`],
  gana3: [0, 390, 844, `tower(10);g.cash=800;g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};g.boss.land=true;g.boss.y=0;g.boss.x=5;g.boss.z=-3;g.damage(g.boss,1e7,{dx:1,dz:0});realtime(3.5)`],
  gana4: [0, 390, 844, `tower(10);g.cash=800;g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};g.boss.land=true;g.boss.y=0;g.boss.x=5;g.boss.z=-3;g.damage(g.boss,1e7,{dx:1,dz:0});realtime(4.6)`],
  gana12: [11, 390, 844, `tower(12);g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};for(const b of [...g.bosses]){b.land=true;b.y=0;g.damage(b,1e8,{dx:1,dz:0})};realtime(3.6)`],
  resultado: [0, 390, 844, `tower(10);g.cash=800;g.t=134.9;run(0,150);g.x=0;g.z=2;g.vx=g.vz=0;g.input={x:0,z:0,m:0};g.boss.land=true;g.boss.y=0;g.boss.x=5;g.boss.z=-3;g.damage(g.boss,1e7,{dx:1,dz:0});realtime(7);wait=1900`],
  viento: [4, 390, 844, `run(0,60*30);tower(9);g.hazards.gust();run(0,60*2.2)`],
  cajas: [6, 390, 844, `run(0,60*40);tower(8);for(let i=0;i<4;i++)g.hazards.dropSafe(g.x+Math.cos(i*1.6)*4,g.z+Math.sin(i*1.6)*4-1);step(74)`],
  bombas: [3, 390, 844, `run(0,60*20);tower(6);for(let i=0;i<3;i++)g.spawn('bomb',g.x+Math.cos(i*2)*2.4,g.z+Math.sin(i*2)*2.4);for(let i=0;i<2;i++)g.spawn('thief',g.x+3+i,g.z-3);g.k.power=0;step(30)`],
  dorados: [7, 390, 844, `run(0,60*30);tower(8);for(let i=0;i<5;i++){const e=g.spawn('gang',g.x+Math.cos(i)*4,g.z+Math.sin(i)*4-1);e.gold=true;e.s*=1.25;e.hp=900}step(10)`],
  gemelos: [8, 390, 844, `g.setCarrier('sumo');tower(12);g.t=134.9;run(0,60*6)`],
  nuevos: [0, 390, 844, `const N=['pizza','ice','clinic','disco','hotel','pet'];while(g.n<6)g.pushFloor(g.makeFloor(N[g.n],2,50));for(let i=0;i<14;i++){const e=g.spawn('gang',g.x+Math.cos(i)*(4+i%3),g.z+Math.sin(i)*(4+i%3));e.hp=400}g.hp=60;run(0,70)`],
  mejoras: [0, 390, 844, `const v=__dev.save.d;v.capital=5200;v.lvl={steel:3,power:2,health:1};v.zone=3;v.sel=2;v.best=[7100,9000];__dev.ui.tab='up';__dev.app.menu();g.update(.016)`],
  negocios: [0, 390, 844, `const v=__dev.save.d;v.capital=5200;v.mast={cafe:3};v.biz=['pizza'];v.zone=3;v.sel=2;__dev.ui.tab='biz';__dev.app.menu();g.update(.016)`],
  pierde: [0, 390, 844, `tower(7);g.cash=300;g.die();for(let i=0;i<170;i++)g.update(1/60);wait=1900`],
  w1: [0, 390, 844, `tower(9);for(let i=0;i<12;i++)g.spawn("rival",g.x+Math.cos(i)*4,g.z+Math.sin(i)*4);g.input.m=0;g.sim.startWhip(.6,1);g.whipHit=new Set();step(8)`],
  w2: [0, 390, 844, `tower(9);for(let i=0;i<12;i++)g.spawn("rival",g.x+Math.cos(i)*4,g.z+Math.sin(i)*4);g.sim.startWhip(.6,1);g.whipHit=new Set();step(16)`],
  w3: [0, 390, 844, `tower(9);for(let i=0;i<12;i++)g.spawn("rival",g.x+Math.cos(i)*4,g.z+Math.sin(i)*4);g.sim.startWhip(.6,1);g.whipHit=new Set();step(26)`],
  w4: [0, 390, 844, `tower(9);g.sim.startWhip(.6,1);g.whipHit=new Set();step(60)`],
  pc: [0, 1280, 720, `run(0,60*60)`], se: [0, 375, 560, `run(0,60*50)`], menuse: [0, 375, 620, `__dev.app.menu();g.update(.016)`], menupc: [1, 1280, 720, `__dev.app.menu();g.update(.016)`],
};
const names = only ? only.split(',') : Object.keys(S);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const q = [...names]; await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) {
  const n = q.shift(), [z, w, h, js] = S[n], p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log(n, 'ERR', e.stack.slice(0, 500)));
  await p.goto('http://localhost:8123/index.html?lang=es'); await p.waitForFunction(() => window.__dev, null, { timeout: 60000 }); await p.addScriptTag({ url: 'tools/bot.js' });
  const w8 = await p.evaluate(`(()=>{const d=__dev,g=d.game;d.pause(true);d.save.d.runs=9;d.save.d.zone=${z};d.save.d.sel=${z};d.app.play(${z});let wait=60;const bot=__bot(g,.8);const step=n=>{for(let i=0;i<n;i++)g.update(1/60)};const realtime=T=>{for(let t=0;t<T;t+=1/60){g.update(1/60);d.camera(1/60)}};const run=(z,n)=>{for(let i=0;i<n&&g.state!=='dead';i++){g.hp=Math.max(g.hp,60);bot(1/60);g.update(1/60)}};const tower=n=>{const K=['cafe','gym','bank','cafe','casino','cafe','tesla','bank','rocket','heli','cafe','gym','casino'];while(g.n<n){const f=g.makeFloor(K[g.n%K.length],1+(g.n*7%5>2)+(g.n%6==1),50*(g.n+1));g.pushFloor(f)}step(30)};${js};if(g.state!=='won')for(let i=0;i<70;i++)d.camera(1/20);d.renderer.render(d.scene,d.cam);return wait})()`);
  await p.waitForTimeout(w8); await p.screenshot({ path: `${dir}/${n}.png` }); await p.close(); } }));
await b.close();
