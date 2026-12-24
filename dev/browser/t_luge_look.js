/* Luge des Cimes 🛷 dans Chrome : un robot descend, captures lg0…lg5 */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const until=async(f,ms)=>{ const t=Date.now(); while(!f()&&Date.now()-t<ms) await wait(30); return f(); };
T.getS().luge={}; T.ev('LG_GO=-1'); T.startGame('luge'); await wait(1900); let G=T.getG();
/* robot : vise le passage libre le plus proche, saute les troncs */
const bot=()=>{ if(T.getG()!==G||G.over) return; let bad=[], z=G.z; for(const c of G.chunks) for(const it of c.it) if(!it.dead&&it.z<z+0.5&&it.z>z-11){ if(it.r&&it.k!=='log') bad.push(it); if(it.k==='log'&&it.z>z-3.2&&Math.abs(it.u-G.x)<2.3) G.jump(); }
  let best=0, bs=1e9; for(let u=-4.2;u<=4.2;u+=0.3){ let s=Math.abs(u-G.x)*0.25; for(const it of bad) if(Math.abs(it.u-u)<it.r+0.75) s+=60/(1+(z-it.z)); if(s<bs){ bs=s; best=u; } } G.tx=best; setTimeout(bot,40); }; bot();
await window.__shot('lg0'); await until(()=>G.chunks.some(c=>c.it.some(i=>i.k==='ramp'&&!i.dead&&i.z<G.z-6&&i.z>G.z-16)),12000); await window.__shot('lg1');
{ G.jump(10); await wait(420); await window.__shot('lg2'); }
const go=async(d,n)=>{ G.z=-d; G.nx=Math.floor(d/36); for(const c of G.chunks) G.fill(c,G.nx++); G.x=G.tx=0; G.air=0; G.yy=undefined; G.cx=G.cy=undefined; await wait(900); await window.__shot(n); };
G.boost=3; await go(1040,'lg3'); G.shield=1; G.mag=9; await go(1960,'lg4'); await go(2700,'lg5');
ok(G.stage===4,'les paysages changent avec la distance'); let n=0; G.scene.traverse(o=>{ if(o.isMesh) n++; }); log.push('objets : '+n+', dessins : '+T.getR().info.render.calls);
G.hp=1; G.inv=0; G.boost=0; G.shield=0; G.hit(null); await wait(1500); await window.__shot('lg6'); ok(G.over&&T.getS().luge.best>2600,'fin de partie, record '+T.getS().luge.best+' m');
T.exitGame(); return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
