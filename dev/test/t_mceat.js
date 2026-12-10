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
console.log('MC : le Grand Glouton 👹 (chef des monstres) qui mange');
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; S.mc.ab='never'; S.mc.abtk=[]; S.mc.cash=0; S.mc.al=[];
T.startGame('mc'); let G=T.getG(); frames(30); if(G.closePanel) G.closePanel(); P.fly=false;
const run=(sec,fn)=>{ for(let i=0;i<sec*60;i++){ frames(1); if(fn&&fn()) return true; } return false; };
const ban=()=>document.getElementById('banner').textContent;
for(let i=0;i<120&&!G.villages.length;i++) frames(5);
let V=G.villages.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
const goV=()=>{ P.x=V.x+4.5; P.z=V.z+4.5; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.1; P.vx=P.vy=P.vz=0; for(let i=0;i<60;i++) frames(2); };
const vils=()=>G.mobs.filter(e=>e.kind==='villager'&&!e.dead&&e.vil===V);
goV(); check(V&&V.active&&vils().length>=4,'village « '+(V&&V.name)+' » avec '+vils().length+' villageois');
/* un terrain plat et sec, loin des villageois */
const dry=(x,z)=>{ const fx=Math.floor(x), fz=Math.floor(z), t=G.colTop(fx,fz), b=G.get(fx,t-1,fz), w=G.get(fx,t,fz); return (b===1||b===2||b===5||b===3)&&w!==10?t:null; };
let FLAT=null; { let best=1e9; for(let r=75;r<=160&&best>0;r+=10) for(let k=0;k<24&&best>0;k++){ const a=k/24*Math.PI*2, x=V.x+Math.cos(a)*r, z=V.z+Math.sin(a)*r, g0=dry(x,z); if(g0===null) continue; let bad=0;
    for(let i=-16;i<=16;i+=2) for(let j=-16;j<=16;j+=2){ const g=dry(x+i,z+j); if(g===null||Math.abs(g-g0)>1) bad++; } if(bad<best){ best=bad; FLAT={x,z}; } } }
console.log('  (terrain plat à '+Math.round(Math.hypot(FLAT.x-V.x,FLAT.z-V.z))+' m du village)');
const away=()=>{ P.fly=false; P.x=FLAT.x+0.5; P.z=FLAT.z+0.5; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.1; P.vx=P.vy=P.vz=0; run(1.5); };
const bossAt=(dx,dz)=>{ const B=G.boss; B.x=P.x+dx; B.z=P.z+dz; B.y=G.glouGround(B.x,B.z); B.yaw=Math.atan2(-dx,-dz); B.tg=null; B.tgT=0; B.cd=0; B.stun=0; B.best=1e9; B.stuck=0; };
const newBoss=()=>{ if(G.boss) G.glouEnd(true); run(0.2); G.glouStart(true); run(25,()=>G.boss&&G.boss.ph==='walk'); };
const killMins=()=>{ for(const m of G.boss.mins) if(!m.dead) G.minHurt(m,9); };
const eatMe=()=>{ bossAt(4,0); P.inv=0; return run(6,()=>!!G.eaten); };
const eatVil=()=>{ const B=G.boss; const vs=G.mobs.filter(e=>e.kind==='villager'&&!e.dead&&!e.eaten&&!e.beamed&&G.colTop(Math.floor(e.x),Math.floor(e.z))-e.y<1);
  for(const v of vs){ let ok=null; for(const [ax,az] of [[3.2,0],[-3.2,0],[0,3.2],[0,-3.2]]){ const g=G.glouGround(v.x+ax,v.z+az); if(Math.abs(g-v.y)<1.2){ ok=[ax,az]; break; } } if(!ok) continue;
    B.x=v.x+ok[0]; B.z=v.z+ok[1]; B.y=G.glouGround(B.x,B.z); B.yaw=Math.atan2(-ok[0],-ok[1]); B.tg={kind:'vil',e:v}; B.tgT=8; B.cd=0; B.stun=0; B.best=1e9; B.stuck=0; const n=B.belly.length;
    if(run(5,()=>B.belly.length>n)) return B.belly[B.belly.length-1]; }
  return null; };
