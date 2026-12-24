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
  querySelectorAll: () => [], querySelector: () => null,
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

/* Jeux 16 à 19 : règles, équilibre et sauvegardes abîmées.  SEED=1 node t_nouveaux.js */
const S = T.getS(); const RND = Math.random;
const start = id => { T.ev('LG_GO=TW_GO=-1'); T.startGame(id); frames(5); return T.getG(); };

console.log('Coupe des Tirs ⚽');
S.foot = { r: 99, cups: 'x', serie: -4 }; let G = start('foot');
check(S.foot.r === 3 && S.foot.cups === 0 && S.foot.serie === 0, 'sauvegarde abîmée réparée');
S.foot.r = 0; G.go('coupe'); frames(3); check(G.ph === 'aim', 'la visée commence');
const shot = (tx, ty, far) => { let k = 0; while (G.ph !== 'aim' && k++ < 1200) frames(1); G.shoot(tx, ty, 0, 0.7); if (far) { G.kd = { x: -tx, y: 0, at: 0.2 }; } k = 0; while (G.ph === 'shot' && k++ < 300) frames(1); };
const save_ = ok => { let k = 0; while (G.ph !== 'kshot' && !G.over && k++ < 1200) frames(1); if (G.over) return; G.b.tx = 1.8; G.b.ty = 1; if (ok) G.dive(1.8, 1); k = 0; while (G.ph === 'kshot' && k++ < 300) frames(1); };
shot(2.6, 1.2, true); check(G.me.length === 1 && G.me[0] === 1 && G.goals === 1, 'tir loin du gardien : but');
save_(true); check(G.op.length === 1 && G.op[0] === 0 && G.saves === 1, 'plongeon au bon endroit : arrêt');
shot(6, 1, true); check(G.me[1] === 0, 'tir très à côté : raté'); save_(false); check(G.op[1] === 1, 'sans plonger : but adverse');
{ const d = (a, b) => { G.me = a; G.op = b; return G.decided(); };
  check(!d([1, 1], [0, 0]), '2-0 après 2 tirs : pas fini'); check(d([1, 1, 1], [0, 0, 0]), '3-0 après 3 tirs : plié');
  check(!d([1, 1, 1, 1, 1], [1, 1, 1, 1]), '5-4 : l\'autre doit encore tirer'); check(!d([1, 0, 0, 0, 0], [1, 0, 0, 0, 0]), '1-1 après 5 : mort subite'); check(d([1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 0]), 'mort subite : un but d\'écart suffit'); }
G.me = [1, 1, 1]; G.op = [0, 0, 0]; G.lv = 0; G.end(); check(S.foot.r === 1 && G.over, 'match gagné : tour suivant'); T.exitGame(); frames(3);
for (const lv of [0, 3]) { G = start('foot'); G.go('serie'); let n = 0; for (let i = 0; i < 300; i++) { G.lv = lv; G.ph = 'aim'; G.placeShoot(); G.shoot((RND() < 0.5 ? -1 : 1) * (1.2 + RND() * 1.9), 0.4 + RND() * 1.7, 0, 0.7); G.kx = 0; let k = 0; const g0 = G.goals; while (G.ph === 'shot' && k++ < 200) frames(1); if (G.goals > g0) n++; G.miss = 0; G.fadeFn = null; }
  check(lv ? n > 100 && n < 235 : n > 180 && n < 290, 'niveau ' + (lv + 1) + ' : ' + Math.round(n / 3) + ' % des tirs corrects marquent'); T.exitGame(); frames(2); }
G = start('foot'); G.go('serie'); for (let i = 0; i < 3; i++) { shot(6.5, 1); } let q = 0; while (!G.over && q++ < 400) frames(1); check(G.over && G.miss === 3, 'tirs en folie : fini après 3 ratés'); T.exitGame(); frames(3);

console.log('Luge des Cimes 🛷');
S.luge = null; const D = [];
for (let r = 0; r < 6; r++) { G = start('luge'); let bad = 0; for (let i = 0; i < 6000 && !G.over; i++) {
    let best = 0, bs = 1e9; const L = []; for (const c of G.chunks) for (const it of c.it) if (!it.dead && it.z < G.z + 0.5 && it.z > G.z - 13) { if (it.r && it.k !== 'log') L.push(it); if (it.k === 'log' && it.z > G.z - 3.4 && Math.abs(it.u - G.x) < 2.4) G.jump(); }
    for (let u = -4.4; u <= 4.4; u += 0.2) { let s = Math.abs(u - G.x) * 0.25; for (const it of L) if (Math.abs(it.u - u) < it.r + 0.7) s += 60 / (1 + (G.z - it.z)); if (s < bs) { bs = s; best = u; } } G.tx = best; frames(1); if (![G.x, G.z, G.yy, G.spd].every(Number.isFinite)) bad++; }
  if (bad) check(false, 'nombres invalides'); D.push(G.dist()); T.exitGame(); frames(2); }
D.sort((a, b) => a - b); check(D[2] > 900, 'un bon joueur va loin : ' + D.join(', ') + ' m'); check(S.luge.best >= D[0], 'record gardé (' + S.luge.best + ' m)');
G = start('luge'); q = 0; while (!G.over && q++ < 9000) frames(1); check(G.over, 'sans rien faire, la partie finit (' + G.dist() + ' m)'); T.exitGame(); frames(2);

