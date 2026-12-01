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

const T = ctx.__t;
const newEggForTest = r => ({ kind: 'egg', r, t: 10 });
let now = 1000;
function frames(n, ms = 16.7) { for (let i = 0; i < n; i++) { now += ms; const cbs = raf.splice(0); cbs.forEach(cb => cb(now)); } }
const P = T.P;
const fails = [];
function check(cond, msg) { console.log((cond ? '  ✔ ' : '  ✘ ') + msg); if (!cond) fails.push(msg); }
function finite() { return [P.x, P.y, P.z, P.vx, P.vy, P.vz].every(Number.isFinite); }
function place(x, y, z) { Object.assign(P, { x, y, z, vx: 0, vy: 0, vz: 0, onGround: false, ground: null, knock: 0, inv: 0 }); }
const S = T.getS();
console.log('TURBO BOLIDES');
const RC = T.RC, HW = RC.RC_HW;
function findBtn(node, txt) { for (const c of node.children || []) { if (c.tagName === 'BUTTON' && (c.children || []).some(x => x.tagName === 'B' && x.textContent.indexOf(txt) >= 0)) return c; const r = findBtn(c, txt); if (r) return r; } return null; }
function choose(txt) { const b = findBtn(document.getElementById('choice'), txt); if (!b) { console.log('    (bouton introuvable : ' + txt + ')'); return false; } b.fire('click'); return true; }
function hero(G, id) { const h = T.HEROES.find(h => h.id === id); T.heroUse(G, h); G.chosen(h); frames(5); }
// ---- analyse des virages de tous les circuits : rayon, voisinages ambigus, pilotes enfants simulés ----
const CIRCS=Object.keys(RC.RC_CIRC); console.log('circuits :',CIRCS.join(' '));
function kid2(G,maxFr,o){ const T_=G.T,N=T_.N,q=[]; const st={fr:0,wallFr:0,hits:0,jumps:0,resp:0,slow:0,where:{}}; let onW=false, pi=G.car.i, prevResp=0;
  while((G.phase==='race'||G.phase==='count')&&st.fr<maxFr){ const c=G.car, la=(c.i+(o.look||6))%N, ta=Math.atan2(T_.tx[la],T_.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
    let s=Math.max(-o.max,Math.min(o.max,-d*(o.gain||4)-c.off*0.06)); if(o.bang) s=Math.abs(s)>0.15?Math.sign(s)*o.max:0;
    q.push(s); T.joy.x=q.length>o.delay?q.shift():0; T.joy.y=o.jy||0; G.btn.drift=false;
    if(o.nitro&&G.nitro>=0.3&&c.nitT<=0&&G.phase==='race') G.useNitro();
    frames(1); st.fr++;
    if(G.phase==='race'){ const w=Math.abs(c.off)>=HW+0.3; if(w){ st.wallFr++; if(!onW){ st.hits++; const k=Math.round(c.i/20)*20; st.where[k]=(st.where[k]||0)+1; } } onW=w;
      const di=Math.abs(c.i-pi); if(di>8&&di<N-8) st.jumps++; if(c.spd<8&&G.raceT>4) st.slow++; }
    pi=G.car.i; }
  T.joy.x=0; T.joy.y=0; return st; }
const pilots=[{n:'réactif',delay:8,max:0.7},{n:'lent',delay:16,max:0.7},{n:'pouce timide',delay:12,max:0.45},{n:'tout ou rien',delay:12,max:0.8,bang:1},{n:'turbo partout',delay:12,max:0.7,nitro:1}];
for(const k of CIRCS){
  T.startGame('race'); let G=T.getG(); frames(5); choose('Contre-la-montre'); choose(RC.RC_CIRC[k].n.split(' ')[0]); hero(G,'mina'); frames(270); G=T.getG();
  const Tt=G.T,N=Tt.N; let minR=1e9, mi=0; for(let i=0;i<N;i++){ const r=1/Math.max(1e-6,Math.abs(Tt.k[i])); if(r<minR){ minR=r; mi=i; } }
  let amb=[]; for(let i=0;i<N;i+=2) for(let j=i+40;j<N;j+=2){ if(N-(j-i)<40) continue; const dx=Tt.px[i]-Tt.px[j], dz=Tt.pz[i]-Tt.pz[j], dy=Math.abs(Tt.py[i]-Tt.py[j]); if(dx*dx+dz*dz<(2*HW+3)**2&&dy<4) amb.push(i+'~'+j); }
  console.log('\n'+k+' ('+G.circ+') : '+N+' points, pas '+Tt.sp.toFixed(2)+' m, rayon mini '+minR.toFixed(1)+' m (point '+mi+'), zones ambiguës : '+(amb.length?amb.slice(0,8).join(' '):'aucune'));
  T.exitGame(); frames(5);
  for(const pl of pilots){
    T.startGame('race'); G=T.getG(); frames(5); choose('Contre-la-montre'); choose(RC.RC_CIRC[k].n.split(' ')[0]); hero(G,'mina'); frames(270); G=T.getG();
    const s=kid2(G,60*240,pl); const lt=G.raceT;
    console.log('  '+pl.n.padEnd(14)+(G.phase==='done'?'fini':'PAS FINI')+' '+lt.toFixed(0)+' s · contacts '+s.hits+' · '+(s.wallFr/60).toFixed(1)+' s au mur · lent '+(s.slow/60).toFixed(1)+' s · sauts '+s.jumps+' · où '+JSON.stringify(s.where));
    T.exitGame(); frames(5); }
}
