/* =========================================================
   43. Monde de Blocs : dragon rouge 🐉 à adopter et à monter
   - Boutique → « 🥚 Adopter un dragon rouge » : un œuf éclot devant
     toi (`drgEgg`), le dragon reçoit un nom (S.mc.drg = {n, saddle,
     stay, sc}). C'est un véhicule de type 'dragon' (sauvegardé avec
     les véhicules), mais il ne se range pas : il te suit (à pied ou
     en volant), te défend en crachant du feu sur les monstres et le
     Grand Glouton, et vient te chercher si tu es loin.
   - Toucher le dragon : câlin ❤️ ; avec 🥤 jus de canne en main :
     il le boit (plus rapide 40 s) ; sans selle : il en faut une
     (boutique 🏇 ou imprimante 3D 🖨️) ; avec la selle : on monte.
   - En selle : joystick (comme l'hélicoptère, par rapport à la
     caméra), ▲ décoller / monter, ▼ descendre et se poser,
     🔥 souffle de feu (⚔️, reste appuyé), ☄️ boule de feu.
     Descendre en vol en survie : parachute.
   ========================================================= */
VEH.dragon={n:'Dragon rouge',ic:'🐉',max:18,back:6,acc:8,turn:2,L:2.4,r:2.7,seat:[0,2.62,0.3],cam:13};
VARM.dragon={gun:{k:'dfire',n:'Souffle de feu',col:'#ff8a1f',dmg:4,spd:15,cd:0.07},mz:[[-0.12,3.45,3.95],[0.12,3.45,3.95]],sp:'fireball'};
const DBALL=Object.assign({},VROCK,{k:'dball',n:'Boule de feu',col:'#ff5a1f',dmg:16,spd:36,cd:0.9});
SEATS.dragon=[[0,2.62,0.3],[0,2.62,-0.45],[0,2.62,-1.2]]; PGHOST.dragon=1;
const DRG_NAMES=['Braise','Rubis','Piment','Tison','Flammèche','Cerise','Volcan','Paprika'];
VSND.start.dragon=()=>{ tone(180,70,0.8,'sawtooth',0.07); tone(120,60,0.9,'square',0.035,0.05); tone(300,140,0.4,'sawtooth',0.03,0.1); };
VSND.horn.dragon=VSND.start.dragon;
function dragonMesh(col,opt){ opt=opt||{};
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const parts={wheels:[],wings:[],legs:[],tail:[]};
  const mono=opt.mono, rb=opt.rb, RED=col||'#d62839', RD=mono?RED:shadeHex(RED,0.72), BEL=mono?RED:rb?'#ffd23f':'#ffcf7a', MEM=mono?RED:rb?'#3b82f6':'#ffb02e', MEM2=mono?RED:rb?'#3ad17a':'#ff8a1f', HORN=mono?RED:rb?'#3ad17a':'#fff3c4', DK='#1d1846';
  const A=(w,h,d,c,x,y,z,par)=>{ const m=mk(box(w,h,d),lam(c)); m.position.set(x,y,z); (par||body).add(m); return m; };
  /* corps */
  A(1.6,1.3,2.8,RED,0,1.95,0); A(1.3,0.22,2.4,BEL,0,1.24,0.05); A(1.45,1.15,0.7,RED,0,2.05,1.45); A(1.5,0.2,2.6,RD,0,2.64,0);
  for(let i=0;i<5;i++){ const s=A(0.24,0.24,0.24,HORN,0,2.78,1.0-i*0.55); s.rotation.x=Math.PI/4; }
  /* cou et tête */
  const nk=new THREE.Group(); nk.position.set(0,2.35,1.5); nk.rotation.x=-0.75; body.add(nk); parts.neck=nk;
  A(0.82,0.82,1.0,RED,0,0,0.35,nk); A(0.72,0.72,0.95,RED,0,0,1.2,nk); A(0.5,0.12,1.7,BEL,0,-0.4,0.8,nk);
  for(const z of [0.3,0.9,1.4]){ const s=A(0.18,0.18,0.18,HORN,0,0.43,z,nk); s.rotation.x=Math.PI/4; }
  const hd=new THREE.Group(); hd.position.set(0,0,1.75); hd.rotation.x=0.75; nk.add(hd); parts.head=hd;
  A(0.98,0.75,1.0,RED,0,0.12,0.25,hd); A(0.76,0.45,0.8,RED,0,0.02,0.95,hd); A(0.8,0.12,0.4,RD,0,0.38,0.5,hd);
  for(const s of [-1,1]){ A(0.12,0.08,0.05,DK,s*0.18,0.14,1.36,hd); A(0.05,0.22,0.24,'#ffd23f',s*0.49,0.28,0.35,hd); A(0.06,0.16,0.08,DK,s*0.51,0.28,0.4,hd);
    const h1=A(0.15,0.15,0.62,HORN,s*0.3,0.58,-0.28,hd); h1.rotation.x=-0.55; const h2=A(0.1,0.1,0.38,HORN,s*0.3,0.86,-0.66,hd); h2.rotation.x=-1.0;
    const ck2=A(0.1,0.3,0.1,HORN,s*0.5,-0.05,-0.05,hd); ck2.rotation.z=s*0.5; }
  const jw=new THREE.Group(); jw.position.set(0,-0.22,0.45); hd.add(jw); parts.jaw=jw;
  A(0.7,0.18,0.95,RED,0,-0.08,0.42,jw); A(0.6,0.04,0.85,'#7a1f30',0,0.02,0.42,jw); for(const s of [-1,1]) for(const z of [0.3,0.6,0.85]) A(0.06,0.1,0.06,'#ffffff',s*0.27,0.08,z,jw);
  /* ailes */
  for(const s of [-1,1]){ const wp=new THREE.Group(); wp.position.set(s*0.78,2.5,0.55); body.add(wp);
    A(1.75,0.18,0.18,RED,s*0.87,0,0,wp); A(1.75,0.05,1.5,MEM,s*0.87,-0.03,-0.72,wp); A(0.08,0.06,1.4,MEM2,s*0.6,-0.01,-0.7,wp); A(0.08,0.06,1.4,MEM2,s*1.3,-0.01,-0.7,wp);
    const wo=new THREE.Group(); wo.position.set(s*1.72,0,0); wp.add(wo);
    A(1.8,0.15,0.15,RED,s*0.9,0,0,wo); A(1.8,0.05,1.3,MEM,s*0.9,-0.03,-0.6,wo); A(0.08,0.06,1.2,MEM2,s*0.9,-0.01,-0.6,wo); const cl=A(0.14,0.14,0.32,HORN,s*1.82,0,0.12,wo); cl.rotation.x=0.4;
    parts.wings.push({wp,wo,s}); }
  /* pattes */
  for(const [sx,z] of [[-1,1.0],[1,1.0],[-1,-0.9],[1,-0.9]]){ const lg=new THREE.Group(); lg.position.set(sx*0.6,1.35,z); body.add(lg);
    A(0.46,0.72,0.52,RED,0,-0.3,0,lg); A(0.4,0.55,0.42,RD,0,-0.88,0.05,lg); A(0.56,0.18,0.66,RD,0,-1.2,0.15,lg); for(const x of [-0.17,0,0.17]) A(0.1,0.1,0.18,HORN,x,-1.24,0.52,lg);
    parts.legs.push(lg); }
  /* queue */
  let par=body, sz=0.7; const t0=new THREE.Group(); t0.position.set(0,1.95,-1.4); t0.rotation.x=0.18; body.add(t0); par=t0;
  for(let i=0;i<6;i++){ const q=i?new THREE.Group():t0; if(i){ q.position.set(0,0,-0.68); par.add(q); } A(sz,sz*0.9,0.75,i%2?RD:RED,0,0,-0.35,q); if(i<5){ const s=A(0.16,0.16,0.16,HORN,0,sz*0.45+0.04,-0.35,q); s.rotation.x=Math.PI/4; }
    parts.tail.push(q); par=q; sz*=0.82; }
  { const tip=A(0.55,0.08,0.55,HORN,0,0,-0.9,par); tip.rotation.y=Math.PI/4; }
  /* selle */
  const sd=new THREE.Group(); sd.position.set(0,2.75,0.3); sd.scale.setScalar(1.25); sd.visible=false; body.add(sd); parts.saddle=sd;
  return {g,body,parts}; }
{ const vm=vehMesh; vehMesh=function(type,col){ if(type!=='dragon') return vm.apply(this,arguments); return dragonMesh(col); }; }
{ const es=engineStart; engineStart=function(type){ if(type!=='dragon') return es.apply(this,arguments); engineStop(true); ENG.type='dragon'; if(!AC||!S.sound) return;
    try{ const t=AC.currentTime, out=AC.createGain(); out.gain.setValueAtTime(0,t); out.gain.linearRampToValueAtTime(1,t+0.4); out.connect(AC.destination);
      const N={out,list:[]}, nz=AC.createBufferSource(), nf=AC.createBiquadFilter(), ng=AC.createGain(), am=AC.createGain(), l=AC.createOscillator(), lg=AC.createGain();
      nz.buffer=engNoise(); nz.loop=true; nz.start(); N.list.push(nz); nf.type='bandpass'; nf.frequency.value=420; nf.Q.value=0.9; ng.gain.value=0.07;
      am.gain.value=0.15; l.type='sine'; l.frequency.value=2; l.start(); N.list.push(l); lg.gain.value=0.85; l.connect(lg); lg.connect(am.gain);
      nz.connect(nf); nf.connect(ng); ng.connect(am); am.connect(out); N.lfo=l; N.ng=ng; ENG.nodes=N; }catch(e){ ENG.nodes=null; } }; }
{ const eset=engineSet; engineSet=function(s){ if(ENG.type!=='dragon') return eset.apply(this,arguments); const N=ENG.nodes; if(!N||!AC||!N.lfo) return; s=clamp(s,0,1); const t=AC.currentTime;
    try{ N.lfo.frequency.setTargetAtTime(0.6+3*s,t,0.15); N.ng.gain.setTargetAtTime(0.02+0.07*s,t,0.15); }catch(e){} }; }
