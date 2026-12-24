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

console.log('Tour des Nuages 🏢 : règles du jeu');
const S=T.getS();
S.best.tower=0; S.ez.aim=false;               /* tolérance normale (0,1) */
T.ev('TW_GO=-1'); T.startGame('tower'); let G=T.getG(); frames(30);
check(G.n===0&&!!G.cur&&G.cur.st==='move', 'un bloc glisse au départ');
const x0=G.cur.ax==='x'?G.cur.x:G.cur.z; frames(10);
const x1=G.cur.ax==='x'?G.cur.x:G.cur.z; check(Math.abs(x1-x0)>0.1, 'le bloc avance tout seul');
const put=off=>{ const c=G.cur, t=G.top; if(c.ax==='x') c.x=t.x+off; else c.z=t.z+off; G.drop(); frames(2); };
const c0=S.coins;
put(0); check(G.n===1&&G.perf===1&&G.combo===1, 'bloc parfait : compté, série 1');
check(S.coins-c0===2, 'un bloc parfait rapporte 2 pièces ('+(S.coins-c0)+')');
check(G.top.w===3.2&&G.top.d===3.2, 'la tour garde sa taille après un bloc parfait');
put(0.6); check(G.n===2&&G.combo===0, 'bloc décalé : posé, la série retombe à 0');
const sz=()=>G.top.w*G.top.d;
check(Math.abs(sz()-3.2*2.6)<1e-6, 'le morceau qui dépasse est coupé ('+G.top.w.toFixed(2)+'×'+G.top.d.toFixed(2)+')');
check(G.falls.some(f=>!f.ring), 'le morceau coupé tombe');
const s1=sz(); put(0); put(0); put(0);
check(G.combo===3&&sz()>s1+0.1, 'trois parfaits de suite : la tour grandit ('+s1.toFixed(2)+' → '+sz().toFixed(2)+')');
frames(200); check(!G.falls.length, 'les morceaux tombés disparaissent');
/* bloc complètement raté : le ballon sauve une fois */
const n5=G.n; put(9); check(!G.over&&G.bal===0&&G.n===n5+1, 'raté complet : le ballon 🎈 sauve la partie');
while(G.n<9) put(0);
const c9=S.coins; put(0); check(G.n===10&&S.coins-c9===7, 'au 10e bloc : bonus de 5 pièces ('+(S.coins-c9)+')');
while(G.n<14) put(0.02);
check(G.stage===1, 'à 14 blocs : on change d\'étage (« '+'stage '+G.stage+' »)');
while(G.n<30) put(0);
check(G.batched>=12, 'les étages du bas sont regroupés ('+G.batched+' blocs fusionnés)');
check(G.speed<=5.2&&G.speed>2, 'la vitesse augmente sans devenir folle ('+G.speed.toFixed(2)+')');
frames(120); check(G.cur&&Number.isFinite(G.cur.x)&&Number.isFinite(G.cur.z), 'le bloc reste dans les limites');
check(Math.abs(G.cur.pos)<=4.4+1e-9, 'le bloc fait des allers-retours (±4,4)');
/* fin de partie */
put(9); check(G.over===true, 'raté sans ballon : partie finie');
check(S.best.tower===30, 'record enregistré ('+S.best.tower+')');
frames(120); check(G.endT>1.5, 'la caméra recule doucement vers la tour entière');
let ok=true; try{ G.drop(); G.onDown(); G.onKey('Space'); frames(5); }catch(e){ ok=false; console.log(e); }
check(ok&&G.n===30, 'toucher après la fin ne fait rien');
T.exitGame(); frames(5);
/* mode aide : plus de tolérance et plus lent */
S.ez.aim=true; T.ev('TW_GO=-1'); T.startGame('tower'); G=T.getG(); frames(10);
check(G.help===true&&G.speed<2, 'mode aide : bloc plus lent ('+G.speed.toFixed(2)+')');
put(0.15); check(G.perf===1, 'mode aide : 0,15 de décalage compte comme parfait');
T.exitGame(); frames(5);
console.log(fails.length?'\n✘ '+fails.length+' ÉCHEC(S)':'\nTOUT EST OK'); process.exit(fails.length?1:0);
