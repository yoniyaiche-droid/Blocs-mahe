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
console.log('MC4 : drone sous-marin, balles, monstres marins, système solaire');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; S.mc.cash=2000;
T.startGame('mc'); let G=T.getG(); frames(30);
const MSEA=11;
// trouver une eau profonde (hauteur du terrain ≤ niveau de la mer − 6)
let spot=null;
for(let r=20;r<1500&&!spot;r+=12) for(let a=0;a<48&&!spot;a++){ const x=Math.round(Math.sin(a/48*6.283)*r), z=Math.round(Math.cos(a/48*6.283)*r);
  const h=G.hNew?G.hNew(x,z):null; if(h!==null&&h<=MSEA-6){ place(x+0.5,MSEA+3,z+0.5); frames(25); const c=G.waterCol(x,z); if(c&&MSEA-c[0]+1>=6) spot=[x,z,c[0]]; } }
check(!!spot,'eau profonde trouvée '+(spot?spot.join(','):''));
// le joueur se tient au bord : on cherche une case de terre à moins de 8 m
let shore=null; for(let r=1;r<9&&!shore;r++) for(let a=0;a<32&&!shore;a++){ const x=Math.floor(spot[0]+Math.sin(a/32*6.283)*r), z=Math.floor(spot[1]+Math.cos(a/32*6.283)*r), t=G.colTop(x,z); if(t>MSEA) shore=[x+0.5,t,z+0.5]; }
if(!shore) shore=[spot[0]+0.5,MSEA+1,spot[1]+0.5];
place(shore[0],shore[1]+0.2,shore[2]); frames(10);
G.giveHot(172); check(G.hot[G.sel]===172,'drone sous-marin en main');
G.onAction(); frames(3);
check(G.piloting&&G.dr&&G.dr.kind==='sea','⚔️ près de l\'eau : le drone sous-marin plonge');
check(G.dr.y<MSEA+0.6&&G.seaLiq(G.dr.x,G.dr.y,G.dr.z),'il est bien dans l\'eau');
// on pilote : joystick en avant, on descend
let wetOK=true; const d0x=G.dr.x, d0z=G.dr.z, d0y=G.dr.y; T.joy.y=1; T.keys.add('ShiftLeft');
for(let i=0;i<180;i++){ frames(1); const d=G.dr; if(!d) break; if(d.y>MSEA+0.6||!G.seaLiq(d.x,d.y,d.z)) wetOK=false; }
T.joy.y=0; T.keys.delete('ShiftLeft');
check(wetOK,'le drone reste toujours sous l\'eau (ne sort jamais)'); check(Math.hypot(G.dr.x-d0x,G.dr.z-d0z)>3||G.dr.y<d0y-1,'il avance et descend ('+Math.hypot(G.dr.x-d0x,G.dr.z-d0z).toFixed(1)+' m)');
check(S.mc.st.dsb===100,'drone sous-marin sans limite : batterie infinie (🔋 ∞)');
// tir
const n0=G.projs.length; G.onAction();
check(G.projs.length>n0||G.projs.some(p=>p.W.k==='dbul'),'⚔️ en pilotant : le drone tire des balles');
// monstres marins
G.smon=G.smon||[]; let mon=null; for(let k=0;k<40&&!mon;k++) mon=G.smSpawn();
check(!!mon,'un monstre marin apparaît dans l\'eau profonde ('+(mon?mon.K.n:'aucun')+')');
if(mon){ const d=G.dr; mon.x=d.x+6*Math.sin(d.yaw); mon.z=d.z+6*Math.cos(d.yaw); mon.y=d.y; if(!G.seaLiq(mon.x,mon.y,mon.z)){ mon.x=d.x; mon.z=d.z; mon.y=d.y-0.1; }
  const c0=S.mc.cash, k0=S.mc.st.smk||0; let t=0;
  while(!mon.dead&&t<600){ const d2=G.dr; if(!d2) break; const dx=mon.x-d2.x, dy=mon.y-d2.y, dz=mon.z-d2.z, l=Math.hypot(dx,dy,dz)||1; G.shoot({k:'dbul',dmg:3,spd:85,col:'#ffd23f'},d2.x,d2.y,d2.z,dx/l,dy/l,dz/l,'p'); frames(2); t++; }
  check(mon.dead&&S.mc.cash>c0&&(S.mc.st.smk||0)===k0+1,'les balles touchent le monstre : vaincu, pièces gagnées (+'+(S.mc.cash-c0)+')'); }
