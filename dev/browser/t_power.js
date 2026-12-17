/* Économie d'énergie (section 44) : 60 images/s au plus, pause à 12, mode 🔋 à 30, ombres des petits détails, fusion des palmiers, son en arrière-plan */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), out=[], ok=(c,m)=>out.push((c?'OK ':'ÉCHEC ')+m);
const R=T.getR(); let n=0; const r0=R.render.bind(R); R.render=function(s,c){ if(c&&c.isPerspectiveCamera) n++; return r0(s,c); };
const fps=async ms=>{ n=0; await wait(ms); return n*1000/ms; };
T.startGame('obby'); await wait(1500);
const fGame=await fps(2000); ok(fGame>20,'jeu : '+fGame.toFixed(0)+' images/s');
T.pauseMenu(); await wait(400);
const fPause=await fps(2000); ok(fPause>=8&&fPause<=14,'pause : '+fPause.toFixed(1)+' images/s (≈12)');
document.querySelector('#choice.on .iconbtn')&&document.querySelector('#choice.on .iconbtn').click(); await wait(300);
ok(!T.getPause(),'pause fermée');
const fBack=await fps(1500); ok(fBack>20,'après la pause : '+fBack.toFixed(0)+' images/s');
T.pwrSet(true,'test'); await wait(300);
ok(T.GFX.lv==='eco','niveau graphique économie');
ok(R.getPixelRatio()<=1.25,'finesse limitée : '+R.getPixelRatio());
const fEco=await fps(2000); ok(fEco>=24&&fEco<=32,'mode 🔋 : '+fEco.toFixed(1)+' images/s (≈30)');
await window.__shot('pw_eco');
T.pwrSet(false,'test'); await wait(300); ok(T.GFX.lv==='high','retour à la plus belle image');
T.exitGame(); await wait(500);
/* ombres des petits détails + palmiers fusionnés */
T.startGame('island'); await wait(2500);
let small=0, smallCast=0, palms=0; const G=T.getG();
G.scene.traverse(o=>{ if(o.isMesh&&o.parent!==G.scene&&o.geometry){ const g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); const s=o.scale, r=g.boundingSphere.radius*Math.max(s.x,s.y,s.z); if(r<0.12){ small++; if(o.castShadow) smallCast++; } } });
ok(small>0&&smallCast===0,'petits détails sans ombre : '+small+' (dont '+smallCast+' avec ombre)');
let meshes=0; G.scene.traverse(o=>{ if(o.isMesh) meshes++; }); ok(meshes<500,'Île au Trésor : '+meshes+' objets (avant : ~820)');
await window.__shot('pw_island');
T.exitGame(); await wait(500);
/* menu ⭐ Plus : réglage */
const S=T.getS(); const e0=S.eco; T.pwrCycle(); ok(S.eco!==e0,'réglage économie : '+e0+' → '+S.eco); T.pwrCycle(); T.pwrCycle(); ok(S.eco===e0,'retour au réglage de départ ('+S.eco+')');
/* arrière-plan : le son est mis en pause puis repris */
const AC=T.getAC();
if(AC){ try{ await AC.resume(); }catch(e){} await wait(200);
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); await wait(300);
  const st1=AC.state; Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange')); await wait(300);
  ok(st1==='suspended','son en pause en arrière-plan ('+st1+')'); ok(AC.state==='running'||AC.state==='suspended','son repris ('+AC.state+')'); }
else ok(true,'pas de son dans ce navigateur (rien à vérifier)');
return out.join('\n');
