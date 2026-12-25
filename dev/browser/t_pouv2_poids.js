// Poids des nouveautés du Monde de Blocs : dessins, triangles et calcul par image (Terre, pouvoirs, Soleil)
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[], S=T.getS(); S.mc.mode='survival'; S.mc.time='day'; S.mc.ab='never'; T.startGame('mc'); await wait(2500); const G=T.getG(), R=T.getR(), P=T.P; G.closePanel();
S.mc.pw={own:T.ev('PWK').slice(),sel:'feu',x:{}}; S.mc.cs={own:[],on:'',cl:true,m:0,sun:[]};
const mes=n=>{ R.info.autoReset=false; R.info.reset(); R.render(G.scene,T.getCam()); const c=R.info.render.calls, t=R.info.render.triangles; R.info.autoReset=true; const k=120, t0=performance.now(); for(let i=0;i<k;i++){ G.time+=0.016; G.preStep(0.016); G.update(0.016); } log.push(n+' : '+c+' dessins, '+Math.round(t/1000)+' k triangles, calcul '+((performance.now()-t0)/k).toFixed(2)+' ms'); };
mes('Terre'); S.mc.cs.own=['dino']; S.mc.cs.on='dino'; await wait(300); mes('Terre + costume'); S.mc.cs.on='';
for(const k of ['feu','toxique','glace','soleil']){ S.mc.pw.sel=k; G.pwE=100; G.pwDown(); await wait(900); G.pwE=100; mes(k); G.pwUp(); await wait(200); G.pwFlush(); }
for(const k of ['foudre','plante','espace']){ S.mc.pw.sel=k; G.pwE=100; G.pwCd=0; G.pwCast(k); await wait(200); mes(k); await wait(300); G.pwFlush(); }
G.goSun(); await wait(2500); mes('Soleil'); await wait(1500); P.x+=60; await wait(1500); mes('Soleil, plus loin'); return log.join('\n');
