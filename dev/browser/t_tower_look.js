/* Tour des Nuages 🏢 dans Chrome : un robot empile 62 blocs, photos à chaque étage, puis fin de partie.
   Lancer : node run.js http://127.0.0.1:8767/game_t.html tw.png t_tower_look.js */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
T.getS().best.tower=0; T.ev('TW_GO=-1'); T.startGame('tower'); await wait(1500);
let G=T.getG(); ok(G.n===0&&!!G.cur,'un bloc glisse au départ');
ok(getComputedStyle(document.getElementById('joy')).display==='none','pas de joystick dans ce jeu');
await window.__shot('tw0');
/* robot : parfait 2 fois sur 3, sinon un petit décalage */
for(let k=0;k<62;k++){ const c=G.cur; if(!c) break; const off=(k%3===2)?(k%2?0.3:-0.25):0.03; c.pos=off; if(c.ax==='x') c.x=G.top.x+off; else c.z=G.top.z+off; G.drop(); await wait(k%10===0?120:25);
  if(k===8){ await wait(300); await window.__shot('tw1'); } if(k===30){ await wait(400); await window.__shot('tw2'); } if(k===46){ await wait(400); await window.__shot('tw3'); } }
await wait(600); await window.__shot('tw4');
ok(G.n===62,'62 blocs empilés ('+G.n+', dont '+G.perf+' parfaits)');
ok(G.batched>=36,'les étages du bas sont fusionnés ('+G.batched+')');
let meshes=0; G.scene.traverse(o=>{ if(o.isMesh) meshes++; }); ok(meshes<140,'peu d\'objets à dessiner malgré la hauteur ('+meshes+')');
ok(G.stage>=4&&G.planet.visible&&G.stars.visible,'tout là-haut : étoiles et planète visibles');
G.bal=0; const c=G.cur; if(c){ c.pos=9; if(c.ax==='x') c.x=G.top.x+9; else c.z=G.top.z+9; } G.drop(); await wait(2600);
ok(G.over&&T.getS().best.tower===62,'partie finie, record enregistré');
ok(document.getElementById('result').classList.contains('on'),'écran de résultat affiché');
await window.__shot('tw5');
T.exitGame(); await wait(300);
return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
