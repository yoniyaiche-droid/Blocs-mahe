/* =========================================================
   44. Économie d'énergie (batterie) : 60 images/s au plus,
       pause et accueil au calme, son coupé en arrière-plan,
       ombres des tout petits détails retirées, mode 🔋
   ========================================================= */
/* S.eco : 'auto' (économie quand la batterie est faible), 'on' (toujours), 'off' (jamais).
   PWR.t = heure visée pour la prochaine image (on saute les images en trop des écrans 90/120 Hz). */
const PWR={eco:false,bat:null,t:0,inp:0,sdT:0,acWas:false,told:false};
function pwrEcoWanted(){ const b=PWR.bat;
  return S.eco==='on'||(S.eco!=='off'&&!!b&&!b.charging&&b.level<=0.2); }
function pwrFps(now){
  if(mode==='game'&&PAUSE&&!(typeof PH!=='undefined'&&PH.on)) return 12;   /* menu pause, tutoriel : le décor est figé */
  if(PWR.eco) return 30;
  const calm=PWR.test?0:now-PWR.inp;
  if(mode==='menu'&&calm>45000) return 30;   /* accueil où personne ne touche l'écran depuis 45 s */
  if(mode==='game'&&calm>120000) return 30;  /* téléphone posé en pleine partie */
  return 60;
}
function pwrSkip(now){
  const iv=1000/pwrFps(now);
  if(PWR.t&&now<PWR.t-4) return true;
  PWR.t=(!PWR.t||now-PWR.t>iv)?now+iv:PWR.t+iv;
  return false;
}
function pwrSet(on,why){
  if(PWR.eco===on) return; PWR.eco=GFX.eco=on; gfxApply();
  if(why==='bat'&&on&&!PWR.told){ PWR.told=true; toast('🔋 Batterie faible : mode économie (réglable dans ⭐ Plus)'); }
}
function pwrUpdate(why){ pwrSet(pwrEcoWanted(),why); }
/* les tout petits morceaux des personnages (yeux, boutons, doigts…) ne font plus d'ombre :
   invisible à l'œil, mais beaucoup moins de dessins par image */
function pwrShadowDiet(sc){
  if(!sc) return;
  sc.traverse(o=>{
    if(!o.isMesh||o.userData.sd||o.parent===sc||!o.castShadow) return;
    o.userData.sd=1; const g=o.geometry; if(!g) return;
    if(!g.boundingSphere) g.computeBoundingSphere();
    const s=o.scale, r=g.boundingSphere?g.boundingSphere.radius*Math.max(Math.abs(s.x),Math.abs(s.y),Math.abs(s.z)):1;
    if(r<0.12) o.castShadow=false;
  });
}
function pwrTick(dt){
  PWR.sdT-=dt; if(PWR.sdT<=0){ PWR.sdT=1; if(mode==='game'&&G) pwrShadowDiet(G.scene); }
}
{ const mark=()=>{ PWR.inp=performance.now(); };
  ['pointerdown','touchstart','keydown','wheel'].forEach(t=>addEventListener(t,mark,{passive:true,capture:true}));
  PWR.inp=performance.now(); }
/* son coupé quand l'appli passe en arrière-plan (sinon la musique continue et vide la batterie) */
document.addEventListener('visibilitychange',()=>{
  if(!AC) return;
  try{
    if(document.hidden){ if(AC.state==='running'){ PWR.acWas=true; const p=AC.suspend(); if(p&&p.catch) p.catch(()=>{}); } }
    else if(PWR.acWas){ PWR.acWas=false; const p=AC.resume(); if(p&&p.catch) p.catch(()=>{}); }
  }catch(e){}
  PWR.t=0;
});
/* niveau de batterie (Chrome sur Android ; l'iPhone ne le donne pas : là, « Toujours » reste possible) */
try{ if(navigator.getBattery) navigator.getBattery().then(b=>{ PWR.bat=b;
  b.addEventListener('levelchange',()=>pwrUpdate('bat')); b.addEventListener('chargingchange',()=>pwrUpdate('bat')); pwrUpdate('bat'); }).catch(()=>{}); }catch(e){}
