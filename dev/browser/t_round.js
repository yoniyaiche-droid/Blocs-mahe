const wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const pickAll=async()=>{ for(let k=0;k<4;k++){ const it=[...document.querySelectorAll('#choice.on .ch-it')].filter(e=>!e.classList.contains('lock')); if(!it.length) break; it[0].click(); await wait(700); } };
await window.__shot('rd_menu');
const list=(window.__GL||['plat','obby','royale','arena','brainrot','eggs','beast','island','pirates','temple','jungle','mc']);
for(const g of list){
  __t.startGame(g); await wait(1300); await pickAll(); await wait(1800);
  if(g==='mc'){ const cr=[...document.querySelectorAll('#mcPanel button')].find(x=>/Créatif/.test(x.textContent)); if(cr) cr.click(); await wait(1200); }
  __t.cam.pitch=0.22; __t.cam.dist=5.5; await wait(600);
  await window.__shot('rd_'+g);
  const P=__t.getPA&&__t.getPA(); log.push(g+' ok');
  __t.exitGame(); await wait(300);
}
return log.join(' · ');
