/* =========================================================
   33. Monde de Blocs : vraies planètes en blocs
   - 6 mondes entiers à explorer, miner et construire : Lune,
     Planète Rouge, Planète Glacée, Vénus, Mercure, Titan.
   - On y va en fusée ou en soucoupe : dans l'espace, on descend
     vers la planète (ou on choisit 🌌 Système solaire) → on arrive
     au-dessus de son monde. On repart en montant très haut avec la
     fusée ou la soucoupe, ou avec le bouton 🌍 Rentrer sur Terre.
   - Chaque planète : son terrain, ses blocs, son ciel, sa gravité ;
     les cristaux extraterrestres rapportent 10 🪙.
   - Sauvegarde : la Terre comme avant (ch2, vh, pos), plus `dim`
     (où on est), `pp` (position sur la planète), `pl` (blocs changés
     par planète) et `pv` (véhicules garés sur les planètes).
   - En ligne (avec les copains), les planètes ne sont pas ouvertes.
   ========================================================= */
mdef(48,'Régolithe',54,{hard:0.6,c:'#9a9aa2'});
mdef(49,'Sable rouge',55,{hard:0.5,c:'#c8642e'});
mdef(50,'Roche rouge',56,{hard:1.4,c:'#8e3a22'});
mdef(51,'Glace bleue',57,{hard:0.5,c:'#9fd4f5'});
mdef(52,'Soufre',58,{hard:0.6,c:'#e8c84a'});
mdef(53,'Magma',59,{hard:0.8,glow:1,c:'#ff7a1a'});
mdef(54,'Cristal extraterrestre',60,{hard:1.0,glow:1,c:'#c77dff'});
mdef(55,'Roche de Titan',61,{hard:1.0,c:'#c7843e'});
{ const ba=mcBuildAtlas; let done=false;
  mcBuildAtlas=function(){ const t=ba.apply(this,arguments); if(done||!mcAtlasC) return t; done=true;
    const g=mcAtlasC.getContext('2d'), rnd=mulberry32(777), ri=n=>Math.floor(rnd()*n);
    const T=(i,fn)=>{ const ox=(i%8)*16, oy=Math.floor(i/8)*16; fn((x,y,col)=>{ if(x<0||y<0||x>15||y>15) return; g.fillStyle=col; g.fillRect(ox+x,oy+y,1,1); }); };
    const nz=(P,r,gg,b,v)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const f=1+(rnd()-0.5)*v; P(x,y,'rgb('+Math.round(r*f)+','+Math.round(gg*f)+','+Math.round(b*f)+')'); } };
    T(54,P=>{ nz(P,154,154,162,0.18); for(let i=0;i<10;i++) P(ri(16),ri(16),'#7a7a82'); });
    T(55,P=>{ nz(P,200,100,46,0.2); for(let i=0;i<12;i++) P(ri(16),ri(16),'#e07a3e'); });
    T(56,P=>{ nz(P,142,58,34,0.26); for(let i=0;i<14;i++) P(ri(16),ri(16),'#6e2410'); });
    T(57,P=>{ nz(P,159,212,245,0.08); for(let k=0;k<16;k++) P(k,(k*5)%16,'#e8f6ff'); });
    T(58,P=>{ nz(P,232,200,74,0.18); for(let i=0;i<10;i++) P(ri(16),ri(16),'#fff09a'); });
    T(59,P=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const v=Math.sin(x*0.9+y*0.4)+Math.sin(y*1.1-x*0.3); P(x,y,v>0.9?'#ffe27a':v>-0.2?'#ff7a1a':'#b8360a'); } });
    T(60,P=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const d=Math.abs(x-7.5)+Math.abs(y-7.5); P(x,y,d<4?'#f6e8ff':d<8?'#c77dff':'#7b2cbf'); } });
    T(61,P=>{ nz(P,199,132,62,0.22); for(let i=0;i<12;i++) P(ri(16),ri(16),'#8a5226'); });
    t.needsUpdate=true; return t; }; }
