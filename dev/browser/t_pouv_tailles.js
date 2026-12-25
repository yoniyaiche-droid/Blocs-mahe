// Boutons des pouvoirs et des ailes : aucune superposition, toutes tailles d'écran, droitier et gaucher.   VP=390x844,… node t_pouv_tailles.js
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const VP=[[390,844,1],[360,640,1],[320,568,1],[844,390,1],[667,375,1],[568,320,1],[820,1180,1],[1280,720,0]].filter(v=>!process.env.VP||process.env.VP.split(',').includes(v[0]+'x'+v[1])); let bad=0;
  for(const touch of [1,0]){ if(!VP.some(v=>v[2]===touch)) continue; const p=await b.newPage(); await p.setRequestInterception(true); p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
    p.on('pageerror',e=>{ bad++; console.log('ERREUR',e.message.slice(0,200)); });
    await p.setViewport({width:touch?390:1280,height:touch?844:720,isMobile:!!touch,hasTouch:!!touch}); await p.goto('http://127.0.0.1:8767/game_min.html',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
    await p.evaluate(()=>{ const S=__t.getS(); S.mc.mode='survival'; S.mc.time='day'; S.mc.ab='never'; __t.startGame('mc'); }); await new Promise(r=>setTimeout(r,1500));
    for(const [w,h,t] of VP){ if(t!==touch) continue; await p.setViewport({width:w,height:h,isMobile:!!touch,hasTouch:!!touch}); await new Promise(r=>setTimeout(r,250));
      for(const st of ['cadeau','sol','palette','ailes','creatif','soleil']) for(const left of touch?[0,1]:[0]){
        const res=await p.evaluate(async(st,left)=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)), G=__t.getG(), S=__t.getS(), P=__t.P; G.closePanel(); document.body.classList.toggle('gau',!!left); document.body.classList.toggle('gauche',!!left); try{ __t.ev&&__t.ev('S.ez.left='+!!left); }catch(e){}
          S.mc.pw=st==='cadeau'?{own:[],sel:'',x:{}}:{own:__t.ev('PWK').slice(),sel:'feu',x:{}}; S.mc.wg={lv:st==='cadeau'?0:1,on:true,c:0,m:0}; G.setMode(st==='creatif'?'creative':'survival'); G.closePanel(); G.setFly(st==='creatif'); __t.keys.delete('Space'); G.pwPal(false);
          if(st==='ailes'){ P.y+=6; P.onGround=false; __t.keys.add('Space'); G.wg.e=1; await wait(900); } else await wait(250); if(st==='soleil'){ G.goSun(); await wait(700); } if(st==='palette') G.pwPal(true); await wait(120);
          const ids=['mcPow','mcPowSel','mcPowPal','mcWgB'].concat(st==='soleil'?['plHud']:[]), out=[], vis=e=>{ for(let q=e;q;q=q.parentElement){ const c=getComputedStyle(q); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<0.05) return false; } const r=e.getBoundingClientRect(); return r.width>4&&r.height>4; };
          const R=e=>e.getBoundingClientRect(), inter=(a,b)=>Math.min(Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
          const oth=[...document.querySelectorAll('#hud button, #hud .ia, #joy, #mcHot, #hud .pill')].filter(e=>vis(e)&&!e.closest('#mcPowPal')); const seen=[];
          for(const id of ids){ const e=document.getElementById(id); if(!e||!vis(e)) continue; seen.push(id); const a=R(e); if(a.left<0||a.top<0||a.right>innerWidth+0.5||a.bottom>innerHeight+0.5) out.push(id+' sort de l\'écran '+[a.left,a.top,a.right,a.bottom].map(Math.round));
            for(const o of oth){ if(o===e||e.contains(o)||o.contains(e)) continue; const n=inter(a,R(o)); const lim=id==='mcPowPal'||o.id==='mcPowPal'?99:(ids.includes(o.id)?6:3); if(n>lim) out.push(id+' × '+(o.id||o.className)+' ('+Math.round(n)+' px)'); } }
          if(st==='ailes'&&!G.wg.op) out.push('ailes pas ouvertes'); if(st==='ailes'&&document.body.classList.contains('touch')&&!vis(document.getElementById('bDown'))) out.push('▼ absent'); __t.keys.delete('Space'); if(st==='soleil'){ if(!vis(document.querySelector('#plHud .plArr'))) out.push('flèche absente'); window.__sh=1; } return {out,seen}; },st,left);
        if(process.env.SHOT) await p.screenshot({path:'pt_'+w+'_'+st+'_'+left+'.png'}); if(st==='soleil') await p.evaluate(()=>__t.getG().leavePlanet(true));
        if(res.out.length){ bad+=res.out.length; console.log(w+'x'+h+' '+st+(left?' gaucher':'')+' : '+[...new Set(res.out)].join(' | ')); } else if(st==='sol'&&!left) console.log(w+'x'+h+' : '+res.seen.join(', ')); } }
    await p.close(); }
  console.log(bad?'PROBLÈMES : '+bad:'TOUT EST OK'); await b.close();
})().catch(e=>{ console.log('ÉCHEC',e.message); process.exit(1); });
