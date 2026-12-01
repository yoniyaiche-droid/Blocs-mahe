const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS();
const choose=async txt=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.querySelector('b')&&e.querySelector('b').textContent.indexOf(txt)>=0); if(!b){ log.push('bouton introuvable: '+txt); return false; } b.click(); await wait(700); return true; };
const hero=async()=>{ const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); await wait(800); };
let G; const drive=()=>{ if(!G||!G.T||!G.car) return; const Tt=G.T, N=Tt.N, c=G.car, la=(c.i+8)%N, ta=Math.atan2(Tt.tx[la],Tt.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.x=Math.max(-0.7,Math.min(0.7,-d*3-c.off*0.05)); };
for(const [lab,key] of [['Volcan','volcan'],['Plage','plage']]){
  T.startGame('race'); await wait(1800); G=T.getG(); await choose('Course'); await choose(lab); await hero(); await wait(4300); G=T.getG();
  const iv=setInterval(drive,30); await wait(5000); await window.__shot('n_'+key); clearInterval(iv); T.joy.x=0; log.push(lab+' : circuit '+G.circ+' place '+G.place()+' chevrons '+(G.chev?G.chev.length:0)); T.exitGame(); await wait(800); }
S.plat.lv=5; T.startGame('plat'); await wait(1800); await choose('Automne'); await wait(2500); await window.__shot('n_plat_automne'); log.push('plat : '+(T.getG().wi)); T.exitGame(); await wait(600);
S.plat.lv=5; T.startGame('plat'); await wait(1800); await choose('Tropicale'); await wait(2500); await window.__shot('n_plat_tropicale'); T.exitGame(); await wait(600);
S.jungle.lv=4; T.startGame('jungle'); await wait(1800); await choose('Canyon'); await hero(); await wait(2500); await window.__shot('n_jungle_canyon'); log.push('jungle : '+T.getG().li); T.exitGame(); await wait(600);
S.jungle.lv=4; T.startGame('jungle'); await wait(1800); await choose('Glacier'); await hero(); await wait(2500); await window.__shot('n_jungle_glacier'); T.exitGame(); await wait(600);
return log.join('\n');
