/* =========================================================
   29. Monde de Blocs : drone sous-marin, tirs, monstres marins, système solaire
   - Drone sous-marin 🤿 (172) : ⚔️ près de l'eau = il plonge. Même pilotage que
     le drone du ciel (joystick, ▲ ▼), batterie S.mc.st.dsb, phare, portée 90 m.
   - Les deux drones tirent des balles : ⚔️ (garder appuyé = rafale), visée
     automatique douce vers le monstre le plus proche ; 📸 est dans la barre du drone.
   - Fusil à balles 🎯 (155) : rafales en gardant ⚔️ ou le doigt appuyé.
   - Monstres marins (this.smon) dans l'eau profonde : Krakos 🦑, Serpent des
     abysses 🐍, Poisson-lanterne géant 🐡. Ils chassent le nageur et le drone
     sous-marin ; balles, flèches, roquettes et épée les touchent. S.mc.st.smk.
   - Système solaire : Soleil (trop chaud, on ne peut pas s'approcher), Mercure,
     Vénus, Mars, Jupiter (gaz) + Europe, Saturne (gaz, anneaux) + Titan,
     Uranus et Neptune (gaz) + bases d'observation. Bouton 🌌 en fusée dans
     l'espace : saut en hyperespace vers l'astre choisi, avec un fait à apprendre.
   ========================================================= */
MITEMS[172]={n:'Drone sous-marin',ic:'🤿',sdrone:1,price:220,d:'Prends-le en main près de l\'eau et appuie sur ⚔️ : il plonge, éclaire et tire.'};
MWPN[155]={k:'rifle',n:'Fusil à balles',ic:'🎯',price:70,cd:0.12,dmg:3,spd:95,col:'#ffd23f',mesh:['sniper',1],d:'Rafales de balles, même sous l\'eau : garde le doigt appuyé !'};
MITEMS[155]={n:MWPN[155].n,ic:MWPN[155].ic,wpn:MWPN[155],price:MWPN[155].price};
const DBUL={k:'dbul',dmg:3,spd:85,col:'#ffd23f'};
const SMON={
  krakos:{n:'Krakos',ic:'🦑',hp:36,r:1.9,sp:2.7,dmg:3,coins:25,col:'#8e4fd6'},
  serpent:{n:'Serpent des abysses',ic:'🐍',hp:28,r:1.1,sp:4.3,dmg:2,coins:20,col:'#1fa38a'},
  lanterne:{n:'Poisson-lanterne géant',ic:'🐡',hp:18,r:1.3,sp:3.5,dmg:2,coins:15,col:'#3b3f6e'}};
