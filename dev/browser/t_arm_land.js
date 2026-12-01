const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative'; T.startGame('mc'); await wait(2500); const G=T.getG(), P=T.P;
const v=G.addVehicle('car','#e63946',P.x,P.y,P.z,0); G.enterVehicle(v); await wait(900);
const r=id=>{ const e=document.getElementById(id); if(!e) return null; const b=e.getBoundingClientRect(); return b.width?[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]:null; };
const ids=['mcSpec','bAct','bJump','joy','mcHot','hotbar','mcExitV']; const R={}; for(const id of ids) R[id]=r(id);
const hb=document.querySelector('#hud .hot, #mcHot, #hotbar'); if(hb){ const b=hb.getBoundingClientRect(); R.hot=[b.left,b.top,b.right,b.bottom].map(Math.round); }
const ov=(a,b)=>a&&b&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
for(const k in R) if(k!=='mcSpec'&&ov(R.mcSpec,R[k])) log.push('CHEVAUCHE mcSpec / '+k);
log.push(JSON.stringify(R)); await window.__shot('a_land'); G.exitVehicle(true);
return log.join('\n');
