/* =========================================================
   31. Monde de Blocs : armes sur les voitures, motos, avions
       et drones (⚔️ mitrailleuse, bouton 🚀 roquette ou 💣 bombe)
   ========================================================= */
const VARM={
  car:{gun:{k:'vgun',col:'#ffd23f',dmg:5,spd:90,cd:0.11},mz:[[-0.45,0.9,1.7],[0.45,0.9,1.7]],sp:'rocket'},
  moto:{gun:{k:'vgun',col:'#ffd23f',dmg:5,spd:90,cd:0.13},mz:[[-0.27,0.62,1.0],[0.27,0.62,1.0]],sp:'rocket'},
  plane:{gun:{k:'vgun',col:'#ff7a3c',dmg:6,spd:115,cd:0.08},mz:[[-1.6,0.7,1.3],[1.6,0.7,1.3]],sp:'bomb'}
};
const VROCK=Object.assign({},MWPN[152],{n:'Roquette',dmg:18,spd:44,cd:0.9});
const VTORP=Object.assign({},VROCK,{n:'Torpille',spd:28});
const VBOMB={k:'vbomb',n:'Bombe',col:'#2b2d42',dmg:22,spd:1,grav:24,expl:1,cd:0.6};
const VSFX={
  gun:()=>{ tone(980,260,0.07,'square',0.03); },
  rocket:()=>{ rcWhoosh(false); tone(220,90,0.35,'sawtooth',0.04); },
  bomb:()=>{ tone(900,180,0.7,'sine',0.045); }
};
/* canons visibles sur les véhicules (ils suivent la caisse quand elle penche) */
{ const vm0=vehMesh;
  vehMesh=function(type,col){ const r=vm0(type,col), A=VARM[type]; if(!A) return r;
    const metal=lam('#3a3f48'), hot=lam('#ff9f1c'), add=(geo,mat,x,y,z,rx)=>{ const m=mk(geo,mat,false); m.position.set(x,y,z); if(rx) m.rotation.x=rx; r.body.add(m); return m; };
    for(const [x,y,z] of A.mz){ const L=type==='plane'?0.9:0.7;
      add(box(0.18,0.16,0.34),metal,x,y-0.02,z-L-0.12);
      add(cyl(0.055,0.055,L,8),metal,x,y,z-L/2,Math.PI/2);
      add(cyl(0.075,0.075,0.08,8),hot,x,y,z-0.04,Math.PI/2);
      if(type==='plane'){ add(cyl(0.11,0.11,0.8,8),lam('#e8ecf3'),x*0.72,y-0.12,z-0.9,Math.PI/2); add(cone(0.11,0.22,8),lam('#e63946'),x*0.72,y-0.12,z-0.39,Math.PI/2); } }
    if(type==='plane'){ add(box(0.36,0.14,0.8),metal,0,0.48,0.1); add(sph(0.2),lam('#2b2d42'),0,0.34,0.1); }
    return r; }; }
{ const M=GAMES.mc;
  M.vehArmed=function(){ const v=this.ride; return v&&VARM[v.type]?v:null; };
  M.droneArmed=function(){ return this.piloting&&this.dr&&this.dr.state==='fly'?this.dr:null; };
  // auto-visée douce (aide « visée auto ») vers un monstre devant
  M.vAim=function(ox,oy,oz,dx,dy,dz,rng,cosMin){ if(S.ez.aim===false||!this.aimTarget) return [dx,dy,dz];
    const tg=this.aimTarget(ox,oy,oz,dx,dy,dz,rng,cosMin); if(!tg) return [dx,dy,dz];
    let ax=tg.x-ox, ay=tg.y-oy, az=tg.z-oz; const l=Math.hypot(ax,ay,az)||1; return [ax/l,ay/l,az/l]; };
  M.vehFire=function(kind){
    const v=this.vehArmed(); if(!v) return false; const A=VARM[v.type], cd=this.vcd||(this.vcd={g:0,s:0});
    const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw), rx=Math.cos(v.yaw), rz=-Math.sin(v.yaw), fly=v.type==='plane'&&v.air, vy=fly?(v.vy||0):0;
    let dx=fx, dy=fly?clamp(vy/Math.max(Math.abs(v.spd),8),-0.6,0.6):0, dz=fz; { const l=Math.hypot(dx,dy,dz); dx/=l; dy/=l; dz/=l; }
    const at=p=>[v.x+rx*p[0]+fx*p[2],v.y+p[1],v.z+rz*p[0]+fz*p[2]];
    if(kind==='gun'){ if(cd.g>0) return false; cd.g=A.gun.cd; this.vSide=(this.vSide||0)^1;
      const [ox,oy,oz]=at(A.mz[this.vSide]), [ax,ay,az]=this.vAim(ox,oy,oz,dx,dy,dz,60,0.9);
      const p=this.shoot(A.gun,ox,oy,oz,ax,ay,az,'p'); p.vx+=fx*v.spd; p.vz+=fz*v.spd; p.vy+=vy; p.t=1.6;
      burst(this.scene,ox+ax*0.3,oy,oz+az*0.3,'#fff2a0',2,1.2,true); VSFX.gun(); return true; }
    if(cd.s>0){ this.vSpecNo(); return false; }
    if(A.sp==='bomb'){ if(!fly){ toast('💣 Les bombes, c\'est en vol : décolle d\'abord avec ▲ !'); return false; }
      cd.s=VBOMB.cd; const p=this.shoot(VBOMB,v.x,v.y+0.25,v.z,0,-1,0,'p'); p.vx=fx*v.spd*0.95; p.vz=fz*v.spd*0.95; p.vy=vy-2; p.t=9; VSFX.bomb(); return true; }
    cd.s=VROCK.cd; this.vSide2=(this.vSide2||0)^1;
    const [ox,oy,oz]=at(A.mz[this.vSide2]), [ax,ay,az]=this.vAim(ox,oy,oz,dx,dy,dz,80,0.86);
    const p=this.shoot(VROCK,ox,oy+0.08,oz,ax,ay,az,'p'); p.vx+=fx*v.spd; p.vz+=fz*v.spd; p.vy+=vy;
    burst(this.scene,ox,oy,oz,'#ffb020',5,2,true); VSFX.rocket(); vib(30); return true;
  };
  M.droneSpec=function(){ const d=this.droneArmed(); if(!d) return false; const cd=this.vcd||(this.vcd={g:0,s:0}); if(cd.s>0){ this.vSpecNo(); return false; } cd.s=1.1;
    const fx=cam.fx||-Math.sin(cam.yaw), fy=cam.fy||0, fz=cam.fz||-Math.cos(cam.yaw), ox=d.x+fx*0.9, oy=d.y+fy*0.9-0.12, oz=d.z+fz*0.9;
    const [ax,ay,az]=this.vAim(ox,oy,oz,fx,fy,fz,70,0.42);
    this.shoot(d.kind==='sea'?VTORP:VROCK,ox,oy,oz,ax,ay,az,'p'); VSFX.rocket(); vib(30); d.vx=(d.vx||0)-ax*1.2; d.vz=(d.vz||0)-az*1.2; return true; };
  M.vSpecNo=function(){ const b=$('mcSpec'); if(b&&b.classList){ b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } };
  M.vSpec=function(){ return this.vehArmed()?this.vehFire('spec'):this.droneSpec(); };
  // la bombe : une vraie bombe noire avec ailerons
  { const sh=M.shoot; M.shoot=function(W){ const p=sh.apply(this,arguments); if(W&&W.k==='vbomb'&&p&&p.m){ this.scene.remove(p.m);
      const g=new THREE.Group(), b=mk(sph(0.26),lam('#2b2d42'),false); b.scale.set(1,1,1.5); g.add(b);
      for(let k=0;k<4;k++){ const f=mk(box(0.04,0.22,0.22),lam('#e63946'),false); f.position.z=-0.4; f.rotation.z=k*Math.PI/2; f.position.x=Math.sin(k*Math.PI/2)*0.08; f.position.y=Math.cos(k*Math.PI/2)*0.08; g.add(f); }
      g.position.copy(p.m.position); this.scene.add(g); p.m=g; } return p; }; }
  // pas de blessure pour le conducteur ou le pilote du drone quand sa propre roquette explose près de lui
  { const bo=M.boom; M.boom=function(){ if(!(this.ride||this.piloting)) return bo.apply(this,arguments); this.hurt=()=>{}; try{ return bo.apply(this,arguments); } finally{ delete this.hurt; } }; }
  // ⚔️ : mitrailleuse au lieu du klaxon ; ▲ (ou H) : klaxon en voiture et à moto
  { const h0=M.honk; M.honk=function(){ if(this.vehArmed()){ this.vehFire('gun'); return; } return h0.apply(this,arguments); }; }
  { const e0=M.enterVehicle; M.enterVehicle=function(v){ const r=e0.apply(this,arguments); if(this.ride===v&&VARM[v.type]){ this.vcd={g:0,s:0.4};
      banner(v.type==='plane'?'✈️ Accélère, puis ▲ pour décoller · ⚔️ mitrailleuse (reste appuyé) · 💣 bombe en vol':(v.type==='moto'?'🏍️':'🚗')+' ⚔️ mitrailleuse (reste appuyé) · 🚀 roquette · ▲ klaxon · 🚪 descendre'); } return r; }; }
  M.vArmTick=function(dt){ const cd=this.vcd||(this.vcd={g:0,s:0}); cd.g-=dt; cd.s-=dt;
    const v=this.vehArmed(), d=this.droneArmed(), hud=$('hud'), on=!!(v||d), ic=v?(VARM[v.type].sp==='bomb'?'💣':'🚀'):'🚀';
    if(this._vOn!==on||this._vIc!==ic){ this._vOn=on; this._vIc=ic; if(hud&&hud.classList) hud.classList.toggle('armed',on); const b=$('mcSpec'); if(b){ b.textContent=ic; b.setAttribute('aria-label',ic==='💣'?'Bombe':'Roquette'); } }
    const ba=$('bAct'); if(ba&&ba.dataset){ if(v&&!ba.dataset.icv){ ba.dataset.icv=ba.innerHTML; ba.innerHTML='🔫'; } else if(!v&&ba.dataset.icv){ ba.innerHTML=ba.dataset.icv; delete ba.dataset.icv; } }
    const b=$('mcSpec'); if(b&&b.classList) b.classList.toggle('cd',cd.s>0);
    if(d&&!this._dTip){ this._dTip=1; toast('🚀 Nouveau : le bouton 🚀 lance un '+(d.kind==='sea'?'torpille':'missile')+' !'); }
    if(!v) return; const a=$('bAct'); if((a&&a.classList&&a.classList.contains('down'))||VKEY.has('KeyF')) this.vehFire('gun');
  };
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.vArmTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const s0=M.stop; M.stop=function(){ const h=$('hud'); if(h&&h.classList) h.classList.remove('armed'); this._vOn=undefined; return s0.apply(this,arguments); }; }
}
/* bouton 🚀 / 💣, touches F (tir), R (roquette ou bombe), H (klaxon) */
const VKEY=new Set();
{ const hud=$('hud'), b=document.createElement('button'); b.id='mcSpec'; b.className='rbtn ia'; b.textContent='🚀'; b.setAttribute('aria-label','Roquette');
  if(hud&&hud.appendChild) hud.appendChild(b);
  if(b.addEventListener){ b.addEventListener('pointerdown',e=>{ e.preventDefault&&e.preventDefault(); e.stopPropagation&&e.stopPropagation(); if(G&&G.vSpec){ b.classList.add('down'); G.vSpec(); } });
    for(const ev of ['pointerup','pointercancel','pointerleave']) b.addEventListener(ev,()=>b.classList.remove('down')); }
  const bj=$('bJump'); if(bj&&bj.addEventListener) bj.addEventListener('pointerdown',()=>{ const v=G&&G.vehArmed&&G.vehArmed(); if(v&&(v.type==='car'||v.type==='moto')) VSND.horn[v.type](); });
  addEventListener('keydown',e=>{ if(!G||!G.vehArmed) return; const v=G.vehArmed(), d=G.droneArmed&&G.droneArmed(); if(!v&&!d) return;
    if(e.code==='KeyF') VKEY.add('KeyF'); else if(e.code==='KeyR'&&!e.repeat) G.vSpec(); else if(e.code==='KeyH'&&v&&(v.type==='car'||v.type==='moto')&&!e.repeat) VSND.horn[v.type](); });
  addEventListener('keyup',e=>VKEY.delete(e.code));
  addEventListener('blur',()=>VKEY.clear()); }
