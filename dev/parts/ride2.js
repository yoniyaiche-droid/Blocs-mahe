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
/* places des passagers (x : côté, y : hauteur, z : avant/arrière). Voiture, bateau, sous-marin : le 1er passager
   s'assoit À CÔTÉ du conducteur (qui se décale de DSHIFT) : il ne cache plus la route au conducteur.
   Moto, avion, hélico : derrière, mais le conducteur le voit en transparence (PGHOST). */
const SEATS={car:[[-0.36,0.9,-0.3],[0.36,0.95,-1.05],[-0.36,0.95,-1.05]],moto:[[0,1.0,-0.62],[0,1.0,-1.05],[0,1.0,-1.45]],plane:[[0,1.47,-0.95],[0,1.47,-1.6],[0,1.47,-2.2]],
  boat:[[-0.42,0.72,-0.45],[0.42,0.72,-1.25],[-0.42,0.72,-1.25]],sub:[[-0.32,0.3,0.55],[0.32,0.3,-0.3],[-0.32,0.3,-0.3]],ufo:[[0.8,0.42,-0.1],[-0.8,0.42,-0.1],[0,0.42,-0.9]],
  heli:[[0,0.85,-0.5],[0.45,0.85,-0.5],[-0.45,0.85,-0.5]],rocket:[[0.6,1.2,0],[-0.6,1.2,0],[0,1.2,-0.6]]};
const DSHIFT={car:0.36,boat:0.42,sub:0.32}, PGHOST={moto:1,plane:1,heli:1,car:2,boat:2,sub:2};
/* combien de copains sont passagers de ce conducteur ? (moi compris) */
function passOf(id){ let n=0; NET.players.forEach(o=>{ if(o.s&&typeof o.s[6]==='string'&&o.s[6].indexOf('@'+id+':')===0) n++; }); const g=G; if(g&&g.pass&&g.pass.id===id) n++; return n; }
/* passager vu en transparence (matériaux copiés : les autres avatars ne changent pas) */
function avGhost(A,on){ if(!A||!!A._gh===on) return; A._gh=on; A.root.traverse(o=>{ if(!o.isMesh) return;
    const cl=m=>{ if(!m||!m.clone) return m; const c=m.clone(); c.transparent=true; c.opacity=0.28; c.depthWrite=false; return c; };
    if(on){ o.userData.m0=o.material; o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material); }
    else if(o.userData.m0){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m&&m.dispose) m.dispose(); }); o.material=o.userData.m0; o.userData.m0=null; } }); }
function seatAt(pose,k){ const b=(SEATS[pose.type]||SEATS.car)[k|0]||SEATS.car[0], sx=b[0], sy=b[1]-0.62, sz=b[2];
  const c=Math.cos(pose.yaw), s=Math.sin(pose.yaw); return {x:pose.x+sx*c+sz*s, y:pose.y+sy, z:pose.z-sx*s+sz*c}; }
/* position d'un véhicule de copain, sans à-coups : on garde les dernières positions reçues avec leur heure
   d'envoi (s[12], en millisecondes) et on affiche celle d'il y a un petit moment (retard adapté au réseau),
   en glissant entre deux positions ; s'il en manque, on prolonge le mouvement un court instant. */
function vehInterp(p,s){ const now=performance.now();
  if(p._vs!==s){ p._vs=s; let ts=now;   /* ts : heure d'envoi (horloge du copain) */
    if(typeof s[12]==='number'&&isFinite(s[12])){ const raw=s[12]; if(p._sl!==undefined&&raw<p._sl-5e6) p._sb=(p._sb||0)+1e7; p._sl=raw; ts=raw+(p._sb||0); const o=now-ts;
      if(p._vo===undefined||o<p._vo-400||o>p._vo+3000){ p._vo=o; p._va=o; } else if(o<p._vo) p._vo=o; else p._vo+=(o-p._vo)*0.004; p._vj=lerp(p._vj||20,Math.abs(o-p._vo),0.1); }
    else { p._vo=0; p._va=0; }
    const b=p.vb||(p.vb=[]), last=b[b.length-1];
    if(last&&(Math.hypot(s[8]-last.x,s[10]-last.z)>25||ts<last.t-1000)) b.length=0;
    if(!b.length||ts>b[b.length-1].t) b.push({t:ts,x:s[8],y:s[9],z:s[10],yaw:s[11]}); while(b.length>14) b.shift(); }
  /* le décalage d'horloge change tout doucement (5 % au plus) : pas de saut à l'image */
  const dtc=Math.min(100,now-(p._lt||now)); p._lt=now; const vt=(p._vo||0)+clamp(60+(p._vj||20)*2.2,80,320);
  if(p._vd===undefined) p._vd=vt; else p._vd+=clamp(vt-p._vd,-dtc*0.05,dtc*0.05);
  const b=p.vb||[], rt=now-p._vd; let q=p.vp; if(!q||q.type!==s[6]) q=p.vp={type:s[6],x:s[8],y:s[9],z:s[10],yaw:s[11]};
  if(b.length){ let i=b.length-1; while(i>0&&b[i-1].t>rt) i--;
    if(rt<=b[0].t){ const a=b[0]; q.x=a.x; q.y=a.y; q.z=a.z; q.yaw=a.yaw; }
    else if(i>0&&b[i].t>=rt){ const a=b[i-1], c=b[i], f=(rt-a.t)/Math.max(1,c.t-a.t); q.x=a.x+(c.x-a.x)*f; q.y=a.y+(c.y-a.y)*f; q.z=a.z+(c.z-a.z)*f; q.yaw=angLerp(a.yaw,c.yaw,f); }
    else { const c=b[b.length-1], a=b.length>1?b[b.length-2]:c, sp=Math.max(1,c.t-a.t), e=Math.min(rt-c.t,250)/sp;
      q.x=c.x+(c.x-a.x)*e; q.y=c.y+(c.y-a.y)*e; q.z=c.z+(c.z-a.z)*e; q.yaw=c.yaw+Math.atan2(Math.sin(c.yaw-a.yaw),Math.cos(c.yaw-a.yaw))*e; } }
  return q; }