/* astres en plus (on peut s'y poser) et faits à apprendre */
{ const F={moon:'La Lune tourne autour de la Terre. Des astronautes y ont marché en 1969 !',
    mars:'Mars, la planète rouge. Des robots l\'explorent pour de vrai !',
    ice:'Europe, une lune de Jupiter, est couverte de glace. Il y a peut-être un océan dessous !',
    station:'Une station spatiale tourne autour de la Terre : des astronautes y vivent.'};
  for(const B of SPACE){ if(F[B.id]) B.fact=F[B.id]; if(B.id==='mars'){ B.n='Mars'; B.sur='sur Mars'; } if(B.id==='ice'){ B.n='Europe'; B.ic='🧊'; B.sur='sur Europe'; } }
  SPACE.push(
    {id:'mercury',n:'Mercure',ic:'⚪',x:2150,z:-250,y:300,R:36,top:'#a9a9ad',side:'#77777d',deco:'#5c5c62',grav:0.38,sur:'sur Mercure',fact:'Mercure est la planète la plus proche du Soleil, et la plus petite.'},
    {id:'venus',n:'Vénus',ic:'🟡',x:1500,z:480,y:300,R:50,top:'#e8c27a',side:'#c4904a',deco:'#a8642e',grav:0.9,sur:'sur Vénus',fact:'Vénus est la planète la plus chaude : il y fait plus de 400 °C !'},
    {id:'titan',n:'Titan',ic:'🟤',x:-1950,z:1550,y:300,R:44,top:'#d99a4e',side:'#a8682e',deco:'#5e3a1c',grav:0.4,sur:'sur Titan',fact:'Titan, la plus grande lune de Saturne, a des lacs… de méthane !'},
    {id:'uranusb',n:'Base d\'Uranus',ic:'🛰️',x:-2700,z:-1300,y:300,R:18,top:'#c9ced8',side:'#6f7686',deco:'#3fd0e0',grav:1,station:1,sur:'à la base d\'Uranus',fact:'Uranus tourne couchée sur le côté, comme une balle qui roule !'},
    {id:'neptuneb',n:'Base de Neptune',ic:'🛰️',x:-3300,z:800,y:300,R:18,top:'#c9ced8',side:'#6f7686',deco:'#3f6fe0',grav:1,station:1,sur:'à la base de Neptune',fact:'Neptune est la planète la plus loin du Soleil. Ses vents sont les plus forts !'});
}
const SOLAR=[
  {id:'sun',n:'Soleil',ic:'☀️',x:3300,y:360,z:0,R:460,sun:1,fact:'Le Soleil est une étoile. Il est si chaud qu\'on ne peut pas s\'en approcher !'},
  {id:'jupiter',n:'Jupiter',ic:'🟠',x:-1300,y:340,z:-250,R:300,bands:['#d8b48a','#b9825a','#efd9b8','#a86a45','#e3c49a'],spot:1,fact:'Jupiter est la plus grande planète. C\'est une boule de gaz : impossible d\'y marcher !'},
  {id:'saturn',n:'Saturne',ic:'🪐',x:-2450,y:380,z:950,R:250,bands:['#e8d3a0','#cfae74','#f2e3bd','#bf9a62'],ring:[320,520,'#e9d6b0'],fact:'Les anneaux de Saturne sont faits de glace et de cailloux.'},
  {id:'uranus',n:'Uranus',ic:'🔵',x:-3050,y:330,z:-1650,R:170,bands:['#a8e8ee','#93d9e2'],ring:[215,240,'#cdeff3'],tilt:1.45,fact:'Uranus est une planète de gaz qui tourne couchée sur le côté.'},
  {id:'neptune',n:'Neptune',ic:'🔷',x:-3650,y:330,z:450,R:165,bands:['#3f6fe0','#2f58c4','#5a86ef'],fact:'Neptune est une planète de gaz bleue, très froide et très venteuse.'}];
{ const M=GAMES.mc;
  const W=(k,f)=>{ const o=M[k]; M[k]=function(){ return f.call(this,o,...arguments); }; };
  /* ---------- boutique ---------- */
  W('renderShop',function(o,body){ o.call(this,body);
    const creative=this.mode==='creative', own=this.canUse(172);
    const R=this.mkRow('🤿','Drone sous-marin','Plonge sous l\'eau, éclaire les fonds, tire sur les monstres marins !'), b=el('button','buy');
    b.textContent=creative?'Prendre':own?'✅ Équiper':'🪙 '+MITEMS[172].price;
    b.addEventListener('click',()=>{
      if(!this.canUse(172)){ if((S.mc.cash||0)<MITEMS[172].price){ banner('🪙 Il te manque '+(MITEMS[172].price-S.mc.cash)+' pièces'); sfx('nope'); return; } S.mc.cash-=MITEMS[172].price; S.mc.own.push(172); sfx('buy'); }
      this.giveHot(172); banner('🤿 Approche-toi de l\'eau et appuie sur ⚔️ pour le faire plonger !'); this.openPanel('shop'); });
    R.r.appendChild(b);
    const hs=[...body.querySelectorAll?body.querySelectorAll('h4'):[]].find(h=>/Drone/.test(h.textContent));
    if(hs&&hs.nextSibling&&hs.nextSibling.nextSibling) body.insertBefore(R.r,hs.nextSibling.nextSibling); else body.appendChild(R.r); });
  /* ---------- lancer le drone sous-marin ---------- */
  W('placeAt',function(o,h){ if(this.hot[this.sel]===172){ this.seaDroneStart(); return; } return o.call(this,h); });
  W('act',function(o,kind,sx,sy){ if(this.piloting){ this.drShot=0.3; return; } if(this.hot[this.sel]===172&&!this.ride){ this.seaDroneStart(); return; } return o.call(this,kind,sx,sy); });
  W('onAction',function(o){
    if(this.piloting){ this.droneFire(true); this.drShot=0.25; return; }
    if(this.hot[this.sel]===172&&!this.ride){ this.seaDroneStart(); return; }
    return o.call(this); });
  M.waterNear=function(r){ let best=null, bd=1e9;
    const open=(x,z)=>{ let n=0; for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){ const c=this.waterCol(x+i*1.5,z+j*1.5); if(c&&MSEA-c[0]+1>=2) n++; } return n; };
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){ const d0=Math.hypot(a,b); if(d0>r) continue; const c=this.waterCol(P.x+a,P.z+b); if(!c||MSEA-c[0]+1<3) continue;
      const d=d0+(25-open(P.x+a,P.z+b))*0.8; if(d>=bd) continue; bd=d; best=[Math.floor(P.x+a)+0.5,Math.floor(P.z+b)+0.5,c[0]]; }
    return best; };
  M.sdMesh=function(){
    const g=new THREE.Group(), add=(geo,mat,x,y,z)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); g.add(m); return m; };
    const body=add(sph(0.42),lam('#ffc83d'),0,0,0); body.scale.set(0.95,0.8,1.5);
    add(sph(0.26),lam('#1d1846'),0,0.08,0.42).scale.set(1,0.8,0.6);
    const dome=add(sph(0.2),matC('sdGlass',()=>new THREE.MeshLambertMaterial({color:'#9fe8ff',transparent:true,opacity:0.6})),0,0.26,0.18); dome.scale.set(1,0.7,1.3);
    for(const s of [-1,1]){ add(sph(0.12),emat('#fffbe0','#ffe680'),s*0.2,-0.02,0.6); const f=add(box(0.32,0.05,0.22),lam('#ff7a1a'),s*0.42,0,-0.2); f.rotation.z=s*0.2; }
    const tail=add(cyl(0.1,0.16,0.3,12),lam('#3a4050'),0,0,-0.66); tail.rotation.x=Math.PI/2;
    const prop=new THREE.Group(); prop.position.set(0,0,-0.84); g.add(prop); const rot=[prop];
    for(let i=0;i<3;i++){ const p=new THREE.Mesh(box(0.06,0.3,0.03),lam('#e8ecf3')); p.rotation.z=i*TAU/3; p.position.set(Math.sin(i*TAU/3)*0.1,Math.cos(i*TAU/3)*0.1,0); prop.add(p); }
    const bm=matC('sdBeam',()=>new THREE.MeshBasicMaterial({color:'#fff6c0',transparent:true,opacity:0.13,depthWrite:false,blending:THREE.AdditiveBlending}));
    const beam=new THREE.Mesh(cone(1.6,7,16),bm); beam.rotation.x=-Math.PI/2; beam.position.set(0,0,4.1); g.add(beam);
    return {g,rot,spin:'z'}; };
  M.seaDroneStart=function(){
    if(this.piloting) return; if(this.ride){ banner('🚗 Descends d\'abord du véhicule'); return; }
    if(!this.canUse(172)){ banner('🤿 Achète d\'abord le drone sous-marin dans la boutique 🛒'); sfx('nope'); return; }
    const bat=S.mc.st.dsb===undefined?100:S.mc.st.dsb; if(bat<8){ banner('🔋 Le drone sous-marin recharge encore ('+Math.round(bat)+'%)'); sfx('nope'); return; }
    if(this.dr){ this.scene.remove(this.dr.m.g); this.dr=null; }
    const w=this.waterNear(9); if(!w){ banner('🌊 Approche-toi d\'une eau assez profonde pour faire plonger le drone'); sfx('nope'); return; }
    if(this.setFly) this.setFly(false); if(this.closePanel) this.closePanel();
    const m=this.sdMesh(); this.scene.add(m.g); const yw=Math.atan2(w[0]-P.x,w[1]-P.z);
    this.dr={kind:'sea',x:w[0],y:MSEA-0.9,z:w[1],vx:0,vy:-1.5,vz:0,yaw:yw,m,state:'fly'};
    burst(this.scene,w[0],MSEA+1,w[1],'#cfeeff',12,3.5); sfx('splash');
    this.piloting=true; this.frozen=true; P.vx=P.vy=P.vz=0; PA.aim=false; this.drCam0={dist:cam.dist,pitch:cam.pitch}; cam.dist=4.2; cam.pitch=0.22; cam.yaw=yw+Math.PI;
    const self=this; this.camUpd=function(dt){ self.droneCam(dt); };
    $('hud').classList.add('flying','droneOn'); this.drUI(true); banner('🤿 Plongée ! ▲ monter · ▼ descendre · ⚔️ tirer');
  };
  W('droneCam',function(o,dt){ o.call(this,dt); const d=this.dr; if(!d||d.kind!=='sea'||cam.d>=2.3) return;
    cam.d=2.3; cam.px=cam.tx-cam.fx*cam.d; cam.py=cam.ty-cam.fy*cam.d; cam.pz=cam.tz-cam.fz*cam.d; camera.position.set(cam.px,cam.py,cam.pz); camera.lookAt(cam.tx,cam.ty,cam.tz); });
  W('enterVehicle',function(o,v){ if(this.piloting) this.droneStop(); return o.call(this,v); });
  W('droneStart',function(o){ if(this.dr&&this.dr.kind==='sea'){ this.scene.remove(this.dr.m.g); this.dr=null; } return o.call(this); });
  /* ---------- barre du drone : bouton photo, ⚔️ = tirer ---------- */
  W('drUI',function(o,on){ o.call(this,on); const u=$('drUI'); if(!u) return;
    if(!u._ph){ const p=el('button','drPh'); p.textContent='📸'; u.insertBefore(p,u.lastChild); u._ph=p; p.addEventListener('click',e=>{ e.stopPropagation(); photoTake('drone'); }); }
    const a=$('bAct'); if(a&&on) a.innerHTML='🔫'; });
  M.droneFire=function(force){
    const d=this.dr; if(!d||d.state!=='fly') return; if((this.dcd||0)>0&&!force) return; if((this.dcd||0)>0.05) return; this.dcd=0.13;
    const fx=cam.fx||-Math.sin(cam.yaw), fy=cam.fy||0, fz=cam.fz||-Math.cos(cam.yaw);
    const ox=d.x+fx*0.8, oy=d.y+fy*0.8, oz=d.z+fz*0.8; let dx=fx, dy=fy, dz=fz;
    const tg=this.aimTarget(ox,oy,oz,fx,fy,fz,48,0.42); if(tg){ dx=tg.x-ox; dy=tg.y-oy; dz=tg.z-oz; const l=Math.hypot(dx,dy,dz)||1; dx/=l; dy/=l; dz/=l; }
    this.shoot(DBUL,ox,oy,oz,dx,dy,dz,'p'); sfx('pew'); if(d.kind==='sea') this.bubble(ox,oy,oz);
    d.vx-=dx*0.6; d.vz-=dz*0.6; };
  M.aimTarget=function(ox,oy,oz,fx,fy,fz,maxD,cosMin){ let best=null, bs=-1;
    const look=(x,y,z,r)=>{ const dx=x-ox, dy=y-oy, dz=z-oz, l=Math.hypot(dx,dy,dz); if(l<0.5||l>maxD) return; const c=(dx*fx+dy*fy+dz*fz)/l, need=Math.max(cosMin,Math.cos(Math.atan2(r,l)+0.55)); if(c<need) return; const s=c-l/maxD*0.25; if(s>bs){ bs=s; best={x,y,z}; } };
    for(const e of this.mobs||[]) if(!e.dead&&e.kind==='zombie') look(e.x,e.y+1,e.z,0.6);
    for(const m of this.smon||[]) if(!m.dead) look(m.x,m.y,m.z,m.K.r);
    return best; };
  M.bubble=function(x,y,z){ if(!this.bubbles) return; const m=new THREE.Mesh(box(0.12,0.12,0.12),matC('bubble',()=>new THREE.MeshBasicMaterial({color:'#d8f4ff',transparent:true,opacity:0.75}))); m.position.set(x,y,z); this.scene.add(m); this.bubbles.push({m,x,y,z,t:0}); };
  /* ---------- pilotage du drone sous-marin ---------- */
  W('droneTick',function(o,dt){
    this.dcd=(this.dcd||0)-dt; const a=$('bAct');
    if(this.piloting&&this.dr&&this.dr.state==='fly'&&((a&&a.classList.contains('down'))||this.drShot>0)){ this.drShot-=dt; this.droneFire(false); }
    const d=this.dr;
    if(!d||d.kind!=='sea'){ const sb=S.mc.st.dsb; if(sb!==undefined&&sb<100) S.mc.st.dsb=Math.min(100,sb+dt*4); return o.call(this,dt); }
    let bat=S.mc.st.dsb===undefined?100:S.mc.st.dsb; const dbat=S.mc.st.drb; if(dbat!==undefined&&dbat<100) S.mc.st.drb=Math.min(100,dbat+dt*4);
    if(d.state!=='fly'){ d.t=(d.t||0)+dt; d.y+=dt*3; d.m.g.scale.setScalar(Math.max(0.01,1-d.t*1.6)); d.m.g.position.set(d.x,d.y,d.z);
      if(d.t>0.6){ this.scene.remove(d.m.g); this.dr=null; } return; }
    const wet=(x,y,z)=>y<MSEA+0.55&&this.seaLiq(x,y,z)&&this.seaLiq(x+0.35,y,z)&&this.seaLiq(x-0.35,y,z)&&this.seaLiq(x,y,z+0.35)&&this.seaLiq(x,y,z-0.35);
    const sn=Math.sin(cam.yaw), cs=Math.cos(cam.yaw); let ix=inp.x, iy=inp.y; const il=Math.hypot(ix,iy); if(il>1){ ix/=il; iy/=il; }
    const sp=7.5, wx=(-sn*iy+cs*ix)*sp, wz=(-cs*iy-sn*ix)*sp, wy=(inp.jumpHeld?4:0)-(inp.downHeld?4:0), k=Math.min(1,2.5*dt);
    d.vx+=(wx-d.vx)*k; d.vz+=(wz-d.vz)*k; d.vy+=(wy-d.vy)*k;
    const rx=d.x-P.x, rz=d.z-P.z, rd=Math.hypot(rx,rz); if(rd>160||Math.abs(P.y-d.y)>60){ this.droneStop(); return; } if(rd>90){ d.vx-=rx/rd*20*dt; d.vz-=rz/rd*20*dt; if(!this.drW){ this.drW=1; banner('📡 Trop loin : le signal est faible !'); } } else this.drW=0;
    bat-=dt*0.9; S.mc.st.dsb=Math.max(0,bat);
    if(bat<=0){ this.droneStop(); banner('🔋 Batterie vide : le drone remonte'); return; }
    if(bat<15&&!this.drLow){ this.drLow=1; banner('🔋 Batterie faible !'); } else if(bat>20) this.drLow=0;
    const nx=d.x+d.vx*dt, nz=d.z+d.vz*dt, ny=Math.min(MSEA+0.2,d.y+d.vy*dt);
    if(wet(nx,d.y,d.z)) d.x=nx; else d.vx*=-0.3; if(wet(d.x,d.y,nz)) d.z=nz; else d.vz*=-0.3; if(wet(d.x,ny,d.z)) d.y=ny; else d.vy=0;
    d.yaw=angLerp(d.yaw,cam.yaw+Math.PI,damp(3,dt));
    const tl=clamp(-(d.vx*sn+d.vz*cs)/sp,-1,1); d.m.g.rotation.set(-tl*0.18+Math.sin(this.time*1.7)*0.04,d.yaw,Math.sin(this.time*1.3)*0.05,'YXZ');
    d.m.g.position.set(d.x,d.y,d.z); for(const r of d.m.rot) r.rotation.z+=dt*(8+Math.hypot(d.vx,d.vz)*3);
    this.bT2=(this.bT2||0)-dt; if(this.bT2<=0){ this.bT2=0.35; this.bubble(d.x-Math.sin(d.yaw)*0.9,d.y,d.z-Math.cos(d.yaw)*0.9); }
    const u=$('drUI'); if(u&&u._b){ u._b.textContent='🔋 '+Math.round(bat)+'%'; u._d.textContent='📡 '+Math.round(rd)+' m · ↓ '+Math.max(0,Math.round(MSEA+1-d.y))+' m'; u.classList.toggle('low',bat<15); }
  });
  W('droneStop',function(o){ const was=this.piloting, d=this.dr; o.call(this); if(was&&d&&d.kind==='sea'){ d.state='up'; d.t=0; banner('🤿 Le drone sous-marin remonte'); } });
  /* ---------- fusil à balles : rafale en gardant ⚔️ ---------- */
  W('shoot',function(o,Wp,x,y,z,dx,dy,dz,owner,dmg){ const p=o.call(this,Wp,x,y,z,dx,dy,dz,owner,dmg); if(p&&(Wp.k==='rifle'||Wp.k==='dbul')&&p.m&&p.m.scale) p.m.scale.set(0.55,0.55,0.8); return p; });
  /* ---------- monstres marins ---------- */
  M.smMesh=function(kind){
    const K=SMON[kind], g=new THREE.Group(), body=lam(K.col), add=(geo,mat,x,y,z,par)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); (par||g).add(m); return m; }, parts={seg:[],tent:[]};
    const eye=(x,y,z,s)=>{ add(sph(0.22*s),lam('#ffffff'),x,y,z); add(sph(0.11*s),lam('#140f2e'),x+Math.sign(x)*0.02*s,y,z+0.14*s); };
    if(kind==='krakos'){ const h=add(sph(1),body,0,0.5,0); h.scale.set(1.15,1.35,1.15); add(sph(0.6),lam('#b07ef0'),0,1.35,-0.25).scale.set(1,0.8,1);
      eye(-0.45,0.55,0.85,1.4); eye(0.45,0.55,0.85,1.4);
      for(let i=0;i<6;i++){ const a=i/6*TAU, arm=new THREE.Group(); arm.position.set(Math.sin(a)*0.65,-0.45,Math.cos(a)*0.65); arm.rotation.order='YXZ'; arm.rotation.y=a; g.add(arm); const segs=[];
        for(let j=0;j<6;j++){ const s=add(sph(0.3-j*0.035),j%2?lam('#b07ef0'):body,0,-j*0.42,0,arm); segs.push(s); } parts.tent.push({arm,segs,a}); } }
    else if(kind==='serpent'){ const h=add(sph(0.62),body,0,0,0); h.scale.set(0.9,0.75,1.35); const jaw=add(sph(0.45),lam('#16806b'),0,-0.25,0.35); jaw.scale.set(0.85,0.4,1.1); parts.jaw=jaw;
      eye(-0.32,0.25,0.55,1); eye(0.32,0.25,0.55,1); for(const s of [-1,1]){ const fin=add(cone(0.18,0.6,8),lam('#ffd23f'),s*0.45,0.42,-0.15); fin.rotation.z=-s*0.6; }
      for(let j=0;j<11;j++){ const r=0.52-j*0.035, s=new THREE.Mesh(sph(r),j%3===1?lam('#2bd1ad'):body); s.scale.set(1,0.9,1.2); parts.seg.push(s); if(j%2===0){ const sp=new THREE.Mesh(cone(0.12,0.4,8),lam('#ffd23f')); sp.position.y=r*0.85; s.add(sp); } } }
    else { const b=add(sph(1),body,0,0,0); b.scale.set(1,0.95,1.1); const mouth=add(sph(0.62),lam('#1a0d22'),0,-0.12,0.72); mouth.scale.set(1.1,0.6,0.5);
      for(let i=0;i<7;i++){ const t=add(cone(0.07,0.24,6),lam('#f4f4f4'),-0.48+i*0.16,0.12,0.92); t.rotation.x=Math.PI; } eye(-0.42,0.42,0.72,1.2); eye(0.42,0.42,0.72,1.2);
      const st=add(cyl(0.03,0.04,1.1,8),lam('#2b2d4a'),0,1.25,0.35); st.rotation.x=0.6; parts.lure=add(sph(0.2),emat('#fff6a0','#ffe23a'),0,1.65,0.85);
      const tail=add(cone(0.5,0.8,12),body,0,0,-1.25); tail.rotation.x=-Math.PI/2; tail.scale.set(1,1,0.35); for(const s of [-1,1]){ const f=add(cone(0.25,0.6,8),lam('#5a5f9e'),s*0.95,-0.1,0); f.rotation.z=s*1.3; } }
    return {g,parts}; };
  M.smSpawn=function(){
    const ref=this.dr&&this.dr.kind==='sea'?this.dr:P;
    for(let t=0;t<14;t++){ const a=rand(0,TAU), r=rand(16,42), x=ref.x+Math.sin(a)*r, z=ref.z+Math.cos(a)*r, c=this.waterCol(x,z); if(!c) continue;
      const depth=MSEA-c[0]+1; if(depth<5) continue; const y=rand(c[0]+1.5,MSEA-1.6); if(!this.seaLiq(x,y,z)) continue;
      const ks=Object.keys(SMON), kind=ks[Math.floor(rand(0,ks.length))], K=SMON[kind];
      if(kind==='krakos'&&depth<7) continue;
      const m=this.smMesh(kind); m.g.position.set(x,y,z); this.scene.add(m.g); for(const s of m.parts.seg) this.scene.add(s);
      const mon={kind,K,m,x,y,z,vx:0,vy:0,vz:0,yaw:rand(0,TAU),hp:K.hp,cd:0,wt:0,tx:x,ty:y,tz:z,t:rand(0,9),hit:0,trail:[]};
      for(let j=0;j<60;j++) mon.trail.push([x,y,z]); this.smon.push(mon); return mon; }
    return null; };
  M.smKill=function(mon,byP){ if(mon.dead) return; mon.dead=true; this.scene.remove(mon.m.g); for(const s of mon.m.parts.seg) this.scene.remove(s);
    burst(this.scene,mon.x,mon.y,mon.z,mon.K.col,22,6,true); burst(this.scene,mon.x,mon.y,mon.z,'#cfeeff',12,4); sfx('boom');
    if(byP){ this.addCash(mon.K.coins); S.mc.st.smk=Math.min(100,(S.mc.st.smk||0)+1); banner(mon.K.ic+' '+mon.K.n+' vaincu ! +'+mon.K.coins+' 🪙'); this.dirtySave=true; saveSoon(); } };
  M.smHurt=function(mon,n,sx,sy,sz){ if(!mon||mon.dead) return; mon.hp-=n; mon.hit=0.18; mon.angry=6;
    const dx=mon.x-sx, dy=mon.y-sy, dz=mon.z-sz, l=Math.hypot(dx,dy,dz)||1; mon.vx+=dx/l*3; mon.vy+=dy/l*2; mon.vz+=dz/l*3; burst(this.scene,mon.x,mon.y,mon.z,'#ffffff',4,2.5); sfx('hit');
    if(mon.hp<=0) this.smKill(mon,true); };
  M.updSmon=function(dt){
    if(!this.smon) this.smon=[]; const L=this.smon, sd=this.dr&&this.dr.kind==='sea'&&this.dr.state==='fly'?this.dr:null, surv=this.mode==='survival';
    this.smT=(this.smT||2)-dt;
    if(this.smT<=0){ this.smT=3.5; const near=(sd||this.inWater||P.y<MSEA+6)&&P.y<60; if(near&&L.length<(sd?3:2)) this.smSpawn(); }
    for(let i=L.length-1;i>=0;i--){ const m=L[i]; if(m.dead){ L.splice(i,1); continue; }
      const K=m.K; m.t+=dt; m.cd-=dt; m.hit-=dt; if(m.angry>0) m.angry-=dt;
      if(Math.hypot(m.x-P.x,m.z-P.z)>110&&!(sd&&Math.hypot(m.x-sd.x,m.z-sd.z)<60)){ m.dead=true; this.scene.remove(m.m.g); for(const s of m.m.parts.seg) this.scene.remove(s); L.splice(i,1); continue; }
      let tgt=null; const dS=sd?Math.hypot(sd.x-m.x,sd.y-m.y,sd.z-m.z):1e9, pIn=this.inWater&&!this.ride, dP=pIn?Math.hypot(P.x-m.x,P.y+0.9-m.y,P.z-m.z):1e9;
      if(dS<30&&dS<=dP) tgt={x:sd.x,y:sd.y,z:sd.z,d:dS,sd:1}; else if(dP<26) tgt={x:P.x,y:P.y+0.9,z:P.z,d:dP};
      let sp=K.sp*0.55;
      if(tgt){ m.tx=tgt.x; m.ty=tgt.y; m.tz=tgt.z; sp=K.sp*(m.angry>0?1.25:1);
        if(tgt.d<K.r+0.9&&m.cd<=0){ m.cd=1.5; const fx=tgt.x-m.x, fz=tgt.z-m.z, fl=Math.hypot(fx,fz)||1;
          if(tgt.sd){ S.mc.st.dsb=Math.max(0,(S.mc.st.dsb||0)-8); sd.vx+=fx/fl*6; sd.vz+=fz/fl*6; vib(60); banner(K.ic+' '+K.n+' mord ton drone ! 🔋 −8%'); }
          else { if(surv) this.hurt(K.dmg,m.x,m.z); else { P.vx+=fx/fl*5; P.vz+=fz/fl*5; } banner(K.ic+' Attention, '+K.n+' !'); }
          burst(this.scene,tgt.x,tgt.y,tgt.z,'#ffffff',8,3); sfx('hit'); m.vx-=fx/fl*3; m.vz-=fz/fl*3; } }
      else { m.wt-=dt; if(m.wt<=0||Math.hypot(m.tx-m.x,m.tz-m.z)<1.5){ m.wt=rand(3,7); for(let t=0;t<6;t++){ const x=m.x+rand(-14,14), z=m.z+rand(-14,14), y=rand(MSEA-6,MSEA-1.5); if(this.seaLiq(x,y,z)){ m.tx=x; m.ty=y; m.tz=z; break; } } } }
      let ax=m.tx-m.x, ay=m.ty-m.y, az=m.tz-m.z; const al=Math.hypot(ax,ay,az)||1; ax/=al; ay/=al; az/=al; const k=Math.min(1,1.6*dt);
      m.vx+=(ax*sp-m.vx)*k; m.vy+=(ay*sp*0.7-m.vy)*k; m.vz+=(az*sp-m.vz)*k;
      const nx=m.x+m.vx*dt, ny=Math.min(MSEA-0.8,m.y+m.vy*dt), nz=m.z+m.vz*dt;
      if(this.seaLiq(nx,ny,nz)){ m.x=nx; m.y=ny; m.z=nz; } else if(this.seaLiq(nx,m.y,nz)){ m.x=nx; m.z=nz; m.vy*=-0.3; } else { m.vx*=-0.5; m.vz*=-0.5; m.wt=0; }
      if(Math.hypot(m.vx,m.vz)>0.3) m.yaw=angLerp(m.yaw,Math.atan2(m.vx,m.vz),damp(3,dt));
      const g=m.m.g, pt=m.m.parts; g.position.set(m.x,m.y+Math.sin(m.t*1.4)*0.12,m.z); g.rotation.set(0,m.yaw,0);
      const fl=m.hit>0?1.12:1; g.scale.setScalar(fl);
      if(m.kind==='krakos') for(const T of pt.tent){ T.segs.forEach((s,j)=>{ s.position.z=Math.sin(m.t*3+T.a*2+j*0.7)*0.18*j; s.position.x=Math.cos(m.t*2.3+T.a+j*0.6)*0.1*j; }); T.arm.rotation.x=-0.55-Math.sin(m.t*2+T.a)*0.25; }
      if(m.kind==='lanterne'&&pt.lure) pt.lure.position.y=1.65+Math.sin(m.t*4)*0.08;
      if(m.kind==='serpent'){ const tr=m.trail; tr.unshift([m.x,m.y,m.z]); tr.length=60; if(pt.jaw) pt.jaw.rotation.x=Math.max(0,Math.sin(m.t*5))*0.35;
        pt.seg.forEach((s,j)=>{ const q=tr[Math.min(tr.length-1,(j+1)*4)]; s.position.set(q[0],q[1]+Math.sin(m.t*3-j*0.6)*0.15,q[2]); const q2=tr[Math.min(tr.length-1,(j+1)*4+2)]; s.rotation.y=Math.atan2(q[0]-q2[0],q[2]-q2[2]); s.visible=true; }); }
    }
  };
  /* les balles, flèches, roquettes et épées touchent aussi les monstres marins */
  W('updProj',function(o,dt){ const L=this.projs, S2=this.smon;
    if(L&&L.length&&S2&&S2.length) for(let i=L.length-1;i>=0;i--){ const p=L[i]; if(p.W.fuse) continue; const ex=p.x+p.vx*dt, ey=p.y+p.vy*dt, ez=p.z+p.vz*dt;
      for(const m of S2){ if(m.dead) continue; const r=m.K.r+0.25, sx=ex-p.x, sy=ey-p.y, sz=ez-p.z, l2=sx*sx+sy*sy+sz*sz||1; let u=((m.x-p.x)*sx+(m.y-p.y)*sy+(m.z-p.z)*sz)/l2; u=clamp(u,0,1);
        const qx=p.x+sx*u-m.x, qy=p.y+sy*u-m.y, qz=p.z+sz*u-m.z; let hitS=qx*qx+qy*qy+qz*qz<r*r;
        if(!hitS&&m.kind==='serpent') for(const s of m.m.parts.seg){ const a=s.position, wx=p.x+sx*u-a.x, wy=p.y+sy*u-a.y, wz=p.z+sz*u-a.z; if(wx*wx+wy*wy+wz*wz<0.5){ hitS=true; break; } }
        if(hitS){ this.scene.remove(p.m); L.splice(i,1); if(p.W.expl) this.boom(p.W,p.x+sx*u,p.y+sy*u,p.z+sz*u); else { burst(this.scene,p.x+sx*u,p.y+sy*u,p.z+sz*u,p.W.col||'#ffd23f',5,3,true); if(p.owner==='p') this.smHurt(m,p.dmg,p.x,p.y,p.z); } break; } } }
    return o.call(this,dt); });
  W('boom',function(o,Wp,x,y,z){ const r=o.call(this,Wp,x,y,z); for(const m of (this.smon||[]).slice()){ const d=Math.hypot(m.x-x,m.y-y,m.z-z); if(d<6) this.smHurt(m,Math.round(Wp.dmg*(1-d/8))+2,x,y,z); } return r; });
  W('slash',function(o,Wp){ const n=o.call(this,Wp), fx=Math.sin(P.yaw), fz=Math.cos(P.yaw); let h=0;
    for(const m of (this.smon||[]).slice()){ const dx=m.x-P.x, dz=m.z-P.z, d=Math.hypot(dx,dz); if(d<Wp.melee+m.K.r&&Math.abs(m.y-P.y-1)<2.5&&(d<1.5||(dx*fx+dz*fz)/d>0.2)){ this.smHurt(m,Wp.dmg,P.x,P.y+1,P.z); h++; } }
    return n+h; });
  /* ---------- système solaire ---------- */
  M.bandTex=function(cols,spot){ const cv=document.createElement('canvas'); cv.width=256; cv.height=128; const g=cv.getContext('2d'); let y=0, i=0;
    while(y<128){ const h=6+((i*37)%11); g.fillStyle=cols[i%cols.length]; g.fillRect(0,y,256,h); y+=h; i++; }
    if(spot){ g.fillStyle='#c45a3a'; g.beginPath(); g.ellipse(170,80,22,11,0,0,TAU); g.fill(); g.fillStyle='#e08a5f'; g.beginPath(); g.ellipse(170,80,13,6,0,0,TAU); g.fill(); }
    return new THREE.CanvasTexture(cv); };
  M.solarBuild=function(){
    const disp=this.spaceDisp||(this.spaceDisp=[]), own=x=>{ disp.push(x); return x; }, grp=new THREE.Group(); this.solG=grp; grp.visible=false;
    for(const B of SOLAR){ const g=new THREE.Group(); g.position.set(B.x,B.y,B.z); grp.add(g);
      if(B.sun){ const m=new THREE.Mesh(own(new THREE.SphereGeometry(B.R,40,24)),own(new THREE.MeshBasicMaterial({color:'#fff1a8',fog:false}))); g.add(m);
        const cv=document.createElement('canvas'); cv.width=cv.height=128; const c=cv.getContext('2d'), gr=c.createRadialGradient(64,64,10,64,64,64);
        gr.addColorStop(0,'rgba(255,240,170,1)'); gr.addColorStop(0.35,'rgba(255,190,80,.55)'); gr.addColorStop(1,'rgba(255,140,40,0)'); c.fillStyle=gr; c.fillRect(0,0,128,128);
        const sp=new THREE.Sprite(own(new THREE.SpriteMaterial({map:own(new THREE.CanvasTexture(cv)),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}))); sp.scale.set(B.R*4.2,B.R*4.2,1); g.add(sp); B.glow=sp; }
      else { const m=new THREE.Mesh(own(new THREE.SphereGeometry(B.R,40,24)),own(new THREE.MeshBasicMaterial({map:own(this.bandTex(B.bands,B.spot)),fog:false}))); g.add(m); if(B.tilt) m.rotation.z=B.tilt; B.mesh=m;
        if(B.ring){ const rg=new THREE.Mesh(own(new THREE.RingGeometry(B.ring[0],B.ring[1],72)),own(new THREE.MeshBasicMaterial({color:B.ring[2],transparent:true,opacity:0.6,side:THREE.DoubleSide,fog:false,depthWrite:false})));
          rg.rotation.x=B.tilt?0.1:Math.PI/2.35; if(B.tilt) rg.rotation.y=Math.PI/2; g.add(rg); } } }
    /* décors en plus sur les nouveaux astres */
    const mkm=(geo,mat,x,y,z)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); this.spG.add(m); return m; };
    for(const B of SPACE){ const rng=mulberry32(B.id.length*131+B.R*7);
      if(B.id==='venus') for(let i=0;i<5;i++){ const x=B.x+(rng()*2-1)*(B.R-10), z=B.z+(rng()*2-1)*(B.R-10), h=5+rng()*5; mkm(cone(4+rng()*2,h,16),lam('#a8642e'),x,B.y+h/2,z); mkm(sph(1.4),emat('#ff7a1a','#ff4d00'),x,B.y+h-0.4,z).scale.set(1.2,0.4,1.2); }
      if(B.id==='titan') for(let i=0;i<6;i++){ const r=3+rng()*5, c=mkm(own(new THREE.CircleGeometry(r,28)),lam('#3a2a4a'),B.x+(rng()*2-1)*(B.R-r-4),B.y+0.04,B.z+(rng()*2-1)*(B.R-r-4)); c.rotation.x=-Math.PI/2; }
      if(B.id==='mercury') for(let i=0;i<10;i++){ const r=1.5+rng()*4, c=mkm(own(new THREE.RingGeometry(r*0.7,r,24)),lam('#6c6c72'),B.x+(rng()*2-1)*(B.R-r-3),B.y+0.04,B.z+(rng()*2-1)*(B.R-r-3)); c.rotation.x=-Math.PI/2; } }
    this.scene.add(grp);
  };
  W('buildSpace',function(o){ const r=o.call(this); try{ this.solarBuild(); }catch(e){ console.warn(e); } return r; });
  M.warpList=function(){ const ref=this.ride||P, items=[];
    items.push({ic:'🌍',t:'Terre',d:'Rentrer à la maison',cb:()=>this.warpTo({id:'earth',n:'Terre',ic:'🌍',x:(this.spawn||[0])[0],z:(this.spawn||[0,0,0])[2],y:150,earth:1})});
    const all=SPACE.concat(SOLAR).map(B=>({B,d:Math.hypot(B.x-ref.x,B.z-ref.z)}));
    for(const {B,d} of all){ const land=SPACE.indexOf(B)>=0, seen=S.mc.st['v_'+B.id];
      items.push({ic:B.ic,t:B.n+(seen?' ✅':''),d:(land?'On peut s\'y poser · ':B.sun?'Trop chaud pour s\'approcher · ':'Planète de gaz · ')+Math.round(d)+' m',cb:()=>this.warpTo(B)}); }
    openChoice({title:'🌌 Système solaire',sub:'Choisis où aller : saut en hyperespace !',items}); };
  M.warpTo=function(B){ const v=this.ride; if(!v||v.type!=='rocket'){ banner('🚀 Il faut être dans la fusée'); return; }
    let fx=$('warpFx'); if(!fx){ fx=el('div',''); fx.id='warpFx'; document.body.appendChild(fx); } fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on'); sfx('boing'); tone(220,880,0.8,'sawtooth',0.04);
    setTimeout(()=>{ if(!G||G.id!=='mc'||this.ride!==v) return; const land=SPACE.indexOf(B)>=0;
      v.vx=v.vz=0; v.vy=0; v.air=true; v.cd=0;
      if(B.earth){ v.x=B.x+0.5; v.z=B.z+6; v.y=B.y; }
      else if(land){ v.x=B.x+(B.station?-6:0); v.z=B.z+(B.station?6:B.R*0.25); v.y=B.y+36; }
      else { const ex=-B.x, ez=-B.z, l=Math.hypot(ex,ez)||1, D=B.sun?B.R*3.2:B.ring?B.ring[1]*1.7:B.R*3.2; v.x=B.x+ex/l*D; v.z=B.z+ez/l*D; v.y=B.y+(B.sun?0:B.R*0.3); cam.yaw=Math.atan2(ex/l,ez/l); }
      this.seatPlayer(v); snapCam(); this.vT2=0; this.dirtySave=true;
      if(!B.earth){ S.mc.st['v_'+B.id]=1; banner(B.ic+' '+B.n+(land?' : descends doucement avec ▼ pour te poser':'')); if(B.fact) setTimeout(()=>{ if(G&&G.id==='mc') banner('💡 '+B.fact); },2600); }
      else banner('🌍 Retour vers la Terre : descends avec ▼');
    },700); };
  M.solarTick=function(dt){
    if(!this.solG) return; const sk=this.spaceK||0, show=sk>0.12; this.solG.visible=show; if(this.spGiant) this.spGiant.visible=false;
    const want=show?9000:400; if(camera.far!==want){ camera.far=want; this.far=want; camera.updateProjectionMatrix(); }
    for(const B of SOLAR){ if(B.mesh) B.mesh.rotation.y+=dt*0.02; if(B.glow) B.glow.material.rotation+=dt*0.03; }
    let w=$('spWarp'); const v=this.ride, can=show&&sk>0.5&&v&&v.type==='rocket';
    if(!w&&can){ w=el('button','ia'); w.id='spWarp'; w.textContent='🌌 Système solaire'; $('hud').appendChild(w); w.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); this.warpList(); }); }
    if(w) w.style.display=can?'':'none';
    if(v&&v.type==='rocket'&&show){ for(const B of SOLAR){ const dx=v.x-B.x, dy=v.y-B.y, dz=v.z-B.z, d=Math.hypot(dx,dy,dz)||1, lim=B.R*1.06+(B.sun?380:8);
        if(d<lim){ v.x=B.x+dx/d*lim; v.y=B.y+dy/d*lim; v.z=B.z+dz/d*lim; const dot=(v.vx*dx+(v.vy||0)*dy+v.vz*dz)/d; if(dot<0){ v.vx-=dx/d*dot*1.6; v.vz-=dz/d*dot*1.6; v.vy-=dy/d*dot*1.6; }
          if(this.time>(B.warnT||0)){ B.warnT=this.time+6; banner(B.sun?'🔥 Trop chaud ! On ne peut pas s\'approcher du Soleil':(B.ic+' '+B.n+' est une planète de gaz : impossible de s\'y poser !')); S.mc.st['v_'+B.id]=1; if(B.fact) setTimeout(()=>{ if(G&&G.id==='mc') banner('💡 '+B.fact); },2600); } } } }
  };
  /* un fait à apprendre en se posant */
  W('driveRocket',function(o,v,K,dt){ const air0=v.air; const r=o.call(this,v,K,dt);
    if(air0&&!v.air){ const B=this.bodyAt(v.x,v.z,v.y+0.1)||(this.moonTop&&this.moonTop(v.x,v.z,v.y)!==null?SPACE[0]:null); if(B&&B.fact&&this.time>(this.factT||0)){ this.factT=this.time+8; setTimeout(()=>{ if(G&&G.id==='mc') banner('💡 '+B.fact); },2800); } }
    return r; });
  W('update',function(o,dt){ const r=o.call(this,dt);
    if(!this.over){ try{ this.updSmon(dt); this.solarTick(dt);
        const Wp=this.heldW&&this.heldW(), a=$('bAct'); if(Wp&&Wp.k==='rifle'&&!this.ride&&!this.panel&&!this.piloting&&a&&a.classList.contains('down')) this.fire(); }catch(e){ console.warn(e); } }
    return r; });
  W('stop',function(o){ for(const m of this.smon||[]){ this.scene.remove(m.m.g); for(const s of m.m.parts.seg) this.scene.remove(s); } this.smon=[];
    const w=$('spWarp'); if(w&&w.parentNode) w.parentNode.removeChild(w); if(camera.far!==400){ camera.far=400; camera.updateProjectionMatrix(); } return o.call(this); });
}
