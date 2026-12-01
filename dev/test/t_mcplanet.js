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
console.log('MC : vraies planètes en blocs');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative';
T.startGame('mc'); let G=T.getG(); frames(30);
const MOON=T.MOON, SP=T.SPACE;
check([48,49,50,51,52,53,54,55].every(i=>T.MB[i]&&T.MB[i].n), 'nouveaux blocs des planètes');
// fusée dans l'espace au-dessus de la Planète Rouge, on descend → on arrive dans son monde
const EX=Math.floor(P.x)+1, EZ=Math.floor(P.z)+1, EY=G.colTop(EX,EZ); G.setB(EX,EY,EZ,11); frames(1);
const mars=SP.find(b=>b.id==='mars'); const earthBlock=G.get(Math.floor(P.x),Math.floor(P.y)-1,Math.floor(P.z));
const r=G.addVehicle('ufo','#9be37a',mars.x,mars.y+30,mars.z,0); G.enterVehicle(r); r.air=true; frames(2);
for(let i=0;i<120&&G.dim==='earth';i++){ r.vy=-10; frames(1); }
check(G.dim==='mars', 'en descendant vers la Planète Rouge, on arrive dans son monde en blocs');
for(let i=0;i<60*8&&r.air;i++){ r.vy=-12; frames(1); }
check(!r.air, 'la soucoupe se pose sur le sol de la planète');
const top=G.get(Math.floor(r.x),Math.floor(r.y)-1,Math.floor(r.z));
check([49,50,51,54,53].includes(top), 'le sol est en sable ou roche rouge (bloc '+top+')');
check(Math.abs(G.grav-0.5)<1e-6, 'gravité de la Planète Rouge : 0.5');
check(G.villagesNear(-100,-100,100,100).length===0, 'pas de villages terriens sur Mars');
G.exitVehicle(); frames(5);
// construire, miner
const bx=Math.floor(P.x)+2, bz=Math.floor(P.z), by=G.colTop(bx,bz); G.setB(bx,by,bz,4); frames(1);
check(G.get(bx,by,bz)===4, 'on peut construire sur la planète');
// un cristal rapporte des pièces
G.setB(bx,by+1,bz,54); const c0=S.mc.cash||0; G.mode='survival'; G.breakAt({x:bx,y:by+1,z:bz}); G.mode='creative'; frames(2);
check(G.get(bx,by+1,bz)!==54||(S.mc.cash||0)>c0, 'cristal extraterrestre miné');
// sauvegarde et rechargement : on revient sur Mars avec la construction
G.saveMC(); T.exitGame(); frames(5); T.startGame('mc'); G=T.getG(); frames(30);
check(G.dim==='mars'&&G.get(bx,by,bz)===4, 'en rechargeant, on est toujours sur Mars avec sa construction');
check(G.vehicles.some(v=>v.type==='ufo'), 'la soucoupe garée sur Mars est toujours là');
// retour sur Terre par le bouton
G.leavePlanet(true); frames(20);
check(G.dim==='earth'&&G.get(Math.floor(P.x),Math.floor(P.y)-1,Math.floor(P.z))!==49, 'bouton 🌍 : retour sur Terre');
check(!G.vehicles.some(v=>v.type==='ufo'), 'la soucoupe est restée sur Mars');
check(G.get(EX,EY,EZ)===11, 'la construction sur Terre est toujours là');
// les 6 planètes se génèrent
for(const id of Object.keys(G.dims?{moon:1,mars:1,ice:1,venus:1,mercury:1,titan:1}:{})){ G.dimSwitch(id); const tops={}; for(let a=0;a<64;a+=8) for(let b=0;b<64;b+=8){ const t=G.colTop(a,b), bl=G.get(a,t-1,b); tops[bl]=(tops[bl]||0)+1; } frames(3);
  check(Object.keys(tops).length>=1&&!tops[1]&&!tops[2]&&!tops[12], id+' : sol de la planète '+JSON.stringify(tops)); }
G.dimSwitch('earth'); frames(5); check(G.get(EX,EY,EZ)===11, 'retour sur Terre : rien n\'a bougé');
// Lune par le système solaire
const roc=G.addVehicle('rocket','#f4f4f4',P.x+3,P.y+200,P.z,0); G.enterVehicle(roc); roc.air=true; frames(2);
G.warpTo(SP.find(b=>b.id==='moon')); await new Promise(r=>setTimeout(r,400)); frames(3);
check(G.dim==='moon'&&Math.abs(G.grav-0.38)<1e-6, '🌌 Système solaire → la Lune en blocs (gravité faible)');
// repartir en montant très haut
for(let i=0;i<60*12&&G.dim==='moon';i++){ roc.air=true; roc.vy=34; frames(1); }
check(G.dim==='earth'&&roc.y>250, 'en montant très haut, on quitte la Lune et on se retrouve dans l\'espace');
G.saveMC(); const sv=JSON.parse(ctx.localStorage.getItem('cubiverse-mc-v1'));
check(sv.dim==='earth'&&sv.pl&&Array.isArray(sv.pl.mars)&&sv.pv.some(q=>q[0]==='mars'&&q[1]==='ufo'), 'sauvegarde : construction et soucoupe de Mars gardées');
check(finite(), 'joueur toujours valide');
T.exitGame(); frames(5);
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
})();
