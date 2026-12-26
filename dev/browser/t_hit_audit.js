// (long : 20 jeux × 2 écrans ; à découper avec IDS=foot,luge et VP=390x844)
// Chaque bouton visible de chaque jeu reçoit-il bien le doigt ? (elementFromPoint au centre)
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage(); await p.setRequestInterception(true);
  p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
  p.on('pageerror',e=>console.log('ERREUR',e.message.slice(0,200)));
  const VP=(process.env.VP||'390x844,667x375').split(',').map(s=>s.split('x').map(Number));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:8767/game_t.html',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
  const ids=(process.env.IDS||'').split(',').filter(Boolean); const all=ids.length?ids:await p.evaluate(()=>Object.keys(__t.GAMES));
  await p.evaluate(()=>{ __t.ev('famS().nw=99'); });   // pas de fenêtre « Quoi de neuf ? » pendant l'essai
  let bad=0;
  for(const [w,h] of VP){ await p.setViewport({width:w,height:h,isMobile:true,hasTouch:true});
    for(const id of all){
      await p.evaluate(id=>{ __t.startGame(id); },id); await new Promise(r=>setTimeout(r,1500));
      for(let k=0;k<4;k++){ await p.evaluate(()=>{ __t.ev('famClose()'); /* « Niveau 2 ! » s'ouvre à l'accueil entre deux jeux */ const G=__t.getG(); if(G&&G.closePanel&&G.panel) G.closePanel(); const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); }); await new Promise(r=>setTimeout(r,700)); }
      await new Promise(r=>setTimeout(r,2500));
      const res=await p.evaluate(()=>{ const out=[]; const W=innerWidth, H=innerHeight;
        const els=[...document.querySelectorAll('#hud button, #hud [data-k], #hud .ia')];
        for(const e of els){ const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<0.05) continue; const r=e.getBoundingClientRect(); if(r.width<8||r.height<8) continue;
          let hid=false; for(let q=e;q;q=q.parentElement){ const c=getComputedStyle(q); if(c.display==='none'||c.visibility==='hidden'){ hid=true; break; } } if(hid) continue;
          const cx=r.left+r.width/2, cy=r.top+r.height/2; const nm=(e.id?'#'+e.id:'')+(e.dataset&&e.dataset.k?'[k='+e.dataset.k+']':'')+' «'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,14)+'»';
          if(cx<0||cy<0||cx>W||cy>H){ out.push('HORS ÉCRAN '+nm+' '+[r.left,r.top].map(Math.round)); continue; }
          const t=document.elementFromPoint(cx,cy); if(!t||!(t===e||e.contains(t))){ let d='?'; if(t){ d=t.tagName+(t.id?'#'+t.id:'')+(typeof t.className==='string'&&t.className?'.'+t.className.split(' ')[0]:''); }
            out.push('BLOQUÉ '+nm+' ← '+d); } }
        return out; });
      if(res.length){ bad+=res.length; console.log(w+'x'+h+' '+id+' :\n   '+res.join('\n   ')); } else console.log(w+'x'+h+' '+id+' : ok');
      await p.evaluate(()=>{ __t.exitGame(); }); await new Promise(r=>setTimeout(r,400)); }
  }
  console.log(bad?'PROBLÈMES : '+bad:'TOUS LES BOUTONS RÉPONDENT'); await b.close();
})();
