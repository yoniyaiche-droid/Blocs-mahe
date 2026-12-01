const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; T.startGame('mc'); await wait(2500); const G=T.getG(), P=T.P, cam=T.cam;
G.dayT=0.3;
for(const id of ['moon','mars','ice','venus','mercury','titan']){ G.enterPlanet(id); await wait(400); P.x=30.5; P.z=30.5; P.y=G.colTop(30,30)+0.2; cam.yaw=0.8; cam.pitch=0.12; await wait(2600);
  log.push(id+' : sol '+G.get(30,Math.floor(P.y)-1,30)+' gravité '+G.grav+' bouton '+(document.getElementById('plHud')&&document.getElementById('plHud').style.display)); await window.__shot('p_'+id); G.leavePlanet(true); await wait(800); }
log.push('retour : dim '+G.dim+' bouton '+(document.getElementById('plHud')&&document.getElementById('plHud').style.display));
return log.join('\n');
