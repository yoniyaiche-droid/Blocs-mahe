const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; T.startGame('mc'); await wait(2500); const G=T.getG(), P=T.P, cam=T.cam;
const u=G.addVehicle('ufo','#9be37a',P.x+3,G.colTop(Math.floor(P.x+3),Math.floor(P.z)),P.z,0); G.enterVehicle(u); await wait(500);
let t0=performance.now(); u.x+=150; while(u.y<330&&performance.now()-t0<30000){ u.vy=34; await wait(50); }
log.push('soucoupe à '+Math.round(u.y)+' m en '+((performance.now()-t0)/1000).toFixed(1)+' s, espace '+(G.spaceK||0).toFixed(2)+', bouton '+(document.getElementById('spWarp')?'oui':'non'));
await wait(800); await window.__shot('f1_soucoupe_espace');
const mars=T.SPACE.find(b=>b.id==='mars'); G.warpTo(mars); await wait(1600); log.push('vers Mars : '+Math.round(Math.hypot(u.x-mars.x,u.z-mars.z))+' m du centre'); await window.__shot('f2_soucoupe_mars');
let k=0; while(u.air&&k<200){ u.vy=-12; await wait(30); k++; } await wait(500); G.exitVehicle(); await wait(900); log.push('posée : '+(!u.air)+' joueur y '+P.y.toFixed(1)+' (Mars '+mars.y+')'); await window.__shot('f3_sur_mars');
return log.join('\n');