const PLANETS={
  moon:{n:'la Lune',nm:'Lune',ic:'🌙',grav:0.38,sd:101,base:16,amp:5,sc:70,crater:1,top:48,fill:48,deep:3,sky:'#05060c',night:1,stars:1,cry:0.004,ore:[16,0.012],fact:'Sur la Lune, il n\'y a pas d\'air : le ciel est toujours noir.'},
  mars:{n:'la Planète Rouge',nm:'Planète Rouge',ic:'🔴',grav:0.5,sd:202,base:17,amp:13,sc:90,canyon:1,top:49,fill:50,deep:3,cap:51,capY:27,sky:'#e9a271',cry:0.003,magma:0.0015,ore:[15,0.015],fact:'Mars est rouge à cause de la rouille dans son sable !'},
  ice:{n:'la Planète Glacée',nm:'Planète Glacée',ic:'🧊',grav:0.42,sd:303,base:15,amp:10,sc:70,top:51,fill:51,deep:3,liq:51,liqY:12,sky:'#bfe4ff',cry:0.004,spikes:1,ore:[16,0.015],fact:'Sur une planète glacée, même les lacs sont gelés.'},
  venus:{n:'Vénus',nm:'Vénus',ic:'🟡',grav:0.9,sd:404,base:16,amp:9,sc:60,top:52,fill:50,deep:3,sky:'#f0c060',fogFar:75,magma:0.004,magmaPatch:1,cry:0.002,ore:[15,0.02],fact:'Vénus est cachée sous d\'épais nuages jaunes.'},
  mercury:{n:'Mercure',nm:'Mercure',ic:'⚪',grav:0.38,sd:505,base:15,amp:6,sc:60,crater:1,top:46,fill:3,deep:3,sky:'#020205',night:1,stars:1,magma:0.003,cry:0.003,ore:[14,0.02],fact:'Mercure est la planète la plus proche du Soleil.'},
  titan:{n:'Titan',nm:'Titan',ic:'🟤',grav:0.4,sd:606,base:14,amp:9,sc:80,top:55,fill:55,deep:3,liq:10,liqY:12,sky:'#d99a4e',fogFar:95,cry:0.003,ore:[16,0.015],fact:'Titan a des lacs… de méthane liquide !'}
};
{ const M=GAMES.mc;
  M.onPlanet=function(){ return !!(this.dim&&this.dim!=='earth'); };
  M.plBody=function(id){ return id==='moon'?MOON:SPACE.find(b=>b.id===id); };
  /* ---- terrain d'une planète ---- */
  M.plH=function(PL,X,Z){ const s=PL.sd;
    let h=PL.base+(vnoise(s,X,Z,PL.sc)-0.5)*2*PL.amp+(vnoise(s+1,X,Z,PL.sc/3)-0.5)*PL.amp*0.6+(vnoise(s+2,X,Z,9)-0.5)*1.6;
    if(PL.canyon){ const c=Math.abs(vnoise(s+3,X,Z,110)-0.5); if(c<0.05) h-=(1-c/0.05)*11; }
    if(PL.crater){ const cs=44, gx=Math.floor(X/cs), gz=Math.floor(Z/cs);
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const q=ihash(gx+a,gz+b,s+7); if(q<0.5) continue;
        const cx=(gx+a+ihash(gx+a,gz+b,s+8))*cs, cz=(gz+b+ihash(gx+a,gz+b,s+9))*cs, r=6+ihash(gx+a,gz+b,s+10)*12, d=Math.hypot(X-cx,Z-cz);
        if(d<r) h-=(1-(d/r)*(d/r))*r*0.45; else if(d<r+3) h+=(1-(d-r)/3)*1.6; } }
    return clamp(Math.round(h),2,MCH-10); };
  M.genPlanet=function(cx,cz){
    const PL=PLANETS[this.dim], W=new Uint8Array(16*16*MCH), x0=cx*16, z0=cz*16, s=PL.sd;
    for(let z=0;z<16;z++) for(let x=0;x<16;x++){ const X=x0+x, Z=z0+z, h=this.plH(PL,X,Z), I=y=>(y*16+z)*16+x;
      for(let y=0;y<=h;y++){ let id=y===0?17:y<h-3?PL.deep:y<h?PL.fill:(PL.cap&&h>=PL.capY?PL.cap:PL.top);
        if(id===PL.deep&&y>0){ const r=ihash(X*31+y,Z,s+12); if(r<PL.ore[1]) id=PL.ore[0]; else if(r<PL.ore[1]+0.012) id=54; }
        W[I(y)]=id; }
      if(PL.liq&&h<PL.liqY){ for(let y=h+1;y<=PL.liqY;y++) W[I(y)]=PL.liq; continue; }
      const q=ihash(X,Z,s+13);
      if((PL.magmaPatch&&vnoise(s+14,X,Z,14)>0.8)||q<(PL.magma||0)) W[I(h)]=53;
      else if(q>1-PL.cry){ const n=1+Math.floor(ihash(X,Z,s+15)*3); for(let k=1;k<=n&&h+k<MCH;k++) W[I(h+k)]=54; }
      else if(PL.spikes&&q>0.5&&q<0.503){ const n=3+Math.floor(ihash(X,Z,s+16)*6); for(let k=1;k<=n&&h+k<MCH;k++) W[I(h+k)]=51; } }
    const chg=this.changes.get(ck(cx,cz)); if(chg) chg.m.forEach((v,i)=>{ W[i]=v; });
    return W; };
  { const gc=M.genChunk; M.genChunk=function(cx,cz){ return this.onPlanet()?this.genPlanet(cx,cz):gc.apply(this,arguments); }; }
  // pas de villages, pyramides, temples, aéroports ni épaves sur les planètes
  for(const k of ['villagesNear','pyramidsNear','templesNear','airportsNear','wrecksNear']){ const f=M[k]; if(f) M[k]=function(){ return this.onPlanet()?[]:f.apply(this,arguments); }; }
  { const nv=M.navVillage; M.navVillage=function(){ if(this.onPlanet()){ const h=$('hud'); if(h&&h.classList){ h.classList.remove('nav'); h.classList.remove('nav2'); } return; } return nv.apply(this,arguments); }; }
  { const at=M.apTick; if(at) M.apTick=function(){ return this.onPlanet()?undefined:at.apply(this,arguments); }; }
  // gravité de la planète
  { const gd=Object.getOwnPropertyDescriptor(M,'grav'), g0=gd&&gd.get;
    Object.defineProperty(M,'grav',{get(){ if(this.onPlanet&&this.onPlanet()) return PLANETS[this.dim].grav; return g0?g0.call(this):1; },configurable:true}); }
  /* ---- changer de monde ---- */
  M.dimSwitch=function(id){
    const cur=this.dim||'earth', D=this.dims||(this.dims={}), v=this.ride;
    if(this.piloting) this.droneStop(); if(this.dr){ this.scene.remove(this.dr.m.g); this.dr=null; }
    const O=D[cur]||(D[cur]={}); O.ch=this.changes; O.veh=this.vehicles.filter(x=>x!==v); if(cur==='earth') O.pos=[P.x,P.y,P.z];
    for(const x of O.veh) this.scene.remove(x.m);
    for(const e of this.mobs){ if(e.m) this.scene.remove(e.m); if(e.A) disposeAvatar(e.A); } this.mobs.length=0;
    for(const m of this.smon||[]){ this.scene.remove(m.m.g); for(const sg of m.m.parts.seg||[]) this.scene.remove(sg); } if(this.smon) this.smon.length=0;
    for(const p of this.projs||[]) this.scene.remove(p.m); if(this.projs) this.projs.length=0;
    for(const t of this.tnts||[]){ if(t.m) this.scene.remove(t.m); } if(this.tnts) this.tnts.length=0;
    for(const c of this.CH.values()) if(c.mesh){ this.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh=null; }
    this.CH.clear(); this.lc=null; this.pcK=null; if(this.dirty) this.dirty.clear();
    this.dim=id; const N=D[id]||(D[id]={}); this.changes=N.ch||(N.ch=new Map());
    let n=0; this.changes.forEach(c=>{ n+=c.m.size; }); this.nChanges=n;
    this.vehicles=(N.veh||[]).slice(); for(const x of this.vehicles) this.scene.add(x.m); if(v) this.vehicles.push(v);
    for(const a of this.allies||[]){ a.x=P.x+rand(-2,2); a.z=P.z+rand(-2,2); a.y=P.y+1; a.vx=a.vy=a.vz=0; }
    this.dirtySave=true; this.plHud(); };
  M.plFx=function(){ let fx=$('warpFx'); if(!fx){ fx=el('div',''); fx.id='warpFx'; document.body.appendChild(fx); } if(fx.classList){ fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on'); } sfx('boing'); tone(220,880,0.8,'sawtooth',0.04); };
  M.enterPlanet=function(id){
    const PL=PLANETS[id]; if(!PL||this.dim===id) return false;
    if(NET.role&&NET.game==='mc'){ if(this.time>(this.plNoT||0)){ this.plNoT=this.time+6; banner('🪐 En ligne avec des copains, les planètes ne sont pas encore ouvertes'); } return false; }
    this.plFx(); this.dimSwitch(id); const v=this.ride, top=this.plH(PL,8,8);
    if(v){ v.x=8.5; v.z=8.5; v.y=top+26; v.vx=v.vz=0; v.vy=-2; v.spd=0; v.air=true; v.cd=0; this.seatPlayer(v); }
    else { P.x=8.5; P.z=8.5; P.y=top+1.2; P.vx=P.vy=P.vz=0; }
    snapCam(); this.stream(true);
    banner(PL.ic+' Bienvenue sur '+PL.n+' ! Un monde entier à explorer'+(PL.grav<0.7?' (saute, la gravité est faible !)':'')); sfx('win');
    if(id==='moon'){ S.mc.st.moon=1; this.evt('moon'); } S.mc.st['v_'+id]=1; S.mc.st['p_'+id]=1;
    if(PL.fact) setTimeout(()=>{ if(G&&G.id==='mc'&&this.dim===id) banner('💡 '+PL.fact); },3200);
    saveSoon(); return true; };
  M.leavePlanet=function(home){
    const id=this.dim; if(!id||id==='earth') return; const PL=PLANETS[id], B=this.plBody(id), v=this.ride;
    this.plFx(); this.dimSwitch('earth');
    if(home){ const s=this.spawn||[MCW/2,30,MCD/2];
      if(v){ v.x=s[0]+3; v.z=s[2]; v.y=this.colTop(Math.floor(v.x),Math.floor(v.z))+0.3; v.vx=v.vz=v.vy=0; v.spd=0; v.air=v.type==='ufo'||v.type==='plane'?false:false; this.seatPlayer(v); }
      else { P.x=s[0]; P.y=s[1]+0.5; P.z=s[2]; P.vx=P.vy=P.vz=0; }
      banner('🌍 De retour sur Terre !'); }
    else { if(v){ v.x=B.x; v.z=B.z; v.y=B.y+45; v.vx=v.vz=0; v.vy=2; v.air=true; this.seatPlayer(v); }
      else { P.x=B.x; P.z=B.z; P.y=B.y+45; P.vx=P.vy=P.vz=0; if(this.mode==='creative') this.setFly(true); }
      banner('🌌 Tu quittes '+PL.n+' ! Redescends dessus, ou choisis une autre planète dans 🌌 Système solaire'); }
    snapCam(); this.stream(true); saveSoon(); };
  /* ---- bouton et nom de la planète ---- */
  M.plHud=function(){ let b=$('plHud'); const on=this.onPlanet();
    if(!b&&on){ b=el('div','ia'); b.id='plHud'; const t=el('span',''), x=el('button',''); x.textContent='🌍 Rentrer sur Terre'; b.appendChild(t); b.appendChild(x); b._t=t; $('hud').appendChild(b);
      x.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); if(G&&G.leavePlanet) G.leavePlanet(true); }); }
    if(b){ b.style.display=on?'flex':'none'; if(on&&b._t) b._t.textContent=PLANETS[this.dim].ic+' '+PLANETS[this.dim].nm; } };
  /* ---- chaque image : ciel de la planète, départ en montant, arrivée en descendant vers une planète ---- */
  M.plTick=function(dt){
    if(this.onPlanet()){ const PL=PLANETS[this.dim], sc=this.scene, fog=sc.fog, k=1-(this.spaceK||0);
      if(!this._plC) this._plC=new THREE.Color(); const day=PL.night?1:clamp(this.sunElev()*1.4+0.55,0.18,1);
      this._plC.set(PL.sky).multiplyScalar(day); if(this.sky&&this.sky.lerp) this.sky.lerp(this._plC,0.92*k);
      if(fog){ if(this.sky) fog.color.copy(this.sky); if(PL.fogFar){ fog.far=Math.min(fog.far,PL.fogFar); fog.near=Math.min(fog.near,PL.fogFar*0.3); } }
      if(sc.background&&sc.background.isColor&&this.sky) sc.background.copy(this.sky);
      if(PL.stars&&this.stars){ this.stars.visible=true; this.stars.material.opacity=1; this.stars.position.set(P.x,P.y,P.z); }
      const y=this.ride?this.ride.y:P.y; if(y>MCH+60) this.leavePlanet(false);
      return; }
    if(this.dims&&this.dims.earth&&!this.dims.earth.ch) this.dims.earth.ch=this.changes;
    if(P.y<200&&!(this.ride&&this.ride.y>200)) return;
    const v=this.ride, w=v&&(v.type==='rocket'||v.type==='ufo')?v:(!v&&!this.piloting?P:null); if(!w) return;
    for(const id in PLANETS){ const B=this.plBody(id); if(B&&Math.abs(w.x-B.x)<B.R&&Math.abs(w.z-B.z)<B.R&&w.y<B.y+24&&w.y>B.y-3){ this.enterPlanet(id); break; } }
  };
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.plTick(dt); }catch(e){ console.warn(e); } return r; }; }
  // 🌌 Système solaire : choisir une planète en blocs y emmène directement (la Lune aussi)
  { const wt=M.warpTo; M.warpTo=function(B){
      if(B&&PLANETS[B.id]){ const v=this.ride; if(!v||(v.type!=='rocket'&&v.type!=='ufo')){ banner('🚀 Il faut être dans la fusée ou la soucoupe'); return; }
        if(this.dim===B.id) return; setTimeout(()=>{ if(G===this&&this.ride===v) this.enterPlanet(B.id); },250); return; }
      if(this.onPlanet()) this.dimSwitch('earth'); return wt.apply(this,arguments); }; }
  // mourir sur une planète : on se relève au point d'arrivée de la planète
  { const di=M.die; M.die=function(){ const r=di.apply(this,arguments); if(this.onPlanet()){ const PL=PLANETS[this.dim]; P.x=8.5; P.z=8.5; P.y=this.plH(PL,8,8)+1.2; P.vx=P.vy=P.vz=0; snapCam(); } return r; }; }
  // les cristaux extraterrestres rapportent des pièces
  { const bk=M.breakAt; M.breakAt=function(h){ const b=h&&this.get(h.x,h.y,h.z), r=bk.apply(this,arguments); if(b===54&&h&&this.get(h.x,h.y,h.z)!==54){ this.addCash(10); burst(this.scene,h.x+0.5,h.y+0.5,h.z+0.5,'#c77dff',10,3,true); } return r; }; }
  /* ---- sauvegarde et chargement des planètes ---- */
  M.plPack=function(ch){ const a=[]; ch.forEach(c=>c.m.forEach((v,i)=>a.push(c.cx*16+(i&15),i>>8,c.cz*16+((i>>4)&15),v))); return a; };
  { const sm=M.saveMC; M.saveMC=function(){ const D=this.dims; if(!D) return sm.apply(this,arguments);
      const cur=this.dim||'earth', ch0=this.changes, vh0=this.vehicles, p0=[P.x,P.y,P.z], on=cur!=='earth';
      if(on){ this.changes=D.earth.ch; this.vehicles=D.earth.veh||[]; const e=D.earth.pos||this.spawn||p0; P.x=e[0]; P.y=e[1]; P.z=e[2]; }
      try{ sm.apply(this,arguments); } finally{ this.changes=ch0; this.vehicles=vh0; P.x=p0[0]; P.y=p0[1]; P.z=p0[2]; }
      try{ const raw=localStorage.getItem(MCKEY); if(!raw) return; const data=JSON.parse(raw); data.dim=cur; data.pp=[+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2)]; data.pl={}; data.pv=[];
        for(const id in D){ if(id==='earth'||!PLANETS[id]) continue; const ch=id===cur?this.changes:D[id].ch; if(ch&&ch.size) data.pl[id]=this.plPack(ch);
          for(const x of (id===cur?this.vehicles:(D[id].veh||[]))) data.pv.push([id,x.type,x.col,+x.x.toFixed(2),+x.y.toFixed(2),+x.z.toFixed(2),+x.yaw.toFixed(2)]); }
        if(!on) delete data.pp;
        localStorage.setItem(MCKEY,JSON.stringify(data)); }catch(e){ toast('Le monde est trop grand pour être sauvegardé'); } }; }
  M.plLoad=function(sv){
    const D=this.dims={earth:{ch:this.changes,veh:null}}; let any=false;
    if(sv&&sv.pl&&typeof sv.pl==='object') for(const id in sv.pl){ const a=sv.pl[id]; if(!PLANETS[id]||!Array.isArray(a)) continue; const ch=new Map(), N=Math.min(a.length,400000);
      for(let i=0;i+3<N;i+=4){ const x=a[i],y=a[i+1],z=a[i+2],v=a[i+3]; if(![x,y,z,v].every(Number.isInteger)||y<0||y>=MCH||!(v===0||MB[v])) continue;
        const cx=x>>4, cz=z>>4, k=ck(cx,cz); let c=ch.get(k); if(!c){ c={cx,cz,m:new Map()}; ch.set(k,c); } c.m.set((y*16+(z&15))*16+(x&15),v); }
      D[id]={ch,veh:[]}; any=true; }
    if(sv&&Array.isArray(sv.pv)) for(const q of sv.pv.slice(0,30)){ if(!Array.isArray(q)||!PLANETS[q[0]]||!VEH[q[1]]||typeof q[2]!=='string'||!/^#[0-9a-f]{6}$/i.test(q[2])||!q.slice(3,7).every(Number.isFinite)) continue;
      const x=this.addVehicle(q[1],q[2],q[3],q[4],q[5],q[6]); if(!x) continue; this.vehicles.splice(this.vehicles.indexOf(x),1); this.scene.remove(x.m); (D[q[0]]||(D[q[0]]={ch:new Map(),veh:[]})).veh.push(x); any=true; }
    const id=sv&&sv.dim; if(PLANETS[id]&&!(NET.role&&NET.game==='mc')){ const pp=Array.isArray(sv.pp)&&sv.pp.length===3&&sv.pp.every(Number.isFinite)?sv.pp:null;
      this.dimSwitch(id); const PL=PLANETS[id]; if(pp){ P.x=pp[0]; P.y=pp[1]; P.z=pp[2]; } else { P.x=8.5; P.z=8.5; P.y=this.plH(PL,8,8)+1.2; } P.vx=P.vy=P.vz=0; snapCam(); this.stream(true); }
    return any; };
  { const st=M.start; M.start=function(){ this.dim='earth'; this.dims=null; const r=st.apply(this,arguments);
      try{ const raw=!(NET.role==='guest'&&NET.game==='mc')&&localStorage.getItem(MCKEY), sv=raw?JSON.parse(raw):null; this.plLoad(sv); }catch(e){ console.warn(e); }
      this.plHud(); return r; }; }
  { const s0=M.stop; M.stop=function(){ const r=s0.apply(this,arguments); const b=$('plHud'); if(b&&b.parentNode) b.parentNode.removeChild(b); return r; }; }
}
