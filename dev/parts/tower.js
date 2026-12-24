/* =========================================================
   45. Tour des Nuages 🏢 (jeu n° 15) : des blocs glissent au-dessus
       de la tour, on touche l'écran pour les lâcher. Ce qui dépasse
       tombe, un lâcher parfait fait grandir la tour. On monte du parc
       jusqu'aux nuages, au coucher du soleil, à la nuit puis à l'espace.
       Le héros suit la tour dans sa montgolfière.
   ========================================================= */
const TW={H:0.5, S0:3.2, R:4.4, YAW:0.785,
  ST:[{n:0, t:'☀️ Le parc',             bg:'#8fd3ff', hemi:['#ffffff','#7fb069',0.66], sun:['#fff3d6',0.8]},
      {n:14,t:'☁️ Dans les nuages !',   bg:'#b4cdfa', hemi:['#ffffff','#a8bde0',0.72], sun:['#ffffff',0.8]},
      {n:28,t:'🌅 Le coucher de soleil', bg:'#ff9f70', hemi:['#ffd9b4','#7a4f86',0.62], sun:['#ffb27a',0.85]},
      {n:42,t:'🌙 La nuit étoilée',      bg:'#24215c', hemi:['#a4adff','#2a1f4a',0.56], sun:['#c9d2ff',0.6]},
      {n:56,t:'🚀 L\'espace !',          bg:'#080a1f', hemi:['#c8ccff','#151230',0.58], sun:['#ffffff',0.78]},
      {n:75,t:'🪐 Près des planètes',    bg:'#160c34', hemi:['#e4ccff','#1a1030',0.62], sun:['#ffe9c8',0.82]}]};
const _twC1=new THREE.Color(), _twC2=new THREE.Color();
function twColor(n){ return new THREE.Color().setHSL(((n*0.047)+0.55)%1,0.72,0.6); }
/* bloc arrondi avec couleurs par sommet (le dessus un peu plus clair) : tous les blocs partagent la même matière,
   on peut donc fusionner les étages du bas en un seul objet (staticMerge) */