console.log('Étoiles en Musique 🎵');
S.zik = { st: { lune: [9, 'a', 2] }, rec: [[1, 2, 3], 'x', [5, 99, 0]], lv: 7 }; G = start('zik');
check(S.zik.st.lune.join() === '5,0,2' && S.zik.rec.length === 1 && S.zik.lv === 0, 'sauvegarde abîmée réparée');
for (const id of ['lune', 'jacques', 'vent', 'maman', 'joie', 'gloup', 'fusee']) for (const lv of [0, 1, 2]) { G.play(id, lv); const c = G.c, N = c.notes; const good = c.beats % 4 === 0 && N.every((n, i) => n.lane >= 0 && n.lane < G.L && Number.isFinite(n.m) && (!i || n.t >= N[i - 1].t)) && c.dur > 20 && c.dur < 75 && c.n > 20 && c.ch.length * 2 >= c.beats / G.k.rep;
  if (!good || lv === 2) check(good, id + ' : mesures justes, ' + Math.round(c.dur) + ' s, ' + c.n + ' notes en expert' + (good ? '' : ' (temps ' + c.beats + ', accords ' + c.ch.length + ')')); }
G.play('lune', 1); q = 0; while (!G.over && q++ < 6000) { const v = G.st - G.lat(); for (const n of G.notes) if (!n.done && !n.auto && Math.abs(n.t - v) < 0.02) G.press(n.lane); frames(1); } check(G.over && S.zik.st.lune[1] === 5 && G.miss === 0, 'partie parfaite : 5 étoiles, ' + G.perf + ' « Parfait »');
G.over = false; G.play('jacques', 0); q = 0; while (!G.over && q++ < 6000) frames(1); check(G.over && S.zik.st.jacques[0] === 1, 'sans jouer : 1 étoile, jamais bloqué'); T.exitGame(); frames(2);

console.log('Pizzeria des Monstres 🍕');
S.piz = { day: -3, up: { four: 9 } }; T.GAMES.pizza.redo = 0; G = start('pizza'); check(S.piz.day === 1 && S.piz.up.four === 3, 'sauvegarde abîmée réparée'); S.piz.up.four = 0;
{ let bad = 0; const DAY = { chp: 1, oli: 1, poi: 2, mai: 3, ana: 4, ver: 5, oei: 7, eto: 9, tom: 1, crm: 3, pes: 6, bro: 10, fra: 12, gui: 16, pim: 18, cho: 14, arc: 20 }; for (let d = 1; d <= 14; d++) for (let i = 0; i < 40; i++) { const o = G.order(d, i % 6); if (DAY[o.s] > d || !o.it.length || o.it.length > 3 || new Set(o.it.map(t => t.k)).size !== o.it.length || o.it.some(t => DAY[t.k] > d || t.n < 2 || t.n > 5)) bad++; } check(!bad, '560 commandes : seulement des ingrédients déjà ouverts'); }
const cook = (perfect) => { let k = 0; while (G.ph !== 'prep' && k++ < 900) frames(1); if (perfect) { for (let a = -1; a <= 1; a += 0.15) for (let b = -1; b <= 1; b += 0.15) if (Math.hypot(a, b) < 0.95) { G.paint(G.o.s, a, b); G.paint('fro', a, b); } for (const t of G.o.it) for (let i = 0; i < t.n; i++) G.put(t.k, i * 0.2 - 0.4, 0.1); } else { G.paint('fro', 0, 0); G.put('oli', 0, 0); G.put('oli', 0.2, 0); G.put('oli', 0.4, 0); G.put('oli', 0.6, 0); }
  G.bake(); if (G.ph === 'prep') G.bake(); k = 0; while (G.ph !== 'bake' && k++ < 300) frames(1); while (perfect ? G.cook < 0.62 : G.cook < 0.99) frames(1); G.out(); k = 0; while (G.ph !== 'eat' && k++ < 300) frames(1); return G.st; };
G.day(); const n1 = G.n; let c0 = S.coins; const st = []; for (let i = 0; i < n1; i++) st.push(cook(true)); q = 0; while (!G.over && q++ < 600) frames(1); check(st.every(x => x === 3) && G.over && S.piz.day === 2, 'journée parfaite : ' + n1 + ' clients, 3 cœurs chacun, +' + (S.coins - c0) + ' pièces'); T.exitGame(); T.GAMES.pizza.redo = 0; frames(2);
G = start('pizza'); G.day(); check(cook(false) === 1, 'pizza ratée : 1 cœur, le client mange quand même'); T.exitGame(); frames(2);

console.log('Trophées et temps de jeu');
S.coins = 600; T.ev('LG_GO=-1'); T.startGame('luge'); frames(400); T.exitGame(); check(S.tro && S.tro.g.c5 === 1 && S.tro.g.t1 === 1, 'trophées donnés une fois (' + Object.keys(S.tro.g).length + ')'); c0 = S.coins; T.ev('LG_GO=-1'); T.startGame('luge'); frames(30); T.exitGame(); check(S.coins - c0 < 60, 'jamais donnés deux fois');
check(Object.values(S.par.d)[0] >= 5 && S.par.g.luge >= 5, 'temps de jeu compté (' + Math.round(Object.values(S.par.d)[0]) + ' s)');
S.par.lim = 15; const dk = Object.keys(S.par.d)[0]; S.par.d[dk] = 5000; T.startGame('luge'); frames(3); check(T.getG() === null, 'limite atteinte : le jeu ne démarre pas'); S.par.lim = 0;
console.log(fails.length ? '\n✘ ' + fails.length + ' ÉCHEC(S) : ' + fails.join(' | ') : '\nTOUT EST OK'); process.exit(fails.length ? 1 : 0);
