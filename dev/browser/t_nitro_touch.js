// Turbo Bolides : le bouton 🔥 au vrai toucher (écran tactile simulé par Chrome).
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage(); await p.setRequestInterception(true);
  p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
  p.on('pageerror',e=>console.log('ERREUR',e.message.slice(0,200)));
  const VW=+process.env.VW||390, VH=+process.env.VH||844;
  await p.setViewport({width:VW,height:VH,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:8767/game_t.html'+(process.env.Q||''),{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await p.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); const choose=async txt=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.querySelector('b')&&e.querySelector('b').textContent.indexOf(txt)>=0); if(b) b.click(); await wait(600); };
    __t.startGame('race'); await wait(1800); await choose('Course'); await choose('Ville au coucher'); await wait(500); const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); await wait(800); });
  for(let i=0;i<30;i++){ const ph=await p.evaluate(()=>__t.getG().phase); if(ph==='race') break; await wait(300); }
  await wait(1500);
  const info=await p.evaluate(()=>{ const bt=document.getElementById('rcNB'), r=bt.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, top=document.elementFromPoint(cx,cy);
    const chain=[]; let e=top; while(e&&chain.length<6){ chain.push(e.tagName+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ').join('.'):'')); e=e.parentElement; }
    const G=__t.getG(); return {r:[r.left,r.top,r.width,r.height].map(Math.round),cx,cy,top:chain.join(' < '),nitro:G.nitro,phase:G.phase,nitT:G.car.nitT,pe:getComputedStyle(bt).pointerEvents,gxpe:getComputedStyle(document.getElementById('gx')).pointerEvents}; });
  console.log(JSON.stringify(info));
  await p.touchscreen.tap(info.cx,info.cy); await wait(150);
  const after=await p.evaluate(()=>{ const G=__t.getG(); return {nitro:G.nitro,nitT:G.car.nitT,banner:document.getElementById('banner').textContent,toast:document.getElementById('toast').textContent}; });
  console.log('après toucher :',JSON.stringify(after));
  // tenir le doigt sur le joystick en même temps (accélérer) puis toucher 🔥 avec un 2e doigt
  await p.screenshot({path:'nt_race.png'});
  await b.close();
})();
