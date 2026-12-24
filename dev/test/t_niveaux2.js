// Section 53 : arènes et boss, îles, modèles du Bâtisseur.  node t_niveaux2.js arene|ile|bati
const { T, P, S, ev, frames, check, finite, start, fin, place } = require('./base.js');
const quoi = process.argv[2] || 'tout', oui = k => quoi === 'tout' || quoi === k;
S.niv = { ar: 'x', isl: { l: -4, st: [9, 'a'] }, mod: [] }; check(ev("nivS('ar').l") === 0 && ev("nivS('isl').st.join()") === '1,0' && ev("nivS('mod').st.length") === 0, 'sauvegarde abîmée réparée'); S.niv = {};
if (oui('arene')) {
  const A = ev('ARN'), nv = ev('nivS'); check(A.length === 5, '5 arènes');
  for (let i = +process.argv[3] || 0; i < Math.min(A.length, +process.argv[4] || 9); i++) {
    nv('ar').st = [1, 1, 1, 1, 0]; nv('ar').l = i; ev('NIV_PK=true'); const G = start('arena'); frames(5); check(G.ai === i && ev('nivOpen')('ar', i), A[i].n + ' ouverte');
    // robot : tourne, saute les ondes, frappe, prend les améliorations
    G.wave = 8; G.breakT = 0.1; G.up = { dmg: 1, speed: 1 }; G.maxH = 8; G.hearts = 8; let fr = 0, boss = null, coups = 0, hp = 8, vus = new Set(), soin = 0;
    while (!G.over && fr < 60 * 100 && !G.asked) {
      const b = G.slimes.find(s => s.T.boss); if (b) { boss = b; if (b.beam > 0) vus.add('laser'); if (b.hid) vus.add('terre'); if (b.dash > 0) vus.add('charge'); } if (G.tel.length) vus.add('cercles'); if (G.rings.length) vus.add('onde'); if (G.shots.length) vus.add('tirs');
      let s = null, bd = 1e9; for (const q of G.slimes) { if (q.dead || q.hid) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; s = q; } }
      let gx = 0, gz = 0; if (s) { const dx = s.x - P.x, dz = s.z - P.z, d = bd || 1, k = s.T.king ? 2.9 : 2.2, v = d > k ? 1 : -0.8; gx = dx / d * v - dz / d * 0.5; gz = dz / d * v + dx / d * 0.5; if (d < 3.3) G.onAction(); if (s.T.arm && d < 2 && P.onGround) P.jumpBuf = 0.1; }
      for (const q of G.tel) if (!q.fx && Math.hypot(P.x - q.x, P.z - q.z) < q.r + 0.6) { const dx = P.x - q.x || 0.1, dz = P.z - q.z || 0.1, d = Math.hypot(dx, dz); gx = dx / d; gz = dz / d; }
      if (G.rings.some(q => Math.abs(Math.hypot(P.x - q.x, P.z - q.z) - q.r) < 1.7 && Math.hypot(P.x - q.x, P.z - q.z) > q.r - 0.3) && P.onGround) P.jumpBuf = 0.1;
      if (G.beam && P.onGround) { const B = G.beam, a = B.a + B.d * 0.28, dx = P.x - B.x, dz = P.z - B.z; if (B.t > 0.6 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 0.9) P.jumpBuf = 0.1; }
      T.cam.yaw = 0; const L = Math.hypot(gx, gz) || 1; T.joy.x = gx / Math.max(1, L); T.joy.y = -gz / Math.max(1, L); if (G.offer) { const u = G.offer[0]; ev('closeChoice()'); G.applyUp(u); }
      frames(1); fr++; if (process.env.V && fr % 300 === 0) console.log((fr / 60) | 0, 'vague', G.wave, 'reste', G.toSpawn, G.slimes.map(s => s.type + '@' + s.x.toFixed(0) + ',' + s.y.toFixed(1) + ',' + s.z.toFixed(0) + ' hp' + s.hp).join(' '), 'P', P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1), G.choiceOpen, G.breakT.toFixed(1)); if (G.hearts < hp) coups += hp - G.hearts; hp = G.hearts; if (G.hearts < 3) { G.hearts = 8; hp = 8; soin++; }
    }
    T.joy.x = T.joy.y = 0; frames(80);
    check(G.bossOk && (nv('ar').st[i] & 1), 'boss « ' + ev('SLIME')[A[i].boss].n + ' » battu en ' + (fr / 60).toFixed(0) + ' s, ' + coups + ' coups reçus, ' + soin + ' secours, attaques : ' + [...vus].join(' ')); check(finite(), 'valeurs valides');
    if (!G.over) { ev('closeChoice()'); G.lose(); } frames(5); T.exitGame(); frames(3);
  }
  // améliorations nouvelles + plus de 15 vagues
  if (!process.argv[3] || +process.argv[3] === 0) {  nv('ar').l = 0; ev('NIV_PK=true'); const G = start('arena'); frames(3); G.up = { orb: 3, star: 3, dmg: 2, thorns: 1 }; G.maxH = G.hearts = 60; G.wave = 14; G.breakT = 0.1; let k = 0; while (k++ < 60 * 60 && G.wave < 16) { T.joy.x = Math.sin(k / 50); T.joy.y = Math.cos(k / 50); G.onAction(); G.hearts = 60; if (G.offer) { ev('closeChoice()'); G.applyUp(G.offer ? G.offer[0] : { k: 'heart', ic: '', t: '' }); } frames(1); }
  check(G.kills > 10 && (nv('ar').st[0] & 4), 'orbes et étoiles filantes battent des slimes (' + G.kills + '), 3e étoile à la vague 15'); T.exitGame(); frames(3); }
}
if (oui('ile')) {
  const I = ev('ISL'), nv = ev('nivS'); check(I.length === 5, '5 îles'); nv('isl').st = [1, 1, 1, 1, 0];
  for (let i = 0; i < I.length; i++) {
    nv('isl').l = i; ev('NIV_PK=true'); const G = start('island'); frames(30); check(G.ii === i && G.total === 10 && G.xs.length === 3 && P.onGround, I[i].n + ' : 10 gemmes, 3 trésors, ' + G.trees.length + ' arbres');
    for (const x of G.xs) { place(x.x, x.y + 0.1, x.z); frames(6); G.onAction(); frames(4); } check(G.trFound === 3, 'les 3 trésors se déterrent');
    if (I[i].lava) { const l0 = G.limit; place(-26, 0, -26); frames(3); check(G.limit < l0 && P.y >= 0.9, 'la lave renvoie sur l\'île (-8 s)'); }
    if (I[i].cap) { const c = G.trees.find(t => t.bounce); place((c.x0 + c.x1) / 2, c.y1 + 0.3, (c.z0 + c.z1) / 2); let m = 0; for (let k = 0; k < 50; k++) { frames(1); m = Math.max(m, P.y - c.y1); } check(m > 3.5, 'les champignons font sauter (' + m.toFixed(1) + ' m)'); }
    let q = 0; while (q++ < 900) { T.joy.x = Math.sin(q / 40); T.joy.y = Math.cos(q / 70); if (q % 60 === 0) P.jumpBuf = 0.1; frames(1); } T.joy.x = T.joy.y = 0; check(finite() && P.y > -3, 'promenade de 15 s sans souci');
    for (const g of G.gems) if (!g.taken) { place(g.x, g.y, g.z); frames(2); } check(G.over && nv('isl').st[i] === 7, 'les 3 étoiles de l\'île'); T.exitGame(); frames(3);
  }
}
if (oui('bati')) {
  const M = ev('MODS'), bk = ev('bkey'), B = ev('BENV'), nv = ev('nivS'); check(M.length === 14 && M.every(m => m.c.length > 20 && m.c.length < 700 && m.c.every(c => c[3] >= 0 && c[3] < ev('PAL').length && Math.abs(c[0]) < 10 && Math.abs(c[2]) < 10)), 'modèles : ' + M.map(m => m.ic + m.c.length).join(' '));
  for (let e = 0; e < B.length; e++) { S.buildEnv = e; const G = start('build'); frames(5); check(G.env === B[e], 'ambiance ' + B[e].n); T.exitGame(); frames(2); }
  S.buildEnv = 0; const G = start('build'); frames(3); G.clearAll();
  for (let i = 0; i < M.length; i++) { G.modNew(i); let n = 0; P.y = 40; T.P.fly = true; while (G.mod && !G.mod.won && n++ < 900) { G.modPut(0); } check(n < 900 && nv('mod').st[i] === 1, M[i].n + ' terminé en ' + n + ' touches'); frames(120); G.clearAll(); }
  G.modNew(5); G.modPut(0); G.modPut(0); const k = G.mod.cells.length - G.mod.left; T.exitGame(); frames(3); const H = start('build'); frames(3); check(H.mod && H.mod.i === 5 && H.mod.cells.length - H.mod.left === k, 'modèle repris plus tard (' + k + ' blocs déjà posés)'); H.modStop(); check(!H.mod && !H.gh, 'arrêt du modèle'); T.exitGame();
}
fin();
