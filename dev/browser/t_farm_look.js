// Cannes à sucre, machine à jus, imprimante 3D, dragon rouge : captures d'écran.
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.ab='never'; S.mc.mode='creative'; delete S.mc.drg; S.mc.prt=[]; T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel(); const P=T.P; P.fly=false; G.dayT=0.3;
const look=(x,z,d,p)=>{ T.cam.yaw=Math.atan2(P.x-x,P.z-z); T.cam.pitch=p===undefined?0.15:p; T.cam.dist=d||7; };
// 1. cannes au bord de l'eau
let best=null; { const pcx=Math.floor(P.x)>>4, pcz=Math.floor(P.z)>>4; for(let i=-5;i<=5;i++) for(let j=-5;j<=5;j++){ const c=G.chunk(pcx+i,pcz+j), W=c.W; for(let y=2;y<38;y++) for(let z=2;z<14;z++) for(let x=2;x<14;x++){ const k=(y*16+z)*16+x; if(W[k]!==56||W[k-256]===56) continue; let h=0; while(W[k+256*h]===56) h++; let n=0; for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) if(W[k+b*16+a]===56) n++; const sc=n*2+h; if(!best||sc>best.sc) best={x:c.cx*16+x,y,z:c.cz*16+z,sc}; } } }
ok(!!best,'des cannes à sucre trouvées');
const dry0=(x,z)=>{ const t=G.colTop(Math.floor(x),Math.floor(z)), b=G.get(Math.floor(x),t-1,Math.floor(z)); return (b===1||b===2||b===5)&&!G.get(Math.floor(x),t,Math.floor(z))?t:null; };
let st=null; for(const r of [3,4,5,6]) for(let k=0;k<16&&!st;k++){ const a=k/16*Math.PI*2, x=best.x+0.5+Math.cos(a)*r, z=best.z+0.5+Math.sin(a)*r; if(dry0(x,z)!==null) st={x,z}; }
if(st){ P.x=st.x; P.z=st.z; } else { P.x=best.x+3.5; P.z=best.z+0.5; } P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; await wait(2500); look(best.x+0.5,best.z+0.5,4.5,0.25); await wait(500);
await window.__shot('farm1_cannes');
// un terrain dégagé pour la suite
const clear=(r)=>{ let cut=0; for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){ if(i*i+j*j>r*r) continue; const x=Math.floor(P.x)+i, z=Math.floor(P.z)+j; for(let y=G.colTop(x,z)-1;y>2;y--){ const b=G.get(x,y,z); if(b===6||b===7){ G.setB(x,y,z,0); cut++; } else if(b) break; } } return cut; };
const dry=(x,z)=>{ const t=G.colTop(Math.floor(x),Math.floor(z)), b=G.get(Math.floor(x),t-1,Math.floor(z)); return (b===1||b===2)&&!G.get(Math.floor(x),t,Math.floor(z))?t:null; };
P.x=G.spawn?G.spawn[0]:P.x; let spot=null; for(let r=0;r<160&&!spot;r+=8) for(let k=0;k<16&&!spot;k++){ const a=k/16*Math.PI*2, x=P.x+Math.cos(a)*r, z=P.z+Math.sin(a)*r, g0=dry(x,z); if(g0===null) continue; let bad=0; for(let i=-6;i<=6;i+=2) for(let j=-6;j<=6;j+=2){ const g=dry(x+i,z+j); if(g===null||Math.abs(g-g0)>1) bad++; } if(bad<3) spot={x,z}; }
if(spot){ P.x=spot.x; P.z=spot.z; } await wait(1500); clear(16); P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; await wait(1500);
// une scène plate (pour les photos seulement)
const y0=G.colTop(Math.floor(P.x),Math.floor(P.z)); for(let i=-15;i<=15;i++) for(let j=-15;j<=15;j++){ if(i*i+j*j>225) continue; const x=Math.floor(P.x)+i, z=Math.floor(P.z)+j; for(let y=y0;y<y0+14;y++) if(G.get(x,y,z)) G.setB(x,y,z,0); for(let y=y0-4;y<y0-1;y++) if(!G.get(x,y,z)||G.get(x,y,z)===10) G.setB(x,y,z,2); G.setB(x,y0-1,z,1); }
P.x=Math.floor(P.x)+0.5; P.z=Math.floor(P.z)+0.5; P.y=y0+0.1; P.yaw=0; await wait(1200);
const PA=T.getPA(), hideMe=on=>{ PA.root.scale.setScalar(on?0.0001:1); };
const shotAt=async(x,z,dist,pitch,name)=>{ hideMe(true); const P0={x:P.x,z:P.z}; P.x=x; P.z=z; P.y=y0+0.1; T.cam.dist=dist; T.cam.pitch=pitch; await wait(500); await window.__shot(name); P.x=P0.x; P.z=P0.z; hideMe(false); };
// 2. machine à jus en marche
const gy=(x,z)=>y0;
const J=G.addMach('juicer',P.x-1.6,y0,P.z+3,Math.PI); const Q=G.addMach('printer',P.x+1.6,y0,P.z+3,Math.PI);
G.useJuicer(J); await wait(1100); for(const e of G.mobs) if(e.kind==='villager'&&Math.hypot(e.x-P.x,e.z-P.z)<12){ e.x+=20; e.wx=e.x; } T.cam.yaw=Math.PI*0.8; await shotAt(J.x,J.z,4.6,0.32,'farm2_jus'); ok(!!J.job,'la machine à jus presse la canne');
// 3. impression 3D en cours
G.prtAt=Q; G.openPanel('printer'); await wait(400); await window.__shot('farm3_menu_imprimante'); G.closePanel();
ok(G.prtStart(Q,0,0),'impression d\'un dinosaure');
for(let i=0;i<60&&!(Q.job&&Q.job.t>Q.job.T*0.55);i++) await wait(100); T.cam.yaw=Math.PI*1.15; await shotAt(Q.x,Q.z,4.2,0.5,'farm4_impression'); ok(Q.job&&!Q.job.done,'impression à moitié : '+Math.round(Q.job.t/Q.job.T*100)+' %');
for(let i=0;i<120&&!(Q.job&&Q.job.done);i++) await wait(100); await shotAt(Q.x,Q.z,4.2,0.5,'farm5_imprime'); ok(Q.job&&Q.job.done,'impression terminée');
G.usePrinter(Q);
// figurines posées
const figs=[[0,0],[1,1],[3,2],[4,3],[7,4],[9,0],[10,2],[2,1],[5,4],[11,3]]; figs.forEach(([m,c],i)=>{ const x=Math.floor(P.x)-4+i, z=Math.floor(P.z)-2; G.addSquish(200+m*5+c,x,gy(x+0.5,z+0.5),z,true); });
T.cam.yaw=Math.PI; await shotAt(P.x+0.5,P.z-2.5,3.2,0.45,'farm6_figurines');
// 4. le dragon
P.yaw=Math.PI/2; ok(G.drgAdopt(),'adoption d\'un dragon'); const E=G.drgEggO; for(let i=0;i<30&&!(E.t>3);i++) await wait(100); T.cam.yaw=-Math.PI/2+0.4; await shotAt(E.x-1.5,E.z,2.2,0.2,'farm7_oeuf');
for(let i=0;i<60&&!G.drgV();i++) await wait(100); let v=G.drgV(); ok(!!v,'le dragon est né : '+(S.mc.drg&&S.mc.drg.n));
S.mc.drg.stay=true; await wait(2500); v=G.drgV(); v.yaw=Math.PI*0.75; T.cam.yaw=v.yaw+Math.PI+0.55; await shotAt(v.x,v.z,10,0.12,'farm8_dragon');
v.yaw=Math.PI/2; hideMe(true); { const P0={x:P.x,z:P.z}; P.x=v.x+6; P.z=v.z; T.cam.yaw=Math.PI*0.98; T.cam.dist=9; T.cam.pitch=0.1; await wait(1200);
  const iv=setInterval(()=>{ v.yaw=Math.PI/2; G.drgFire(v,'gun','a',{x:v.x+10,y:v.y+2.2,z:v.z}); },40); await wait(1200); log.push('(flammes : '+G.projs.filter(p=>p.fire).length+')'); await window.__shot('farm8b_feu'); clearInterval(iv); P.x=P0.x; P.z=P0.z; hideMe(false); }
