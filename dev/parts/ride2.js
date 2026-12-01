/* =========================================================
   37. En ligne : monter à deux (ou plus) dans les véhicules
   - Près du véhicule d'un copain (voiture, moto, avion, bateau,
     sous-marin, soucoupe, hélico, fusée), un bouton
     « 🙋 Monter avec Léo » apparaît : on s'assoit derrière lui
     et on suit le véhicule partout, la caméra derrière.
   - ⚔️ : le passager tire à la mitrailleuse (vers le centre de
     l'écran) ; 🚪 Descendre pour repartir à pied. Si le
     conducteur descend ou s'en va, le passager descend aussi.
   - L'état du passager porte « @conducteur:place » : chez tout
     le monde son avatar est assis dans le bon véhicule.
   - Les véhicules des copains bougent en douceur (lissage),
     plus de petits sauts 10 fois par seconde.
   ========================================================= */
const SEAT2={car:[0,0.95,-1.05],moto:[0,1.0,-0.62],plane:[0,1.47,-0.95],boat:[0,0.72,-1.25],sub:[0,0.3,-0.3],ufo:[0.8,0.42,-0.1],heli:[0,0.85,-0.5],rocket:[0.6,1.2,0]};
function seatAt(pose,k){ const b=SEAT2[pose.type]||[0,0.9,-1], sx=b[0]+(k===1?0.7:k===2?-0.7:0)*(b[0]?-1:1), sy=b[1]-0.62, sz=b[2]-(k?0.25:0);
  const c=Math.cos(pose.yaw), s=Math.sin(pose.yaw); return {x:pose.x+sx*c+sz*s, y:pose.y+sy, z:pose.z-sx*s+sz*c}; }
