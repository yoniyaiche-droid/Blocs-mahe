const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; T.startGame('mc'); await wait(2500); const G=T.getG(), P=T.P, cam=T.cam;
const PX=Math.floor(P.x), PZ=Math.floor(P.z), PY=30; for(let x=-4;x<=4;x++) for(let z=-6;z<=26;z++){ G.setB(PX+x,PY,PZ+z,45); for(let y=PY+1;y<=PY+6;y++) G.setB(PX+x,y,PZ+z,0); }
for(let x=-3;x<=3;x++) for(let y=1;y<=4;y++) G.setB(PX+x,PY+y,PZ+22,4);
await wait(600); P.x=PX+0.5; P.z=PZ+0.5; P.y=PY+1;
const v=G.addVehicle('car','#e63946',PX+0.5,PY+1,PZ+0.5,0); G.enterVehicle(v); await wait(800);
log.push('voiture : armed='+document.getElementById('hud').classList.contains('armed')+' bAct='+document.getElementById('bAct').textContent+' spec='+document.getElementById('mcSpec').textContent+' visible='+getComputedStyle(document.getElementById('mcSpec')).display);
const a=document.getElementById('bAct'); a.classList.add('down'); await wait(350); await window.__shot('a1_voiture_tir'); a.classList.remove('down');
G.vcd.s=0; G.vSpec(); await wait(260); await window.__shot('a2_voiture_roquette'); await wait(1200); await window.__shot('a3_mur_casse');
G.exitVehicle(true); await wait(500); log.push('à pied : armed='+document.getElementById('hud').classList.contains('armed')+' bAct='+document.getElementById('bAct').textContent);
const m=G.addVehicle('moto','#3b5bdb',PX+2.5,PY+1,PZ+4.5,0); G.enterVehicle(m); await wait(700); a.classList.add('down'); await wait(300); await window.__shot('a4_moto'); a.classList.remove('down'); G.exitVehicle(true); await wait(400);
const p=G.addVehicle('plane','#f4f4f4',PX+0.5,PY+16,PZ-20,0); G.enterVehicle(p); p.air=true; p.spd=16; p.thr=0.8; await wait(900); log.push('avion : spec='+document.getElementById('mcSpec').textContent);
a.classList.add('down'); await wait(300); a.classList.remove('down'); G.vcd.s=0; G.vSpec(); await wait(350); await window.__shot('a5_avion_bombe'); G.exitVehicle(true); await wait(500);
return log.join('\n');
