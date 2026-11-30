const wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=__t.getS(); S.mc.cash=3000; S.mc.mode='creative';
__t.startGame('mc'); await wait(1800);
const cr=[...document.querySelectorAll('#mcPanel button')].find(x=>/Créatif/.test(x.textContent)); if(cr) cr.click(); await wait(800);
let G=__t.getG(); const P=__t.P, MSEA=11;
G.openPanel('shop'); await wait(400); await window.__shot('mc4_boutique');
const rowB=[...document.querySelectorAll('#mcPanel .buy')].find(b=>/sous-marin/.test(b.parentNode.textContent)); ok(!!rowB,'drone sous-marin dans la boutique'); if(rowB) rowB.click(); await wait(300);
G.closePanel&&G.closePanel(); await wait(200);
// eau profonde
let spot=null; for(let r=20;r<1500&&!spot;r+=12) for(let a=0;a<48&&!spot;a++){ const x=Math.round(Math.sin(a/48*6.283)*r), z=Math.round(Math.cos(a/48*6.283)*r); if(G.hNew(x,z)<=MSEA-6) spot=[x,z]; }
P.x=spot[0]+0.5; P.z=spot[1]+0.5; P.y=MSEA+4; P.vx=P.vy=P.vz=0; G.setFly&&G.setFly(true); await wait(2500);
G.giveHot(172); G.onAction(); await wait(600);
ok(G.piloting&&G.dr&&G.dr.kind==='sea','le drone sous-marin plonge');
__t.keys.add('ShiftLeft'); await wait(700); __t.keys.delete('ShiftLeft'); await wait(300);
const d=G.dr; let mons=[]; for(let k=0;k<60&&mons.length<3;k++){ const m=G.smSpawn(); if(m) mons.push(m); }
const fx=-Math.sin(__t.cam.yaw), fz=-Math.cos(__t.cam.yaw);
mons.forEach((m,i)=>{ const x=d.x+fx*(7+i*3)+(i-1)*3, z=d.z+fz*(7+i*3); if(G.seaLiq(x,d.y,z)){ m.x=x; m.z=z; m.y=d.y; m.tx=x; m.tz=z; m.ty=d.y; } m.cd=5; });
await wait(900); await window.__shot('mc4_sousmarin');
ok(mons.length>=2,'monstres marins : '+mons.map(m=>m.K.n).join(', '));
const c0=S.mc.cash; const a=document.getElementById('bAct'); a.classList.add('down'); await wait(2500); a.classList.remove('down');
await window.__shot('mc4_tir');
ok(G.projs.length>=0&&(S.mc.cash>c0||mons.some(m=>m.hp<m.K.hp)),'rafale du drone : monstres touchés (pièces '+(S.mc.cash-c0)+')');
document.querySelector('#drUI .drX').click(); await wait(800);
// espace
const rk=G.addVehicle('rocket','#f4f4f4',P.x+3,P.y,P.z,0); G.enterVehicle(rk); rk.air=true; rk.x=0; rk.z=200; rk.y=320; await wait(1500);
const w=document.getElementById('spWarp'); ok(w&&getComputedStyle(w).display!=='none','bouton 🌌 Système solaire');
w.click(); await wait(500); await window.__shot('mc4_menu_systeme');
const pick=async t=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.textContent.indexOf(t)>=0); if(b) b.click(); await wait(2600); };
await pick('Saturne'); await window.__shot('mc4_saturne');
w.click(); await wait(400); await pick('Jupiter'); await window.__shot('mc4_jupiter');
w.click(); await wait(400); await pick('Soleil'); await window.__shot('mc4_soleil');
w.click(); await wait(400); await pick('Vénus'); __t.keys.add('ShiftLeft'); let n=0; while(rk.air&&n<60){ await wait(250); n++; } __t.keys.delete('ShiftLeft'); await wait(800); await window.__shot('mc4_venus');
ok(!rk.air,'posé sur Vénus');
log.push('far='+__t.getG().far);
return log.join('\n');
