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
console.log('MC5 : routes, aéroports, océans profonds, épaves');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative';
T.startGame('mc'); let G=T.getG(); frames(30);
const MB=T.MB, MSEA=11;
check([43,44,45,46,47].every(i=>MB[i]&&MB[i].n), 'nouveaux blocs : asphalte, peinture, béton, gravier, feu de piste');
check(T.GAME_LIST?T.GAME_LIST[0].id==='mc':true, 'Monde de Blocs en premier dans la liste');
// une route nord-sud : on suit son centre sur 300 blocs
{ let road=0, bridge=0, steps=0, maxStep=0, prev=null, n=0;
  for(let z=-150;z<150;z+=1){ const x=G.roadRX(1,z); const c=G.chunk(x>>4,z>>4), W=c.W, lx=((x%16)+16)%16, lz=((z%16)+16)%16;
    let y=-1; for(let yy=39;yy>=1;yy--){ const b=W[(yy*16+lz)*16+lx]; if(b===43||b===44){ y=yy; break; } }
    n++; if(y>0){ road++; if(G.hNew(x,z)<MSEA) bridge++; if(prev!==null){ maxStep=Math.max(maxStep,Math.abs(y-prev)); } prev=y; } else prev=null; }
  console.log('    route : '+road+'/'+n+' blocs de chaussée, '+bridge+' sur pont, marche maxi '+maxStep);
  check(road>n*0.75, 'la route existe sur au moins les 3/4 du trajet (le reste traverse des villages)');
  check(maxStep<=1, 'pente de la route : jamais plus d\'une marche à la fois'); }
// la voiture roule le long de la route
{ const z0=300, x0=G.roadRX(1,z0); const y0=G.roadY(x0,z0); G.stream&&0;
  P.x=x0+0.5; P.z=z0+0.5; P.y=y0+2; frames(40);
  const v=G.addVehicle('car','#e63946',x0+1.5,y0+1,z0+0.5,0); G.ride=null; G.enterVehicle?G.enterVehicle(v):(G.ride=v);
  let dz=0; const zs=v.z; for(let i=0;i<600;i++){ const tx=G.roadRX(1,Math.round(v.z+6))+1.5; const want=Math.atan2(tx-v.x,6); let d=((want-v.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.y=1; T.joy.x=Math.max(-1,Math.min(1,-d*3)); frames(1); }
  T.joy.x=T.joy.y=0; dz=v.z-zs; G.exitVehicle(true); frames(2);
  check(dz>60, 'en voiture sur la route : '+dz.toFixed(0)+' blocs parcourus en 10 s'); }
// océans profonds, épaves
{ let deep=0, cnt=0, wreck=null; for(let x=-2000;x<=2000;x+=40) for(let z=-2000;z<=2000;z+=40){ cnt++; const h=G.hNew(x,z); if(h<=3) deep++; }
  console.log('    fonds à 3 blocs ou moins : '+(deep/cnt*100).toFixed(1)+' % du monde');
  check(deep/cnt>0.06, 'des océans profonds (10 blocs d\'eau)');
  for(let rx=-15;rx<=15&&!wreck;rx++) for(let rz=-15;rz<=15&&!wreck;rz++){ const Q=G.regionW(rx,rz); if(Q) wreck=Q; }
  check(!!wreck, 'une épave au fond de l\'océan');
  if(wreck){ const k=wreck.chests[0].split(',').map(Number), c=G.chunk(k[0]>>4,k[2]>>4), b=c.W[(k[1]*16+(((k[2]%16)+16)%16))*16+(((k[0]%16)+16)%16)];
    check(b===35, 'le coffre de l\'épave est au fond ('+k.join(',')+')'); } }
// aéroports
{ let ap=null; for(let rx=-6;rx<=6&&!ap;rx++) for(let rz=-6;rz<=6&&!ap;rz++){ const Q=G.regionA(rx,rz); if(Q) ap=Q; }
  check(!!ap, 'un aéroport existe'+(ap?' ('+ap.x+','+ap.z+', piste à '+ap.top+')':''));
  if(ap){ const [px,py,pz]=ap.plane, X=Math.floor(px), Z=Math.floor(pz), c=G.chunk(X>>4,Z>>4), b=c.W[((py-1)*16+(((Z%16)+16)%16))*16+(((X%16)+16)%16)];
    check(b===45||b===44, 'la piste est en béton sous l\'avion (bloc '+b+')');
    let flat=true; const T0=ap.top; for(let u=-40;u<=40;u+=5){ const x=ap.ax?ap.x+u:ap.x, z=ap.ax?ap.z:ap.z+u, cc=G.chunk(x>>4,z>>4), bb=cc.W[(T0*16+(((z%16)+16)%16))*16+(((x%16)+16)%16)], ab=cc.W[((T0+1)*16+(((z%16)+16)%16))*16+(((x%16)+16)%16)]; if(!(bb===45||bb===44)||ab) flat=false; }
    check(flat, 'piste plate et dégagée sur toute sa longueur');
    if(G.ride) G.exitVehicle(true); frames(2); const nv=G.vehicles.length; P.x=ap.x; P.z=ap.z; P.y=ap.top+2; G.apT=0; frames(3);
    check(G.vehicles.length>=nv+2&&G.vehicles.some(v=>v.type==='plane'), 'un avion et une voiture garés à l\'aéroport');
    G.apT=0; frames(3); check(G.vehicles.length===nv+2, 'pas de doublon d\'avion');
    // décollage depuis la piste
    const pl=G.vehicles.find(v=>v.type==='plane'&&Math.abs(v.x-ap.plane[0])<1); G.ride=null; if(G.enterVehicle) G.enterVehicle(pl); else G.ride=pl;
    T.joy.y=1; for(let i=0;i<150;i++) frames(1); T.getG(); const tk=pl.spd; T.inp&&0; T.keys.add('Space'); for(let i=0;i<120;i++) frames(1); T.keys.delete('Space'); T.joy.y=0;
    check(pl.air&&pl.y>ap.top+3, 'l\'avion roule sur la piste puis décolle (vitesse '+tk.toFixed(1)+', hauteur '+(pl.y-ap.top).toFixed(1)+')'); } }
check(G.looted.has('rc0'), 'voiture rouge garée sur la route près de l\'île');
check(finite(), 'joueur toujours valide');
// un monde déjà construit garde son terrain : la liste des morceaux protégés est enregistrée et rechargée
{ let bx=0,bz=0; for(let x=600;x<3000&&!bx;x+=37) for(let z=600;z<3000;z+=37){ const o=G.ocSafe; G.ocSafe=null; const h1=G.hNew(x,z); G.ocSafe=o; if(h1<=2){ bx=x; bz=z; break; } }
  G.ocSafe=new Set(); G.recordChange(bx,30,bz,4); G.saveMC(); T.exitGame(); frames(5);
  const raw=JSON.parse(ctx.localStorage.getItem('cubiverse-mc-v1')); delete raw.oc; ctx.localStorage.setItem('cubiverse-mc-v1',JSON.stringify(raw));
  T.startGame('mc'); G=T.getG(); frames(10);
  check(G.ocSafe.has(((bx>>4)+32768)*65536+((bz>>4)+32768))&&G.hNew(bx,bz)>2, 'monde d\'avant : là où on a construit, pas d\'océan qui apparaît ('+G.ocSafe.size+' morceaux protégés)');
  G.saveMC(); check(Array.isArray(JSON.parse(ctx.localStorage.getItem('cubiverse-mc-v1')).oc), 'la liste des morceaux protégés est gardée dans la sauvegarde'); }
T.exitGame(); frames(5);
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
