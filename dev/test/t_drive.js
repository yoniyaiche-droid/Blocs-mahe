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
console.log('MC : conduite voiture et moto');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; S.ez.cam=true;
T.startGame('mc'); let G=T.getG(); frames(30); if(G.closePanel) G.closePanel();
const PX=Math.floor(P.x)+40, PZ=Math.floor(P.z)+40, PY=30; P.x=PX; P.z=PZ; P.y=PY+3; for(let i=0;i<40;i++) frames(1);
// terrain d'essai : dalle 60×60, mur en biais, escalier, mur de 2, eau
for(let x=-30;x<=30;x++) for(let z=-30;z<=30;z++){ for(let y=PY-3;y<=PY;y++) G.setB(PX+x,y,PZ+z,4); for(let y=PY+1;y<=PY+14;y++) G.setB(PX+x,y,PZ+z,0); }
for(let x=-30;x<=30;x++) for(const z of [-30,30]) for(let y=PY+1;y<=PY+2;y++){ G.setB(PX+x,y,PZ+z,4); G.setB(PX+z,y,PZ+x,4); }
for(let i=0;i<14;i++){ for(let y=PY+1;y<=PY+2;y++) G.setB(PX+10+i,y,PZ-5+Math.round(i*0.7),4); }           // mur en biais
for(let s=0;s<4;s++) for(let x=-6;x<=-2;x++) for(let z=6+s*2;z<=7+s*2;z++) for(let y=PY+1;y<=PY+1+s;y++) G.setB(PX+x,y,PZ+z,4); // escalier
frames(5);
const solid=(x,y,z)=>{ const b=G.get(Math.floor(x),Math.floor(y),Math.floor(z)); return b>0&&!T.MB[b].liquid; };
const inside=v=>{ const K=T.VEH[v.type], hw=v.type==='moto'?0.3:0.6, L=K.L*0.9, f=[Math.sin(v.yaw),Math.cos(v.yaw)], r=[Math.cos(v.yaw),-Math.sin(v.yaw)];
  for(const a of [-L,0,L]) for(const b of [-hw,hw]) for(const h of [0.45,1.1]) if(solid(v.x+f[0]*a+r[0]*b,v.y+h,v.z+f[1]*a+r[1]*b)) return true; return false; };
