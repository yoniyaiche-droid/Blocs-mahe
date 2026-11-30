// Cas limites du transport BMPeer : mauvais code, coupure du serveur, départ de l'hôte.
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer'); const fs=require('fs');
const MOCK=require('./rtmock.js')(8768);
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; }; const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const mk=async(name,relay)=>{ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:400,height:760,isMobile:true,hasTouch:true});
    await p.evaluateOnNewDocument(r=>{ window.__bmRT='ws://127.0.0.1:8768/realtime/v1/websocket'; if(r) window.__bmNoP2P=true; },relay);
    await p.setRequestInterception(true);
    p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync('/home/claude/browser/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
    p.on('pageerror',e=>console.log('['+name+'] ERREUR',e.message.slice(0,200)));
    await p.goto('http://127.0.0.1:8767/game_t.html',{waitUntil:'load'}); await wait(1200); return p; };
  for(const relay of [false,true]){
    console.log(relay?'— relais':'— direct');
    const H=await mk('hôte',relay), J=await mk('invité',relay), ev=(p,f,...a)=>p.evaluate(f,...a);
    await ev(H,()=>{ __t.getS().name='Mahé'; __t.netOpenPanel(); return __t.netHost(); }); await wait(2200);
    const code=await ev(H,()=>__t.NET.code); ok(/^[A-Z0-9]{5}$/.test(code)&&await ev(H,()=>__t.NET.role)==='host','partie créée : '+code);
    const bad=code==='ZZZZZ'?'YYYYY':'ZZZZZ';
    await ev(J,c=>{ __t.getS().name='Léo'; __t.netOpenPanel(); return __t.netJoin(c); },bad); await wait(11000);
    const e=await ev(J,()=>({role:__t.NET.role,err:__t.NET.err}));
    ok(e.role===null&&/Aucune partie/.test(e.err),'mauvais code : « '+(e.err||'').slice(0,50)+'… »');
    // même code pris deux fois : le 2e hôte choisit un autre code
    const H2=await mk('hôte2',relay);
    await ev(H2,c=>{ window.__e='?'; const p=new __t.BMPeer('blocsmahe-v1-'+c); p.on('error',e=>window.__e=e.type); p.on('open',()=>window.__e='open'); },code); await wait(3000);
    ok(await ev(H2,()=>window.__e)==='unavailable-id','code déjà pris : refusé (l\'hôte en choisit un autre)');
    await ev(J,c=>__t.netJoin(c),code); await wait(relay?3500:4500);
    ok(await ev(J,()=>__t.NET.role)==='guest','bon code : l\'invité entre ('+await ev(J,()=>__t.NET.host&&__t.NET.host.mode)+')');
    // coupure du serveur de connexion
    MOCK.kill(); await wait(4000);
    await ev(J,()=>__t.netSay(2)); await wait(relay?2500:800);
    const feed=await ev(H,()=>document.body.innerText); ok(/Viens ici/.test(feed),'message reçu après la coupure');
    const still=await ev(J,()=>__t.NET.role);
    ok(still==='guest','après coupure du serveur, la partie continue');
    ok(MOCK.stats.conn>=4,'reconnexion automatique au serveur ('+MOCK.stats.conn+' connexions)');
    // l'hôte ferme la page brutalement
    await H.close(); await wait(4000);
    ok(await ev(J,()=>__t.NET.role)===null,'hôte parti : l\'invité est prévenu');
    await J.close(); await H2.close();
  }
  console.log('  serveur : '+JSON.stringify(MOCK.stats)); ok(MOCK.stats.bad===0,'protocole respecté');
  console.log(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK'); await b.close(); MOCK.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log('ÉCHEC',e.stack); process.exit(1); });
