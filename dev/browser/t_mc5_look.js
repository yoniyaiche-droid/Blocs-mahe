const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.mods={}; S.mc.mode='creative';
T.startGame('mc'); await wait(2500); const G=T.getG(); const P=T.P, cam=T.cam;
log.push('premier jeu de l\'accueil : '+document.querySelector('#pane-play .card h3').textContent);
const go=async(x,y,z,yaw,pitch,name,ms)=>{ G.setFly&&G.setFly(true); P.x=x; P.y=y; P.z=z; P.vx=P.vy=P.vz=0; cam.yaw=yaw; if(pitch!==undefined) cam.pitch=pitch; await wait(ms||3500); await window.__shot(name); };
// la voiture rouge près de l'île et la route-pont
const z0=44, x0=G.roadRX(0,z0); await go(x0-12,17,z0-10,Math.PI*0.75,0.35,'m1_pont_ile');
// route sur la terre ferme
let zl=0; for(let z=200;z<1200;z+=7){ const x=G.roadRX(1,z); if(G.hNew(x,z)>13&&G.hNew(x,z)<20){ zl=z; break; } } const xl=G.roadRX(1,zl), yl=G.roadY(xl,zl);
await go(xl+0.5,yl+4,zl-8,Math.PI,0.3,'m2_route'); log.push('route terre : '+xl+','+yl+','+zl);
// aéroport
let ap=null; for(let rx=-4;rx<=4&&!ap;rx++) for(let rz=-4;rz<=4&&!ap;rz++){ const Q=G.regionA(rx,rz); if(Q) ap=Q; }
if(ap){ const [px,py,pz,yw]=ap.plane; await go(px-(ap.ax?14:0),py+9,pz-(ap.ax?0:14)+(ap.ax?16:0),ap.ax?-Math.PI*0.6:Math.PI*0.85,0.35,'m3_aeroport',6000); log.push('aéroport '+ap.x+','+ap.z+' véhicules '+G.vehicles.length);
  await go(ap.x+(ap.ax?0:30),ap.top+22,ap.z+(ap.ax?30:0),ap.ax?Math.PI:-Math.PI/2,0.75,'m4_aeroport_haut',5000); }
// fond de l'océan profond et épave
let w=null; for(let rx=-12;rx<=12&&!w;rx++) for(let rz=-12;rz<=12&&!w;rz++){ const Q=G.regionW(rx,rz); if(Q) w=Q; }
if(w){ await go(w.x+9,w.top+6,w.z+9,Math.PI*1.25,0.45,'m5_epave',6000); log.push('épave '+w.x+','+w.z+' fond '+w.top); }
G.setFly&&G.setFly(false);
return log.join('\n');