// un monstre mord le drone
{ let m2=null; for(let k=0;k<40&&!m2;k++) m2=G.smSpawn(); if(m2){ const d=G.dr; m2.x=d.x; m2.y=d.y; m2.z=d.z; m2.cd=0; const v0=Math.hypot(G.dr.vx,G.dr.vz); frames(2); check(S.mc.st.dsb===100&&G.dr&&G.dr.state==='fly','un monstre bouscule le drone sans le vider (batterie infinie)'); } }
G.droneStop(); frames(60);
check(!G.piloting&&!G.dr,'✋ : le drone sous-marin remonte et disparaît');
// loin de l'eau : refus
place(shore[0],shore[1]+60,shore[2]); G.setFly&&G.setFly(true); frames(2); { const far=G.waterNear(9); if(!far){ G.onAction(); frames(2); check(!G.piloting,'loin de l\'eau : le drone ne peut pas plonger'); } }
// fusil à balles
G.giveHot(155); const p0=G.projs.length; G.fire(); frames(1); check(G.projs.some(p=>p.W.k==='rifle')||G.projs.length>p0,'fusil à balles : tir');
// ---- système solaire ----
check(T.MITEMS[172]&&T.MWPN[155],'objets dans la boutique');
const SP=T.SPACE||[]; 
console.log('    astres : '+(G.spG?'ok':'?'));
const rk=G.addVehicle('rocket','#f4f4f4',P.x+3,P.y,P.z,0); G.enterVehicle(rk); rk.air=true; rk.y=320; rk.x=0; rk.z=200; P.y=320; frames(30);
check(G.spaceK>0.5,'fusée dans l\'espace');
check(G.solG&&G.solG.visible,'le Soleil et les planètes géantes sont visibles');
(async()=>{
  const J=T.SOLAR.find(b=>b.id==='jupiter'); G.warpTo(J); await new Promise(r=>setTimeout(r,900)); frames(2);
  const dJ=Math.hypot(rk.x-J.x,rk.z-J.z); check(dJ>J.R*2&&dJ<J.R*4&&G.ride===rk,'🌌 saut en hyperespace jusqu\'à Jupiter ('+Math.round(dJ)+' m du centre)');
  // on fonce dedans : impossible d'entrer
  rk.x=J.x+J.R*0.5; rk.z=J.z; rk.y=J.y; frames(2); check(Math.hypot(rk.x-J.x,rk.y-J.y,rk.z-J.z)>=J.R,'on ne peut pas entrer dans une planète de gaz');
  const Sun=T.SOLAR.find(b=>b.id==='sun'); rk.x=Sun.x-Sun.R-100; rk.z=Sun.z; rk.y=Sun.y; frames(2); check(Math.hypot(rk.x-Sun.x,rk.z-Sun.z)>Sun.R+300,'trop chaud : le Soleil nous repousse');
  const V=T.SPACE.find(b=>b.id==='venus'); G.warpTo(V); await new Promise(r=>setTimeout(r,900)); frames(2);
  check(G.dim==='venus'&&rk.air,'saut vers Vénus : on arrive au-dessus de son monde en blocs');
  T.keys.add('ShiftLeft'); let landed=false; for(let i=0;i<900&&!landed;i++){ frames(1); if(!rk.air) landed=true; } T.keys.delete('ShiftLeft');
  check(landed&&G.dim==='venus'&&Math.abs(G.grav-0.9)<1e-6,'on se pose sur Vénus (gravité 0.9)');
  check(S.mc.st.v_venus===1,'Vénus visitée');
  check(T.SPACE.length===9&&T.SOLAR.length===5,'système solaire : 9 astres où se poser + Soleil et 4 géantes');
  T.exitGame(); frames(3);
  console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
})();
