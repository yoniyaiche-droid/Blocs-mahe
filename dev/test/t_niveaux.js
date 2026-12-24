// Nouveaux niveaux (section 52) : un robot finit chaque monde.  node t_niveaux.js obby|plat|jungle|race
const { T, P, S, ev, frames, check, finite, start, fin, place } = require('./base.js');
const quoi = process.argv[2] || 'tout', oui = k => quoi === 'tout' || quoi === k;
const deb = +process.argv[3] || 0, end = +process.argv[4] || 99;
if (oui('obby')) {
  console.log('PARCOURS : 10 mondes');
  const OBW = ev('OBW'); S.ob.done = OBW.map(() => true);
  for (let w = Math.max(4, deb); w < Math.min(OBW.length, end); w++) {
    S.ob.w = w; ev('OB_PICKED=true'); let G = start('obby'); frames(5);
    check(G.w === w && G.path.length > 14 && G.stars.length === 3 && G.fin && G.cps.length >= 3, OBW[w].n + ' : ' + G.path.length + ' plateformes, 3 étoiles, ' + (G.cps.length - 1) + ' reprises, ' + Math.round(-G.zEnd) + ' m');
    // robot : plateforme après plateforme, sans les pièges (on vérifie que tous les sauts sont possibles)
    const spins = G.spins, jets = G.jets, pends = G.pends, pats = G.pats; G.spins = []; G.jets = []; G.pends = []; G.pats = [];
    const path = [{ x0: -4, x1: 4, z0: -4, z1: 4, y1: 0 }].concat(G.path); let i = 0, fr = 0, max = 0, morts = G.deaths, where = {};
    const g = 30 * (G.grav || 1);
    while (!G.over && fr < 60 * 240) {
      if (P.onGround && P.ground) { const k = path.indexOf(P.ground); if (k >= 0) i = k; else if (P.ground.wheel) { } }
      max = Math.max(max, i);
      const t0 = path[Math.min(i + 1, path.length - 1)], av = t0.mv && P.onGround ? 0.62 : 0, F = t0.mv ? ['x', 'y', 'z'].map(a => { const m = t0.mv, u = (G.time + av) * m.spd + m.ph, v = G.time * m.spd + m.ph; return a === m.ax || (a === 'x' && m.ax === 'o') ? (Math.sin(u) - Math.sin(v)) * m.amp : a === 'y' && m.ax === 'o' ? (Math.cos(v) - Math.cos(u)) * m.amp : 0; }) : [0, 0, 0], t = t0.mv ? { x0: t0.x0 + F[0], x1: t0.x1 + F[0], y1: Math.max(t0.y1 + F[1], t0.y1), z0: t0.z0 + F[2], z1: t0.z1 + F[2], mv: t0.mv } : t0, cx = (t.x0 + t.x1) / 2, m = 0.45, tx = Math.max(t.x0 + m, Math.min(t.x1 - m, cx)), tz = P.z > t.z1 ? t.z1 - 0.8 : Math.max(t.z0 + m, Math.min(t.z1 - m, P.z));
      const b = P.ground, dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz) || 1; let gx = dx / d, gz = dz / d;
      const off = t.off || t.fs >= 2;
      if (P.onGround && b) {
        const nx = P.x + gx * 0.5, nz = P.z + gz * 0.5, bord = nx < b.x0 || nx > b.x1 || nz < b.z0 || nz > b.z1;
        const need = Math.hypot(Math.max(t.x0 - P.x, 0, P.x - t.x1), Math.max(0, P.z - t.z1)), h = t.y1 - P.y + 0.3, disc = 121 - 2 * g * h, air = disc > 0 ? (11 + Math.sqrt(disc)) / g : 0;
        const bl = t.blink ? (((G.time + t.blink.ph) % t.blink.per + t.blink.per) % t.blink.per) : 0, okB = !t.blink || (bl < t.blink.on - 0.9 || bl > t.blink.per - 0.5);
        const ok = !off && okB && air > 0 && need < 6.0 * air - 0.35;
        if (bord) { if (ok && !b.bounce) P.jumpBuf = 0.1; else { gx = 0; gz = 0; } }
        if (b.fall && b.fs > 0 && ok) P.jumpBuf = 0.1;
        if (b.mv && b.mv.ax === 'o' && !ok) { const mx = (b.x0 + b.x1) / 2 - P.x, mz = (b.z0 + b.z1) / 2 - P.z; gx = mx; gz = mz; }
      } else if (Math.abs(dx) < 0.25 && P.z < t.z1 - 0.5 && P.z > t.z0 + 0.5) { gx = 0; gz = 0; }
      T.joy.x = Math.max(-1, Math.min(1, gx)); T.joy.y = Math.max(-1, Math.min(1, -gz)); T.cam.yaw = 0;
      const m0 = G.deaths; frames(1); if (P.vy > 11.4) { const k = path.findIndex(b => b.bounce && P.x > b.x0 - 0.4 && P.x < b.x1 + 0.4 && P.z > b.z0 - 0.4 && P.z < b.z1 + 0.4 && Math.abs(P.y - b.y1) < 1.5); if (k >= 0) i = k; } if (G.deaths > m0) { where[i + 1] = (where[i + 1] || 0) + 1; i = 0; } fr++;
    }
    T.joy.x = T.joy.y = 0;
    check(G.over && max >= path.length - 2, 'le robot finit en ' + (fr / 60).toFixed(0) + ' s, chutes ' + (G.deaths - morts) + (G.over ? '' : ' · bloqué à ' + max + '/' + (path.length - 1)) + ' ' + JSON.stringify(where)); check(finite(), 'valeurs valides');
    G.spins = spins; G.jets = jets; G.pends = pends; G.pats = pats; T.exitGame(); frames(3);
    // les pièges ne cassent rien et font mal au moins une fois
    S.ob.w = w; ev('OB_PICKED=true'); G = start('obby'); frames(3); const d0 = G.deaths; for (const p of G.pats) { place(p.x, p.y - 0.5, p.z); frames(40); } for (const s of G.spins) { place(s.x + 1, s.y - 0.35, s.z); frames(60); } for (const p of G.pends) { place(p.x, p.y - 7, p.z); frames(60); }
    check(!(G.pats.length + G.spins.length + G.pends.length) || G.deaths > d0, 'les pièges touchent bien (' + (G.deaths - d0) + ' chocs, ' + (G.pats.length + G.spins.length + G.pends.length) + ' pièges)'); T.exitGame(); frames(3);
  }
  const sv = JSON.parse(ctxSave()); check(sv.ob.done.length === 10, 'sauvegarde à 10 mondes');
}
function ctxSave() { ev('save()'); return require('./base.js').lsData.get('cubiverse-save-v1'); }
if (oui('plat')) {
  console.log('SAUTE-NUAGE : mondes 7 à 10'); const W = ev('PWORLDS'), PK = ev('PK');
  check(Object.keys(PK).every(k => PK[k].length === 12 && PK[k].every(r => r.length === PK[k][0].length)), 'tous les morceaux sont rectangulaires');
  for (let w = Math.max(6, deb); w < Math.min(W.length, end); w++) {
    let G = start('plat'); frames(3); T.heroUse(G, T.HEROES.find(h => h.id === 'biscotte')); G.build(w); frames(10);
    check(G.stars.length === 3 && G.goal, W[w].n + ' : ' + G.NW + ' colonnes, 3 étoiles');
    let lx = 0, ly = 0, fr = 0, mx = 0, chocs = 0, lastH = G.hearts, sx = 0, st = 0; const boss = G.foes.find(f => T.ev('PE')[f.k].boss);
    while (!G.won && fr < 60 * 170) {
      const ax = P.x + 0.75, S1 = (i, j) => G.solid(Math.floor(i), Math.floor(j)), O1 = (i, j) => G.oneway(Math.floor(i), Math.floor(j)), gA = S1(ax, P.y - 0.5) || O1(ax, P.y - 0.5), wA = S1(ax, P.y + 0.5) || S1(ax, P.y + 1.2);
      const en = G.foes.some(f => !f.dead && f.x > P.x && f.x - P.x < 2.6 && Math.abs(f.y - P.y) < 2.5), sp = G.spikes.some(s => s.x + 0.5 > P.x && s.x - P.x < 1.4 && Math.abs(s.y - P.y) < 1);
      let go = 1; const mv = G.movers.find(m => m.ax === 'x' && m.x > P.x - 1 && m.x - P.x < 12 && m !== G.onMover);
      if (G.onGround && !gA && mv && !(mv.x < P.x + 4.6)) go = 0; if (G.onMover && !gA) { let d = 0; for (let k = 1; k < 8; k++) if (S1(P.x + k, P.y - 0.5) || S1(P.x + k, P.y - 1.5)) { d = k; break; } if (mv && mv.x - P.x < 4.6) d = 3; if (!d || d > 5) go = 0; }
      if (!G.onGround && P.vy < 0 && G.movers.some(m => P.x > m.x + 0.8 && P.x < m.x + m.w - 0.6 && P.y > m.y)) go = 0;
      const om = G.onMover; let calme = 0; if (om && om.ax === 'x' && P.x < om.x + om.w - 0.7 && !gA) { go = 1; calme = 1; }
      if (boss && !boss.dead && Math.abs(boss.x - P.x) < 12) { const f = boss, dx = f.x - P.x; go = Math.sign(dx); if (f.stun > 0) go = -Math.sign(dx); if (!G.onGround && P.y > f.y + 1.2) go = Math.max(-1, Math.min(1, dx * 2)); else if (G.onGround && Math.abs(dx) < 3.2 && !(f.stun > 0)) P.jumpBuf = 0.1; T.keys.add('Space'); }
      T.joy.x = go; if (G.onGround && go && !calme && (!gA || wA || en || sp)) { P.jumpBuf = 0.15; T.keys.add('Space'); } else if ((G.onGround || P.vy < 0) && !(boss && !boss.dead && Math.abs(boss.x - P.x) < 12)) T.keys.delete('Space');
      frames(1); fr++; mx = Math.max(mx, P.x); if (G.hearts < lastH) { chocs++; T.joy.x = 0; frames(1 + chocs * 7 % 31); if (process.env.V) console.log('   choc x=' + lx.toFixed(1) + ' y=' + ly.toFixed(1)); } lx = P.x; ly = P.y; lastH = G.hearts;
      if (Math.abs(P.x - sx) < 0.3) st++; else { st = 0; sx = P.x; } if (st > 180) { T.joy.x = -1; frames(20); T.joy.x = 1; st = 0; }
    }
    T.joy.x = 0; T.keys.delete('Space'); check(G.won, 'le robot ' + (G.won ? 'gagne' : 'reste à ' + Math.round(mx / G.NW * 100) + ' % (colonne ' + Math.round(mx) + ')') + ' en ' + (fr / 60).toFixed(0) + ' s, chocs ' + chocs + (boss ? ', boss ' + (boss.dead ? 'battu' : 'debout ' + boss.hp) : '')); check(finite(), 'valeurs valides');
    frames(60); T.exitGame(); frames(3);
  }
}
if (oui('jungle')) {
  console.log('JUNGLE : niveaux 6 à 9'); const J = ev('JLV'), JK = ev('JK'); check(Object.keys(JK).every(k => JK[k].every(r => r.length === 7)), 'tous les morceaux font 7 colonnes');
  for (let li = Math.max(5, deb); li < Math.min(J.length, end); li++) {
    let G = start('jungle'); frames(3); T.heroUse(G, T.HEROES.find(h => h.id === 'rako')); G.build(li); frames(10); check(G.goal && G.crTot > 10, J[li].n + ' : ' + G.NR + ' lignes, ' + G.crTot + ' caisses, ' + G.traps.length + ' pièges');
    const at = (x, z) => G.query(x - 0.3, x + 0.3, -0.6, 0.1, z - 0.3, z + 0.3).some(b => b !== G.ground && (b.gnd || b.pad || b.crate || b.trap)); let fr = 0, mz = 0;
    let cur = null; const raft = () => G.traps.find(q => q.k === 'm' && q !== cur && q.z < P.z + (P.onGround ? -0.5 : 0.8) && P.z - q.z < 4.4);
    while (!G.won && fr < 60 * 200) {
      let tx = P.x; if (!at(P.x, P.z - 2.2) || !at(P.x, P.z - 3.7)) { let best = 99; for (let c = -3; c <= 3; c++) { const x = c * 1.5; if (at(x, P.z - 2.2) || at(x, P.z - 3.7)) { const d = Math.abs(x - P.x); if (d < best) { best = d; tx = x; } } } }
      if (P.onGround) cur = G.traps.find(q => q.b === P.ground) || null; let go = 1; const r = raft(); if (r && !P.onGround) { T.joy.x = Math.max(-1, Math.min(1, (r.x - P.x) * 1.5)); T.joy.y = Math.max(-1, Math.min(1, (P.z - r.z) * 1.6)); frames(1); fr++; continue; } if (r) { tx = r.x; const dx = Math.abs(r.x - P.x); if (P.onGround && !at(P.x, P.z - 1.0) && dx > 0.9) go = 0; }
      T.joy.x = Math.max(-1, Math.min(1, (tx - P.x) * 1.5)); T.joy.y = go;
      const fl = G.traps.some(q => q.k === 'j' && q.f && q.z < P.z + 0.3 && P.z - q.z < 2 && Math.abs(q.x - P.x) < 1); if (fl) { const q = G.traps.find(q => q.k === 'j' && q.z < P.z + 0.3 && P.z - q.z < 2 && Math.abs(q.x - P.x) < 1), k = (G.time + q.ph) % 2.6; if (k > 1.9 || k < 1.15) { if (P.z - q.z > 0.9) T.joy.y = 0; } }
      const gA = at(P.x, P.z - 1.2), log = G.logs.some(l => l.z < P.z && P.z - l.z < 3.4), cr = G.crates.some(c => !c.dead && Math.abs(c.x - P.x) < 1 && c.z < P.z && P.z - c.z < 1.6), hi = G.query(P.x - 0.3, P.x + 0.3, 0.5, 1.4, P.z - 1.4, P.z - 0.6).some(b => b.gnd), en = G.foes.some(f => !f.dead && Math.hypot(f.x - P.x, f.z - P.z) < 2.2);
      const sw = G.swings.some(s => s.z < P.z + 1 && P.z - s.z < 2.6 && Math.abs(Math.sin(Math.sin(s.t * 1.7) * 0.62) * 5.4) < 2.7 && P.z - s.z > 1.2); if (sw) T.joy.y = 0; if (en) G.doSpin();
      if (P.onGround && T.joy.y > 0 && (!gA || log || cr || hi)) P.jumpBuf = 0.12; frames(1); fr++; mz = Math.max(mz, -P.z);
    }
    T.joy.x = T.joy.y = 0; check(G.won, 'le robot ' + (G.won ? 'gagne' : 'reste à ' + Math.round(mz / (G.NR * 1.5) * 100) + ' % (ligne ' + Math.round(mz / 1.5) + ' ' + G.rows[Math.round(mz / 1.5)] + ')') + ' en ' + (fr / 60).toFixed(0) + ' s, chutes ' + G.deaths + ', caisses ' + G.crGot + '/' + G.crTot); check(finite(), 'valeurs valides'); frames(30); T.exitGame(); frames(3);
  }
}
if (oui('race')) {
  console.log('CIRCUITS : 9'); const C = ev('RC_CIRC'), hw = ev('RC_HW');
  for (const k in C) { const t = ev('rcTrack')(C[k].pts); let min = 1e9, kmax = 0, pente = 0; for (let i = 0; i < t.N; i += 2) { kmax = Math.max(kmax, Math.abs(t.k[i])); pente = Math.max(pente, Math.abs(t.py[(i + 4) % t.N] - t.py[i]) / (4 * t.sp)); for (let j = i + 40; j < t.N - 40 + Math.min(0, i - 40); j += 3) { const d = Math.hypot(t.px[i] - t.px[j], t.pz[i] - t.pz[j]); if (d < min) min = d; } }
    check(min > 2 * hw + 5 && kmax < 1 / (hw + 3), C[k].n + ' : ' + Math.round(t.tot) + ' m, morceaux écartés de ' + min.toFixed(0) + ' m, virage mini ' + (1 / kmax).toFixed(0) + ' m, pente ' + (pente * 100).toFixed(0) + ' %'); }
  const cups = ev('RC_CUPS'); check(cups.length === 3 && cups.every(c => c.order.length === 3 && c.order.every(k => C[k])), '3 coupes de 3 circuits');
}
fin();
