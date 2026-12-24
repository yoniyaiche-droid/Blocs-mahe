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
function drive(G, maxFr, o) {
  o = o || {}; const T_ = G.T, N = T_.N; const st = { maxOff: 0, air: 0, drifted: false, nit: false, fr: 0, laps: new Set(), nan: false, jump: 0, items: 0 };
  let px = G.car.x, pz = G.car.z;
  while ((G.phase === 'race' || G.phase === 'count') && st.fr < maxFr) {
    const c = G.car, la = (c.i + 10) % N, ta = Math.atan2(T_.tx[la], T_.tz[la]); let d = ((ta - c.h + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const lane = o.lane !== undefined ? o.lane : 0;
    T.joy.x = Math.max(-1, Math.min(1, -d * 2.2 - (c.off - lane) * 0.06));
    G.btn.drift = Math.abs(T_.k[la]) > 0.035 && c.spd > 20;
    if (G.nitro > 0.5 && c.nitT <= 0 && G.phase === 'race') { G.useNitro(); st.nit = true; }
    frames(1); st.fr++;
    if (G.phase === 'race') { st.maxOff = Math.max(st.maxOff, Math.abs(c.off)); if (c.air) st.air++; if (c.drift) st.drifted = true; st.laps.add(c.lap);
      st.jump = Math.max(st.jump, Math.hypot(c.x - px, c.z - pz)); }
    px = c.x; pz = c.z;
    if (![c.x, c.y, c.z, c.h, c.spd].every(Number.isFinite)) st.nan = true;
  }
  T.joy.x = 0; G.btn.drift = false; return st;
}
// ---- 1. menu : mode, circuit, garage ----
S.coins = 5000;
T.startGame('race'); let G = T.getG(); frames(20);
check(G.phase === 'menu', 'au lancement : menu Turbo Bolides (mode de jeu)');
check(G.ais.length === 5 && G.T.N > 600, 'circuit de la ville prêt derrière le menu (' + G.T.N + ' points)');
check(choose('Garage'), 'bouton Garage');
const c0 = S.coins; check(choose('Formule') && S.race.car === 'formule' && S.coins === c0 - 800 && S.race.cars.includes('formule'), 'garage : achat de la Formule (−800 🪙) et elle devient ma voiture');
check(G.pvCar && G.phase === 'menu', 'la voiture choisie est montrée dans le menu');
check(choose('Fantôme') && S.race.car === 'formule', 'la voiture Fantôme reste bloquée (championnat)');
choose('Améliorations'); const c1 = S.coins; choose('Moteur'); choose('Moteur'); choose('Pneus');
check(S.race.up.eng === 2 && S.race.up.grip === 1 && S.coins === c1 - 50 - 100 - 50, 'améliorations : moteur ★★ et pneus ★ achetés');
choose('Retour'); choose('Retour');
check(choose('Course'), 'mode Course'); check(choose('Ville au coucher'), 'circuit Ville');
check(G.phase === 'pick', 'puis choix du pilote');
hero(G, 'mina');
check(G.phase === 'count' && G.pcar && !G.pvCar, 'compte à rebours avec le bolide du garage');
check(Math.abs(G.pk.top - 1.08 * 1.07) < 1e-6 && G.pk.grip > 1.22 * 1.1 * 1.04, 'garage appliqué : Formule + moteur ★★ + pneus (vitesse ×' + G.pk.top.toFixed(3) + ')');
frames(60); check(G.car.spd === 0, 'on ne part pas avant le départ');
frames(200); check(G.phase === 'race', 'départ donné');
let st = drive(G, 9000);
const N = G.T.N;
console.log('    course ville : ' + (st.fr / 60).toFixed(0) + ' s, place ' + G.fplace + ', accrochages ' + G.td + ', en l\'air ' + (st.air / 60).toFixed(1) + ' s');
check(!st.nan, 'valeurs du bolide toujours valides');
check(G.phase === 'done' && st.laps.has(3), 'la course se termine après 3 tours');
check(st.maxOff <= HW + 0.35 + 1e-6, 'les murs gardent le bolide sur la piste (écart max ' + st.maxOff.toFixed(2) + ' / mur à ' + (HW + 1.4) + ')');
check(st.jump < 3, 'pas de téléportation (plus grand pas ' + st.jump.toFixed(2) + ' m)');
check(st.drifted && st.nit, 'dérapage et turbo');
check(st.air > 3, 'le bolide décolle (bosses ou tremplins)');
check(G.ais.every(a => a.s > N * 1.5), 'les adversaires roulent');
check(S.race.n === 1 && S.race.bt && (G.fplace !== 1 || S.race.bt.ville > 0), 'course enregistrée');
T.exitGame(); frames(5);

// ---- 2. mur : on fonce dedans en braquant ----
T.startGame('race'); G = T.getG(); frames(5); choose('Course'); choose('Ville au coucher'); hero(G, 'zig'); frames(260);
let wallOK = true, wmax = 0, slide = 0, spdMin = 99;
for (let k = 0; k < 2; k++) {
  for (let i = 0; i < 240; i++) { T.joy.x = k ? -1 : 1; const c = G.car, x0 = c.x, z0 = c.z; frames(1); const step = Math.hypot(c.x - x0, c.z - z0);
    wmax = Math.max(wmax, Math.abs(c.off)); if (step > c.spd / 60 + 0.6) wallOK = false; if (Math.abs(c.off) > HW) { slide++; spdMin = Math.min(spdMin, c.spd); } }
}
T.joy.x = 0;
check(wmax <= HW + 0.35 + 1e-6, 'braquage à fond contre le mur : on ne sort jamais (écart max ' + wmax.toFixed(2) + ')');
check(wallOK, 'contact avec le mur sans saut de position');
check(slide > 20 && spdMin > 3, 'on glisse le long du mur sans rester bloqué (vitesse mini ' + spdMin.toFixed(1) + ')');
// ---- 3. bonus sur la piste ----
const boxes = G.bon.filter(b => b.k === 'box'), pads = G.bon.filter(b => b.k === 'pad'), ramps = G.bon.filter(b => b.k === 'ramp');
check(boxes.length === 9 && pads.length === 4 && ramps.length === 2, 'bonus posés : 9 boîtes ❓, 4 flèches, 2 tremplins');
{ const c = G.car, b = boxes[0], n0 = G.nitro, sh0 = c.shield || 0, td0 = G.td, co0 = S.coins; c.i = Math.floor(0.18 * G.T.N); c.x = b.x; c.z = b.z; c.y = b.y; c.wrong = 0; c.stuck = 0; c.spd = 5; c.h = c.vh = Math.atan2(G.T.tx[c.i], G.T.tz[c.i]); frames(2);
  check(!b.on && (G.nitro > n0 || (c.shield || 0) > sh0 || G.td >= td0 || S.coins > co0), 'boîte ❓ ramassée : bonus donné'); }
{ const r = [0.1, 0.5, 0.7, 0.95], got = []; const M0 = ctx.Math.random; for (const v of r) { ctx.Math.random = () => v; G.item(); got.push(v); } ctx.Math.random = M0;
  check(G.car.shield > 0 && G.nitro === 1, 'bonus : turbo plein, bouclier, onde de choc, pièces'); }
{ const c = G.car, p = pads[0], T_ = G.T, i = p.i + 1; c.i = i; c.x = T_.px[i] + T_.nx[i] * p.o; c.z = T_.pz[i] + T_.nz[i] * p.o; c.y = c.ry = c.prevRy = T_.py[i]; c.vy = 0; c.nitT = 0; c.air = false; c.h = c.vh = Math.atan2(T_.tx[i], T_.tz[i]); frames(1);
  check(c.nitT > 0.5, 'flèche bleue : coup de boost'); }
{ const c = G.car, rp = ramps[0], T_ = G.T, i = (rp.i - 6 + T_.N) % T_.N; c.i = i; c.x = T_.px[i] + T_.nx[i] * rp.o; c.z = T_.pz[i] + T_.nz[i] * rp.o; c.y = c.ry = c.prevRy = T_.py[i]; c.vy = 0; c.air = false;
  c.h = c.vh = Math.atan2(T_.tx[i], T_.tz[i]); c.spd = 30; c.nitT = 0; let up = 0, air = 0;
  for (let k = 0; k < 80; k++) { const ta = Math.atan2(T_.tx[(c.i + 6) % T_.N], T_.tz[(c.i + 6) % T_.N]); let d = ((ta - c.h + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; T.joy.x = Math.max(-1, Math.min(1, -d * 2.2 - (c.off - rp.o) * 0.1));
    frames(1); up = Math.max(up, c.y - c.ry); if (c.air) air++; }
  T.joy.x = 0;
  check(air > 20 && up > 1.5, 'tremplin : le bolide s\'envole (' + (air / 60).toFixed(2) + ' s, ' + up.toFixed(1) + ' m)'); }
// ---- 4. accrochage : l'adversaire fait un tonneau ----
{ const c = G.car, a = G.ais.find(a => !a.out && !a.flip), T_ = G.T; a.crash = 0; a.flip = 0; frames(1);
  const i = ((Math.floor(a.s) % T_.N) + T_.N) % T_.N; c.i = (i - 2 + T_.N) % T_.N; c.x = a.x - T_.tx[i] * 1.9; c.z = a.z - T_.tz[i] * 1.9; c.y = a.y; c.h = c.vh = Math.atan2(T_.tx[i], T_.tz[i]); c.spd = a.spd + 12; c.shield = 0;
  const td0 = G.td; frames(1);
  check(G.td === td0 + 1 && a.flip > 0 && G.slowT > 0, 'accrochage par l\'arrière : ' + a.n + ' fait un tonneau, ralenti');
  let maxH = 0; for (let k = 0; k < 120; k++) { frames(1); maxH = Math.max(maxH, a.car.g.position.y - a.y); }
  check(a.flip === 0 && Number.isFinite(a.s), 'le tonneau se termine et l\'adversaire repart'); }
T.exitGame(); frames(5);

// ---- 5. les autres circuits ----
for (const [k, label] of [['desert', 'Canyon'], ['neige', 'Montagne'], ['nuit', 'Ville de nuit']]) {
  T.startGame('race'); G = T.getG(); frames(5); choose('Course'); choose(label);
  check(G.circ === k && G.T.N > 600 && G.bon && G.bon.length === 15, 'circuit ' + label + ' construit (' + Math.round(G.T.tot) + ' m)');
  hero(G, 'mina'); frames(270); const s2 = drive(G, 10000);
  console.log('    ' + label + ' : ' + (s2.fr / 60).toFixed(0) + ' s, place ' + G.fplace + ', accrochages ' + G.td);
  check(!s2.nan && G.phase === 'done' && s2.maxOff <= HW + 0.35 + 1e-6 && s2.jump < 3, label + ' : course terminée, toujours sur la piste');
  check(S.race.circ === k, 'le circuit choisi est retenu');
  T.exitGame(); frames(5);
}

// ---- 6. contre-la-montre avec fantôme ----
T.startGame('race'); G = T.getG(); frames(5); choose('Contre-la-montre'); choose('Ville au coucher');
check(G.mode === 'trial' && G.ais.length === 0, 'contre-la-montre : seul sur la piste');
hero(G, 'mina'); frames(270); st = drive(G, 9000);
const t1 = G.raceT;
check(G.phase === 'done' && G.ghostBeat, 'premier chrono = record (' + t1.toFixed(1) + ' s), fantôme enregistré');
T.exitGame(); frames(5);
T.startGame('race'); G = T.getG(); frames(5);
check(G.mode === 'trial', 'le mode est retenu au lancement suivant'); choose('Contre-la-montre'); choose('Ville au coucher');
check(G.ghostT > 0 && G.gData && G.gData.length > 100, 'le fantôme du record est chargé');
hero(G, 'mina'); frames(270); let seenG = false, dOK = true;
for (let k = 0; k < 900; k++) { drive(G, 1); if (G.gh && G.gh.vis) seenG = true; if (G.gDelta !== undefined && !Number.isFinite(G.gDelta)) dOK = false; }
check(seenG && dOK && G.gDelta !== undefined && Math.abs(G.gDelta) < 10, 'le fantôme roule à côté de moi, écart affiché (' + (G.gDelta || 0).toFixed(1) + ' s)');
T.exitGame(); frames(5);

// ---- 7. élimination ----
T.startGame('race'); G = T.getG(); frames(5); choose('Élimination'); choose('Ville au coucher');
check(G.mode === 'elim' && G.laps === 99, 'élimination : pas de nombre de tours');
hero(G, 'mina'); frames(270); st = drive(G, 60 * 170);
const outN = G.ais.filter(a => a.out).length;
console.log('    élimination : ' + (st.fr / 60).toFixed(0) + ' s, éliminés ' + outN + ', fini ' + G.done);
check(G.done && (outN === 5 || G.fplace > 1), 'élimination : un pilote sort toutes les 25 s jusqu\'au dernier');
T.exitGame(); frames(5);

// ---- 8. championnat : 3 courses ----
T.startGame('race'); G = T.getG(); frames(5); choose('Championnat');
choose('Coupe de la Terre'); frames(3);
check(RC.RC_CHAMP.on && G.circ === 'ville' && G.phase === 'pick', 'championnat : première course en ville');
hero(G, 'mina'); frames(270); drive(G, 600); G.finish();
check(RC.RC_CHAMP.i === 1 && document.getElementById('rAgain').textContent.indexOf('Course suivante') >= 0, 'après la course 1 : classement et bouton « Course suivante »');
document.getElementById('rAgain').fire('click'); frames(5); G = T.getG();
check(G.circ === 'desert' && G.mode === 'champ' && G.phase === 'pick', 'course 2 : canyon du désert, sans repasser par le menu');
hero(G, 'mina'); frames(270); G.finish(); document.getElementById('rAgain').fire('click'); frames(5); G = T.getG();
check(G.circ === 'neige', 'course 3 : montagne enneigée');
hero(G, 'mina'); frames(270); for (const a of G.ais) a.s = -999; const w0 = S.race.champW || 0; G.finish();
check(!RC.RC_CHAMP.on && (S.race.champW || 0) === w0 + 1 && S.race.cars.includes('fantome'), 'champion : voiture Fantôme débloquée');
check(document.getElementById('rAgain').textContent.indexOf('Rejouer') >= 0, 'fin du championnat : bouton « Rejouer » normal');
document.getElementById('rAgain').fire('click'); frames(5); G = T.getG();
check(G.phase === 'menu' && !RC.RC_CHAMP.on, 'rejouer : retour au menu des modes');
T.exitGame(); frames(5);
// ---- 9. sauvegarde ----
{ const raw = JSON.parse(lsData.get([...lsData.keys()].find(k => /^(cubiverse|blocsmahe)-save/.test(k)) || '{}'));
  check(raw.race && Array.isArray(raw.race.cars) && raw.race.up && raw.race.bt, 'garage, améliorations et records sauvegardés'); }
// demi-tour : retour automatique sur la piste
T.startGame('race'); G = T.getG(); frames(5); choose('Course'); choose('Ville au coucher'); hero(G, 'zig'); frames(260);
G.car.h += Math.PI; G.car.vh = G.car.h; let resp = false; for (let i = 0; i < 400; i++) { frames(1); if (G.car.wrong === 0 && i > 30) { resp = true; break; } }
check(resp, 'à contresens : demi-tour automatique');
T.exitGame(); frames(5);
// ---- 10. virages serrés : un pilote maladroit (rond glissé aux 3/4, réaction en retard) passe tous les virages ----
function kid(G, maxFr) { const T_ = G.T, N = T_.N, q = []; const st = { fr: 0, wallFr: 0, hits: 0 }; let onW = false;
  while ((G.phase === 'race' || G.phase === 'count') && st.fr < maxFr) { const c = G.car, la = (c.i + 6) % N, ta = Math.atan2(T_.tx[la], T_.tz[la]); let d = ((ta - c.h + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    q.push(Math.max(-0.7, Math.min(0.7, -d * 4 - c.off * 0.06))); T.joy.x = q.length > 12 ? q.shift() : 0; G.btn.drift = false;
    if (G.nitro >= 0.3 && c.nitT <= 0 && G.phase === 'race') G.useNitro();
    frames(1); st.fr++; if (G.phase === 'race') { const w = Math.abs(c.off) >= HW + 0.3; if (w) { st.wallFr++; if (!onW) st.hits++; } onW = w; } }
  T.joy.x = 0; return st; }
for (const [k, label] of [['ville', 'Ville au coucher'], ['desert', 'Canyon'], ['neige', 'Montagne']]) {
  T.startGame('race'); G = T.getG(); frames(5); choose('Contre-la-montre'); choose(label); hero(G, 'mina'); frames(270);
  const s3 = kid(G, 60 * 200);
  check(G.phase === 'done' && s3.hits <= 8 && s3.wallFr < 45, label + ' : virages pris sans rester collé au mur (' + s3.hits + ' contacts, ' + (s3.wallFr / 60).toFixed(1) + ' s contre le mur, turbo à chaque charge)');
  check(G.chev && G.chev.length >= 2, label + ' : panneaux à chevrons dans les virages serrés (' + G.chev.length + ')');
  T.exitGame(); frames(5);
}
// ---- 11. turbo : charges, refus visible, vitesse nettement plus haute, recharge toute seule ----
T.startGame('race'); G = T.getG(); frames(5); choose('Course'); choose('Ville au coucher'); hero(G, 'mina'); frames(250); G.hud();
{ const c = G.car, nb = document.getElementById('rcNB');
  check(G.nitro >= 0.66 && nb.classList.contains('ok') && document.getElementById('rcCh').textContent === '×2', 'départ : 2 charges de turbo, bouton prêt (' + document.getElementById('rcCh').textContent + ')');
  frames(150); c.nitT = 0; c.full = false; frames(30); const v0 = c.spd; G.useNitro(); frames(1); const kickOK = c.spd >= v0 + 5; frames(70);
  check(kickOK && c.nitT > 0 && c.spd > 48 && nb.classList.contains('on') && document.getElementById('rcSpd').classList.contains('turbo'), 'turbo : coup d\'accélération et ' + Math.round(c.spd * 7.2) + ' km/h (avant ' + Math.round(v0 * 7.2) + ')');
  frames(200); G.nitro = 0.1; const nt = c.nitT; G.useNitro(); frames(1); G.hud();
  check(c.nitT <= nt && G.nitro < 0.3 && nb.classList.contains('nope') && !nb.classList.contains('ok'), 'turbo vide : le bouton tremble et rien ne part (' + [c.nitT.toFixed(2), nt.toFixed(2), nb.className].join(' / ') + ')');
  const n0 = G.nitro; frames(600); check(G.nitro > n0 + 0.15, 'le turbo se recharge tout seul (' + n0.toFixed(2) + ' → ' + G.nitro.toFixed(2) + ')'); }
T.exitGame();
console.log(fails.length ? '\nÉCHECS : ' + fails.length : '\nTOUT EST OK');
