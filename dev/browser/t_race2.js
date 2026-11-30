const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.coins=3000;
const choose=async txt=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.querySelector('b')&&e.querySelector('b').textContent.indexOf(txt)>=0); if(!b){ log.push('bouton introuvable: '+txt); return false; } b.click(); await wait(600); return true; };
const hero=async()=>{ const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); await wait(800); };
let G;
const drive=()=>{ if(!G||!G.T||!G.car) return; const Tt=G.T, N=Tt.N, c=G.car, la=(c.i+10)%N, ta=Math.atan2(Tt.tx[la],Tt.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.x=Math.max(-1,Math.min(1,-d*2.2-c.off*0.06)); G.btn.drift=Math.abs(Tt.k[la])>0.035&&c.spd>20; };
// menu, garage
T.startGame('race'); await wait(1800); G=T.getG(); await window.__shot('r2_menu');
await choose('Garage'); await wait(300); await window.__shot('r2_garage');
await choose('Bulldozer'); await wait(400); await window.__shot('r2_garage_bulldo');
await choose('Améliorations'); await choose('Carrosserie'); await wait(300); await window.__shot('r2_amelio');
await choose('Retour'); await choose('Retour');
const fr=[]; let last=performance.now(), raf=true; const loop=t=>{ fr.push(t-last); last=t; if(raf) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
for(const [lab,key] of [['Canyon','desert'],['Montagne','neige'],['Ville de nuit','nuit'],['Ville au coucher','ville']]){
  await choose('Course'); await choose(lab); await wait(500); G=T.getG();
  log.push(lab+' : circuit='+G.circ+' phase='+G.phase+' points='+G.T.N+' objets scène='+G.scene.children.length);
  await window.__shot('r2_'+key+'_pilote');
  await hero(); await wait(4200); const iv=setInterval(drive,30); fr.length=0;
  await wait(4000); await window.__shot('r2_'+key+'_course');
  // un tremplin, une boîte
  const rp=G.bon.find(b=>b.k==='ramp'); const Tt=G.T, i=(rp.i-14+Tt.N)%Tt.N, c=G.car; c.i=i; c.x=Tt.px[i]+Tt.nx[i]*rp.o; c.z=Tt.pz[i]+Tt.nz[i]*rp.o; c.y=c.ry=c.prevRy=Tt.py[i]; c.vy=0; c.h=c.vh=Math.atan2(Tt.tx[i],Tt.tz[i]); c.spd=30; G._cp=null;
  clearInterval(iv); const iv2=setInterval(()=>{ const N=Tt.N, la=(c.i+6)%N, ta=Math.atan2(Tt.tx[la],Tt.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.x=Math.max(-1,Math.min(1,-d*2.2-(c.off-rp.o)*0.1)); },30);
  let n=0, maxA=0; while(n<80){ await wait(25); n++; maxA=Math.max(maxA,c.y-c.ry); if(c.air&&c.y-c.ry>1.2) break; } await window.__shot('r2_'+key+'_tremplin');
  clearInterval(iv2); const iv3=setInterval(drive,30);
  const s=fr.slice().sort((a,b)=>a-b), med=s[Math.floor(s.length/2)]||0;
  log.push('  image médiane '+med.toFixed(1)+' ms · saut tremplin '+maxA.toFixed(1)+' m · place '+G.place()+' · accrochages '+G.td);
  if(key==='ville'){ const a=G.ais.find(a=>!a.out); G.takedown(a); await wait(450); await window.__shot('r2_accrochage'); G.item=G.item; c.shield=4; await wait(300); await window.__shot('r2_bouclier'); }
  clearInterval(iv3); T.joy.x=0; G.btn.drift=false;
  G.car.lap=4; G.finish(); await wait(1500);
  if(key==='ville') await window.__shot('r2_resultat');
  document.getElementById('rAgain').click(); await wait(1800); G=T.getG();
}
raf=false;
// contre-la-montre et élimination : HUD
await choose('Contre-la-montre'); await choose('Ville au coucher'); await hero(); await wait(4200); G=T.getG(); await wait(1500); await window.__shot('r2_chrono');
log.push('chrono : ais='+G.ais.length+' hud='+document.getElementById('rcX').textContent);
T.exitGame(); await wait(500); T.startGame('race'); await wait(1500);
await choose('Élimination'); await choose('Ville au coucher'); await hero(); await wait(5500); G=T.getG(); await window.__shot('r2_elim');
log.push('élimination : hud='+document.getElementById('rcX').textContent+' tour='+document.getElementById('rcLap').textContent);
T.exitGame(); await wait(500); T.startGame('race'); await wait(1500);
await choose('Championnat'); await wait(400); await hero(); await wait(4500); G=T.getG(); G.car.lap=4; G.finish(); await wait(1500); await window.__shot('r2_champ1');
log.push('championnat : bouton='+document.getElementById('rAgain').textContent+' titre='+document.getElementById('rTitle').textContent);
document.getElementById('rAgain').click(); await wait(1800); G=T.getG(); log.push('  course 2 : '+G.circ+' '+G.phase);
T.exitGame(); await wait(400);
log.push('mémoire géométries '+(T.renderer?T.renderer.info.memory.geometries:'?'));
return log.join('\n');
