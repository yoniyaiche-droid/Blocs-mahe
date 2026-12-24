// Section 57 : Le Grand Voyage (carte, cadeaux, coffres, niveau du joueur)
const { T, ev, frames, check, fin } = require('./base.js'), S = () => T.getS(); frames(5);
const VOY = ev('VOY'), all = VOY.flatMap(c => c.s);
check(VOY.length === 8 && all.length >= 47, `${VOY.length} chapitres, ${all.length} étapes`);
check(new Set(all.map(s => s.id)).size === all.length, 'chaque étape a son nom de sauvegarde');
check(all.every(s => !s.g || ev(`!!GAMES['${s.g}']`)), 'chaque étape lance un vrai jeu');
check(all.every(s => Number.isFinite(+s.v())), 'chaque objectif se calcule avec une sauvegarde neuve');
check(all.every(s => +s.v() < s.n), 'aucune étape réussie d\'avance : ' + all.filter(s => +s.v() >= s.n).map(s => s.id));
const games = new Set(all.map(s => s.g)); const miss = ev('Object.keys(GAMES)').filter(g => !games.has(g)); check(!miss.length, 'tous les jeux sont dans le voyage ' + miss);
check(VOY.every(c => ev(`!!itemOf(['${c.gift[0]}','${c.gift[1]}'])`)) && ev('Object.values(VY_G).every(g=>!!itemOf(g))'), 'tous les objets à gagner existent');
for (const h of ev('HATS.filter(h=>h.won).map(h=>h.id)')) { try { ev(`buildHat('${h}',S.avatar)`); } catch (e) { check(false, 'chapeau ' + h + ' ' + e.message); } }
for (const h of ev('ACCS.filter(h=>h.won).map(h=>h.id)')) { try { const r = ev(`buildAcc('${h}',S.avatar,new THREE.Group(),new THREE.Group())`); if (r.anim) r.anim({ t: 1 }, 0.016, true); } catch (e) { check(false, 'accessoire ' + h + ' ' + e.message); } }
// chapitres : on réussit les étapes une par une
check(ev('voyOpen(0)&&!voyOpen(1)'), 'au début, seul le premier chapitre est ouvert');
const real = all.map(s => s.v); all.forEach(s => { s.v = () => s.ok ? s.n : 0; });
const c0 = S().coins; VOY[0].s.slice(0, 3).forEach(s => s.ok = 1); check(!ev('voyOpen(1)'), '3 étapes ne suffisent pas'); VOY[0].s[3].ok = 1; check(ev('voyOpen(1)&&!voyOpen(2)'), '4 étapes ouvrent le chapitre suivant');
check(ev('voyGifts().length') === 4, '4 cadeaux à ouvrir'); ev('voyTake(0,VOY[0].s[0])'); check(S().coins >= c0 + 20 && ev('voyGifts().length') === 3 && ev('voyS().x') >= 30, 'un cadeau donne des pièces et des points');
const c1 = S().coins; ev('voyTake(0,VOY[0].s[0])'); check(S().coins === c1, 'un cadeau ne s\'ouvre qu\'une fois'); ev('voyChest(0)'); check(!ev('voyS().c[0]'), 'le coffre reste fermé tant qu\'il manque des cadeaux');
VOY[0].s.forEach(s => s.ok = 1); ev('voyAll()'); check(ev('voyS().c[0]') === 1 && S().owned.acc.includes('ballon'), 'tout ouvrir : le coffre donne le ballon'); check(!ev('voyGifts().length'), 'plus rien à ouvrir');
VOY.forEach(c => c.s.forEach(s => s.ok = 1)); ev('voyAll()'); check(ev('voyS().c.every(x=>x===1)') && VOY.every(c => S().owned[c.gift[0]].includes(c.gift[1])), 'voyage terminé : les 8 coffres et leurs objets'); check(ev('voyNext()') === null, 'plus d\'étape à faire');
console.log('   niveau à la fin du voyage (étapes seules) : ' + ev('voyS().lv')); check(ev('voyS().lv') >= 14 && ev('voyS().lv') < 40, 'niveau raisonnable');
check(ev('S.owned.hat.includes("antennes")&&S.owned.acc.includes("orbit")'), 'objets des niveaux 3 et 5 reçus');
// vitesse de progression
const tab = []; for (const l of [2, 3, 5, 8, 12, 16, 20, 30]) tab.push(l + ':' + ev(`voyNeed(${l})`)); console.log('   points par niveau ' + tab.join(' ')); let inc = true; for (let l = 1; l < 60; l++) if (ev(`voyNeed(${l + 1})<=voyNeed(${l})`)) inc = false; check(inc, 'chaque niveau demande plus de points');
// sauvegarde abîmée
all.forEach((s, i) => s.v = real[i]); for (const v of ['[1,2]', '{x:"a",lv:-4,g:7,c:3}', '{x:NaN,lv:2.5,g:{zz:1},r:null}', 'null']) { ev(`S.voy=${v}`); const o = ev('voyS()'); check(Number.isFinite(o.x) && o.lv >= 1 && o.c.length === 8 && !Object.keys(o.g).length, 'sauvegarde abîmée réparée : ' + v); }
// XP en jouant : pas de bond absurde, bannière, niveau à l'accueil
ev('S.voy=null'); ev("startGame('tower')"); const x0 = ev('voyS().x'); ev("showResult({icon:'x',title:'t',sub:'s',stats:[]})"); check(ev('voyS().x') - x0 >= 8, 'finir une partie donne des points'); ev('exitGame()'); ev('voyXp(500)'); check(ev('voyS().lv') >= 6, 'plusieurs niveaux d\'un coup');
ev('voyOpenMap()'); ev('voyClose()'); check(ev('allStars()') >= 0, 'étoiles totales'); check(ev('renderShop(),renderAvatar(),true'), 'boutique et avatar s\'affichent avec les objets à gagner');
fin();