/* œuf de dragon */
function dragonEgg(){ const g=new THREE.Group(), e=new THREE.Group(); g.add(e);
  const sh=mk(sph(0.5),lam('#d62839')); sh.scale.set(1,1.35,1); sh.position.y=0.66; e.add(sh);
  for(const [x,y,z] of [[0.3,0.9,0.3],[-0.35,0.6,0.25],[0.1,1.1,-0.38],[-0.2,0.4,-0.4],[0.42,0.45,-0.1],[-0.1,0.95,0.42]]){ const s=mk(box(0.14,0.14,0.05),lam('#ffd23f')); s.position.set(x,y,z); if(s.lookAt) s.lookAt(0,y,0); e.add(s); }
  const cracks=new THREE.Group(); cracks.visible=false; e.add(cracks); for(let i=0;i<6;i++){ const a=i/6*TAU, c=mk(box(0.04,0.26,0.03),lam('#2b0a10')); c.position.set(Math.sin(a)*0.5,0.85+(i%2)*0.15,Math.cos(a)*0.5); c.rotation.set(0,a,(i%2?0.6:-0.6)); cracks.add(c); }
  for(let i=0;i<14;i++){ const a=i/14*TAU, s=mk(box(0.5,0.12,0.12),lam(i%2?'#c9975e':'#a0703c')); s.position.set(Math.sin(a)*0.62,0.08,Math.cos(a)*0.62); s.rotation.y=a+Math.PI/2+0.3; g.add(s); }
  return {g,e,cracks}; }
{ const M=GAMES.mc;
  const drgCol='#d62839';
  M.drgV=function(){ return (this.vehicles||[]).find(v=>v.type==='dragon')||null; };
  M.drgName=function(){ return (S.mc.drg&&S.mc.drg.n)||'ton dragon'; };
  M.drgSaddle=function(v){ v=v||this.drgV(); if(!v||!v.parts||!v.parts.saddle) return; const sd=v.parts.saddle, D=S.mc.drg, on=!!(D&&D.saddle);
    if(on&&sd.userData.sc!==D.sc){ while(sd.children.length) sd.remove(sd.children[0]); const c=D.sc>=0&&PCOL[D.sc]?(PCOL[D.sc].c==='rainbow'?'#e63946':PCOL[D.sc].c):'#8b4a22'; sd.add(saddleMesh(c)); sd.userData.sc=D.sc; }
    sd.visible=on; };
  /* ---------------- adoption ---------------- */
  M.drgAdopt=function(){ if(S.mc.drg){ banner('🐉 Tu as déjà '+this.drgName()+' !'); return false; } if(this.dim&&this.dim!=='earth'){ banner('🐉 L\'œuf de dragon éclot sur la Terre'); sfx('nope'); return false; }
    if(this.drgEggO) return false;
    if(this.mode!=='creative'){ if((S.mc.cash||0)<250){ banner('🪙 Il te manque '+(250-(S.mc.cash||0))+' pièces'); sfx('nope'); return false; } S.mc.cash-=250; sfx('buy'); }
    const fx=Math.sin(P.yaw), fz=Math.cos(P.yaw); let x=P.x+fx*4, z=P.z+fz*4; if(this.solidAt(x,P.y+0.5,z)||this.solidAt(x,P.y+1.5,z)){ x=P.x+fx*1.6; z=P.z+fz*1.6; }
    const y=this.colTop(Math.floor(x),Math.floor(z)), E=dragonEgg(); E.g.position.set(x,y,z); this.scene.add(E.g);
    this.drgEggO={E,x,y,z,t:0}; banner('🥚 Un œuf de dragon ! Regarde bien… il bouge !'); tone(400,600,0.3,'sine',0.04); saveSoon(); return true; };
  M.drgHatch=function(){ const O=this.drgEggO; if(!O) return; this.scene.remove(O.E.g); this.drgEggO=null;
    const n=DRG_NAMES[Math.floor(Math.random()*DRG_NAMES.length)]; S.mc.drg={n,saddle:false,stay:false,sc:-1};
    const v=this.addVehicle('dragon',drgCol,O.x,O.y,O.z,Math.atan2(P.x-O.x,P.z-O.z)); if(v){ v.fold=1; this.drgSaddle(v); }
    burst(this.scene,O.x,O.y+1,O.z,'#ffd23f',26,6,true); burst(this.scene,O.x,O.y+1,O.z,'#ff4d4d',18,5,true); VSND.start.dragon(); vib(150); this.dirtySave=true; saveSoon();
    banner('🐉 Il est né ! Voici '+n+', ton dragon rouge ! Il te suit partout. Pour monter dessus il lui faut une selle 🏇'); };
  /* ---------------- toucher le dragon ---------------- */
  M.drgHearts=function(v){ for(let i=0;i<5;i++) burst(this.scene,v.x+rand(-1,1),v.y+3+rand(0,1),v.z+rand(-1,1),'#ff4d6d',2,2,true); };
  M.drgTap=function(v){ const D=S.mc.drg; if(!D){ return; } const held=this.hot[this.sel];
    if(held===185){ if((this.inv[185]||0)<1){ banner('🥤 Plus de jus de canne : fais-en avec la machine à jus 🧃'); sfx('nope'); return; }
      this.inv[185]--; this.renderHot(); this.drgHappy=40; v.fireT=0.6; this.drgHearts(v); tone(500,300,0.12,'sine',0.06); tone(450,280,0.12,'sine',0.06,0.15); tone(260,520,0.4,'triangle',0.05,0.3);
      banner('😋 '+D.n+' adore le jus de canne ! Il vole plus vite et crache plus de feu pendant 40 s'); saveSoon(); return; }
    if(!D.saddle){ if(this.mode==='creative'||S.mc.own.indexOf(187)>=0){ D.saddle=true; D.sc=this.mode==='creative'&&S.mc.own.indexOf(187)<0?-1:(S.mc.sadC===undefined?-1:S.mc.sadC);
        if(this.mode!=='creative'){ const i=S.mc.own.indexOf(187); if(i>=0) S.mc.own.splice(i,1); } this.drgSaddle(v); sfx('place'); burst(this.scene,v.x,v.y+2.8,v.z,'#ffd23f',12,3,true); saveSoon();
        banner('🏇 Tu mets la selle à '+D.n+' ! Touche-le encore pour monter dessus'); return; }
      this.drgHearts(v); tone(300,200,0.25,'sawtooth',0.03); banner('🐉 '+D.n+' te fait un câlin ❤️ Pour monter dessus, il lui faut une selle 🏇 (boutique 🛒 ou imprimante 3D 🖨️)'); return; }
    return 'ride'; };
  { const en=M.enterVehicle; M.enterVehicle=function(v){ if(v&&v.type==='dragon'&&!this.ride){ if(this.drgTap(v)!=='ride') return; v.air=false; v.vx=v.vz=0; v.vy=0; const r=en.apply(this,arguments);
        if(this.ride===v){ const h=$('hud'); if(h&&h.classList) h.classList.add('flying'); this.vcd={g:0,s:0.4};
          banner('🐉 En selle sur '+this.drgName()+' ! Joystick pour avancer · ▲ décoller et monter · ▼ descendre · 🔥 souffle de feu · ☄️ boule de feu'); }
        return r; }
      return en.apply(this,arguments); }; }
  { const ex=M.exitVehicle; M.exitVehicle=function(force){ const v=this.ride; if(v&&v.type==='dragon'&&v.air&&!force&&this.mode!=='creative'){ const r=ex.call(this,true); if(r&&this.paraOn){ this.paraOn(); banner('🪂 Parachute ! '+this.drgName()+' va se poser près de toi'); } return r; }
      return ex.apply(this,arguments); }; }
  { const rv=M.removeVehicle; M.removeVehicle=function(v){ if(v&&v.type==='dragon'&&!this._drgKill){ setTimeout(()=>banner('🐉 On ne range pas un dragon : il te suit partout ! (🛒 Boutique → « 🏠 Reste ici » pour qu\'il t\'attende)'),0); return; } return rv.apply(this,arguments); }; }
  { const sa=M.storeAll; if(sa) M.storeAll=function(){ const v=this.drgV(); if(!v) return sa.apply(this,arguments); this.vehicles=this.vehicles.filter(q=>q!==v); let r; try{ r=sa.apply(this,arguments); } finally{ this.vehicles.push(v); } return r; }; }
  /* ---------------- pilotage ---------------- */
  M.driveDragon=function(v,K,dt){
    const sn=Math.sin(cam.yaw), cs=Math.cos(cam.yaw); let ix=inp.x, iy=inp.y; const il=Math.hypot(ix,iy); if(il>1){ ix/=il; iy/=il; }
    const up=inp.jumpHeld?1:0, dn=inp.downHeld?1:0, hm=this.drgHappy>0?1.3:1;
    this.drgMove(v,dt,(-sn*iy+cs*ix),(-cs*iy-sn*ix),up,dn,hm,true);
    if(v.air&&v.spd>4) cam.yaw=angLerp(cam.yaw,v.yaw+Math.PI,Math.min(1,0.7*dt));
  };
  /* déplacement commun (pilote ou dragon tout seul) : dx,dz = direction voulue (0..1), up/dn = monter/descendre */
  M.drgMove=function(v,dt,dx,dz,up,dn,hm,me){
    const solid=(x,y,z)=>{ const b=this.get(Math.floor(x),Math.floor(y),Math.floor(z)); return !!(b&&!MB[b].liquid&&b!==7); }, K=VEH.dragon;
    if(!v.air){ const sp=7*hm, k=Math.min(1,6*dt); v.vx=(v.vx||0)+(dx*sp-(v.vx||0))*k; v.vz=(v.vz||0)+(dz*sp-(v.vz||0))*k; v.spd=Math.hypot(v.vx,v.vz);
      const nx=v.x+v.vx*dt, nz=v.z+v.vz*dt, gN=this.vGround(nx,nz,v.y+0.3);
      if(gN>v.y+1.3||solid(nx,v.y+2.2,nz)){ if(me&&!up&&v.spd>2){ v.air=true; v.vy=6; } v.vx*=-0.2; v.vz*=-0.2; } else { v.x=nx; v.z=nz; }
      const g=this.vGround(v.x,v.z,v.y+0.3); if(v.y>g+0.05){ v.vy=(v.vy||0)-25*dt; v.y=Math.max(g,v.y+v.vy*dt); } else { v.y=Math.min(g,v.y+Math.max(0.05,9*dt)); if(v.y<g) v.y=g; v.vy=0; }
      if(up){ v.air=true; v.vy=7; tone(200,90,0.3,'sawtooth',0.03); }
      v.pitch=lerp(v.pitch,0,Math.min(1,6*dt)); v.roll=lerp(v.roll,0,Math.min(1,6*dt)); v.walk=(v.walk||0)+v.spd*dt*1.6; }
    else { const sp=K.max*hm, k=Math.min(1,2.2*dt); v.vx=(v.vx||0)+(dx*sp-(v.vx||0))*k; v.vz=(v.vz||0)+(dz*sp-(v.vz||0))*k; v.spd=Math.hypot(v.vx,v.vz);
      v.vy+=((up-dn)*8-v.vy)*Math.min(1,3*dt);
      const blocked=(x,z,y)=>{ for(const [a,b] of [[0,0],[1.4,0],[-1.4,0],[0,1.6],[0,-1.6],[1,1],[-1,1],[1,-1],[-1,-1]]) for(const h of [0.6,1.8,3.2]) if(solid(x+a,y+h,z+b)) return true; return false; };
      const g0=this.vGround(v.x,v.z,v.y+0.2), hi=v.y-g0>1.2&&v.spd>1, nx=v.x+v.vx*dt, nz=v.z+v.vz*dt; if(!blocked(nx,v.z,v.y)) v.x=nx; else { v.vx*=-0.3; if(hi) v.vy=Math.max(v.vy,3); } if(!blocked(v.x,nz,v.y)) v.z=nz; else { v.vz*=-0.3; if(hi) v.vy=Math.max(v.vy,3); }
      const ny=clamp(v.y+v.vy*dt,0.2,MCH+160), bv=y=>{ for(const [a,b] of [[0,0],[0.7,0],[-0.7,0],[0,0.9],[0,-0.9]]) for(const hh of [2.2,3.4]) if(solid(v.x+a,y+hh,v.z+b)) return true; return false; };
      if(v.vy<=0||!bv(ny)) v.y=ny; else v.vy=Math.min(0,v.vy);
      const g=this.vGround(v.x,v.z,v.y+0.6), gb=this.get(Math.floor(v.x),Math.floor(g)-1,Math.floor(v.z)); if(me&&v.spd>3){ const ga=this.colTop(Math.floor(v.x+v.vx/v.spd*5),Math.floor(v.z+v.vz/v.spd*5)); if(ga>v.y-1.5) v.vy=Math.max(v.vy,6); }
      const lq=!me&&this.liqAt(v.x,g-0.3,v.z); if(lq&&v.y<g+1.5){ v.vy=Math.max(v.vy,1.2); }
      else if(v.y<=g+0.05&&v.vy<=0.01&&me&&!dn&&v.spd>=4){ v.y=g+0.05; v.vy=Math.max(v.vy,0); }
      else if(v.y<=g+0.05&&v.vy<=0.01){ if(!me&&(gb===6||gb===7)){ v.y=g+0.05; v.vy=2.5; const a=rand(0,TAU); v.vx=(v.vx||0)+Math.sin(a)*4; v.vz=(v.vz||0)+Math.cos(a)*4; } else { v.y=g; v.vy=0; v.air=false; if(me){ sfx('cp'); burst(this.scene,v.x,v.y+0.2,v.z,'#e8e0d0',10,3); } } }
      else if(v.y<g) v.y=g;
      const yaw0=v.yaw; if(v.spd>0.8) v.yaw=angLerp(v.yaw,Math.atan2(v.vx,v.vz),Math.min(1,2.6*dt));
      const turn=dt>0?angLerp(0,v.yaw-yaw0,1)/dt:0; v.roll=lerp(v.roll,clamp(-turn*0.35,-0.5,0.5),Math.min(1,3*dt)); v.pitch=lerp(v.pitch,clamp(v.vy*0.05,-0.35,0.35),Math.min(1,3*dt));
      v.flap=(v.flap||0)+dt*(4.5+Math.max(0,v.vy)*0.7+(v.spd<5?2:0)); }
    if(!v.air&&v.spd>0.5) v.yaw=angLerp(v.yaw,Math.atan2(v.vx,v.vz),Math.min(1,5*dt)); };
  /* poses : ailes, pattes, queue, tête */
  M.drgPose=function(v,dt){ const P0=v.parts; if(!P0||!P0.wings) return; const t=this.time, air=v.air;
    v.fold=lerp(v.fold===undefined?1:v.fold,air?0:1,Math.min(1,dt*4)); const f=v.fold, a=Math.sin(v.flap||0), glide=air&&v.vy<0.5&&v.spd>12?0.35:1;
    for(const W of P0.wings){ const s=W.s; W.wp.rotation.y=s*1.3*f; W.wp.rotation.z=s*((a*0.6*glide+0.08)*(1-f)+0.22*f); W.wo.rotation.z=s*(a*0.4*glide)*(1-f); W.wo.rotation.y=s*2.85*f; W.wo.position.y=0.12*f; }
    const k=air?0:Math.min(1,v.spd/3);
    P0.legs.forEach((L,i)=>{ const tgt=air?-0.7:Math.sin((v.walk||0)*2+(i===0||i===3?0:Math.PI))*0.55*k; L.rotation.x=lerp(L.rotation.x,tgt,Math.min(1,dt*10)); });
    P0.tail.forEach((q,i)=>{ q.rotation.y=Math.sin(t*2.2-i*0.7)*(0.12+(air?0.05:0.1)); if(i) q.rotation.x=air?-0.05:0.06; });
    v.fireT=Math.max(0,(v.fireT||0)-dt); P0.jaw.rotation.x=lerp(P0.jaw.rotation.x,v.fireT>0?0.55:(Math.sin(t*0.7)>0.97?0.25:0.02),Math.min(1,dt*14));
    P0.neck.rotation.x=lerp(P0.neck.rotation.x,air?-0.35:-0.75,Math.min(1,dt*3)); P0.head.rotation.x=lerp(P0.head.rotation.x,air?0.3:0.75,Math.min(1,dt*3));
    if(v.look!==undefined) P0.head.rotation.y=lerp(P0.head.rotation.y,clamp(v.look,-0.7,0.7),Math.min(1,dt*4)); else P0.head.rotation.y=lerp(P0.head.rotation.y,0,Math.min(1,dt*4));
    if(!air&&Math.random()<dt*0.12){ const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw); burst(this.scene,v.x+fx*3.9,v.y+3.5,v.z+fz*3.9,'#9aa0aa',3,1.2); } };
  { const uv=M.updVehicles; M.updVehicles=function(dt){ const v=this.ride; if(!v||v.type!=='dragon') return uv.apply(this,arguments); const K=VEH.dragon;
      if(S.sound&&AC&&!ENG.nodes) engineStart('dragon'); else if(!S.sound&&ENG.nodes) engineStop(true);
      this.driveDragon(v,K,dt); this.drgPose(v,dt); this.vehPose(v,dt); this.seatPlayer(v); engineSet(v.air?0.5+0.5*Math.min(1,(Math.max(0,v.vy)+v.spd*0.3)/10):Math.min(0.3,v.spd/20));
      this.vT2=(this.vT2||0)-dt; if(this.vT2<=0&&(v.air||v.spd>2)){ this.vT2=0.5; this.dirtySave=true; } }; }
  /* ---------------- feu ---------------- */
  M.drgMouth=function(v){ const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw), air=v.air; const fw=air?4.3:3.95, up=air?3.0:3.45; return [v.x+fx*fw,v.y+up+(v.pitch||0)*2,v.z+fz*fw]; };
  M.drgFire=function(v,kind,owner,tg){ const cd=this.vcd||(this.vcd={g:0,s:0}), me=owner==='p', hm=this.drgHappy>0;
    const [ox,oy,oz]=this.drgMouth(v); let dx, dy, dz;
    if(tg){ dx=tg.x-ox; dy=tg.y-oy; dz=tg.z-oz; } else { const fx=Math.sin(v.yaw), fz=Math.cos(v.yaw); let cy=cam.fy||0; dx=fx; dz=fz; dy=clamp(cy+0.05,-0.75,0.5)*(v.air?1:0.6); }
    { const l=Math.hypot(dx,dy,dz)||1; dx/=l; dy/=l; dz/=l; }
    if(me&&!tg){ [dx,dy,dz]=this.vAim(ox,oy,oz,dx,dy,dz,kind==='gun'?18:70,kind==='gun'?0.85:0.86); }
    v.fireT=0.3;
    if(kind==='gun'){ if(me){ if(cd.g>0) return false; cd.g=hm?0.05:0.07; }
      for(let i=0;i<(hm?2:1);i++){ const sp=0.12, p=this.shoot(VARM.dragon.gun,ox,oy,oz,dx+rand(-sp,sp),dy+rand(-sp,sp),dz+rand(-sp,sp),owner,hm?6:4); if(p){ p.vx+=(v.vx||0); p.vz+=(v.vz||0); p.vy+=(v.vy||0)*0.5; p.t=0.62; } }
      burst(this.scene,ox+dx*0.6,oy+dy*0.6,oz+dz*0.6,Math.random()<0.5?'#ffb020':'#ff5a1f',3,4,true);
      this.drgSnd=(this.drgSnd||0)-1; if(this.drgSnd<=0){ this.drgSnd=4; tone(160,90,0.25,'sawtooth',0.035); const b=AC&&S.sound; if(b) tone(900,300,0.2,'triangle',0.012); }
      return true; }
    if(me&&cd.s>0){ this.vSpecNo&&this.vSpecNo(); return false; } if(me) cd.s=DBALL.cd;
    const p=this.shoot(DBALL,ox,oy,oz,dx,dy,dz,owner); if(p){ p.vx+=(v.vx||0); p.vz+=(v.vz||0); }
    burst(this.scene,ox,oy,oz,'#ffb020',8,3,true); tone(120,50,0.5,'sawtooth',0.06); tone(400,120,0.4,'square',0.03); vib(30); return true; };
  { const vf=M.vehFire; M.vehFire=function(kind){ const v=this.ride; if(v&&v.type==='dragon') return this.drgFire(v,kind==='gun'?'gun':'spec','p'); return vf.apply(this,arguments); }; }
  { const sh=M.shoot; M.shoot=function(W){ const p=sh.apply(this,arguments); if(!W||!p||!p.m||(W.k!=='dfire'&&W.k!=='dball')) return p; this.scene.remove(p.m);
      const big=W.k==='dball', m=new THREE.Group(), o=mk(sph(big?0.42:0.26),matC('G#ff8a1f',()=>new THREE.MeshBasicMaterial({color:'#ff8a1f'})),false), c=mk(sph(big?0.26:0.13),matC('G#fff2a0',()=>new THREE.MeshBasicMaterial({color:'#fff2a0'})),false);
      m.add(o); m.add(c); m.position.copy(p.m.position); this.scene.add(m); p.m=m; p.fire=big?2:1; p.age=0; return p; }; }
  const FCOL=['#ffd23f','#ffb020','#ff8a1f','#ff6a1a','#ff4a1a','#e8361a'];
  const fMat=(k,core)=>matC((core?'FC':'FO')+k,()=>new THREE.MeshBasicMaterial({color:core?'#fff2a0':FCOL[k],transparent:true,opacity:core?Math.max(0.05,0.9-0.2*k):Math.max(0.12,0.92-0.15*k),depthWrite:false}));
  M.fireTick=function(dt){ for(const p of this.projs||[]){ if(!p.fire) continue; p.age+=dt; if(p.fire===1){ const s=1+p.age*5, k=Math.min(5,Math.floor(p.age/0.11)); p.m.scale.setScalar(s); if(p.k!==k&&p.m.children&&p.m.children.length>1){ p.k=k; p.m.children[0].material=fMat(k,false); p.m.children[1].material=fMat(k,true); } if(Math.random()<0.35) burst(this.scene,p.x,p.y,p.z,Math.random()<0.5?'#ff4d1a':'#ffb020',1,1.5,true); }
      else { p.m.rotation.y+=dt*8; if(Math.random()<0.7) burst(this.scene,p.x,p.y,p.z,Math.random()<0.5?'#ff5a1f':'#ffd23f',1,1.2,true); } } };
  { const vt=M.vArmTick; M.vArmTick=function(dt){ const r=vt.apply(this,arguments); const v=this.ride; if(v&&v.type==='dragon'){ const a=$('bAct'), b=$('mcSpec'); if(a&&a.innerHTML!=='🔥') a.innerHTML='🔥'; if(b&&b.textContent!=='☄️') b.textContent='☄️'; } return r; }; }
  /* ---------------- le dragon tout seul : il te suit et te protège ---------------- */
  M.drgAI=function(v,dt){ const D=S.mc.drg; if(!D) return; if(this.dim&&this.dim!=='earth'){ v.m.visible=false; return; } v.m.visible=true;
    let tx=v.x, tz=v.z, ty=v.y; const pAir=P.fly||(this.ride&&this.ride.air)||(this.dr&&this.dr.state==='fly'&&this.piloting);
    if(!D.stay){ const by=this.ride?this.ride:P, yaw=this.ride?this.ride.yaw:P.yaw; tx=by.x-Math.sin(yaw)*3.5+Math.cos(yaw)*4.2; tz=by.z-Math.cos(yaw)*3.5-Math.sin(yaw)*4.2; ty=by.y; }
    const d=Math.hypot(tx-v.x,tz-v.z), dp=Math.hypot(P.x-v.x,P.z-v.z);
    if(!D.stay&&dp>150){ v.x=P.x-Math.sin(P.yaw)*8; v.z=P.z-Math.cos(P.yaw)*8; v.y=Math.max(P.y,this.vGround(v.x,v.z,P.y+20))+10; v.air=true; v.vy=0; burst(this.scene,v.x,v.y+2,v.z,'#ffd23f',14,4,true); }
    if(!D.stay&&(dp>30||(pAir&&dp>8)||P.y>v.y+5)&&!v.air){ v.air=true; v.vy=7; }
    let dx=0, dz=0, up=0, dn=0;
    if(!D.stay&&d>(v.air?3:5.5)){ const s=Math.min(1,(d-(v.air?2:4))/(v.air?14:6)); dx=(tx-v.x)/d*s; dz=(tz-v.z)/d*s; }
    if(v.air){ let gc=this.colTop(Math.floor(v.x),Math.floor(v.z)); if(d>4) for(const k of [5,10]) gc=Math.max(gc,this.colTop(Math.floor(v.x+(tx-v.x)/d*k),Math.floor(v.z+(tz-v.z)/d*k))); const land=(!pAir&&d<10)||D.stay, want=pAir?ty+3:Math.max(ty+5,gc+6); if(land) dn=1; else if(v.y<want-1) up=1; else if(v.y>want+1) dn=1; }
    this.drgMove(v,dt,dx,dz,up,dn,1,false);
    if(!v.air&&v.spd<0.5){ const la=Math.atan2(P.x-v.x,P.z-v.z); v.look=angLerp(0,la-v.yaw,1); if(Math.abs(v.look)>1.2&&dp<25){ v.yaw=angLerp(v.yaw,la,Math.min(1,dt*1.5)); } } else v.look=undefined;
    /* il protège : feu sur les monstres et sur le Grand Glouton */
    v.atk=(v.atk||0)-dt; if(v.atk<=0){ v.atk=0.12; let tg=null, bd=10;
      for(const e of this.mobs){ if(e.kind!=='zombie'||e.dead) continue; const q=Math.hypot(e.x-v.x,e.z-v.z); if(q<bd&&e.y-v.y<6&&v.y-e.y<(v.air?14:6)){ bd=q; tg={x:e.x,y:e.y+1,z:e.z}; } }
      const B=this.boss; if(B&&(B.ph==='walk'||B.ph==='eat'||B.ph==='digest')){ const q=Math.hypot(B.x-v.x,B.z-v.z); if(q<22&&q<bd+6){ tg={x:B.x,y:B.y+3,z:B.z}; } }
      if(tg){ v.yaw=angLerp(v.yaw,Math.atan2(tg.x-v.x,tg.z-v.z),0.5); this.drgFire(v,'gun','a',tg); if(!this.drgSaid&&dp<40){ this.drgSaid=1; toast('🐉 '+D.n+' crache du feu pour te protéger !'); } } else v.atk=0.5; }
    this.drgPose(v,dt); this.vehPose(v,dt); };
  M.drgTick=function(dt){ this.drgHappy=Math.max(0,(this.drgHappy||0)-dt); this.fireTick(dt);
    const O=this.drgEggO; if(O){ O.t+=dt; const w=Math.min(1,O.t/4); O.E.e.rotation.z=Math.sin(O.t*(10+w*14))*0.12*w; O.E.e.position.y=Math.abs(Math.sin(O.t*7))*0.08*w; O.E.cracks.visible=O.t>2.4;
      if(Math.floor(O.t*2)!==Math.floor((O.t-dt)*2)) tone(300+O.t*80,200,0.08,'square',0.03); if(O.t>=4.6) this.drgHatch(); }
    const v=this.drgV(); if(!v) return; if(!S.mc.drg){ this._drgKill=1; try{ this.removeVehicle(v); } finally{ this._drgKill=0; } return; }
    this.drgSaddle(v); if(this.ride!==v) this.drgAI(v,dt); };
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.drgTick(dt); }catch(e){ console.warn(e); } return r; }; }
  /* ---------------- boutique ---------------- */
  { const rs=M.renderShop; M.renderShop=function(body){ rs.apply(this,arguments); const creative=this.mode==='creative', D=S.mc.drg;
      const h=el('h4','set-h'); h.textContent='Dragon rouge 🐉'; body.appendChild(h);
      if(!D){ const R=this.mkRow('🥚','Adopter un dragon rouge','Un œuf éclot devant toi : ton dragon te suit, te protège en crachant du feu, et avec une selle 🏇 tu voles sur son dos !'), b=el('button','buy');
        b.textContent=this.drgEggO?'🥚…':creative?'Adopter':'🪙 250'; b.addEventListener('click',()=>{ if(this.drgAdopt()) this.closePanel(); }); R.r.appendChild(b); body.appendChild(R.r); return; }
      const R=this.mkRow('🐉',D.n,(D.saddle?'🏇 Il a sa selle : touche-le pour monter dessus.':'Il lui faut une selle 🏇 pour que tu montes dessus.')+(D.stay?' Il t\'attend où il est.':' Il te suit partout.')), b=el('button','buy');
      b.textContent='📣 Appeler'; b.addEventListener('click',()=>{ const v=this.drgV(); if(!v) return; D.stay=false; v.air=true; v.vy=6; if(Math.hypot(P.x-v.x,P.z-v.z)>150){ v.x=P.x-20; v.z=P.z; v.y=P.y+15; } VSND.start.dragon(); banner('📣 '+D.n+' arrive !'); saveSoon(); this.closePanel(); });
      R.r.appendChild(b); body.appendChild(R.r);
      const R2=this.mkRow(D.stay?'🐾':'🏠',D.stay?'Suis-moi':'Reste ici',D.stay?D.n+' recommence à te suivre.':D.n+' t\'attend à l\'endroit où il est.'), b2=el('button','buy'); b2.textContent=D.stay?'🐾':'🏠';
      b2.addEventListener('click',()=>{ D.stay=!D.stay; saveSoon(); banner(D.stay?'🏠 '+D.n+' t\'attend ici':'🐾 '+D.n+' te suit'); this.openPanel('shop'); }); R2.r.appendChild(b2); body.appendChild(R2.r);
      const R3=this.mkRow('✏️','Changer son nom','Il s\'appelle '+D.n+'.'), b3=el('button','buy'); b3.textContent='✏️';
      b3.addEventListener('click',()=>{ let n=null; try{ n=typeof prompt==='function'?prompt('Nouveau nom pour ton dragon :',D.n):null; }catch(e){} if(n&&n.trim()){ D.n=n.trim().slice(0,16); saveSoon(); banner('🐉 Ton dragon s\'appelle maintenant '+D.n); this.openPanel('shop'); } });
      R3.r.appendChild(b3); body.appendChild(R3.r); }; }
  /* ---------------- départ / fin ---------------- */
  { const st=M.start; M.start=function(){ this.drgEggO=null; this.drgHappy=0; const r=st.apply(this,arguments);
      try{ const ds=(this.vehicles||[]).filter(v=>v.type==='dragon'); if(!S.mc.drg){ for(const v of ds){ this.scene.remove(v.m); } this.vehicles=this.vehicles.filter(v=>v.type!=='dragon'); }
        else { for(const v of ds.slice(1)) this.scene.remove(v.m); if(ds.length>1) this.vehicles=this.vehicles.filter(v=>v.type!=='dragon'||v===ds[0]);
          if(!ds.length&&(!this.dim||this.dim==='earth')){ const x=P.x+4, z=P.z+2; this.addVehicle('dragon',drgCol,x,this.colTop(Math.floor(x),Math.floor(z)),z,0); }
          const v=this.drgV(); if(v){ v.fold=1; v.air=false; this.drgSaddle(v); } }
      }catch(e){ console.warn(e); }
      return r; }; }
  { const s0=M.stop; M.stop=function(){ if(this.drgEggO){ this.scene.remove(this.drgEggO.E.g); this.drgEggO=null; if(!S.mc.drg){ S.mc.drg={n:DRG_NAMES[Math.floor(Math.random()*DRG_NAMES.length)],saddle:false,stay:false,sc:-1}; saveSoon(); } } return s0.apply(this,arguments); }; }
}
