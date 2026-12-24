/* =========================================================
   46. Coupe des Tirs ⚽ (jeu n° 16) : tirs au but contre des équipes
       de créatures inventées. On glisse le doigt du ballon vers le but
       (la fin du geste = l'endroit visé, un geste courbé = un effet),
       puis on devient gardien : on touche l'anneau pour plonger.
       Coupe de 4 matchs (S.foot.r = tour en cours) ou « Tirs en folie »
       (3 ratés et c'est fini, record S.foot.serie).
       mkCrea() fabrique les créatures (aussi clientes de la pizzeria).
   ========================================================= */
/* créature rigolote, visage vers +z ; o : c couleur, c2 ventre, w/h largeur/hauteur, eyes 1-3, ex cornes|oreilles|antennes|pics|feuille|crete, gl gants */
function mkCrea(o){
  const g=new THREE.Group(), b=new THREE.Group(), st=new THREE.Group(); g.add(b); b.add(st);
  const w=o.w||1, h=o.h||1.2, a=0.62*w, H=0.62*h, d=0.56*w, m=lam(o.c), ink=lam('#1d1846'), wh=lam('#ffffff'), k2=lam(o.c2||'#fff3d6');
  const zOn=(x,y)=>d*Math.sqrt(Math.max(0.05,1-(x/a)*(x/a)-((y-H)/H)*((y-H)/H))), add=(geo,mat,x,y,z,sx,sy,sz)=>{ const q=mk(geo,mat); q.position.set(x,y,z); q.scale.set(sx,sy||sx,sz||sx); st.add(q); return q; };
  add(sph(0.62),m,0,H,0,w,h,0.9*w);
  add(sph(0.5),k2,0,H*0.72,d*0.3,w*0.86,h*0.72,0.92*w);
  const n=o.eyes||2, r=n===1?0.23:n===2?0.16:0.125, ey=H*1.36;
  for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*r*2.25, y=ey+(n===3&&i===1?0.08:0), z=zOn(x,y);
    add(sph(0.2),wh,x,y,z-r*0.25,r/0.2); add(sph(0.2),ink,x*0.94,y-0.01,z+r*0.42,r*0.55/0.2); add(sph(0.2),wh,x*0.94+r*0.16,y+r*0.2,z+r*0.86,r*0.17/0.2); }
  const my=H*0.98, mz=zOn(0,my); add(sph(0.2),ink,0,my,mz+0.02,0.95*w,0.42,0.35);
  for(const s of [-1,1]) add(boxS(0.08,0.09,0.05),wh,s*0.075,my+0.045,mz+0.075,1);
  for(const s of [-1,1]) add(sph(0.2),m,s*a*0.5,0.09,d*0.25,0.95,0.55,1.25);
  if(o.ex==='cornes') for(const s of [-1,1]) add(cone(0.12,0.4,10),lam('#fff1c9'),s*a*0.55,H*1.95,0,1).rotation.z=-s*0.42;
  else if(o.ex==='oreilles') for(const s of [-1,1]) add(cone(0.2,0.55,10),m,s*a*0.6,H*1.98,0,1).rotation.z=-s*0.3;
  else if(o.ex==='antennes') for(const s of [-1,1]){ add(cyl(0.03,0.03,0.4,6),ink,s*0.2,H*2.12,0,1).rotation.z=-s*0.25; add(sph(0.2),lam('#ff4f8b'),s*0.26,H*2.12+0.24,0,0.5); }
  else if(o.ex==='pics') for(let i=-2;i<=2;i++) add(cone(0.12,0.32,6),k2,i*a*0.36,H*(2.0-Math.abs(i)*0.1),-0.05,1).rotation.z=-i*0.28;
  else if(o.ex==='feuille'){ add(cyl(0.03,0.04,0.22,6),lam('#2f9a44'),0,H*2.05,0,1); for(const s of [-1,1]){ const q=add(sph(0.2),lam('#3fc95a'),s*0.17,H*2.05+0.13,0,1,0.3,0.6); q.rotation.z=s*0.5; } }
  else if(o.ex==='crete') for(let i=0;i<4;i++) add(sph(0.2),lam(o.c3||'#ff4f8b'),0,H*(2.02-i*0.05),0.18-i*0.17,0.7-Math.abs(i-1)*0.1,1,0.7);
  staticMerge(st);
  const arms=[]; for(const s of [1,-1]){ const p=new THREE.Group(); p.position.set(s*a*0.92,H*1.05,0); const q=mk(cyl(0.085,0.075,0.42,10),m); q.position.y=-0.18; const gl=mk(sph(0.2),o.gl?lam(o.gl):m); gl.position.y=-0.42; gl.scale.setScalar(o.gl?1.05:0.6); p.add(q,gl); p.rotation.z=s*0.5; b.add(p); arms.push(p); }
  return {g,b,arms,H:H*2,t:Math.random()*6};
}
const FT={GZ:11, GW:3.5, GH:2.55,
  RN:['Huitième de finale','Quart de finale','Demi-finale','Finale'],
  TEAMS:[
    {n:'Les Gloupis',  ic:'🟢',o:{c:'#5fd068',c2:'#eaffd0',ex:'antennes',eyes:2,gl:'#ff8a3d'}},
    {n:'Les Étincelles',ic:'🟡',o:{c:'#ffc933',c2:'#fff6cf',ex:'oreilles',eyes:2,h:1.3,gl:'#4f7bff'}},
    {n:'Les Rocailles',ic:'🪨',o:{c:'#8f9ab5',c2:'#d9e0ee',ex:'pics',eyes:1,w:1.22,gl:'#ff4f8b'}},
    {n:'Les Comètes',  ic:'🟣',o:{c:'#9b5de5',c2:'#ecd9ff',ex:'cornes',eyes:3,h:1.35,gl:'#2ee6c5'}}],
  /* par tour : chance de lire le tir, réaction, vitesse du gardien ; durée du tir adverse, moment où l'anneau apparaît */
  LV:[{rd:0.22,re:0.34,v:4.4,T:1.5,sh:0},{rd:0.38,re:0.28,v:5.2,T:1.3,sh:0.08},{rd:0.46,re:0.25,v:5.8,T:1.15,sh:0.18},{rd:0.53,re:0.23,v:6.2,T:1.02,sh:0.28}]};
