/* =========================================================
   40. Monde de Blocs : extraterrestres farceurs (enlèvements)
       et défenses anti-soucoupe
   - De temps en temps (⚙️ Réglages : Jamais / Parfois / Souvent),
     une soucoupe farceuse arrive sur Terre. Elle vise un
     villageois proche, ou toi (pas quand tu es dans un véhicule),
     descend un rayon vert et soulève sa cible.
   - Te défendre : tire dessus (blaster, arc, bazooka, armes des
     véhicules et des drones : visée auto), tes combattants 🛡️🏹
     tirent aussi, les tourelles laser 🔫 tirent toutes seules,
     le bouclier 🛡️ empêche tout enlèvement dessous, le radar 📡
     la repère de loin (alarme, elle arrive moins vite).
     Soucoupe chassée : la cible redescend en parachute, +25 🪙.
   - Pris dans le rayon : tape vite sur « 💪 » pour t'échapper.
   - Enlevé : tu te retrouves dans le vaisseau-mère (dans
     l'espace, au-dessus de toi). Évite les gardes 👽 et appuie
     sur le gros bouton rouge : la trappe s'ouvre, tout le monde
     saute en parachute et les villageois enlevés rentrent chez
     eux. On peut aussi y aller avec 🌀 Téléportation.
   - Les villageois enlevés manquent dans leur village tant
     qu'on ne les a pas libérés (sauvegardé avec le monde).
   ========================================================= */
const ABD={HP:24,SHIPY:175,LIFT:1.7};
const ADEF={shield:{n:'Bouclier anti-soucoupe',ic:'🛡️',price:120,item:180,r:14,d:'Un dôme de 14 blocs : les soucoupes ne peuvent enlever personne dessous.'},
  turret:{n:'Tourelle laser',ic:'🔫',price:90,item:181,rng:34,d:'Tire toute seule sur les soucoupes jusqu\'à 34 blocs.'},
  radar:{n:'Radar',ic:'📡',price:50,item:182,rng:220,d:'Repère les soucoupes de loin : alarme, et elles arrivent moins vite.'}};
