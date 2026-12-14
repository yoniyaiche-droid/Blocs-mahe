// Simulation headless : THREE et le DOM sont remplacés par des bouchons,
// la logique du jeu (physique, collisions, règles) tourne avec de vrais nombres.
const vm = require('vm');
const fs = require('fs');

function stub(name) {
  const store = new Map();
  const target = function () {};
  return new Proxy(target, {
    get(t, p) {
      if (p === Symbol.toPrimitive) return () => 0;
      if (p === Symbol.iterator) return function* () {};
      if (p === 'then' || p === 'toJSON') return undefined;
      if (store.has(p)) return store.get(p);
      if (p === 'length') return 0;
      if (typeof p === 'symbol') return undefined;
      const s = stub(name + '.' + String(p)); store.set(p, s); return s;
    },
    set(t, p, v) { store.set(p, v); return true; },
    apply() { return stub(name + '()'); },
    construct() { return stub('new ' + name); },
  });
}

class FakeEl {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st;
    this.dataset = {}; this._cls = new Set(); this.children = []; this._ls = {};
    this.textContent = ''; this._html = ''; this.isConnected = true; this.scrollTop = 0; this.offsetWidth = 100; this.value = '';
    const self = this;
    this.classList = {
      add: (...c) => c.forEach(x => self._cls.add(x)), remove: (...c) => c.forEach(x => self._cls.delete(x)),
      toggle: (c, f) => { const on = f === undefined ? !self._cls.has(c) : !!f; on ? self._cls.add(c) : self._cls.delete(c); return on; },
      contains: c => self._cls.has(c),
    };
  }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._cls].join(' '); }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  fire(t, e) { (this._ls[t] || []).forEach(f => f(Object.assign({ preventDefault() {}, stopPropagation() {}, pointerId: 1, clientX: 0, clientY: 0, button: 0 }, e || {}))); }
  querySelectorAll() { return []; }
  insertBefore(n, r) { const i = this.children.indexOf(r); if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); n.parentNode = this; return n; }
  removeChild(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); n.parentNode = null; return n; }
  get lastChild() { return this.children[this.children.length - 1]; }
  get firstChild() { return this.children[0] || null; }
  setAttribute() {} getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  setPointerCapture() {} getContext() { return stub('ctx2d'); } toDataURL() { return 'data:image/png;base64,AAA'; } blur() {} focus() {}
}

const els = {};
const winListeners = {};
const raf = [];
const lsData = new Map();
const document = {
  getElementById: id => els[id] || (els[id] = new FakeEl('div')),
  createElement: t => new FakeEl(t),
  createTextNode: t => ({ textContent: t }),
  querySelectorAll: () => [],
  body: new FakeEl('body'), documentElement: new FakeEl('html'),
  addEventListener() {}, hidden: false,
};
const ctx = {
  document, THREE: stub('THREE'), navigator: { maxTouchPoints: 5 },
  localStorage: { getItem: k => (lsData.has(k) ? lsData.get(k) : null), setItem: (k, v) => lsData.set(k, String(v)), removeItem: k => lsData.delete(k) },
  performance: { now: (() => { let t = 0; return () => (t += 2); })() },
  requestAnimationFrame: cb => raf.push(cb),
  setTimeout, clearTimeout, console,
  innerWidth: 390, innerHeight: 844, devicePixelRatio: 3,
  addEventListener: (t, f) => (winListeners[t] = winListeners[t] || []).push(f),
};
ctx.window = ctx;
// SEEDED : hasard reproductible
{ let a = +(process.env.SEED || Date.now() % 100000); const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const M = Object.create(Math); M.random = r; ctx.Math = M; console.log('graine ' + (process.env.SEED || 'auto')); }
const hb = document.getElementById('hotbar'); for (let i = 0; i < 5; i++) hb.appendChild(new FakeEl('button'));
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/app.js', 'utf8'), ctx, { filename: 'app.js' });

