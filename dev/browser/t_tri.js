const wait=ms=>new Promise(r=>setTimeout(r,ms)), out=[];
const R=__t.renderer||(__t.getGFX&&__t.getGFX().renderer);
for(const g of ['royale','race','island','plat','arena']){ __t.startGame(g); await wait(1200); for(let k=0;k<3;k++){ const it=[...document.querySelectorAll('#choice.on .ch-it')]; if(!it.length) break; it[0].click(); await wait(600); } await wait(1500);
  const fr=[]; let l=performance.now(); for(let i=0;i<20;i++){ await new Promise(r=>requestAnimationFrame(r)); const n=performance.now(); fr.push(n-l); l=n; } fr.sort((a,b)=>a-b);
  let tri=0; __t.getG().scene.traverse(o=>{ if(o.isMesh&&o.geometry&&o.visible){ const gg=o.geometry; const n=(gg.index?gg.index.count:(gg.attributes.position?gg.attributes.position.count:0))/3; tri+=n*(o.isInstancedMesh?o.count:1); } });
  out.push(g+': '+Math.round(tri/1000)+'k triangles, image '+fr[10].toFixed(0)+' ms'); __t.exitGame(); await wait(300); }
return out.join(' | ');
