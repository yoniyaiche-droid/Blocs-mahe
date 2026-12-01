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
console.log('MC : armes sur les véhicules et les drones');
const S=T.getS(); S.mc.mods={}; S.mc.mode='survival';
T.startGame('mc'); let G=T.getG(); frames(30);
const PX=Math.floor(P.x), PZ=Math.floor(P.z), PY=34; for(let x=-3;x<=3;x++) for(let z=-4;z<=18;z++){ G.setB(PX+x,PY,PZ+z,4); for(let y=PY+1;y<=PY+5;y++) G.setB(PX+x,y,PZ+z,0); }
const flat=()=>{ P.x=PX+0.5; P.z=PZ+0.5; P.y=PY+1; return PY+1; }; frames(5);
for(const type of ['car','moto','plane']){
  const y=flat(); const v=G.addVehicle(type,'#e63946',PX+0.5,y,PZ+0.5,0); G.enterVehicle(v); frames(5);
  check(G.ride===v&&document.getElementById('hud').classList.contains('armed'), type+' : armé, bouton spécial visible');
  let ks=[]; const sh0=G.shoot; G.shoot=function(W){ ks.push(W.k); return sh0.apply(this,arguments); }; frames(20); ks=[]; G.onAction(); frames(1); delete G.shoot;
  check(ks[0]==='vgun', type+' : ⚔️ tire à la mitrailleuse ('+ks.join(',')+')');
  let shots=0; const sh1=G.shoot; G.shoot=function(W){ if(W.k==='vgun') shots++; return sh1.apply(this,arguments); }; document.getElementById('bAct').classList.add('down'); for(let i=0;i<60;i++) frames(1); document.getElementById('bAct').classList.remove('down'); delete G.shoot;
  check(shots>=5, type+' : rafale quand on reste appuyé ('+shots+' tirs en 1 s)');
  frames(60); G.vcd.s=0; const before=G.projs.length, ok=G.vSpec(); frames(1);
  if(type==='plane') check(!ok, 'avion au sol : pas de bombe');
  else check(ok&&G.projs.some(p=>p.W===T.VROCK||p.W.k==='bazooka'), type+' : 🚀 lance une roquette');
  G.exitVehicle(true); frames(5);
  check(!document.getElementById('hud').classList.contains('armed'), type+' : à pied, plus d\'armes de véhicule');
}
// zombie devant la voiture : la mitrailleuse le touche (visée auto)
{ const y=flat(); const v=G.addVehicle('car','#3b5bdb',PX+0.5,y,PZ+0.5,0); G.enterVehicle(v); frames(5);
  let z=null; for(let t=0;t<40&&!z;t++){ if(G.spawnMob('zombie',6,9)) z=G.mobs[G.mobs.length-1]; }
  if(z){ z.x=v.x+Math.sin(v.yaw)*9+0.8; z.z=v.z+Math.cos(v.yaw)*9; z.y=PY+1; z.vx=z.vz=0; const hp=z.hp; z.speed=0;
    document.getElementById('bAct').classList.add('down'); for(let i=0;i<90&&!z.dead;i++){ z.vx=z.vz=0; frames(1); } document.getElementById('bAct').classList.remove('down');
    check(z.dead||z.hp<hp, 'la mitrailleuse touche le zombie devant (pv '+hp+' → '+z.hp+(z.dead?', battu':'')+')'); }
  else check(false,'zombie introuvable');
  // la roquette casse les blocs
  const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw), wx=Math.floor(v.x+fx*8), wz=Math.floor(v.z+fz*8), wy=Math.floor(v.y);
  for(let a=-1;a<=1;a++) for(let b=0;b<=2;b++) G.setB(wx+a*Math.round(fz),wy+b,wz+a*Math.round(fx),4); frames(2);
  let cnt=()=>{ let n=0; for(let a=-1;a<=1;a++) for(let b=0;b<=2;b++) if(G.get(wx+a*Math.round(fz),wy+b,wz+a*Math.round(fx))===4) n++; return n; };
  const c0=cnt(); G.vcd.s=0; G.vehFire('spec'); for(let i=0;i<60;i++) frames(1);
  check(cnt()<c0, 'la roquette explose et casse le mur ('+c0+' → '+cnt()+' blocs)');
  G.exitVehicle(true); frames(5); }
// avion en vol : bombe
{ const y=flat(); const v=G.addVehicle('plane','#f4f4f4',P.x+0.5,y+20,P.z+0.5,0); G.enterVehicle(v); v.air=true; v.spd=16; v.thr=0.8; v.vy=0; frames(3);
  G.vcd.s=0; const ok=G.vSpec(); const p=G.projs[G.projs.length-1]; frames(1);
  check(ok&&p&&p.W.k==='vbomb'&&p.vx*Math.sin(v.yaw)+p.vz*Math.cos(v.yaw)>10, 'avion en vol : 💣 la bombe part avec la vitesse de l\'avion');
  let t=0; while(G.projs.includes(p)&&t<400){ frames(1); t++; } check(!G.projs.includes(p), 'la bombe tombe et explose au sol ('+(t/60).toFixed(1)+' s)');
  G.exitVehicle(true); frames(5); }
// drone : missile avec le bouton 🚀
{ G.setMode&&G.setMode('creative'); flat(); frames(3); G.droneStart(); for(let i=0;i<120&&!(G.dr&&G.dr.state==='fly');i++) frames(1);
  if(G.dr&&G.dr.state==='fly'){ frames(10); check(document.getElementById('hud').classList.contains('armed'), 'drone en vol : bouton 🚀 visible');
    G.vcd.s=0; let k=null; const sh2=G.shoot; G.shoot=function(W){ k=W.k; return sh2.apply(this,arguments); }; const ok=G.vSpec(); delete G.shoot;
    check(ok&&k==='bazooka', 'drone : 🚀 lance un missile qui explose'); G.droneStop(); frames(5); }
  else check(false,'le drone ne décolle pas ('+(G.dr?G.dr.state:'aucun')+')'); }
check(finite(), 'joueur toujours valide');
T.exitGame(); frames(5);
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