const T = ctx.__t; const MWPN = T.MWPN;
const newEggForTest = r => ({ kind: 'egg', r, t: 10 });
let now = 1000;
function frames(n, ms = 16.7) { for (let i = 0; i < n; i++) { now += ms; const cbs = raf.splice(0); cbs.forEach(cb => cb(now)); } }
const P = T.P;
const fails = [];
function check(cond, msg) { console.log((cond ? '  ✔ ' : '  ✘ ') + msg); if (!cond) fails.push(msg); }
function finite() { return [P.x, P.y, P.z, P.vx, P.vy, P.vz].every(Number.isFinite); }
function place(x, y, z) { Object.assign(P, { x, y, z, vx: 0, vy: 0, vz: 0, onGround: false, ground: null, knock: 0, inv: 0 }); }


const lsKey='cubiverse-mc-v1';
const SEED=+process.env.SEED;
console.log('MC : cannes à sucre 🎋, jus 🥤, imprimante 3D 🖨️, dragon rouge 🐉');
const S=T.getS(); S.mc.mods={}; S.mc.mode='survival'; S.mc.ab='never'; S.mc.cash=1000; S.mc.own=[]; delete S.mc.drg; S.mc.prt=[];
T.startGame('mc'); let G=T.getG(); frames(30); if(G.closePanel) G.closePanel(); P.fly=false;
const run=(sec,fn)=>{ for(let i=0;i<sec*60;i++){ frames(1); if(fn&&fn()) return true; } return false; };
const ban=()=>document.getElementById('banner').textContent;
const calm=()=>{ G.dayT=0.3; for(const e of G.mobs) if(e.kind==='zombie') G.killMob(e); };
// 1. cannes générées au bord de l'eau
const pcx=Math.floor(P.x)>>4, pcz=Math.floor(P.z)>>4; let cn=0, wet=0, col=null;
for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++){ const c=G.chunk(pcx+i,pcz+j), W=c.W; for(let y=1;y<60&&y<W.length/256-1;y++) for(let z=1;z<15;z++) for(let x=1;x<15;x++){ const k=(y*16+z)*16+x; if(W[k]!==56) continue; cn++;
    if(W[k-256]!==56){ const nb=[W[k-256+1],W[k-256-1],W[k-256+16],W[k-256-16]]; if(nb.includes(10)) wet++; let h=0; while(W[k+256*h]===56) h++; if(!col||h>col.h) col={x:c.cx*16+x,y,z:c.cz*16+z,h}; } } }
