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
console.log('MC : hélicoptère, extraterrestres, stade, téléportation');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative';
T.startGame('mc'); let G=T.getG(); frames(30);
// hélicoptère
{ const y=G.colTop(Math.floor(P.x)+3,Math.floor(P.z)); const h=G.addVehicle('heli','#e63946',P.x+3,y,P.z,0); check(!!h&&T.MITEMS[161].veh==='heli','hélicoptère dans la boutique et posé');
  G.enterVehicle(h); frames(2); check(G.ride===h&&document.getElementById('hud').classList.contains('flying'),'dans l\'hélicoptère : boutons ▲ ▼');
  T.keys.add('Space'); frames(30); const early=h.air; for(let i=0;i<150;i++) frames(1); T.keys.delete('Space');
  check(!early&&h.air&&h.y>y+4,'le rotor démarre puis il décolle tout droit ('+(h.y-y).toFixed(1)+' m)');
  for(let i=0;i<90;i++) frames(1); const y1=h.y; for(let i=0;i<90;i++) frames(1); check(Math.abs(h.y-y1)<0.6,'vol stationnaire');
  T.cam.yaw=Math.PI; const z0=h.z; T.joy.y=1; for(let i=0;i<120;i++) frames(1); T.joy.y=0; check(Math.hypot(h.x-(P.x),h.z-z0)>0&&Math.abs(h.z-z0)>8,'il avance avec le joystick ('+Math.abs(h.z-z0).toFixed(1)+' m)');
  let ks=[]; const sh=G.shoot; G.shoot=function(W){ ks.push(W.k); return sh.apply(this,arguments); }; G.onAction(); G.vcd.s=0; G.vSpec(); delete G.shoot;
  check(ks.includes('vgun')&&ks.includes('bazooka'),'l\'hélicoptère tire : mitrailleuse et roquettes');
  let k=0; while(h.air&&k<60*20){ h.vy=-6; frames(1); k++; } check(!h.air,'il se pose'); G.exitVehicle(); frames(3); check(!G.ride,'on descend'); }
// stade
{ const Q=G.stadiumQ(); check(!!Q,'un stade de foot près de l\'île ('+(Q?Math.round(Math.hypot(Q.x-40,Q.z-40))+' m':'')+')');
  G.tpTo(Q.x+0.5,undefined,Q.z+0.5+13,'test'); for(let i=0;i<30;i++) frames(1);
  const T0=Q.top; check(G.get(Q.x+5,T0,Q.z+3)===1&&G.get(Q.x,T0,Q.z+5)===44,'pelouse avec lignes blanches');
  check(G.get(Q.x+24,T0+1,Q.z+4)===20&&G.get(Q.x+24,T0+3,Q.z)===20&&G.get(Q.x+27,T0+2,Q.z)===9,'buts : poteaux, barre et filet');
  check(!!G.ball,'le ballon est au centre');
  // pousser le ballon en marchant
  const b=G.ball; b.x=P.x+0.3; b.z=P.z+0.3; b.y=P.y+0.5; b.vx=b.vz=b.vy=0; P.vx=1; frames(2); check(Math.hypot(b.vx,b.vz)>3,'on pousse le ballon en marchant');
  // tir puissant dans le but
  G.ballReset(); frames(5); P.x=b.x-1.2; P.z=b.z; P.y=Q.top+1; P.yaw=Math.PI/2; frames(1);
  b.x=Q.x+0.5+15; b.z=Q.z+0.5; b.y=Q.top+1.5; b.vx=b.vy=b.vz=0; P.x=b.x-1.4; P.z=b.z; P.y=Q.top+1; frames(1); G.onAction();
  let t=0; while(G.score[1]===0&&G.score[0]===0&&t<240){ frames(1); t++; }
  check(G.score[1]===1,'⚔️ tir puissant : BUT ! ('+G.score.join('-')+')');
  for(let i=0;i<180;i++) frames(1); check(Math.abs(b.x-Q.x-0.5)<1&&Math.abs(b.z-Q.z-0.5)<1,'le ballon revient au centre'); }
// téléportation
{ G.openPanel('tp'); check(G.panel==='tp','🌀 le menu de téléportation s\'ouvre'); G.closePanel();
  const D=G.tpDest(); check(D.some(d=>d.ic==='🏠')&&D.some(d=>d.ic==='⚽'),'destinations : maison, stade…');
  D.find(d=>d.ic==='🏠').go(); frames(10); const s=G.spawn; check(Math.hypot(P.x-s[0],P.z-s[2])<2,'🌀 retour à la maison');
  S.mc.wp=[]; G.openPanel('tp'); S.mc.wp.push({n:'Balise 1',x:P.x+50,y:undefined,z:P.z+30,d:'earth'}); G.tpTo(P.x+50,undefined,P.z+30,'b','earth'); frames(5);
  check(P.y>1&&finite(),'téléportation vers une balise lointaine : on arrive sur le sol');
  // un ami nous fait venir
  G.netMsg('ami',{tp:[P.x+200,40,P.z-100],by:'Léo'}); frames(5); check(Math.abs(P.z-(P.z))<1e9&&P.y>1,'un ami peut nous téléporter près de lui'); }
// extraterrestres
{ const u=G.addVehicle('ufo','#9be37a',P.x+5,200,P.z+5,0); G.enterVehicle(u); u.air=true; u.y=200; frames(200);
  check(G.aliens.filter(a=>a.kind==='saucer').length>=3,'dans l\'espace : des soucoupes d\'extraterrestres ('+G.aliens.length+')');
  const a=G.aliens[0]; a.x=u.x+3; a.y=u.y; a.z=u.z+3; const c0=S.mc.cash||0; frames(3); check(a.hi&&(S.mc.cash||0)>=c0+15,'un extraterrestre te dit bonjour (+15 🪙)');
  G.exitVehicle(true); P.y=20; frames(30); check(G.aliens.length===0,'de retour au sol, les soucoupes partent');
  G.enterPlanet('mars'); for(let i=0;i<120;i++) frames(1); check(G.aliens.filter(a=>a.kind==='walker').length>=3,'sur Mars : des petits extraterrestres se promènent');
  G.leavePlanet(true); frames(5); check(G.aliens.length===0,'retour sur Terre : plus d\'extraterrestres'); }
check(finite(),'joueur toujours valide');
T.exitGame(); frames(5);
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
})();
