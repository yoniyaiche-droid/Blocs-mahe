// Mode photo dans chaque jeu : cadrage auto (le héros est visible, au centre), visée auto, aperçu après le déclic.
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage(); await p.setRequestInterception(true);
  p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
  p.on('pageerror',e=>console.log('ERREUR',e.message.slice(0,300)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:8767/game_t.html?ez',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; };
  const ids=(process.env.IDS||'mc,race,royale,plat,obby,arena,island,pirates,temple,beast,jungle,eggs,brainrot,build').split(',');
  for(const id of ids){
    await p.evaluate(id=>{ const S=__t.getS(); Object.keys(__t.GAMES).forEach(k=>{ S.tuto[k]=1; }); __t.startGame(id); },id); await wait(1500);
    for(let k=0;k<4;k++){ await p.evaluate(()=>{ const G=__t.getG(); if(G&&G.closePanel&&G.panel) G.closePanel(); const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); }); await wait(700); }
    await wait(id==='race'?4500:2500);
    const op=await p.evaluate(async()=>{ __t.pauseMenu(); await new Promise(r=>setTimeout(r,300)); const it=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>/Mode photo/.test(e.textContent)); if(!it) return 'pas de bouton'; it.click(); return 'ok'; });
    await wait(1600);
    const st=await p.evaluate(()=>{ const cam=__t.getCam(), P=__t.P, v=new THREE.Vector3(P.x,P.y+0.9,P.z).project(cam); const hud=getComputedStyle(document.getElementById('hud')).display;
      return {ui:document.getElementById('phUI')&&document.getElementById('phUI').classList.contains('on'),hud,pause:__t.getPause(),sx:v.x,sy:v.y,front:v.z<1}; });
    ok(op==='ok'&&st.ui&&st.hud==='none'&&st.pause>0, id+' : 🏠 → 📸 Mode photo (jeu en pause, boutons cachés)');
    ok(st.front&&Math.abs(st.sx)<0.45&&Math.abs(st.sy)<0.5, id+' : cadrage auto, le héros est au centre de la photo ('+st.sx.toFixed(2)+', '+st.sy.toFixed(2)+')');
    await p.screenshot({path:'ph_'+id+'.png'});
    // visée auto
    const aim=await p.evaluate(async()=>{ const b=[...document.querySelectorAll('#phUI .ph-pill')].find(e=>/Viser|🎯/.test(e.textContent)); b.click(); await new Promise(r=>setTimeout(r,1500)); const PH=__t.PH; return {tg:PH.tg&&PH.tg.n,n:PH.cands.length,lab:b.textContent}; });
    if(aim.tg){ const vis=await p.evaluate(()=>{ const cam=__t.getCam(), t=__t.PH.tg, P=__t.P, a=new THREE.Vector3(t.x,t.y,t.z).project(cam), m=new THREE.Vector3(P.x,P.y+0.9,P.z).project(cam); return [a.x,a.y,a.z<1,m.x,m.y,m.z<1]; });
      ok(vis[2]&&vis[5]&&Math.abs(vis[0])<0.95&&Math.abs(vis[3])<0.95, id+' : 🎯 vise « '+aim.tg+' » ('+aim.n+' cibles) : lui et le héros sont tous les deux sur la photo'+(process.env.DBG?' '+JSON.stringify(vis.map(v=>typeof v==='number'?+v.toFixed(2):v))+' '+JSON.stringify(await p.evaluate(()=>{ const t=__t.PH.tg, P=__t.P, c=__t.getCam(); return [t.x,t.y,t.z,P.x,P.y,P.z,c.position.x,c.position.y,c.position.z,__t.PH.dist].map(v=>+v.toFixed(1)); })):''));
      await p.screenshot({path:'ph_'+id+'_vise.png'}); }
    else console.log('    ('+id+' : personne à viser)');
    // déclic → aperçu
    await p.evaluate(()=>document.querySelector('#phUI .ph-shot').click()); await wait(900);
    const pv=await p.evaluate(()=>{ const m=document.getElementById('phPrev'), im=m&&m.querySelector('img'); return {on:!!(m&&m.classList.contains('on')),src:im?im.src.slice(0,22):'',btn:m?[...m.querySelectorAll('.ph-b')].map(b=>b.textContent).join(' | '):''}; });
    ok(pv.on&&pv.src.indexOf('data:image/jpeg')===0, id+' : 📸 aperçu de la photo ('+pv.btn+')');
    if(id==='mc'||id==='race') await p.screenshot({path:'ph_'+id+'_apercu.png'});
    await p.evaluate(()=>{ [...document.querySelectorAll('#phPrev .ph-b')].find(b=>/Terminé/.test(b.textContent)).click(); }); await wait(500);
    const end=await p.evaluate(()=>({ui:document.getElementById('phUI').classList.contains('on'),hud:getComputedStyle(document.getElementById('hud')).display,pause:__t.getPause()}));
    ok(!end.ui&&end.hud!=='none'&&end.pause===0, id+' : ✅ Terminé → retour au jeu');
    await p.evaluate(()=>__t.exitGame()); await wait(400);
  }
  // photo prise hors du mode photo (drone, etc.) : vignette, puis aperçu en la touchant
  await p.evaluate(async()=>{ __t.startGame('obby'); await new Promise(r=>setTimeout(r,1200)); const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); });
  await wait(1500); await p.evaluate(()=>{ window.__t.getG(); }); await p.evaluate(()=>{ const s=document.createElement('script'); s.textContent=''; document.body.appendChild(s); });
  const th=await p.evaluate(async()=>{ __t.photoTake('drone'); await new Promise(r=>setTimeout(r,600)); const t=document.getElementById('phThumb'); const on=!!(t&&t.classList.contains('on')); if(t) t.click(); await new Promise(r=>setTimeout(r,400)); const m=document.getElementById('phPrev'); return {on,prev:!!(m&&m.classList.contains('on')),pause:__t.getPause()}; });
  ok(th.on&&th.prev&&th.pause>0,'photo du drone : une vignette 📸 apparaît, la toucher ouvre l\'aperçu (jeu en pause)');
  await p.screenshot({path:'ph_vignette_apercu.png'});
  await p.evaluate(()=>{ [...document.querySelectorAll('#phPrev .ph-b')].find(b=>/Fermer/.test(b.textContent)).click(); }); await wait(300);
  ok(await p.evaluate(()=>__t.getPause()===0),'✅ Fermer : le jeu reprend');
  console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON'); await b.close(); process.exit(fails?1:0);
})();
