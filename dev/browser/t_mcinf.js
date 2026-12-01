// Tout ranger + horizon lointain (Terre, planète, espace) dans un vrai Chrome.
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
T.getS().mc.view='normal'; T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel(); await wait(500);
const P=T.P, y=G.colTop(Math.floor(P.x),Math.floor(P.z));
const n0=G.vehicles.length; for(let i=0;i<5;i++) G.addVehicle(i%2?'moto':'car','#3b5bdb',P.x+3+i*2.5,y,P.z+4,0); await wait(900);
const b=document.getElementById('mcStoreAll'); ok(b&&getComputedStyle(b).display!=='none'&&/Tout ranger/.test(b.textContent),'5 véhicules autour : bouton « '+(b&&b.textContent)+' »');
await window.__shot('inf1_bouton'); b.click(); await wait(400);
ok(G.vehicles.length===0&&/rangés/.test(document.getElementById('banner').textContent),'🧰 Tout ranger : '+(n0+5)+' véhicules rangés d\'un coup (« '+document.getElementById('banner').textContent+' »)');
await wait(600); ok(getComputedStyle(b).display==='none','le bouton disparaît');
// depuis les réglages, sans ranger celui où on est
for(let i=0;i<3;i++) G.addVehicle('car','#ff0000',P.x+3+i*2.5,y,P.z+4,0); const mine=G.addVehicle('moto','#00ff00',P.x,y,P.z,0); G.enterVehicle(mine); await wait(300);
G.openPanel('settings'); await wait(300); const sb=[...document.querySelectorAll('#mcPanel .setBtns button')].find(x=>/Tout ranger/.test(x.textContent));
ok(!!sb&&/\(3\)/.test(sb.textContent),'⚙️ Réglages → « 🧰 Tout ranger (3) »'); await window.__shot('inf2_reglages'); if(sb) sb.click(); await wait(300);
ok(G.vehicles.length===1&&G.vehicles[0]===mine&&G.ride===mine,'la moto où je suis reste, les 3 autres sont rangées'); G.closePanel(); G.exitVehicle(true); G.removeVehicle(mine);
// horizon
await wait(1500); ok(G.farMesh&&G.farMesh.visible&&G.farTris>5000,'horizon en blocs ('+Math.round(G.farTris)+' triangles), brouillard jusqu\'à '+G.scene.fog.far+' m, caméra '+T.getCam().far+' m');
const built=[...G.CH.values()].filter(c=>c.mesh).length, masked=G.farData.filter((v,i)=>i%4===0&&v>0).length; ok(masked===built&&built>20,'l\'horizon est caché sur les '+built+' morceaux construits (masque '+masked+')');
G.setViewDist('short'); await wait(400); ok(!G.farMesh.visible&&G.scene.fog.far<60,'« Courte » : pas d\'horizon (pour les petits téléphones)'); G.setViewDist('normal'); await wait(600);
ok(G.farMesh.visible,'« Normale » : l\'horizon revient');
// sur Mars
if(G.enterPlanet){ G.enterPlanet('mars'); await wait(3500); ok(G.farMesh.visible&&G.farC[2]==='mars','sur la Planète Rouge, l\'horizon montre Mars ('+G.farC[2]+')'); await window.__shot('inf3_mars'); }
return log.join('\n')+(fails?'\nÉCHEC ('+fails+')':'\nTOUT EST BON');
