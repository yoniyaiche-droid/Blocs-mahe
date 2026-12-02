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
    '--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+__dirname+'/voice.wav','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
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
  const H=await mk('Mahé'), L=await mk('Léo'), Z=await mk('Zoé',667,375);
  const ev=(p,f,...a)=>p.evaluate(f,...a);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; };
  const st=p=>ev(p,()=>{ const V=__t.VC, AC=__t.getAC(); return {on:V.on,mic:!!V.st,sent:V.sent,got:V.got,played:V.played,spk:[...V.spk.keys()],ac:AC&&AC.state,pill:(document.getElementById('netTalk')||{}).textContent,lv:__vmeter()}; });
  const micReady=async p=>{ for(let i=0;i<40;i++){ if(await ev(p,()=>!!__t.VC.st)) return true; await wait(200); } return false; };
  const tap=p=>ev(p,()=>{ const b=document.getElementById('netMic'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7})); });
  await ev(H,()=>{ __t.getS().name='Mahé'; }); await ev(L,()=>{ __t.getS().name='Léo'; }); await ev(Z,()=>{ __t.getS().name='Zoé'; });
  // partie à trois dans le Monde de Blocs
  await ev(H,()=>{ __t.netOpenPanel(); return __t.netHost(); }); await wait(2500);
  const code=await ev(H,()=>__t.NET.code);
  await ev(H,()=>{ __t.netClosePanel(); __t.startGame('mc'); }); await wait(1500);
  await ev(L,c=>{ __t.netOpenPanel(); return __t.netJoin(c); },code); await wait(4500);
  await ev(Z,c=>{ __t.netOpenPanel(); return __t.netJoin(c); },code); await wait(4500);
  const r0=await Promise.all([H,L,Z].map(p=>ev(p,()=>({role:__t.NET.role,n:__t.NET.players.size,g:__t.getG()&&__t.getG().id,mic:getComputedStyle(document.getElementById('netMic')).display}))));
  ok(r0[0].role==='host'&&r0[1].role==='guest'&&r0[2].role==='guest'&&r0.every(r=>r.n===2&&r.g==='mc'),'Mahé, Léo et Zoé sont ensemble dans le Monde de Blocs');
  ok(r0.every(r=>r.mic==='grid'),'le bouton 🎙️ est là chez les trois');
  const m0=await st(L); ok(!m0.on&&!m0.mic,'au départ, le micro est coupé (et pas utilisé)');
  await ev(H,()=>{ const G=__t.getG(); if(G.closePanel) G.closePanel(); });
  // rapprocher les joueurs pour voir les avatars
  const hp=await ev(H,()=>[__t.P.x,__t.P.y,__t.P.z,__t.cam.yaw]);
  for(const [p,dx] of [[L,1.6],[Z,-1.6]]) await ev(p,(h,dx)=>{ const P=__t.P, G=__t.getG(); G.closePanel&&G.closePanel(); P.x=h[0]+2.6*Math.cos(h[3])*0-2.4*Math.sin(h[3])+dx*Math.cos(h[3]); P.z=h[2]-2.4*Math.cos(h[3])-dx*Math.sin(h[3]); P.y=h[1]+0.3; },hp,dx);
  // 1. Léo touche 🎙️ (micro allumé) et parle
  await tap(L); await micReady(L); await wait(RT==='relay'?3500:1800);
  if(process.env.DBG) for(let i=0;i<12;i++){ await wait(500); console.log('  dbg',(await st(L)).sent,(await st(H)).got,(await st(Z)).got,(await st(Z)).played,await ev(Z,()=>[__t.VC.drop,__t.VC.under,+([...__t.VC.peers.values()].map(p=>p.lead)[0]||0).toFixed(2)])); }
  if(0) console.log('DBG',JSON.stringify(await ev(L,()=>{ const V=__t.VC, AC=__t.getAC(); return {on:V.on,busy:V.busy,st:!!V.st,proc:!!V.proc,ac:AC&&AC.state,hid:document.hidden,tr:V.st?V.st.getTracks().map(t=>t.readyState+':'+t.enabled+':'+t.muted):[],lv:V.lv,bn:V.bn}; })));
  for(let i=0;i<20;i++){ const a=await st(H), c=await st(Z); if(a.lv>0.02&&c.lv>0.02) break; await wait(200); }
  const l1=await st(L), h1=await st(H), z1=await st(Z);
  ok(l1.on&&l1.mic&&l1.sent>=12,'Léo touche 🎙️ : micro allumé, sa voix part ('+l1.sent+' morceaux)');
  ok(h1.got>=12&&h1.played>=h1.got*0.9-1&&h1.lv>0.02,'Mahé entend Léo ('+h1.got+' reçus, '+h1.played+' morceaux joués, volume '+h1.lv.toFixed(3)+')');
  ok(z1.got>=12&&z1.played>=z1.got*0.9-1&&z1.lv>0.02,'Zoé entend Léo aussi, relayé par Mahé ('+z1.got+' reçus, '+z1.played+' morceaux, volume '+z1.lv.toFixed(3)+')');
  ok(h1.spk.includes('p1')&&/Léo/.test(h1.pill)&&/Léo/.test(z1.pill),'on voit qui parle : « '+h1.pill+' »');
  ok(l1.got===0,'Léo ne s\'entend pas lui-même');
  const wk=await ev(H,()=>{ const ps=[...__t.VC.peers.values()]; return {n:ps.length,wk:ps.every(p=>!!p.wk),st:ps.map(p=>p.st)}; });
  ok(wk.n>=1&&wk.wk,'la voix est lue en continu par le fil audio (file : '+JSON.stringify(wk.st.map(x=>x&&{file_ms:Math.round(x.tgt/16),coupures:x.under}))+')');
  const tag=await ev(H,()=>{ const p=__t.NET.players.get('p1'); return !!(p&&p.A&&p.A.vtag&&p.A.vtag.visible); });
  ok(tag,'🔊 au-dessus de la tête de Léo chez Mahé');
  await H.bringToFront(); await wait(300); await ev(H,()=>__shot('v1_hote_entend_leo'));
  await L.bringToFront(); await ev(L,()=>__shot('v2_leo_micro'));
  // 2. Léo retouche 🎙️ : coupé
  await tap(L); await wait(600); const a=(await st(L)).sent; await wait(1500); const l2=await st(L);
  ok(!l2.on&&l2.sent===a,'Léo retouche 🎙️ : micro coupé, plus rien ne part');
  await wait(800); const h2=await st(H); ok(!h2.spk.includes('p1')&&!h2.pill,'l\'indicateur « 🔊 Léo » s\'éteint');
  // 3. Zoé garde appuyé (talkie-walkie)
  await Z.bringToFront();
  const z0=await ev(Z,async()=>{ const b=document.getElementById('netMic'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:8})); await new Promise(r=>setTimeout(r,700)); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:8})); return __t.VC.on; });
  await micReady(Z); ok(z0&&(await st(Z)).on,'la 1re fois, le micro met un moment à s\'ouvrir : il reste allumé même si Zoé a lâché');
  await tap(Z); await wait(400); ok(!(await st(Z)).on,'Zoé touche 🎙️ : coupé');
  const zs=(await st(Z)).sent, hg=(await st(H)).got;
  const zr=ev(Z,async()=>{ const b=document.getElementById('netMic'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9})); await new Promise(r=>setTimeout(r,1800)); const mid=__t.VC.on; await __shot('v3_zoe_talkie'); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9})); return mid; });
  const mid=await zr; await wait(RT==='relay'?3000:600); const z3=await st(Z), h3=await st(H), l3=await st(L);
  ok(mid&&!z3.on,'Zoé garde 🎙️ appuyé : elle parle, puis le micro se coupe quand elle lâche');
  ok(z3.sent-zs>=10&&h3.got-hg>=8&&l3.played>=8,'Mahé et Léo entendent Zoé pendant qu\'elle appuie ('+[z3.sent-zs,h3.got-hg,l3.played]+')');
  // 4. Mahé coupe le son des copains (fenêtre 👥)
  await ev(H,()=>{ __t.netOpenPanel(); const btn=[...document.querySelectorAll('#netPanel .net-btn')].find(b=>/J'entends/.test(b.textContent)); if(btn) btn.click(); });
  const lk=await ev(H,()=>[...document.querySelectorAll('#netPanel .vc-box .net-small')].map(e=>e.textContent).join(' '));
  ok(/Connexion/.test(lk),'la fenêtre 👥 dit le type de connexion : « '+(lk.match(/(📶|🌐|⏳)[^:.]*/)||[''])[0]+' »');
  await wait(200); await H.bringToFront(); await ev(H,()=>{ const b=document.querySelector('#netPanel .mcp-b'); if(b) b.scrollTop=9999; }); await wait(200); await ev(H,()=>__shot('v4_fenetre_hote'));
  const hp4=(await st(H)).played, zp4=(await st(Z)).played;
  await tap(L); await wait(RT==='relay'?3500:1800); const h4=await st(H), z4=await st(Z);
  ok(h4.played===hp4&&h4.got>h3.got,'🔇 Mahé n\'entend plus (mais transmet toujours à Zoé)');
  ok(z4.played>zp4+8,'Zoé entend toujours Léo');
  await tap(L);
  await ev(H,()=>{ const btn=[...document.querySelectorAll('#netPanel .net-btn')].find(b=>/n'entends plus/.test(b.textContent)); if(btn) btn.click(); });
  // 5. Mahé allume son micro depuis la fenêtre 👥
  const lp5=(await st(L)).played;
  await ev(H,()=>{ const btn=[...document.querySelectorAll('#netPanel .net-btn')].find(b=>/Allumer mon micro/.test(b.textContent)); if(btn) btn.click(); }); await micReady(H); await wait(RT==='relay'?4000:1800);
  const h5=await st(H), l5=await st(L), z5=await st(Z);
  const lab=await ev(H,()=>[...document.querySelectorAll('#netPanel .net-btn')].map(b=>b.textContent).join(' | '));
  ok(h5.on&&/Couper mon micro/.test(lab),'Mahé allume son micro depuis la fenêtre 👥 (bouton « 🔴 Couper mon micro »)');
  ok(l5.played>lp5+8&&l5.spk.includes('h')&&z5.spk.includes('h'),'Léo et Zoé entendent Mahé ('+(l5.played-lp5)+' morceaux, '+JSON.stringify([h5.sent,l5.spk,z5.spk])+')');
  await ev(H,()=>{ const btn=[...document.querySelectorAll('#netPanel .net-btn')].find(b=>/Couper mon micro/.test(b.textContent)); if(btn) btn.click(); __t.netClosePanel(); });
  // 6. appli en arrière-plan → micro rendu
  await tap(Z); await wait(800);
  const z6=await ev(Z,async()=>{ const a=__t.VC.on; Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r=>setTimeout(r,300)); const r={a,on:__t.VC.on,mic:!!__t.VC.st};
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); return r; });
  ok(z6.a&&!z6.on&&!z6.mic,'si Zoé quitte l\'appli, son micro se coupe tout de suite');
  // 7. micro refusé
  const z7=await ev(Z,async()=>{ __t.VC.st&&null; const md=navigator.mediaDevices, g=md.getUserMedia; md.getUserMedia=()=>Promise.reject(Object.assign(new Error('non'),{name:'NotAllowedError'}));
    await __t.vcSet(true); const r={on:__t.VC.on,ban:document.getElementById('banner').textContent}; md.getUserMedia=g; return r; });
  ok(!z7.on&&/Micro refusé/.test(z7.ban),'micro refusé : message clair (« '+z7.ban.slice(0,40)+'… »)');
  // 8. Léo quitte la partie : micro rendu, plus de voix
  await tap(L); await wait(500);
  const l8=await ev(L,async()=>{ const a=!!__t.VC.st; __t.netLeave(true); await new Promise(r=>setTimeout(r,400)); return {a,on:__t.VC.on,mic:!!__t.VC.st,b:getComputedStyle(document.getElementById('netMic')).display}; });
  ok(l8.a&&!l8.on&&!l8.mic&&l8.b==='none','Léo quitte la partie : micro rendu, bouton 🎙️ caché');
  // 9. sans partie en ligne
  const l9=await ev(L,async()=>{ await __t.vcSet(true); return {on:__t.VC.on,ban:document.getElementById('banner').textContent}; });
  ok(!l9.on&&/Rejoins une partie/.test(l9.ban),'hors ligne, le micro ne s\'allume pas');
  // images
  const hq=await ev(H,()=>{ const G=__t.getG(); G.closePanel&&G.closePanel(); __t.netClosePanel(); return [__t.P.x,__t.P.y,__t.P.z,__t.cam.yaw]; });
  await ev(Z,h=>{ const P=__t.P; P.x=h[0]+0.6*Math.cos(h[3])-3.2*Math.sin(h[3]); P.z=h[2]-0.6*Math.sin(h[3])-3.2*Math.cos(h[3]); P.y=h[1]+0.2; P.yaw=h[3]; },hq);
  await Z.bringToFront(); await tap(Z); await micReady(Z); await wait(1500); await ev(Z,()=>__shot('v5_zoe_paysage'));
  await H.bringToFront(); await wait(1200); await ev(H,()=>__shot('v6_hote_voit_zoe_parler'));
  const z10=await ev(Z,async()=>{ __t.exitGame(); await new Promise(r=>setTimeout(r,600)); const c=document.querySelector('.netcard'); return {mode:__t.getMode(),on:__t.VC.on,t:c?c.textContent:''}; });
  ok(z10.mode==='menu'&&z10.on&&/micro allumé/.test(z10.t),'à l\'accueil, la carte 👥 rappelle que le micro est allumé');
  await Z.bringToFront(); await ev(Z,()=>__shot('v7_zoe_accueil'));
  console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON');
  await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