/* véhicules des copains lissés, passagers assis au bon endroit */
{ const f=netDrawPlayer; netDrawPlayer=function(g,p,dt){ const r=f.apply(this,arguments); const s=p.s; if(!s) return r;
    if(p.veh&&s.length>=12&&VEH[s[6]]){ const q=vehInterp(p,s); p.veh.g.position.set(q.x,q.y,q.z); p.veh.g.rotation.y=q.yaw;
      /* le conducteur reste collé à son siège (même pose que le véhicule) */
      if(p.A){ const K=VEH[q.type], c=Math.cos(q.yaw), sn=Math.sin(q.yaw), sx=K.seat[0]+(DSHIFT[q.type]&&passOf(p.id)?DSHIFT[q.type]:0), sz=K.seat[2]; p.x=q.x+sx*c+sz*sn; p.y=q.y+K.seat[1]-0.62; p.z=q.z-sx*sn+sz*c; p.yaw=q.yaw; p.A.root.position.set(p.x,p.y,p.z); p.A.root.rotation.y=q.yaw; }
      /* moi, passager de ce véhicule : collé au siège à la même image (pas de décalage) */
      if(g.pass&&g.pass.id===p.id){ const st=seatAt(q,g.pass.k); P.x=st.x; P.y=st.y; P.z=st.z; P.yaw=q.yaw; } }
    else { p.vp=null; p.vb=null; }
    if(p.A&&typeof s[6]==='string'&&s[6][0]==='@'&&g.passPose){ const m=/^@([a-z0-9]{1,8}):([0-2])$/.exec(s[6]); const pose=m&&g.passPose(m[1]);
      if(pose){ const k=+m[2], st=seatAt(pose,k); p.x=st.x; p.y=st.y; p.z=st.z; p.yaw=pose.yaw; p.A.root.position.set(st.x,st.y,st.z); p.A.root.rotation.y=pose.yaw; p.A.sit=true;
        /* je conduis : le passager assis derrière moi ne me bouche pas la vue */
        const gh=m[1]===NET.myId&&!G.fp&&(PGHOST[pose.type]===1||(PGHOST[pose.type]===2&&k>0)); avGhost(p.A,gh); }
      else avGhost(p.A,false); }
    else if(p.A&&p.A._gh) avGhost(p.A,false);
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
  { const sp=M.seatPlayer; M.seatPlayer=function(v){ const r=sp.apply(this,arguments); const d=DSHIFT[v.type];
      if(d&&netLive()&&passOf(NET.myId)){ P.x+=d*Math.cos(v.yaw); P.z-=d*Math.sin(v.yaw); } return r; }; }
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.passTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const ns=M.netState; M.netState=function(){ const s=ns.apply(this,arguments); if(!Array.isArray(s)) return s;
      if(this.pass&&s.length===6){ s[5]|=4; s.push('@'+this.pass.id+':'+this.pass.k); }
      else if(this.ride&&s.length===12) s.push(Math.round(performance.now())%10000000);
      return s; }; }
  /* en véhicule : position envoyée 20 fois par seconde (au lieu de 10) */
  { const nt=M.netTick; M.netTick=function(dt){ const r=nt?nt.apply(this,arguments):undefined; if(this.ride&&NET.sT>0.05) NET.sT=0.05; return r; }; }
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
