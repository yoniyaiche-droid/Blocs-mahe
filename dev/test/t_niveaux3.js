// Section 54 : îles de la Bataille Royale, zones et album des Œufs, brainrots, mers des pirates.  node t_niveaux3.js royale|oeufs|brainrot|pirates
const { T, P, S, ev, els, frames, check, finite, start, fin, place } = require('./base.js');
const quoi = process.argv[2] || 'tout', oui = k => quoi === 'tout' || quoi === k, nv = ev('nivS');
if (oui('royale')) {
  const M = ev('RBM'); check(M.length === 4, '4 îles');
  for (let i = +process.argv[3] || 0; i < 4; i++) {
    nv('rb').l = i; const G = start('royale'); frames(5); check(G.mi === i && ev('POIS').every((p, k) => !M[i].poi || (p.n === M[i].poi[k][0] && p.x === M[i].poi[k][1])), M[i].n + ' : lieux « ' + ev('POIS').map(p => p.n).join(', ') + ' »');
    if (i === 0) check(ev('POIS')[0].n === 'Village Sucette', 'l\'île d\'origine garde ses lieux');
    check(G.mapItem().t === M[i].n, 'l\'île est proposée dans le menu'); G.setMode('easy'); frames(5); P.jumpBuf = 0.1; frames(60 * 14); check(G.pEnt.landed, 'atterri en ' + G.time.toFixed(0) + ' s'); G.pEnt.hp = 100;
    if (i === 1) { check(!!G.lake, 'lac gelé'); place(G.lake.x, 0.1, G.lake.z); frames(3); check(G.ground.ice === true, 'le lac glisse'); place(G.lake.x + 20 * (G.lake.x > 0 ? -1 : 1), 0.1, G.lake.z); frames(3); check(!G.ground.ice, 'dehors, ça ne glisse plus'); }
    if (i === 2) { check(!!G.top, 'pyramide'); G.pEnt.sh = 0; place(G.top.x, 5.3, G.top.z); G.pEnt.landed = true; frames(4); check(!G.top.c && G.pEnt.sh > 90, 'trésor de la pyramide ouvert'); // on grimpe les marches
      G.top.c = { g: {} }; place(G.top.x + 7, 0.1, G.top.z); let hi = 0; for (let k = 0; k < 60 * 9 && P.y < 4.8; k++) { T.cam.yaw = 0; T.joy.x = -1; T.joy.y = 0; if (P.onGround && k % 12 === 0) P.jumpBuf = 0.1; G.pEnt.hp = 100; frames(1); hi = Math.max(hi, P.y); } T.joy.x = 0; check(hi > 4.6, 'on peut l\'escalader (' + hi.toFixed(1) + ' m)');
      const d = G.dev[0]; G.pEnt.hp = 100; place(d.x, 0.1, d.z); G.glide = false; let m = 0; for (let k = 0; k < 40; k++) { frames(1); m = Math.max(m, P.y); } check(m > 5, 'le tourbillon fait décoller (' + m.toFixed(1) + ' m)'); }
    if (i === 3) { check(G.grav === 0.76 && G.pads.length > 4, 'nuit : sauts plus hauts, ' + G.pads.length + ' champignons'); }
    let q = 0; while (q++ < 60 * 25 && !G.over) { G.pEnt.hp = 100; T.joy.x = Math.sin(q / 50); T.joy.y = Math.cos(q / 90); if (q % 70 === 0) P.jumpBuf = 0.1; frames(1); } T.joy.x = T.joy.y = 0; check(finite() && G.bots.every(b => Number.isFinite(b.x + b.y + b.z)), '25 s de partie, ' + G.bots.filter(b => b.alive).length + ' robots debout');
    if (!G.over) { G.bots.forEach((b, k) => { if (b.alive && b.team !== 0 && k > 0) b.alive = false; }); const st0 = nv('rb').st[i] | 0; G.end(false, null); check((nv('rb').st[i] & 3) === 3 && !(st0 & 3), 'place notée : ' + nv('rb').st[i]); } T.exitGame(); frames(3);
  }
}
if (oui('oeufs')) {
  const Z = ev('ZONES'); check(Z.length === 6 && ev('Object.keys(PET_BY_ID).length') === 23, '6 zones, 23 animaux'); S.egg.slots = [{ k: 'pet', r: 'C', sp: 'chick' }, { k: 'pet', r: 'M', sp: 'galaxi' }, { k: 'egg', r: 'M', t: 2 }]; nv('egg').dex = ['zzz', 'cat', 'cat'];
  const G = start('eggs'); frames(10); check(G.dex().join() === 'cat,chick,galaxi', 'album : ' + G.dex().join()); check(G.zg.length === 2 && G.nests.length === 12, '2 portes fermées, 12 nids');
  place(0, 0.1, -101); T.cam.yaw = 0; T.joy.y = 1; frames(120); T.joy.y = 0; check(P.z > -104.6, 'la porte bloque (z=' + P.z.toFixed(1) + ')');
  frames(160); check(G.home.slots[2].item.kind === 'pet' && ev('PET_BY_ID')[G.home.slots[2].item.sp].r === 'M', 'un œuf mythique éclot : ' + G.home.slots[2].item.sp);
  for (const id of ['bunny', 'dog', 'fox']) { const s = G.home.slots.find(s => !s.item && !s.locked); if (s) G.putInSlot(G.home, s, { kind: 'pet', r: ev('PET_BY_ID')[id].r, sp: id }); } frames(70); check(G.zg.length === 1 && G.dex().length >= 5, 'la Forêt Magique s\'ouvre (' + G.dex().length + ' animaux)');
  place(0, 0.1, -101); T.joy.y = 1; frames(150); T.joy.y = 0; check(P.z < -106, 'on y entre (z=' + P.z.toFixed(1) + ')'); const n = G.nests.find(n => n.zone === 4 && n.egg); n.guard.stun = 2; place(n.x, 0.1, n.z); frames(4); check(!!G.me.carry, 'œuf volé : ' + (G.me.carry && G.me.carry.r)); frames(200); check(finite(), 'gardien, 3 s');
  G.openDex(); ev('closeChoice()'); check((els.hEdex.textContent || '').endsWith('/23'), 'compteur ' + els.hEdex.textContent); T.exitGame(); frames(3);
  const c = {}; for (let i = 0; i < 4000; i++) { const r = ev('rollRarity')(5); c[r] = (c[r] || 0) + 1; } check(c.M > 1500 && c.L > 1200, 'œufs du Cosmos : ' + JSON.stringify(c));
}
if (oui('brainrot')) {
  const B = ev('BRAINROTS'); check(B.length === 25 && new Set(B.map(b => b.id)).size === 25 && B.every(b => /^[a-z]+$/.test(b.id)), '25 brainrots'); for (const b of B) ev('brMesh')(b.id); check(true, 'tous les modèles se dessinent');
  S.br.slots = ['universino', 'torta', null]; S.br.cash = 300000; nv('br').star = 0; const G = start('brainrot'); frames(20); const i0 = G.inc; check(Math.abs(i0 - 147500) < 1, 'gains de base ' + i0);
  place(G.star.x, 0.1, G.star.z); G.star.arm = true; frames(3); check(G.choiceOpen, 'menu de l\'étoile'); els.choice.children[0].children.at(-1).children[0].fire('click'); frames(5); check(G.starLv() === 1 && Math.abs(G.inc - 2 * i0) < 1 && S.br.cash < 200000, 'étoile achetée : gains ×2 (' + G.inc + ')');
  frames(60 * 20); check(finite() && G.walkers.length > 5, '20 s de bazar, ' + G.walkers.length + ' sur le tapis'); T.exitGame(); frames(3); check(nv('br').star === 1, 'étoile gardée');
}
if (oui('pirates')) {
  const M = ev('SEAS'); check(M.length === 3 && ev('Object.keys(FRUITS).length') === 9, '3 mers, 9 fruits');
  for (let i = +process.argv[3] || 0; i < 3; i++) {
    nv('pir').st = [1, 1, 0].map((v, k) => k < i ? 1 : 0); nv('pir').l = i; ev('NIV_PK=true'); const G = start('pirates'); frames(10); check(G.si === i && G.boss.name.startsWith(M[i].boss) && G.boss.max === M[i].hp && G.crates.length > 9, M[i].n + ' : ' + G.boss.name + ', ' + G.crates.length + ' caisses');
    for (const f of ['wind', 'bubble', 'shadow']) { G.owned.add(f); G.eat(f); G.pcd = 0; const e = G.enemies.find(e => e.kind === 'minion' && !e.dead); place(e.x + 2.5, G.hgt(e.x + 2.5, e.z) + 0.1, e.z); P.yaw = -Math.PI / 2; G.pw = 0; const h = G.enemies.reduce((a, e) => a + e.hp, 0), k0 = G.kills; G.power(); let up = 0; const y0 = P.y; for (let k = 0; k < 200; k++) { if (f === 'bubble' && k === 5) { P.jumpBuf = 0.1; } G.hp = 100; frames(1); up = Math.max(up, P.y - y0); } const h2 = G.enemies.reduce((a, e) => a + e.hp, 0); check(h2 < h || G.kills > k0, 'fruit ' + f + ' : ' + (h - h2) + ' dégâts, ' + (G.kills - k0) + ' KO' + (f === 'bubble' ? ', saut ' + up.toFixed(1) + ' m' : '')); }
    { const c = G.crates[0], n = G.crates.length; place(c.x + 1, 0.2, c.z); frames(3); check(G.crates.length === n - 1, 'caisse repêchée'); }
    G.setForm('fire', true); for (const e of G.enemies.slice()) if (e.key) G.killEnemy(e); check(G.keys === 3, '3 clés'); const b = G.boss; place(b.x + 3, b.y + 0.2, b.z); G.bsT = 0.1; let cer = 0, tch = 0; const nk = G.kos; for (let k = 0; k < 60 * 12; k++) { G.hp = 100; const w = G.hurtP; frames(1); if (G.tel.length) cer++; } check(i === 0 ? cer === 0 : cer > 100, i ? 'le capitaine lance ses cercles' : 'pas de cercles dans la première mer');
    G.hp = 100; G.hpMax = 9999; G.hp = 9999; let fr = 0; while (!b.dead && fr++ < 60 * 90) { const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz) || 1; T.cam.yaw = 0; T.joy.x = d > 2 ? dx / d : 0; T.joy.y = d > 2 ? -dz / d : 0; P.yaw = Math.atan2(dx, dz); if (d < 3.4) G.slash(); if (G.pcd <= 0) G.power(); frames(1); } T.joy.x = T.joy.y = 0; check(b.dead, 'capitaine battu en ' + (fr / 60).toFixed(0) + ' s');
    const t = G.chests.find(c => c.type === 'treasure'); place(t.x, t.y + 0.1, t.z + 2); frames(2); G.onAction(); frames(5); check(G.over && (nv('pir').st[i] & 1), 'trésor ouvert, étoiles ' + nv('pir').st[i] + ' · ' + G.winS); check(finite(), 'valeurs valides'); T.exitGame(); frames(3);
  }
}
fin();
