// Grand Glouton 👹 : captures d'écran (arrivée, il fonce, bouche ouverte, dans le ventre, recraché, réglages).
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.ab='never'; S.mc.abtk=[]; S.mc.mode='creative'; T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel(); const P=T.P; P.fly=false; G.dayT=0.3;
for(let i=0;i<40&&!G.villages.length;i++) await wait(200);
const V=G.villages.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
const dry=(x,z)=>{ const fx=Math.floor(x), fz=Math.floor(z), t=G.colTop(fx,fz), b=G.get(fx,t-1,fz), w=G.get(fx,t,fz); return (b===1||b===2||b===5)&&w!==10?t:null; };
let FLAT=null; { let best=1e9; for(let r=20;r<=70&&best>0;r+=8) for(let k=0;k<24&&best>0;k++){ const a=k/24*Math.PI*2, x=V.x+Math.cos(a)*r, z=V.z+Math.sin(a)*r, g0=dry(x,z); if(g0===null) continue; let bad=0;
    for(let i=-14;i<=14;i+=2) for(let j=-14;j<=14;j+=2){ const g=dry(x+i,z+j); if(g===null||Math.abs(g-g0)>1) bad++; } if(bad<best){ best=bad; FLAT={x,z,bad}; } } }
log.push('(terrain plat : '+FLAT.bad+' défauts)'); P.x=FLAT.x+0.5; P.z=FLAT.z+0.5; await wait(1500);
let cut=0; for(let i=-24;i<=24;i++) for(let j=-24;j<=24;j++){ if(i*i+j*j>576) continue; const x=Math.floor(P.x)+i, z=Math.floor(P.z)+j; for(let y=G.colTop(x,z)-1;y>2;y--){ const b=G.get(x,y,z); if(b===6||b===7){ G.setB(x,y,z,0); cut++; } else if(b) break; } }
log.push('(arbres enlevés pour les photos : '+cut+' blocs)'); P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; await wait(2000);
const look=(x,z,d,p)=>{ T.cam.yaw=Math.atan2(P.x-x,P.z-z); T.cam.pitch=p===undefined?0.12:p; T.cam.dist=d||7; };
// arrivée : la soucoupe le dépose
ok(G.glouStart(true),'le Grand Glouton arrive'); const B=G.boss; B.hp=9999; B.x=P.x-12; B.z=P.z+4; B.y=G.glouGround(B.x,B.z); B.ux=B.x+60; B.uz=B.z; B.uy=B.y+40;
for(let i=0;i<80&&!(B.ph==='drop'&&B.dy<9);i++){ look(B.x,B.z,8,0.02); await wait(100); }
look(B.x,B.z,8,-0.25); await wait(200); await window.__shot('eat1_arrivee'); ok(B.ph==='drop','la soucoupe le descend avec son rayon');
for(let i=0;i<80&&B.ph!=='walk';i++) await wait(100);
// il fonce vers moi
B.cd=99; B.stun=99; B.x=P.x-11; B.z=P.z+1.5; B.yaw=Math.atan2(P.x-B.x,P.z-B.z); for(let i=0;i<12;i++){ look(B.x,B.z,10,-0.12); await wait(100); }
await window.__shot('eat2_il_arrive'); ok(B.ph==='walk','il marche vers moi avec ses petits aliens');
// bouche grande ouverte
B.x=P.x-6.5; B.z=P.z+0.8; B.yaw=Math.atan2(P.x-B.x,P.z-B.z); B.stun=0; B.ph='eat'; B.open=0; B.tg={kind:'me'}; B.cd=0; P.inv=6;
for(let i=0;i<4;i++){ look(B.x,B.z,10,-0.15); await wait(80); } B.ph='eat'; B.open=0.46; B.jw=0.95; await wait(30); const jw0=B.jw;
await window.__shot('eat3_bouche'); ok(jw0>0.6,'il ouvre grand la bouche (mâchoire '+jw0.toFixed(2)+')');
await wait(700);
// dans le ventre
B.ph='walk'; B.cd=0; P.inv=0; B.x=P.x-4; B.z=P.z; for(let i=0;i<60&&!G.eaten;i++) await wait(100);
await wait(800); await window.__shot('eat4_ventre'); ok(!!G.eaten&&getComputedStyle(document.getElementById('eatBelly')).display!=='none','dans le ventre : écran rose, bouton « 🤭 Chatouille-le ! »');
for(let k=0;k<7;k++){ G.bellyTap(); await wait(90); } await window.__shot('eat5_chatouilles');
for(let k=0;k<8;k++){ G.bellyTap(); await wait(60); } await wait(350); look(B.x,B.z,7,0.1); await wait(400);
await window.__shot('eat6_recrache'); ok(!G.eaten&&B.stun>0,'recraché ! il est étourdi');
// de côté, pour bien voir le monstre
B.stun=99; await wait(200); T.cam.yaw=B.yaw+Math.PI*0.62; T.cam.pitch=0.18; T.cam.dist=13; P.x=B.x+Math.sin(B.yaw)*6; P.z=B.z+Math.cos(B.yaw)*6; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; await wait(700);
T.cam.yaw=Math.atan2(P.x-B.x,P.z-B.z)+0.9; T.cam.dist=16; T.cam.pitch=0.05; await wait(400); await window.__shot('eat7_profil');
// réglages
G.openPanel('settings'); await wait(300); const bd2=document.querySelectorAll('#mcPanel > div')[1]; if(bd2) bd2.scrollTop=99999; await wait(300); await window.__shot('eat8_reglages');
ok(/Faire venir le Grand Glouton/.test(document.getElementById('mcPanel').textContent),'réglages : « 👹 Faire venir le Grand Glouton »'); G.closePanel();
return log.join('\n')+(fails?'\nÉCHEC ('+fails+')':'\nTOUT EST BON');