// 1. arrivée
away(); const cash0=S.mc.cash;
check(G.glouStart(true)&&!!G.boss,'👹 le Grand Glouton arrive (« '+ban().slice(0,60)+'… »)');
check(G.boss.mins.length===3,'avec 3 petits aliens');
run(25,()=>G.boss.ph==='walk'); check(G.boss.ph==='walk'&&G.boss.B.g.visible&&G.boss.mins.every(m=>m.vis),'la soucoupe le dépose avec son rayon, il se met à marcher');
const pill=document.getElementById('abdPill'); check(pill.style.display!=='none'&&G.abUI.tx.textContent.indexOf('Grand Glouton')>=0,'pastille : « '+G.abUI.tx.textContent+' »');
// 2. il me poursuit et me mange
killMins(); bossAt(14,0); const d0=Math.hypot(G.boss.x-P.x,G.boss.z-P.z);
run(3); const d1=Math.hypot(G.boss.x-P.x,G.boss.z-P.z); check(d1<d0-4,'il marche vers moi ('+d0.toFixed(0)+' m → '+d1.toFixed(0)+' m)');
let opened=false; run(10,()=>{ if(G.boss.ph==='eat') opened=true; return !!G.eaten; });
check(opened&&!!G.eaten,'il ouvre grand la bouche… GLOUP, il m\'a mangé !');
run(1); const belly=document.getElementById('eatBelly');
check(belly.style.display!=='none'&&G.frozen,'écran « dans le ventre » 🤢 (je ne peux plus bouger)');
check(G.boss.ph==='digest'&&pill.style.display==='none','il digère (la pastille se cache)');
// 3. chatouilles
for(let k=0;k<14;k++){ G.bellyTap(); frames(3); }
check(!G.eaten&&!G.frozen&&belly.style.display==='none','14 chatouilles : BEURP, il me recrache ! (« '+ban().slice(0,50)+'… »)');
check(G.boss.stun>2&&S.mc.cash>=cash0+5,'il est tout étourdi, +5 🪙');
run(2); const dd=Math.hypot(G.boss.x-P.x,G.boss.z-P.z); check(P.onGround&&dd>2.5,'je retombe sur le sol devant lui ('+dd.toFixed(1)+' m)');
// 4. créatif : il recrache tout seul au bout d'un moment
run(5); check(eatMe(),'mangé une 2e fois');
run(16,()=>!G.eaten); check(!G.eaten&&ban().indexOf('BEURK')>=0,'sans chatouilles : « '+ban().slice(0,45)+'… »');
// 5. les petits aliens
newBoss(); const m0=G.boss.mins[0], c5=S.mc.cash; G.minHurt(m0,4); check(m0.dead&&!m0.al.g.visible&&S.mc.cash===c5+3,'un petit alien tapé 💥 disparaît (+3 🪙)');
// 6. coups d'épée
killMins(); bossAt(2.2,0); G.boss.cd=9; G.boss.stun=5; G.atkCd=0; P.yaw=Math.PI/2; const hp0=G.boss.hp; G.onAction();
check(G.boss.hp===hp0-4,'⚔️ un coup d\'épée : -4 PV ('+hp0+' → '+G.boss.hp+')');
// 7. il mange un villageois, les coups le font recracher
G.dayT=0.3; for(const e of G.mobs) if(e.sleep&&G.wake) G.wake(e); goV(); run(4); P.fly=true; P.y+=12; newBoss(); killMins(); let v1=eatVil();
check(!!v1&&v1.eaten,'il a mangé '+(v1&&v1.name)+' ! (« '+ban().slice(0,45)+'… »)');
run(1); check(v1&&!v1.m.visible,(v1&&v1.name)+' est dans son ventre');
const W=T.MWPN[150], nb=G.boss.belly.length; let shots=0;
for(let k=0;k<16&&G.boss&&G.boss.hp>78;k++){ const B=G.boss; B.cd=5; P.x=B.x+8; P.z=B.z; P.y=B.y+9; const ox=P.x, oy=P.y+1.3, oz=P.z, dx=B.x-ox, dy=B.y+2.9-oy, dz=B.z-oz, l=Math.hypot(dx,dy,dz); G.shoot(W,ox,oy,oz,dx/l,dy/l,dz/l,'p',4); shots++; run(0.3); }
check(G.boss.hp<=80&&G.boss.belly.length<nb,shots+' tirs : au tiers de sa vie, il recrache un villageois (PV '+G.boss.hp+', « '+ban().slice(0,40)+'… »)');
// 8. un combattant ⚔️ et une tourelle 🔫 l'attaquent
away(); newBoss(); killMins(); bossAt(9,9); G.boss.cd=99;
G.hireAlly('knight'); const a=G.allies[G.allies.length-1]; a.x=P.x+1; a.z=P.z; const hpA=G.boss.hp; run(6);
check(G.boss.hp<hpA,'⚔️ le Chevalier fonce sur lui avec son épée ('+hpA+' → '+G.boss.hp+' PV)');
G.dismissAlly();
G.boss.stun=99; const tu=G.addDef('turret',G.boss.x-3.5,G.boss.y+2,G.boss.z); const hpT=G.boss.hp; run(5);
check(G.boss.hp<hpT,'🔫 la tourelle laser lui tire dessus ('+hpT+' → '+G.boss.hp+' PV)'); G.removeDef(tu);
// 9. bouclier : il ne peut pas entrer
const sh=G.addDef('shield',P.x,G.colTop(Math.floor(P.x),Math.floor(P.z)),P.z); bossAt(20,0); let minD=99;
run(12,()=>{ if(G.boss) minD=Math.min(minD,Math.hypot(G.boss.x-sh.x,G.boss.z-sh.z)); return !!G.eaten; });
check(!G.eaten&&minD>=15.9,'🛡️ sous le bouclier il ne peut pas me manger (il reste à '+minD.toFixed(1)+' m du centre)');
G.removeDef(sh);
// 10. victoire
const cash1=S.mc.cash; G.glouHurt(200); check(G.boss.ph==='dead'&&S.mc.abb===1&&S.mc.cash>=cash1+60,'🏆 vaincu : +60 🪙 (« '+ban().slice(0,45)+'… »)');
run(6,()=>!G.boss); check(!G.boss,'il disparaît dans un nuage vert');
// 11. il repart avec un villageois dans le ventre → vaisseau-mère
G.dayT=0.3; for(const e of G.mobs) if(e.sleep&&G.wake) G.wake(e); goV(); run(4); P.fly=true; P.y+=12; newBoss(); killMins(); let v2=eatVil(); G.glouLeave();
check(!!v2&&v2.dead&&S.mc.abtk.some(q=>q[1]===v2.name),'il repart avec '+(v2&&v2.name)+' : à libérer dans le vaisseau-mère');
run(15,()=>!G.boss); check(!G.boss,'la soucoupe s\'envole');
// 12. survie : son ventre fait perdre de la vie, KO → retour au départ
T.exitGame(); frames(5); S.mc.mode='survival'; S.mc.mods={}; T.startGame('mc'); G=T.getG(); frames(30); P.fly=false; away();
const calm=()=>{ G.dayT=0.25; for(const e of G.mobs) if(e.kind==='zombie') G.killMob(e); }; calm(); newBoss(); killMins(); calm(); G.hp=20; check(eatMe(),'survie : il me mange'); G.hp=20; run(4.7);
check(G.eaten&&G.hp>=16&&G.hp<=19,'dans le ventre, je perds un peu de vie ('+G.hp+'/20)');
for(let k=0;k<14;k++){ G.bellyTap(); frames(3); } check(!G.eaten,'chatouilles : recraché');
calm(); run(7); calm(); killMins(); check(eatMe(),'mangé encore'); run(0.6); G.hp=1; run(2);
check(!G.eaten&&!G.frozen&&G.hp>=18,'KO dans le ventre : je me réveille au départ, tout va bien ('+G.hp+'/20)');
// 13. réglages : il vient parfois à la place d'une soucoupe
if(G.boss) G.glouEnd(true); S.mc.ab='often'; let got=false; for(let k=0;k<30&&!got;k++){ G.raidStart(); if(G.boss) got=true; else if(G.raid) G.raidEnd(); }
check(got,'« Souvent » : parfois c\'est le Grand Glouton qui arrive à la place d\'une soucoupe');
if(G.boss) G.glouEnd(true); G.openPanel('settings'); const pn=document.getElementById('mcPanel'); const txt=(pn&&pn.children&&pn.children[1]&&pn.children[1].children?pn.children[1].children.map(c=>c.textContent).join(' '):'');
check(txt.indexOf('Faire venir le Grand Glouton')>=0,'⚙️ bouton « 👹 Faire venir le Grand Glouton »'); G.closePanel();
check([P.x,P.y,P.z].every(Number.isFinite),'(positions OK)');
console.log(fails.length?'\nÉCHECS : '+fails.length:'\nTOUT EST OK');
