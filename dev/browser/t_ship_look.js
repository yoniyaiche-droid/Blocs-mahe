const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.ab='never'; S.mc.abtk=[['0,0','Lucie',1],['0,0','Hugo',3],['0,0','Léna',2]]; T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel();
G.shipEnter('visit'); await wait(3000); await window.__shot('sh1_jeu');
const s=G.ship; log.push('enfants du groupe : '+s.g.children.length+', gardes '+s.guards.length+', bulles '+s.cages.length+', P '+[T.P.x-s.cx,T.P.y,T.P.z-s.cz].map(v=>v.toFixed(1)));
T.cam.yaw=Math.PI/2; T.cam.pitch=0.3; T.cam.dist=6; T.P.x=s.cx+4; T.P.z=s.cz+4; await wait(900); await window.__shot('sh2_interieur');
T.cam.yaw=0; T.cam.pitch=0.9; T.cam.dist=18; T.P.x=s.cx; T.P.z=s.cz-2; await wait(900); await window.__shot('sh3_dessus');
return log.join('\n');
