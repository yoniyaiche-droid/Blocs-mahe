/* Section 58 : Duel à Deux. Des robots jouent des deux côtés : chaque petit jeu finit, le plus fort gagne plus souvent.
   SEED=1 node t_duo.js [regles|force1|force2] */
const { T, ev, S, frames, check, fin } = require('./base.js'), part = process.argv[2] || 'regles'; const D = ev('DUM'), K = Object.keys(D); let G;
const go = o => { ev('DU_GO=' + JSON.stringify(o)); T.startGame('duo'); G = T.getG(); G.camUpd = () => {}; };
/* joue une manche du jeu k entre deux robots, renvoie [gagnant, durée] */
const manche = (k, a, b, max) => { go({ two: 1, k }); G.bots = [a, b]; G.round(); let n = 0; while (G.ph !== 'end' && !G.over && n++ < (max || 150) * 60) { frames(1); if (G.ph === 'play' && G.sc.some(v => !Number.isFinite(v))) { check(false, k + ' : score ' + G.sc); break; } } return [G.ph === 'end' ? G.last : -1, G.pt0 || (n / 60)]; };
if (part === 'regles') {
  check(K.length === 8, '8 petits jeux : ' + K.join(', ')); for (const k of K) { const M = D[k]; check(M.ini && M.upd && M.bot && M.down && M.r && M.n && M.d && M.bg, k + ' complet'); }
  for (const k of K) { const R = []; for (let i = 0; i < 3; i++) R.push(manche(k, 2, 2)); check(R.every(r => r[0] >= 0), `${k} : la manche finit (${R.map(r => r[1].toFixed(0) + 's→' + r[0]).join(', ')})`); T.exitGame(); }
  // personne ne joue : la manche finit quand même pour les jeux au temps, et le robot gagne les autres
  for (const k of K) { go({ bot: 0, k }); let n = 0; const M = D[k]; while (G.ph !== 'end' && n++ < 260 * 60) { frames(1); if (k === 'paires' && G.tour === 0 && !(G.pa > 0) && G.ph === 'play') { const L = G.ca.filter(c => c.pris < 0 && !c.o), c = L[Math.floor(Math.random() * L.length)]; M.down(G, 0, c.x, c.z); } } check(G.ph === 'end', `${k} : finit même si l'enfant regarde (${(n / 60).toFixed(0)}s, gagnant ${G.last}, ${G.sc})`); T.exitGame(); }
  // rencontre complète contre un robot, étoiles et robot suivant
  go({ bot: 0 }); G.bots[0] = 4; let n = 0; while (!G.over && n++ < 900 * 60) frames(1); const W = G.w.slice(); check(G.over && Math.max(...W) === 3, 'rencontre finie : ' + W.join('-')); if (W[0] === 3) { const st = ev("nivS('du').st[0]"); check(st & 1, 'étoile gagnée ' + st); check(ev("nivOpen('du',1)"), 'le robot suivant est ouvert'); check(ev('DU_GO.bot') === 1, '« robot suivant » prêt'); } check(S.duo.n === 1, 'partie comptée'); T.exitGame();
  // doigts : deux joueurs, chacun sa moitié
  go({ two: 1, k: 'palet' }); G.at = e => [e.x, e.z]; while (G.ph !== 'play') frames(1); G.pd({ pointerId: 1, x: 2, z: 5 }); G.pd({ pointerId: 2, x: -2, z: -4 }); check(Math.abs(G.mal[0].tx - 2) < 0.01 && Math.abs(G.mal[1].tx + 2) < 0.01, 'deux doigts en même temps, chacun sa poignée'); G.pm({ pointerId: 1, x: 1, z: -6 }); check(G.mal[0].tz >= 0.74, 'la poignée ne passe pas chez l\'autre'); G.pu({ pointerId: 1 }); check(G.tp.size === 1, 'doigt levé'); G.pu({ pointerId: 2 }); T.exitGame();
  go({ bot: 1, k: 'fruits' }); G.at = e => [e.x, e.z]; while (G.ph !== 'play') frames(1); G.pd({ pointerId: 1, x: 2, z: -5 }); check(G.pn[0].tx === 2, 'contre un robot, tout l\'écran est à moi'); T.exitGame();
  for (const v of ['7', '{n:-3,w:"a",v:{palet:"x"}}', '{v:[1]}', 'null']) { ev('S.duo=' + v); const d = ev('duoS()'); check(d.n === 0 && d.w === 0 && Object.keys(d.v).length === 0, 'sauvegarde abîmée réparée ' + v); }
  T.startGame('duo'); G = T.getG(); check(G.ph === 'menu', 'sans choix : menu'); frames(30); T.exitGame();
} else {
  const L = part === 'force1' ? K.slice(0, 4) : K.slice(4), N = 14; for (const k of L) { const t = []; const f = (a, b) => { let w = 0; for (let i = 0; i < N; i++) { const s = i % 2, r = s ? manche(k, b, a) : manche(k, a, b); if (r[0] === s) w++; t.push(r[1]); } return w; };
    const a = f(2, 0), b = f(4, 2); T.exitGame(); const m = t.reduce((x, y) => x + y, 0) / t.length; check(a >= N * 0.55 && b >= N * 0.55, `${k} : moyen contre facile ${a}/${N}, fort contre moyen ${b}/${N}, durée ${m.toFixed(0)}s`); check(m > 10 && m < 85, k + ' : durée raisonnable'); }
}
fin();
