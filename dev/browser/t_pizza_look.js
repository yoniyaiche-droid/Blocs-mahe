/* Pizzeria des Monstres 🍕 dans Chrome : vrais gestes, captures pz0…pz6 */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const until=async(f,ms)=>{ const t=Date.now(); while(!f()&&Date.now()-t<ms) await wait(20); return f(); };
const cv=document.getElementById('c'), pe=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:y,button:0,pointerType:'touch',bubbles:true,cancelable:true}));
const btn=k=>{ const b=document.querySelector('#gx [data-k="'+k+'"]'); if(!b) return false; b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:3,pointerType:'touch'})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3})); return true; };
T.getS().piz={}; T.getS().coins=500; T.startGame('pizza'); await wait(1900); let G=T.getG(); await window.__shot('pz0');
const px=(x,z)=>{ const v=G.pz.position.clone(); v.x+=x; v.z+=z; v.y+=0.12; v.project(T.getCam()); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]; };
document.querySelectorAll('#choice.on .ch-it')[0].click(); await until(()=>G.ph==='prep'&&Math.abs(G.cur.g.position.x)<0.2,6000); await wait(400); await window.__shot('pz1');
const rub=async()=>{ let q=px(-0.8,-0.5); pe('pointerdown',q[0],q[1]); for(let i=0;i<=44;i++){ const z=-0.95+i/44*1.9, x=(i%4<2?-1:1)*0.85; q=px(x,z); pe('pointermove',q[0],q[1]); if(i%8===0) await wait(16); } pe('pointerup',q[0],q[1]); };
btn('t-'+G.o.s); await rub(); ok(G.pct(G.o.s)>0.62,'sauce étalée au doigt ('+Math.round(G.pct(G.o.s)*100)+' %)'); await window.__shot('pz2'); btn('t-fro'); await rub(); ok(G.pct('fro')>0.5,'fromage étalé ('+Math.round(G.pct('fro')*100)+' %)');
let a=0; for(const t of G.o.it){ btn('t-'+t.k); for(let i=0;i<t.n;i++){ a+=2.4; const q=px(Math.cos(a)*(0.3+a*0.03%0.5),Math.sin(a)*(0.3+a*0.03%0.5)); pe('pointerdown',q[0],q[1]); pe('pointerup',q[0],q[1]); await wait(30); } }
await wait(300); ok(G.need().length===0,'commande complète'); await window.__shot('pz3'); btn('oven'); await until(()=>G.ph==='bake',4000); await until(()=>G.cook>0.62,8000); await window.__shot('pz4'); btn('out'); ok(G.ck===1,'cuisson parfaite');
await until(()=>G.ph==='eat'&&G.pt>1.7,6000); await window.__shot('pz5'); ok(G.done[0]===3,'3 cœurs pour une pizza parfaite');
await until(()=>G.ph==='prep',5000); G.i=G.n-1; G.done=[3,3]; G.next(); G.end(); await wait(1000); ok(T.getS().piz.day===2,'jour suivant enregistré'); await window.__shot('pz6');
T.exitGame(); await wait(300); T.getS().piz.day=9; T.getS().piz.up={four:0,sal:0,tip:0,dec:3}; T.startGame('pizza'); await wait(400); G=T.getG(); if(!G.o){ const c=document.querySelectorAll('#choice.on .ch-it'); if(c[0]) c[0].click(); } await until(()=>G.ph==='prep'&&Math.abs(G.cur.g.position.x)<0.2,6000); for(const [i,k] of ['chp','oli','poi','mai','ana','ver','oei','eto'].entries()) G.put(k,Math.cos(i*0.785)*0.62,Math.sin(i*0.785)*0.62); G.paint('crm',0,0); await wait(500); await window.__shot('pz7'); let n=0; G.scene.traverse(o=>{ if(o.isMesh) n++; }); log.push('objets : '+n);
T.exitGame(); return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
