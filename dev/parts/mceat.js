/* =========================================================
   41. Monde de Blocs : le Grand Glouton 👹, chef des monstres
       extraterrestres, qui peut manger le joueur et les villageois
   - Il arrive dans une grande soucoupe avec 3 petits aliens :
     parfois à la place d'une soucoupe farceuse (réglage des
     extraterrestres, section 40), ou avec ⚙️ → « 👹 Faire venir
     le Grand Glouton ».
   - Il marche vers toi (si tu es à pied) ou vers un villageois,
     ouvre grand la bouche… et GLOUP ! Dans son ventre : tape vite
     sur « 🤭 Chatouille-le » pour qu'il te recrache (en survie,
     son ventre fait perdre de la vie ; au bout d'un moment il te
     recrache de toute façon : « beurk ! »).
   - Te défendre : épée, armes (visée auto), combattants ⚔️🛡️🏹,
     tourelles laser 🔫, bouclier 🛡️ (il ne peut pas entrer dans
     le dôme), radar 📡, et les maisons (il ne passe pas dedans).
     À chaque tiers de vie perdu, il recrache quelqu'un.
     Vaincu : +60 🪙.
   - S'il repart avec des villageois dans le ventre, ils sont dans
     le vaisseau-mère (à libérer, section 40).
   ========================================================= */
