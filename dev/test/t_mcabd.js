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
console.log('MC : extraterrestres farceurs et défenses');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; S.mc.ab='never'; S.mc.abtk=[]; S.mc.cash=0;
T.getS().mc.di={g:0}; T.startGame('mc'); let G=T.getG(); frames(30); if(G.closePanel) G.closePanel(); P.fly=false;
// aller au village le plus proche
for(let i=0;i<120&&!G.villages.length;i++) frames(5);
let V=G.villages.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
const goV=()=>{ P.x=V.x+4.5; P.z=V.z+4.5; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.1; P.vx=P.vy=P.vz=0; for(let i=0;i<60;i++) frames(2); };
goV(); let vils=()=>G.mobs.filter(e=>e.kind==='villager'&&!e.dead&&e.vil===V);
check(V&&V.active&&vils().length>=4,'village « '+(V&&V.name)+' » chargé avec '+vils().length+' villageois');
const run=(sec,fn)=>{ for(let i=0;i<sec*60;i++){ frames(1); if(fn&&fn()) return true; } return false; };
// 1. une soucoupe enlève un villageois
let v1=vils()[0]; G.raidStart(true); check(!!G.raid,'🛸 une soucoupe arrive (« '+document.getElementById('banner').textContent.slice(0,40)+'… »)');
G.raid.tg={kind:'vil',e:v1}; G.raid.x=v1.x+30; G.raid.z=v1.z; G.raid.y=v1.y+40;
let beamed=false; run(30,()=>{ if(v1.beamed) beamed=true; return v1.dead; });
check(beamed&&v1.dead&&(S.mc.abtk||[]).length===1&&S.mc.abtk[0][1]===v1.name,'le rayon soulève '+v1.name+' : enlevé ! (« '+document.getElementById('banner').textContent.slice(0,50)+'… »)');
run(12,()=>!G.raid); check(!G.raid,'la soucoupe repart dans l\'espace');
// 2. il manque au village tant qu'il n'est pas libéré
P.x+=220; for(let i=0;i<40;i++) frames(3); check(!V.active,'on s\'éloigne : le village se met en veille'); goV();
check(V.active&&!vils().some(e=>e.name===v1.name)&&vils().length>=3,'on revient : '+v1.name+' n\'est plus là ('+vils().length+' villageois)');
// 3. on tire sur la soucoupe : elle s'enfuit, le villageois redescend en parachute
const dehors=()=>vils().find(e=>Math.abs(e.y-G.colTop(Math.floor(e.x),Math.floor(e.z)))<0.3); run(10,()=>!!dehors()); let v2=dehors()||vils()[0], cash0=S.mc.cash||0; G.raidStart(true); G.raid.tg={kind:'vil',e:v2}; G.raid.x=v2.x; G.raid.z=v2.z; G.raid.y=v2.y+12;
run(8,()=>G.raid&&G.raid.lift>3); check(G.raid&&v2.beamed&&G.raid.lift>3,v2.name+' est en train d\'être soulevé ('+G.raid.lift.toFixed(1)+' m)');
const W=T.MWPN?T.MWPN[150]:{k:'blaster',col:'#ff4fd8',spd:70,dmg:4,cd:0.2};
let vuP=0, posé=0; const suit=()=>{ if(v2.para) vuP=1; else if(vuP&&!posé) posé=Math.abs(v2.y-G.colTop(Math.floor(v2.x),Math.floor(v2.z)))<0.6?1:-1; return false; };
for(let k=0;k<8;k++){ const R=G.raid; if(!R) break; const ox=P.x, oy=P.y+1.3, oz=P.z, dx=R.x-ox, dy=R.y-oy, dz=R.z-oz, l=Math.hypot(dx,dy,dz); G.shoot(W,ox,oy,oz,dx/l,dy/l,dz/l,'p',4); run(0.6,suit); }
check(!G.raid||G.raid.ph==='flee','8 tirs de blaster : la soucoupe est chassée');
check(!!vuP&&!v2.dead,'💪 '+v2.name+' redescend en parachute 🪂');
run(10,()=>{ suit(); return !v2.para; }); suit(); check(!v2.para&&!v2.dead&&posé===1,'il se pose doucement au sol');
check((S.mc.cash||0)>=cash0+25&&S.mc.abw===1,'+25 🪙 et une soucoupe chassée de plus');
run(12,()=>!G.raid);
// 4. bouclier : personne n'est enlevé dessous
const sh=G.addDef('shield',V.x+0.5,G.colTop(V.x,V.z),V.z+0.5); let v3=vils().sort((a,b)=>Math.hypot(a.x-V.x,a.z-V.z)-Math.hypot(b.x-V.x,b.z-V.z))[0];
G.raidStart(true); G.raid.tg={kind:'vil',e:v3}; G.raid.x=v3.x; G.raid.z=v3.z+20; G.raid.y=v3.y+25;
run(14,()=>!G.raid||G.raid.ph==='leave'); check(G.raid&&G.raid.ph==='leave'&&!v3.dead&&(S.mc.abtk||[]).length===1,'🛡️ sous le bouclier, le rayon ne marche pas : la soucoupe repart (« '+document.getElementById('banner').textContent.slice(0,40)+' »)');
run(12,()=>!G.raid); G.removeDef(sh);
// 5. tourelle laser : elle tire toute seule
const tu=G.addDef('turret',P.x+2,G.colTop(Math.floor(P.x+2),Math.floor(P.z))+1,P.z); let v4=vils()[0];
G.raidStart(true); G.raid.tg={kind:'vil',e:v4}; G.raid.x=v4.x+3; G.raid.z=v4.z; G.raid.y=v4.y+14; const hp0=G.raid.hp;
run(14,()=>!G.raid||G.raid.ph==='flee'); check(!G.raid||G.raid.ph==='flee','🔫 la tourelle laser chasse la soucoupe toute seule (PV '+hp0+' → '+(G.raid?G.raid.hp:0)+')');
run(12,()=>!G.raid&&!v4.para); G.removeDef(tu);
// 6. moi : pris dans le rayon, je m'échappe en tapant vite
P.x+=6; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.1; run(1);
G.raidStart(true); G.raid.tg={kind:'me'}; G.raid.x=P.x; G.raid.z=P.z; G.raid.y=P.y+12;
run(6,()=>G.raid&&G.raid.lift>1.5); const esc=document.getElementById('abdEsc');
check(G.raid&&G.raid.lift>1.5&&G.frozen&&esc.style.display!=='none','le rayon me soulève : bouton « 💪 Tape vite pour t\'échapper ! »');
for(let k=0;k<10;k++){ G.escTap(); frames(2); }
check(!G.frozen&&!!G.para&&P.fall<0,'10 tapes : je m\'échappe et je redescends en parachute');
run(10,()=>!G.para); check(!G.para&&P.onGround,'je me pose sans me faire mal'); run(12,()=>!G.raid);
// 7. moi : enlevé → vaisseau-mère → bouton rouge → tout le monde libéré
const back=[P.x,P.z]; G.raidStart(true); G.raid.tg={kind:'me'}; G.raid.x=P.x; G.raid.z=P.z; G.raid.y=P.y+12;
run(20,()=>!!G.ship); check(!!G.ship&&Math.abs(P.y-175)<0.5,'enlevé : je suis dans le vaisseau-mère, dans l\'espace (y = '+P.y.toFixed(0)+')');
check(G.ship.cages.length===1,'le villageois enlevé ('+v1.name+') attend dans une bulle');
run(3); const s=G.ship, g0=s.guards[0]; P.x=s.cx+g0.al.g.position.x; P.z=s.cz+g0.al.g.position.z; run(0.1);
check(Math.hypot(P.x-(s.cx+10.5),P.z-s.cz)<0.6,'un garde 👽 m\'attrape : retour dans la bulle');
run(1.5); P.x=s.cx-9; P.z=s.cz+0.3; run(0.2);
check(!G.ship&&(S.mc.abtk||[]).length===0&&S.mc.abr===1&&!!G.para,'bouton rouge : trappe ouverte, '+v1.name+' libéré, je saute en parachute');
check(Math.hypot(P.x-back[0],P.z-back[1])<1&&vils().some(e=>e.name===v1.name),'je redescends là où j\'étais, et '+v1.name+' revient dans son village');
run(12,()=>!G.para&&P.onGround);
// 8. 🌀 Téléportation → vaisseau-mère
G.openPanel('tp'); const tpb=document.getElementById('mcPanel'); check(true,'(fenêtre 🌀 ouverte)'); G.closePanel(); G.shipEnter('visit'); check(!!G.ship&&G.ship.why==='visit','🌀 on peut aller au vaisseau-mère quand on veut'); G.shipWin(); run(12,()=>!G.para);
// 9. sauvegarde des défenses
G.addDef('radar',P.x+3,P.y,P.z); G.addDef('turret',P.x-3,P.y,P.z); G.saveMC(); let ad=null; try{ ad=JSON.parse(lsData.get('cubiverse-mc-v1')).ad; }catch(e){}
check(Array.isArray(ad)&&ad.length===2,'les défenses sont sauvegardées avec le monde ('+(ad&&ad.map(q=>q[0]).join(', '))+')');
T.exitGame(); frames(5); T.startGame('mc'); G=T.getG(); frames(30); check(G.defs.length===2,'… et reviennent quand on relance le monde');
// 10. réglage Jamais / Souvent
S.mc.ab='never'; G.abT=undefined; run(150); check(!G.raid,'« Jamais » : aucune soucoupe en 2 min 30');
S.mc.ab='often'; G.abT=undefined; P.fly=false; run(80,()=>!!(G.raid||G.boss)); check(!!(G.raid||G.boss),'« Souvent » : une soucoupe (ou le Grand Glouton) arrive vite');
check(T.getS()&&G&&true,'(fin)'); 
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