check(cn>0&&wet>0,'des cannes à sucre poussent au bord de l\'eau ('+cn+' blocs, '+wet+' touffes)');
// 2. récolte : les morceaux du dessus tombent aussi
G.inv[56]=0; P.x=col.x+2.5; P.z=col.z+0.5; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; run(1);
G.breakAt({x:col.x,y:col.y,z:col.z}); check(G.inv[56]===col.h&&G.get(col.x,col.y,col.z)!==56&&G.get(col.x,col.y+1,col.z)!==56,'récolte d\'une canne de '+col.h+' blocs : +'+G.inv[56]+' 🎋 (toute la tige tombe)');
// 3. replanter (herbe oui, pierre non) et repousser
const px=Math.floor(P.x)+2, pz=Math.floor(P.z); let gy=G.colTop(px,pz); G.setB(px,gy-1,pz,1);
G.inv[56]=5; G.hot[G.sel]=56; G.placeAt({x:px,y:gy-1,z:pz,nx:0,ny:1,nz:0}); check(G.get(px,gy,pz)===56&&G.inv[56]===4,'on replante une canne sur l\'herbe');
G.setB(px+2,gy-1,pz,3); G.placeAt({x:px+2,y:gy-1,z:pz,nx:0,ny:1,nz:0}); check(G.get(px+2,gy,pz)!==56&&/herbe/.test(ban()),'pas sur la pierre : « '+ban().slice(0,50)+'… »');
G.caneGrow(true); G.caneGrow(true); G.caneGrow(true); check(G.get(px,gy+1,pz)===56&&G.get(px,gy+2,pz)===56&&G.get(px,gy+3,pz)!==56,'elle repousse jusqu\'à 3 blocs de haut');
// 4. machine à jus
const flat=()=>{ const x=Math.floor(P.x)-2, z=Math.floor(P.z)+2, y=G.colTop(x,z); if(!G.get(x,y-1,z)||T.MB[G.get(x,y-1,z)].liquid) G.setB(x,y-1,z,1); return {x,y:y-1,z,nx:0,ny:1,nz:0}; };
G.inv[56]=0; S.mc.own.push(186); G.giveHot(186); const h1=flat(); G.placeAt(h1); const J=G.machs.find(q=>q.mach==='juicer');
check(!!J,'🧃 la machine à jus est posée');
G.useMach(J); check(!J.job&&/canne/.test(ban()),'sans canne : « '+ban().slice(0,40)+'… »');
G.inv[56]=2; G.useMach(J); check(!!J.job&&G.inv[56]===1,'avec une canne : les rouleaux tournent');
run(3.2); check(!J.job&&G.inv[185]===1,'🥤 +1 jus de canne (« '+ban().slice(0,40)+'… »)');
// 5. boire
calm(); G.hp=10; const sp0=G.speedMul(), jv0=G.jumpV; G.hot[G.sel]=185; G.onAction();
check(G.hp===16&&G.inv[185]===0&&G.energy>20,'glou glou : +6 ❤️ ('+G.hp+'/20) et énergie ⚡');
check(G.speedMul()>sp0*1.4&&G.jumpV>jv0*1.2,'plus vite (×'+(G.speedMul()/sp0).toFixed(2)+') et plus haut');
G.onAction(); check(/Plus de jus/.test(ban()),'plus de jus : « '+ban().slice(0,40)+'… »');
// 6. imprimante 3D
S.mc.own.push(188); G.giveHot(188); P.x+=3; run(0.5); const h2=flat(); G.placeAt(h2); const Q=G.machs.find(q=>q.mach==='printer'); check(!!Q,'🖨️ l\'imprimante 3D est posée');
G.usePrinter(Q); const pn=document.getElementById('mcPanel'); const nb=pn&&pn.children[1]?pn.children[1].children.length:0; check(G.panel==='printer'&&nb>=4,'elle ouvre le choix des modèles et des couleurs');
G.closePanel(); G.inv[56]=0; check(!G.prtStart(Q,0,0)&&/filament/.test(ban()),'en survie il faut une canne pour faire le filament');
G.inv[56]=3; check(G.prtStart(Q,0,0)&&G.inv[56]===2,'impression d\'un dinosaure rouge 🦖');
run(5); const mid=Q.job&&!Q.job.done&&Q.job.t>4; run(6); check(mid&&Q.job&&Q.job.done,'couche par couche… terminé ! (« '+ban().slice(0,40)+'… »)');
G.usePrinter(Q); check(!Q.job&&G.hot[G.sel]===200&&S.mc.prt.indexOf(200)>=0,'on récupère la figurine : elle est dans la main');
const h3=flat(); const nsq=G.squish.length; G.placeAt(h3); check(G.squish.length===nsq+1&&G.squish[G.squish.length-1].id===200,'on la pose dans le monde');
G.prtStart(Q,99,2); run(13); G.usePrinter(Q); check(S.mc.own.indexOf(187)>=0&&S.mc.sadC===2,'🏇 on imprime une selle de dragon bleue');
// 7. adopter le dragon
const cash0=S.mc.cash; check(G.drgAdopt()&&S.mc.cash===cash0-250,'🥚 adoption : un œuf apparaît (-250 🪙)');
run(6,()=>!!G.drgV()); let v=G.drgV(); check(!!v&&S.mc.drg&&S.mc.drg.n&&/né/.test(ban()),'🐉 il éclot : « '+ban().slice(0,55)+'… »');
// 8. selle et montée
const own187=S.mc.own.splice(S.mc.own.indexOf(187),1); G.enterVehicle(v); check(!G.ride&&/selle/.test(ban()),'sans selle : câlin ❤️ et « il lui faut une selle »');
S.mc.own.push(187); G.enterVehicle(v); check(!G.ride&&S.mc.drg.saddle&&S.mc.drg.sc===2&&S.mc.own.indexOf(187)<0&&v.parts.saddle.visible,'on lui met la selle bleue');
G.enterVehicle(v); check(G.ride===v,'on monte sur son dos !');
// 9. voler
const y0=v.y; T.keys.add('Space'); run(1.5);  T.keys.delete('Space'); check(v.air&&v.y>y0+4,'▲ : il décolle (+'+(v.y-y0).toFixed(1)+' m)');
const x0=v.x, z0=v.z; T.keys.add('KeyW'); run(2.5); T.keys.delete('KeyW'); const dist=Math.hypot(v.x-x0,v.z-z0); check(dist>20,'il vole vite ('+dist.toFixed(0)+' m en 2,5 s)');
const n0=G.projs.length; G.vcd={g:0,s:0}; G.vehFire('gun'); const fl=G.projs.slice(n0); check(fl.length>0&&fl[0].W.k==='dfire','🔥 souffle de feu');
G.vcd={g:0,s:0}; G.vehFire('spec'); check(G.projs.some(p=>p.W.k==='dball'),'☄️ boule de feu');
// 10. descendre en vol : parachute, il se pose près de moi
if(!v.air){ T.keys.add('Space'); run(1); T.keys.delete('Space'); } G.exitVehicle(); check(!G.ride&&P.fall<0,'descendre en vol : 🪂 parachute');
run(10,()=>P.onGround); run(6); const dd=Math.hypot(v.x-P.x,v.z-P.z); const hov=v.y-G.vGround(v.x,v.z,v.y+0.6); check(dd<12&&(!v.air||hov<3),(v.air?'il reste au-dessus de l\'eau':'il se pose')+' près de moi ('+dd.toFixed(1)+' m)');
// 11. il me suit
calm(); { let best=null; for(let k=0;k<16&&!best;k++){ const a=k/16*Math.PI*2, x=P.x+Math.cos(a)*40, z=P.z+Math.sin(a)*40, t=G.colTop(Math.floor(x),Math.floor(z)), b=G.get(Math.floor(x),t-1,Math.floor(z)); if(b===1||b===2||b===5||b===3) best={x,z,t}; } if(best){ P.x=best.x; P.z=best.z; P.y=best.t+0.2; } } P.vx=P.vy=P.vz=0; run(12); const d2=Math.hypot(v.x-P.x,v.z-P.z); check(d2<14,'il me suit quand je pars loin ('+d2.toFixed(1)+' m)');
// 12. on ne le range pas
G.removeVehicle(v); if(G.storeAll) G.storeAll(); check(G.drgV()===v,'« tout ranger » et rester appuyé ne le rangent pas');
// 13. jus pour le dragon
G.inv[185]=1; G.hot[G.sel]=185; G.enterVehicle(v); check(G.drgHappy>30&&G.inv[185]===0&&!G.ride,'😋 il boit le jus de canne : il vole plus vite');
// 14. il me protège
for(let k=0;k<40&&!G.spawnMob('zombie',5,9,true);k++); const zb=G.mobs.filter(e=>e.kind==='zombie'&&!e.dead).pop(); let hz=0; if(zb){ zb.x=v.x+Math.sin(v.yaw)*7; zb.z=v.z+Math.cos(v.yaw)*7; zb.y=G.colTop(Math.floor(zb.x),Math.floor(zb.z)); hz=zb.hp; }
run(3,()=>!zb||zb.dead||zb.hp<hz); check(!!zb&&(zb.dead||zb.hp<hz),'🔥 il crache du feu sur un monstre qui approche');
// 15. sauvegarde
G.saveMC(); T.exitGame(); frames(5); T.startGame('mc'); G=T.getG(); frames(30); v=G.drgV();
check(!!v&&S.mc.drg.saddle&&v.parts.saddle.visible,'sauvegarde : le dragon et sa selle sont là');
check(G.machs.length===2&&G.squish.some(q=>q.id===200),'sauvegarde : machine à jus, imprimante et figurine');
check([P.x,P.y,P.z].every(Number.isFinite),'(positions OK)');
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