const GLOU={HP:120,SPD:3.0,SPD2:3.6,REACH:3.3,OPEN:0.95,TAPS:14,MIN:3,LIFE:120};
function glouMesh(){
  const g=new THREE.Group(), glw=c=>matC('dG'+c,()=>new THREE.MeshBasicMaterial({color:c}));
  const A=(w,h,d,c,x,y,z,par)=>{ const m=mk(boxS(w,h,d),typeof c==='string'?lam(c):c); m.position.set(x,y,z); (par||g).add(m); return m; };
  const T1='#1f5f63', T2='#2a7a74', T3='#174a4d', GL=glw('#6dff6a'), PU='#9b5bd6', PUL=glw('#d6a3ff'), CL='#b9f27a', TE='#f2ead0', EYE=glw('#0b0b12');
  /* 4 grosses pattes griffues */
  const legs=[]; for(const [sx,sz] of [[-1,1],[1,1],[-1,-1],[1,-1]]){ const hp=new THREE.Group(); hp.position.set(sx*0.95,1.9,sz*0.6); g.add(hp);
    A(0.62,1.0,0.62,T2,0,-0.45,0,hp); A(0.56,0.95,0.56,T3,0,-1.35,0.05,hp); A(0.86,0.3,0.95,T1,0,-1.75,0.15,hp);
    for(const cx of [-0.28,0,0.28]) A(0.16,0.16,0.34,CL,cx,-1.82,0.72,hp); A(0.05,0.24,0.24,GL,sx*0.32,-0.5,0,hp); legs.push(hp); }
  /* corps */
  const bd=new THREE.Group(); bd.position.set(0,1.9,0); g.add(bd);
  A(2.4,2.0,1.6,T1,0,1.0,0,bd); A(2.6,0.9,1.7,T2,0,1.75,0.05,bd);
  for(let i=0;i<3;i++){ const y=0.75+i*0.36; A(0.9,0.16,0.06,GL,-0.38,y,0.83,bd).rotation.z=-0.45; A(0.9,0.16,0.06,GL,0.38,y,0.83,bd).rotation.z=0.45; }
  A(1.5,0.55,0.12,PU,0,0.3,0.81,bd); A(0.3,0.3,0.14,PUL,-0.42,0.36,0.85,bd); A(0.24,0.24,0.14,PUL,0.46,0.26,0.85,bd);
  for(const s of [-1,1]){ A(0.06,0.3,0.3,GL,s*1.21,1.15,0.3,bd); A(0.06,0.22,0.22,GL,s*1.21,0.55,-0.4,bd); A(0.3,0.3,0.06,GL,s*0.5,1.2,-0.81,bd);
    const c=A(0.7,0.7,0.7,PU,s*1.35,2.2,0,bd); c.rotation.set(0.6,0.6,0); A(0.36,0.36,0.36,PUL,s*1.62,2.55,0.1,bd).rotation.set(0.3,0.8,0); }
  /* tentacules violettes dans le dos */
  const tents=[]; for(const s of [-1,1]){ const t=new THREE.Group(); t.position.set(s*0.6,2.0,-0.7); t.rotation.x=-0.55; bd.add(t); A(0.3,0.7,0.3,PU,0,0.35,0,t);
    const t2=new THREE.Group(); t2.position.set(0,0.7,0); t2.rotation.x=0.7; t.add(t2); A(0.26,0.6,0.26,PU,0,0.3,0,t2); A(0.2,0.36,0.2,PUL,0,0.75,0,t2); tents.push(t); }
  /* longs bras griffus */
  const arms=[]; for(const s of [-1,1]){ const sh=new THREE.Group(); sh.position.set(s*1.5,1.85,0.2); sh.rotation.set(-0.6,0,s*0.25); bd.add(sh); A(0.55,1.4,0.55,T2,0,-0.6,0,sh);
    const el2=new THREE.Group(); el2.position.set(0,-1.25,0); el2.rotation.x=-0.5; sh.add(el2); A(0.48,1.35,0.48,T1,0,-0.6,0,el2); A(0.06,0.25,0.25,GL,s*0.25,-0.5,0,el2); A(0.2,0.2,0.06,GL,0,-0.9,0.25,el2); A(0.06,0.22,0.22,GL,s*0.28,-0.4,0.1,sh);
    A(0.66,0.3,0.66,T3,0,-1.35,0,el2); for(const f of [-0.22,0,0.22]) A(0.14,0.6,0.14,CL,f,-1.75,0.15,el2); arms.push({sh,el:el2,s}); }
  /* tête : 4 yeux, grande bouche à dents carrées */
  const hd=new THREE.Group(); hd.position.set(0,2.2,0.45); bd.add(hd);
  A(2.3,1.3,2.0,T1,0,0.75,0.55,hd); A(1.9,0.25,1.6,T2,0,1.5,0.4,hd); A(0.42,0.06,0.42,GL,-0.5,1.64,0.5,hd); A(0.3,0.06,0.3,GL,0.55,1.64,0.2,hd); A(0.06,0.3,0.3,GL,1.16,0.9,0.3,hd); A(0.06,0.3,0.3,GL,-1.16,0.7,0.6,hd); A(0.25,0.25,0.06,GL,0.7,1.3,-0.46,hd); A(0.06,0.2,0.2,GL,1.16,1.25,1.1,hd); A(0.06,0.2,0.2,GL,-1.16,1.2,1.2,hd);
  for(const [x,y,s] of [[-0.45,1.15,0.42],[0.45,1.15,0.42],[-0.92,0.8,0.36],[0.92,0.8,0.36]]){ A(s,s,0.08,EYE,x,y,1.58,hd); A(0.11,0.11,0.04,PUL,x+0.08,y+0.08,1.63,hd); }
  A(2.0,0.06,1.8,'#7a1f30',0,0.12,0.55,hd);
  for(let i=-3;i<=3;i++) A(0.17,0.34,0.14,TE,i*0.3,-0.05,1.4,hd); for(const s of [-1,1]) for(const z of [0.45,0.8,1.12]) A(0.14,0.3,0.17,TE,s*1.0,-0.03,z,hd);
  const jw=new THREE.Group(); jw.position.set(0,0.1,-0.35); hd.add(jw);
  A(2.2,0.45,2.0,T2,0,-0.25,0.9,jw); A(1.9,0.06,1.75,'#8e2a3a',0,0.0,0.9,jw); A(0.85,0.16,1.2,'#d0607a',0,0.08,0.95,jw); A(0.6,0.06,0.3,GL,0,-0.49,1.2,jw);
  for(let i=-3;i<3;i++) A(0.16,0.3,0.14,TE,i*0.3+0.15,0.17,1.86,jw); for(const s of [-1,1]) for(const z of [0.75,1.1,1.45]) A(0.14,0.26,0.16,TE,s*0.98,0.15,z,jw);
  return {g,bd,hd,jw,legs,arms,tents}; }
{ const M=GAMES.mc;
  const abm=()=>S.mc.ab||'some';
  const live=B=>!!B&&(B.ph==='walk'||B.ph==='eat'||B.ph==='digest');
  const onFoot=g=>!g.ride&&!g.pass&&!(g.dr&&g.dr.state==='fly')&&!P.fly&&!g.ship&&!g.eaten;
  const hd2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  /* hauteur du sol pour un géant : il passe à travers les arbres (bûches 6, feuilles 7), pas à travers les maisons */
  M.glouGround=function(x,z){ const fx=Math.floor(x), fz=Math.floor(z); let y=this.colTop(fx,fz); while(y>2){ const b=this.get(fx,y-1,fz); if(b===6||b===7||(b&&MB[b].liquid)) y--; else break; } return y; };
  /* un endroit sur la terre ferme, hors des boucliers */
  M.glouSpot=function(x,z,r){ for(let k=0;k<12;k++){ const a=rand(0,TAU), px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r, top=this.colTop(Math.floor(px),Math.floor(pz)), tb=this.get(Math.floor(px),top-1,Math.floor(pz));
      if(tb&&!MB[tb].liquid&&!this.shieldAt(px,pz)) return {x:px,y:top,z:pz}; } return null; };
  M.glouStart=function(force){
    if(this.boss||this.raid||this.ship||(this.dim&&this.dim!=='earth')||this.over||P.y>100){ if(force){ banner(this.boss?'👹 Le Grand Glouton est déjà là !':'👹 Pas ici : reviens sur la Terre, près du sol'); sfx('nope'); } return false; }
    const vs=this.mobs.filter(e=>e.kind==='villager'&&!e.dead&&!e.beamed&&hd2(e,P)<60), T0=onFoot(this)||!vs.length?P:vs[0];
    const radar=(this.defs||[]).some(d=>d.dfn==='radar'&&Math.hypot(d.x-T0.x,d.z-T0.z)<ADEF.radar.rng);
    const sp=this.glouSpot(T0.x,T0.z,radar?55:30)||this.glouSpot(T0.x,T0.z,20)||{x:T0.x+24,y:this.colTop(Math.floor(T0.x+24),Math.floor(T0.z)),z:T0.z};
    const Bm=glouMesh(); Bm.g.visible=false; this.scene.add(Bm.g);
    const V=vehMesh('ufo','#2f8f5a'); V.g.scale.setScalar(2.4); this.scene.add(V.g);
    const bm=new THREE.Mesh(cyl(2.2,4.2,1,20),new THREE.MeshBasicMaterial({color:'#9dff7a',transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); bm.visible=false; bm.castShadow=false; bm.receiveShadow=false; this.scene.add(bm);
    const a=rand(0,TAU), B={B:Bm,V,beam:bm,x:sp.x,y:sp.y,z:sp.z,gy:sp.y,yaw:Math.atan2(T0.x-sp.x,T0.z-sp.z),hp:GLOU.HP,ph:'arrive',t:0,life:0,walk:0,jw:0.05,open:0,cd:2.5,hit:0,stun:0,
      belly:[],me:false,ux:sp.x+Math.cos(a)*(radar?120:80),uy:sp.y+38,uz:sp.z+Math.sin(a)*(radar?120:80),dy:0,tg:null,tgT:0,ban:new Map(),best:1e9,stuck:0,idle:0,roar:4,step:0,mins:[],radar,thr:2,said:{}};
    for(let i=0;i<GLOU.MIN;i++){ const al=alienMesh(['#7cd65b','#5fbf8f','#9be37a'][i%3]); al.g.scale.setScalar(0.85); al.g.visible=false; this.scene.add(al.g);
      B.mins.push({al,x:sp.x,y:sp.y,z:sp.z,i,hp:4,dead:false,vis:false,yaw:0,ph:rand(0,TAU),cd:1,hit:0,gone:0}); }
    this.boss=B; for(let k=0;k<6;k++) tone(220-k*20,140-k*20,0.18,'sawtooth',0.04,k*0.15); vib(150);
    banner(radar?'📡 Alerte ! Ton radar a repéré le Grand Glouton 👹 : il arrive avec ses petits aliens !':'👹 Le Grand Glouton, chef des monstres, arrive avec ses petits aliens ! Attention : il mange tout !');
    return true; };
  /* ---------------- dégâts ---------------- */
  M.glouHurt=function(n){ const B=this.boss; if(!live(B)||n<=0) return; B.hp-=n; B.hit=0.16; sfx('hit');
    const th=Math.ceil(B.hp/(GLOU.HP/3)); if(th<=B.thr&&B.hp>0){ B.thr=th-1; if(B.me) this.spitMe('hit'); else if(B.belly.length) this.spitVil(B.belly[B.belly.length-1],true); else { this.glouRoar(); } }
    if(B.hp<=0) this.glouDie(); };
  M.minHurt=function(m,n){ if(!m||m.dead||!m.vis) return; m.hp-=n; m.hit=0.15; sfx('hit'); burst(this.scene,m.x,m.y+1,m.z,'#9be37a',6,3);
    if(m.hp<=0){ m.dead=true; m.al.g.visible=false; burst(this.scene,m.x,m.y+0.8,m.z,'#ffffff',12,4); sfx('poof'); this.addCash(3); } };
  M.glouRoar=function(){ const B=this.boss; if(!B) return; B.roarT=0.9; if(hd2(B,P)<60){ tone(150,60,0.75,'sawtooth',0.07); tone(95,50,0.8,'square',0.035,0.05); vib(60); } };
  M.glouDie=function(){ const B=this.boss; if(!B||B.ph==='dead') return; if(B.me) this.spitMe('hit',true); while(B.belly.length) this.spitVil(B.belly[0],false);
    B.ph='dead'; B.t=0; B.beam.visible=false; S.mc.abb=(S.mc.abb||0)+1; this.addCash(60); vib(200);
    for(let k=0;k<7;k++) tone(300+k*90,700+k*90,0.12,'triangle',0.05,k*0.09);
    banner('🏆 Bravo ! Tu as vaincu le Grand Glouton 👹 ! Ses petits aliens s\'enfuient (+60 🪙)'); saveSoon(); };
  /* ---------------- manger et recracher ---------------- */
  M.glouMouth=function(){ const B=this.boss; return {x:B.x+Math.sin(B.yaw)*2.0,y:B.y+4.0,z:B.z+Math.cos(B.yaw)*2.0}; };
  M.glouEat=function(t){ const B=this.boss, mo=this.glouMouth(); tone(420,90,0.25,'sine',0.09); tone(200,60,0.22,'sine',0.07,0.18); vib(90);
    if(t.kind==='me'){ if(this.raid) this.raidEnd(); this.paraOff&&this.paraOff(); this.closePanel&&this.closePanel();
      this.eaten={t:0,n:0,hd:0,lim:this.mode==='survival'?18:14,gulp:0.35,x0:P.x,y0:P.y,z0:P.z}; B.me=true; B.ph='digest'; B.dig=0; this.frozen=true; P.vx=P.vy=P.vz=0; return; }
    const e=t.e; if(e.sleep&&this.wake) this.wake(e); e.eaten=true; e.beamed=true; e.gulp=0.35; e.gx=e.x; e.gyy=e.y; e.gz=e.z; B.belly.push(e);
    banner('😱 GLOUP ! Le Grand Glouton a mangé '+(e.name||'un villageois')+' ! Tape-le fort pour qu\'il le recrache !'); };
  M.spitVil=function(e,say){ const B=this.boss; if(!B) return; const i=B.belly.indexOf(e); if(i>=0) B.belly.splice(i,1); if(!e||e.dead) return;
    const mo=this.glouMouth(), x=B.x+Math.sin(B.yaw)*3.4, z=B.z+Math.cos(B.yaw)*3.4; e.eaten=false; e.beamed=false; e.gulp=0; e.m.visible=true; e.m.scale.setScalar(1);
    e.x=x; e.z=z; e.y=this.colTop(Math.floor(x),Math.floor(z)); e.vy=6; e.onGround=false; e.wx=x+Math.sin(B.yaw)*12; e.wz=z+Math.cos(B.yaw)*12; e.wt=4; e.m.position.set(e.x,e.y,e.z);
    burst(this.scene,mo.x,mo.y,mo.z,'#7cff6b',16,5,true); tone(110,70,0.5,'sawtooth',0.08); tone(160,90,0.4,'square',0.03,0.05);
    if(say) banner('🤢 BEUUURP ! Le Grand Glouton a recraché '+(e.name||'le villageois')+' !'); };
  M.spitMe=function(why,quiet){ const B=this.boss, E=this.eaten; if(!E) return; this.eaten=null; this.frozen=false; PA.root.visible=true; PA.root.scale.setScalar(1); this.bellyUI(false);
    if(B){ B.me=false; if(B.ph==='digest') B.ph='walk'; B.stun=why==='tickle'?3.2:1.4; B.cd=6; const mo=this.glouMouth();
      let x=B.x+Math.sin(B.yaw)*3.4, z=B.z+Math.cos(B.yaw)*3.4, gy=this.glouGround(x,z); if(this.solidAt&&(this.solidAt(x,gy+0.5,z)||this.solidAt(x,gy+1.5,z))){ x=B.x; z=B.z; gy=this.glouGround(x,z); }
      P.x=x; P.z=z; P.y=gy+0.9; P.vx=Math.sin(B.yaw)*8; P.vz=Math.cos(B.yaw)*8; P.vy=5; P.onGround=false; P.knock=0.45;
      burst(this.scene,mo.x,mo.y,mo.z,'#7cff6b',22,6,true); }
    P.inv=2; snapCam(); tone(110,70,0.55,'sawtooth',0.09); tone(160,90,0.45,'square',0.035,0.05); vib(120);
    if(quiet) return;
    if(why==='tickle'){ this.addCash(5); banner('🤭 Hihihi ! Il ne supporte pas les chatouilles… BEUUURP ! Il t\'a recraché ! (+5 🪙)'); }
    else if(why==='hit') banner('💥 Aïe ! Le Grand Glouton a pris un gros coup… il t\'a recraché !');
    else banner('🤢 BEURK ! Tu n\'as pas bon goût : le Grand Glouton t\'a recraché !'); };
  /* ---------------- le ventre (écran) ---------------- */
  M.bellyUI=function(on){ const b=$('eatBelly'); if(!b) return; if(on&&b.style.display==='none'){ b.style.display=''; if(this.ebUI) this.ebUI.bar.style.width='0%'; const p=$('abdPill'); if(p) p.style.display='none'; }
    else if(!on&&b.style.display!=='none') b.style.display='none'; };
  M.bellyTap=function(){ const E=this.eaten; if(!E||E.gulp>0) return; E.n++; vib(12); tone(760+Math.random()*300,1150,0.06,'triangle',0.04); if(Math.random()<0.5) tone(980,1300,0.05,'triangle',0.03,0.07);
    if(this.ebUI){ this.ebUI.bar.style.width=Math.min(100,E.n/GLOU.TAPS*100)+'%'; const b=$('eatBelly'); if(b&&b.classList){ b.classList.remove('tk'); void b.offsetWidth; b.classList.add('tk'); } }
    if(E.n>=GLOU.TAPS) this.spitMe('tickle'); };
  /* ---------------- le cerveau du Grand Glouton ---------------- */
  M.glouPick=function(){ const B=this.boss; let best=null, bd=1e9; const now=this.time;
    if(onFoot(this)&&!this.shieldAt(P.x,P.z)&&!(B.ban.get('me')>now)){ const d=hd2(B,P); if(d<70){ best={kind:'me'}; bd=d*0.9; } }
    for(const e of this.mobs){ if(e.kind!=='villager'||e.dead||e.beamed||e.eaten||(B.ban.get(e)>now)) continue; const d=hd2(B,e); if(d<50&&d<bd&&!this.shieldAt(e.x,e.z)){ bd=d; best={kind:'vil',e}; } }
    return best; };
  M.glouTgtPos=function(t){ if(!t) return null; if(t.kind==='me') return onFoot(this)?P:null; const e=t.e; return e&&!e.dead&&!e.eaten&&!e.beamed?e:null; };
  M.glouPose=function(B,dt,mv){ const K=B.B, t=this.time; B.walk+=dt*mv*1.9; const k=Math.min(1,mv/2);
    K.legs.forEach((L,i)=>{ L.rotation.x=Math.sin(B.walk+(i===0||i===3?0:Math.PI))*0.5*k; });
    K.bd.position.y=1.9+Math.abs(Math.sin(B.walk))*0.12*k; K.bd.rotation.x=0.1+k*0.06;
    let jt=0.04; if(B.ph==='eat') jt=Math.min(1,B.open/0.45)*0.95; else if(B.ph==='digest') jt=0.12+Math.max(0,Math.sin(t*5))*0.25; else if(B.roarT>0) jt=0.8; else if(B.ph==='dead') jt=0.6;
    B.jw=lerp(B.jw,jt,Math.min(1,dt*(jt>B.jw?10:16))); K.jw.rotation.x=B.jw; K.hd.rotation.x=-B.jw*0.3; K.hd.rotation.y=B.ph==='walk'?Math.sin(t*0.8)*0.15:0; K.hd.rotation.z=B.stun>0?Math.sin(t*10)*0.2:0;
    for(const a of K.arms){ let rx=-0.6+Math.sin(B.walk+(a.s>0?Math.PI:0))*0.3*k, ex=-0.5; if(B.ph==='eat'){ rx=-1.5; ex=-0.3; } else if(B.ph==='digest'){ rx=-0.25+Math.sin(t*3+a.s)*0.15; ex=-1.4; } else if(B.roarT>0){ rx=-2.2; ex=-0.2; }
      a.sh.rotation.x=lerp(a.sh.rotation.x,rx,Math.min(1,dt*8)); a.el.rotation.x=lerp(a.el.rotation.x,ex,Math.min(1,dt*8)); }
    K.tents.forEach((q,i)=>{ q.rotation.z=Math.sin(t*2.2+i*2)*0.3; });
    const full=B.belly.length+(B.me?1:0), bs=1+full*0.07+(full?Math.sin(t*3)*0.025:0); K.bd.scale.set(bs,1,bs);
    B.hit=Math.max(0,B.hit-dt); K.g.visible=(['drop','walk','eat','digest','leave'].includes(B.ph)||(B.ph==='dead'&&!B.popped))&&!(B.hit>0&&Math.floor(B.hit*40)%2);
    K.g.position.set(B.x,B.y,B.z); K.g.rotation.y=B.yaw; };
  M.glouBlock=function(o,r){ for(const d of this.defs||[]){ if(d.dfn!=='shield') continue; const dx=o.x-d.x, dz=o.z-d.z, l=Math.hypot(dx,dz), R=ADEF.shield.r+r; if(l<R){ const k=R/Math.max(0.01,l); o.x=d.x+dx*k; o.z=d.z+dz*k; d.fl=0.7; return d; } } return null; };
  M.glouTick=function(dt){ const B=this.boss; if(!B) return; B.t+=dt; B.life+=dt; const t=this.time, V=B.V;
    V.body.rotation.y+=dt*1.2; if(V.parts.ring) V.parts.ring.rotation.y+=dt*3; B.roarT=Math.max(0,(B.roarT||0)-dt);
    let mv=0;
    if(B.ph==='arrive'){ const hx=B.x, hy=B.y+17, hz=B.z, dx=hx-B.ux, dy=hy-B.uy, dz=hz-B.uz, l=Math.hypot(dx,dy,dz), s=Math.min(l,(B.radar?11:17)*dt);
      if(l>0.01){ B.ux+=dx/l*s; B.uy+=dy/l*s; B.uz+=dz/l*s; } if(l<0.8){ B.ph='drop'; B.dy=15.5; B.beam.visible=true; B.B.g.visible=true; B.mins.forEach(m=>{ m.vis=true; m.al.g.visible=true; }); tone(260,820,0.6,'sine',0.05); } }
    else if(B.ph==='drop'){ B.dy=Math.max(0,B.dy-dt*5.5); B.B.g.position.set(B.x,B.y+B.dy,B.z);
      if(B.dy<=0){ B.ph='walk'; B.beam.visible=false; burst(this.scene,B.x,B.y+0.3,B.z,'#c9b28a',22,6); if(hd2(B,P)<70){ tone(80,40,0.4,'sine',0.1); vib(120); } this.glouRoar(); } }
    else if(B.ph==='leave'){ B.ux=lerp(B.ux,B.x,Math.min(1,dt*2)); B.uz=lerp(B.uz,B.z,Math.min(1,dt*2)); B.uy=lerp(B.uy,B.gy+16,Math.min(1,dt*1.5)); B.beam.visible=true;
      B.dy+=dt*3.4; if(B.dy>=12){ B.ph='gone'; B.B.g.visible=false; B.beam.visible=false; } }
    else if(B.ph==='gone'){ B.uy+=dt*22; B.ux+=dt*9; if(B.uy>B.gy+110){ this.glouEnd(); return; } }
    else if(B.ph==='dead'){ const k=Math.min(1,B.t/1.1); B.B.g.rotation.x=-k*1.35; B.B.g.position.y=B.y+Math.sin(k*Math.PI)*0.6;
      if(B.t>1.6&&!B.popped){ B.popped=true; B.B.g.visible=false; burst(this.scene,B.x,B.y+2.5,B.z,'#7cff6b',34,8,true); burst(this.scene,B.x,B.y+3,B.z,'#ffd23f',20,6,true); sfx('poof'); tone(600,1400,0.4,'triangle',0.05); }
      B.uy+=dt*(B.t>1.2?14:0); if(B.t>4.5){ this.glouEnd(); return; } }
    else { /* walk / eat / digest */
      const far=hd2(B,P);
      if(far>170||(B.life>GLOU.LIFE&&B.ph==='walk')||(B.idle>18&&B.ph==='walk')){ this.glouLeave(); }
      else if(B.ph==='digest'){ B.dig=(B.dig||0)+dt; }
      else { B.cd-=dt; B.stun=Math.max(0,B.stun-dt); B.tgT-=dt;
        let T=this.glouTgtPos(B.tg); if(B.tgT<=0||!T){ B.tg=this.glouPick(); B.tgT=1.2; T=this.glouTgtPos(B.tg); if(B.tg){ B.best=1e9; B.stuck=0; } }
        if(B.ph==='eat'){ B.open+=dt; if(T) B.yaw=angLerp(B.yaw,Math.atan2(T.x-B.x,T.z-B.z),Math.min(1,dt*4));
          if(B.open>=GLOU.OPEN){ const mo=this.glouMouth(), ok=T&&Math.hypot(T.x-mo.x,T.z-mo.z)<GLOU.REACH+0.5&&Math.abs(T.y-B.y)<3&&!this.shieldAt(T.x,T.z)&&!(B.tg.kind==='me'&&P.inv>0);
            B.ph='walk'; B.cd=ok?2.5:1.6; if(ok) this.glouEat(B.tg); else { tone(300,200,0.15,'square',0.03); if(B.tg&&B.tg.kind==='me'&&!B.said.miss){ B.said.miss=1; banner('😅 Ouf, raté ! Cours, il est lent !'); } } } }
        else if(B.stun<=0){
          if(T){ B.idle=0; const dx=T.x-B.x, dz=T.z-B.z, d=Math.hypot(dx,dz)||1; B.yaw=angLerp(B.yaw,Math.atan2(dx,dz),Math.min(1,dt*3));
            if(d<B.best-0.5){ B.best=d; B.stuck=0; } else { B.stuck+=dt; if(B.stuck>8){ B.ban.set(B.tg.kind==='me'?'me':B.tg.e,this.time+20); B.tg=null; B.tgT=0; } }
            const mo=this.glouMouth(), dm=Math.hypot(T.x-mo.x,T.z-mo.z);
            if(dm<GLOU.REACH&&B.cd<=0&&Math.abs(T.y-B.y)<3){ B.ph='eat'; B.open=0; this.glouRoar(); if(B.tg.kind==='me'&&!B.said.open){ B.said.open=1; banner('👹 Il ouvre grand la bouche… sauve-toi vite !'); } }
            else if(dm>GLOU.REACH*0.55){ const sp=d<12?GLOU.SPD2:GLOU.SPD; mv=sp; B.x+=Math.sin(B.yaw)*sp*dt; B.z+=Math.cos(B.yaw)*sp*dt; } }
          else { B.idle+=dt; const d=far; if(d>10){ const dx=P.x-B.x, dz=P.z-B.z; B.yaw=angLerp(B.yaw,Math.atan2(dx,dz),Math.min(1,dt*2)); mv=GLOU.SPD*0.7; B.x+=Math.sin(B.yaw)*mv*dt; B.z+=Math.cos(B.yaw)*mv*dt; } }
          B.roar-=dt; if(B.roar<=0){ B.roar=rand(7,12); this.glouRoar(); } } }
      const sh=this.glouBlock(B,2.0); if(sh&&Math.random()<0.4){ burst(this.scene,B.x+rand(-1,1),B.y+rand(1,4),B.z+rand(-1,1),'#7fe9ff',3,3,true); if(!B.said.sh){ B.said.sh=1; banner('🛡️ Bonk ! Le Grand Glouton ne peut pas entrer dans le bouclier'); } }
      const gy=this.glouGround(B.x,B.z); B.gy=gy; B.y=lerp(B.y,gy,Math.min(1,dt*5));
      if(mv>0){ B.step-=dt*mv; if(B.step<=0){ B.step=1.6; if(far<35) tone(70,40,0.12,'sine',0.05*(1-far/40)); } }
      B.ux=lerp(B.ux,B.x,Math.min(1,dt*0.8)); B.uz=lerp(B.uz,B.z,Math.min(1,dt*0.8)); B.uy=lerp(B.uy,B.y+22,Math.min(1,dt*0.8));
      /* les villageois proches s'enfuient */
      for(const e of this.mobs){ if(e.kind!=='villager'||e.dead||e.eaten||e.beamed) continue; const dx=e.x-B.x, dz=e.z-B.z, d=Math.hypot(dx,dz); if(d<16&&d>0.1){ e.wx=e.x+dx/d*14; e.wz=e.z+dz/d*14; e.wt=Math.max(e.wt||0,2); if(e.sleep&&this.wake) this.wake(e); } } }
    this.glouPose(B,dt,mv); if(B.ph==='dead') B.B.g.position.y=B.y+Math.sin(Math.min(1,B.t/1.1)*Math.PI)*0.6;
    if(B.ph==='drop') B.B.g.position.y=B.y+B.dy; else if(B.ph==='leave'){ B.B.g.position.set(B.x,B.y+B.dy,B.z); B.B.g.rotation.y+=dt*2; }
    V.g.position.set(B.ux,B.uy,B.uz);
    if(B.beam.visible){ const top=B.uy-0.6, bot=B.y+0.1, L=Math.max(1,top-bot); B.beam.scale.set(1,L,1); B.beam.position.set(B.ux,bot+L/2,B.uz); B.beam.material.opacity=0.22+Math.sin(t*12)*0.06; }
    /* ventre : villageois avalés et joueur */
    const mo=this.glouMouth();
    for(const e of B.belly){ if(e.gulp>0){ e.gulp-=dt; const k=1-Math.max(0,e.gulp)/0.35; e.x=lerp(e.gx,mo.x,k); e.y=lerp(e.gyy,mo.y-1,k); e.z=lerp(e.gz,mo.z,k); e.m.scale.setScalar(1-k*0.7); if(e.gulp<=0) e.m.visible=false; }
      else { e.x=B.x; e.z=B.z; e.y=B.y+2; } e.vx=e.vz=0; e.vy=0; e.m.position.set(e.x,e.y,e.z); }
    const E=this.eaten; if(E){ this.frozen=true; P.vx=P.vy=P.vz=0;
      if(E.gulp>0){ E.gulp-=dt; const k=1-Math.max(0,E.gulp)/0.35; P.x=lerp(E.x0,mo.x,k); P.y=lerp(E.y0,mo.y-1,k); P.z=lerp(E.z0,mo.z,k); PA.root.scale.setScalar(1-k*0.7); if(E.gulp<=0){ PA.root.scale.setScalar(0.0001); this.bellyUI(true); } }
      else { P.x=B.x; P.z=B.z; P.y=B.y+1.2; P.inv=Math.max(P.inv||0,0.3); PA.root.scale.setScalar(0.0001); E.t+=dt; if(this.mode==='survival'){ E.hd+=dt; if(E.hd>=1.5){ E.hd=0; this.bellyHit=true; try{ this.hurt(1); } finally{ this.bellyHit=false; } if(!this.eaten) return; } }
        if(E.t>=E.lim) this.spitMe('yuck'); } }
    this.minTick(B,dt);
    this.glouDefend(B,dt);
    this.glouHud(); };
  M.glouLeave=function(){ const B=this.boss; if(!B||!live(B)) return; if(B.me) this.spitMe('yuck',true);
    const tk=S.mc.abtk||(S.mc.abtk=[]), names=[];
    for(const e of B.belly){ const V=e.vil; if(tk.length<30&&V) tk.push([V.x+','+V.z,String(e.name||'Villageois').slice(0,20),Math.max(0,VPROFS.indexOf(e.prof))]); names.push(e.name||'un villageois'); e.dead=true; e.eaten=false; e.beamed=false; }
    B.belly=[]; B.ph='leave'; B.dy=0; B.mins.forEach(m=>{ if(!m.dead){ m.gone=0.01; } }); tone(300,900,0.6,'sine',0.05);
    if(names.length){ banner('👹 Le Grand Glouton repart dans sa soucoupe avec '+names.join(', ')+' dans le ventre ! Libère-les dans le vaisseau-mère (🌀 Téléportation)'); this.dirtySave=true; saveSoon(); }
    else if(hd2(B,P)<120) banner('👹 Le Grand Glouton repart dans sa soucoupe… à la prochaine !'); };
  M.glouEnd=function(quiet){ const B=this.boss; if(!B) return; if(this.eaten) this.spitMe('yuck',true);
    for(const e of B.belly){ e.eaten=false; e.beamed=false; e.m.visible=true; e.m.scale.setScalar(1); }
    this.scene.remove(B.B.g); this.scene.remove(B.V.g); this.scene.remove(B.beam); B.beam.geometry.dispose(); B.beam.material.dispose();
    for(const m of B.mins) this.scene.remove(m.al.g);
    this.boss=null; const p=$('abdPill'); if(p) p.style.display='none'; this.abT=this.abNext?this.abNext():120; };
  /* ---------------- les petits aliens ---------------- */
  M.minTick=function(B,dt){ const t=this.time;
    for(const m of B.mins){ if(m.dead||!m.vis) continue; const al=m.al; m.hit=Math.max(0,m.hit-dt); m.cd-=dt; let wx=0, wz=0, sp=0;
      if(B.ph==='drop'){ const a=m.i/GLOU.MIN*TAU; m.x=B.x+Math.cos(a)*2.6; m.z=B.z+Math.sin(a)*2.6; m.y=B.y+B.dy*0.9; }
      else if(B.ph==='dead'||m.gone>0||B.ph==='leave'||B.ph==='gone'){ m.gone+=dt; const dx=m.x-P.x, dz=m.z-P.z, d=Math.hypot(dx,dz)||1; wx=dx/d; wz=dz/d; sp=6;
        if(m.gone>1.6){ m.dead=true; al.g.visible=false; burst(this.scene,m.x,m.y+0.8,m.z,'#c8f2ff',10,4,true); continue; } }
      else { const dp=hd2(m,P), chase=onFoot(this)&&dp<11&&!this.shieldAt(P.x,P.z);
        if(chase){ const dx=P.x-m.x, dz=P.z-m.z, d=dp||1; if(d>0.9){ wx=dx/d; wz=dz/d; sp=4.6; }
          if(d<1.2&&m.cd<=0){ m.cd=1.6; const k=1/d; if(this.mode==='survival') this.hurt(1,m.x,m.z); else { P.vx=dx*k*5; P.vz=dz*k*5; P.vy=4; P.onGround=false; P.knock=0.2; }
            tone(900,1300,0.07,'triangle',0.04); tone(1000,1400,0.07,'triangle',0.035,0.09); if(!B.said.min){ B.said.min=1; banner('👽 Hihi ! Les petits aliens t\'embêtent : tape-les avec ton épée !'); } } }
        else { const a=m.i/GLOU.MIN*TAU+t*0.3, hx=B.x+Math.cos(a)*4-Math.sin(B.yaw)*2, hz=B.z+Math.sin(a)*4-Math.cos(B.yaw)*2, dx=hx-m.x, dz=hz-m.z, d=Math.hypot(dx,dz); if(d>0.8){ wx=dx/d; wz=dz/d; sp=Math.min(5.5,d*1.5); } } }
      if(sp>0&&B.ph!=='drop'){ m.x+=wx*sp*dt; m.z+=wz*sp*dt; m.yaw=angLerp(m.yaw,Math.atan2(wx,wz),Math.min(1,dt*10)); this.glouBlock(m,0.6); }
      if(B.ph!=='drop'){ const gy=this.glouGround(m.x,m.z); m.ph+=dt*(sp>0?11:4); m.y=lerp(m.y,gy,Math.min(1,dt*10))+(sp>0?Math.abs(Math.sin(m.ph))*0.05:0); }
      al.g.position.set(m.x,m.y+(sp>0?Math.abs(Math.sin(m.ph))*0.35:0),m.z); al.g.rotation.y=m.yaw; al.arms[0].rotation.x=Math.sin(m.ph)*0.8; al.arms[1].rotation.x=-Math.sin(m.ph)*0.8;
      for(const L of al.legs) L.rotation.x=Math.sin(m.ph+(L.position.x>0?0:Math.PI))*0.6*(sp>0?1:0); al.g.visible=!(m.hit>0&&Math.floor(m.hit*40)%2); } };
  /* ---------------- tourelles, tirs, explosions ---------------- */
  M.glouTargets=function(){ const B=this.boss, L=[]; if(!B) return L;
    if(live(B)){ const fx=Math.sin(B.yaw), fz=Math.cos(B.yaw); L.push({x:B.x,y:B.y+2.9,z:B.z,r:1.75,y0:B.y+0.5,y1:B.y+5.9,f:n=>this.glouHurt(n),boss:1}); L.push({x:B.x+fx*1.0,y:B.y+4.7,z:B.z+fz*1.0,r:1.45,f:n=>this.glouHurt(n),boss:1}); }
    for(const m of B.mins) if(!m.dead&&m.vis&&B.ph!=='drop') L.push({x:m.x,y:m.y+0.9,z:m.z,r:0.75,f:n=>this.minHurt(m,n),m});
    return L; };
  M.glouDefend=function(B,dt){ const L=this.glouTargets(); if(!L.length) return;
    for(const d of this.defs||[]){ if(d.dfn!=='turret') continue; let tg=null, td=ADEF.turret.rng; for(const c of L){ if(c===L[1]&&c.boss) continue; const l=Math.hypot(c.x-d.x,c.y-d.y-1,c.z-d.z); if(l<td){ td=l; tg=c; } } if(!tg) continue;
      const dx=tg.x-d.x, dy=tg.y-(d.y+1.05), dz=tg.z-d.z, l=Math.hypot(dx,dy,dz)||1; d.p.head.rotation.y=Math.atan2(dx,dz); d.gcd=(d.gcd||rand(0,0.4))-dt;
      if(d.gcd<=0){ d.gcd=0.45; this.shoot(ALASER,d.x+dx/l*0.9,d.y+1.1+dy/l*0.9,d.z+dz/l*0.9,dx/l,dy/l,dz/l,'a'); if(Math.hypot(P.x-d.x,P.z-d.z)<30) tone(1400,700,0.06,'square',0.02); } }
  };
  /* les tirs le touchent avant de toucher les arbres où il se tient : on regarde un peu en avance sur le trajet */
  const inT=(T,x,y,z)=>T.y0!==undefined?(Math.hypot(x-T.x,z-T.z)<T.r&&y>T.y0&&y<T.y1):((x-T.x)*(x-T.x)+(y-T.y)*(y-T.y)+(z-T.z)*(z-T.z)<T.r*T.r);
  { const upj=M.updProj; M.updProj=function(dt){ const L=this.boss?this.glouTargets():null;
      if(L&&L.length&&this.projs) for(let i=this.projs.length-1;i>=0;i--){ const p=this.projs[i]; if(p.owner==='z') continue; const sp=Math.hypot(p.vx,p.vy,p.vz), len=sp*dt*2.5, n=Math.max(1,Math.ceil(len/0.3));
        let hit=null, hx=0, hy=0, hz=0; for(let k=0;k<=n&&!hit;k++){ const u=len*k/n/Math.max(sp,0.01), x=p.x+p.vx*u, y=p.y+p.vy*u, z=p.z+p.vz*u; for(const T of L) if(inT(T,x,y,z)){ hit=T; hx=x; hy=y; hz=z; break; } }
        if(hit){ this.scene.remove(p.m); this.projs.splice(i,1); burst(this.scene,hx,hy,hz,p.W.expl?'#ffb020':(p.W.col||'#ffffff'),p.W.expl?16:8,4,true); if(p.W.expl) sfx('boom');
          hit.f(Math.round((p.dmg||p.W.dmg||3)*(p.W.expl?1.5:1))); } }
      return upj.apply(this,arguments); }; }
  { const bo=M.boom; M.boom=function(W,x,y,z){ const r=bo.apply(this,arguments); for(const [i,T] of this.glouTargets().entries()){ const d=Math.hypot(T.x-x,T.y-y,T.z-z)-T.r; if(d<4.5&&!(T.boss&&i===1)) T.f(Math.max(1,Math.round(W.dmg*(1-Math.max(0,d)/6)))); } return r; }; }
  /* ---------------- corps à corps, combattants, visée auto ---------------- */
  const proxy=T=>({kind:'zombie',proxy:T,x:T.x,y:T.y-(T.m?0.9:1.3),z:T.z,hp:99,dead:false});
  { const pm=M.pickMob; M.pickMob=function(d){ const b=pm.apply(this,arguments); if(!this.boss) return b; let best=b;
      for(const T of this.glouTargets()){ const cx=T.x-cam.px, cy=T.y-cam.py, cz=T.z-cam.pz, t=cx*d[0]+cy*d[1]+cz*d[2]; if(t<0) continue;
        if(Math.hypot(cx-d[0]*t,cy-d[1]*t,cz-d[2]*t)<T.r+0.2&&Math.hypot(T.x-P.x,T.z-P.z)-T.r<4.5&&(!best||t<best.t)) best={m:proxy(T),t}; }
      return best; }; }
  M.glouMelee=function(T,n){ if(this.atkCd>0) return; this.atkCd=0.35; PA.swing=0.28; sfx('swing'); burst(this.scene,T.x,T.y,T.z,'#ffffff',5,3); T.f(n); };
  { const hm=M.hitMob; M.hitMob=function(e){ if(e&&e.proxy){ this.glouMelee(e.proxy,S.mc.mods.monsters?10:4); return; } return hm.apply(this,arguments); }; }
  { const dm=M.dmgMob; M.dmgMob=function(e,n){ if(e&&e.proxy){ e.proxy.f(e.proxy.boss?Math.max(1,Math.round(n*0.6)):n); return true; } return dm.apply(this,arguments); }; }
  { const oa=M.onAction; M.onAction=function(){ const B=this.boss; if(B&&!this.ride&&!this.eaten){ let best=null, bd=1e9;
        for(const T of this.glouTargets()){ const d=Math.hypot(T.x-P.x,T.z-P.z)-T.r; if(d<2.6&&Math.abs(T.y-P.y-1)<3.5&&d<bd){ bd=d; best=T; } }
        let mob=1e9; for(const e of this.mobs){ const d=Math.hypot(e.x-P.x,e.z-P.z); if(d<mob&&Math.abs(e.y-P.y)<2) mob=d; }
        if(best&&bd<mob){ P.yaw=Math.atan2(best.x-P.x,best.z-P.z); this.glouMelee(best,S.mc.mods.monsters?10:4); return; } }
      return oa.apply(this,arguments); }; }
  { const sl=M.slash; M.slash=function(W){ let hit=sl.apply(this,arguments); if(!this.boss) return hit; const fx=Math.sin(P.yaw), fz=Math.cos(P.yaw);
      for(const [i,T] of this.glouTargets().entries()){ if(T.boss&&i===1) continue; const dx=T.x-P.x, dz=T.z-P.z, d=Math.hypot(dx,dz);
        if(d-T.r<W.melee&&Math.abs(T.y-P.y-1)<3.5&&(d<T.r+1||(dx*fx+dz*fz)/d>0.2)){ T.f(W.dmg); hit++; } } return hit; }; }
  { const ua=M.updAllies; M.updAllies=function(dt){ const B=this.boss; if(!B||!this.allies||!this.allies.length) return ua.apply(this,arguments);
      const px=this.glouTargets().filter((T,i)=>!(T.boss&&i===1)).map(proxy); if(!px.length) return ua.apply(this,arguments);
      const n0=this.mobs.length; for(const q of px) this.mobs.push(q); try{ return ua.apply(this,arguments); } finally{ this.mobs.splice(n0,px.length); } }; }
  { const at=M.aimTarget; M.aimTarget=function(ox,oy,oz,fx,fy,fz,maxD,cosMin){ const b=at.apply(this,arguments), B=this.boss; if(!live(B)) return b;
      const dx=B.x-ox, dy=B.y+3-oy, dz=B.z-oz, l=Math.hypot(dx,dy,dz); if(l<1||l>Math.max(maxD,60)) return b; const c=(dx*fx+dy*fy+dz*fz)/l; if(c<Math.min(cosMin,0.75)) return b;
      if(b&&Math.hypot(b.x-ox,b.y-oy,b.z-oz)<l*0.6) return b; return {x:B.x,y:B.y+3,z:B.z}; }; }
  { const fi=M.fire; M.fire=function(sx,sy){ const B=this.boss, id=this.hot[this.sel], W=MWPN[id];
      if(B&&W&&!W.melee&&S.ez.aim!==false&&!this.eaten&&this.canUse(id)&&this.wcd<=0){ const d=sx===undefined?this.screenDir(innerWidth/2,innerHeight/2):this.screenDir(sx,sy);
        const ox=P.x+Math.sin(P.yaw)*0.5, oy=P.y+1.35, oz=P.z+Math.cos(P.yaw)*0.5; let best=null, bs=0.8;
        for(const T of this.glouTargets()){ const dx=T.x-ox, dy=T.y-oy, dz=T.z-oz, l=Math.hypot(dx,dy,dz); if(l<1||l>70) continue; const c=(dx*d[0]+dy*d[1]+dz*d[2])/l; if(c>bs){ bs=c; best=T; } }
        if(best){ let dx=best.x-ox, dy=best.y-oy, dz=best.z-oz; const l=Math.hypot(dx,dy,dz); this.wcd=W.cd; PA.swing=0.28; if(W.grav) dy+=l*l*W.grav/(2*W.spd*W.spd); const l2=Math.hypot(dx,dy,dz);
          this.shoot(W,ox,oy,oz,dx/l2,dy/l2,dz/l2,'p'); sfx(W.k==='bazooka'?'boom':W.k==='bow'?'swing':'pew'); return true; } }
      return fi.apply(this,arguments); }; }
  /* ---------------- HUD ---------------- */
  M.glouHud=function(){ const b=$('abdPill'), B=this.boss; if(!b) return; if(!live(B)||this.eaten||this.panel){ if(b.style.display!=='none') b.style.display='none'; return; }
    const dx=B.x-P.x, dz=B.z-P.z, d=Math.hypot(dx,dz), a=Math.atan2(dx,dz)-Math.atan2(cam.fx,cam.fz), hp=Math.max(0,Math.min(5,Math.ceil(B.hp/GLOU.HP*5)));
    b.style.display=''; const t='👹 Grand Glouton · '+Math.round(d)+' m · '+'💚'.repeat(hp)+(B.belly.length?' · 🍽️ '+B.belly.length:''), U=this.abUI; if(U&&b._t!==t){ b._t=t; U.tx.textContent=t; } if(U) U.ar.style.transform='rotate('+(-a)+'rad)'; };
  /* ---------------- branchements ---------------- */
  { const rs=M.raidStart; M.raidStart=function(force){ if(this.boss) return false; if(!force&&Math.random()<(abm()==='often'?0.35:0.25)&&this.glouStart()) return true; return rs.apply(this,arguments); }; }
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.glouTick(dt); }catch(e){ console.warn(e); } return r; }; }
  /* dans le ventre, rien d'autre ne peut te faire mal (monstres, explosions, bêtes de la mer) */
  { const hu=M.hurt; M.hurt=function(){ if(this.eaten&&!this.bellyHit) return; return hu.apply(this,arguments); }; }
  { const di=M.die; M.die=function(){ if(this.eaten) this.spitMe('ko',true); return di.apply(this,arguments); }; }
  { const se=M.shipEnter; M.shipEnter=function(){ if(this.eaten) return; return se.apply(this,arguments); }; }
  { const op=M.openPanel; M.openPanel=function(kind){ const r=op.apply(this,arguments); if(kind!=='settings') return r; const p=$('mcPanel'), body=p&&p.children&&p.children[1]; if(!body) return r;
      const q=el('p'); q.textContent='👹 Le Grand Glouton, chef des monstres, vient parfois à la place d\'une soucoupe : il peut te manger (chatouille-le pour qu\'il te recrache !). Vaincu : '+(S.mc.abb||0)+' fois.'; body.appendChild(q);
      const b=el('button','newWorld'); b.textContent='👹 Faire venir le Grand Glouton'; b.addEventListener('click',()=>{ this.closePanel(); this.glouStart(true); }); body.appendChild(b); return r; }; }
  { const st=M.start; M.start=function(){ this.boss=null; this.eaten=null; const r=st.apply(this,arguments); const hud=$('hud');
      let b=$('eatBelly'); if(!b){ b=el('div','eat-belly'); b.id='eatBelly'; hud.appendChild(b); }
      b.innerHTML=''; for(let i=0;i<4;i++){ const f=el('i','eb-fold'); f.style.top=(14+i*22)+'%'; b.appendChild(f); }
      ['🥾','🧦','🍕','🧸','🍔'].forEach((s,i)=>{ const f=el('span','eb-junk'); f.textContent=s; f.style.left=(8+i*19)+'%'; f.style.animationDelay=(-i*1.3)+'s'; b.appendChild(f); });
      for(let i=0;i<7;i++){ const u=el('span','eb-bub'); const s=14+(i*7)%22; u.style.width=u.style.height=s+'px'; u.style.left=(6+i*13)+'%'; u.style.animationDelay=(-i*0.55)+'s'; u.style.animationDuration=(2.6+(i%3)*0.7)+'s'; b.appendChild(u); }
      const tt=el('div','eb-t'); tt.textContent='😱 GLOUP ! Tu es dans le ventre du Grand Glouton !'; b.appendChild(tt);
      const st2=el('div','eb-s'); st2.textContent='Chatouille-le pour qu\'il te recrache !'; b.appendChild(st2);
      const bt=el('button','ia eb-btn'); bt.id='eatTick'; const lab=el('span',''), bb=el('b',''), bar=el('i',''); lab.textContent='🤭 Chatouille-le !'; bb.appendChild(bar); bt.appendChild(lab); bt.appendChild(bb); b.appendChild(bt);
      bt.addEventListener('pointerdown',ev=>{ ev.preventDefault(); ev.stopPropagation(); const g=mcG(); if(g&&g.bellyTap) g.bellyTap(); });
      this.ebUI={bar}; b.style.display='none'; return r; }; }
  { const s0=M.stop; M.stop=function(){ if(this.eaten){ this.eaten=null; this.frozen=false; PA.root.visible=true; PA.root.scale.setScalar(1); } if(this.boss) this.glouEnd(true); this.bellyUI(false); return s0.apply(this,arguments); }; }
}