function twGeo(w,d,col){
  const g=ROUND?roundBoxGeo(w,TW.H,d,0.2,3):new THREE.BoxGeometry(w,TW.H,d), n=g.attributes.normal, c=new Float32Array(n.count*3), top=col.clone().offsetHSL(0,-0.08,0.1);
  for(let i=0;i<n.count;i++){ const k=n.getY(i)>0.6?top:col; c[i*3]=k.r; c[i*3+1]=k.g; c[i*3+2]=k.b; }
  g.setAttribute('color',new THREE.BufferAttribute(c,3)); g.userData.own=true; return g;
}
function twMat(){ return matC('twBlk',()=>new THREE.MeshLambertMaterial({vertexColors:true,map:tileTex})); }
function twBalloon(){
  const g=new THREE.Group(), cols=['#ff4f8b','#ffd23f','#3ad17a','#4f7bff'];
  const bk=mk(box(1.5,0.7,1.5),lam('#a8763f')); bk.position.y=0.35; g.add(bk);
  const rim=mk(box(1.6,0.14,1.6),lam('#8a5a2b')); rim.position.y=0.72; g.add(rim);
  for(const [x,z] of [[-0.68,-0.68],[0.68,-0.68],[-0.68,0.68],[0.68,0.68]]){ const r=mk(cyl(0.03,0.03,2.3,6),lam('#6b4a1e'),false); r.position.set(x*0.9,1.85,z*0.9); g.add(r); }
  const env=new THREE.Group(); env.position.y=5.0; g.add(env);   /* assez haut pour voir le héros dans la nacelle */
  for(let i=0;i<8;i++){ const s=new THREE.Mesh(new THREE.SphereGeometry(1.75,10,14,i/8*TAU,TAU/8),lam(cols[i%4])); s.geometry.userData.own=true; s.castShadow=true; s.scale.y=1.18; env.add(s); }
  const nk=mk(cyl(0.55,0.35,0.5,14),lam('#ff4f8b')); nk.position.y=2.95; g.add(nk);
  const fl=new THREE.Mesh(cone(0.18,0.5,10),new THREE.MeshBasicMaterial({color:'#ffb020'})); fl.material.userData.own=true; fl.position.y=2.6; g.add(fl);
  return {g,fl};
}
GAMES.tower={
  hint:'Espace, Entrée ou clic : lâcher le bloc',
  hudHTML:'<div class="pill">🏢 <b id="twN">0</b></div><div class="pill" id="twC">✨ ×0</div><div class="pill" id="twB">🎈 1</div><div class="pill ia" id="twR" role="button">🏆 0</div>',
  far:420, bloom:0.42, bloomTh:0.84, noAutoCam:true,
  introS:'Touche l\'écran au bon moment pour empiler !', tutoReady(){ return !this.wait; },
  start(){
    this.frozen=true; this.L=null; this.wait=0; this.used=0; this.bt=[]; this.n=0; this.perf=0; this.combo=0; this.bestCombo=0; this.bal=1; this.blocks=[]; this.falls=[]; this.batched=0;
    this.stage=0; this.endT=-1; this.help=S.ez.aim!==false; this.camY=0; this.balY=0; this.t=0; this.popT=0;
    const sc=this.scene, sun=setupScene(sc,'#8fd3ff','#cfeaff',60,230);
    if(sc.background&&sc.background.isTexture) sc.background.dispose(); sc.background=new THREE.Color(TW.ST[0].bg); sc.fog.color.copy(sc.background);
    sun.shadow.camera.far=160; this.sunOff=[10,26,14];
    this.world();
    const base=mk(box(TW.S0+0.8,1.2,TW.S0+0.8),lam('#f4f1e8')); base.position.y=-0.6; sc.add(base);
    const step=mk(box(TW.S0+2.2,0.4,TW.S0+2.2),lam('#d9d3c4')); step.position.y=-1.0; sc.add(step);
    this.top={x:0,z:0,w:TW.S0,d:TW.S0,y:0};
    const B=twBalloon(); this.bal3=B; sc.add(B.g);
    this.balPos();
    P.yaw=0.9;   /* le héros regarde la caméra et la tour */
    gxSet('<div id="twPop" class="twPop"></div><div class="twTip" id="twTip">👆 Touche l\'écran pour lâcher le bloc</div>');
    twStart(this);
  },
  /* le parc, la petite ville, les nuages, les étoiles et une planète à anneaux */
  world(){
    const sc=this.scene, rnd=Math.random;
    const gr=mk(cyl(90,90,1,48),lam('#7cc96a'),false); gr.position.y=-1.7; sc.add(gr);
    const pl=mk(cyl(7.5,7.5,0.3,40),lam('#e9e4d8'),false); pl.position.y=-1.1; sc.add(pl);
    const path=mk(box(2.4,0.2,60),lam('#e9e4d8'),false); path.position.set(0,-1.15,34); sc.add(path);
    const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), s=new THREE.Vector3(), col=new THREE.Color(), e=new THREE.Euler();
    const HN=70, hs=new THREE.InstancedMesh(boxS(1,1,1),lam('#ffffff'),HN), rf=new THREE.InstancedMesh(cone(0.78,1,4),lam('#ffffff'),HN);
    const pal=['#ffd6a5','#fdffb6','#caffbf','#9bf6ff','#a0c4ff','#ffc6ff','#ffadad','#fffffc'], rpal=['#e85d5d','#d9644a','#7a5cff','#3a86ff','#2a9d8f'];
    for(let i=0;i<HN;i++){ let a,r; do{ a=rnd()*TAU; r=14+rnd()*46; }while(Math.abs(Math.sin(a))<0.12&&Math.cos(a)>0); /* pas sur l'allée */
      const w=1.6+rnd()*2.2, h=1.4+rnd()*(r<30?2.6:5), d=1.6+rnd()*2.2, x=Math.sin(a)*r, z=Math.cos(a)*r;
      q.setFromEuler(e.set(0,a,0)); m4.compose(v.set(x,-1.2+h/2,z),q,s.set(w,h,d)); hs.setMatrixAt(i,m4); hs.setColorAt(i,col.set(pal[i%pal.length]));
      q.setFromEuler(e.set(0,a+Math.PI/4,0)); m4.compose(v.set(x,-1.2+h+0.45,z),q,s.set(Math.max(w,d)*0.95,0.9,Math.max(w,d)*0.95)); rf.setMatrixAt(i,m4); rf.setColorAt(i,col.set(rpal[i%rpal.length])); }
    hs.castShadow=hs.receiveShadow=true; rf.castShadow=true; sc.add(hs); sc.add(rf);
    const TN=90, tk=new THREE.InstancedMesh(cyl(0.16,0.22,1,8),lam('#8a5a2b'),TN), lf=new THREE.InstancedMesh(sph(1),lam('#ffffff'),TN), lc=['#3fae4a','#2f9a44','#5cc95a'];
    for(let i=0;i<TN;i++){ const a=rnd()*TAU, r=8+rnd()*60, x=Math.sin(a)*r, z=Math.cos(a)*r, k=0.7+rnd()*0.6;
      m4.compose(v.set(x,-1.2+0.6*k,z),q.identity(),s.set(k,1.2*k,k)); tk.setMatrixAt(i,m4);
      m4.compose(v.set(x,-1.2+1.6*k,z),q,s.set(0.95*k,0.85*k,0.95*k)); lf.setMatrixAt(i,m4); lf.setColorAt(i,col.set(lc[i%3])); }
    tk.castShadow=lf.castShadow=true; sc.add(tk); sc.add(lf);
    /* nuages : de 5 à 22 m de haut, ils tournent doucement autour de la tour */
    this.clouds=new THREE.Group(); sc.add(this.clouds);
    const cm=lam('#ffffff');
    for(let i=0;i<26;i++){ const c=new THREE.Group(), n=3+Math.floor(rnd()*3);
      for(let j=0;j<n;j++){ const b=new THREE.Mesh(sph(1),cm); const k=0.8+rnd()*0.9; b.scale.set(k*1.3,k*0.8,k); b.position.set((j-n/2)*1.1,rnd()*0.4,rnd()*0.8-0.4); c.add(b); }
      const a=rnd()*TAU, r=18+rnd()*28; c.position.set(Math.sin(a)*r,5+rnd()*19,Math.cos(a)*r);   /* jamais tout contre la caméra */ c.rotation.y=rnd()*TAU; c.scale.setScalar(0.9+rnd()*1.1);
      staticMerge(c); c.traverse(o=>{ if(o.isMesh){ o.castShadow=false; } }); this.clouds.add(c); }
    /* étoiles (apparaissent la nuit) */
    const SN=700, sp=new Float32Array(SN*3);
    for(let i=0;i<SN;i++){ const u=rnd()*2-1, a=rnd()*TAU, r=180, k=Math.sqrt(1-u*u); sp[i*3]=Math.cos(a)*k*r; sp[i*3+1]=Math.abs(u)*r*0.9+10; sp[i*3+2]=Math.sin(a)*k*r; }
    const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(sp,3)); sg.userData.own=true;
    const sm=new THREE.PointsMaterial({color:'#ffffff',size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}); sm.userData.own=true;
    this.stars=new THREE.Points(sg,sm); this.stars.frustumCulled=false; sc.add(this.stars);
    /* planète à anneaux */
    const pg=new THREE.Group(); pg.position.set(-120,70,-150);
    const pm=new THREE.MeshLambertMaterial({color:'#c99cff',emissive:'#3a1d6b',fog:false}); pm.userData.own=true;
    const pgeo=new THREE.SphereGeometry(24,32,20); pgeo.userData.own=true; pg.add(new THREE.Mesh(pgeo,pm));
    const rgm=new THREE.MeshBasicMaterial({color:'#ffd9a0',side:THREE.DoubleSide,transparent:true,opacity:0.75,fog:false}); rgm.userData.own=true;
    const rgeo=new THREE.RingGeometry(31,44,48); rgeo.userData.own=true; const ring=new THREE.Mesh(rgeo,rgm); ring.rotation.x=-1.2; ring.rotation.y=0.3; pg.add(ring);
    const mgeo=new THREE.SphereGeometry(5,18,12); mgeo.userData.own=true; const moon=new THREE.Mesh(mgeo,pm); moon.position.set(52,-18,20); pg.add(moon);
    pg.visible=false; sc.add(pg); this.planet=pg;
  },
  /* derrière la tour, un peu à gauche et plus haut : toujours dans l'image, même sur un téléphone en hauteur, et jamais sur le chemin des blocs */
  balPos(){ const B=this.bal3.g; B.position.set(-4.4,this.balY+1.2+Math.sin(this.t*1.3)*0.12,-2.7); P.x=B.position.x; P.y=B.position.y+0.72; P.z=B.position.z; P.vx=P.vz=P.vy=0; P.onGround=true; },
  spawn(){
    const T=this.top, ax=this.n%2?'z':'x', side=Math.floor(this.n/2)%2?1:-1, col=this.L?twPal(this.L,this.n):twColor(this.n);
    const m=new THREE.Mesh(twGeo(T.w,T.d,col),twMat()); m.castShadow=true; m.receiveShadow=true;
    const c={m,ax,col,x:T.x,z:T.z,dir:-side,pos:side*TW.R,st:'move'};
    if(ax==='x') c.x=T.x+c.pos; else c.z=T.z+c.pos;
    m.position.set(c.x,T.y+TW.H/2,c.z); this.scene.add(m); this.cur=c;
    this.speed=(this.L?Math.min(5.2,this.L.sp+0.035*this.n):Math.min(5.2,2.0+0.05*this.n))*(this.help?0.82:1); if(this.L) c.ph=0;
  },
  drop(){
    const c=this.cur; if(this.over||this.wait||!c||c.st!=='move') return; c.m.visible=true;
    const T=this.top, ax=c.ax, size=ax==='x'?T.w:T.d, tol=this.help?0.17:0.1;
    let off=ax==='x'?c.x-T.x:c.z-T.z, perfect=false, saved=false;
    if(Math.abs(off)<=tol){ perfect=true; off=0; }
    else if(size-Math.abs(off)<=0.05){
      if(this.bal>0){ this.bal--; this.used++; saved=true; off=0; banner('🎈 Ton ballon de secours t\'a sauvé !'); sfx('boing'); vib(40); confetti(this.scene,c.m.position.x,c.m.position.y,c.m.position.z); }
      else return this.miss();
    }
    let w=T.w, d=T.d, x=T.x, z=T.z;
    if(off!==0){ const keep=size-Math.abs(off), sg=Math.sign(off), cx=(ax==='x'?T.x:T.z)+off/2, fc=cx+sg*(keep/2+Math.abs(off)/2);
      if(ax==='x'){ w=keep; x=cx; this.fall(Math.abs(off),d,fc,z,T.y+TW.H/2,c.col,sg,0); }
      else { d=keep; z=cx; this.fall(w,Math.abs(off),x,fc,T.y+TW.H/2,c.col,0,sg); }
      this.combo=0; sfx('brk'); tone(230,150,0.12,'triangle',0.06);
    } else if(perfect){ this.combo++; this.perf++; this.bestCombo=Math.max(this.bestCombo,this.combo);
      if(this.combo>=3){ if(w<d) w=Math.min(TW.S0,w+0.14); else d=Math.min(TW.S0,d+0.14); }   /* le côté le plus petit regrandit */
      tone(523*Math.pow(2,Math.min(this.combo,12)/12),784*Math.pow(2,Math.min(this.combo,12)/12),0.16,'triangle',0.06); vib(15);
      this.pop(this.combo>=3?'✨ Parfait ×'+this.combo+' : la tour grandit !':'✨ Parfait !');
      this.ring(x,T.y,z,w,d);
      if(this.combo>=3) PA.waveT=1.3;
    } else { this.combo=0; tone(220,140,0.12,'triangle',0.06); }
    /* le bloc posé prend sa nouvelle taille */
    const old=c.m.geometry; c.m.geometry=twGeo(w,d,c.col); old.dispose();
    c.m.position.set(x,T.y+TW.H/2,z); c.st='set'; this.blocks.push(c.m);
    this.top={x,z,w,d,y:T.y+TW.H}; this.n++;
    addCoins(perfect?2:1);
    if(this.n%10===0){ addCoins(5); sfx('win'); confetti(this.scene,x,this.top.y+1,z); PA.waveT=1.3; this.pop('🏢 '+this.n+' blocs ! +5 🪙'); }
    const st=this.L?0:TW.ST.findIndex((s,i)=>i>this.stage&&this.n>=s.n); if(st>0){ this.stage=st; banner(TW.ST[st].t); }
    if(this.n===1){ const tp=$('twTip'); if(tp) tp.classList.add('off'); }
    this.batch();
    if(this.L&&this.n>=this.L.h) return twWin(this);
    this.spawn();
  },
  /* les étages du bas sont fusionnés par paquets de 12 : la tour peut monter très haut sans ralentir */
  batch(){
    if(this.blocks.length-this.batched<24) return;
    const g=new THREE.Group(), list=this.blocks.slice(this.batched,this.batched+12), geos=list.map(m=>m.geometry);
    for(const m of list) g.add(m);
    this.scene.add(g); staticMerge(g); this.bt.push(g); geos.forEach(ge=>ge.dispose()); this.batched+=12;
  },
  fall(w,d,x,z,y,col,sx,sz){
    const m=new THREE.Mesh(twGeo(w,d,col),twMat()); m.castShadow=true; m.position.set(x,y,z); this.scene.add(m);
    this.falls.push({m,vx:sx*1.6,vy:0.5,vz:sz*1.6,rx:sz*rand(2,4),rz:-sx*rand(2,4),t:0});
  },
  ring(x,y,z,w,d){
    const geo=new THREE.RingGeometry(0.5,0.62,40); geo.userData.own=true; const mt=new THREE.MeshBasicMaterial({color:'#fff6b0',transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false}); mt.userData.own=true;
    const r=new THREE.Mesh(geo,mt); r.rotation.x=-Math.PI/2; r.position.set(x,y+TW.H+0.02,z); r.scale.set(w,d,1); this.scene.add(r);
    this.falls.push({m:r,ring:1,t:0,w,d});
  },
  pop(t){ const e=$('twPop'); if(!e) return; e.textContent=t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  miss(){
    const c=this.cur; c.st='fall'; this.cur=null;
    this.falls.push({m:c.m,vx:(c.ax==='x'?Math.sign(c.pos||1):0)*2,vy:0.5,vz:(c.ax==='z'?Math.sign(c.pos||1):0)*2,rx:rand(-3,3),rz:rand(-3,3),t:-1.5});
    sfx('hurt'); vib(80); this.endT=0; this.over=true; if(this.L) return twLose(this);
    const rec=this.n>(S.best.tower||0); if(rec) S.best.tower=this.n; save();
    showResult({icon:rec?'🏆':'🏢',title:rec?'Nouveau record : '+this.n+' blocs !':'Ta tour : '+this.n+' blocs',
      sub:TW.ST[this.stage].t+(rec?'':' · record : '+(S.best.tower||0)),
      stats:[['🏢 Blocs',this.n],['✨ Parfaits',this.perf],['🔥 Meilleure série',this.bestCombo],['🪙 Pièces',this.earned]]});
  },
  update(dt){ this.tick(dt); },
  idle(dt){ this.tick(dt); },
  tick(dt){
    this.t+=dt; const c=this.cur;
    if(c&&c.st==='move'&&!this.over&&!this.wait){
      c.pos+=c.dir*this.speed*(this.L?twMod(this,c,dt):1)*dt; if(c.pos>TW.R){ c.pos=TW.R; c.dir=-1; } if(c.pos<-TW.R){ c.pos=-TW.R; c.dir=1; }
      if(c.ax==='x') c.x=this.top.x+c.pos; else c.z=this.top.z+c.pos; c.m.position.x=c.x; c.m.position.z=c.z; }
    for(let i=this.falls.length-1;i>=0;i--){ const f=this.falls[i]; f.t+=dt;
      if(f.ring){ const k=1+f.t*2.2; f.m.scale.set(f.w*k,f.d*k,1); f.m.material.opacity=Math.max(0,0.9-f.t*1.8); if(f.t>0.5){ this.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); this.falls.splice(i,1); } continue; }
      if(f.t<0) continue;
      f.vy-=20*dt; f.m.position.x+=f.vx*dt; f.m.position.y+=f.vy*dt; f.m.position.z+=f.vz*dt; f.m.rotation.x+=f.rx*dt; f.m.rotation.z+=f.rz*dt;
      if(f.t>2.6||f.m.position.y<-4){ this.scene.remove(f.m); f.m.geometry.dispose(); this.falls.splice(i,1); } }
    this.balY=lerp(this.balY,this.top.y,damp(2.2,dt)); this.balPos();
    if(this.bal3){ this.bal3.fl.scale.setScalar(0.8+Math.sin(this.t*20)*0.15+0.1); }
    if(this.clouds) this.clouds.rotation.y+=dt*0.02;
    if(this.end2) twEnd(this,dt);
    this.sky(dt);
  },
  /* ciel : la couleur change avec la hauteur, les étoiles et la planète apparaissent */
  sky(){
    const n=this.L?this.L.sk+this.n*(this.L.sg||0.4):this.n, S_=TW.ST; let i=0; while(i<S_.length-1&&n>=S_[i+1].n) i++;
    const a=S_[i], b=S_[Math.min(i+1,S_.length-1)], f=b===a?0:Math.max(0,Math.min(1,(n-a.n-(b.n-a.n)*0.5)/((b.n-a.n)*0.5)));
    const sc=this.scene; sc.background.copy(_twC1.set(a.bg)).lerp(_twC2.set(b.bg),f); sc.fog.color.copy(sc.background);
    const h=sc.userData.hemi, s=sc.userData.sun;
    if(h){ h.color.copy(_twC1.set(a.hemi[0])).lerp(_twC2.set(b.hemi[0]),f); h.groundColor.copy(_twC1.set(a.hemi[1])).lerp(_twC2.set(b.hemi[1]),f); h.intensity=lerp(a.hemi[2],b.hemi[2],f); }
    if(s){ s.color.copy(_twC1.set(a.sun[0])).lerp(_twC2.set(b.sun[0]),f); s.intensity=lerp(a.sun[1],b.sun[1],f); }
    const night=Math.max(0,Math.min(1,(n-36)/14)); this.stars.material.opacity=night; this.stars.visible=night>0.01; this.stars.position.y=this.camY;
    this.planet.visible=n>=50; if(this.planet.visible){ this.planet.position.y=this.camY+60; this.planet.rotation.y+=0.0008; }
  },
  camUpd(dt){
    const over=this.over&&this.endT>=0;
    if(over) this.endT+=dt;
    const k=damp(over?1.2:3,dt), tgt=over?this.top.y*0.5:this.top.y;
    this.camY=lerp(this.camY,tgt,k);
    const D=over?Math.max(13,this.top.y*1.25+6):12.5+Math.min(3,this.n*0.03), y=this.camY+(over?3:5.4);
    this.camD=lerp(this.camD||D,D,k);
    const yw=TW.YAW+(this.L&&this.L.mod==='tourne'&&!this.over?Math.sin(this.t*0.45)*0.6:0); camera.position.set(Math.sin(yw)*this.camD,y,Math.cos(yw)*this.camD); camera.lookAt(0,this.camY+0.5,0);
  },
  onDown(){ this.drop(); },
  onAction(){ this.drop(); },
  onKey(code){ if(code==='Space') this.drop(); },
  hud(){ setText('twN',this.n); setText('twC','✨ ×'+this.combo); setText('twB','🎈 '+this.bal); setText('twR',this.L?this.L.ic+' '+this.n+'/'+this.L.h:'🏆 '+Math.max(S.best.tower||0,this.n)); },
  netHide(){ return true; },   /* en ligne : chacun chez soi, on compare les scores */
  netScore(){ return '🏢 '+this.n; },
  stop(){ this.cur=null; this.falls=[]; }
};
GAME_EXTRA.push({id:'tower',ic:'🏢',t:'Tour des Nuages',d:'9 chantiers à finir (gâteau géant, phare, fusée…) et la tour sans fin jusqu\'aux planètes !',bg:'linear-gradient(140deg,#4fc3ff,#b06bff)',
  best:()=>{ const n=nivStars('tw'); return n?'⭐ '+n+'/27'+(S.best.tower?' · 🏢 '+S.best.tower:''):S.best.tower?'🏢 Record : '+S.best.tower+' blocs':'Nouveau !'; }});
TUTO.tower=[{g:'none',t:'🏢 Tour des Nuages : empile les blocs le plus haut possible !'},
  {g:'tap',at:{x:0.5,y:0.5},t:'Touche l\'écran quand le bloc qui glisse est juste au-dessus de la tour.'},
  {g:'none',t:'✂️ Le morceau qui dépasse tombe. ✨ Trois blocs parfaits de suite et la tour grandit !'},
  {g:'none',t:'🎈 Si tu rates, ton ballon de secours te sauve une fois. Monte jusqu\'aux étoiles !'}];
SONGS.tower={bpm:118,root:65,scale:[0,2,4,7,9],lead:'triangle',bass:'sine',prog:[0,2,3,1],mel:[0,2,4,null,2,4,5,null, 4,null,2,1,0,null,null,null, 0,2,4,5,7,5,4,2, 1,null,2,null,0,null,null,null],drum:'k..hk.h.k.kh..h.',vol:0.7,pluck:true};
