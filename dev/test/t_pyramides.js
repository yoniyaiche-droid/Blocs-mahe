// Toutes les pyramides proches de l'île sont entières (avant, le stade pouvait en écraser une) : node t_pyramides.js <graine de départ> <nombre>, ~7 s par graine
const {T,P,S,frames}=require('./base.js'); const lo=+(process.argv[2]||0), n=+(process.argv[3]||6); let tot=0,bad=0;
S.mc.mode='creative'; S.tuto.mc=1; T.startGame('mc'); const G=T.getG(); frames(2); 
for(let s=lo;s<lo+n;s++){ G.seed=(s*7919393+12345)%1e9|0; G.stQ=undefined; if(G.acache) G.acache.clear(); for(const k of ['CH','pcache','vcache','rcache','hc','tcache']) if(G[k]&&G[k].clear) G[k].clear(); G.lc=null; for(const k in G) if(G[k] instanceof Map&&k!=='CH'&&/cache/i.test(k)) G[k].clear();
  const L=[]; for(let rx=-5;rx<=5;rx++) for(let rz=-5;rz<=5;rz++){ const Q=G.regionP(rx,rz); if(Q&&!L.includes(Q)) L.push(Q); }
  for(const Q of L){ let c=0; for(let a=-9;a<=9;a++) for(let b=-9;b<=9;b++) for(let y=Q.top+1;y<=Q.top+9;y++){ const v=G.get(Q.x+a,y,Q.z+b); if(v===33||v===34) c++; } tot++; if(c<700){ bad++; const h={}; for(let a=-9;a<=9;a++) for(let b=-9;b<=9;b++) for(let y=Q.top+1;y<=Q.top+9;y++){ const v=G.get(Q.x+a,y,Q.z+b); h[v]=(h[v]||0)+1; } console.log('graine',s,'pyramide',Q.x,Q.z,Q.top,'grès',c,JSON.stringify(h)); } } G.CH.clear(); G.lc=null; }
console.log('pyramides',tot,'abîmées',bad);
console.log(bad?'ÉCHECS : '+bad:'TOUT EST OK'); process.exit(bad?1:0);
