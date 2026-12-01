/* =========================================================
   36. Monde de Blocs : conduite plus simple et sans accrocs
   (voiture, moto, avion au sol)
   - Joystick : vers le haut = avancer, en diagonale = avancer
     à fond en tournant, sur le côté seulement = avancer
     doucement en tournant, vers le bas = reculer.
   - Toute la carrosserie (4 coins + l'avant) touche les blocs :
     plus de voiture à moitié dans un mur ; contre un mur en
     biais, on glisse le long ; on ne tourne pas dans un mur.
   - Marches d'un bloc montées en douceur, plafond vérifié.
   - Coincé : petit conseil « ▼ pour reculer ».
   - Caméra : revient toujours derrière le véhicule.
   ========================================================= */
{ const M=GAMES.mc;
  const VFOOT={car:[0.62,1.3,1.15],moto:[0.3,0.95,0.85],plane:[0.5,2,1.6]};
  /* le véhicule (posé en x,z,y avec le cap yaw) touche-t-il un bloc ? sinon, hauteur du sol sous lui */
  M.vFoot=function(v,x,z,y,yaw){
    const F=VFOOT[v.type]||[0.6,VEH[v.type].L,VEH[v.type].L], fx=Math.sin(yaw), fz=Math.cos(yaw), rx=Math.cos(yaw), rz=-Math.sin(yaw);
    let g=-99;
    const pts=[[F[1],0],[F[1],F[0]],[F[1],-F[0]],[0,F[0]],[0,-F[0]],[-F[2],F[0]],[-F[2],-F[0]],[0,0]];
    for(const [a,b] of pts){ const px=x+fx*a+rx*b, pz=z+fz*a+rz*b, gk=this.vGround(px,pz,y);
      if(gk>y+1.05) return {hit:true,g};
      const hb=this.get(Math.floor(px),Math.floor(y+1.45),Math.floor(pz)); if(hb&&!MB[hb].liquid&&gk<y+0.5) return {hit:true,g};
      if(gk>g) g=gk; }
    return {hit:false,g}; };
  M.driveGround=function(v,K,dt,maxF){
    const jx=inp.x, jy=inp.y, mag=Math.min(1,Math.hypot(jx,jy)), X=Math.floor(v.x), Z=Math.floor(v.z);
    const cb=this.get(X,Math.floor(v.y+0.3),Z), lb=this.get(X,Math.floor(v.y-0.2),Z), wet=!!(cb&&MB[cb].liquid)||!!(lb&&MB[lb].liquid);
    const rev=jy<-0.35&&-jy>Math.abs(jx)*0.6, top=maxF||K.max;
    let tgt=0; if(rev) tgt=-K.back*Math.min(1,-jy); else if(mag>0.15) tgt=top*clamp(Math.max(0,jy)+Math.abs(jx)*0.45,0.25,1);
    if(wet) tgt=clamp(tgt,-2,3);
    const rate=tgt===0?10:Math.sign(tgt)!==Math.sign(v.spd)&&Math.abs(v.spd)>0.5?16:K.acc;
    v.spd=v.spd<tgt?Math.min(tgt,v.spd+rate*dt):Math.max(tgt,v.spd-rate*dt);
    const here=this.vFoot(v,v.x,v.z,v.y,v.yaw), ghost=here.hit;   // déjà coincé dans un bloc : on le laisse sortir
    /* direction : on ne tourne pas la carrosserie dans un mur */
    const ny=v.yaw-jx*K.turn*dt*clamp(Math.abs(v.spd)/4,0,1)*(v.spd<0?-1:1);
    if(ghost||!this.vFoot(v,v.x,v.z,v.y,ny).hit) v.yaw=ny;
    /* avancer, ou glisser le long du mur */
    const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw), dx=fx*v.spd*dt, dz=fz*v.spd*dt;
    let moved=false, hitW=false;
    if(ghost||!this.vFoot(v,v.x+dx,v.z+dz,v.y,v.yaw).hit){ v.x+=dx; v.z+=dz; moved=true; }
    else { hitW=true;
      const tryAx=(ax,az)=>{ const l=Math.hypot(ax,az); if(l<1e-4) return false; if(this.vFoot(v,v.x+ax,v.z+az,v.y,v.yaw).hit) return false;
        v.x+=ax; v.z+=az; const sd=Math.sign(v.spd), want=Math.atan2(ax*sd,az*sd), ry=angLerp(v.yaw,want,Math.min(1,5*dt)); if(!this.vFoot(v,v.x,v.z,v.y,ry).hit) v.yaw=ry; v.spd*=1-Math.min(0.9,(1-l/Math.hypot(dx,dz))*6*dt); return true; };
      if(Math.abs(v.spd)>0.3) moved=Math.abs(dx)>=Math.abs(dz)?(tryAx(dx,0)||tryAx(0,dz)):(tryAx(0,dz)||tryAx(dx,0));
      /* bloqué dans un coin : en poussant sur le côté, on pivote sur place pour repartir */
      if(!moved&&Math.abs(jx)>0.25){ const py=v.yaw-Math.sign(jx)*1.5*dt*(v.spd<0?-1:1), sd=v.spd<0?-1:1;
        for(const bk of [0,0.06,0.15]){ const qx=v.x-fx*bk*sd, qz=v.z-fz*bk*sd; if(!this.vFoot(v,qx,qz,v.y,py).hit){ v.x=qx; v.z=qz; v.yaw=py; break; } } }
      if(!moved&&Math.abs(v.spd)>0.3){ if(Math.abs(v.spd)>6){ sfx('hit'); burst(this.scene,v.x+fx*K.L*Math.sign(v.spd),v.y+0.8,v.z+fz*K.L*Math.sign(v.spd),'#ffffff',6,3); vib(30); } v.spd*=-0.2; } }
    /* sol : marches d'un bloc en douceur, chute avec la gravité */
    const g=this.vFoot(v,v.x,v.z,v.y,v.yaw).g;
    if(g>v.y+0.02){ v.y=Math.min(g,v.y+Math.max(0.03,12*dt)); v.vy=0; }
    else if(g<v.y-0.02){ v.vy-=25*dt; v.y+=v.vy*dt; if(v.y<=g){ v.y=g; v.vy=0; } }
    else { v.y=g; v.vy=0; }
    /* coincé contre un mur en poussant : petit conseil */
    if(!rev&&mag>0.3&&Math.abs(v.spd)<0.8&&hitW){ v.stuckT=(v.stuckT||0)+dt; if(v.stuckT>1.2&&!this._stuckTip){ this._stuckTip=1; banner('↩️ Bloqué ? Tire le joystick vers le bas pour reculer'); } } else v.stuckT=0;
    return wet; };
  /* la caméra revient derrière le véhicule, même après un grand tour (pas la soucoupe ni l'hélico : on les dirige par rapport à l'écran) */
  const VCAMF={car:1,moto:1,plane:1,boat:1,sub:1};
  { const ac=autoCam; autoCam=function(dt){ const g=G;
      if(g&&g.id==='mc'&&g.ride&&VCAMF[g.ride.type]&&!g.camUpd&&!g.fp&&S.ez.cam!==false&&!PAUSE&&!g.over&&!(camPtr&&camPtr.moved>8)&&performance.now()-lastDragT>1400){
        const v=g.ride, sp=Math.abs(v.spd||0)+Math.hypot(v.vx||0,v.vz||0); if(sp<1.5&&Math.hypot(inp.x,inp.y)<0.3) return;
        const want=v.yaw+Math.PI, d=Math.atan2(Math.sin(want-cam.yaw),Math.cos(want-cam.yaw)); cam.yaw+=d*Math.min(1,dt*(1.6+Math.min(sp,20)*0.12)); return; }
      return ac.apply(this,arguments); }; }
  { const ev=M.enterVehicle; M.enterVehicle=function(v){ this._stuckTip=0; return ev.apply(this,arguments); }; }
}
