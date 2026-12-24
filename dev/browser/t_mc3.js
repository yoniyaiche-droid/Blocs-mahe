const wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const S=__t.getS(); S.mc.cash=1000; localStorage.removeItem('blocsmahe-photos-v1');
__t.startGame('mc'); await wait(1800);
const sv=[...document.querySelectorAll('#mcPanel button')].find(x=>/Survie/.test(x.textContent)); if(sv) sv.click(); await wait(800);
let G=__t.getG();
G.openPanel('shop'); await wait(300);
const rowB=[...document.querySelectorAll('#mcPanel .buy')].find(b=>b.closest('div')&&/Drone/.test(b.parentNode.textContent)); if(rowB) rowB.click(); await wait(400);
ok(S.mc.own.includes(170)&&S.mc.own.includes(171)&&G.hot[G.sel]===171,'achat du drone + télécommande (en main)');
G.closePanel&&G.closePanel(); await wait(200);
const p0=[__t.P.x,__t.P.z];
G.onAction(); await wait(500);
ok(G.piloting&&G.dr&&getComputedStyle(document.getElementById('drUI')).display!=='none','⚔️ fait décoller le drone (panneau 🔋 visible)');
const y0=G.dr.y; window.__t.keys.add('Space'); await wait(1600); window.__t.keys.delete('Space');
ok(G.dr.y>y0+3,'▲ fait monter le drone ('+(G.dr.y-y0).toFixed(1)+' m)');
const dx0=G.dr.x, dz0=G.dr.z; __t.joy.y=1; await wait(1600); __t.joy.y=0;
const d1=Math.hypot(G.dr.x-dx0,G.dr.z-dz0), pm=Math.hypot(__t.P.x-p0[0],__t.P.z-p0[1]);
ok(d1>6&&pm<0.3,'le drone avance ('+d1.toFixed(1)+' m), le joueur reste sur place ('+pm.toFixed(2)+' m)');
await wait(300); await window.__shot('mc3_drone');
document.querySelector('#drUI .drPh').click(); await wait(700);
const ph=JSON.parse(localStorage.getItem('blocsmahe-photos-v1')||'[]');
ok(ph.length===1&&/^data:image\/jpeg/.test(ph[0].u)&&ph[0].u.length>5000,'📸 photo prise depuis le drone ('+Math.round((ph[0]||{u:''}).u.length/1024)+' Ko)');
document.querySelector('#drUI .drX').click(); await wait(200);
ok(!G.piloting&&G.dr&&G.dr.state==='home','✋ Arrêter : le drone revient');
for(let k=0;k<30&&G.dr;k++) await wait(200);
ok(!G.dr,'le drone est revenu dans l\'inventaire');
// Planètes : ce sont de vrais mondes à part (détails : t_planet_look.js et le test Node t_mcplanet.js)
const P=__t.P;
for(const [id,nm] of [['mars','Planète Rouge'],['ice','Planète Glacée']]){ G.enterPlanet(id); await wait(500); P.x=30.5; P.z=30.5; P.y=G.colTop(30,30)+0.3; P.vx=P.vy=P.vz=0; await wait(1800); const y0=G.colTop(30,30);
  ok(G.dim===id&&G.grav>0&&G.grav<1&&Math.abs(P.y-y0)<1.3,'on marche sur la '+nm+' (y '+P.y.toFixed(2)+', gravité '+G.grav+')'); await window.__shot('mc3_'+id); G.leavePlanet(true); await wait(700); ok(G.dim!==id,'retour depuis la '+nm); }
// station + anneau de retour
P.x=200-12+0.2; P.z=430+8; P.y=331; await wait(800); await window.__shot('mc3_station');
const pad=G.spPads.find(q=>q.b.id==='station'); P.x=pad.x; P.z=pad.z; P.y=330.2; await wait(2600);
ok(P.y<100,'l\'anneau vert ramène sur Terre (y '+P.y.toFixed(0)+')');
__t.exitGame(); await wait(800);
// accueil : défis du jour, photos
const daily=document.querySelector('.daily'); ok(daily&&daily.querySelectorAll('.dr').length===3,'accueil : 3 défis du jour ('+(daily?daily.querySelector('.dh').textContent:'')+')');
document.getElementById('pane-play').scrollTop=0; await wait(300); await window.__shot('mc3_accueil');
const mb=[...document.querySelectorAll('.morebtn')]; ok(mb.length===2,'boutons 📸 Mes photos et ⭐ Plus');
mb[0].click(); await wait(500); ok(document.querySelectorAll('#album .al-it').length===1,'album : la photo du drone y est'); await window.__shot('mc3_album');
document.querySelector('#album .al-x').click(); await wait(200); mb[1].click(); await wait(400);
ok(document.querySelectorAll('#choice.on .ch-it').length===9,'menu ⭐ Plus : '+[...document.querySelectorAll('#choice.on .ch-it b')].map(b=>b.textContent).join(' / '));
await window.__shot('mc3_plus');
log.push(fails?'ÉCHECS : '+fails:'TOUT EST OK'); return log.join('\n');