/* véhicules des copains lissés, passagers assis au bon endroit */
{ const f=netDrawPlayer; netDrawPlayer=function(g,p,dt){ const r=f.apply(this,arguments); const s=p.s; if(!s) return r;
    if(p.veh&&s.length>=12&&VEH[s[6]]){ let q=p.vp; if(!q||q.type!==s[6]||Math.hypot(q.x-s[8],q.z-s[10])>15) q=p.vp={type:s[6],x:s[8],y:s[9],z:s[10],yaw:s[11]};
      const k=Math.min(1,dt*12); q.x=lerp(q.x,s[8],k); q.y=lerp(q.y,s[9],k); q.z=lerp(q.z,s[10],k); q.yaw=angLerp(q.yaw,s[11],k);
      p.veh.g.position.set(q.x,q.y,q.z); p.veh.g.rotation.y=q.yaw; }
    else p.vp=null;
    if(p.A&&typeof s[6]==='string'&&s[6][0]==='@'&&g.passPose){ const m=/^@([a-z0-9]{1,8}):([0-2])$/.exec(s[6]); const pose=m&&g.passPose(m[1]);
      if(pose){ const st=seatAt(pose,+m[2]); p.x=st.x; p.y=st.y; p.z=st.z; p.yaw=pose.yaw; p.A.root.position.set(st.x,st.y,st.z); p.A.root.rotation.y=pose.yaw; p.A.sit=true; } }
    return r; }; }
{ const M=GAMES.mc;
  /* où est le véhicule de ce joueur (moi ou un copain) ? */
  M.passPose=function(id){ if(id===NET.myId){ const v=this.ride; return v?{type:v.type,x:v.x,y:v.y,z:v.z,yaw:v.yaw}:null; }
    const p=NET.players.get(id); return p&&p.vp&&p.veh&&p.veh.g.visible?p.vp:null; };
  M.passBoard=function(id){
    if(this.ride||this.pass||!netLive()) return false; const pose=this.passPose(id), q=NET.players.get(id); if(!pose||!q) return false;
    let k=0; NET.players.forEach(o=>{ if(o!==q&&o.s&&typeof o.s[6]==='string'&&o.s[6].indexOf('@'+id+':')===0) k++; }); k=Math.min(2,k);
    this.closePanel&&this.closePanel(); this.setFly&&this.setFly(false);
    this.pass={id,k,lost:0,cd:0,name:q.name}; this.frozen=true; P.vx=P.vy=P.vz=0; PA.sit=true; this.camD0p=cam.dist; cam.dist=(VEH[pose.type]||VEH.car).cam;
    $('hud').classList.add('riding'); const e=$('mcExitV'); if(e) e.style.display=''; const bb=$('mcBoard'); if(bb) bb.style.display='none';
    netMsg({board:S.name},id); sfx('cp'); banner('🙋 Tu montes avec '+q.name+' ! ⚔️ pour tirer · 🚪 pour descendre'); return true; };
  M.passLeave=function(msg){ const ps=this.pass; if(!ps) return; this.pass=null; this.frozen=false; PA.sit=false; cam.dist=this.camD0p||7;
    if(!this.ride){ $('hud').classList.remove('riding'); const e=$('mcExitV'); if(e) e.style.display='none'; }
    const c=Math.cos(P.yaw), s=Math.sin(P.yaw); let px=P.x-c*1.8, pz=P.z+s*1.8; let py=this.colTop?this.colTop(Math.floor(px),Math.floor(pz)):P.y;
    if(py>P.y+3||py<P.y-12){ px=P.x; pz=P.z; py=P.y+0.6; } P.x=px; P.y=py; P.z=pz; P.vx=P.vy=P.vz=0; P.onGround=false; P.fall=0;
    if(netLive()) netMsg({unboard:S.name},ps.id); sfx('click'); if(msg) banner(msg); };
  M.passTick=function(dt){ const ps=this.pass;
    if(ps){ const pose=netLive()?this.passPose(ps.id):null;
      if(!pose){ ps.lost+=dt; if(ps.lost>0.8) this.passLeave('🚪 '+ps.name+' est descendu, toi aussi !'); return; }
      ps.lost=0; ps.cd=Math.max(0,ps.cd-dt); const st=seatAt(pose,ps.k); P.x=st.x; P.y=st.y; P.z=st.z; P.yaw=pose.yaw; P.vx=P.vy=P.vz=0; P.onGround=true; PA.sit=true;
      cam.dist=(VEH[pose.type]||VEH.car).cam; const a=$('bAct'); if(a&&a.classList&&a.classList.contains('down')) this.passFire(); return; }
    /* bouton « Monter avec … » près du véhicule d'un copain */
    this.pbT=(this.pbT||0)-dt; if(this.pbT>0) return; this.pbT=0.2; const b=$('mcBoard'); if(!b) return;
    let best=null, bd=6.5; if(!this.ride&&netLive()&&!this.panel) NET.players.forEach((q,id)=>{ const v=q.vp; if(!v||!q.veh||!q.veh.g.visible) return; const d=Math.hypot(v.x-P.x,v.z-P.z); if(d<bd&&Math.abs(v.y-P.y)<4){ bd=d; best=id; } });
    if(best){ const q=NET.players.get(best), t='🙋 Monter avec '+q.name; if(b.textContent!==t) b.textContent=t; b.dataset.id=best; b.style.display=''; } else if(b.style.display!=='none') b.style.display='none'; };
  /* le passager tire avec la mitrailleuse, vers le centre de l'écran */
  M.passFire=function(){ const ps=this.pass; if(!ps||ps.cd>0||!this.shoot) return false; const pose=this.passPose(ps.id); if(!pose) return false;
    const A=VARM[pose.type]||VARM.car, W=A.gun; ps.cd=W.cd*1.3; const d=this.screenDir(innerWidth/2,innerHeight/2), ox=P.x+d[0]*0.8, oy=P.y+1.25, oz=P.z+d[2]*0.8;
    const a=this.vAim?this.vAim(ox,oy,oz,d[0],d[1],d[2],60,0.9):d; this.shoot(W,ox,oy,oz,a[0],a[1],a[2],'p'); burst(this.scene,ox+a[0]*0.3,oy,oz+a[2]*0.3,'#fff2a0',2,1.2,true); if(typeof VSFX!=='undefined'&&VSFX.gun) VSFX.gun(); return true; };
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.passTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const ns=M.netState; M.netState=function(){ const s=ns.apply(this,arguments); if(this.pass&&Array.isArray(s)&&s.length===6){ s[5]|=4; s.push('@'+this.pass.id+':'+this.pass.k); } return s; }; }
  { const ex=M.exitVehicle; M.exitVehicle=function(){ if(this.pass){ this.passLeave(); return true; } return ex.apply(this,arguments); }; }
  { const en=M.enterVehicle; M.enterVehicle=function(){ if(this.pass) return; return en.apply(this,arguments); }; }
  { const oa=M.onAction; M.onAction=function(){ if(this.pass){ this.passFire(); return; } return oa.apply(this,arguments); }; }
  { const ac=M.act; M.act=function(){ if(this.pass) return; return ac.apply(this,arguments); }; }
  { const nm=M.netMsg; M.netMsg=function(from,m){ const q=NET.players.get(from), n=q?q.name:netCleanTxt((m&&(m.board||m.unboard))||'Ton copain',20);
      if(m&&typeof m.board==='string'){ banner('🙋 '+n+' monte avec toi !'); sfx('cp'); return; }
      if(m&&typeof m.unboard==='string'){ netFeed('🚪 '+n+' est descendu de ton véhicule'); return; }
      if(nm) return nm.apply(this,arguments); }; }
  { const st=M.start; M.start=function(){ this.pass=null; const r=st.apply(this,arguments);
      let b=$('mcBoard'); if(!b){ b=el('button','ia'); b.id='mcBoard'; b.style.display='none'; $('hud').appendChild(b);
        b.addEventListener('click',e=>{ e.stopPropagation(); const g=mcG(); if(g&&g.passBoard&&b.dataset.id) g.passBoard(b.dataset.id); }); }
      b.style.display='none'; return r; }; }
  { const s0=M.stop; M.stop=function(){ this.pass=null; const b=$('mcBoard'); if(b) b.style.display='none'; return s0.apply(this,arguments); }; }
  /* caméra du passager : derrière le véhicule */
  { const ac=autoCam; autoCam=function(dt){ const g=G;
      if(g&&g.id==='mc'&&g.pass&&S.ez.cam!==false&&!PAUSE&&!(camPtr&&camPtr.moved>8)&&performance.now()-lastDragT>1400){ const pose=g.passPose(g.pass.id);
        if(pose){ const want=pose.yaw+Math.PI, d=Math.atan2(Math.sin(want-cam.yaw),Math.cos(want-cam.yaw)); cam.yaw+=d*Math.min(1,dt*2.4); } return; }
      return ac.apply(this,arguments); }; }
}
