const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel(); G.setFly&&G.setFly(true);
const P=T.P; P.x+=40; P.z+=120; P.y=34; T.cam.pitch=0.02; T.cam.dist=4; T.cam.yaw=Math.PI*0.25; await wait(3500);
document.getElementById('hud').style.visibility='hidden'; if(window.PA) 0;
G.setViewDist('normal'); await wait(3000); await window.__shot('fh_normale');
G.setViewDist('far'); await wait(3500); await window.__shot('fh_loin');
G.setViewDist('short'); await wait(2500); await window.__shot('fh_courte');
return 'ok';
