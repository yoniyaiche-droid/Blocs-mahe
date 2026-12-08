/* =========================================================
   39. Monde de Blocs : tout ranger, horizon lointain en
       blocs, monde qui apparaît à temps quand on va vite
   - 🧰 Tout ranger : ⚙️ Réglages → « 🧰 Tout ranger », ou le
     bouton qui apparaît quand 4 véhicules ou plus sont garés
     autour de toi. Range tous les véhicules posés (sauf celui
     où tu es) ; ils restent dans le sac.
   - Horizon : au-delà des morceaux chargés, un paysage en gros
     blocs de 8 m (hauteurs et couleurs du vrai terrain, ou de
     la planète) jusqu'à 280 m (« Normale ») ou 380 m (« Loin ») ;
     brouillard repoussé. Un masque (texture 64×64 morceaux)
     cache l'horizon là où les vrais blocs sont construits :
     il ne passe jamais à travers une construction, et il
     remplit les trous des morceaux pas encore chargés.
     Rien en « Courte ». Caché dans l'espace.
   - Chargement : les morceaux devant toi (d'après ta vitesse)
     sont construits d'abord, avec plus de temps de calcul
     quand tu vas vite.
   ========================================================= */
const FAR_CS=8, FAR_M=64, FAR_RAD={normal:280,far:380};
{ const M=GAMES.mc;
  /* ---------------- 🧰 tout ranger ---------------- */
  M.storeAll=function(){ const keep=this.ride, list=this.vehicles.filter(v=>v!==keep);
    if(!list.length){ banner('🧰 Aucun véhicule à ranger'); sfx('nope'); return 0; }
    for(const v of list){ burst(this.scene,v.x,v.y+0.8,v.z,'#ffffff',6,3); this.scene.remove(v.m); }
    this.vehicles=this.vehicles.filter(v=>v===keep); sfx('poof'); vib(40); this.dirtySave=true;
    banner('🧰 '+list.length+(list.length>1?' véhicules rangés':' véhicule rangé')+' ! Ils restent dans ton sac'); return list.length; };
  { const op=M.openPanel; M.openPanel=function(kind){ const r=op.apply(this,arguments);
      if(kind==='settings'){ const p=$('mcPanel'), body=p&&p.children&&p.children[1]; if(body){ const n=this.vehicles.filter(v=>v!==this.ride).length;
        const h=el('h4','set-h'); h.textContent='Véhicules'; body.appendChild(h); const w=el('div','setBtns'); body.appendChild(w);
        const b=el('button','',(n?'🧰<br>Tout ranger ('+n+')':'🧰<br>Rien à ranger')); b.style.setProperty('--c','#ff8a3d'); b.addEventListener('click',()=>{ if(this.storeAll()) this.openPanel('settings'); }); w.appendChild(b);
        const q=el('p'); q.textContent='Range d\'un coup tous les véhicules posés dans le monde. Tu peux les reposer quand tu veux avec ton sac. Pour en ranger un seul : reste appuyé dessus.'; body.appendChild(q); } }
      return r; }; }
  /* bouton qui apparaît quand beaucoup de véhicules sont garés autour */
  M.storeTick=function(dt){ this.stT=(this.stT||0)-dt; if(this.stT>0) return; this.stT=0.4; const b=$('mcStoreAll'); if(!b) return;
    let n=0; if(!this.ride&&!this.pass&&!this.panel&&!(this.dr&&this.dr.state==='fly')) for(const v of this.vehicles) if(Math.hypot(v.x-P.x,v.z-P.z)<40) n++;
    const bd=$('mcBoard'), busy=bd&&bd.style.display!=='none'; if(n>=4&&!busy){ const t='🧰 Tout ranger ('+this.vehicles.length+')'; if(b.textContent!==t) b.textContent=t; b.style.display=''; } else if(b.style.display!=='none') b.style.display='none'; };
  /* ---------------- horizon lointain ---------------- */
  M.farOn=function(){ return (S.mc.view||'normal')!=='short'&&!!THREE.DataTexture; };
  M.farHgt=function(cx,cz){ const key=cx*131071+cz, c=this.farHC; let v=c.get(key); if(v!==undefined) return v;
    const X=cx*FAR_CS+FAR_CS/2, Z=cz*FAR_CS+FAR_CS/2; let h, id;
    if(this.onPlanet&&this.onPlanet()){ const PL=PLANETS[this.dim]; h=this.plH(PL,X,Z); id=PL.top; if(PL.liq&&PL.liqY&&h<PL.liqY){ h=PL.liqY; id=PL.liq; } if(PL.cap&&PL.capY&&h>=PL.capY) id=PL.cap; }
    else { h=this.hNew(X,Z); const desert=vnoise(this.seed+3,X,Z,34)>0.64; id=h<=MSEA+1?5:desert?5:h>=22?12:1; if(h<MSEA){ h=MSEA; id=10; } }
    v=h*256+id; if(c.size>60000) c.clear(); c.set(key,v); return v; };
  M.farMat=function(){ if(this.farMt) return this.farMt;
    const data=new Uint8Array(FAR_M*FAR_M*4), tex=new THREE.DataTexture(data,FAR_M,FAR_M,THREE.RGBAFormat); tex.needsUpdate=true;
    const U={uFarMask:{value:tex},uFarO:{value:new THREE.Vector3(0,0,FAR_M)}}; this.farU=U; this.farData=data; this.farTex=tex;
    const m=new THREE.MeshLambertMaterial({vertexColors:true});
    m.onBeforeCompile=sh=>{ sh.uniforms.uFarMask=U.uFarMask; sh.uniforms.uFarO=U.uFarO;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFarW;').replace('#include <project_vertex>','#include <project_vertex>\nvFarW=(modelMatrix*vec4(transformed,1.0)).xz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFarW;\nuniform sampler2D uFarMask;\nuniform vec3 uFarO;')
        .replace('void main() {','void main() {\n  vec2 fc=floor(vFarW/16.0)-uFarO.xy;\n  if(fc.x>=0.0&&fc.y>=0.0&&fc.x<uFarO.z&&fc.y<uFarO.z&&texture2D(uFarMask,(fc+0.5)/uFarO.z).r>0.5) discard;'); };
    this.farMt=m; return m; };
  M.farBuild=function(){
    const NC=Math.ceil((FAR_RAD[S.mc.view]||FAR_RAD.normal)/FAR_CS), n=2*NC, ccx=Math.round(P.x/FAR_CS/8)*8, ccz=Math.round(P.z/FAR_CS/8)*8, n1=n+1;
    this.farC=[ccx*FAR_CS,ccz*FAR_CS,this.dim||'earth',S.mc.view];
    const H=new Float32Array(n1*n1), ID=new Uint8Array(n1*n1);
    for(let j=0;j<n1;j++) for(let i=0;i<n1;i++){ const v=this.farHgt(ccx-NC+i,ccz-NC+j), id=v&255, h=v>>8, k=j*n1+i; ID[k]=id; H[k]=MB[id]&&MB[id].liquid?h+0.88:h+1; }
    const cap=n*n*18*3, pos=new Float32Array(cap), nor=new Float32Array(cap), col=new Float32Array(cap); let q=0;
    const tc=new THREE.Color();
    const quad=(a,b,c,d,nx,ny,nz,r,g,bl)=>{ for(const p of [a,b,c,a,c,d]){ pos[q]=p[0]; pos[q+1]=p[1]; pos[q+2]=p[2]; nor[q]=nx; nor[q+1]=ny; nor[q+2]=nz; col[q]=r; col[q+1]=g; col[q+2]=bl; q+=3; } };
    const rgb=(id,k,f)=>{ tc.set((MB[id]&&MB[id].c)||'#7aa05a'); const s=f*(0.92+((k*2654435761)>>>0)%17/100); return [tc.r*s,tc.g*s,tc.b*s]; };
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n1+i, y=H[k], id=ID[k], x0=(ccx-NC+i)*FAR_CS, z0=(ccz-NC+j)*FAR_CS, x1=x0+FAR_CS, z1=z0+FAR_CS, [r,g,b]=rgb(id,k,1);
      quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],0,1,0,r,g,b);
      if(i+1<n){ const y2=H[k+1]; if(y2!==y){ const hi=y>y2, top=Math.max(y,y2), lo=Math.min(y,y2), sid=hi?id:ID[k+1], [sr,sg,sb]=rgb(sid===1||sid===12?2:sid,k,0.78);
        if(hi) quad([x1,lo,z0],[x1,top,z0],[x1,top,z1],[x1,lo,z1],1,0,0,sr,sg,sb); else quad([x1,lo,z1],[x1,top,z1],[x1,top,z0],[x1,lo,z0],-1,0,0,sr,sg,sb); } }
      if(j+1<n){ const y2=H[k+n1]; if(y2!==y){ const hi=y>y2, top=Math.max(y,y2), lo=Math.min(y,y2), sid=hi?id:ID[k+n1], [sr,sg,sb]=rgb(sid===1||sid===12?2:sid,k,0.7);
        if(hi) quad([x1,lo,z1],[x1,top,z1],[x0,top,z1],[x0,lo,z1],0,0,1,sr,sg,sb); else quad([x0,lo,z1],[x0,top,z1],[x1,top,z1],[x1,lo,z1],0,0,-1,sr,sg,sb); } } }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos.slice(0,q),3)); geo.setAttribute('normal',new THREE.BufferAttribute(nor.slice(0,q),3)); geo.setAttribute('color',new THREE.BufferAttribute(col.slice(0,q),3));
    if(!this.farMesh){ this.farMesh=new THREE.Mesh(geo,this.farMat()); this.farMesh.frustumCulled=false; this.farMesh.renderOrder=-2; this.farMesh.name='horizon'; this.scene.add(this.farMesh); }
    else { const old=this.farMesh.geometry; this.farMesh.geometry=geo; if(old&&old.dispose) old.dispose(); if(this.farMesh.parent!==this.scene) this.scene.add(this.farMesh); }
    this.farTris=q/9; this.farMaskT=0; };
  M.farMask=function(){ const F=this.focus?this.focus():P, ox=Math.floor(F.x/16)-FAR_M/2, oz=Math.floor(F.z/16)-FAR_M/2, d=this.farData; d.fill(0);
    for(const c of this.CH.values()){ if(!c.mesh) continue; const i=c.cx-ox, j=c.cz-oz; if(i>=0&&j>=0&&i<FAR_M&&j<FAR_M) d[(j*FAR_M+i)*4]=255; }
    this.farU.uFarO.value.set(ox,oz,FAR_M); this.farTex.needsUpdate=true; };
  M.farTick=function(dt){
    const on=this.farOn()&&!((this.spaceK||0)>0.1); if(!on){ if(this.farMesh) this.farMesh.visible=false; return; }
    try{ const C=this.farC; if(!this.farMesh||!C||C[2]!==(this.dim||'earth')||C[3]!==S.mc.view||Math.abs(P.x-C[0])>72||Math.abs(P.z-C[1])>72){ if(C&&C[2]!==(this.dim||'earth')) this.farHC.clear(); this.farBuild(); }
      this.farMesh.visible=true; this.farMaskT=(this.farMaskT||0)-dt; if(this.farMaskT<=0){ this.farMaskT=0.15; this.farMask(); }
      const want=(FAR_RAD[S.mc.view]||FAR_RAD.normal)+90; this.farBase=want; if(camera.far<want&&!((this.spaceK||0)>0.12)){ camera.far=want; this.far=want; camera.updateProjectionMatrix(); } }
    catch(e){ console.warn(e); this.farOff=true; } };
  /* brouillard repoussé quand l'horizon est là */
  { const av=M.applyView; M.applyView=function(){ const r=av.apply(this,arguments); if(this.farOn()){ const R=this.viewR*16, D=FAR_RAD[S.mc.view]||FAR_RAD.normal;
        this.fogN=Math.round(R*0.8); this.fogF=Math.round(D*0.96); if(!this.under&&!((this.spaceK||0)>0)){ this.scene.fog.near=this.fogN; this.scene.fog.far=this.fogF; } } else if(this.farMesh) this.farMesh.visible=false; return r; }; }
  /* ---------------- chargement : devant soi d'abord ---------------- */
  M.stream=function(force){
    const F=this.focus?this.focus():P, pcx=Math.floor(F.x/16), pcz=Math.floor(F.z/16), R=this.viewR;
    if(this.offsR!==R){ this.offsR=R; this.offs=[]; for(let i=-R;i<=R;i++) for(let j=-R;j<=R;j++) if(i*i+j*j<=(R+0.5)*(R+0.5)) this.offs.push([i,j,i*i+j*j]); this.offs.sort((a,b)=>a[2]-b[2]); this.pcK=null; this._offs2=null; }
    const now=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now(), t0=now(), sv=this._sv||(this._sv={x:0,z:0});
    if(this._sf){ const d=(t0-this._sf.t)/1000; if(d>0.004&&d<0.5){ const k=Math.min(1,d*4); sv.x+=((F.x-this._sf.x)/d-sv.x)*k; sv.z+=((F.z-this._sf.z)/d-sv.z)*k; } else if(d>=0.5){ sv.x=0; sv.z=0; } } this._sf={x:F.x,z:F.z,t:t0};
    const sp=Math.hypot(sv.x,sv.z); let list=this.offs;
    if(sp>5&&!force){ const ax=sv.x*1.5/16, az=sv.z*1.5/16; list=this._offs2||(this._offs2=this.offs.slice()); list.sort((a,b)=>((a[0]-ax)*(a[0]-ax)+(a[1]-az)*(a[1]-az))-((b[0]-ax)*(b[0]-ax)+(b[1]-az)*(b[1]-az))); }
    let n=0; const bud=sp>8?9:5;
    for(const [i,j,d2] of list){ const c=this.chunk(pcx+i,pcz+j); if(c.mesh) continue;
      if(d2<=(force?9:2)||n<1||now()-t0<bud){ this.buildChunk(c); n++; } else break; }
    this.streamN=n;
    const k=ck(pcx,pcz); this.unT=(this.unT||0)-1; if(this.pcK!==k||this.unT<=0){ this.pcK=k; this.unT=60; const lim=(R+1.5)*(R+1.5), lim2=(R+4)*(R+4);
      for(const [key,c] of this.CH){ const d2=(c.cx-pcx)*(c.cx-pcx)+(c.cz-pcz)*(c.cz-pcz);
        if(c.mesh&&d2>lim){ this.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh=null; }
        if(d2>lim2&&!c.mesh){ this.CH.delete(key); if(this.lc===c) this.lc=null; } } } };
  /* ---------------- branchements ---------------- */
  { const st=M.start; M.start=function(){ this.farHC=new Map(); this.farMesh=null; this.farC=null; this.farMt=null; this.farOff=false; this._sv=null; this._sf=null; const r=st.apply(this,arguments);
      let b=$('mcStoreAll'); if(!b){ b=el('button','ia'); b.id='mcStoreAll'; b.style.display='none'; $('hud').appendChild(b); b.addEventListener('click',e=>{ e.stopPropagation(); const g=mcG(); if(g&&g.storeAll) g.storeAll(); }); }
      b.style.display='none'; this.applyView(); return r; }; }
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.storeTick(dt); if(!this.farOff) this.farTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const s0=M.stop; M.stop=function(){ const b=$('mcStoreAll'); if(b) b.style.display='none';
      if(this.farMesh){ this.farMesh.geometry.dispose(); if(this.farMesh.parent) this.farMesh.parent.remove(this.farMesh); this.farMesh=null; } if(this.farTex){ this.farTex.dispose(); this.farTex=null; } if(this.farMt){ this.farMt.dispose(); this.farMt=null; }
      return s0.apply(this,arguments); }; }
}
