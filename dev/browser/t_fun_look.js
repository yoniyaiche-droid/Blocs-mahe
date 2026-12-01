const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; T.startGame('mc'); await wait(2500); const G=T.getG(), P=T.P, cam=T.cam; G.dayT=0.3;
// stade
const Q=G.stadiumQ(); G.tpTo(Q.x+0.5,undefined,Q.z+0.5+17,'test'); await wait(2500); P.x=Q.x-20; P.z=Q.z+14; P.y=Q.top+14; G.setFly&&G.setFly(true); cam.yaw=Math.PI*0.78; cam.pitch=0.55; await wait(2500);
log.push('stade '+Q.x+','+Q.z+' ballon '+(!!G.ball)); await window.__shot('s1_stade');
G.setFly&&G.setFly(false); P.x=Q.x+0.5+10; P.z=Q.z+0.5; P.y=Q.top+1; P.yaw=Math.PI/2; cam.yaw=-Math.PI/2; cam.pitch=0.25; const b=G.ball; b.x=Q.x+0.5+12; b.z=Q.z+0.5; b.y=Q.top+1.5; b.vx=b.vz=0; await wait(800); P.x=b.x-1.4; P.z=b.z; G.onAction(); await wait(700); await window.__shot('s2_tir'); await wait(1500); log.push('score '+G.score.join('-')); await window.__shot('s3_but');
// hélicoptère
const y=G.colTop(Math.floor(Q.x)+5,Math.floor(Q.z)+10); const h=G.addVehicle('heli','#e63946',Q.x+5,y,Q.z+10,0); G.enterVehicle(h); h.rs=1; h.air=true; h.vy=0; h.y=y+8; cam.yaw=Math.PI*1.2; cam.pitch=0.25; await wait(1500); await window.__shot('s4_helico');
G.exitVehicle(true); await wait(300);
// soucoupes dans l'espace
const u=G.addVehicle('ufo','#c9ced6',P.x+150,220,P.z,0); G.enterVehicle(u); u.air=true; await wait(3500); const a=G.aliens[0]; if(a){ a.x=u.x+7; a.z=u.z-6; a.y=u.y+1.5; a.r=9; } cam.yaw=Math.atan2(u.x-a.x,u.z-a.z); cam.pitch=0.1; await wait(400); log.push('soucoupes '+G.aliens.length); await window.__shot('s5_espace');
G.exitVehicle(true); await wait(300);
// Mars
G.enterPlanet('mars'); await wait(4500); const w=G.aliens.find(x=>x.kind==='walker'); if(w){ w.x=P.x+2; w.z=P.z+3; w.y=G.colTop(Math.floor(w.x),Math.floor(w.z)); } cam.yaw=Math.PI+0.5; cam.pitch=0.2; await wait(900); log.push('martiens '+G.aliens.length); await window.__shot('s6_mars');
G.leavePlanet(true); await wait(800);
G.openPanel('tp'); await wait(500); await window.__shot('s7_tp'); G.closePanel();
return log.join('\n');
