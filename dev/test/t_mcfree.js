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
(async()=>{
console.log('MC : drones sans limite, soucoupe jusqu\'à l\'espace');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative';
T.startGame('mc'); let G=T.getG(); frames(30);
// drone du ciel
{ G.droneStart(); for(let i=0;i<120&&!(G.dr&&G.dr.state==='fly');i++) frames(1); const d=G.dr;
  check(d&&d.state==='fly','le drone décolle');
  d.x=P.x+600; d.z=P.z+10; d.y=60; T.joy.y=1; for(let i=0;i<600;i++) frames(1); T.joy.y=0;
  const rd=Math.hypot(d.x-P.x,d.z-P.z);
  check(G.piloting&&rd>500&&S.mc.st.drb===100, 'drone : aussi loin qu\'on veut, batterie infinie ('+Math.round(rd)+' m, 🔋 '+S.mc.st.drb+')');
  const c=G.CH.get(((Math.floor(d.x/16))+32768)*65536+(Math.floor(d.z/16)+32768));
  check(!!(c&&c.mesh), 'le monde se charge autour du drone, même très loin');
  T.keys.add('Space'); for(let i=0;i<60*14;i++) frames(1); T.keys.delete('Space');
  check(d.y>350&&G.spaceK>0.9, 'le drone monte jusqu\'à l\'espace ('+Math.round(d.y)+' m, ciel de l\'espace '+G.spaceK.toFixed(2)+')');
  G.droneStop(); for(let i=0;i<60;i++) frames(1); check(!G.dr&&!G.piloting, 'le drone revient tout de suite quand il est très loin');
  for(let i=0;i<30;i++) frames(1); check(G.spaceK<0.1, 'de retour sur Terre, le ciel redevient normal'); }
// soucoupe volante jusqu'à l'espace
{ const y=G.colTop(Math.floor(P.x),Math.floor(P.z)); const u=G.addVehicle('ufo','#9be37a',P.x+3,y,P.z,0); G.enterVehicle(u); frames(3);
  T.keys.add('Space'); let t=0; while(u.y<200&&t<60*30){ frames(1); t++; } T.keys.delete('Space');
  check(u.y>=200, 'la soucoupe monte haut (200 m en '+(t/60).toFixed(1)+' s)');
  T.keys.add('Space'); for(let i=0;i<60*6;i++) frames(1); T.keys.delete('Space'); frames(30);
  check(G.spaceK>0.9&&u.y>300, 'la soucoupe est dans l\'espace ('+Math.round(u.y)+' m)');
  const w=document.getElementById('spWarp'); check(!!w&&w.style.display!=='none', 'bouton 🌌 Système solaire dans la soucoupe');
  // sous la Lune : on ne la traverse pas par en dessous
  u.x=T.MOON.x+5; u.z=T.MOON.z+5; u.y=T.MOON.y-30; u.vy=0; T.keys.add('Space'); for(let i=0;i<120;i++) frames(1); T.keys.delete('Space');
  check(u.y<T.MOON.y-4, 'on ne traverse pas la Lune par en dessous ('+Math.round(u.y)+')');
  // voyage vers la Planète Rouge, puis on se pose et on descend
  const mars=T.SPACE?T.SPACE.find(b=>b.id==='mars'):null;
  if(mars){ G.warpTo(mars); await new Promise(r=>setTimeout(r,900)); frames(2);
    check(Math.hypot(u.x-mars.x,u.z-mars.z)<mars.R, 'voyage vers la Planète Rouge en soucoupe');
    let k=0; while(u.air&&k<60*20){ u.vy=-10; frames(1); k++; }
    check(!u.air&&Math.abs(u.y-mars.y)<0.5, 'la soucoupe se pose sur la Planète Rouge'); 
    G.exitVehicle(); frames(5); check(!G.ride&&Math.abs(P.y-mars.y)<1, 'on descend sur la planète (pas de chute vers la Terre)'); }
  else check(false,'SPACE non exporté'); }
check(finite(), 'joueur toujours valide');
T.exitGame(); frames(5);
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');

})();
