// Aspect du bouton 🎙️ et de « 🔊 Léo » dans chaque jeu (portrait, petit téléphone, paysage).
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const VP=[[390,844],[320,568],[667,375]];
  const p=await b.newPage();
  await p.setRequestInterception(true);
  p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
  p.on('pageerror',e=>console.log('ERREUR',e.message.slice(0,200)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:8767/game_t.html',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
  const ids=await p.evaluate(()=>Object.keys(__t.GAMES));
  console.log(ids.join(' '));
  const out=[];
  for(const [w,h] of VP){ await p.setViewport({width:w,height:h,isMobile:true,hasTouch:true});
    for(const id of ids){
      await p.evaluate(id=>{ __t.startGame(id); const G=__t.getG(); if(G&&G.closePanel) G.closePanel(); },id); await new Promise(r=>setTimeout(r,900));
      await p.evaluate(()=>{ const G=__t.getG(); if(G&&G.closePanel) G.closePanel(); const h=document.getElementById('hud'); h.classList.add('net'); document.getElementById('netMic').classList.add('on'); const t=document.getElementById('netTalk'); t.textContent='🔊 Léo'; t.classList.add('on'); document.querySelectorAll('.modal.on,#result.on').forEach(m=>m.classList.remove('on')); });
      await new Promise(r=>setTimeout(r,400));
      const f='vl_'+w+'_'+id+'.png'; await p.screenshot({path:f}); out.push(f);
      await p.evaluate(()=>{ __t.exitGame(); }); }
  }
  fs.writeFileSync('vl_list.txt',out.join('\n')); await b.close();
})();
