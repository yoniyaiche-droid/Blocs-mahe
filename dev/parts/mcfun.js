/* =========================================================
   34. Monde de Blocs : hélicoptère, extraterrestres, stade de
       foot avec ballon, téléportation (soi-même et ses amis)
   - Hélicoptère 🚁 (objet 161, boutique) : rotor qui démarre,
     ▲ décoller / monter, ▼ descendre, vol stationnaire, armes
     (⚔️ mitrailleuse, 🚀 roquettes, comme les autres véhicules).
   - Extraterrestres 👽 : soucoupes qui tournent autour de toi dans
     l'espace (elles te saluent : +15 🪙 chacune), et petits
     extraterrestres qui se promènent sur les planètes.
   - Stade ⚽ près de l'île (`stadiumQ`) : terrain, buts avec filets,
     tribunes, piste, projecteurs ; ballon qu'on pousse en marchant
     (ou en voiture), ⚔️ = tir puissant, buts comptés (🔴 - 🔵).
   - Téléportation 🌀 (bouton de la barre) : maison, stade, village,
     aéroport, balises (S.mc.wp), planètes visitées ; en ligne :
     aller vers un ami ou le faire venir (message `tp`).
   ========================================================= */
VEH.heli={n:'Hélicoptère',ic:'🚁',max:20,back:6,acc:8,turn:1.8,L:1.6,r:2.2,seat:[0,0.85,0.35],cam:11};
VARM.heli={gun:{k:'vgun',col:'#ffd23f',dmg:6,spd:100,cd:0.09},mz:[[-1.0,0.75,1.1],[1.0,0.75,1.1]],sp:'rocket'};
MITEMS[161]={n:'Hélicoptère',ic:'🚁',veh:'heli',col:'#e63946',price:150,d:'Décolle tout droit, vole sur place et tire !'};
VSND.start.heli=()=>{ tone(70,150,1.3,'sawtooth',0.04); for(let i=0;i<6;i++) tone(140,140,0.05,'square',0.03,0.25+i*0.17); };
VSND.horn.heli=()=>{ tone(880,880,0.12,'square',0.04); tone(660,660,0.12,'square',0.04,0.15); };
{ const vm=vehMesh;
  vehMesh=function(type,col){ const r=vm(type,col); if(type!=='heli') return r;
    const b=r.body, A=(w,h,d,c,x,y,z,par)=>{ const m=mk(box(w,h,d),typeof c==='string'?lam(c):c); m.position.set(x,y,z); (par||b).add(m); return m; };
    const glass=matC('vglass',()=>new THREE.MeshLambertMaterial({color:'#bfe6ff',transparent:true,opacity:0.55})), dk=shadeHex(col,0.75);
    A(1.7,0.22,2.4,dk,0,0.55,0.2); A(1.7,1.35,0.2,col,0,1.2,-0.95); A(1.7,0.2,2.5,col,0,1.92,0.15);
    for(const s of [-1,1]){ A(0.12,0.5,2.4,col,s*0.85,0.85,0.2); A(0.12,1.4,0.18,col,s*0.85,1.25,1.3); }
    const ws=A(1.6,1.15,0.1,glass,0,1.3,1.45); ws.rotation.x=-0.3; A(0.7,0.2,0.6,'#3a3a3a',0,0.75,0.35); A(0.7,0.6,0.15,'#3a3a3a',0,1.0,0.02);
    A(1.72,0.12,2.42,'#ffffff',0,1.08,0.2);
    A(0.42,0.42,3.4,col,0,1.35,-2.6); A(0.12,1.1,0.6,col,0,1.85,-4.1); A(1.0,0.1,0.4,dk,0,1.4,-3.9);
    const tr=new THREE.Group(); tr.position.set(0.22,1.8,-4.15); b.add(tr); A(0.05,1.2,0.14,'#2b2b2b',0,0,0,tr); A(0.05,0.14,1.2,'#2b2b2b',0,0,0,tr); r.parts.trot=tr;
    A(0.22,0.5,0.22,'#555555',0,2.2,0.15);
    const rot=new THREE.Group(); rot.position.set(0,2.48,0.15); b.add(rot); A(0.4,0.16,0.4,'#555555',0,0,0,rot); A(7.4,0.06,0.34,'#2b2b2b',0,0.04,0,rot); A(0.34,0.06,7.4,'#2b2b2b',0,0.04,0,rot); r.parts.rot=rot;
    for(const s of [-1,1]){ A(0.12,0.12,2.8,'#555555',s*0.8,0.06,0.2); for(const z of [-0.6,1.0]) A(0.1,0.42,0.1,'#555555',s*0.8,0.3,z); }
    return r; }; }
{ const es=engineStart; engineStart=function(type){ if(type!=='heli') return es.apply(this,arguments); engineStop(true); ENG.type='heli'; if(!AC||!S.sound) return;
    try{ const t=AC.currentTime, out=AC.createGain(); out.gain.setValueAtTime(0,t); out.gain.linearRampToValueAtTime(1,t+0.8); out.connect(AC.destination);
      const N={out,list:[]}, o=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(), am=AC.createGain(), l=AC.createOscillator(), lg=AC.createGain();
      o.type='sawtooth'; o.frequency.value=55; o.start(); N.list.push(o); f.type='lowpass'; f.frequency.value=420; g.gain.value=0.05;
      am.gain.value=0.35; l.type='square'; l.frequency.value=9; l.start(); N.list.push(l); lg.gain.value=0.65; l.connect(lg); lg.connect(am.gain);
      o.connect(f); f.connect(g); g.connect(am); am.connect(out);
      const nz=AC.createBufferSource(), nf=AC.createBiquadFilter(), ng=AC.createGain(); nz.buffer=engNoise(); nz.loop=true; nz.start(); N.list.push(nz);
      nf.type='bandpass'; nf.frequency.value=380; nf.Q.value=0.8; ng.gain.value=0.04; nz.connect(nf); nf.connect(ng); ng.connect(am);
      N.a=o; N.lfo=l; N.ng=ng; ENG.nodes=N; }catch(e){ ENG.nodes=null; } }; }
{ const eset=engineSet; engineSet=function(s){ if(ENG.type!=='heli') return eset.apply(this,arguments); const N=ENG.nodes; if(!N||!AC||!N.lfo) return; s=clamp(s,0,1); const t=AC.currentTime;
    try{ N.lfo.frequency.setTargetAtTime(7+17*s,t,0.12); N.a.frequency.setTargetAtTime(48+40*s,t,0.12); N.ng.gain.setTargetAtTime(0.03+0.05*s,t,0.12); }catch(e){} }; }