S.mc.sadC=0; S.mc.own.push(187); G.enterVehicle(v); await wait(300); ok(S.mc.drg.saddle,'selle posée'); T.cam.yaw=v.yaw+Math.PI*0.7; await shotAt(v.x,v.z,9,0.25,'farm9_selle');
// 5. en vol avec le souffle de feu
G.enterVehicle(v); await wait(300); ok(G.ride===v,'en selle');
T.keys.add('Space'); await wait(1600); T.keys.delete('Space'); T.keys.add('KeyW'); await wait(1500); T.keys.delete('KeyW'); await wait(300);
T.cam.yaw=v.yaw+Math.PI*0.35; T.cam.pitch=0.05; T.cam.dist=14; await wait(300); const iv2=setInterval(()=>{ G.vcd.g=0; G.vehFire('gun'); },40); await wait(900); await window.__shot('farm10_vol_feu'); clearInterval(iv2); ok(v.air,'il vole ('+Math.round(v.y-gy(v.x,v.z))+' m au-dessus du sol)');
T.cam.yaw=v.yaw+Math.PI*0.5; T.cam.pitch=0.25; T.cam.dist=12; await wait(400); await window.__shot('farm11_vol_cote');
return log.join('\n')+(fails?'\nÉCHEC ('+fails+')':'\nTOUT EST BON');
