/* =========================================================
   47. Luge des Cimes 🛷 (jeu n° 17) : descente sans fin sur une piste
       de neige qui serpente. On glisse le doigt à gauche ou à droite
       pour tourner, on touche l'écran pour sauter. Portes à passer,
       tremplins, flocons d'or, aimant, fusée et bouclier ; le paysage
       change avec la distance (matin, sapins, coucher de soleil, aurores).
       Tout est recyclé : LG.NC morceaux de piste de LG.CL mètres.
   ========================================================= */
const LG={CL:36, NC:7, W:4.6, SL:0.2,
  ST:[{n:0,   t:'☀️ La grande descente',  top:'#4aa8f5',bot:'#dff2ff',hemi:['#ffffff','#b9cfe6',0.66],sun:['#fff4da',0.78]},
      {n:450, t:'🌲 La forêt des sapins', top:'#3f8fd6',bot:'#cfe8f4',hemi:['#f4fbff','#9dbccb',0.64],sun:['#fff0cf',0.74]},
      {n:1000,t:'🌅 Le col du soir',       top:'#6a4bb8',bot:'#ffc39a',hemi:['#ffe0cf','#8a7fb0',0.62],sun:['#ffb27a',0.8]},
      {n:1700,t:'🌌 Les aurores',          top:'#0b1136',bot:'#2f4b8a',hemi:['#b9c8ff','#3a4a86',0.62],sun:['#cfe0ff',0.6]},
      {n:2600,t:'💎 La vallée de cristal', top:'#1a0f45',bot:'#7a5cd0',hemi:['#e0ccff','#4a3a90',0.66],sun:['#ffe0ff',0.66]}]};