function pwrLabel(){ return S.eco==='on'?'Toujours':S.eco==='off'?'Jamais':'Auto (batterie faible)'; }
function pwrCycle(){ S.eco=S.eco==='auto'?'on':S.eco==='on'?'off':'auto'; save(); pwrUpdate('menu');
  toast(S.eco==='on'?'🔋 Économie d\'énergie : toujours (image un peu moins fine, 30 images/s)':S.eco==='off'?'⚡ Économie d\'énergie : jamais (toujours la plus belle image)':'🔋 Économie d\'énergie : automatique quand la batterie est faible'); }
/* fusionne les morceaux immobiles d'un décor en un seul objet par matière
   (un palmier : 23 morceaux → 4 dessins, ombre comprise) */
function staticMerge(g){
  try{
    g.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(), rel=new THREE.Matrix4(), nm=new THREE.Matrix3(), v=new THREE.Vector3(), by=new Map();
    g.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.visible) return;
      const ge=o.geometry, A=ge&&ge.attributes; if(!A||!A.position||!A.normal) return;
      const k=o.material.uuid+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'|'+(A.uv?1:0)+(A.color?'c':'');
      let L=by.get(k); if(!L) by.set(k,L=[]); L.push(o); });
    for(const L of by.values()){
      if(L.length<2) continue;
      let nv=0, ni=0; for(const o of L){ const ge=o.geometry; nv+=ge.attributes.position.count; ni+=ge.index?ge.index.count:ge.attributes.position.count; }
      const A0=L[0].geometry.attributes, hasU=!!A0.uv, hasC=!!A0.color&&A0.color.itemSize===3, P=new Float32Array(nv*3), N=new Float32Array(nv*3), U=hasU?new Float32Array(nv*2):null, C=hasC?new Float32Array(nv*3):null, I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
      let vo=0, io=0;
      for(const o of L){ const ge=o.geometry, pa=ge.attributes.position, na=ge.attributes.normal, ua=ge.attributes.uv, ca=ge.attributes.color, ix=ge.index;
        rel.multiplyMatrices(inv,o.matrixWorld); nm.getNormalMatrix(rel);
        for(let i=0;i<pa.count;i++){ const j=(vo+i)*3;
          v.fromBufferAttribute(pa,i).applyMatrix4(rel); P[j]=v.x; P[j+1]=v.y; P[j+2]=v.z;
          v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize(); N[j]=v.x; N[j+1]=v.y; N[j+2]=v.z;
          if(U){ U[(vo+i)*2]=ua.getX(i); U[(vo+i)*2+1]=ua.getY(i); }
          if(C){ C[j]=ca.getX(i); C[j+1]=ca.getY(i); C[j+2]=ca.getZ(i); } }
        if(ix){ for(let i=0;i<ix.count;i++) I[io+i]=ix.getX(i)+vo; io+=ix.count; } else { for(let i=0;i<pa.count;i++) I[io+i]=vo+i; io+=pa.count; }
        vo+=pa.count; }
      const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.BufferAttribute(N,3));
      if(U) geo.setAttribute('uv',new THREE.BufferAttribute(U,2)); if(C) geo.setAttribute('color',new THREE.BufferAttribute(C,3)); geo.setIndex(new THREE.BufferAttribute(I,1)); geo.computeBoundingSphere(); geo.userData.own=true;
      const m=new THREE.Mesh(geo,L[0].material); m.castShadow=L[0].castShadow; m.receiveShadow=L[0].receiveShadow; m.userData.sd=1;
      for(const o of L) o.parent.remove(o);
      g.add(m);
    }
  }catch(e){}
  return g;
}
