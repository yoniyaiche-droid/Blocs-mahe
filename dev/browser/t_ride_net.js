// Voix en direct : 3 « téléphones » (Mahé hôte, Léo, Zoé), faux micro (fichier son).
// RT=p2p / RT=relay : vrai transport BMPeer avec le faux serveur Supabase.
const puppeteer=require('/opt/npm-tools/node_modules/puppeteer');
const fs=require('fs');
const URL='http://127.0.0.1:8767/game_t.html';
// faux micro : 12 s de « voix » de synthèse (créé au premier lancement)
if(!fs.existsSync(__dirname+'/voice.wav')){ const sr=48000, n=sr*12, b=Buffer.alloc(44+n*2); let sd=3; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647-0.5);
  b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++){ const t=i/sr, env=0.55+0.45*Math.sin(t*5.3), v=env*(0.5*Math.sin(2*Math.PI*(200+70*Math.sin(t*2.1))*t)+0.2*Math.sin(2*Math.PI*650*t)+0.08*Math.sin(2*Math.PI*1800*t))+0.01*rnd(); b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*20000),44+i*2); }
  fs.writeFileSync(__dirname+'/voice.wav',b); }
const FAKE=fs.readFileSync(__dirname+'/run2.js','utf8').split('const FAKE=`')[1].split('`;')[0];
(async()=>{
  const RT=process.env.RT||''; if(RT){ require('./rtmock.js')(8768); console.log('transport réel BMPeer ('+RT+')'); }
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
    '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
  const reg={};
  const mk=async(name,vw,vh)=>{
    const ctx=await b.createBrowserContext(); const p=await ctx.newPage();
    await p.setViewport({width:vw||400,height:vh||760,isMobile:true,hasTouch:true});
    await p.exposeFunction('__fpPost',async m=>{
      if(m.k==='reg'){ if(reg[m.id]) return false; reg[m.id]=p; return true; }
      if(m.k==='unreg'){ if(reg[m.id]===p) delete reg[m.id]; return true; }
      const t=reg[m.to]; if(!t) return false; t.evaluate(x=>window.__fpRecv&&window.__fpRecv(x),m).catch(()=>{}); return true; });
    await p.exposeFunction('__shot',async n=>{ await p.screenshot({path:n+'.png'}); return 1; });
    if(RT) await p.evaluateOnNewDocument(r=>{ window.__bmRT='ws://127.0.0.1:8768/realtime/v1/websocket'; if(r==='relay') window.__bmNoP2P=true; },RT); else await p.evaluateOnNewDocument(FAKE);
    await p.evaluateOnNewDocument(()=>{ window.__vmeter=()=>{ const AC=__t.getAC(), VC=__t.VC; if(!AC||!VC.out) return -1;
      if(!window.__an||window.__anOut!==VC.out){ window.__an=AC.createAnalyser(); window.__an.fftSize=2048; VC.out.connect(window.__an); window.__anOut=VC.out; window.__mx=0;
        clearInterval(window.__iv); window.__iv=setInterval(()=>{ const d=new Float32Array(2048); window.__an.getFloatTimeDomainData(d); let e=0; for(const v of d) e+=v*v; window.__mx=Math.max(window.__mx,Math.sqrt(e/2048)); },40); }
      return window.__mx; }; setInterval(()=>{ try{ if(window.__t) window.__vmeter(); }catch(e){} },60); });
    await p.setRequestInterception(true);
    p.on('request',r=>{ const u=r.url(); if(u.includes('three.min.js')) r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/three.min.js')}); else if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')) r.continue(); else r.abort(); });
    const seen=new Map();
    p.on('pageerror',e=>{ const k=e.message, n=(seen.get(k)||0)+1; seen.set(k,n); if(n<=2) console.log('['+name+'] ERREUR PAGE',(e.stack||e.message).split('\n').slice(0,4).join(' | ').slice(0,500)); });
    p.on('console',m=>{ if(m.type()==='error'||m.type()==='warning') console.log('['+name+'] console',m.text().slice(0,200)); });
    await p.goto(URL,{waitUntil:'load'}); await new Promise(r=>setTimeout(r,1500));
    return p;
  };

  const H=await mk('Mahé'), L=await mk('Léo'), Z=await mk('Zoé');
  const ev=(p,f,...a)=>p.evaluate(f,...a);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const gwait=async(p,sec)=>{ const t0=await ev(p,()=>__t.getG().time); for(let i=0;i<200;i++){ await wait(150); if(await ev(p,()=>__t.getG().time)-t0>=sec) return; } };
  let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; };
  await ev(H,()=>{ __t.getS().name='Mahé'; }); await ev(L,()=>{ __t.getS().name='Léo'; }); await ev(Z,()=>{ __t.getS().name='Zoé'; });
  await ev(H,()=>{ __t.netOpenPanel(); return __t.netHost(); }); await wait(2500);
  const code=await ev(H,()=>__t.NET.code);
  await ev(H,()=>{ __t.netClosePanel(); __t.startGame('mc'); }); await wait(1500);
  await ev(L,c=>{ __t.netOpenPanel(); return __t.netJoin(c); },code); await wait(4500);
  await ev(Z,c=>{ __t.netOpenPanel(); return __t.netJoin(c); },code); await wait(4500);
  for(const p of [H,L,Z]) await ev(p,()=>{ const G=__t.getG(); if(G.closePanel) G.closePanel(); __t.netClosePanel(); window.__fr=0; (function f(){ window.__fr++; requestAnimationFrame(f); })(); });
  await wait(2000); console.log('  images/s :',(await Promise.all([H,L,Z].map(p=>ev(p,()=>window.__fr/2)))).join(' / '));
  const r0=await Promise.all([H,L,Z].map(p=>ev(p,()=>({role:__t.NET.role,n:__t.NET.players.size,g:__t.getG()&&__t.getG().id}))));
  ok(r0.every(r=>r.n===2&&r.g==='mc'),'Mahé, Léo et Zoé sont dans le même Monde de Blocs');
  // Léo monte dans une voiture, sur une dalle plate
  const base=await ev(L,()=>{ const G=__t.getG(), P=__t.P; const X=Math.floor(P.x), Z=Math.floor(P.z), Y=Math.max(20,G.colTop(X,Z)); 
    for(let x=-12;x<=12;x++) for(let z=-12;z<=40;z++){ G.setB(X+x,Y-1,Z+z,4); for(let y=Y;y<=Y+5;y++) G.setB(X+x,y,Z+z,0); }
    P.x=X+0.5; P.z=Z+0.5; P.y=Y; const v=G.addVehicle('car','#3b5bdb',X+0.5,Y,Z+0.5,0); G.enterVehicle(v); return [X,Y,Z]; });
  await wait(1200);
  // Mahé et Zoé viennent à côté
  await ev(H,b=>{ const P=__t.P; P.x=b[0]+3.2; P.z=b[2]-1; P.y=b[1]+0.2; },base); await ev(Z,b=>{ const P=__t.P; P.x=b[0]-3.5; P.z=b[2]+4; P.y=b[1]+0.2; },base); await wait(1500);
  const bb=await ev(H,()=>{ const b=document.getElementById('mcBoard'); return {d:getComputedStyle(b).display,t:b.textContent}; });
  ok(bb.d!=='none'&&/Monter avec Léo/.test(bb.t),'près de la voiture de Léo, Mahé voit « '+bb.t+' »');
  await H.bringToFront(); await ev(H,()=>__shot('rd0_bouton_monter'));
  await ev(H,()=>document.getElementById('mcBoard').click()); await wait(900);
  const h1=await ev(H,()=>({pass:__t.getG().pass&&__t.getG().pass.id,ban:document.getElementById('banner').textContent,exit:getComputedStyle(document.getElementById('mcExitV')).display}));
  const lb=await ev(L,()=>document.getElementById('banner').textContent);
  ok(h1.pass&&/montes avec Léo/.test(h1.ban)&&h1.exit!=='none','Mahé monte avec Léo (« '+h1.ban+' »), bouton 🚪 Descendre');
  ok(/Mahé monte avec toi/.test(lb),'Léo est prévenu : « '+lb+' »');
  // Léo roule : Mahé suit
  await ev(L,()=>{ __t.joy.y=1; }); await gwait(L,2); await ev(L,()=>{ __t.joy.y=0; }); await gwait(L,0.8); await gwait(H,0.6);
  const lv=await ev(L,()=>{ const v=__t.getG().ride; return [v.x,v.y,v.z,v.yaw]; });
  const hp=await ev(H,()=>[__t.P.x,__t.P.y,__t.P.z]);
  ok(Math.hypot(hp[0]-lv[0],hp[2]-lv[2])<2.5&&Math.abs(lv[2]-base[2])>8,'Léo roule '+(lv[2]-base[2]).toFixed(0)+' m : Mahé reste assise derrière lui ('+Math.hypot(hp[0]-lv[0],hp[2]-lv[2]).toFixed(1)+' m)');
  const zs=await ev(Z,()=>{ const h=__t.NET.players.get('h'), l=__t.NET.players.get('p1'); return {sit:!!(h&&h.A&&h.A.sit),hp:h&&h.A&&[h.A.root.position.x,h.A.root.position.z],vp:l&&l.vp&&[l.vp.x,l.vp.z]}; });
  ok(zs.sit&&zs.hp&&zs.vp&&Math.hypot(zs.hp[0]-zs.vp[0],zs.hp[1]-zs.vp[1])<2.5,'Zoé voit Mahé assise dans la voiture de Léo');
  await H.bringToFront(); await wait(300); await ev(H,()=>__shot('rd1_passagere'));
  const lv2=await ev(L,()=>{ const v=__t.getG().ride, P=__t.P, h=__t.NET.players.get('h'), c=Math.cos(v.yaw), s=Math.sin(v.yaw), loc=(x,z)=>(x-v.x)*c-(z-v.z)*s;
    return {me:loc(P.x,P.z),her:h&&h.A?loc(h.A.root.position.x,h.A.root.position.z):null,gh:!!(h&&h.A&&h.A._gh)}; });
  ok(lv2.her!==null&&Math.abs(lv2.me-0.36)<0.08&&Math.abs(lv2.her+0.36)<0.15&&!lv2.gh,'dans la voiture, Mahé est assise À CÔTÉ de Léo (côtés '+lv2.me.toFixed(2)+' / '+(lv2.her===null?'?':lv2.her.toFixed(2))+') : elle ne lui cache plus la route');
  await L.bringToFront(); await ev(L,()=>{ __t.cam.yaw=__t.getG().ride.yaw+Math.PI; }); await wait(1200); await ev(L,()=>__shot('rd1b_conducteur'));
  await ev(Z,b=>{ const P=__t.P, l=__t.NET.players.get('p1'); if(l&&l.vp){ P.x=l.vp.x-5; P.z=l.vp.z+2; P.y=b[1]+0.2; } __t.cam.yaw=-Math.PI/2+0.3; },base); await Z.bringToFront(); await wait(1500); await ev(Z,()=>__shot('rd2_zoe_voit'));
  // Mahé tire
  const sh=await ev(H,()=>{ const G=__t.getG(), n0=G.projs?G.projs.length:0; G.onAction(); return [n0,G.projs?G.projs.length:0]; });
  ok(sh[1]>sh[0],'⚔️ : Mahé tire depuis la voiture ('+sh[0]+' → '+sh[1]+' tirs)');
  // Léo descend : Mahé aussi
  await ev(L,()=>__t.getG().exitVehicle(true)); await gwait(L,0.5); await gwait(H,1.6);
  const h2=await ev(H,()=>({pass:__t.getG().pass,frozen:__t.getG().frozen,ban:document.getElementById('banner').textContent}));
  ok(!h2.pass&&!h2.frozen,'Léo descend : Mahé descend aussi (« '+h2.ban+' »)');
  // l'avion : Zoé monte, Léo décolle
  await ev(L,b=>{ const G=__t.getG(), P=__t.P; P.x=b[0]+0.5; P.z=b[2]+0.5; P.y=b[1]; const v=G.addVehicle('plane','#f4f4f4',b[0]+0.5,b[1],b[2]-6,0); G.enterVehicle(v); },base); await wait(1200);
  await ev(Z,b=>{ const P=__t.P; P.x=b[0]+3; P.z=b[2]-7; P.y=b[1]+0.2; },base); for(let i=0;i<30;i++){ await gwait(Z,0.25); if(await ev(Z,()=>getComputedStyle(document.getElementById('mcBoard')).display!=='none')) break; }
  const zb=await ev(Z,()=>{ const b=document.getElementById('mcBoard'); if(getComputedStyle(b).display!=='none') b.click(); return !!__t.getG().pass; });
  ok(zb,'Zoé monte dans l\'avion de Léo');
  await ev(L,()=>{ __t.joy.y=1; }); await gwait(L,1.0); await ev(L,()=>{ __t.getS(); const G=__t.getG(); G.ride.spd=Math.max(G.ride.spd,12); __t.keys.add('Space'); }); await gwait(L,1.8);
  await ev(L,()=>{ __t.keys.delete('Space'); __t.joy.y=0; }); await gwait(L,0.4); await gwait(Z,0.8);
  const la=await ev(L,()=>{ const v=__t.getG().ride; return {air:v.air,y:v.y}; }), zy=await ev(Z,()=>[__t.P.y,!!__t.getG().pass]);
  ok(la.air&&zy[1]&&zy[0]>base[1]+3&&Math.abs(zy[0]-la.y)<3,'Léo décolle : Zoé vole avec lui (avion à '+(la.y-base[1]).toFixed(1)+' m, Zoé à '+(zy[0]-base[1]).toFixed(1)+' m)');
  await Z.bringToFront(); await wait(300); await ev(Z,()=>__shot('rd3_avion'));
  const zg=await ev(L,()=>{ const z=__t.NET.players.get('p2'); return !!(z&&z.A&&z.A._gh); });
  ok(zg,'dans l\'avion, Léo (le pilote) voit Zoé en transparence derrière lui : elle ne lui bouche pas la vue');
  await L.bringToFront(); await wait(1200); await ev(L,()=>__shot('rd3b_pilote'));
  // Zoé descend avec 🚪 (en créatif, elle vole)
  await ev(Z,()=>document.getElementById('mcExitV').click()); await wait(500);
  ok(await ev(Z,()=>!__t.getG().pass&&!__t.getG().frozen),'Zoé touche 🚪 : elle descend');
  console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON');
  await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