const _lgA=new THREE.Color(), _lgB=new THREE.Color();
function lugeS(){ const d=S.luge&&typeof S.luge==='object'?S.luge:{}, n=(k,m)=>Number.isFinite(d[k])?Math.max(0,Math.min(m,Math.floor(d[k]))):0; return S.luge={best:n('best',1e6),gates:n('gates',9999),runs:n('runs',1e6)}; }
/* la piste : centre et hauteur en fonction de z (on descend vers -z) */
const lgCx=z=>Math.sin(z*0.012)*9+Math.sin(z*0.0271+1)*4*Math.min(1,-z/120), lgY=z=>z*LG.SL+Math.sin(z*0.045)*0.9*Math.min(1,Math.abs(z)/60);
function lgH(x,z){ const u=Math.abs(x-lgCx(z)), o=Math.max(0,u-LG.W); return lgY(z)+Math.min(5.5,o*o*0.11)+(u>LG.W+7?Math.sin(x*0.6)*Math.cos(z*0.4)*0.35:0); }
GAMES.luge={
  hint:'← → ou souris : tourner · Espace ou clic : sauter',
  hudHTML:'<div class="pill">🛷 <b id="lgD">0 m</b></div><div class="pill" id="lgH">❤️❤️❤️</div><div class="pill" id="lgG">🚩 0</div><div class="pill ia" id="lgM" role="button">🗺️</div>',
  far:460, bloom:0.4, bloomTh:0.86, noAutoCam:true, introS:'Glisse le doigt pour tourner, touche pour sauter !', tutoReady(){ return !this.wait; },
  start(){
    lugeS(); this.frozen=true; this.L=null; this.wait=0; this.gTot=0; this.riv=[]; this.x=0; this.vx=0; this.z=0; this.spd=11; this.air=0; this.vy=0; this.hp=3; this.inv=0; this.mag=0; this.boost=0; this.shield=0; this.combo=0; this.gates=0; this.stage=0; this.tx=0; this.t=0; this.sp=0; this.jumps=0; this.tr=0; this.spin=0; this.best0=S.luge.best;
    const sc=this.scene, sun=setupScene(sc,'#4aa8f5','#dff2ff',70,215), k=sun.shadow.camera; k.left=-14; k.right=14; k.top=20; k.bottom=-20; this.sunOff=[12,24,6];
    addSky(this,{top:'#ffffff',bot:'#ffffff'}); this.skyCol(0,1);
    if(PA&&PA.tag) PA.tag.visible=false;
    this.protos(); this.sled(); this.chunks=[]; for(let i=0;i<LG.NC;i++) this.chunks.push(this.mkChunk()); this.nx=0; for(const c of this.chunks) this.fill(c,this.nx++);
    addAmb(this,{kind:'snow',n:240,w:40,h:20,size:0.22,rel:1,op:0.9}); this.aurora(); this.peaks();
    gxSet('<div class="twPop" id="lgPop"></div><div class="twTip" id="lgTip">👈 Glisse pour tourner · touche pour sauter 👉</div><div class="lgPow" id="lgPow"></div>');
    this.place(0); lgStart(this);
  },
  /* ---------- décors réutilisés (un modèle fusionné, puis des copies) ---------- */
  protos(){
    const G_=()=>new THREE.Group(), add=(g,geo,mat,x,y,z)=>{ const m=mk(geo,mat); m.position.set(x,y,z); g.add(m); return m; }, sn=lam('#ffffff');
    const tree=G_(); add(tree,cyl(0.22,0.28,0.9,8),lam('#7a5232'),0,0.4,0); [[1.35,1.7,1.5],[1.05,1.5,2.5],[0.7,1.2,3.4]].forEach(([r,h,y])=>{ add(tree,cone(r,h,12),lam('#2f8a57'),0,y,0); add(tree,cone(r*0.72,h*0.55,12),sn,0,y+h*0.27,0); });
    const rock=G_(); let q=add(rock,sph(0.8),lam('#8d97ab'),0,0.35,0); q.scale.set(1.15,0.85,0.95); q=add(rock,sph(0.55),lam('#7d879c'),0.65,0.2,0.25); q=add(rock,sph(0.7),sn,-0.05,0.68,0); q.scale.set(1.05,0.5,0.9);
    const man=G_(); add(man,sph(0.62),sn,0,0.5,0); add(man,sph(0.46),sn,0,1.35,0); add(man,sph(0.34),sn,0,2.0,0); q=add(man,cone(0.07,0.42,8),lam('#ff8a1f'),0,1.98,0.45); q.rotation.x=Math.PI/2; for(const s of [-1,1]) add(man,sph(0.05),lam('#1d1846'),s*0.13,2.1,0.3); add(man,cyl(0.36,0.4,0.14,16),lam('#ff4f8b'),0,1.68,0); add(man,cyl(0.24,0.26,0.34,14),lam('#3b2f6b'),0,2.42,0); add(man,cyl(0.4,0.4,0.05,16),lam('#3b2f6b'),0,2.27,0);
    const log=G_(); q=add(log,cyl(0.32,0.32,3,12),lam('#8a5a32'),0,0.34,0); q.rotation.z=Math.PI/2; for(const s of [-1,1]){ q=add(log,cyl(0.33,0.33,0.06,12),lam('#e8c79a'),s*1.52,0.34,0); q.rotation.z=Math.PI/2; } q=add(log,cyl(0.3,0.3,2.7,12),sn,0,0.45,0); q.rotation.z=Math.PI/2;
    const ramp=G_(); const rg=new THREE.BufferGeometry(), v=[-1.5,0,1.4, 1.5,0,1.4, 1.5,1.05,-1.4, -1.5,1.05,-1.4, -1.5,0,-1.4, 1.5,0,-1.4]; const ix=[0,1,2,0,2,3, 1,5,2, 0,3,4, 3,2,5,3,5,4], pos=[]; for(const i of ix) pos.push(v[i*3],v[i*3+1],v[i*3+2]);
    rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3)); rg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(ix.length*2),2)); rg.computeVertexNormals(); rg.userData.own=true; add(ramp,rg,lam('#2f9bff'),0,0,0);
    for(let i=0;i<3;i++) for(const s of [-1,1]){ q=add(ramp,boxS(0.75,0.03,0.2),emat('#ffd23f','#7a5200'),s*0.3,0.26+i*0.26,0.72-i*0.7); q.rotation.set(0.36,-s*0.6,0); }
    const crys=G_(); [[0,0.9,0,0.55,0.1],[0.5,0.55,0.2,0.36,-0.4],[-0.45,0.5,0.1,0.34,0.45]].forEach(([x,y,z,r,a])=>{ q=add(crys,oct(r),emat('#9fe8ff','#2a6a9a'),x,y,z); q.scale.y=1.8; q.rotation.z=a; });
    this.pr={tree:staticMerge(tree),rock:staticMerge(rock),man:staticMerge(man),log:staticMerge(log),ramp:staticMerge(ramp),crys:staticMerge(crys)};
    const flag=c=>{ const g=G_(); add(g,cyl(0.05,0.05,2.1,8),lam('#ffffff'),0,1.05,0); const f=add(g,boxS(0.85,0.5,0.05),emat(c,'#331111'),0.45,1.75,0); f.rotation.y=0.12; return staticMerge(g); };
    lgProtos(this,add);
    this.pr.fr=flag('#ff3d6e'); this.pr.fb=flag('#3d7bff');
    const pw=(c,e)=>{ const g=G_(), b=new THREE.Mesh(sph(0.62),matC('lgB'+c,()=>new THREE.MeshLambertMaterial({color:c,transparent:true,opacity:0.42,emissive:e}))); g.add(b); return g; };
    this.pr.mag=pw('#ff5d5d','#551111'); { const t=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.09,8,14,Math.PI),lam('#ff2e4d')); t.geometry.userData.own=true; t.rotation.z=Math.PI; this.pr.mag.add(t); for(const s of [-1,1]){ const p=mk(boxS(0.18,0.14,0.18),lam('#ffffff'),false); p.position.set(s*0.24,0.06,0); this.pr.mag.add(p); } }
    this.pr.boost=pw('#ffb020','#553300'); { const a=mk(cyl(0.13,0.13,0.4,12),lam('#ffffff'),false), b=mk(cone(0.14,0.24,12),lam('#ff4f8b'),false), c=mk(cone(0.1,0.24,10),emat('#ffd23f','#aa5500'),false); b.position.y=0.32; c.position.y=-0.3; c.rotation.x=Math.PI; this.pr.boost.add(a,b,c); }
    this.pr.shield=pw('#4fd6ff','#114455'); { const a=mk(sph(0.28),emat('#bff2ff','#1a6a8a'),false); a.scale.set(1,1.15,0.4); this.pr.shield.add(a); }
    this.pr.heart=pw('#ff8fc7','#551133'); { for(const s of [-1,1]){ const a=mk(sph(0.17),lam('#ff2e63'),false); a.position.set(s*0.13,0.08,0); this.pr.heart.add(a); } const c=mk(cone(0.27,0.36,14),lam('#ff2e63'),false); c.rotation.x=Math.PI; c.position.y=-0.15; c.scale.z=0.6; this.pr.heart.add(c); }
    this.coinG=oct(0.3); this.coinM=matC('lgC',()=>new THREE.MeshLambertMaterial({color:'#ffcf3d',emissive:'#7a5200'}));
  },
  sled(){
    const g=new THREE.Group(), wd=lam('#c98b4f'), rd=lam('#ff3d6e'), mt=lam('#dfe7f3'), st=new THREE.Group();
    for(const s of [-1,1]){ const r=mk(rbox(0.1,0.1,1.9,0.4),mt); r.position.set(s*0.42,0.06,0); st.add(r); const c=mk(cyl(0.05,0.05,0.55,8),mt); c.position.set(s*0.42,0.24,1.05); c.rotation.x=0.6; st.add(c); for(const z of [-0.55,0.5]){ const p=mk(boxS(0.07,0.26,0.07),mt,false); p.position.set(s*0.42,0.2,z); st.add(p); } }
    for(let i=-1;i<=1;i++){ const p=mk(rbox(0.3,0.08,1.75,0.3),i?rd:wd); p.position.set(i*0.32,0.36,-0.02); st.add(p); } const f=mk(rbox(1.05,0.1,0.14,0.3),wd); f.position.set(0,0.45,0.98); st.add(f);
    g.add(staticMerge(st)); this.fl=new THREE.Group(); for(const s of [-1,1]){ const m=new THREE.Mesh(cone(0.16,0.9,10),matC('lgF',()=>new THREE.MeshBasicMaterial({color:'#ffb020'}))); m.rotation.x=-Math.PI/2; m.position.set(s*0.3,0.3,-1.35); this.fl.add(m); } this.fl.visible=false; g.add(this.fl);
    const bm=new THREE.MeshBasicMaterial({color:'#8fe9ff',transparent:true,opacity:0.16,depthWrite:false}); bm.userData.own=true; this.bub=new THREE.Mesh(sph(1.45),bm); this.bub.position.y=1; this.bub.visible=false; g.add(this.bub);
    this.scene.add(g); this.sl=g;
  },
  peaks(){ const g=new THREE.Group(), pm=['#8fb2e0','#7fa3d6','#ffffff'].map(c=>{ const m=new THREE.MeshLambertMaterial({color:c,fog:false}); m.userData.own=true; return m; }); for(let i=0;i<16;i++){ const a=-Math.PI*(0.04+0.92*i/15), r=250+(i%3)*30, h=60+((i*37)%50), m=mk(cone(48+(i%4)*10,h,7),pm[i%2],false), t=mk(cone(20+(i%4)*4,h*0.42,7),pm[2],false); m.position.set(Math.cos(a)*r,h*0.5-24,Math.sin(a)*r); t.position.set(m.position.x,h*0.79-23.4,m.position.z); g.add(m,t); }
    g.traverse(o=>{ if(o.isMesh){ o.receiveShadow=false; } }); this.pk=staticMerge(g); this.pk.traverse(o=>{ if(o.isMesh) o.frustumCulled=false; }); this.scene.add(this.pk); },
  aurora(){ const c=makeCanvas(256,64), g=c.getContext('2d'); for(let x=0;x<256;x++){ const h=26+Math.sin(x*0.09)*12+Math.sin(x*0.23)*8, q=g.createLinearGradient(0,64-h*1.5,0,64); q.addColorStop(0,'rgba(80,255,190,0)'); q.addColorStop(0.6,'rgba(90,255,180,.55)'); q.addColorStop(1,'rgba(140,120,255,.0)'); g.fillStyle=q; g.fillRect(x,0,1,64); }
    const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; t.repeat.set(2,1); t.isOwn=true; const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}); m.userData.own=true;
    const gg=new THREE.CylinderGeometry(230,230,110,40,1,true,Math.PI*0.55,Math.PI*0.9); gg.userData.own=true; this.au=new THREE.Mesh(gg,m); this.au.frustumCulled=false; this.au.visible=false; this.scene.add(this.au); this.auT=t; },
  /* ---------- morceaux de piste ---------- */
  mkChunk(){
    const nx=26, nz=12, geo=new THREE.PlaneGeometry(1,1,nx,nz); geo.userData.own=true; if(!this.sm){ this.sm=new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true}); this.sm.userData.own=true; const t=texMat('snow','#ffffff',1,1); if(t&&t.map) this.sm.map=t.map; }
    const col=new THREE.BufferAttribute(new Float32Array((nx+1)*(nz+1)*3),3); geo.setAttribute('color',col);
    const m=new THREE.Mesh(geo,this.sm); m.receiveShadow=true; m.frustumCulled=false; this.scene.add(m);
    const tn=22, tr=[]; const g=new THREE.Group(); for(let i=0;i<tn;i++){ const o=this.pr.tree.clone(); g.add(o); tr.push(o); } this.scene.add(g);
    return {m,nx,nz,tr,g,it:[]};
  },
  fill(c,i){
    const z0=-i*LG.CL, W=30, p=c.m.geometry.attributes.position, uv=c.m.geometry.attributes.uv, co=c.m.geometry.attributes.color; c.i=i; c.z0=z0;
    if(p&&p.setXYZ){ let k=0; for(let a=0;a<=c.nz;a++) for(let b=0;b<=c.nx;b++){ const z=z0-LG.CL*(1-a/c.nz),   /* du fond vers l'avant : la face visible regarde le ciel */
         u=b/c.nx*2-1, x=lgCx(z)+Math.sign(u)*Math.pow(Math.abs(u),1.7)*W; p.setXYZ(k,x,lgH(x,z),z); uv.setXY(k,x/5,z/5);
        /* piste de glace bleutée, bord bien marqué, talus blancs */
        const q=Math.abs(x-lgCx(z)), e=q<LG.W-0.5?0:q<LG.W+0.75?1:2; if(co) co.setXYZ(k,e===0?0.6:e===1?0.24:1,e===0?0.8:e===1?0.52:1,e===1?0.92:1); k++; }
      p.needsUpdate=true; uv.needsUpdate=true; if(co) co.needsUpdate=true; c.m.geometry.computeVertexNormals(); }
    c.tr.forEach((o,k)=>{ const s=k%2?1:-1, z=z0-(k+Math.random())*LG.CL/c.tr.length, u=LG.W+3.2+Math.pow(Math.random(),1.4)*17, x=lgCx(z)+s*u, q=0.75+Math.random()*0.75; o.position.set(x,lgH(x,z)-0.15,z); o.scale.setScalar(q); o.rotation.y=Math.random()*6; });
    for(const o of c.it) this.scene.remove(o.g); c.it=[]; if(i===0) return;
    this.pose(c,i);
  },
  add(c,k,u,z,o){ const x=lgCx(z)+u, g=(k==='coin')?mk(this.coinG,this.coinM,false):this.pr[k].clone(); const up=k==='coin'?0.8+(o&&o.up||0):/mag|boost|shield|heart/.test(k)?1.0:0; g.position.set(x,lgH(x,z)+up,z); if(k==='coin') g.scale.y=1.35; this.scene.add(g); const it=Object.assign({k,g,u,x,z,y:g.position.y},o||{}); c.it.push(it); return it; },
  /* pose les obstacles : il reste toujours un passage libre d'au moins 2,6 m */
  pose(c,i){
    const z0=c.z0, r=Math.random; if(this.L&&z0-LG.CL<-this.L.len+14) return; const hard=this.L?this.L.h:Math.min(1,i/60), rows=i<3?1:2+(r()<hard?1:0), big=this.stage>=4?['crys','rock']:this.stage>=1?['tree','rock','man']:['rock','man'];
    if(i%4===0){ const u=(r()-0.5)*4.4, z=z0-6, w=1.75; this.add(c,'fr',u-w,z); this.add(c,'fb',u+w,z); c.it.push({k:'gate',g:new THREE.Group(),u,w,z}); for(let k=0;k<4;k++) this.add(c,'coin',u,z-1.5-k*1.6); }
    for(let q=0;q<rows;q++){
      const z=z0-LG.CL*((q+0.62)/rows)-(i%4===0?3:0), t=r();
      if(z<z0-LG.CL+1) continue;
      if(this.stage>1&&!(this.L&&this.L.av)&&r()<0.14){ const u=(r()-0.5)*3; this.add(c,'ball',u,z,{r:0.95,u0:u,mv:0.8+r()*0.4,am:1.7,ph:r()*6}); for(let k=0;k<3;k++) this.add(c,'coin',r()<0.5?-3.4:3.4,z+1.3-k*1.3); }
      else if(t<0.17){ const u=(r()-0.5)*3; this.add(c,'log',u,z,{r:1.75}); for(let k=0;k<3;k++) this.add(c,'coin',u,z+1.3-k*1.3,{up:k===1?1.5:0.9}); }
      else if(t<0.34){ const u=(r()-0.5)*4.5; this.add(c,'ramp',u,z); for(let k=0;k<6;k++) this.add(c,'coin',u,z-4-k*2,{up:[1.6,2.5,2.9,2.8,2.2,1.3][k]}); }
      else { const n=1+(r()<0.35+hard*0.5?1:0), gap=(r()-0.5)*6; for(let k=0;k<n;k++){ let u=(r()*2-1)*(LG.W-0.5); if(Math.abs(u-gap)<1.75) u=gap+(u<gap?-1:1)*(1.9+r()*0.8); if(Math.abs(u)>LG.W) continue; const kd=big[Math.floor(r()*big.length)]; const it=this.add(c,kd,u,z,{r:kd==='man'?0.85:kd==='tree'?0.7:1.05}); it.g.rotation.y=kd==='man'?0:r()*6; if(kd==='tree') it.g.scale.setScalar(0.72); }
        if(r()<0.7) for(let k=0;k<4;k++) this.add(c,'coin',clamp(gap,-LG.W+0.6,LG.W-0.6),z+3-k*1.7); }
    }
    if(i%5===2){ const pool=['mag','boost','shield']; if(this.hp<3) pool.push('heart','heart'); this.add(c,pool[Math.floor(r()*pool.length)],(r()-0.5)*6,z0-LG.CL*0.32); }
  },
  /* ---------- ciel ---------- */
  skyCol(d,force){
    const A=LG.ST; let i=0; while(i<A.length-1&&d>=A[i+1].n) i++; const a=A[i], b=A[Math.min(i+1,A.length-1)], f=a===b?0:clamp((d-(b.n-160))/160,0,1), k=i+f; if(!force&&Math.abs(k-(this._sk||0))<0.02) return; this._sk=k;
    const sc=this.scene, c=this.skyC||(this.skyC=makeCanvas(4,256)), g=c.getContext('2d'); const mix=(x,y)=>'#'+_lgA.set(x).lerp(_lgB.set(y),f).getHexString(), top=mix(a.top,b.top), bot=mix(a.bot,b.bot);
    if(this.skyDome&&this.skyDome.material.map){ const q=g.createLinearGradient(0,0,0,256); q.addColorStop(0,top); q.addColorStop(0.44,top); q.addColorStop(0.53,bot); q.addColorStop(1,bot); g.fillStyle=q; g.fillRect(0,0,4,256); const m=this.skyDome.material.map; m.image=c; m.needsUpdate=true; }
    if(sc.fog) sc.fog.color.set(bot); if(sc.background&&sc.background.set) sc.background.set(bot);
    const h=sc.userData.hemi, s=sc.userData.sun; if(h){ h.color.set(mix(a.hemi[0],b.hemi[0])); h.groundColor.set(mix(a.hemi[1],b.hemi[1])); h.intensity=lerp(a.hemi[2],b.hemi[2],f); } if(s){ s.color.set(mix(a.sun[0],b.sun[0])); s.intensity=lerp(a.sun[1],b.sun[1],f); }
  },
  pop(t){ const e=$('lgPop'); if(!e) return; e.textContent=t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  dist(){ return Math.floor(-this.z); },
  jump(v){ if(this.air) return; this.air=1; this.vy=v||6.4; this.ay=this.yy; this.jumps++; sfx('jump'); if(v) this.spin=1; },
  hit(it){
    if(this.inv>0||this.boost>0) { if(this.boost>0&&it){ this.smash(it); } return; }
    if(it) this.smash(it);
    if(this.shield){ this.shield=0; this.inv=1.2; sfx('boing'); this.pop('🛡️ Protégé !'); return; }
    this.hp--; this.inv=1.9; P.inv=1.9; this.combo=0; this.spd=Math.max(9,this.spd*(this.L&&S.ez.drive!==false?0.68:0.55)); flashHurt(); sfx('hurt'); this.shk=0.35; if(this.hp<=0) this.fin();
  },
  smash(it){ it.dead=1; this.scene.remove(it.g); burst(this.scene,it.x,it.y+0.8,it.z,it.k==='log'?'#c98b4f':it.k==='tree'?'#3fae6a':'#ffffff',10,5); sfx('brk'); },
  fin(){
    if(this.L) return lgFin(this,false); const F=S.luge, d=this.dist(), rec=d>F.best; this.over=true; if(rec) F.best=d; F.runs++; if(this.gates>F.gates) F.gates=this.gates; const b=Math.floor(d/40); if(b) addCoins(b); save(); if(rec&&d>50){ sfx('win'); confetti(this.scene,P.x,P.y+2,P.z); }
    showResult({icon:rec?'🏆':'🛷',title:rec?'Nouveau record : '+d+' m !':d+' mètres !',sub:LG.ST[this.stage].t+(rec?'':' · record : '+F.best+' m'),stats:[['🛷 Distance',d+' m'],['🚩 Portes',this.gates],['🤸 Sauts',this.jumps],['🪙 Pièces','+'+this.earned]]});
  },
  /* ---------- à chaque image ---------- */
  update(dt){
    this.t+=dt; if(this.wait){ this.place(dt); lgWait(this,dt); return; } const d=-this.z, goal=(S.ez.drive!==false?0.88:1)*(this.L?this.L.sp+d*0.003:Math.min(27,13+d*0.0075))*(this.boost>0?1.55:1); this.spd=lerp(this.spd,goal,damp(this.boost>0?3:0.9,dt)); this.z-=this.spd*dt;
    /* direction : clavier ou doigt (tx = place voulue sur la piste) */
    if(inp.x) this.tx=clamp(this.tx+inp.x*dt*9.5,-LG.W-0.4,LG.W+0.4);
    const o=this.x; this.x=lerp(this.x,this.tx,damp(9,dt)); this.vx=(this.x-o)/Math.max(dt,0.001);
    for(const k of ['inv','mag','boost']) this[k]=Math.max(0,this[k]-dt); this.shk=Math.max(0,(this.shk||0)-dt);
    if(this.air){ this.vy-=15*dt; this.ay+=this.vy*dt; }
    this.place(dt);
    /* rencontres */
    for(const c of this.chunks) for(const it of c.it){ if(it.dead) continue; if(it.mv){ it.u=it.u0+Math.sin(this.t*it.mv+it.ph)*it.am; it.x=lgCx(it.z)+it.u; it.g.position.set(it.x,lgH(it.x,it.z),it.z); it.g.rotation.z=-it.u*0.95; } const dz=it.z-this.z, dx=Math.abs(it.u-this.x);
      if(it.k==='gate'){ if(dz>0){ it.dead=1; this.gTot++; if(dx<it.w){ this.gates++; this.combo++; addCoins(this.combo%5===0?6:2); sfx('cp'); this.pop(this.combo%5===0?'🚩 '+this.combo+' portes de suite ! +6 🪙':'🚩 Porte ×'+this.combo); } else if(this.combo){ this.combo=0; } } continue; }
      if(it.k==='coin'){ it.g.rotation.y+=dt*3; if(this.mag>0&&dz>-9&&dz<1&&dx<6){ const k=damp(9,dt); it.u=lerp(it.u,this.x,k); it.z=lerp(it.z,this.z,k); it.y=lerp(it.y,this.yy+0.8,k); it.g.position.set(lgCx(it.z)+it.u,it.y,it.z); }
        if(Math.abs(dz)<1.1&&dx<0.95&&Math.abs(it.y-(this.yy+0.8))<1.25){ it.dead=1; this.scene.remove(it.g); addCoins(1); sfx('coin'); } continue; }
      if(/mag|boost|shield|heart/.test(it.k)){ it.g.rotation.y+=dt*2; it.g.position.y=it.y+Math.sin(this.t*3)*0.12; if(Math.abs(dz)<1.2&&dx<1.3&&this.yy-it.y<1){ it.dead=1; this.scene.remove(it.g); this.power(it.k); } continue; }
      if(it.k==='ramp'){ if(dz<1&&dz>-1&&dx<1.75&&!this.air){ this.jump(9.2+this.spd*0.08); it.dead=1; sfx('boing'); this.pop('🤸 Youhou !'); addCoins(2); } continue; }
      if(it.r&&Math.abs(dz)<(it.k==='log'?0.75:0.95)&&dx<it.r+0.42){ const h=it.k==='log'?0.75:it.k==='ball'?1.7:it.k==='rock'?1.15:it.k==='crys'?1.9:2.6; if(this.yy-lgH(it.x,it.z)<h) this.hit(it); if(this.over) return; } }
    /* recyclage des morceaux passés */
    for(const c of this.chunks) if(c.z0-LG.CL>this.z+14) this.fill(c,this.nx++);
    if(this.L&&lgLevel(this,dt)) return; const st=LG.ST; if(!this.L&&this.stage<st.length-1&&d>=st[this.stage+1].n){ this.stage++; banner(st[this.stage].t); addCoins(15); sfx('win'); }
    if(!this.L&&this.best0>60&&!this.recd&&d>this.best0){ this.recd=1; this.pop('🏆 Nouveau record !'); sfx('win'); }
    if(d>60) { const e=$('lgTip'); if(e) e.classList.add('off'); }
    this.skyCol(this.L?LG.ST[this.L.s].n:d); this.vent();
  },
  power(k){ vib(25); sfx('gem'); if(k==='mag'){ this.mag=9; this.pop('🧲 Aimant !'); } else if(k==='boost'){ this.boost=3.2; this.pop('🚀 Turbo !'); this.shk=0.2; } else if(k==='shield'){ this.shield=1; this.pop('🛡️ Bouclier !'); } else { this.hp=Math.min(3,this.hp+1); this.pop('❤️ +1 vie'); } },
  place(dt){
    const z=this.z, x=lgCx(z)+this.x, gy=lgH(x,z); if(!this.air) this.yy=gy; else if(this.ay<=gy){ this.air=0; this.yy=gy; this.spin=0; if(this.vy<-4){ burst(this.scene,x,gy+0.2,z,'#ffffff',8,3.5); this.shk=0.12; tone(220,90,0.12,'triangle',0.07); } } else this.yy=this.ay;
    const pt=-Math.atan((lgY(z)-lgY(z-1.5))/1.5), hd=Math.atan2(lgCx(z-2)-lgCx(z),2); this.pt=lerp(this.pt===undefined?pt:this.pt,this.air?pt*0.4+clamp(this.vy*0.03,-0.3,0.35):pt,dt?damp(9,dt):1);
    const ro=clamp(-this.vx*0.05,-0.5,0.5), yw=Math.PI-hd-clamp(this.vx*0.045,-0.5,0.5); let sp=0; if(this.spin&&this.air){ this.sp+=dt*7.4; sp=Math.min(TAU,this.sp); } else this.sp=0;
    this.sl.position.set(x,this.yy+0.02,z); this.sl.rotation.set(this.pt,yw+sp,ro); P.x=x; P.z=z; P.yaw=yw+sp; P.vx=P.vz=0; P.onGround=true; P.y=this.yy-0.2;
    if(PA){ PA.sit=true; PA.root.rotation.x=this.pt; PA.root.rotation.z=ro; if(this.air&&this.spin) PA.waveT=0.3; }
    this.fl.visible=this.boost>0; if(this.boost>0) this.fl.scale.set(1,1,0.8+Math.random()*0.6); this.bub.visible=!!this.shield||this.boost>0; this.sl.visible=this.inv<=0||Math.floor(this.inv*14)%2===0;
    /* neige soulevée */
    if(dt&&!this.air&&!this.over){ this.tr-=dt*this.spd; if(this.tr<=0){ this.tr=1.5; const s=Math.random()<0.5?-1:1; burst(this.scene,x+s*0.45,this.yy+0.12,z+1,this.boost>0?'#ffd23f':'#ffffff',1+(Math.abs(this.vx)>4?2:0),2.2); } }
  },
  /* vent : souffle doux qui monte avec la vitesse */
  vent(){ if(!AC||!S.sound) return; try{ if(!this.wn){ const s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=engNoise(); s.loop=true; f.type='bandpass'; f.frequency.value=500; f.Q.value=0.6; g.gain.value=0; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); this.wn={s,f,g}; } const v=clamp((this.spd-8)/24,0,1); this.wn.g.gain.setTargetAtTime(PAUSE?0:0.012+v*0.03,AC.currentTime,0.2); this.wn.f.frequency.setTargetAtTime(420+v*800,AC.currentTime,0.2); }catch(e){} },
  ventStop(){ if(this.wn&&AC){ const w=this.wn; this.wn=null; try{ w.g.gain.setTargetAtTime(0,AC.currentTime,0.08); w.s.stop(AC.currentTime+0.5); }catch(e){} } },
  idle(dt){ this.t+=dt; this.spd=lerp(this.spd,0,damp(2.5,dt)); this.z-=this.spd*dt; for(const c of this.chunks) if(c.z0-LG.CL>this.z+14) this.fill(c,this.nx++); if(this.air){ this.vy-=15*dt; this.ay+=this.vy*dt; } this.inv=0; this.place(dt); this.ventStop(); },
  camUpd(dt){
    if(PAUSE&&this.wn) this.vent();
    const z=this.z, land=innerWidth>innerHeight, back=land?6.4:7.6, cx=lgCx(z+back)*0.35+lgCx(z)*0.65+this.x*0.72, y=lgY(z+back*0.4)+(land?3.3:4.1); this.cy=this.cy===undefined?y:lerp(this.cy,y+Math.max(0,this.yy-lgY(z))*0.45,damp(8,dt)); this.cx=this.cx===undefined?cx:lerp(this.cx,cx,damp(7,dt));
    const k=this.shk>0?this.shk*0.5:0; camera.position.set(this.cx+(Math.random()-0.5)*k,this.cy+(Math.random()-0.5)*k,z+back); camera.lookAt(lgCx(z-9)*0.6+lgCx(z)*0.4+this.x*0.5,lgY(z-9)+1.1,z-9);
    const f=60+clamp((this.spd-13)*0.75,0,16); if(Math.abs(camera.fov-f)>0.3){ camera.fov=lerp(camera.fov,f,damp(4,dt)); camera.updateProjectionMatrix(); }
    this.pk.position.set(camera.position.x,camera.position.y-30,z); const n=this.L?(this.L.s===3||this.L.s===4?1:0):clamp((-z-1600)/300,0,1); this.au.visible=n>0.01; if(n>0.01){ this.au.position.set(camera.position.x,camera.position.y+70,z); this.au.material.opacity=n*(0.75+Math.sin(this.t*0.8)*0.2); this.auT.offset.x=this.t*0.012; }
  },
  /* ---------- doigt ---------- */
  onDown(x,y){ this.dr={x,y,t:performance.now()}; },
  onMoveP(x){ const d=this.dr; if(!d||this.over) return; this.tx=clamp(this.tx+(x-d.x)/Math.min(innerWidth,520)*13,-LG.W-0.4,LG.W+0.4); d.x=x; },
  onUp(){ this.dr=null; },
  onTap(){ if(!this.wait) this.jump(); }, onAction(){ if(!this.wait) this.jump(); }, onKey(c){ if(this.wait) return; if(c==='Space'||c==='ArrowUp') this.jump(); },
  hud(){ setText('lgD',this.L?Math.min(this.dist(),this.L.len)+'/'+this.L.len+' m':this.dist()+' m'); setText('lgM',lgPos(this)); setText('lgH','❤️'.repeat(Math.max(0,this.hp))+'🤍'.repeat(3-Math.max(0,this.hp))); setText('lgG','🚩 '+this.gates); setText('lgPow',(this.mag>0?'🧲 '+Math.ceil(this.mag)+' ':'')+(this.boost>0?'🚀 ':'')+(this.shield?'🛡️':'')); },
  /* en ligne : le copain descend sur sa luge ; caché quand il passe entre la caméra et moi */
  netDraw(p,dt){ netDrawDefault(this,p,dt); const A=p.A; if(!A.lgS){ A.lgS=this.sl.children[0].clone(); A.lgS.position.y=0.22; A.root.add(A.lgS); } const d=p.z-P.z; if(d>0.7&&d<14) A.root.position.y-=90; },
  netScore(){ return '🛷 '+this.dist()+' m'; },
  /* quitter en pleine descente garde aussi le record */
  stop(){ if(!this.over&&this.t>0&&!this.L){ const F=lugeS(); F.best=Math.max(F.best,this.dist()); F.gates=Math.max(F.gates,this.gates); saveSoon(); } this.ventStop(); if(PA){ PA.sit=false; PA.root.rotation.x=PA.root.rotation.z=0; } }
};
GAME_EXTRA.unshift({id:'luge',ic:'🛷',t:'Luge des Cimes',d:'6 pistes, des courses contre 3 créatures, une avalanche… et la grande descente sans fin !',bg:'linear-gradient(140deg,#38bdf8,#6366f1)',
  best:()=>{ const F=lugeS(), n=nivStars('lg'); return n?'⭐ '+n+'/18'+(F.best?' · 🏆 '+F.best+' m':''):F.best?'🏆 Record : '+F.best+' m':'Nouveau !'; }});
TUTO.luge=[{g:'none',t:'🛷 Luge des Cimes : descends le plus loin possible !'},{g:'swipe',t:'Glisse ton doigt à gauche ou à droite pour tourner.'},{g:'tap',at:{x:0.5,y:0.55},t:'Touche l\'écran pour sauter par-dessus les troncs.'},
  {g:'none',t:'🚩 Passe entre les drapeaux rouge et bleu, et saute sur les tremplins jaunes !'},{g:'none',t:'🧲 Aimant, 🚀 turbo, 🛡️ bouclier : attrape les bulles. C\'est parti !'}];
SONGS.luge={bpm:142,root:64,scale:[0,2,4,7,9],lead:'triangle',bass:'triangle',prog:[0,3,4,2],mel:[0,2,4,null,5,4,2,null, 4,5,7,null,5,null,4,null, 7,5,4,2,4,null,2,0, 2,null,4,null,0,null,null,null],drum:'k.h.s.hhk.h.s.h.',vol:0.65,pluck:true};