const spawn=(type,x,z,yaw)=>{ P.x=PX+x; P.z=PZ+z; P.y=PY+1; const v=G.addVehicle(type,'#e63946',PX+x+0.5,PY+1,PZ+z+0.5,yaw||0); G.enterVehicle(v); frames(3); return v; };
const run=(n,jx,jy)=>{ T.joy.x=jx; T.joy.y=jy; let ins=0; for(let i=0;i<n;i++){ frames(1); if(inside(G.ride)) ins++; } T.joy.x=T.joy.y=0; return ins; };
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const type of ['car','moto']){
  // 1. seulement à gauche : le véhicule avance doucement en tournant
  let v=spawn(type,0,0,0); const y0=v.yaw, p0=[v.x,v.z]; run(120,-1,0);
  check(Math.abs(ang(v.yaw-y0))>0.8&&Math.hypot(v.x-p0[0],v.z-p0[1])>1.5, type+' : joystick à gauche seulement → il tourne ('+ang(v.yaw-y0).toFixed(2)+' rad, '+Math.hypot(v.x-p0[0],v.z-p0[1]).toFixed(1)+' m)');
  G.exitVehicle(true); frames(2);
  // 2. diagonale avant-gauche : pleine vitesse
  v=spawn(type,-20,-20,0); run(90,-0.7,0.7); check(Math.abs(v.spd)>T.VEH[type].max*0.8, type+' : joystick en diagonale → vitesse '+v.spd.toFixed(1)+' / '+T.VEH[type].max); G.exitVehicle(true); frames(2);
  // 3. mur en biais : on glisse le long au lieu de rester bloqué
  v=spawn(type,4,-12,Math.PI/2-0.55); let ins=run(200,0,1); const d3=Math.hypot(v.x-(PX+4.5),v.z-(PZ-11.5));
  check(d3>10, type+' : contre un mur en biais, il glisse le long ('+d3.toFixed(1)+' m en 3,3 s)');
  check(ins<=2, type+' : la carrosserie ne rentre pas dans le mur ('+ins+' images)'); G.exitVehicle(true); frames(2);
  // 4. mur de face : arrêt puis marche arrière
  v=spawn(type,0,22,0); run(90,0,1); const zf=v.z; ins=run(10,0,1); run(60,0,-1);
  check(v.z<zf-1.5&&ins===0, type+' : mur de face → arrêt, puis ▼ recule ('+(zf-v.z).toFixed(1)+' m)'); G.exitVehicle(true); frames(2);
  // 5. escalier d'une marche à la fois
  v=spawn(type,-4,1,0); let my=0, jump=0, py_=v.y; T.joy.y=1; for(let i=0;i<120;i++){ frames(1); my=Math.max(my,v.y); jump=Math.max(jump,v.y-py_); py_=v.y; } T.joy.y=0; check(my>=PY+4.9&&jump<0.45, type+' : monte l\'escalier marche par marche (hauteur '+(my-PY-1).toFixed(1)+', plus grand saut par image '+jump.toFixed(2)+')'); G.exitVehicle(true); frames(2);
  // 6. tours en rond près des murs : jamais dans les blocs, jamais coincé longtemps
  v=spawn(type,15,10,0); let stuckF=0, maxStuck=0; ins=0; T.joy.y=1;
  for(let i=0;i<900;i++){ T.joy.x=Math.sin(i/70)*0.9; frames(1); if(inside(v)){ ins++; if(process.env.DBG&&ins<6) console.log('   dedans',i,(v.x-PX).toFixed(2),(v.y-PY).toFixed(2),(v.z-PZ).toFixed(2),v.yaw.toFixed(2),v.spd.toFixed(1)); } if(Math.abs(v.spd)<0.6){ stuckF++; if(process.env.DBG&&stuckF===60) console.log('   coincé',i,(v.x-PX).toFixed(2),(v.y-PY).toFixed(2),(v.z-PZ).toFixed(2),v.yaw.toFixed(2),JSON.stringify(G.vFoot(v,v.x,v.z,v.y,v.yaw))); if(process.env.DBG&&stuckF>60&&stuckF<75) console.log('     ',T.joy.x.toFixed(2),v.spd.toFixed(2),v.yaw.toFixed(3),JSON.stringify(G.vFoot(v,v.x,v.z,v.y,v.yaw-0.05)),JSON.stringify(G.vFoot(v,v.x,v.z,v.y,v.yaw+0.05)),JSON.stringify(G.vFoot(v,v.x,v.z,v.y,v.yaw))); maxStuck=Math.max(maxStuck,stuckF); } else stuckF=0; }
  T.joy.x=T.joy.y=0; check(ins<=3, type+' : 15 s de virages autour des murs, carrosserie hors des blocs ('+ins+' images)');
  check(maxStuck<150, type+' : même en fonçant dans un coin, jamais coincé plus de 2,5 s ('+(maxStuck/60).toFixed(1)+' s)'); G.exitVehicle(true); frames(2);
  // 6b. coincé en poussant tout droit : le conseil « ▼ pour reculer » s'affiche
  v=spawn(type,0,26,0); G._stuckTip=0; run(150,0,1); check(/reculer/.test(document.getElementById('banner').textContent), type+' : coincé contre le mur → « '+document.getElementById('banner').textContent+' »'); G.exitVehicle(true); frames(2);
  // 7. caméra : après un demi-tour, elle revient derrière
  v=spawn(type,0,-10,0); T.cam.yaw=Math.PI; run(400,1,1); run(70,0,1);
  const dc=Math.abs(ang(T.cam.yaw-(v.yaw+Math.PI)));
  check(dc<0.45, type+' : après plusieurs tours sur place, la caméra est derrière ('+dc.toFixed(2)+' rad)'); G.exitVehicle(true); frames(2);
}
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