let FT_AUTO=null;   /* « Match suivant » relance sans repasser par le menu */
function footS(){ const d=S.foot&&typeof S.foot==='object'?S.foot:{}, n=(k,m)=>Number.isFinite(d[k])?Math.max(0,Math.min(m,Math.floor(d[k]))):0;
  return S.foot={r:n('r',3),cups:n('cups',9999),serie:n('serie',9999),goals:n('goals',1e6),saves:n('saves',1e6)}; }
function crowdRoar(v,d){ if(!AC||!S.sound) return; try{ const t=AC.currentTime, s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=engNoise(); s.loop=true; f.type='bandpass'; f.frequency.setValueAtTime(700,t); f.frequency.linearRampToValueAtTime(1150,t+0.4); f.Q.value=0.7;
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v,t+0.18); g.gain.exponentialRampToValueAtTime(0.0008,t+d); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t+d+0.05); }catch(e){} }
function whistle(){ tone(2300,2250,0.16,'square',0.02); tone(2300,2200,0.34,'square',0.022,0.2); }
/* point visé sur le plan z=z0 quand on touche l'écran en (px,py) */
const _ftV=new THREE.Vector3();
function planeAt(px,py,z0){ _ftV.set(px/innerWidth*2-1,1-py/innerHeight*2,0.5).unproject(camera); const c=camera.position, dz=_ftV.z-c.z, k=(z0-c.z)/dz; return k>0&&Number.isFinite(k)?{x:c.x+(_ftV.x-c.x)*k,y:c.y+(_ftV.y-c.y)*k}:null; }
GAMES.foot={
  hint:'Souris : glisse du ballon vers le but · Gardien : clique sur l\'anneau',
  hudHTML:'<div class="pill" id="ftR">🏆 Coupe</div><div class="pill">🪙 <b id="ftC">0</b></div>',
  far:460, bloom:0.45, bloomTh:0.8, noAutoCam:true, introS:'Glisse le doigt du ballon vers le but !',
  tutoReady(){ return this.ph==='aim'; },
  start(){
    ftCup(); const F=footS(); this.frozen=true; this.hot=0; this.lv=F.r; this.mode=null; this.ph='menu'; this.pt=0; this.me=[]; this.op=[]; this.miss=0; this.pts=0; this.goals=0; this.saves=0; this.stars=0; this.cheer=0; this.view=0; this.dr=null; this.t=0; this.stt=0;
    if(PA&&PA.tag) PA.tag.visible=false;   /* le pseudo cacherait le but */
    this.stade(); this.ballInit(); this.setTeam(); this.placeShoot(); P.yaw=Math.PI;
    gxSet('<div class="ftBoard" id="ftBoard"></div><div class="twPop ftPop" id="ftPop"></div><div class="twTip" id="ftTip"></div><div class="ftFade" id="ftFade"></div>');
    if(FT_AUTO){ const m=FT_AUTO; FT_AUTO=null; this.go(m); } else this.menu();
  },
  menu(){
    const F=S.foot, T=FT.TEAMS[F.r];
    openChoice({title:'⚽ Coupe des Tirs',close:false,items:[
      {ic:'🏆',t:F.r?'Continuer la coupe':'Jouer la coupe',d:FT.RN[F.r]+' contre '+T.n+(F.cups?' · '+F.cups+' coupe'+(F.cups>1?'s':'')+' gagnée'+(F.cups>1?'s':''):''),bg:'linear-gradient(140deg,#ffb020,#ff5d5d)',cb:()=>this.go('coupe')},
      {ic:FT.C.ic,t:FT.C.n,d:'⭐ '+nivStars('ft')+'/'+FT_CUPS.length*3+' · touche pour changer de coupe',bg:FT.C.bg,cb:()=>ftMenu(this)},
      {ic:'🔥',t:'Tirs en folie',d:'Marque le plus possible : 3 ratés et c\'est fini !'+(F.serie?' Record : '+F.serie:''),bg:'linear-gradient(140deg,#4f7bff,#b06bff)',cb:()=>this.go('serie')}]});
  },
  go(m){ this.mode=m; this.lv=m==='serie'?0:S.foot.r; this.setTeam(); this.night(); const T=FT.TEAMS[this.lv]; whistle(); crowdRoar(0.05,1.6); this.cheer=1;
    banner(m==='serie'?'🔥 3 ratés et c\'est fini !':'Toi contre '+T.n+' !'); this.toAim(); },
  /* ---------- le stade ---------- */
  stade(){
    const sc=this.scene; setupScene(sc,'#7cc8ff','#d8f1ff',70,190);
    const sun=sc.userData.sun, s=sun.shadow.camera; s.left=-13; s.right=13; s.top=16; s.bottom=-16; s.updateProjectionMatrix&&s.updateProjectionMatrix(); sun.shadow.mapSize.set(1024,1024);
    const c=makeCanvas(64,256), g=c.getContext('2d'); for(let i=0;i<8;i++){ g.fillStyle=i%2?FT.C.g1:FT.C.g2; g.fillRect(0,i*32,64,32); } for(let i=0;i<500;i++){ g.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,60,0,.07)'; g.fillRect(Math.random()*64,Math.random()*256,2,3); }
    const tx=new THREE.CanvasTexture(c); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.repeat.set(14,4); tx.anisotropy=8; tx.isOwn=true;
    const gm=new THREE.MeshLambertMaterial({map:tx}); gm.userData.own=true; const gr=new THREE.Mesh(new THREE.PlaneGeometry(90,74),gm); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.z=-3; gr.receiveShadow=true; sc.add(gr);
    const L=new THREE.Group(), wl=lam('#ffffff'), ln=(x,z,w,d)=>{ const m=mk(boxS(w,0.02,d),wl,false); m.position.set(x,0.012,z); L.add(m); };
    ln(0,-FT.GZ,40,0.12); ln(-8,-3,0.12,16); ln(8,-3,0.12,16); ln(0,5,16.12,0.12); ln(-5,-8.5,0.12,5); ln(5,-8.5,0.12,5); ln(0,-6,10.12,0.12); ln(0,14,40,0.12);
    const sp=mk(cyl(0.16,0.16,0.02,18),wl,false); sp.position.y=0.014; L.add(sp); sc.add(staticMerge(L));
    /* but et filet */
    const goal=new THREE.Group(), post=lam('#ffffff'); goal.position.z=-FT.GZ; sc.add(goal);
    for(const x of [-1,1]){ const p=mk(cyl(0.09,0.09,FT.GH+0.09,14),post); p.position.set(x*(FT.GW+0.09),(FT.GH+0.09)/2,0); goal.add(p); const b=mk(cyl(0.05,0.05,FT.GH*1.05,8),post); b.position.set(x*(FT.GW+0.05),FT.GH*0.5,-0.85); b.rotation.x=-0.62; goal.add(b); }
    const br=mk(cyl(0.09,0.09,FT.GW*2+0.36,14),post); br.rotation.z=Math.PI/2; br.position.y=FT.GH+0.09; goal.add(br);
    const nc=makeCanvas(64,64), ng=nc.getContext('2d'); ng.strokeStyle='rgba(255,255,255,.95)'; ng.lineWidth=3; for(let i=0;i<=64;i+=16){ ng.beginPath(); ng.moveTo(i,0); ng.lineTo(i,64); ng.moveTo(0,i); ng.lineTo(64,i); ng.stroke(); }
    const net=new THREE.Group(), nt=(w,h,rx,ry,x,y,z)=>{ const t=new THREE.CanvasTexture(nc); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(w*1.1,h*1.1); t.isOwn=true; const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.62,side:THREE.DoubleSide,depthWrite:false}); m.userData.own=true;
      const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m); p.geometry.userData.own=true; p.rotation.set(rx,ry,0); p.position.set(x,y,z); net.add(p); };
    nt(FT.GW*2,FT.GH,0,0,0,FT.GH/2,-1.5); nt(FT.GW*2,1.5,-Math.PI/2,0,0,FT.GH,-0.75); nt(1.5,FT.GH,0,Math.PI/2,-FT.GW,FT.GH/2,-0.75); nt(1.5,FT.GH,0,Math.PI/2,FT.GW,FT.GH/2,-0.75); goal.add(net); this.net=net; this.netB=0;
    /* tribunes : 4 côtés, gradins fusionnés */
    const tr=new THREE.Group(), cols=FT.C.tr, N=[[0,-31,0],[0,27,Math.PI],[-24,-3,Math.PI/2],[24,-3,-Math.PI/2]];
    for(const [x,z,a] of N) for(let i=0;i<6;i++){ const m=mk(boxS(56,1.1,1.7),lam(cols[i%2]),false), r=i*1.7, sn=Math.sin(a), cs=Math.cos(a); m.position.set(x-sn*r,1.2+i*1.1,z-cs*r); m.rotation.y=a; tr.add(m); }
    for(const [x,z,a] of N){ const m=mk(boxS(56,1.15,0.25),lam('#23306b'),false), sn=Math.sin(a), cs=Math.cos(a); m.position.set(x+sn*1.1,0.57,z+cs*1.1); m.rotation.y=a; tr.add(m); }
    for(const [x,z] of [[-21,-29],[21,-29],[-21,25],[21,25]]){ const m=mk(cyl(0.3,0.4,17,10),lam('#c8d0e4'),false); m.position.set(x,8.5,z); tr.add(m); const k=mk(boxS(5,2.6,0.5),lam('#39426b'),false); k.position.set(x,17.5,z); k.lookAt(0,2,-3); tr.add(k); }
    sc.add(staticMerge(tr));
    this.lampM=new THREE.MeshBasicMaterial({color:'#f2f4ff'}); this.lampM.userData.own=true; const lp=new THREE.Group();
    for(const [x,z] of [[-21,-29],[21,-29],[-21,25],[21,25]]) for(let i=0;i<8;i++){ const q=new THREE.Group(); q.position.set(x,17.5,z); q.lookAt(0,2,-3); const m=new THREE.Mesh(sph(0.42),this.lampM); m.position.set((i%4-1.5)*1.15,i<4?0.6:-0.6,0.35); q.add(m); lp.add(q); }
    sc.add(staticMerge(lp));
    /* panneaux autour du terrain */
    const W=['⚽ ALLEZ !','🏆 COUPE DES TIRS','🎉 BUUUT !','⭐ BLOCS MAHÉ'], pc=['#ff4f8b','#3ad17a','#ff8a1f','#7b4ff0'];
    const bk=new THREE.Group();   /* panneaux derrière le but : cachés quand on est gardien (la caméra est juste derrière) */
    W.forEach((t,i)=>{ const pcv=makeCanvas(512,96), q=pcv.getContext('2d'); q.fillStyle=pc[i]; q.fillRect(0,0,512,96); q.fillStyle='#fff'; q.font='800 56px "Baloo 2",system-ui,sans-serif'; q.textAlign='center'; q.textBaseline='middle'; q.fillText(t,256,52); const tt=new THREE.CanvasTexture(pcv); tt.isOwn=true;
      const m=new THREE.MeshLambertMaterial({map:tt}); m.userData.own=true; for(const [z,ry] of [[-18.4,0],[17.2,Math.PI]]){ const p=new THREE.Mesh(boxS(6,1.15,0.2),m); p.position.set((i-1.5)*6.2*(ry?-1:1),0.6,z); p.rotation.y=ry; if(ry) sc.add(p); else bk.add(p); } }); sc.add(bk); this.boards=bk;
    /* public : 4 groupes qui sautent à tour de rôle */
    this.fans=[]; const m4=new THREE.Matrix4(), col=new THREE.Color(), pal=['#ff4f8b','#ffd23f','#3ad17a','#ffffff','#ff8a1f','#2ec4b6','#b06bff'], sk=['#ffe0bd','#f1c27d','#c68642','#8d5524'], spots=[];
    for(const [x,z,a] of N) for(let i=0;i<6;i++) for(let k=0;k<(a&&a!==Math.PI?22:30);k++){ const r=i*1.7-0.1, u=(k-(a&&a!==Math.PI?10.5:14.5))*1.35+(Math.random()-0.5)*0.5, sn=Math.sin(a), cs=Math.cos(a); if(Math.random()<0.86) spots.push([x-sn*r+cs*u,1.75+i*1.1,z-cs*r-sn*u]); }
    for(let f=0;f<4;f++){ const mine=spots.filter((_,i)=>i%4===f), gp=new THREE.Group(), bd=new THREE.InstancedMesh(cyl(0.3,0.36,0.8,8),lam('#fefefe'),mine.length), hd=new THREE.InstancedMesh(sph(0.27),lam('#fffffe'),mine.length);
      mine.forEach((p,i)=>{ m4.makeTranslation(p[0],p[1]+0.35,p[2]); bd.setMatrixAt(i,m4); bd.setColorAt(i,col.set(pal[Math.floor(Math.random()*pal.length)])); m4.makeTranslation(p[0],p[1]+0.98,p[2]); hd.setMatrixAt(i,m4); hd.setColorAt(i,col.set(sk[Math.floor(Math.random()*sk.length)])); });
      bd.frustumCulled=hd.frustumCulled=false; gp.add(bd,hd); sc.add(gp); this.fans.push(gp); }
    /* cible étoile */
    const sm=new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:0.95,side:THREE.DoubleSide,depthWrite:false}); sm.userData.own=true; const sg=new THREE.RingGeometry(0.4,0.52,30); sg.userData.own=true; this.star=new THREE.Mesh(sg,sm); this.star.position.z=-FT.GZ+0.15; sc.add(this.star);
    const s2=new THREE.Mesh(oct(0.2),sm); this.star.add(s2);
    /* anneau du gardien : grand au début, se referme quand le ballon arrive */
    const am=new THREE.MeshBasicMaterial({color:'#ff3d6e',transparent:true,opacity:0.95,side:THREE.DoubleSide,depthTest:false}); am.userData.own=true; const ag=new THREE.RingGeometry(0.86,1,40); ag.userData.own=true; this.ring=new THREE.Group(); const r1=new THREE.Mesh(ag,am), r2=new THREE.Mesh(ag,am); r2.scale.setScalar(0.45); r1.renderOrder=r2.renderOrder=12; this.ring.add(r1,r2); this.ring.visible=false; this.ring.position.z=-FT.GZ-0.1; sc.add(this.ring);
    /* pointillés de visée */
    const dm=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.85}); dm.userData.own=true; this.dots=[]; for(let i=0;i<12;i++){ const d=new THREE.Mesh(sph(0.1),dm); d.visible=false; sc.add(d); this.dots.push(d); }
  },
  /* le ciel suit le tour : matin, midi, coucher de soleil, nuit */
  night(){
    const L=(FT.C.sky||[{top:'#3aa0f5',mid:'#7cc8ff',bot:'#dff3ff',h:['#ffffff','#7fae6a',0.68],s:['#fff3d6',0.82]},{top:'#2f8fe8',mid:'#8bd0ff',bot:'#fff0d0',h:['#ffffff','#86a864',0.66],s:['#ffe9b8',0.86]},{top:'#5a3fa8',mid:'#ff8a6b',bot:'#ffd3a0',h:['#ffd9c0','#6b5a7a',0.62],s:['#ffb27a',0.8]},{top:'#0a0d2e',mid:'#1b2160',bot:'#3a3f8a',h:['#c3ccff','#2a3560',0.66],s:['#eaf0ff',0.72]}])[this.lv];
    if(this.skyDome) this.scene.remove(this.skyDome);
    addSky(this,{top:L.top,mid:L.mid,bot:L.bot,stars:L.st===undefined?(this.lv===3?500:0):L.st,nebula:L.nb,seed:5,near:80,far:230}); setLights(this,{hemi:L.h,sun:L.s,dir:[9,24,11]}); this.lampM.color.set(this.lv>=2?'#fffbe0':'#dfe5f5'); this.bloom=this.lv===3?0.6:0.42;
  },
  setTeam(){ const T=FT.TEAMS[this.lv]; if(this.kp){ this.scene.remove(this.kp.g); this.scene.remove(this.sh.g); disposeScene(this.kp.g); disposeScene(this.sh.g); }
    this.kp=mkCrea(Object.assign({},T.o,{h:(T.o.h||1.2)*1.22})); this.kp.g.scale.setScalar(1.12); this.sh=mkCrea(Object.assign({},T.o,{gl:null})); this.sh.g.rotation.y=Math.PI; this.scene.add(this.kp.g,this.sh.g); this.kx=0; this.ky=0; },
  ballInit(){
    const c=makeCanvas(128,64), g=c.getContext('2d'); g.fillStyle='#ffffff'; g.fillRect(0,0,128,64); g.fillStyle='#2b2650'; for(const [x,y] of [[16,18],[48,18],[80,18],[112,18],[0,42],[32,42],[64,42],[96,42],[128,42]]){ g.beginPath(); for(let i=0;i<5;i++) g.lineTo(x+Math.cos(i*1.2566-1.57)*7.5,y+Math.sin(i*1.2566-1.57)*7); g.fill(); }
    const t=new THREE.CanvasTexture(c); t.isOwn=true; const m=new THREE.MeshLambertMaterial({map:t}); m.userData.own=true; this.ball=mk(sph(0.24),m); this.scene.add(this.ball); this.b={m:'rest',x:0,y:0.24,z:0};
    const tm=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.35,depthWrite:false}); tm.userData.own=true; this.trail=[]; for(let i=0;i<9;i++){ const q=new THREE.Mesh(sph(0.2),tm); q.visible=false; this.scene.add(q); this.trail.push({m:q,x:0,y:0,z:0}); }
  },
  /* ---------- déroulement ---------- */
  fade(fn){ const f=$('ftFade'); if(f){ f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); } this.fadeT=0.2; this.fadeFn=fn; },
  tip(t){ const e=$('ftTip'); if(e){ e.textContent=t||''; e.classList.toggle('off',!t); } },
  pop(t){ const e=$('ftPop'); if(!e) return; e.textContent=t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  placeShoot(){ this.view=0; this.boards.visible=true; Object.assign(P,{x:-0.85,y:0,z:1.75,vx:0,vy:0,vz:0,onGround:true}); P.yaw=Math.PI-0.35; if(PA) PA.body.rotation.set(0,0,0); this.b={m:'rest',x:0,y:0.24,z:0}; this.kx=0; this.ky=0; this.kd=null; this.sh.g.position.set(4.6,0,4); this.ring.visible=false; for(const q of this.trail) q.m.visible=false; },
  placeKeep(){ this.view=1; this.boards.visible=false; Object.assign(P,{x:0,y:0,z:-FT.GZ+0.3,vx:0,vy:0,vz:0,onGround:true}); P.yaw=0; if(PA) PA.body.rotation.set(0,0,0); this.b={m:'rest',x:0,y:0.24,z:0}; this.sh.g.position.set(0.5,0,2.6); this.kd=null; this.star.visible=false; for(const q of this.trail) q.m.visible=false; },
  toAim(){ this.placeShoot(); this.ph='aim'; this.pt=0; this.mur(); const sd=Math.random()<0.5?-1:1; this.star.visible=true; this.star.position.x=sd*rand(1.7,2.85); this.star.position.y=rand(0.75,1.95); this.sx=this.star.position.x; this.tip(this.hot>=2?'🔥 SUPER TIR : personne ne peut l\'arrêter !':this.wall?'🧱 Un mur ! Tire haut ou avec un effet':'👆 Glisse du ballon vers le but'); if(this.mode==='serie') this.lv=Math.min(3,Math.floor(this.goals/5)); },
  toKeep(){ this.placeKeep(); this.ph='kready'; this.pt=0; this.tip('🧤 Touche l\'anneau rouge pour plonger !'); },
  /* tir du joueur : (tx,ty) dans le but, cv effet (-1..1), pw puissance (0..1) */
  shoot(tx,ty,cv,pw){
    if(this.ph!=='aim') return; const W=FT.GW, H=FT.GH, help=S.ez.aim!==false;
    if(help){ if(Math.abs(tx)>W-0.28&&Math.abs(tx)<W+1.1) tx=Math.sign(tx)*(W-0.32); if(ty>H-0.28&&ty<H+0.9) ty=H-0.34; } else { const e=0.45*Math.max(0,pw-0.7); tx+=rand(-e,e); ty+=rand(-e,e); }
    ty=Math.max(0.24,ty); const L=FT.LV[this.lv], T=lerp(1.0,0.62,pw);
    let rd=L.rd-Math.min(0.2,Math.abs(cv)*0.25)-(help?0.08:0), ok=Math.random()<rd, gx=ok?tx:(Math.random()<0.7?-Math.sign(tx||1)*rand(0.8,2.6):0), reach=L.v*Math.max(0.05,T-L.re);
    const sup=this.hot>=2; if(sup){ this.hot=0; gx=-Math.sign(tx||1)*2; reach=2; ok=false; banner('🔥 SUPER TIR !'); sfx('win'); }
    this.kd={x:clamp(gx,-reach,reach),y:ok?clamp(ty-0.55,0,1.15):rand(0,0.7),at:L.re};
    this.b={m:'run',sup,tx,ty,cv:clamp(cv,-1,1),T,t:-0.24,x:0,y:0.24,z:0}; this.ph='shot'; this.pt=0; this.tip(''); for(const d of this.dots) d.visible=false;
  },
  path(b,p){ const z=lerp(0,-FT.GZ,p), k=Math.sin(Math.PI*p); return [lerp(0,b.tx,p)+k*(b.cv||0)*2.3,lerp(0.24,b.ty,p)+k*(0.35+b.ty*0.22),z]; },
  record(ok){ if(this.mode==='serie'){ if(!ok) this.miss++; return; } (this.view?this.op:this.me).push(ok?1:0); },
  resShot(){
    const b=this.b, W=FT.GW, H=FT.GH, ax=Math.abs(b.tx), inn=ax<W-0.1&&b.ty<H-0.1, post=!inn&&ax<W+0.3&&b.ty<H+0.3, hit=this.kd&&Math.hypot(this.kx-b.tx,(this.ky+0.95)-b.ty)<0.78;
    this.ph='res'; this.pt=0;
    if(inn&&!hit){ const st=Math.hypot(b.tx-this.star.position.x,b.ty-this.star.position.y)<0.72; this.goals++; S.foot.goals++; this.pts+=st?3:1; if(st) this.stars++; if(!b.sup) this.hot++; addCoins(st?6:3); this.record(true); this.netB=1; this.cheer=1.6; this.free(b,b.tx*0.1,0.5,-2.2,1); sfx('win'); crowdRoar(0.13,2.2); vib(35);
      banner(st?'⭐ EN PLEINE ÉTOILE !':['⚽ BUUUT !','🎉 Quel tir !','🚀 Magnifique !'][this.goals%3]); this.pop(st?'+6 🪙':'+3 🪙'); confetti(this.scene,b.tx,b.ty+0.5,-FT.GZ+0.4); if(PA) PA.waveT=1.4; }
    else { this.record(false); this.hot=0; this.cheer=0.3; if(hit&&inn){ this.free(b,(b.tx-this.kx)*3+rand(-1,1),2.5,5,0); sfx('hit'); banner('🧤 Arrêté !'); } else if(post){ this.free(b,-Math.sign(b.tx)*1.5,1.5,5,0); tone(1250,1180,0.4,'triangle',0.09); banner('😮 Sur le poteau !'); } else { this.free(b,b.tx*0.4,1,-7,0); sfx('nope'); banner('Oh ! À côté…'); } crowdRoar(0.05,1.1); }
    this.star.visible=false;
  },
  free(b,vx,vy,vz,inNet){ this.b={m:'free',x:b.x,y:b.y,z:b.z,vx,vy,vz,inNet}; },
  oppShoot(){ const L=FT.LV[this.lv], help=S.ez.aim!==false, out=Math.random()<0.07; this.b={m:'opp',tx:out?rand(4.1,5)*(Math.random()<0.5?-1:1):rand(-2.75,2.75),ty:out?1.5:rand(0.45,2.05),cv:rand(-0.35,0.35)*(0.5+this.lv*0.35),T:L.T*(help?1.12:1),t:0,x:0,y:0.24,z:0,sh:L.sh*(help?0.6:1)}; this.ph='kshot'; this.pt=0; tone(150,60,0.12,'sine',0.14); sfx('hit'); },
  /* plongeon du joueur gardien */
  dive(x,y){ if((this.ph!=='kshot'&&this.ph!=='kready')||this.kd) return; if(this.ph==='kready') return; this.kd={x:clamp(x,-3.1,3.1),y:clamp(y-0.95,0,1.1),t:0}; sfx('jump'); this.tip(''); },
  resKeep(){
    const b=this.b, r=S.ez.aim!==false?1.3:1.0, inn=Math.abs(b.tx)<FT.GW, px=this.chx, py=this.chy, save=inn&&Math.hypot(px-b.tx,py-b.ty)<r; this.ph='kres'; this.pt=0; this.ring.visible=false;
    if(!inn){ this.record(false); this.free(b,b.tx*0.4,1,-7,0); banner('😅 À côté !'); this.cheer=1; crowdRoar(0.08,1.4); }
    else if(save){ this.record(false); this.saves++; S.foot.saves++; addCoins(4); this.free(b,(b.tx-px)*2+rand(-1.5,1.5),3,7,0); sfx('win'); vib(45); this.cheer=1.6; crowdRoar(0.13,2.2); banner(['🧤 QUEL ARRÊT !','🦸 Super gardien !','🧱 Tu fais le mur !'][this.saves%3]); this.pop('+4 🪙'); confetti(this.scene,b.tx,b.ty+0.4,-FT.GZ+0.6); }
    else { this.record(true); this.netB=1; this.free(b,b.tx*0.1,0.5,-2.2,1); sfx('nope'); banner(FT.TEAMS[this.lv].ic+' But adverse…'); this.cheer=0.5; crowdRoar(0.05,1.2); }
  },
  sum(a){ return a.reduce((x,y)=>x+y,0); },
  /* le match est-il décidé ? 5 tirs chacun, puis mort subite */
  decided(){ const a=this.sum(this.me), b=this.sum(this.op), n=this.me.length, m=this.op.length; if(n<=5&&m<=5){ return a>b+(5-m)||b>a+(5-n); } return n===m&&a!==b; },
  next(){
    if(this.mode==='serie'){ if(this.miss>=3) return this.end(); const o=this.lv, nl=Math.min(3,Math.floor(this.goals/5)); if(nl!==o){ this.lv=nl; this.setTeam(); this.night(); banner('Nouveau gardien : '+FT.TEAMS[nl].n+' !'); } return this.fade(()=>this.toAim()); }
    if(this.decided()) return this.end();
    if(this.me.length===5&&this.op.length===5) banner('⚡ Mort subite !');
    this.fade(this.me.length>this.op.length?()=>this.toKeep():()=>this.toAim());
  },
  end(){
    const F=S.foot; this.ph='end'; this.over=true; this.tip(''); this.ring.visible=false; whistle();
    if(this.mode==='serie'){ const rec=this.pts>F.serie; if(rec) F.serie=this.pts; save(); FT_AUTO='serie'; if(this.pts>4){ this.cheer=4; crowdRoar(0.12,3); }
      return showResult({icon:rec?'🏆':'⚽',title:rec?'Record : '+this.pts+' points !':this.pts+' points',sub:'But = 1 point · en pleine étoile ⭐ = 3 points',stats:[['⚽ Buts',this.goals],['⭐ Étoiles',this.stars],['🏆 Record',F.serie],['🪙 Pièces',this.earned]]}); }
    const a=this.sum(this.me), b=this.sum(this.op), win=a>b, T=FT.TEAMS[this.lv], last=this.lv===3;
    if(win){ addCoins(20+this.lv*15+(last?80:0)); this.cheer=6; crowdRoar(0.15,4); sfx('win'); if(PA) PA.waveT=5; this.view=2; Object.assign(P,{x:0,y:0,z:-4,yaw:0,onGround:true}); PA&&PA.body.rotation.set(0,0,0); if(last){ F.cups++; F.r=0; this.cup(); } else F.r=this.lv+1; } const cs=ftFin(this,win,last); save(); FT_AUTO='coupe';
    showResult({icon:win?(last?'🏆':'🎉'):'💪',title:win?(last?'Tu gagnes la COUPE !':'Gagné '+a+' – '+b+' !'):'Perdu '+a+' – '+b,sub:win?(last?cs:'Prochain match : '+FT.RN[this.lv+1]+' contre '+FT.TEAMS[this.lv+1].n):T.n+' étaient forts : retente ta chance, tu gardes ta place !',again:win?(last?'🔁 Rejouer':'➡️ Match suivant'):'🔁 Revanche',stats:[['⚽ Buts marqués',a],['🧤 Arrêts',this.saves],['⭐ Étoiles',this.stars],['🪙 Pièces','+'+this.earned]]});
  },
  cup(){ const g=new THREE.Group(), m=emat('#ffc83d','#6a4200'); const a=mk(cyl(0.42,0.16,0.6,24),m); a.position.y=0.75; const b=mk(cyl(0.07,0.1,0.35,12),m); b.position.y=0.32; const c=mk(cyl(0.3,0.36,0.18,20),lam('#5a3a1e')); c.position.y=0.09; g.add(a,b,c); for(const s of [-1,1]){ const h=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.045,8,18),m); h.geometry.userData.own=true; h.position.set(s*0.42,0.8,0); g.add(h); } g.position.set(0,2.35,-4); this.scene.add(g); this.cupM=g; },
  /* ---------- à chaque image ---------- */
  update(dt){ this.tick(dt); }, idle(dt){ this.tick(dt); },
  tick(dt){
    this.t+=dt; this.pt+=dt; const b=this.b;
    if(this.fadeFn){ this.fadeT-=dt; if(this.fadeT<=0){ const f=this.fadeFn; this.fadeFn=null; f(); return; } }
    /* public */
    this.cheer=Math.max(0,this.cheer-dt); const am=0.05+Math.min(1,this.cheer)*0.55; this.fans.forEach((f,i)=>{ f.position.y=Math.abs(Math.sin(this.t*(3+Math.min(1,this.cheer)*5)+i*1.7))*am; });
    this.netB=Math.max(0,this.netB-dt*1.8); this.net.scale.z=1+Math.sin(this.netB*Math.PI)*0.22;
    this.murTick(dt); if(this.star.visible){ this.star.rotation.z+=dt*0.8; const k=1+Math.sin(this.t*5)*0.08; this.star.scale.set(k,k,k); }
    if(this.cupM){ this.cupM.rotation.y+=dt*1.6; if(Math.random()<dt*3) confetti(this.scene,rand(-2,2),4,-4+rand(-1,1)); }
    /* gardien adverse */
    const K=this.kp; K.t+=dt; let kz=0, ka=0.5;
    if(this.ph==='shot'||this.ph==='res'){ const d=this.kd; if(d&&b.m==='run'){ if(b.t>d.at){ const q=damp(13,dt); this.kx=lerp(this.kx,d.x,q); this.ky=lerp(this.ky,d.y,q); } } kz=clamp(-(this.kx)*0.42,-1.25,1.25); ka=2.5; if(this.ph==='res'&&this.pt>0.5) this.ky=lerp(this.ky,0,damp(8,dt)); }
    else if(this.view===0){ this.kx=Math.sin(this.t*1.7)*0.75; this.ky=Math.abs(Math.sin(this.t*3.4))*0.08; ka=1.5+Math.sin(this.t*6)*0.25; }
    K.g.visible=this.view===0; K.b.rotation.z=lerp(K.b.rotation.z||0,kz,damp(14,dt)); K.g.position.set(this.kx+Math.sin(K.b.rotation.z||0)*0.85,this.ky,-FT.GZ+0.25); K.arms.forEach((a,i)=>{ a.rotation.z=lerp(a.rotation.z||0,(i?-1:1)*ka,damp(12,dt)); });
    /* tir du joueur */
    if(b.m==='run'){ const t0=b.t; b.t+=dt; if(b.t<0){ const p=1+b.t/0.24; P.x=lerp(-0.85,-0.32,p); P.z=lerp(1.75,0.42,p); P.vz=-5; P.yaw=Math.PI-0.2; }
      else { if(t0<0){ P.vx=P.vz=0; this.kick=0.35; tone(150,60,0.12,'sine',0.16); sfx('hit'); vib(20); } const p=Math.min(1,b.t/b.T), q=this.path(b,p); b.x=q[0]; b.y=q[1]; b.z=q[2]; if(this.murHit(b)) return; if(p>=1) this.resShot(); } }
    else if(b.m==='opp'){ b.t+=dt; const p=Math.min(1,b.t/b.T), q=this.path(b,p); b.x=q[0]; b.y=q[1]; b.z=q[2];
      const vis=p>b.sh; this.ring.visible=vis; if(vis){ this.ring.position.x=b.tx; this.ring.position.y=b.ty; const k=lerp(1.9,0.62,(p-b.sh)/(1-b.sh)); this.ring.scale.set(k,k,1); }
      if(p>=1) this.resKeep(); }
    else if(b.m==='free'){ b.vy-=(FT.C.g||14)*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt; if(b.y<0.24){ b.y=0.24; b.vy=Math.abs(b.vy)*0.45; b.vx*=0.8; b.vz*=0.8; } if(b.inNet){ if(b.z<-FT.GZ-1.2){ b.z=-FT.GZ-1.2; b.vz=0; } b.vx*=1-2*dt; } }
    this.kick=Math.max(0,(this.kick||0)-dt);
    /* tireur adverse */
    const s=this.sh; s.t+=dt; if(this.view===1){ s.g.visible=true; if(this.ph==='kready'){ const p=clamp((this.pt-0.9)/0.45,0,1); s.g.position.set(lerp(0.5,0.2,p),Math.abs(Math.sin(this.pt*9))*0.16,lerp(2.6,0.75,p)); if(p>=1) this.oppShoot(); } else s.b.rotation.x=this.ph==='kshot'?-0.25*Math.max(0,1-this.pt*3):0; }
    else { s.g.visible=this.view===0; s.g.position.y=Math.abs(Math.sin(this.t*3))*0.1; }
    /* joueur gardien */
    if(this.view===1&&PA){ const d=this.kd; if(d){ d.t+=dt; const p=clamp(d.t/0.26,0,1), e=1-(1-p)*(1-p); const an=clamp(d.x*0.45,-1.25,1.25)*e; this.chx=d.x*e; this.chy=d.y*e+0.95;   /* la poitrine arrive sur le ballon, le corps penche autour */
      P.x=this.chx-Math.sin(an)*0.95; P.y=this.ph==='kres'&&this.pt>0.35?lerp(P.y,0,damp(9,dt)):Math.max(0,this.chy-Math.cos(an)*0.95); P.onGround=false; PA.body.rotation.z=-an; } else { P.x=Math.sin(this.t*2.2)*0.25; P.y=0; P.onGround=true; this.chx=P.x; this.chy=0.95; } }
    this.ball.position.set(b.x,b.y,b.z); if(b.m!=='rest'){ this.ball.rotation.x-=dt*14; this.ball.rotation.y+=dt*9*(b.cv||0.2); }
    /* traînée */
    if(b.m==='run'&&b.t>0||b.m==='opp'){ this.trT=(this.trT||0)-dt; if(this.trT<=0){ this.trT=0.03; const q=this.trail.pop(); q.x=b.x; q.y=b.y; q.z=b.z; q.m.visible=true; this.trail.unshift(q); } this.trail.forEach((q,i)=>{ q.m.position.set(q.x,q.y,q.z); q.m.scale.setScalar(Math.max(0.05,1-i/9)); }); } else for(const q of this.trail) q.m.visible=false;
    if(!this.over){ if((this.ph==='res'||this.ph==='kres')&&this.pt>1.75&&!this.fadeFn) { this.ph='wait'; this.next(); } }
  },
  camUpd(dt){
    if(PA&&this.kick>0) PA.legs[1].rotation.x=-1.5*Math.sin(Math.min(1,this.kick/0.35)*Math.PI);
    const v=this.view, land=innerWidth>innerHeight, A=v===0?[0,2.35,land?5.4:6.6,0,1.25,-FT.GZ]:v===1?[0,land?2.5:3.1,-FT.GZ-(land?8.5:13),0,land?1.3:2.5,0]:[Math.sin(this.t*0.3)*3,2.2,2.2,0,1.5,-4];
    let sx=0, sy=0; if(this.netB>0.5){ sx=(Math.random()-0.5)*0.06; sy=(Math.random()-0.5)*0.06; }
    if(v===0&&this.ph==='shot'&&this.b.t>0){ const p=Math.min(1,this.b.t/this.b.T); A[2]-=p*1.6; this.zoom=p*1.6; } else if(v===0&&this.ph==='res') A[2]-=1.6;
    camera.position.set(A[0]+sx,A[1]+sy,A[2]); camera.lookAt(A[3],A[4],A[5]);
  },
  /* ---------- doigt ---------- */
  onDown(x,y){ if(this.ph==='aim'&&!PAUSE) this.dr={x0:x,y0:y,pts:[[x,y,performance.now()]]}; else if(this.ph==='kshot'&&!PAUSE){ const q=planeAt(x,y,-FT.GZ); if(q) this.dive(q.x,q.y); } },
  aimOf(x,y){ const d=this.dr; if(!d) return null; const dy=d.y0-y, dx=x-d.x0; if(dy<20) return null; let q=null; for(let s=1;s<5;s+=0.08){ q=planeAt(d.x0+dx*s,d.y0-dy*s,-FT.GZ); if(!q||q.y>=0.4) break; } if(!q) return null;
    /* effet : écart maximal du geste par rapport à la ligne droite */
    const L=Math.hypot(dx,dy)||1; let cv=0; for(const p of d.pts){ const c=((p[0]-d.x0)*(-dy)-(p[1]-d.y0)*dx)/L; if(Math.abs(c)>Math.abs(cv)) cv=c; } cv=clamp(-cv/L*3.2,-1,1); if(Math.abs(cv)<0.18) cv=0; return {x:q.x,y:q.y,cv}; },
  onMoveP(x,y){ const d=this.dr; if(!d||this.ph!=='aim') return; d.pts.push([x,y,performance.now()]); if(d.pts.length>90) d.pts.splice(1,1); const a=this.aimOf(x,y); this.dots.forEach((q,i)=>{ q.visible=!!a; if(a){ const p=this.path({tx:clamp(a.x,-6,6),ty:clamp(a.y,0.24,4.5),cv:a.cv},(i+1)/12); q.position.set(p[0],p[1],p[2]); q.scale.setScalar(1.15-i*0.03); } }); },
  onUp(x,y,tap,btn,pt){ const d=this.dr; this.dr=null; for(const q of this.dots) q.visible=false; if(!d||this.ph!=='aim'||pt==='') return; this.dr=d; const a=this.aimOf(x,y); this.dr=null; if(!a){ this.tip('👆 Pose le doigt sur le ballon et glisse vers le but'); return; }
    const now=performance.now(); let q=d.pts[0]; for(const p of d.pts) if(now-p[2]<=160){ q=p; break; } const v=Math.hypot(x-q[0],y-q[1])/innerHeight/Math.max(0.03,(now-q[2])/1000); this.shoot(a.x,a.y,a.cv,clamp((v-0.4)/2.4,0.25,1)); },
  onKey(c){ if(this.ph==='aim'&&c==='Space') this.shoot(this.star.position.x+rand(-0.5,0.5),this.star.position.y+rand(-0.4,0.4),0,0.6); else if(this.ph==='kshot'&&(c==='ArrowLeft'||c==='KeyA'||c==='ArrowRight'||c==='KeyD'||c==='Space')) this.dive(c==='Space'?0:(c==='ArrowLeft'||c==='KeyA'?1.9:-1.9),1.1); },
  hud(){
    setText('ftR',this.mode==='serie'?'🔥 '+this.pts+' pts':FT.C.ic+' '+FT.RN[this.lv]); setText('ftC',this.earned); const e=$('ftBoard'); if(!e) return; let h='';
    if(this.mode==='serie') h='<b>⚽ '+this.goals+'</b><i>'+'❌'.repeat(this.miss)+'⚪'.repeat(Math.max(0,3-this.miss))+'</i>';
    else if(this.mode){ const row=a=>{ let s=''; const n=Math.max(5,this.me.length,this.op.length); for(let i=Math.max(0,n-5);i<n;i++) s+=a[i]===undefined?'⚪':a[i]?'🟢':'🔴'; return s; }; h='<span>Toi</span><i>'+row(this.me)+'</i><b>'+this.sum(this.me)+' – '+this.sum(this.op)+'</b><i>'+row(this.op)+'</i><span>'+FT.TEAMS[this.lv].ic+'</span>'; }
    if(this._bh!==h){ this._bh=h; e.innerHTML=h; e.style.display=h?'':'none'; }
  },
  /* en ligne : les copains encouragent à côté du but (chacun joue son match) */
  netDraw(p,dt){ netDrawDefault(this,p,dt); const i=[...NET.players.values()].indexOf(p), r=p.A.root; r.position.set((i%2?1:-1)*(FT.GW+0.95+(i>>1)*1.1),Math.abs(Math.sin(this.t*7+i))*0.55*Math.min(1,Math.max(0,this.cheer||0)),-FT.GZ+0.5); r.rotation.set(0,(i%2?-1:1)*0.35,0); },
  netScore(){ return this.mode==='serie'?'⚽ '+this.pts+' pts':'⚽ '+this.sum(this.me)+' – '+this.sum(this.op); },
  stop(){ if(this.mode==='serie'&&!this.over&&this.pts>0){ const F=footS(); F.serie=Math.max(F.serie,this.pts); saveSoon(); } this.fadeFn=null; this.dr=null; if(PA) PA.body.rotation.set(0,0,0); }
};
GAME_EXTRA.unshift({id:'foot',ic:'⚽',t:'Coupe des Tirs',d:'Tire au but, plonge comme un vrai gardien et gagne la coupe dans 3 coupes, contre 12 équipes de créatures !',bg:'linear-gradient(140deg,#22c55e,#4f7bff)',
  best:()=>{ const F=footS(), n=nivStars('ft'); return F.cups?'🏆 '+F.cups+' coupe'+(F.cups>1?'s':'')+(n?' · ⭐ '+n+'/9':''):F.r?'🏆 '+FT.RN[F.r]:F.serie?'🔥 Record : '+F.serie+' pts':'Nouveau !'; }});
TUTO.foot=[{g:'none',t:'⚽ Coupe des Tirs : marque plus de buts que l\'autre équipe !'},
  {g:'swipe',dir:'up',t:'Glisse ton doigt du ballon vers le but. Le ballon va là où ton doigt s\'arrête !'},
  {g:'none',t:'⭐ Vise l\'étoile pour gagner plus de pièces. Un geste courbé donne un effet !'},
  {g:'none',t:'🧤 Ensuite tu es gardien : touche l\'anneau rouge pour plonger. À toi !'}];
SONGS.foot={bpm:126,root:62,scale:[0,2,4,5,7,9,11],lead:'square',bass:'triangle',prog:[0,4,5,3],mel:[4,null,4,null,4,2,4,null, 5,null,4,null,2,null,null,null, 4,null,4,null,4,5,6,null, 7,null,5,null,4,null,null,null],drum:'k.k.s...k.k.s.s.',vol:0.5};