for(const k in ADEF){ const D=ADEF[k]; MITEMS[D.item]={n:D.n,ic:D.ic,price:D.price,dfn:k,d:D.d}; }
const ALASER={k:'laser',col:'#7cff6b',spd:85,dmg:3};
function defMesh(k){ const g=new THREE.Group(), A=(geo,c,x,y,z,par)=>{ const m=mk(geo,typeof c==='string'?lam(c):c); m.position.set(x,y,z); (par||g).add(m); return m; };
  const glow=c=>matC('dG'+c,()=>new THREE.MeshBasicMaterial({color:c}));
  A(box(1,0.3,1),'#5a6070',0,0.15,0); const p={};
  if(k==='shield'){ A(cyl(0.18,0.26,1.2,10),'#c9ced6',0,0.9,0); p.orb=A(sph(0.36),glow('#5ff2ff'),0,1.75,0);
    const dm=new THREE.Mesh(new THREE.SphereGeometry(ADEF.shield.r,28,14,0,TAU,0,Math.PI/2),new THREE.MeshBasicMaterial({color:'#7fe9ff',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
    dm.visible=false; g.add(dm); p.dome=dm; }
  else if(k==='turret'){ A(cyl(0.3,0.4,0.6,10),'#8e95a3',0,0.6,0); const hd=new THREE.Group(); hd.position.set(0,1.05,0); g.add(hd); A(box(0.6,0.42,0.6),'#3b5bdb',0,0,0,hd);
    const b=A(cyl(0.08,0.08,0.9,8),'#2b2d42',0,0.05,0.5,hd); b.rotation.x=Math.PI/2; A(sph(0.09),glow('#7cff6b'),0,0.05,0.97,hd); p.head=hd; }
  else { A(cyl(0.08,0.1,1.6,8),'#c9ced6',0,1.0,0); const dg=new THREE.Group(); dg.position.set(0,1.85,0); g.add(dg); const d=A(cyl(0.6,0.15,0.18,14),'#f4f4f4',0,0,0.05,dg); d.rotation.x=Math.PI/2.4; A(sph(0.07),glow('#ff4f4f'),0,0.1,0.35,dg); p.dish=dg; }
  return {g,p}; }
{ const M=GAMES.mc;
  const ab=()=>S.mc.ab||'some';
  const vkey=V=>V.x+','+V.z;
  /* ---------------- défenses (posées comme les véhicules, rangées en restant appuyé) ---------------- */
  M.addDef=function(k,x,y,z){ if(!ADEF[k]) return null; const D=defMesh(k); D.g.position.set(x,y,z); this.scene.add(D.g);
    const d={dfn:k,type:'def',x,y,z,m:D.g,p:D.p,cd:rand(0,0.4),fl:0}; this.defs.push(d); return d; };
  M.removeDef=function(d){ const i=this.defs.indexOf(d); if(i<0) return; this.defs.splice(i,1); this.scene.remove(d.m); burst(this.scene,d.x,d.y+0.8,d.z,'#ffffff',10,3); sfx('poof'); this.dirtySave=true; };
  { const pa=M.placeAt; M.placeAt=function(h){ const id=this.hot[this.sel], it=MITEMS[id];
      if(it&&it.dfn&&this.avail(id)){ if(this.dim&&this.dim!=='earth'){ banner('🛸 Les défenses servent sur Terre'); sfx('nope'); return; }
        if(this.defs.length>=24){ banner('🛡️ Déjà 24 défenses : reste appuyé sur l\'une d\'elles pour la ranger'); sfx('nope'); return; }
        const x=h.x+h.nx, y=h.y+h.ny, z=h.z+h.nz, below=this.get(x,y-1,z), cur=this.get(x,y,z); if(!below||(cur&&!MB[cur].liquid)) return;
        const d=this.addDef(it.dfn,x+0.5,y,z+0.5); sfx('place'); this.dirtySave=true; if(d&&d.p.dome){ d.fl=1.6; }
        banner(it.ic+' '+it.n+' posé'+(it.dfn==='shield'?' : personne ne peut être enlevé sous le dôme':it.dfn==='turret'?' : elle tirera sur les soucoupes':' : il surveille le ciel')); return; }
      return pa.apply(this,arguments); }; }
  { const pv=M.pickVehicle; M.pickVehicle=function(d){ const r=pv.apply(this,arguments); let best=r;
      for(const q of this.defs||[]){ if(this.dim&&this.dim!=='earth') break; const cx=q.x-cam.px, cy=q.y+0.9-cam.py, cz=q.z-cam.pz, t=cx*d[0]+cy*d[1]+cz*d[2]; if(t<0) continue;
        if(Math.hypot(cx-d[0]*t,cy-d[1]*t,cz-d[2]*t)<1.1&&Math.hypot(q.x-P.x,q.z-P.z)<10&&(!best||t<best.t)) best={v:q,t}; }
      return best; }; }
  { const en=M.enterVehicle; M.enterVehicle=function(v){ if(v&&v.dfn){ const D=ADEF[v.dfn]; banner(D.ic+' '+D.n+' : '+D.d+' (reste appuyé dessus pour le ranger)'); sfx('click'); if(v.p.dome) v.fl=1.6; return; } return en.apply(this,arguments); }; }
  { const rv=M.removeVehicle; M.removeVehicle=function(v){ if(v&&v.dfn){ this.removeDef(v); const D=ADEF[v.dfn]; setTimeout(()=>banner('🧰 '+D.ic+' '+D.n+' rangé'),0); return; } return rv.apply(this,arguments); }; }
  M.shieldAt=function(x,z){ for(const d of this.defs) if(d.dfn==='shield'&&Math.hypot(d.x-x,d.z-z)<ADEF.shield.r) return d; return null; };
  /* ---------------- la soucoupe farceuse ---------------- */
  M.raidPick=function(){ const vs=[]; for(const e of this.mobs){ if(e.kind!=='villager'||e.dead||e.beamed) continue; if(Math.hypot(e.x-P.x,e.z-P.z)<60) vs.push(e); }
    const meOk=!this.ride&&!this.pass&&!(this.dr&&this.dr.state==='fly')&&!P.fly;
    if(vs.length&&(Math.random()<0.65||!meOk)){ vs.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z)); return {kind:'vil',e:vs[Math.floor(Math.random()*Math.min(3,vs.length))]}; }
    return meOk?{kind:'me'}:null; };
  M.raidStart=function(force){
    if(this.raid||this.ship||(this.dim&&this.dim!=='earth')||this.over) return false; const tg=this.raidPick(); if(!tg){ if(force){ banner('🛸 Pas de cible : descends de ton véhicule ou va près d\'un village'); sfx('nope'); } return false; }
    const T=tg.kind==='me'?P:tg.e, radar=this.defs.some(d=>d.dfn==='radar'&&Math.hypot(d.x-T.x,d.z-T.z)<ADEF.radar.rng), a=rand(0,TAU), r=radar?120:55;
    const cols=['#9be37a','#ff8fc7','#c77dff','#ffd23f'], V=vehMesh('ufo','#6b5bd6'), al=alienMesh(cols[Math.floor(Math.random()*4)]); al.g.scale.setScalar(0.8); al.g.position.set(0,0.28,0); V.body.add(al.g);
    const bm=new THREE.Mesh(cyl(0.9,2.3,1,18),new THREE.MeshBasicMaterial({color:'#9dff7a',transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); bm.visible=false; bm.castShadow=false; bm.receiveShadow=false;
    this.scene.add(V.g); this.scene.add(bm);
    this.raid={V,al,m:V.g,beam:bm,x:T.x+Math.cos(a)*r,y:T.y+40,z:T.z+Math.sin(a)*r,hp:ABD.HP,ph:'arrive',tg,sp:radar?9:14,life:0,lift:0,fail:0,esc:0,hit:0,radar,y0:0,wob:rand(0,TAU)};
    for(let k=0;k<5;k++) tone(520+k*90,980+k*90,0.12,'square',0.035,k*0.13);
    if(radar) banner('📡 Ton radar a repéré une soucoupe farceuse ! Prépare-toi 🛸');
    else banner(tg.kind==='me'?'🛸 Une soucoupe farceuse arrive… elle te vise ! Défends-toi !':'🛸 Une soucoupe farceuse arrive sur le village ! Protège '+(tg.e.name||'les villageois')+' !');
    vib(80); return true; };
  M.raidTarget=function(){ const R=this.raid, t=R.tg; if(t.kind==='me') return {x:P.x,y:P.y,z:P.z}; const e=t.e; if(!e||e.dead) return null; return {x:e.x,y:e.y,z:e.z}; };
  M.raidHurt=function(n){ const R=this.raid; if(!R||R.ph==='flee'||R.ph==='gone') return; R.hp-=n; R.hit=0.15; sfx('hit');
    if(R.hp<=0){ R.ph='flee'; this.raidDrop(true); S.mc.abw=(S.mc.abw||0)+1; this.addCash(25); for(let k=0;k<4;k++) tone(900-k*140,500-k*140,0.14,'sawtooth',0.04,k*0.1);
      banner('🎉 Soucoupe chassée ! '+(R.tg.kind==='me'?'Tu redescends en parachute 🪂':(R.tg.e&&R.tg.e.name?R.tg.e.name+' redescend en parachute 🪂':'Le villageois est sauvé 🪂'))+' (+25 🪙)'); saveSoon(); } };
  /* la cible retombe doucement en parachute */
  M.raidDrop=function(save){ const R=this.raid; if(!R) return; R.beam.visible=false; const t=R.tg;
    if(t.kind==='me'){ if(R.lift>0.3){ this.frozen=false; this.paraOn(); } this.escUI(false); }
    else if(t.e&&!t.e.dead&&t.e.beamed){ const e=t.e; e.beamed=false; if(R.lift>0.3){ e.para=gliderMesh('#4fd1ff'); e.para.visible=true; e.para.scale.setScalar(0.8); e.m.add(e.para); e.paraY=e.y; e.vy=0; } }
    R.lift=0; };
  M.paraOn=function(){ if(this.para) return; this.para=gliderMesh('#ff4f8b'); this.para.visible=true; PA.root.add(this.para); P.fall=-4.5; P.vy=-4.5; P.onGround=false; this.paraT=0; };
  M.paraOff=function(){ if(this.para){ PA.root.remove(this.para); this.para=null; } if(P.fall) P.fall=0; };
  M.raidTick=function(dt){ const R=this.raid; if(!R) return;
    R.life+=dt; const t=this.time; R.m.rotation.y+=dt*1.4; if(R.V.parts.ring) R.V.parts.ring.rotation.y+=dt*4; R.al.arms[1].rotation.z=2.4+Math.sin(t*9)*0.5;
    R.V.body.rotation.z=R.ph==='flee'?R.V.body.rotation.z+dt*6:Math.sin(t*2+R.wob)*0.1; R.hit=Math.max(0,R.hit-dt); R.al.g.visible=!(R.hit>0&&Math.floor(R.hit*40)%2);
    const far=Math.hypot(R.x-P.x,R.z-P.z)>170;
    if(R.ph==='flee'||R.ph==='leave'){ R.y+=dt*(R.ph==='flee'?16:20); R.x+=Math.cos(R.wob)*dt*10; R.z+=Math.sin(R.wob)*dt*10; if(R.ph==='flee'&&Math.random()<0.5) burst(this.scene,R.x,R.y,R.z,'#555b66',1,1.5);
      if(R.y>P.y+90||far){ this.raidEnd(); return; } }
    else { const T=this.raidTarget(); if(!T||far||R.life>50){ if(R.tg.kind==='vil'&&R.lift>0) this.raidDrop(); R.ph='leave'; R.beam.visible=false; return; }
      const hx=T.x, hz=T.z, gy=R.tg.kind==='me'?(R.y0||T.y):(R.tg.e.gy!==undefined?R.tg.e.gy:T.y), hy=gy+10.5;
      if(R.ph==='arrive'){ const dx=hx-R.x, dy=hy-R.y, dz=hz-R.z, l=Math.hypot(dx,dy,dz), s=Math.min(l,R.sp*dt); if(l>0.01){ R.x+=dx/l*s; R.y+=dy/l*s; R.z+=dz/l*s; }
        if(l<1.2){ R.ph='beam'; R.y0=T.y; if(R.tg.kind==='vil'){ const e=R.tg.e; if(e.sleep&&this.wake) this.wake(e); e.gy=e.y; } else { R.y0=P.y; }
          R.beam.visible=true; tone(300,900,0.5,'sine',0.05); } }
      else if(R.ph==='beam'){ R.x=lerp(R.x,hx,Math.min(1,dt*1.5)); R.z=lerp(R.z,hz,Math.min(1,dt*1.5)); R.y=lerp(R.y,hy,Math.min(1,dt*2));
        const sh=this.shieldAt(R.x,R.z);
        if(sh){ R.fail+=dt; sh.fl=0.8; if(Math.random()<0.6) burst(this.scene,R.x+rand(-1.5,1.5),sh.y+ADEF.shield.r*0.55,R.z+rand(-1.5,1.5),'#7fe9ff',2,3,true);
          if(R.lift>0) this.raidDrop(); if(R.fail>3){ R.ph='leave'; R.beam.visible=false; banner('😤 Raté ! Le bouclier 🛡️ protège tout le monde'); sfx('nope'); } }
        else { R.lift+=ABD.LIFT*dt*(R.tg.kind==='me'?0.85:1);
          if(R.tg.kind==='vil'){ const e=R.tg.e; e.beamed=true; e.x=lerp(e.x,R.x,Math.min(1,dt*2)); e.z=lerp(e.z,R.z,Math.min(1,dt*2)); e.y=e.gy+R.lift; e.vy=0; e.m.position.set(e.x,e.y,e.z); e.m.rotation.y+=dt*3;
            if(e.y>=R.y-1.3){ this.raidTake(e); return; } }
          else { this.frozen=true; P.x=lerp(P.x,R.x,Math.min(1,dt*2)); P.z=lerp(P.z,R.z,Math.min(1,dt*2)); P.y=R.y0+R.lift; P.vx=P.vy=P.vz=0; P.yaw+=dt*2.5; this.escUI(true);
            if(P.y>=R.y-1.6){ this.escUI(false); R.beam.visible=false; R.ph='leave'; R.lift=0; this.raidEnd(); this.shipEnter('capture'); return; } } } } }
    R.m.position.set(R.x,R.y,R.z);
    if(R.beam.visible){ const gy=R.tg.kind==='me'?(R.y0||P.y):(R.tg.e&&R.tg.e.gy!==undefined?R.tg.e.gy:R.y-10), L=Math.max(1,R.y-gy-0.3); R.beam.scale.set(1,L,1); R.beam.position.set(R.x,R.y-0.3-L/2,R.z); R.beam.material.opacity=0.22+Math.sin(t*12)*0.06; }
    /* défenses et tirs */
    for(const d of this.defs){ if(d.dfn==='turret'&&R.ph!=='gone'){ const dx=R.x-d.x, dy=R.y-(d.y+1.05), dz=R.z-d.z, l=Math.hypot(dx,dy,dz);
        if(l<ADEF.turret.rng){ d.p.head.rotation.y=Math.atan2(dx,dz); d.cd-=dt; if(d.cd<=0&&R.ph!=='flee'&&R.ph!=='leave'){ d.cd=0.45; const ox=d.x+dx/l*0.9, oy=d.y+1.1+dy/l*0.9, oz=d.z+dz/l*0.9; this.shoot(ALASER,ox,oy,oz,dx/l,dy/l,dz/l,'a'); if(Math.hypot(P.x-d.x,P.z-d.z)<30) tone(1400,700,0.06,'square',0.02); } } } }
    for(const a of this.allies||[]){ if(a.down>0||a.K.melee||R.ph==='flee'||R.ph==='leave') continue; const d=Math.hypot(R.x-a.x,R.z-a.z); if(d>a.K.rng+14) continue; a.ufoCd=(a.ufoCd||rand(0,1))-dt;
      if(a.ufoCd<=0){ a.ufoCd=a.K.cd*1.3; a.yaw=Math.atan2(R.x-a.x,R.z-a.z); a.A.swing=0.28; this.allyShoot(a,{x:R.x,y:R.y-1,z:R.z}); } }
    for(let i=this.projs.length-1;i>=0;i--){ const p=this.projs[i]; if(p.owner==='z') continue; const ox=p.ox===undefined?p.x:p.ox, oy=p.oy===undefined?p.y:p.oy, oz=p.oz===undefined?p.z:p.oz; p.ox=p.x; p.oy=p.y; p.oz=p.z;
      const sx=p.x-ox, sy=p.y-oy, sz=p.z-oz, ll=sx*sx+sy*sy+sz*sz, u=ll>0?clamp(((R.x-ox)*sx+(R.y-oy)*sy+(R.z-oz)*sz)/ll,0,1):0, cx=ox+sx*u-R.x, cy=oy+sy*u-R.y, cz=oz+sz*u-R.z;
      if(cx*cx+cy*cy+cz*cz<2.6*2.6&&R.ph!=='flee'&&R.ph!=='leave'){ this.scene.remove(p.m); this.projs.splice(i,1); burst(this.scene,p.x,p.y,p.z,p.W.col||'#ffffff',8,4,true); this.raidHurt(Math.round((p.dmg||p.W.dmg||3)*(p.W.expl?1.5:1))); } }
    this.raidHud(); };
  M.raidTake=function(e){ const R=this.raid, V=e.vil, k=V?vkey(V):'?', tk=S.mc.abtk||(S.mc.abtk=[]);
    if(tk.length<30) tk.push([k,String(e.name||'Villageois').slice(0,20),Math.max(0,VPROFS.indexOf(e.prof))]); e.dead=true; e.beamed=false;
    R.beam.visible=false; R.ph='leave'; R.lift=0; for(let k2=0;k2<4;k2++) tone(500+k2*150,1200+k2*150,0.09,'triangle',0.04,k2*0.08);
    banner('🛸 Oh non ! Les farceurs ont enlevé '+(e.name||'un villageois')+' ! Libère les villageois dans le vaisseau-mère (🌀 Téléportation)'); this.dirtySave=true; saveSoon(); };
  M.raidEnd=function(){ const R=this.raid; if(!R) return; if(R.ph!=='flee'&&R.lift>0) this.raidDrop(); this.scene.remove(R.m); this.scene.remove(R.beam); R.beam.geometry.dispose(); R.beam.material.dispose();
    this.raid=null; this.escUI(false); if(R.tg.kind==='me'&&this.frozen&&!this.ship&&!this.ride) this.frozen=false; this.raidHud(); this.abT=this.abNext(); };
  M.abNext=function(){ const m=ab(); return m==='often'?rand(55,100):rand(150,260); };
  /* ---------------- 💪 s'échapper du rayon ---------------- */
  M.escUI=function(on){ const b=$('abdEsc'); if(!b) return; if(on&&b.style.display==='none'){ b.style.display=''; this.escN=0; if(this.abUI) this.abUI.bar.style.width='0%'; } else if(!on&&b.style.display!=='none') b.style.display='none'; };
  M.escTap=function(){ const R=this.raid; if(!R||R.tg.kind!=='me'||R.ph!=='beam') return; this.escN=(this.escN||0)+1; sfx('click'); vib(15); if(this.abUI) this.abUI.bar.style.width=Math.min(100,this.escN*10)+'%';
    if(this.escN>=10){ this.raidDrop(); R.ph='leave'; banner('💪 Tu t\'es échappé ! Les farceurs repartent bredouilles'); this.addCash(10); } };
  M.raidHud=function(){ const b=$('abdPill'); if(!b) return; const R=this.raid; if(!R||R.ph==='leave'||R.ph==='flee'||this.panel){ if(b.style.display!=='none') b.style.display='none'; return; }
    const dx=R.x-P.x, dz=R.z-P.z, d=Math.hypot(dx,dz), a=Math.atan2(dx,dz)-Math.atan2(cam.fx,cam.fz), hp=Math.max(0,Math.min(5,Math.ceil(R.hp/ABD.HP*5)));
    b.style.display=''; const t='🛸 '+Math.round(d)+' m · '+'⚡'.repeat(hp), U=this.abUI; if(U&&b._t!==t){ b._t=t; U.tx.textContent=t; } if(U) U.ar.style.transform='rotate('+(-a)+'rad)'; };
  /* visée auto : les armes des véhicules, des drones et à pied visent la soucoupe */
  { const at=M.aimTarget; M.aimTarget=function(ox,oy,oz,fx,fy,fz,maxD,cosMin){ const b=at.apply(this,arguments), R=this.raid; if(!R||R.ph==='flee'||R.ph==='leave') return b;
      const dx=R.x-ox, dy=R.y-oy, dz=R.z-oz, l=Math.hypot(dx,dy,dz); if(l<1||l>Math.max(maxD,60)) return b; const c=(dx*fx+dy*fy+dz*fz)/l; if(c<Math.min(cosMin,0.75)) return b;
      if(b&&Math.hypot(b.x-ox,b.y-oy,b.z-oz)<l*0.6) return b; return {x:R.x,y:R.y,z:R.z}; }; }
  { const fi=M.fire; M.fire=function(sx,sy){ const R=this.raid, id=this.hot[this.sel], W=MWPN[id];
      if(R&&W&&!W.melee&&S.ez.aim!==false&&R.ph!=='flee'&&R.ph!=='leave'&&this.canUse(id)&&this.wcd<=0){ const d=sx===undefined?this.screenDir(innerWidth/2,innerHeight/2):this.screenDir(sx,sy);
        const ox=P.x+Math.sin(P.yaw)*0.5, oy=P.y+1.35, oz=P.z+Math.cos(P.yaw)*0.5; let dx=R.x-ox, dy=R.y-oy, dz=R.z-oz; const l=Math.hypot(dx,dy,dz);
        if(l<70&&(dx*d[0]+dy*d[1]+dz*d[2])/l>0.82){ this.wcd=W.cd; PA.swing=0.28; if(W.grav) dy+=l*l*W.grav/(2*W.spd*W.spd); const l2=Math.hypot(dx,dy,dz); this.shoot(W,ox,oy,oz,dx/l2,dy/l2,dz/l2,'p'); sfx(W.k==='bow'?'swing':'pew'); return true; } }
      return fi.apply(this,arguments); }; }
  /* ---------------- le vaisseau-mère ---------------- */
  M.shipEnter=function(why){ if(this.ship) return; if(this.ride) this.exitVehicle(true); if(this.pass&&this.passLeave) this.passLeave();
    this.closePanel&&this.closePanel(); this.paraOff(); const cx=P.x, cz=P.z, y=ABD.SHIPY, back={x:P.x,z:P.z};
    const g=new THREE.Group(); g.position.set(cx,y,cz); this.scene.add(g); const own=[];
    const A=(geo,mat,x,yy,z)=>{ const m=mk(geo,mat,false); m.position.set(x,yy,z); g.add(m); return m; }, glow=c=>matC('dG'+c,()=>new THREE.MeshBasicMaterial({color:c}));
    A(cyl(13,13,0.6,40),lam('#4a5368'),0,-0.3,0); A(cyl(8.6,8.6,0.62,40),lam('#5d6880'),0,-0.3,0); A(cyl(3,3,0.64,24),lam('#3a4256'),0,-0.3,0); A(cyl(13,6,3,40),lam('#363c4c'),0,-2.1,0);
    for(const rr of [3.1,8.7,12.7]){ const ring=A(new THREE.TorusGeometry(rr,0.07,6,48),glow('#5ff2ff'),0,0.03,0); ring.rotation.x=Math.PI/2; }
    const lights=[]; for(let i=0;i<24;i++){ const a=i/24*TAU; lights.push(A(sph(0.22),glow(['#ff4f8b','#ffd23f','#5ff2ff'][i%3]),Math.cos(a)*13.1,-0.2,Math.sin(a)*13.1)); }
    const dmat=new THREE.MeshLambertMaterial({color:'#bff4ff',transparent:true,opacity:0.16,depthWrite:false,side:THREE.DoubleSide}); own.push(dmat);
    A(new THREE.SphereGeometry(12.8,32,14,0,TAU,0,Math.PI/2),dmat,0,0,0);
    A(cyl(1.3,1.7,1.2,16),lam('#5a6070'),0,0.6,0); const scr=A(box(1.6,0.7,0.1),glow('#7cff6b'),0,1.5,0); scr.rotation.y=0.3;
    const bt=A(cyl(0.5,0.65,1.0,14),lam('#3b3b4f'),-9,0.5,0), btn=A(sph(0.42),glow('#ff2d2d'),-9,1.12,0); const arr=A(new THREE.ConeGeometry(0.35,0.7,10),glow('#ffd23f'),-9,2.6,0); arr.rotation.x=Math.PI;
    const guards=[]; for(const [r,sp,c] of [[5,0.55,'#9be37a'],[8.2,-0.42,'#c77dff']]){ const al=alienMesh(c); al.g.scale.setScalar(1.15); g.add(al.g); guards.push({al,r,sp,a:rand(0,TAU)}); }
    const tk=S.mc.abtk||[], cages=[]; const bmat=new THREE.MeshLambertMaterial({color:'#c8f2ff',transparent:true,opacity:0.22,depthWrite:false}); own.push(bmat);
    tk.slice(0,9).forEach((q,i)=>{ const a=Math.PI*0.3+i/Math.max(1,Math.min(9,tk.length))*Math.PI*1.4, x=Math.cos(a)*11, z=Math.sin(a)*11;
      const pr=VPROFS[q[2]]||VPROFS[0], VA=villagerAvatar(pr,{seed:i*977+5,skin:SKINS[i%6],hair:'#6b4423',eye:'#3b82f6'},q[1]+' '+pr.ic); VA.root.position.set(x,0.15,z); VA.root.rotation.y=Math.atan2(-x,-z); g.add(VA.root);
      A(sph(1.05),bmat,x,1.05,z); cages.push(VA); });
    const myCage=A(sph(1.05),bmat,10.5,1.05,0);
    this.ship={g,own,cx,cz,y,back,why,guards,cages,btn,arr,lights,myCage,pop:why==='capture'?2.2:0.6,t:0,caught:0,camD:cam.dist};
    if(this.raid) this.raidEnd(); P.x=cx+10.5; P.z=cz; P.y=y; P.vx=P.vy=P.vz=0; P.yaw=-Math.PI/2; this.frozen=true; cam.dist=7; cam.yaw=P.yaw+Math.PI; snapCam();
    const nb=tk.length; for(let k=0;k<5;k++) tone(300+k*120,600+k*120,0.15,'sine',0.04,k*0.12);
    banner(why==='capture'?'🛸 Enlevé ! Tu es dans le vaisseau des farceurs. Évite les gardes 👽 et cours appuyer sur le gros bouton rouge 🔴':'🛸 Vaisseau-mère : évite les gardes 👽 et appuie sur le gros bouton rouge 🔴'+(nb?' pour libérer '+nb+' villageois':''));
    const h=$('abdShip'); if(h){ h.style.display=''; h.textContent='🔴 Va au bouton rouge'+(nb?' · '+nb+' villageois à libérer':''); } };
  M.shipTick=function(dt){ const s=this.ship; if(!s) return; s.t+=dt; const tt=this.time; this.frozen=true;
    s.lights.forEach((l,i)=>{ l.visible=Math.floor(tt*4+i)%3!==0; }); s.arr.position.y=2.6+Math.sin(tt*4)*0.25; s.btn.scale.setScalar(1+Math.sin(tt*8)*0.08);
    s.cages.forEach((c,i)=>{ c.root.position.y=0.15+Math.sin(tt*2+i)*0.12; animAvatar(c,dt,0,true); });
    for(const q of s.guards){ q.a+=q.sp*dt; const x=Math.cos(q.a)*q.r, z=Math.sin(q.a)*q.r; q.al.g.position.set(x,0,z); q.al.g.rotation.y=Math.atan2(-Math.sin(q.a)*q.sp,Math.cos(q.a)*q.sp); q.al.arms[1].rotation.z=2.4+Math.sin(tt*9)*0.5;
      for(const L of q.al.legs) L.rotation.x=Math.sin(tt*9+(L.position.x>0?0:Math.PI))*0.5; }
    if(s.pop>0){ s.pop-=dt; P.vx=P.vz=0; if(s.pop<=0){ s.myCage.visible=false; burst(this.scene,P.x,P.y+1,P.z,'#c8f2ff',14,4,true); sfx('poof'); } }
    else { const sn=Math.sin(cam.yaw), cs=Math.cos(cam.yaw); let ix=inp.x, iy=inp.y; const il=Math.hypot(ix,iy); if(il>1){ ix/=il; iy/=il; }
      const wx=-sn*iy+cs*ix, wz=-cs*iy-sn*ix, sp=4.3; P.vx=lerp(P.vx,wx*sp,Math.min(1,dt*12)); P.vz=lerp(P.vz,wz*sp,Math.min(1,dt*12));
      let x=P.x+P.vx*dt-s.cx, z=P.z+P.vz*dt-s.cz; const r=Math.hypot(x,z); if(r>11.6){ x*=11.6/r; z*=11.6/r; } if(Math.hypot(x,z)<1.9){ const k=1.9/Math.max(0.01,Math.hypot(x,z)); x*=k; z*=k; }
      P.x=s.cx+x; P.z=s.cz+z; if(il>0.15) P.yaw=angLerp(P.yaw,Math.atan2(wx,wz),Math.min(1,14*dt));
      s.caught=Math.max(0,s.caught-dt);
      for(const q of s.guards){ const gx=s.cx+q.al.g.position.x, gz=s.cz+q.al.g.position.z; if(s.caught<=0&&Math.hypot(P.x-gx,P.z-gz)<1.05){ s.caught=1.2; P.x=s.cx+10.5; P.z=s.cz; P.vx=P.vz=0; s.myCage.visible=true; s.pop=1.2;
          banner('😜 Attrapé par un garde ! Retour dans la bulle… réessaie'); for(let k=0;k<3;k++) tone(700-k*120,500-k*120,0.08,'square',0.035,k*0.07); } }
      if(Math.hypot(P.x-(s.cx-9),P.z-s.cz)<1.4) this.shipWin(); }
    P.y=s.y; P.vy=0; P.onGround=true; };
  M.shipWin=function(){ const s=this.ship; if(!s) return; const tk=S.mc.abtk||[], n=tk.length; S.mc.abtk=[]; S.mc.abr=(S.mc.abr||0)+n;
    for(let k=0;k<6;k++) tone(500+k*110,900+k*110,0.12,'triangle',0.045,k*0.09); vib(120);
    this.shipLeave(); if(n) this.addCash(20+n*10); else this.addCash(10);
    banner('🔓 Trappe ouverte ! Tout le monde saute en parachute 🪂'+(n?' · '+n+' villageois libérés, ils rentrent chez eux !':''));
    for(const V of this.villages||[]) if(V.active){ const mine=tk.filter(q=>q[0]===vkey(V)); if(mine.length) this.vilReturn(V,mine); }
    this.dirtySave=true; saveSoon(); };
  /* les villageois libérés réapparaissent dans leur village (s'il est chargé) */
  M.vilReturn=function(V,list){ const r=mulberry32((Math.imul(V.x,73856093)^Math.imul(V.z,19349663))>>>0); for(const q of list){ if(this.mobs.some(e=>e.kind==='villager'&&e.vil===V&&e.name===q[1])) continue;
      const pi=Math.max(0,Math.min(VPROFS.length-1,q[2])); this.spawnVillager(V,pi,q[1],Math.floor(r()*9)); const e=this.mobs[this.mobs.length-1]; if(e&&e.kind==='villager'){ e.y+=24; e.paraY=e.y; e.para=gliderMesh('#4fd1ff'); e.para.visible=true; e.para.scale.setScalar(0.8); e.m.add(e.para); } } };
  M.shipLeave=function(){ const s=this.ship; if(!s) return; this.scene.remove(s.g); s.g.traverse(o=>{ if(o.geometry&&o.geometry.dispose) o.geometry.dispose(); }); s.own.forEach(m=>m.dispose()); s.cages.forEach(c=>{ try{ disposeAvatar(c); }catch(e){} });
    this.ship=null; this.frozen=false; cam.dist=s.camD||cam.dist; const h=$('abdShip'); if(h) h.style.display='none';
    const gx=Math.floor(s.back.x), gz=Math.floor(s.back.z), top=this.colTop(gx,gz); P.x=s.back.x; P.z=s.back.z; P.y=top+26; P.vx=P.vy=P.vz=0; this.paraOn(); snapCam(); this.stream(true); };
  /* ---------------- tick, sauvegarde, branchements ---------------- */
  M.abTick=function(dt){
    for(const d of this.defs){ const vis=!this.dim||this.dim==='earth'; if(d.m.visible!==vis) d.m.visible=vis;
      if(d.p.orb) d.p.orb.scale.setScalar(1+Math.sin(this.time*3+d.x)*0.12); if(d.p.dish) d.p.dish.rotation.y+=dt*1.6;
      if(d.p.dome){ d.fl=Math.max(0,d.fl-dt); d.p.dome.visible=d.fl>0; if(d.fl>0) d.p.dome.material.opacity=Math.min(0.22,d.fl*0.25); } }
    if(this.para&&(P.onGround||this.ride||P.fly)) this.paraOff(); else if(this.para){ P.fall=-4.5; this.para.rotation.z=Math.sin(this.time*2)*0.08; }
    for(const e of this.mobs){ if(!e.para) continue; e.vy=0; const g=this.colTop(Math.floor(e.x),Math.floor(e.z)); e.paraY=Math.max(g,(e.paraY===undefined?e.y:e.paraY)-3.5*dt); e.y=e.paraY; e.m.position.y=e.y; if(e.y<=g+0.01){ e.m.remove(e.para); e.para=null; e.paraY=undefined; burst(this.scene,e.x,e.y+0.2,e.z,'#ffffff',5,2); } }
    if(this.ship){ this.shipTick(dt); return; }
    if(this.raid){ this.raidTick(dt); return; }
    if(ab()==='never'||(this.dim&&this.dim!=='earth')||this.over||P.y>100) return;
    if(this.abT===undefined) this.abT=ab()==='often'?rand(30,50):rand(70,120);
    this.abT-=dt; if(this.abT<=0){ if(!this.raidStart()) this.abT=20; } };
  { const op=M.openPanel; M.openPanel=function(kind){ const r=op.apply(this,arguments); const p=$('mcPanel'), body=p&&p.children&&p.children[1]; if(!body) return r;
      if(kind==='settings'){ const h=el('h4','set-h'); h.textContent='Extraterrestres farceurs 🛸'; body.appendChild(h); const w=el('div','setBtns'); body.appendChild(w);
        for(const [k,t] of [['never','🙅<br>Jamais'],['some','🛸<br>Parfois'],['often','🛸🛸<br>Souvent']]){ const b=el('button',ab()===k?'on':'',t); b.style.setProperty('--c','#8b5cf6'); b.addEventListener('click',()=>{ S.mc.ab=k; this.abT=undefined; save(); sfx('click'); this.openPanel('settings'); }); w.appendChild(b); }
        const q=el('p'); q.textContent='Des soucoupes viennent enlever des villageois… ou toi ! Défends-toi : armes, combattants, tourelles laser 🔫, bouclier 🛡️ et radar 📡 (dans la boutique 🛒). Chassées : '+(S.mc.abw||0)+' · villageois libérés : '+(S.mc.abr||0)+'.'; body.appendChild(q);
        const b2=el('button','newWorld'); b2.textContent='🛸 Faire venir une soucoupe maintenant'; b2.addEventListener('click',()=>{ this.closePanel(); if(this.raid) banner('🛸 Une soucoupe est déjà là !'); else this.raidStart(true); }); body.appendChild(b2); }
      else if(kind==='tp'){ const n=(S.mc.abtk||[]).length, R=this.mkRow('🛸','Vaisseau-mère des farceurs',n?n+' villageois à libérer !':'Personne à libérer pour l\'instant'), b=el('button','buy'); b.textContent='🌀 Y aller';
        b.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); if(this.dim&&this.dim!=='earth'){ banner('🛸 Le vaisseau-mère tourne autour de la Terre'); sfx('nope'); return; } this.closePanel(); this.shipEnter('visit'); }); R.r.appendChild(b); body.insertBefore(R.r,body.firstChild); }
      return r; }; }
  { const rs=M.renderShop; M.renderShop=function(body){ rs.apply(this,arguments); const creative=this.mode==='creative', h=el('h4','set-h'); h.textContent='Défenses anti-soucoupe 🛸'; body.appendChild(h);
      for(const k of Object.keys(ADEF)){ const D=ADEF[k], id=D.item, own=this.canUse(id), R=this.mkRow(D.ic,D.n,D.d), b=el('button','buy'); b.textContent=creative?'Prendre':own?'✅ Équiper':'🪙 '+D.price;
        b.addEventListener('click',()=>{ if(!this.canUse(id)){ if((S.mc.cash||0)<D.price){ banner('🪙 Il te manque '+(D.price-S.mc.cash)+' pièces'); sfx('nope'); return; } S.mc.cash-=D.price; S.mc.own.push(id); sfx('buy'); }
          this.giveHot(id); banner(D.ic+' '+D.n+' dans ta main : touche le sol pour le poser'); this.closePanel(); }); R.r.appendChild(b); body.appendChild(R.r); } }; }
  /* les villageois enlevés manquent dans leur village */
  { const av=M.activateV; M.activateV=function(V){ const r=av.apply(this,arguments); const tk=(S.mc.abtk||[]).filter(q=>q[0]===vkey(V)); if(tk.length) for(const e of this.mobs) if(e.vil===V&&tk.some(q=>q[1]===e.name)) e.dead=true; return r; }; }
  { const sm=M.saveMC; M.saveMC=function(){ const s=this.ship, p0=[P.x,P.y,P.z]; if(s){ P.x=s.back.x; P.z=s.back.z; P.y=this.colTop(Math.floor(P.x),Math.floor(P.z))+1; }
      try{ sm.apply(this,arguments); } finally{ P.x=p0[0]; P.y=p0[1]; P.z=p0[2]; }
      if(NET.role==='guest') return; try{ const raw=localStorage.getItem(MCKEY); if(!raw) return; const data=JSON.parse(raw); data.ad=this.defs.map(d=>[d.dfn,+d.x.toFixed(2),+d.y.toFixed(2),+d.z.toFixed(2)]); localStorage.setItem(MCKEY,JSON.stringify(data)); }catch(e){} }; }
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.abTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const st=M.start; M.start=function(){ this.defs=[]; this.raid=null; this.ship=null; this.para=null; this.abT=undefined; const r=st.apply(this,arguments);
      try{ const raw=NET.role!=='guest'&&localStorage.getItem(MCKEY), sv=raw?JSON.parse(raw):null; if(sv&&Array.isArray(sv.ad)) for(const q of sv.ad.slice(0,24)) if(Array.isArray(q)&&ADEF[q[0]]&&q.slice(1,4).every(Number.isFinite)) this.addDef(q[0],q[1],q[2],q[3]); }catch(e){ console.warn(e); }
      const hud=$('hud'); for(const [id,cls] of [['abdPill','ab-pill'],['abdShip','ab-ship']]){ let b=$(id); if(!b){ b=el('div',cls); b.id=id; hud.appendChild(b); } b.style.display='none'; }
      const pl=$('abdPill'); pl.innerHTML=''; const tx=el('span',''), ar=el('span','ab-arr'); ar.textContent='⬆'; pl.appendChild(tx); pl.appendChild(ar);
      let e=$('abdEsc'); if(!e){ e=el('button','ia'); e.id='abdEsc'; hud.appendChild(e); e.addEventListener('pointerdown',ev=>{ ev.preventDefault(); ev.stopPropagation(); const g=mcG(); if(g&&g.escTap) g.escTap(); }); }
      e.innerHTML=''; const lab=el('span',''), bb=el('b',''), bar=el('i',''); lab.textContent='💪 Tape vite pour t\'échapper !'; bb.appendChild(bar); e.appendChild(lab); e.appendChild(bb);
      this.abUI={tx,ar,bar}; e.style.display='none'; return r; }; }
  { const s0=M.stop; M.stop=function(){ if(this.ship){ const s=this.ship; P.x=s.back.x; P.z=s.back.z; P.y=this.colTop(Math.floor(P.x),Math.floor(P.z))+1; this.scene.remove(s.g); this.ship=null; }
      if(this.raid) this.raidEnd(); this.paraOff(); for(const id of ['abdPill','abdShip','abdEsc']){ const b=$(id); if(b) b.style.display='none'; } return s0.apply(this,arguments); }; }
}
