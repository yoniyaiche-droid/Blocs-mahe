/* Coupe des Tirs ⚽ dans Chrome : vrais gestes, captures ft0…ft7 */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const cv=document.getElementById('c'), pe=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:y,button:0,pointerType:'touch',bubbles:true,cancelable:true}));
const W=innerWidth,H=innerHeight, until=async(f,ms)=>{ const t=Date.now(); while(!f()&&Date.now()-t<ms) await wait(30); return f(); };
T.getS().foot={}; T.startGame('foot'); await wait(1200); let G=T.getG(); await window.__shot('ft0');
const it=document.querySelectorAll('#choice.on .ch-it'); ok(it.length>=2,'menu : coupe ou tirs en folie ('+it.length+' choix)'); it[0].click(); await until(()=>G.ph==='aim',3000); await wait(600);
/* un vrai geste : du ballon vers l'étoile */
const swipe=async(tx,ty,n)=>{ pe('pointerdown',W*0.5,H*0.72); for(let i=1;i<=n;i++){ pe('pointermove',W*0.5+(tx-W*0.5)*i/n,H*0.72+(ty-H*0.72)*i/n); await wait(16); } };
await swipe(W*0.66,H*0.4,10); await window.__shot('ft1'); const dots=G.dots.some(d=>d.visible); pe('pointerup',W*0.66,H*0.4); ok(dots,'les pointillés montrent la trajectoire'); ok(G.ph==='shot','le geste lance le tir');
await until(()=>G.b.t>0.35,3000); await window.__shot('ft2'); await until(()=>G.ph==='res',4000); await wait(350); await window.__shot('ft3');
ok(G.me.length===1,'le tir est compté ('+(G.me[0]?'but':'raté')+')');
await until(()=>G.ph==='kready',6000); await wait(500); await window.__shot('ft4'); await until(()=>G.ph==='kshot'&&G.ring.visible&&G.b.t>G.b.T*0.45,6000);
const c=T.getCam(), v=G.ring.position.clone().project(c); pe('pointerdown',(v.x+1)/2*W,(1-v.y)/2*H); pe('pointerup',(v.x+1)/2*W,(1-v.y)/2*H); ok(!!G.kd,'toucher l\'anneau fait plonger'); await wait(200); await window.__shot('ft5');
await until(()=>G.ph==='kres',5000); ok(G.saves===1,'plonger sur l\'anneau arrête le ballon'); await wait(250); await window.__shot('ft6');
/* fin de match rapide */
G.lv=3; G.setTeam(); G.night(); G.me=[1,1,1,1,1]; G.op=[0,0,0,0,0]; T.getS().foot.r=3; G.end(); await wait(1700); await window.__shot('ft7'); ok(T.getS().foot.cups===1&&T.getS().foot.r===0,'finale gagnée : une coupe de plus'); ok(document.getElementById('result').classList.contains('on'),'écran de résultat');
let n=0; G.scene.traverse(o=>{ if(o.isMesh) n++; }); log.push('objets : '+n);
T.exitGame(); return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