/* ballon de foot : texture blanche à taches noires */
let BALLTEX=null;
function ballTex(){ if(BALLTEX) return BALLTEX; const c=document.createElement('canvas'); c.width=128; c.height=64; const g=c.getContext&&c.getContext('2d');
  if(g){ g.fillStyle='#ffffff'; g.fillRect(0,0,128,64); g.fillStyle='#1d1d24';
    for(const [x,y,r] of [[16,32,8],[48,14,7],[48,50,7],[80,32,8],[112,14,7],[112,50,7],[0,8,5],[128,8,5],[32,62,5],[96,62,5],[64,2,5]]){ g.beginPath(); for(let k=0;k<5;k++){ const a=k/5*TAU-Math.PI/2; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*0.9); } g.closePath(); g.fill(); } }
  BALLTEX=new THREE.CanvasTexture(c); return BALLTEX; }
/* extraterrestre en blocs */
function alienMesh(col){
  const g=new THREE.Group(), A=(w,h,d,c,x,y,z,par)=>{ const m=mk(box(w,h,d),typeof c==='string'?lam(c):c); m.position.set(x,y,z); (par||g).add(m); return m; };
  const eye=matC('alEye',()=>new THREE.MeshBasicMaterial({color:'#101018'})), tip=matC('alTip',()=>new THREE.MeshBasicMaterial({color:'#fff36b'}));
  A(0.5,0.6,0.32,col,0,0.75,0);
  const head=new THREE.Group(); head.position.set(0,1.32,0); g.add(head); A(0.72,0.56,0.6,col,0,0,0,head); A(0.22,0.15,0.05,eye,-0.17,0.04,0.31,head); A(0.22,0.15,0.05,eye,0.17,0.04,0.31,head); A(0.2,0.04,0.05,'#2b6b2b',0,-0.14,0.31,head);
  for(const s of [-1,1]){ A(0.05,0.35,0.05,col,s*0.2,0.44,0,head); A(0.11,0.11,0.11,tip,s*0.2,0.64,0,head); }
  const legs=[]; for(const s of [-1,1]) legs.push(A(0.17,0.46,0.18,shadeHex(col,0.8),s*0.13,0.23,0));
  const arms=[]; for(const s of [-1,1]){ const p=new THREE.Group(); p.position.set(s*0.33,1.0,0); g.add(p); A(0.13,0.45,0.13,col,0,-0.2,0,p); arms.push(p); }
  return {g,head,arms,legs}; }
