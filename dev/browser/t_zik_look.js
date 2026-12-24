/* Étoiles en Musique 🎵 dans Chrome : un robot joue, captures zk0…zk5 */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const until=async(f,ms)=>{ const t=Date.now(); while(!f()&&Date.now()-t<ms) await wait(20); return f(); };
const press=k=>{ const b=document.querySelector('#gx [data-k="'+k+'"]'); if(!b) return false; b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:3,pointerType:'touch'})); setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3})),60); return true; };
T.getS().zik={}; T.startGame('zik'); await wait(1900); let G=T.getG(); await window.__shot('zk0');
const its=[...document.querySelectorAll('#choice.on .ch-it')]; ok(its.length===4+T.ev('ZK.length'),'menu : piano, concerts, instrument, niveau et '+T.ev('ZK.length')+' musiques'); ok(its.filter(b=>b.classList.contains('lock')).length>4,'des musiques à débloquer');
its[4].click(); await until(()=>G.ph==='play',2000); const n0=G.c.n; ok(document.querySelectorAll('.zkPad button').length===3,'facile : 3 couloirs');
const bot=()=>{ if(T.getG()!==G||G.ph!=='play') return; const v=G.st-G.lat(); for(const n of G.notes) if(!n.done&&!n.auto&&v>n.t-0.05&&v<n.t+0.15) press('l'+n.lane); setTimeout(bot,12); }; bot();
await until(()=>G.st>3.5,9000); await window.__shot('zk1'); ok(G.combo>=4&&G.miss===0,'le robot joue juste ('+G.combo+' à la suite)');
/* pause : la musique reprend au même endroit */
const s0=G.st; T.setPause&&T.setPause(true); await wait(700); const s1=G.st; T.setPause&&T.setPause(false); await wait(120); ok(!T.setPause||G.st-s1<0.5,'la pause ne fait pas sauter la musique');
await until(()=>G.st>8,9000); await window.__shot('zk2'); G.st=G.c.dur-1.2; G.t0=null; for(const n of G.notes) if(n.t<G.st) { if(!n.done&&!n.auto) G.perf++; n.done=1; } G.stp=Math.floor(G.st/(G.c.sp/2)); await until(()=>document.getElementById('result').classList.contains('on'),9000); await wait(500); await window.__shot('zk3'); ok(T.getS().zik.st.lune[0]===5,'5 étoiles enregistrées');
document.getElementById('rAgain')&&document.getElementById('rAgain').click(); await wait(300); T.exitGame(); await wait(300);
T.startGame('zik'); G=T.getG(); await wait(400); if(G.ph!=='menu'){ G.menu(); } G.play('joie',2); await until(()=>G.st>-0.5,6000); G.st=6; G.t0=null; for(const n of G.notes) if(n.t<6) n.done=1; G.stp=30; bot(); await wait(500); await window.__shot('zk4'); ok(G.L===4,'expert : 4 couloirs');
G.piano(); await wait(900); press('rec'); for(const k of [0,2,4,7,4]){ press('p'+k); await wait(130); } await window.__shot('zk5'); press('rec'); ok(T.getS().zik.rec.length===5,'le morceau du piano est enregistré'); press('pl'); await wait(300); ok(!!G.pb,'il se rejoue'); await until(()=>!G.pb,4000); ok(!G.pb,'et s\'arrête tout seul');
T.exitGame(); return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