const ALCOL={moon:'#9be37a',mars:'#7fd8ff',ice:'#c77dff',venus:'#3ad17a',mercury:'#ff8fc7',titan:'#9be37a'};
{ const M=GAMES.mc;
  /* ---------------- hélicoptère ---------------- */
  M.driveHeli=function(v,K,dt){
    v.rs=Math.min(1,(v.rs||0)+dt*0.7);
    const sn=Math.sin(cam.yaw), cs=Math.cos(cam.yaw); let ix=inp.x, iy=inp.y; const il=Math.hypot(ix,iy); if(il>1){ ix/=il; iy/=il; }
    const up=inp.jumpHeld?1:0, dn=inp.downHeld?1:0;
    const blocked=(x,z,y)=>{ for(const [a,b] of [[0,0],[1.1,0],[-1.1,0],[0,1.1],[0,-1.1],[0.8,0.8],[-0.8,0.8],[0.8,-0.8],[-0.8,-0.8]]) for(const h of [0.4,1.2,2.1]) if(this.solidAt(x+a,y+h,z+b)) return true; return false; };
    if(!v.air){ v.vx=v.vz=0; v.spd=0;
      if(up){ if(v.rs>0.85){ v.air=true; v.vy=2.5; sfx('boing'); banner('🚁 Décollage !'); } else if(this.time>(this.hWarm||0)){ this.hWarm=this.time+2; toast('🚁 Le rotor démarre…'); } }
      const g=this.vGround(v.x,v.z,v.y); if(v.y>g+0.05){ v.vy=(v.vy||0)-20*dt; v.y=Math.max(g,v.y+v.vy*dt); } else { v.y=g; v.vy=0; }
      v.pitch=lerp(v.pitch,0,Math.min(1,6*dt)); v.roll=lerp(v.roll,0,Math.min(1,6*dt)); }
    if(v.air){ const sp=K.max, wx=(-sn*iy+cs*ix)*sp, wz=(-cs*iy-sn*ix)*sp, k=Math.min(1,1.6*dt);
      v.vx=(v.vx||0)+(wx-(v.vx||0))*k; v.vz=(v.vz||0)+(wz-(v.vz||0))*k; v.spd=Math.hypot(v.vx,v.vz);
      v.vy+=((up-dn)*7-v.vy)*Math.min(1,3*dt);
      const nx=v.x+v.vx*dt, nz=v.z+v.vz*dt; if(!blocked(nx,v.z,v.y)) v.x=nx; else v.vx*=-0.3; if(!blocked(v.x,nz,v.y)) v.z=nz; else v.vz*=-0.3;
      const ny=clamp(v.y+v.vy*dt,0.2,MCH+160), bv=y=>{ for(const [a,b] of [[0,0],[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]]) for(const hh of [0.05,1.2,2.6]) if(this.solidAt(v.x+a,y+hh,v.z+b)) return true; return false; };
      if(!bv(ny)) v.y=ny; else v.vy=Math.min(0,v.vy);
      const g=this.vGround(v.x,v.z,v.y); if(v.y<=g+0.05&&v.vy<=0.01){ v.y=g; v.vy=0; v.air=false; v.vx=v.vz=0; v.spd=0; sfx('cp'); banner('🚁 Posé !'); }
      if(v.spd>0.6) v.yaw=angLerp(v.yaw,Math.atan2(v.vx,v.vz),Math.min(1,2.5*dt));
      const fwd=(v.vx*Math.sin(v.yaw)+v.vz*Math.cos(v.yaw))/K.max, side=(v.vx*Math.cos(v.yaw)-v.vz*Math.sin(v.yaw))/K.max;
      v.pitch=lerp(v.pitch,-clamp(fwd,-1,1)*0.22,Math.min(1,3*dt)); v.roll=lerp(v.roll,clamp(side,-1,1)*0.2,Math.min(1,3*dt));
      const gh=this.vGround(v.x,v.z,v.y); if(v.y-gh<6&&Math.random()<0.5) burst(this.scene,v.x+rand(-2.5,2.5),gh+0.2,v.z+rand(-2.5,2.5),'#e8e0d0',1,1.5); }
    if(v.parts.rot) v.parts.rot.rotation.y+=dt*(3+v.rs*26); if(v.parts.trot) v.parts.trot.rotation.x+=dt*(5+v.rs*34);
  };
  { const uv=M.updVehicles; M.updVehicles=function(dt){ const v=this.ride; if(!v||v.type!=='heli') return uv.apply(this,arguments); const K=VEH.heli;
      if(S.sound&&AC&&!ENG.nodes) engineStart('heli'); else if(!S.sound&&ENG.nodes) engineStop(true);
      this.driveHeli(v,K,dt); this.vehPose(v,dt); this.seatPlayer(v); engineSet(v.air?0.45+0.55*v.spd/K.max:(v.rs||0)*0.4);
      this.vT2=(this.vT2||0)-dt; if(this.vT2<=0&&v.air){ this.vT2=0.5; this.dirtySave=true; } }; }
  { const ev=M.enterVehicle; M.enterVehicle=function(v){ const r=ev.apply(this,arguments); if(this.ride===v&&v.type==='heli'){ v.rs=0; const h=$('hud'); if(h&&h.classList) h.classList.add('flying');
      banner('🚁 Le rotor démarre… ▲ décoller et monter · ▼ descendre · ⚔️ mitrailleuse · 🚀 roquettes'); } return r; }; }
  { const ex=M.exitVehicle; M.exitVehicle=function(force){ const v=this.ride; if(v&&v.type==='heli'&&v.air&&!force&&this.mode!=='creative'){ banner('✋ Pose l\'hélicoptère avant de descendre !'); sfx('nope'); return false; } return ex.apply(this,arguments); }; }
  { const rs=M.renderShop; M.renderShop=function(body){ rs.apply(this,arguments);
      const creative=this.mode==='creative', own=this.canUse(161), h=el('h4','set-h'); h.textContent='Hélicoptère 🚁'; body.appendChild(h);
      const R=this.mkRow('🚁','Hélicoptère','Décolle tout droit, vole sur place, mitrailleuse et roquettes !'), b=el('button','buy');
      b.textContent=creative?'Prendre':own?'✅ Équiper':'🪙 '+MITEMS[161].price;
      b.addEventListener('click',()=>{ if(!this.canUse(161)){ if((S.mc.cash||0)<MITEMS[161].price){ banner('🪙 Il te manque '+(MITEMS[161].price-S.mc.cash)+' pièces'); sfx('nope'); return; } S.mc.cash-=MITEMS[161].price; S.mc.own.push(161); sfx('buy'); }
        this.giveHot(161); banner('🚁 Pose l\'hélicoptère sur le sol puis touche-le pour monter'); this.closePanel(); });
      R.r.appendChild(b); body.appendChild(R.r); }; }
  /* ---------------- extraterrestres ---------------- */
  M.alClear=function(){ for(const a of this.aliens||[]) this.scene.remove(a.m); this.aliens=[]; };
  M.alTick=function(dt){
    const L=this.aliens||(this.aliens=[]), F=this.focus?this.focus():P, onPl=this.onPlanet&&this.onPlanet(), space=!onPl&&F.y>140&&!this.over;
    const want=space?'saucer':onPl?'walker':null;
    for(let i=L.length-1;i>=0;i--){ const a=L[i], d=Math.hypot(a.x-F.x,a.z-F.z); if(a.kind!==want||d>(a.kind==='saucer'?160:75)){ this.scene.remove(a.m); L.splice(i,1); } }
    if(!want) return; const n=L.length, t=this.time;
    if(n<4&&(this.alT=(this.alT||0)-dt)<=0){ this.alT=0.5;
      if(want==='saucer'){ const ang=rand(0,TAU), r=rand(45,80), M0=vehMesh('ufo',['#c9ced6','#8be38b','#ff8fc7','#ffd23f'][n%4]), al=alienMesh(['#9be37a','#7fd8ff','#c77dff','#ffb3e6'][n%4]);
        al.g.scale.setScalar(0.8); al.g.position.set(0,0.28,0); M0.body.add(al.g); this.scene.add(M0.g);
        L.push({kind:'saucer',m:M0.g,V:M0,al,ang,r,x:F.x+Math.cos(ang)*r,y:F.y+rand(-10,18),z:F.z+Math.sin(ang)*r,dy:rand(-8,12),sp:rand(0.12,0.25)*(Math.random()<0.5?-1:1),hi:false}); }
      else { const ang=rand(0,TAU), r=rand(9,24), x=P.x+Math.cos(ang)*r, z=P.z+Math.sin(ang)*r, y=this.colTop(Math.floor(x),Math.floor(z)), al=alienMesh(ALCOL[this.dim]||'#9be37a');
        this.scene.add(al.g); L.push({kind:'walker',m:al.g,al,x,y,z,vy:0,tx:x,tz:z,wt:0,yaw:rand(0,TAU),hi:false}); } }
    for(const a of L){
      if(a.kind==='saucer'){ a.ang+=a.sp*dt; const near=Math.hypot(a.x-F.x,a.z-F.z); a.r=lerp(a.r,near<30?a.r:Math.max(14,a.r-dt*4),0.5);
        const tx=F.x+Math.cos(a.ang)*a.r, tz=F.z+Math.sin(a.ang)*a.r, ty=F.y+a.dy+Math.sin(t*0.9+a.ang)*2; a.x=lerp(a.x,tx,Math.min(1,dt*1.2)); a.z=lerp(a.z,tz,Math.min(1,dt*1.2)); a.y=lerp(a.y,ty,Math.min(1,dt));
        a.m.position.set(a.x,a.y,a.z); a.m.rotation.y=Math.atan2(F.x-a.x,F.z-a.z); if(a.V.parts.ring) a.V.parts.ring.rotation.y+=dt*3; a.V.body.rotation.z=Math.sin(t*1.3+a.ang)*0.12;
        a.al.arms[1].rotation.z=2.4+Math.sin(t*8)*0.5; a.al.head.rotation.y=Math.sin(t*1.5)*0.3;
        if(!a.hi&&Math.hypot(a.x-F.x,a.y-F.y,a.z-F.z)<18){ a.hi=true; this.addCash(15); banner('👽 Bip bip ! Les extraterrestres te disent bonjour (+15 🪙)'); for(let k=0;k<4;k++) tone(700+k*180,900+k*180,0.08,'sine',0.04,k*0.09); } }
      else { const dp=Math.hypot(P.x-a.x,P.z-a.z), gr=this.grav||1; a.wt-=dt;
        if(dp<5){ a.yaw=angLerp(a.yaw,Math.atan2(P.x-a.x,P.z-a.z),Math.min(1,dt*5)); a.al.arms[1].rotation.z=2.4+Math.sin(t*9)*0.5;
          if(!a.hi){ a.hi=true; banner('👽 Un extraterrestre te fait coucou !'); for(let k=0;k<3;k++) tone(900-k*150,1100-k*150,0.07,'triangle',0.04,k*0.08); } }
        else { a.al.arms[1].rotation.z*=0.9; if(a.wt<=0){ a.wt=rand(1.5,4); a.tx=a.x+rand(-6,6); a.tz=a.z+rand(-6,6); }
          const dx=a.tx-a.x, dz=a.tz-a.z, l=Math.hypot(dx,dz); if(l>0.3){ const sp=1.6*dt, nx=a.x+dx/l*sp, nz=a.z+dz/l*sp, ny=this.colTop(Math.floor(nx),Math.floor(nz));
            if(ny<=a.y+1.05){ a.x=nx; a.z=nz; if(ny>a.y&&a.vy<=0) a.vy=4; } else a.wt=0; a.yaw=angLerp(a.yaw,Math.atan2(dx,dz),Math.min(1,dt*6)); a.al.legs[0].rotation.x=Math.sin(t*9)*0.5; a.al.legs[1].rotation.x=-Math.sin(t*9)*0.5; } }
        const g=this.colTop(Math.floor(a.x),Math.floor(a.z)); a.vy-=20*gr*dt; a.y+=a.vy*dt; if(a.y<=g){ a.y=g; a.vy=Math.random()<0.004?3+3*(1-gr):0; }
        a.m.position.set(a.x,a.y,a.z); a.m.rotation.y=a.yaw; }
    } };
  { const ds=M.dimSwitch; if(ds) M.dimSwitch=function(){ this.alClear(); if(this.ball){ this.scene.remove(this.ball.m); this.ball=null; } return ds.apply(this,arguments); }; }
  /* ---------------- stade de foot ---------------- */
  M.stadiumQ=function(){ if(this.stQ!==undefined) return this.stQ; this.stQ=null; let best=null;
    for(const r of [130,170,210,260,320]) { for(let k=0;k<16&&!this.stQ;k++){ const a=k/16*TAU+0.3, x=Math.round(MCW/2+Math.cos(a)*r), z=Math.round(MCD/2+Math.sin(a)*r);
        let mn=99, mx=-99, wet=0, sum=0, n=0, bad=false; for(let u=-36;u<=36;u+=6) for(let v=-26;v<=26;v+=6){ const X=x+u, Z=z+v, h=this.hNew(X,Z); mn=Math.min(mn,h); mx=Math.max(mx,h); sum+=h; n++; if(h<=MSEA) wet++; if(this.ocSafe&&this.ocSafe.has(ck(X>>4,Z>>4))) bad=true; }
        if(bad) continue; if(this.inAirport&&this.inAirport(x,z,40)) continue;
        if(this.villagesNear(x-60,z-50,x+60,z+50).some(V=>Math.abs(V.x-x)<52&&Math.abs(V.z-z)<42)) continue;
        const T=clamp(Math.round(sum/n),MSEA+2,MCH-20), sc=wet*3+(mx-mn); if(!best||sc<best.sc) best={x,z,T,sc};
        if(wet<=4&&mx-mn<=10) this.stQ=this.buildStadium(x,z,T); }
      if(this.stQ) break; }
    if(!this.stQ&&best) this.stQ=this.buildStadium(best.x,best.z,best.T);
    return this.stQ; };
  M.buildStadium=function(cx,cz,T){
    const ops=new Map(), op=k=>{ let o=ops.get(k); if(!o){ o={cols:[],puts:[]}; ops.set(k,o); } return o; };
    const put=(u,v,y,id)=>{ if(y<1||y>=MCH) return; const x=cx+u, z=cz+v; op(ck(x>>4,z>>4)).puts.push(x,y,z,id); };
    for(let u=-40;u<=40;u++) for(let v=-30;v<=30;v++){ const x=cx+u, z=cz+v, d=Math.max(0,Math.abs(u)-36,Math.abs(v)-26), h0=this.hNew(x,z); op(ck(x>>4,z>>4)).cols.push(x,z,d<=0?T:Math.round(lerp(T,h0,d/4))); }
    // terrain et lignes
    for(let u=-24;u<=24;u++) for(let v=-15;v<=15;v++){ const au=Math.abs(u), av=Math.abs(v), cc=Math.abs(Math.hypot(u,v)-5)<0.55;
      const line=au===24||av===15||u===0||cc||(au===18&&av<=8)||(av===8&&au>=18)||(au===21&&av<=4)||(av===4&&au>=21)||(au===12&&v===0);
      put(u,v,T,line?44:1); }
    // piste autour
    for(let u=-30;u<=30;u++) for(let v=-18;v<=18;v++){ if(Math.abs(u)<=24&&Math.abs(v)<=15) continue; put(u,v,T,49); }
    // buts : poteaux, barre, filets
    for(const s of [-1,1]){ for(let y=T+1;y<=T+3;y++) for(const v of [-4,4]) put(s*24,v,y,20);
      for(let v=-4;v<=4;v++) put(s*24,v,T+3,20);
      for(let v=-4;v<=4;v++) for(let y=T+1;y<=T+3;y++) put(s*27,v,y,9);
      for(const v of [-4,4]) for(let u=25;u<=26;u++) for(let y=T+1;y<=T+3;y++) put(s*u,v,y,9);
      for(let u=25;u<=27;u++) for(let v=-4;v<=4;v++) put(s*u,v,T+4,9); }
    // tribunes (côtés longs et bouts), mur du fond, entrées au milieu des côtés longs
    const seat=(row,u)=>row%2?(u<0?31:30):24;
    for(const s of [-1,1]){ for(let u=-31;u<=31;u++){ const gap=Math.abs(u)<=2;
        for(let k=0;k<4;k++){ const v=s*(19+k); for(let y=T+1;y<=T+1+k;y++) put(u,v,y,gap?0:y===T+1+k?seat(k,u):45); }
        for(let y=T+1;y<=T+6;y++) put(u,s*23,y,gap&&y<=T+3?0:45); }
      for(let v=-17;v<=17;v++){ for(let k=0;k<4;k++){ const u=s*(31+k); for(let y=T+1;y<=T+1+k;y++) put(u,v,y,y===T+1+k?seat(k,s*-1):45); }
        for(let y=T+1;y<=T+6;y++) put(s*35,v,y,45); } }
    // tableau d'affichage et projecteurs
    for(let v=-5;v<=5;v++) for(let y=T+7;y<=T+11;y++) put(35,v,y,Math.abs(v)===5||y===T+7||y===T+11?44:13);
    for(const [u,v] of [[-34,-22],[34,-22],[-34,22],[34,22]]){ for(let y=T+1;y<=T+16;y++) put(u,v,y,4);
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ put(u+a,v+b,T+17,a===0&&b===0?32:18); } }
    return {x:cx,z:cz,top:T,ops,stadium:true,key:'stadium'}; };
  { const gp=M.genPost; M.genPost=function(W,cx,cz){ const r=gp?gp.apply(this,arguments):undefined; const Q=this.stadiumQ(); if(Q&&Math.abs(cx*16+8-Q.x)<64&&Math.abs(cz*16+8-Q.z)<56) this.stampVillage(W,cx,cz,Q); return r; }; }
  /* une pyramide ne reste pas à moitié sous le stade : elle lui laisse la place */
  { const rp=M.regionP; M.regionP=function(rx,rz){ const k=ck(rx,rz); if(this.pcache.has(k)) return this.pcache.get(k); const Q=rp.call(this,rx,rz); if(!Q||this.dim&&this.dim!=='earth') return Q; const S=this.stadiumQ();
      if(!S||Math.abs(Q.x-S.x)>54||Math.abs(Q.z-S.z)>44) return Q; this.pcache.set(k,null); const i=this.pyramids.indexOf(Q); if(i>=0) this.pyramids.splice(i,1); for(const c of Q.chests) this.chestInfo.delete(c); return null; }; }
  M.ballReset=function(){ const Q=this.stQ, b=this.ball; if(!Q||!b) return; b.x=Q.x+0.5; b.z=Q.z+0.5; b.y=Q.top+2.5; b.vx=b.vy=b.vz=0; b.goalT=0; };
  M.ballKick=function(dx,dz,pw,up){ const b=this.ball; if(!b) return; const l=Math.hypot(dx,dz)||1; b.vx=dx/l*pw; b.vz=dz/l*pw; b.vy=Math.max(b.vy,up); tone(220,140,0.08,'square',0.04); };
  M.ballTick=function(dt){
    const Q=this.onPlanet&&this.onPlanet()?null:this.stadiumQ(); let b=this.ball;
    const d=Q?Math.hypot(P.x-Q.x,P.z-Q.z):1e9; const sb=$('stScore');
    if(!Q||d>120){ if(b){ this.scene.remove(b.m); this.ball=null; } if(sb) sb.style.display='none'; return; }
    if(!b){ const m=new THREE.Mesh(sph(0.45),new THREE.MeshLambertMaterial({map:ballTex()})); m.castShadow=true; this.scene.add(m); b=this.ball={m,x:0,y:0,z:0,vx:0,vy:0,vz:0,goalT:0}; this.ballReset(); this.score=this.score||[0,0]; }
    if(d<46&&!this.stHi){ this.stHi=1; banner('⚽ Le stade de foot ! Pousse le ballon dans le but · ⚔️ près du ballon = tir puissant'); }
    if(sb){ sb.style.display=d<60?'':'none'; sb.textContent='⚽ 🔴 '+this.score[0]+' - '+this.score[1]+' 🔵'; }
    const R=0.45, sol=(x,y,z)=>{ const k=this.get(Math.floor(x),Math.floor(y),Math.floor(z)); return !!k&&!MB[k].liquid; };
    // pousser le ballon en marchant, en voiture ou à moto
    const pv=this.ride, px=pv?pv.x:P.x, pz=pv?pv.z:P.z, py=pv?pv.y:P.y, pr=pv?(VEH[pv.type].r||1.4)*0.7:0.55;
    const dx=b.x-px, dz=b.z-pz, dd=Math.hypot(dx,dz);
    if(dd<pr+R&&b.y>py-0.6&&b.y<py+2.2){ const sp=pv?Math.abs(pv.spd||0):Math.hypot(P.vx,P.vz), n=dd||1;
      this.ballKick(dx,dz,Math.max(4,sp*1.5+3),2.2+sp*0.12); b.x=px+dx/n*(pr+R+0.02); b.z=pz+dz/n*(pr+R+0.02); }
    if(b.goalT>0){ b.goalT-=dt; if(b.goalT<=0) this.ballReset(); }
    const gr=this.grav||1; b.vy-=22*gr*dt; const spd=Math.hypot(b.vx,b.vy,b.vz), n=Math.max(1,Math.ceil(spd*dt/0.3)), h=dt/n;
    for(let i=0;i<n;i++){ const nx=b.x+b.vx*h; if(sol(nx+Math.sign(b.vx)*R,b.y,b.z)) b.vx*=-0.6; else b.x=nx;
      const nz=b.z+b.vz*h; if(sol(b.x,b.y,nz+Math.sign(b.vz)*R)) b.vz*=-0.6; else b.z=nz;
      const ny=b.y+b.vy*h; if(b.vy<0&&sol(b.x,ny-R,b.z)){ b.y=Math.floor(ny-R)+1+R; b.vy=Math.abs(b.vy)>2?-b.vy*0.5:0; b.on=true; }
      else if(b.vy>0&&sol(b.x,ny+R,b.z)){ b.vy*=-0.3; } else { b.y=ny; b.on=false; } }
    if(b.on){ const f=Math.max(0,1-1.3*dt); b.vx*=f; b.vz*=f; }
    b.m.position.set(b.x,b.y,b.z); const hs=Math.hypot(b.vx,b.vz); if(hs>0.05){ b.m.rotation.x+=b.vz*dt/R; b.m.rotation.z-=b.vx*dt/R; }
    // but !
    const ux=b.x-Q.x-0.5, vz=b.z-Q.z-0.5;
    if(b.goalT<=0&&Math.abs(ux)>24.6&&Math.abs(ux)<27&&Math.abs(vz)<3.6&&b.y<Q.top+3.2){ const team=ux>0?1:0; this.score[team]++; b.goalT=2.2;
      banner('⚽ BUUUT ! 🔴 '+this.score[0]+' - '+this.score[1]+' 🔵'); sfx('win'); vib(80); for(let k=0;k<5;k++) burst(this.scene,b.x+rand(-2,2),b.y+rand(0,3),b.z+rand(-2,2),['#e63946','#3b5bdb','#ffd23f','#ffffff','#7ed957'][k],10,5,true);
      if(this.evt) this.evt('goal'); }
    else if(b.goalT<=0&&(Math.abs(ux)>37||Math.abs(vz)>28||b.y<Q.top-6)){ b.goalT=1; }
  };
  { const oa=M.onAction; M.onAction=function(){ const b=this.ball;
      if(b&&!this.ride&&!this.piloting&&!this.heldW()&&Math.hypot(b.x-P.x,b.z-P.z)<2.4&&Math.abs(b.y-P.y-0.5)<1.6){ PA.swing=0.28; this.ballKick(Math.sin(P.yaw),Math.cos(P.yaw),17,6); sfx('boing'); return; }
      return oa.apply(this,arguments); }; }
  /* ---------------- téléportation ---------------- */
  M.tpTo=function(x,y,z,msg,dim){
    if(this.piloting) this.droneStop(); if(this.ride) this.exitVehicle(true); this.closePanel();
    if(dim&&dim!==(this.dim||'earth')){ if(dim!=='earth'&&netLive()){ banner('🪐 En ligne avec des copains, les planètes ne sont pas encore ouvertes'); return; } this.dimSwitch(dim); }
    if(this.plFx) this.plFx(); else sfx('boing');
    const X=Math.floor(x), Z=Math.floor(z); P.x=x; P.z=z; P.y=Number.isFinite(y)?y:this.colTop(X,Z)+0.2; P.vx=P.vy=P.vz=0; P.inv=1.5;
    if(this.solidAt(P.x,P.y+0.5,P.z)||this.solidAt(P.x,P.y+1.5,P.z)) P.y=this.colTop(X,Z)+0.2;
    snapCam(); this.stream(true); if(msg) banner(msg); this.dirtySave=true; };
  M.tpDest=function(){ const L=[], earth=!(this.onPlanet&&this.onPlanet()), s=this.spawn||[MCW/2,30,MCD/2];
    L.push({ic:'🏠',t:'Maison',d:earth?'Le point de départ (ou ton lit)':'Rentrer sur Terre',go:()=>earth?this.tpTo(s[0],s[1]+0.3,s[2],'🏠 À la maison !'):(this.closePanel(),this.leavePlanet(true))});
    const Q=this.stadiumQ(); if(Q) L.push({ic:'⚽',t:'Stade de foot',d:'Avec le ballon et les buts',go:()=>this.tpTo(Q.x+0.5,undefined,Q.z+0.5+13,'⚽ Au stade de foot !','earth')});
    if(earth){ let bv=null, bd=1e9; for(const V of this.villagesNear(P.x-400,P.z-400,P.x+400,P.z+400)){ const d=Math.hypot(V.x-P.x,V.z-P.z); if(d<bd&&d>20){ bd=d; bv=V; } }
      if(bv) L.push({ic:'🏘️',t:'Village '+(bv.name||''),d:Math.round(bd)+' m',go:()=>this.tpTo(bv.x+0.5,undefined,bv.z+0.5,'🏘️ Bienvenue à '+(bv.name||'ce village')+' !')});
      let ba=null, bb=1e9; if(this.airportsNear) for(const A of this.airportsNear(P.x-650,P.z-650,P.x+650,P.z+650)){ const d=Math.hypot(A.x-P.x,A.z-P.z); if(d<bb){ bb=d; ba=A; } }
      if(ba) L.push({ic:'✈️',t:'Aéroport',d:Math.round(bb)+' m',go:()=>{ const p=ba.plane; this.tpTo(p[0]+(ba.ax?0:3),ba.top+1.2,p[2]+(ba.ax?3:0),'✈️ À l\'aéroport !'); }}); }
    for(const id in PLANETS) if(S.mc.st['v_'+id]){ const PL=PLANETS[id]; L.push({ic:PL.ic,t:PL.nm,d:'Planète déjà visitée',go:()=>{ if(netLive()){ banner('🪐 En ligne avec des copains, les planètes ne sont pas encore ouvertes'); return; } if(this.ride) this.exitVehicle(true); this.closePanel(); if(this.dim===id) this.tpTo(8.5,undefined,8.5,PL.ic+' '+PL.nm); else this.enterPlanet(id); }}); }
    return L; };
  { const op=M.openPanel; M.openPanel=function(kind){ if(kind!=='tp') return op.apply(this,arguments);
      op.call(this,'inv'); this.panel='tp'; const p=$('mcPanel'), head=p.children[0], body=p.children[1]; head.children[0].textContent='🌀 Téléportation'; body.innerHTML='';
      const row=(ic,t,d,label,cb,cls)=>{ const R=this.mkRow(ic,t,d), b=el('button','buy'); b.textContent=label; if(cls) b.style.background=cls; b.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); cb(); }); R.r.appendChild(b); body.appendChild(R.r); return R; };
      const H=t=>{ const h=el('h4','set-h'); h.textContent=t; body.appendChild(h); };
      H('Lieux 🗺️'); for(const D of this.tpDest()) row(D.ic,D.t,D.d,'🌀 Y aller',D.go);
      H('Mes balises 📍'); const wp=S.mc.wp||(S.mc.wp=[]);
      wp.forEach((w,i)=>{ const R=row('📍',w.n,w.d==='earth'?'Sur Terre':(PLANETS[w.d]?PLANETS[w.d].ic+' '+PLANETS[w.d].nm:''),'🌀 Y aller',()=>this.tpTo(w.x,w.y,w.z,'📍 '+w.n,w.d));
        const x=el('button','buy'); x.textContent='🗑️'; x.style.marginLeft='6px'; x.style.background='#ffe0e6'; x.addEventListener('click',e=>{ e.stopPropagation(); wp.splice(i,1); save(); this.openPanel('tp'); }); R.r.appendChild(x); });
      if(wp.length<6) row('➕','Poser une balise ici','Pour revenir ici quand tu veux','📍 Poser',()=>{ wp.push({n:'Balise '+(wp.length+1),x:+P.x.toFixed(2),y:+(P.y+0.2).toFixed(2),z:+P.z.toFixed(2),d:this.dim||'earth'}); save(); sfx('cp'); banner('📍 Balise posée !'); this.openPanel('tp'); });
      if(netLive()){ H('Mes amis 👥'); let any=false;
        NET.players.forEach((q,id)=>{ const s=q.s; if(!Array.isArray(s)||!s.slice(0,3).every(Number.isFinite)) return; any=true;
          row('🧑',q.name||'Copain','Aller le rejoindre','🌀 Y aller',()=>this.tpTo(s[0]+rand(-1.5,1.5),s[1]+0.3,s[2]+rand(-1.5,1.5),'🌀 Tu as rejoint '+(q.name||'ton ami')+' !','earth'));
          row('🧲',q.name||'Copain','Le faire venir près de toi','🧲 Faire venir',()=>{ netMsg({tp:[+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2)],by:S.name},id); this.closePanel(); banner('🧲 '+(q.name||'Ton ami')+' arrive près de toi !'); sfx('boing'); },'#e8f6ff'); });
        if(any) row('🧲','Tous mes amis','Les faire tous venir près de toi','🧲 Tous',()=>{ netMsg({tp:[+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2)],by:S.name}); this.closePanel(); banner('🧲 Tous tes amis arrivent !'); sfx('boing'); },'#e8f6ff');
        else body.appendChild(el('p','','Tes amis apparaîtront ici dès qu\'ils seront dans le monde.')); }
      else { const p2=el('p',''); p2.textContent='👥 Joue en ligne avec des copains pour aller les rejoindre ou les faire venir près de toi.'; p2.style.marginTop='10px'; body.appendChild(p2); } }; }
  { const nm=M.netMsg; M.netMsg=function(from,m){ if(m&&Array.isArray(m.tp)&&m.tp.length===3&&m.tp.every(Number.isFinite)){ const q=NET.players.get(from);
        this.tpTo(m.tp[0]+rand(-1.5,1.5),m.tp[1]+0.3,m.tp[2]+rand(-1.5,1.5),'🌀 '+(q?q.name:netCleanTxt(m.by||'Ton ami',20))+' t\'a téléporté près de lui !','earth'); return; }
      if(nm) return nm.apply(this,arguments); }; }
  /* ---------------- chaque image ---------------- */
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.alTick(dt); this.ballTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const st=M.start; M.start=function(){ this.aliens=[]; this.ball=null; this.stQ=undefined; this.stHi=0; this.score=[0,0]; const r=st.apply(this,arguments);
      let b=$('mcTp'); if(!b){ b=el('button','iconbtn ia'); b.id='mcTp'; b.textContent='🌀'; b.setAttribute('aria-label','Téléportation'); const bar=$('mcBar'), c=$('mcConB'); if(bar){ if(c&&c.parentNode===bar) bar.insertBefore(b,c); else bar.appendChild(b); }
        b.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); if(G&&G.openPanel) G.panel==='tp'?G.closePanel():G.openPanel('tp'); }); }
      let s=$('stScore'); if(!s){ s=el('div','pill'); s.id='stScore'; s.style.display='none'; $('hud').appendChild(s); }
      return r; }; }
  { const s0=M.stop; M.stop=function(){ this.alClear(); if(this.ball){ this.scene.remove(this.ball.m); this.ball=null; } const s=$('stScore'); if(s) s.style.display='none'; return s0.apply(this,arguments); }; }
}
