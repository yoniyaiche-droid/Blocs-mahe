/* =========================================================
   20. Turbo Bolides : course de bolides inventés dans une ville
       au coucher du soleil (turbo, dérapages, sauts, 3 tours)
   ========================================================= */
const RC_PTS=[[0,0,0],[70,0,0],[130,8,0],[170,40,4],[176,95,9],[145,135,10],[92,142,3],[62,112,0],[28,118,0],[-12,150,2],[-72,152,6],[-122,122,3],[-142,70,0],[-122,24,0],[-70,4,0]];
const RC_HW=8, RC_LAPS=3, RCT={top:33,nit:56,acc:0.8,turn:3.0};
const RC_NAMES=['Turbo Tom','Rosie Roule','Max Vroum','Lulu Klaxon','Bob Piston'];
function rcTrack(pts){
  const P=pts||RC_PTS, n=P.length, fine=[];
  const cr=(a,b,c,d,t)=>{ const t2=t*t, t3=t2*t, o=[]; for(let q=0;q<3;q++) o.push(0.5*(2*b[q]+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(-a[q]+3*b[q]-3*c[q]+d[q])*t3)); return o; };
  for(let i=0;i<n;i++) for(let k=0;k<120;k++) fine.push(cr(P[(i-1+n)%n],P[i],P[(i+1)%n],P[(i+2)%n],k/120));
  const L=[0]; for(let i=1;i<=fine.length;i++){ const a=fine[i-1], b=fine[i%fine.length]; L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1])); }
  const tot=L[L.length-1], N=Math.round(tot/1.2), sp=tot/N;
  const T={N,sp,tot,px:new Float32Array(N),py:new Float32Array(N),pz:new Float32Array(N),tx:new Float32Array(N),tz:new Float32Array(N),nx:new Float32Array(N),nz:new Float32Array(N),k:new Float32Array(N),cum:new Float32Array(N+1)};
  let j=0;
  for(let i=0;i<N;i++){ const d=i*sp; while(L[j+1]<d) j++; const f=(d-L[j])/(L[j+1]-L[j]), a=fine[j], b=fine[(j+1)%fine.length];
    T.px[i]=a[0]+(b[0]-a[0])*f; T.pz[i]=a[1]+(b[1]-a[1])*f; T.py[i]=Math.max(0,a[2]+(b[2]-a[2])*f); }
  for(let i=0;i<N;i++){ const a=(i-2+N)%N, b=(i+2)%N, dx=T.px[b]-T.px[a], dz=T.pz[b]-T.pz[a], l=Math.hypot(dx,dz)||1; T.tx[i]=dx/l; T.tz[i]=dz/l; T.nx[i]=-T.tz[i]; T.nz[i]=T.tx[i]; T.cum[i]=i*sp; }
  T.cum[N]=tot;
  for(let i=0;i<N;i++){ const a=(i-4+N)%N, b=(i+4)%N; let da=Math.atan2(T.tx[b],T.tz[b])-Math.atan2(T.tx[a],T.tz[a]); da=((da+Math.PI)%TAU+TAU)%TAU-Math.PI; T.k[i]=da/(8*sp); }
  return T;
}
function rcRibbon(T,oA,oB,yA,yB,vS,mat,i0,i1){
  i0=i0||0; i1=i1===undefined?T.N:i1; const M=i1-i0, pos=new Float32Array((M+1)*6), uv=new Float32Array((M+1)*4), idx=[];
  for(let k=0;k<=M;k++){ const i=(i0+k)%T.N, v=(i0+k)*T.sp/vS;
    pos[k*6]=T.px[i]+T.nx[i]*oA; pos[k*6+1]=T.py[i]+yA; pos[k*6+2]=T.pz[i]+T.nz[i]*oA;
    pos[k*6+3]=T.px[i]+T.nx[i]*oB; pos[k*6+4]=T.py[i]+yB; pos[k*6+5]=T.pz[i]+T.nz[i]*oB;
    uv[k*4]=0; uv[k*4+1]=v; uv[k*4+2]=1; uv[k*4+3]=v;
    if(k<M){ const a=k*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.own=true;
  const m=new THREE.Mesh(g,mat); m.receiveShadow=true; return m;
}
function rcTex(w,h,fn,rx,ry){ const c=makeCanvas(w,h), g=c.getContext('2d'); fn(g,w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; t.isOwn=true; if(rx) t.repeat.set(rx,ry||1); return t; }
function rcOwn(m){ m.userData.own=true; return m; }
function rcCarMesh(col,style){
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body); g.rotation.order='YXZ';
  const add=(geo,mat,x,y,z,par)=>{ const m=mk(geo,mat); m.position.set(x,y,z); (par||body).add(m); return m; };
  const c=matC('rcp'+col,()=>new THREE.MeshPhongMaterial({color:col,shininess:90,specular:'#ffffff'})), dk=matC('rcdk',()=>new THREE.MeshPhongMaterial({color:'#22203a',shininess:40}));
  const glass=matC('rcgl',()=>new THREE.MeshPhongMaterial({color:'#20304f',emissive:'#0a1430',shininess:120,specular:'#ffffff'}));
  add(box(2.0,0.32,4.3),dk,0,0.4,0);
  if(style===1){ add(box(2.05,0.62,1.75),c,0,0.86,1.15); add(box(2.05,0.62,1.4),c,0,0.86,-1.4); add(box(0.14,0.5,1.4),c,0.98,0.8,-0.05); add(box(0.14,0.5,1.4),c,-0.98,0.8,-0.05);
    add(box(0.9,0.14,1.2),dk,0,1.2,1.2); add(box(2.1,0.12,0.42),dk,0,1.3,-2.0); for(const s of [-1,1]) add(box(0.12,0.3,0.12),dk,s*0.85,1.12,-2.0);
    const w=add(box(1.85,0.5,0.08),glass,0,1.3,0.32); w.rotation.x=-0.35; for(const s of [-1,1]) add(box(0.36,0.1,0.5),lam('#ffffff'),s*0.5,1.18,1.25); }
  else if(style===2){ add(box(1.6,0.5,1.9),c,0,0.78,1.1); add(box(2.2,0.18,1.0),c,0,0.62,1.55); add(box(1.8,0.56,1.6),c,0,0.82,-1.3);
    for(const s of [-1,1]){ add(box(0.4,0.42,1.3),c,s*1.1,0.66,-1.3); add(box(0.4,0.36,1.1),c,s*1.05,0.64,1.25); }
    const bub=add(sph(0.62),glass,0,1.16,0.35); bub.scale.set(1.2,0.6,1.5); add(box(0.5,0.62,0.12),c,0,1.36,-1.7); add(box(2.4,0.08,0.5),c,0,1.68,-1.75); }
  else if(style===3){ add(box(1.0,0.36,4.2),c,0,0.56,0.1); add(box(0.72,0.26,1.5),c,0,0.5,2.35); add(box(2.6,0.08,0.55),dk,0,0.32,2.85);
    add(box(2.3,0.1,0.62),c,0,1.42,-2.05); for(const s of [-1,1]){ add(box(0.1,0.7,0.12),dk,s*0.7,1.05,-2.05); add(box(0.52,0.42,1.7),c,s*0.78,0.58,-0.45); }
    const w=add(box(0.62,0.32,0.75),glass,0,0.9,0.45); w.rotation.x=-0.3; add(box(0.16,0.5,0.16),dk,0,1.12,-0.4); }
  else if(style===4){ add(box(2.2,0.95,4.1),c,0,1.0,-0.1); add(box(2.0,0.82,1.55),c,0,1.86,0.85); add(box(2.36,0.5,0.28),dk,0,0.8,2.15);
    const w=add(box(1.8,0.6,0.08),glass,0,1.95,1.64); w.rotation.x=-0.2; for(const s of [-1,1]){ add(box(0.16,1.3,0.16),dk,s*0.9,2.2,-0.4); add(box(0.4,0.12,4.0),dk,s*1.12,0.62,-0.1); }
    add(box(2.0,0.18,1.9),dk,0,1.55,-1.3); }
  else { add(box(1.9,0.44,1.8),c,0,0.76,1.15); add(box(1.55,0.2,1.2),c,0,1.0,1.05); add(box(1.9,0.52,1.5),c,0,0.78,-1.3);
    for(const s of [-1,1]) add(box(0.12,0.42,1.2),c,s*0.93,0.76,0);
    add(box(2.15,0.08,0.52),dk,0,1.3,-1.9); for(const s of [-1,1]) add(box(0.1,0.34,0.1),dk,s*0.8,1.1,-1.9);
    const w=add(box(1.6,0.45,0.08),glass,0,1.1,0.42); w.rotation.x=-0.55; add(box(0.3,0.06,2.2),lam('#ffffff'),0,1.11,0.9); }
  const hl=matC('rchl',()=>new THREE.MeshBasicMaterial({color:'#fffbe8'})), tl=matC('rctl',()=>new THREE.MeshBasicMaterial({color:'#ff2a4a'}));
  for(const s of [-1,1]){ add(box(0.46,0.18,0.06),hl,s*0.62,0.78,2.16); add(box(0.5,0.16,0.06),tl,s*0.62,0.82,-2.08); }
  const wh=[];
  for(const [x,z] of [[1.0,1.3],[-1.0,1.3],[1.0,-1.35],[-1.0,-1.35]]){ const pv=new THREE.Group(); pv.position.set(x,0.44,z); g.add(pv);
    const sp=new THREE.Group(); pv.add(sp); const w=mk(cyl(0.44,0.44,0.36,16),lam('#1f1d2b')); w.rotation.z=Math.PI/2; sp.add(w);
    const rim=mk(cyl(0.26,0.26,0.38,6),lam('#dfe4ee')); rim.rotation.z=Math.PI/2; sp.add(rim); wh.push({pv,sp,front:z>0}); }
  const um=rcOwn(new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending}));
  const ug=new THREE.Mesh(geoC('rcug',()=>new THREE.PlaneGeometry(2.8,5)),um); ug.rotation.x=-Math.PI/2; ug.position.y=0.08; g.add(ug);
  // flammes du turbo : cône extérieur (bleu, orange en super turbo), milieu cyan, cœur blanc
  const fl=[], ad=c=>({color:c,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}),
    fo=rcOwn(new THREE.MeshBasicMaterial(ad('#3f7bff'))), fmid=matC('rcflm',()=>new THREE.MeshBasicMaterial(ad('#7fe6ff'))), fc=matC('rcflc',()=>new THREE.MeshBasicMaterial({color:'#ffffff'})),
    fg=(r,h)=>geoC('rcfg'+r+'|'+h,()=>{ const q=new THREE.ConeGeometry(r,h,14,1,true); q.translate(0,h/2,0); return q; });
  for(const s of [-1,1]){ const f=new THREE.Group(); f.rotation.x=-Math.PI/2; f.position.set(s*0.5,0.55,-2.15);
    f.add(new THREE.Mesh(fg(0.44,3.0),fo)); f.add(new THREE.Mesh(fg(0.28,2.2),fmid)); f.add(new THREE.Mesh(fg(0.13,1.3),fc)); f.visible=false; g.add(f); fl.push(f); }
  return {g,body,wh,fl,fo};
}
/* ---------- circuits, modes, voitures du garage ---------- */
const RC_CIRC={
  ville:{n:'Ville au coucher du soleil',ic:'🌇',sign:'TURBO BOLIDES',pts:RC_PTS,build:'buildCity',fog:['#2b3a8f','#ffc89a',80,420],
    sky:{top:'#27306f',mid:'#ff8a65',bot:'#ffd6a0',under:'#ff9e7a',sun:{u:0.22,el:7,r:30,c:'#fff3c8',glow:'rgba(255,150,90,.9)',gl:9},skyline:{c:'#4a2f63',win:['#ffd27a','#ff9f6b','#ffe8b0']},near:90,far:430},
    light:{hemi:['#ffd9c0','#5a4a80',0.6],sun:['#ffb878',0.95],dir:[-34,26,-20]}},
  nuit:{n:'Ville de nuit',ic:'🌃',sign:'NUIT TURBO',pts:RC_PTS,build:'buildCity',night:1,fog:['#0b1033','#1a1f4a',70,380],bloom:0.95,bloomTh:0.58,
    sky:{top:'#05071f',mid:'#141a4a',bot:'#2a2f6a',under:'#1a1f4a',stars:420,moon:{u:0.7,el:32,r:16},skyline:{c:'#0d1030',win:['#ffd27a','#7ff0ff','#ff7ad9']},near:70,far:380},
    light:{hemi:['#6a78d8','#151a3a',0.5],sun:['#9fb4ff',0.5],dir:[20,30,-10]},road:{base:'#2a2838',wall:['#2bffd5','#ff4fd8','#ffd23f','#7f8cff']}},
  desert:{n:'Canyon du désert',ic:'🏜️',sign:'CANYON RALLYE',build:'buildDesert',fog:['#7fb8ff','#ffd9a0',90,470],
    pts:[[0,0,0],[90,0,0],[160,-10,0],[205,25,3],[200,78,7],[158,96,9],[118,78,5],[92,108,2],[112,158,0],[72,200,0],[2,190,4],[-60,206,8],[-122,182,4],[-176,132,0],[-186,62,0],[-150,16,2],[-80,-4,0]],
    sky:{top:'#3f8cff',mid:'#8fc4ff',bot:'#ffe0a8',under:'#e8a868',sun:{u:0.3,el:40,r:20,c:'#fffbe8',glow:'rgba(255,240,200,.8)',gl:7},hills:[['#d98a4e',40,0,0.006],['#c06a38',24,0,0.011]],near:90,far:470},
    light:{hemi:['#fff0d8','#a86a40',0.72],sun:['#fff2d0',1.05],dir:[30,40,10]},road:{base:'#5a4a40',wall:['#ff7a1a','#ffffff','#ff7a1a','#ffffff']}},
  neige:{n:'Montagne enneigée',ic:'🏔️',sign:'ALPES TURBO',build:'buildSnow',fog:['#9cc8ff','#e8f3ff',70,400],bloom:0.45,bloomTh:0.82,
    pts:[[0,0,2],[75,-8,5],[140,8,9],[182,52,13],[186,112,10],[150,158,7],[96,170,5],[55,140,8],[60,92,11],[18,70,8],[-30,88,5],[-62,140,7],[-120,150,10],[-168,108,7],[-170,48,4],[-125,8,2],[-60,-6,1]],
    sky:{top:'#3f7fe0',mid:'#9cc8ff',bot:'#eef6ff',under:'#dfeeff',sun:{u:0.7,el:28,r:18,c:'#ffffff',glow:'rgba(255,255,255,.7)',gl:6},hills:[['#f4f8ff',60,0,0.005],['#c9daf2',34,0,0.012]],near:70,far:400},
    light:{hemi:['#f0f7ff','#8aa0c8',0.78],sun:['#ffffff',0.85],dir:[-20,35,15]},road:{base:'#46485a',wall:['#2e6bff','#ffffff','#2e6bff','#ff4f6b']}}};
RC_CIRC.volcan={n:'Volcan en éruption',ic:'🌋',sign:'VOLCAN TURBO',build:'buildVolcano',fog:['#2a0c10','#7a2a18',70,380],bloom:0.9,bloomTh:0.62,
  pts:[[0,0,0],[85,-6,0],[150,6,2],[190,48,6],[180,108,10],[130,140,6],[80,120,2],[40,150,0],[-20,170,3],[-90,160,7],[-150,120,4],[-175,60,0],[-140,14,1],[-70,-4,0]],
  sky:{top:'#12040a',mid:'#4a1018',bot:'#ff6a2a',under:'#5a1a10',sun:{u:0.62,el:6,r:30,c:'#ffb070',glow:'rgba(255,90,30,.85)',gl:7},hills:[['#3a1010',40,0,0.008],['#250808',26,0,0.014]],near:70,far:380},
  light:{hemi:['#ffb08a','#3a1010',0.55],sun:['#ffa060',0.85],dir:[30,30,-10]},road:{base:'#2e2626',wall:['#ff4f1a','#ffd23f','#ff4f1a','#2b2020']},
  pal:{ground:'#6a4a40',mesa:['#3a2420','#4a2a22','#2e1c1a','#5a3226'],noCac:1,rock:'#2a1c1a',pil:'#5a4038',amb:'#ff8a3a'}};
RC_CIRC.plage={n:'Plage tropicale',ic:'🏝️',sign:'PLAGE TURBO',build:'buildBeach',fog:['#7fd8ff','#e0f8ff',90,460],
  pts:[[0,0,1],[80,4,0],[140,-4,0],[195,30,2],[205,90,4],[165,130,6],[110,120,2],[70,150,0],[10,175,0],[-60,165,3],[-120,175,6],[-175,135,3],[-180,70,0],[-130,20,0],[-60,-2,1]],
  sky:{top:'#2f8cff',mid:'#8fd8ff',bot:'#e8fbff',under:'#bfeaff',sun:{u:0.35,el:45,r:20,c:'#fffbe8',glow:'rgba(255,250,220,.8)',gl:7},near:90,far:460},
  light:{hemi:['#fff8e8','#6a9ab8',0.75],sun:['#fff6e0',1.0],dir:[25,40,15]},road:{base:'#4a4650',wall:['#2ec4b6','#ffffff','#ff9f1c','#ffffff']}};
const RC_MODES={race:{n:'Course',ic:'🏁',d:'3 tours contre 5 pilotes'},champ:{n:'Championnat',ic:'🏆',d:'3 coupes de 3 circuits, des points à chaque course'},
  trial:{n:'Contre-la-montre',ic:'⏱️',d:'Seul contre ton fantôme : bats ton record !'},elim:{n:'Élimination',ic:'💥',d:'Toutes les 25 s, le dernier est éliminé'}};
const RC_CARS={eclair:{n:'Éclair',ic:'⚡',c:'#ffd23f',s:0,price:0,top:1,grip:1,nit:1,mass:1,d:'Équilibrée, parfaite pour commencer'},
  tornade:{n:'Tornade',ic:'🌪️',c:'#3ad17a',s:1,price:300,top:1.03,grip:0.97,nit:1,mass:1.25,d:'Costaude : elle pousse fort'},
  comete:{n:'Comète',ic:'☄️',c:'#4f7bff',s:2,price:450,top:1,grip:1.06,nit:1.3,mass:0.95,d:'Turbo très long'},
  bulldo:{n:'Bulldozer',ic:'🚚',c:'#ff9f1c',s:4,price:600,top:0.96,grip:0.95,nit:1,mass:1.7,d:'Accrochages super faciles'},
  formule:{n:'Formule',ic:'🏎️',c:'#ff4f8b',s:3,price:800,top:1.08,grip:1.1,nit:1.05,mass:0.9,d:'La plus rapide du garage'},
  fantome:{n:'Fantôme',ic:'👻',c:'#e8f0ff',s:3,price:0,champ:1,top:1.1,grip:1.12,nit:1.2,mass:1.1,d:'Gagne un championnat pour l\'avoir'}};
const RC_UPS={eng:{n:'Moteur',ic:'⚙️',d:'Vitesse maximum'},nit:{n:'Turbo',ic:'🔥',d:'Turbo plus long'},grip:{n:'Pneus',ic:'🛞',d:'Virages plus serrés'},body:{n:'Carrosserie',ic:'🛡️',d:'Accrochages plus forts'}};
const RC_PTS_TAB=[10,8,6,4,2,1], RC_GKEY='blocsmahe-rcghost-v1';
const RC_CHAMP={on:false,i:0,order:['ville','desert','neige'],pts:{},cont:false,stopT:0};
function rcWhoosh(full){
  if(AC&&S.sound) try{ const t=AC.currentTime, s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=engNoise();
    f.type='bandpass'; f.Q.value=1.1; f.frequency.setValueAtTime(320,t); f.frequency.exponentialRampToValueAtTime(full?4200:3000,t+0.55);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(full?0.34:0.24,t+0.07); g.gain.exponentialRampToValueAtTime(0.001,t+(full?1.1:0.8));
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t+1.2); }catch(e){}
  tone(90,330,0.55,'sawtooth',0.06); if(full) tone(160,660,0.7,'square',0.035,0.05);
}
function rcChampPrep(){ if(RC_CHAMP.on&&RC_CHAMP.cont&&performance.now()-RC_CHAMP.stopT<1500){ RC_CHAMP.cont=false; return; } RC_CHAMP.on=false; RC_CHAMP.cont=false; RC_CHAMP.i=0; RC_CHAMP.pts={}; }
GAMES.race={
  hint:'← → ou A D : tourner · ↓ : freiner · Espace : déraper · E : turbo',
  hudHTML:'<div class="pill">🏁 <b id="rcLap">1/3</b></div><div class="pill">🏆 <b id="rcPos">-</b></div><div class="pill">⏱ <b id="rcTime">0:00</b></div><div class="pill" id="rcXp" style="display:none"><b id="rcX"></b></div>',
  far:480, bloom:0.55, bloomTh:0.74,
  start(){
    rcChampPrep();
    const gm=netGet('rcm',null), gc=netGet('rcc',null);
    this.mode=RC_CHAMP.on?'champ':(RC_MODES[gm]?gm:(RC_MODES[S.race.mode]?S.race.mode:'race'));
    this.circ=RC_CHAMP.on?RC_CHAMP.order[RC_CHAMP.i]:(RC_CIRC[gc]?gc:(RC_CIRC[S.race.circ]?S.race.circ:'ville'));
    this.setup();
    if(RC_CHAMP.on&&RC_CHAMP.i>0) this.afterMenu();
    else if(netIsGuest()){ if(netGet('rcgo',null)!==null) this.guestGo(); else netWait('rcgo',()=>this.guestGo(),'Le circuit va être choisi…'); }
    else this.raceMenu();
  },
  setup(){
    const sc=this.scene, C=RC_CIRC[this.circ]; setupScene(sc,C.fog[0],C.fog[1],C.fog[2],C.fog[3]);
    addSky(this,C.sky); setLights(this,C.light); this.bloom=C.bloom||0.55; this.bloomTh=C.bloomTh||0.74;
    this.frozen=true; this.phase='pick'; this.T=rcTrack(C.pts); const T=this.T, N=T.N; this.laps=this.mode==='elim'?99:RC_LAPS;
    this.buildRoad(C); this[C.build](C); this.mkPickups(); this.mkBonus();
    // voiture du joueur sur la grille
    const g0=N-10; this.car={i:g0,x:T.px[g0]+T.nx[g0]*2.5,z:T.pz[g0]+T.nz[g0]*2.5,y:T.py[g0],vy:0,h:Math.atan2(T.tx[g0],T.tz[g0]),vh:0,spd:0,lap:0,cp:true,nitT:0,drift:false,dDir:0,air:false,wallT:0,stuck:0,wrong:0,pitch:0,roll:0,airT:0,lapT:0,best:0,ry:T.py[g0],prevRy:T.py[g0],off:0,al:0};
    this.car.vh=this.car.h; this.nitro=0.67; this.kick=0; this.td=0; this.shake=0; this.raceT=0; this.cnt=0; this.btn={}; this.done=false; this.skT=0; this.mapBg=null;
    this.ais=[];
    for(let k=0;k<(this.mode==='trial'?0:5);k++){ const gi=N-16-k*7, side=k%2?2.5:-2.5, av=randomAvatar(), A=makeAvatar(av,'🤖 '+RC_NAMES[k],{}); A.root.scale.setScalar(0.72); A.sit=true; A.root.rotation.order='YXZ'; sc.add(A.root);
      const car=rcCarMesh(['#ff4f8b','#3ad17a','#ffd23f','#2ec4b6','#ff9f1c'][k],k%3); sc.add(car.g);
      this.ais.push({n:RC_NAMES[k],A,car,s:gi-N,o:side,to:side,spd:0,base:0.9+k*0.025+rand(0,0.03),y:T.py[gi],vy:0,crash:0,nT:rand(6,12),nit:0,laneT:rand(2,5),fin:0,h:0,x:0,z:0}); }
    this.mkSkids(); this.mkChev(); this.mkStreaks();
    cam.dist=9;
    $('bAct').textContent='🔥';
    gxSet('<div id="rcBoost"></div><div id="rcLines"></div><canvas id="rcMap" width="240" height="180" style="top:116px;right:10px"></canvas>'+
      '<div id="rcSpd" style="left:50%;bottom:16px"><em>🔥 TURBO</em><b id="rcKmh">0</b><span>km/h</span><div class="rcBar"><i id="rcNit"></i></div></div>'+
      '<button class="rbtn rcNB" id="rcNB" data-k="nitro" style="right:18px;bottom:30px" aria-label="Turbo">🔥<i class="rcCh" id="rcCh"></i></button><button class="rbtn sm" data-k="drift" style="right:110px;bottom:34px" aria-label="Déraper">🌀</button>');
    this.fp=true; this.placeCar(); this.placeAIs(0);
  },

  chosen(h){
    this.fp=false; PA.root.scale.setScalar(0.72); PA.sit=true; PA.root.rotation.order='YXZ';
    const RCc=RC_CARS[S.race.car]||RC_CARS.eclair; this.pcar=rcCarMesh(RCc.c,RCc.s); this.scene.add(this.pcar.g); this.garageApply(RCc);
    this.phase='count'; this.cnt=3.6; this.lastC=4; banner('Prêt ?'); engineStart('car'); try{ VSND.start.car(); }catch(e){}
  },
  buildRoad(C){
    const sc=this.scene, T=this.T, N=T.N, RD=C.road||{};
    const road=rcTex(128,256,(g,w,h)=>{ g.fillStyle=RD.base||'#3a3848'; g.fillRect(0,0,w,h); for(let i=0;i<2600;i++){ const v=40+Math.random()*40; g.fillStyle='rgba('+v+','+v+','+(v+12)+',.5)'; g.fillRect(Math.random()*w,Math.random()*h,2,2); }
      g.fillStyle='#f4f1ea'; g.fillRect(4,0,4,h); g.fillRect(w-8,0,4,h); g.fillStyle='#ffd23f'; g.fillRect(w/2-2,0,4,h*0.55); });
    sc.add(rcRibbon(T,RC_HW,-RC_HW,0,0,10,rcOwn(new THREE.MeshLambertMaterial({map:road}))));
    const curb=rcTex(16,64,(g,w,h)=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,w,h); g.fillStyle='#e63946'; g.fillRect(0,0,w,h/2); });
    const cm=rcOwn(new THREE.MeshLambertMaterial({map:curb}));
    sc.add(rcRibbon(T,RC_HW+1.3,RC_HW,0.04,0.04,3,cm)); sc.add(rcRibbon(T,-RC_HW,-RC_HW-1.3,0.04,0.04,3,cm));
    const wall=rcTex(32,256,(g,w,h)=>{ const cols=RD.wall||['#4f7bff','#ff4f8b','#ffd23f','#3ad17a']; for(let i=0;i<8;i++){ g.fillStyle=cols[i%4]; g.fillRect(0,i*h/8,w,h/8); g.fillStyle='rgba(255,255,255,.85)';
        g.beginPath(); g.moveTo(w*0.35,i*h/8+6); g.lineTo(w*0.7,i*h/8+h/16); g.lineTo(w*0.35,(i+1)*h/8-6); g.lineTo(w*0.5,i*h/8+h/16); g.fill(); } g.fillStyle='#ffffff'; g.fillRect(w*0.86,0,w*0.14,h); g.fillStyle='#3a3550'; g.fillRect(0,0,w*0.3,h); });
    const wm=rcOwn(new THREE.MeshLambertMaterial({map:wall,side:THREE.DoubleSide}));
    for(const s of [1,-1]) sc.add(rcRibbon(T,s*(RC_HW+1.4),s*(RC_HW+1.4),-1.2,1.3,24,wm));
    // ligne d'arrivée, arche et grille de départ
    const chk=rcTex(64,16,(g,w,h)=>{ for(let x=0;x<8;x++) for(let y=0;y<2;y++){ g.fillStyle=(x+y)%2?'#1d1846':'#ffffff'; g.fillRect(x*8,y*8,8,8); } });
    const fin=rcRibbon(T,RC_HW,-RC_HW,0.03,0.03,2.4,rcOwn(new THREE.MeshLambertMaterial({map:chk})),0,2); sc.add(fin);
    { const a=Math.atan2(T.tx[1],T.tz[1]), arch=new THREE.Group(); arch.position.set(T.px[1],T.py[1],T.pz[1]); arch.rotation.y=a; sc.add(arch);
      const pm=lam('#2b2d42'); for(const s of [-1,1]){ const p=mk(box(1.2,9,1.2),pm); p.position.set(s*(RC_HW+2.2),4.5,0); arch.add(p); }
      const cm2=rcOwn(new THREE.MeshLambertMaterial({map:rcTex(64,16,(g,w,h)=>{ for(let x=0;x<16;x++) for(let y=0;y<4;y++){ g.fillStyle=(x+y)%2?'#1d1846':'#ffffff'; g.fillRect(x*4,y*4,4,4); } })}));
      const beam=mk(box(2*(RC_HW+2.2)+1.2,1.8,1.2),cm2); beam.position.y=9.2; arch.add(beam);
      const lm=matC('rclamp',()=>new THREE.MeshBasicMaterial({color:'#fff1b8'})); for(let i=0;i<9;i++){ const b=mk(sph(0.22),lm,false); b.position.set(-RC_HW-1+i*(2*RC_HW+2)/8,8.1,0.62); arch.add(b); }
      const sg=textSprite(512,128,3); setSprite(sg,C.ic+' '+C.sign+' '+C.ic,'rgba(29,24,70,.88)','#ffd23f'); sg.position.set(0,11.6,0); arch.add(sg); }
  },
  buildCity(C){
    const sc=this.scene, T=this.T, N=T.N, rnd=mulberry32(77);
    // sol, plage et mer
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(700,420),texMat('grass','#c8e6a8',100,60)); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.set(15,-0.06,165); gr.receiveShadow=true; sc.add(gr);
    const sd=new THREE.Mesh(new THREE.PlaneGeometry(700,40),texMat('sand','#ffe2b0',90,6)); sd.geometry.userData.own=true; sd.rotation.x=-Math.PI/2; sd.position.set(15,-0.08,-65); sd.receiveShadow=true; sc.add(sd);
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(2400,1200),rcOwn(new THREE.MeshLambertMaterial({color:'#3a6fd0',emissive:'#3a1f5a',emissiveIntensity:0.35}))); sea.geometry.userData.own=true; sea.rotation.x=-Math.PI/2; sea.position.set(15,-0.4,-690); sc.add(sea);
    // occupation du terrain (pour placer immeubles, palmiers, lampadaires)
    const X0=-260, Z0=-40, CS=5, GW=120, GH=64, occ=new Uint8Array(GW*GH), cell=(x,z)=>{ const i=Math.floor((x-X0)/CS), j=Math.floor((z-Z0)/CS); return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i; };
    for(let i=0;i<N;i+=2){ for(let dx=-17;dx<=17;dx+=CS) for(let dz=-17;dz<=17;dz+=CS){ if(dx*dx+dz*dz>17*17) continue; const c=cell(T.px[i]+dx,T.pz[i]+dz); if(c>=0) occ[c]=1; } }
    const free=(x,z,w,d)=>{ if(z-d/2<-22) return false; for(let a=x-w/2-2;a<=x+w/2+2;a+=CS/2) for(let b=z-d/2-2;b<=z+d/2+2;b+=CS/2){ const c=cell(a,b); if(c<0||occ[c]) return false; } return true; };
    const mark=(x,z,w,d)=>{ for(let a=x-w/2;a<=x+w/2;a+=CS/2) for(let b=z-d/2;b<=z+d/2;b+=CS/2){ const c=cell(a,b); if(c>=0) occ[c]=1; } };
    // immeubles (instanciés par façade)
    const F=[['#e8d5c4','#4a6a9a',5],['#c98b6b','#3a4f7a',5],['#9aa7c7','#2f3f6a',12],['#e0b0c8','#4a3f7a',12],['#b6d0c0','#2f4f5a',8],['#f0e0a0','#5a4a6a',8]];
    const bl=F.map(()=>[]);
    for(let ring=0;ring<3;ring++) for(let i=0;i<N;i+=6) for(const s of [1,-1]){
      const d=RC_HW+12+ring*20+rnd()*10, x=T.px[i]+T.nx[i]*d*s, z=T.pz[i]+T.nz[i]*d*s, w=8+rnd()*6, dp=8+rnd()*6;
      if(!free(x,z,w,dp)) continue; const tall=ring>0&&rnd()<0.6, k=tall?(rnd()<0.5?2:3):(rnd()<0.5?(rnd()<0.5?0:1):(rnd()<0.5?4:5)), h=k<2?10+rnd()*8:k<4?24+rnd()*22:16+rnd()*8;
      bl[k].push([x,z,w,h,dp,Math.atan2(T.tx[i],T.tz[i])]); mark(x,z,w,dp); }
    const mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), roofM=rcOwn(new THREE.MeshLambertMaterial({color:'#5a5470'}));
    this.tallest=[];
    F.forEach(([col,win,fl],k)=>{ if(!bl[k].length) return; const cv=makeCanvas(64,128), g=cv.getContext('2d'), ev=makeCanvas(64,128), ge=ev.getContext('2d');
      g.fillStyle=col; g.fillRect(0,0,64,128); ge.fillStyle='#000'; ge.fillRect(0,0,64,128); const rh=128/fl;
      for(let r=0;r<fl;r++) for(let c=0;c<4;c++){ const on=rnd()<0.42, x=c*16+3, y=r*rh+3; g.fillStyle=on?'#ffe2a8':win; g.fillRect(x,y,10,rh-6); if(on){ ge.fillStyle='#ffffff'; ge.fillRect(x,y,10,rh-6); } }
      const mt=new THREE.CanvasTexture(cv), et=new THREE.CanvasTexture(ev); mt.isOwn=et.isOwn=true; mt.anisotropy=4;
      const fm=rcOwn(new THREE.MeshLambertMaterial({map:mt,emissiveMap:et,emissive:'#ffb866',emissiveIntensity:C.night?1.6:0.95}));
      const im=new THREE.InstancedMesh(boxS(1,1,1),[fm,fm,roofM,roofM,fm,fm],bl[k].length);
      bl[k].forEach(([x,z,w,h,d,a],n)=>{ q.setFromAxisAngle(up,a); mtx.compose(v.set(x,h/2,z),q,sv.set(w,h,d)); im.setMatrixAt(n,mtx); if(h>30) this.tallest.push([x,z,w,h,d,a]); });
      im.instanceMatrix.needsUpdate=true; im.castShadow=true; im.receiveShadow=true; sc.add(im); });
    // enseignes lumineuses sur les toits
    const signs=['⚡ VOLT','🍩 DONUTS','TURBO !','BLOCS MAHÉ','🌴 PLAGE','VROUM'];
    this.tallest.slice(0,6).forEach(([x,z,w,h,d,a],i)=>{ const s=textSprite(512,128,4); setSprite(s,signs[i],'rgba(20,10,40,.85)',['#ff4fd8','#2bffd5','#ffd23f','#ff8f5a','#8fd0ff','#b8ff6a'][i]); s.position.set(x,h+2.6,z); sc.add(s); });
    // lampadaires (instanciés)
    const lp=[]; for(let i=0;i<N;i+=22){ const s=(i/22)%2?1:-1; lp.push([T.px[i]+T.nx[i]*s*(RC_HW+2.4),T.py[i],T.pz[i]+T.nz[i]*s*(RC_HW+2.4),T.px[i]+T.nx[i]*s*(RC_HW-0.3),T.pz[i]+T.nz[i]*s*(RC_HW-0.3)]); }
    const poles=new THREE.InstancedMesh(box(0.28,1,0.28),lam('#2b2d42'),lp.length*2), bulbs=new THREE.InstancedMesh(sph(0.42),matC('rcbulb',()=>new THREE.MeshBasicMaterial({color:'#fff3c4'})),lp.length);
    lp.forEach(([x,y,z,bx,bz],n)=>{ mtx.compose(v.set(x,y+3.5-1.2,z),q.identity(),sv.set(1,9.4,1)); poles.setMatrixAt(n*2,mtx);
      const a=Math.atan2(bx-x,bz-z), L=Math.hypot(bx-x,bz-z); q.setFromAxisAngle(up,a); mtx.compose(v.set((x+bx)/2,y+8.1,(z+bz)/2),q,sv.set(1,0.25,L)); poles.setMatrixAt(n*2+1,mtx);
      mtx.compose(v.set(bx,y+7.8,bz),q.identity(),sv.set(1,0.7,1)); bulbs.setMatrixAt(n,mtx); });
    [poles,bulbs].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.frustumCulled=false; sc.add(m); }); poles.castShadow=true;
    // piliers sous les ponts
    const pil=[]; for(let i=0;i<N;i+=9) if(T.py[i]>1.4) for(const s of [1,-1]) pil.push([T.px[i]+T.nx[i]*s*(RC_HW-1.2),T.py[i],T.pz[i]+T.nz[i]*s*(RC_HW-1.2)]);
    if(pil.length){ const pm=new THREE.InstancedMesh(cyl(0.7,0.8,1,10),texC('stone','#d8d0e8'),pil.length); pil.forEach(([x,y,z],n)=>{ mtx.compose(v.set(x,(y-1.2)/2,z),q.identity(),sv.set(1,Math.max(0.1,y-1.2),1)); pm.setMatrixAt(n,mtx); }); pm.instanceMatrix.needsUpdate=true; pm.castShadow=true; sc.add(pm); }
    // palmiers (troncs et feuilles instanciés) sur la plage et dans les parcs
    const pal=[]; for(let x=-230;x<260;x+=13+rnd()*8) pal.push([x,-28-rnd()*12,6+rnd()*4]);
    for(let t=0;t<260&&pal.length<90;t++){ const x=-200+rnd()*420, z=-10+rnd()*220, c=cell(x,z); if(c>=0&&!occ[c]){ pal.push([x,z,6+rnd()*4]); occ[c]=1; } }
    const tr=new THREE.InstancedMesh(box(0.5,1,0.5),lam('#a8763f'),pal.length), lf=new THREE.InstancedMesh(box(3.0,0.12,0.8),lam('#2f9e48'),pal.length*6);
    pal.forEach(([x,z,h],n)=>{ mtx.compose(v.set(x,h/2,z),q.identity(),sv.set(1,h,1)); tr.setMatrixAt(n,mtx);
      for(let k=0;k<6;k++){ const a=k/6*TAU+n; q.setFromEuler(new THREE.Euler(0,a,-0.35,'YXZ')); mtx.compose(v.set(x+Math.cos(a)*0,h,z),q,sv.set(1,1,1)); const o=new THREE.Matrix4().makeTranslation(1.3,0,0); mtx.multiply(o); lf.setMatrixAt(n*6+k,mtx); } });
    [tr,lf].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.castShadow=true; m.frustumCulled=false; sc.add(m); });
    addClouds(this,10,[60,220],[60,90],[-120,260]);
  },
  mkPickups(){
    const T=this.T, N=T.N; this.picks=[];
    const nm=matC('rcnit',()=>new THREE.MeshLambertMaterial({color:'#4fd8ff',emissive:'#1aa0d0'}));
    for(const i of [70,190,300,430,560,640]) for(const o of [-4,4]){ if(i>=N) continue; const g=new THREE.Group(); const c=mk(cyl(0.4,0.4,1.1,12),nm); c.position.y=1.2; g.add(c); const cap=mk(cyl(0.22,0.22,0.3,10),lam('#ffffff')); cap.position.y=1.9; g.add(cap);
      g.position.set(T.px[i]+T.nx[i]*o,T.py[i],T.pz[i]+T.nz[i]*o); this.scene.add(g); this.picks.push({g,k:'n',x:g.position.x,z:g.position.z,y:T.py[i],on:true}); }
    for(const i0 of [35,150,250,370,500,600]) for(let k=0;k<5;k++){ const i=(i0+k*3)%N, o=Math.sin(k*0.9)*3; const g=new THREE.Group(); const m=mk(cyl(0.45,0.45,0.1,16),coinMat()); m.rotation.x=Math.PI/2; m.position.y=1.2; g.add(m);
      g.position.set(T.px[i]+T.nx[i]*o,T.py[i],T.pz[i]+T.nz[i]*o); this.scene.add(g); this.picks.push({g,k:'c',x:g.position.x,z:g.position.z,y:T.py[i],on:true}); }
  },
  mkSkids(){ const m=rcOwn(new THREE.MeshBasicMaterial({color:'#15131f',transparent:true,opacity:0.45,depthWrite:false})); this.skids=[]; this.skI=0;
    for(let i=0;i<70;i++){ const s=new THREE.Mesh(geoC('rcsk',()=>new THREE.PlaneGeometry(0.34,1.0)),m); s.rotation.order='YXZ'; s.rotation.x=-Math.PI/2; s.visible=false; this.scene.add(s); this.skids.push(s); } },
  // position sur la piste : indice le plus proche, décalage latéral et hauteur de la route
  trackAt(o,x,z){
    const T=this.T, N=T.N; let bi=o.i, bd=1e9;
    for(let d=-30;d<=30;d++){ const i=((o.i+d)%N+N)%N, dx=x-T.px[i], dz=z-T.pz[i], q=dx*dx+dz*dz; if(q<bd){ bd=q; bi=i; } }
    o.i=bi; const dx=x-T.px[bi], dz=z-T.pz[bi]; o.al=dx*T.tx[bi]+dz*T.tz[bi]; o.off=dx*T.nx[bi]+dz*T.nz[bi];
    const j=o.al>=0?(bi+1)%N:(bi-1+N)%N, f=Math.min(1,Math.abs(o.al)/T.sp); o.ry=T.py[bi]+(T.py[j]-T.py[bi])*f;
    return bi;
  },
  useNitro(){ const c=this.car; if(this.phase!=='race') return;
    if(this.nitro<0.3){ sfx('nope'); const b=$('rcNB'); if(b&&b.classList){ b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }
      if(!(this.time<(this.nopeT||0))){ this.nopeT=(this.time||0)+3; toast('🔥 Le turbo se recharge… Ramasse les bidons bleus ou dérape !'); } return; }
    const full=this.nitro>=0.99, was=c.nitT>0&&c.full; this.nitro-=full?this.nitro:0.33; c.nitT=Math.max(c.nitT,0)+(full?4:2.5)*(this.pk.nitro||1); c.full=full||was;
    c.spd=Math.max(c.spd,Math.min(c.spd+8,RCT.nit)); this.kick=0.6; this.shake=Math.max(this.shake,0.35); rcWhoosh(full); vib(full?90:45);
    banner(full?'🔥 SUPER TURBO !':'🔥 TURBO !'); },
  onAction(){ this.useNitro(); },
  onKey(code){ if(code==='KeyN') this.useNitro(); },
  onBtn(k,on){ if(k==='nitro'&&on) this.useNitro(); if(k==='drift') this.btn.drift=on; },
  update(dt){
    const T=this.T, N=T.N, c=this.car;
    P.onGround=true; P.vx=P.vz=0;
    if(this.phase==='pick'||this.phase==='menu'){ this.placeAIs(dt); return; }
    if(this.slowT>0){ this.slowT-=dt; dt*=0.35; }
    if(this.phase==='count'){ this.cnt-=dt; const n=Math.ceil(this.cnt-0.6);
      if(n!==this.lastC&&n>=0){ this.lastC=n; if(n>0){ banner(String(n)); tone(440,440,0.18,'square',0.06); } else { banner('🏁 PARTEZ !'); tone(880,880,0.4,'square',0.07); this.phase='race'; } } }
    const racing=this.phase==='race'||this.phase==='done';
    if(this.phase==='race'){ this.raceT+=dt; this.nitro=Math.min(1,this.nitro+dt*0.022); }
    // ---- commandes ----
    const auto=this.phase==='done';
    const jx=auto?0:inp.x, jy=auto?0:inp.y; let st=clamp(jx*1.4,-1,1); const brake=jy<-0.6&&Math.abs(jy)>Math.abs(jx)*0.9, dHeld=!auto&&(this.btn.drift||keys.has('Space')||keys.has('ShiftLeft')||keys.has('ShiftRight'));
    if(auto){ const ta=Math.atan2(T.tx[(c.i+8)%N],T.tz[(c.i+8)%N]); let d=((ta-c.h+Math.PI)%TAU+TAU)%TAU-Math.PI; st=clamp(-d*2.5-c.off*0.05,-1,1); }
    this.lastSt=st;
    // ---- vitesse ----
    const pk=this.pk||{}; let tgt=racing?RCT.top*(pk.top||1):0;
    if(c.nitT>0){ tgt=RCT.nit*(pk.top||1)*(c.full?1.08:1); c.nitT-=dt; if(c.nitT<=0) c.full=false; }
    if(brake) tgt=Math.min(tgt,9); if(c.drift) tgt*=0.94; if(auto) tgt=RCT.top*0.7;
    const ak=tgt>c.spd?(c.nitT>0?3.2:RCT.acc):(brake?2.6:0.9); c.spd+=(tgt-c.spd)*Math.min(1,ak*dt);
    // ---- direction et dérapage ----
    const sf=clamp(c.spd/10,0,1), tr=RCT.turn*(pk.grip||1)*(1-Math.min(0.18,c.spd/260));
    c.h-=st*tr*sf*dt*(c.drift?1.5:1)*(c.air?0.7:1);
    // aide au volant : dans un virage, le bolide suit déjà une partie de la route (toute la courbe si on tourne du bon côté)
    if(!auto&&S.ez.drive!==false){ let kk=0; for(let d=0;d<6;d++) kk+=T.k[(c.i+d)%N]; kk/=6;
      const ta=Math.atan2(T.tx[c.i],T.tz[c.i]), he=((c.h-ta+Math.PI)%TAU+TAU)%TAU-Math.PI;
      if(Math.abs(he)<1.2) c.h+=kk*c.spd*dt*(st*kk<0?1:0.6); }
    const want=dHeld&&Math.abs(st)>0.25&&c.spd>14&&!c.air;
    if(want&&!c.drift){ c.drift=true; c.dDir=Math.sign(st); tone(300,180,0.25,'sawtooth',0.03); }
    if(c.drift&&(!dHeld||c.spd<10||Math.abs(st)<0.1)){ c.drift=false; }
    c.vh=angLerp(c.vh,c.h,Math.min(1,(c.drift?1.9:9)*dt));
    if(c.drift){ this.nitro=Math.min(1,this.nitro+dt*0.3); this.skT-=dt; if(this.skT<=0){ this.skT=0.05; this.skidMark(); } }
    c.x+=Math.sin(c.vh)*c.spd*dt; c.z+=Math.cos(c.vh)*c.spd*dt;
    // ---- murs : la voiture touche le mur coloré et glisse le long ----
    this.trackAt(c,c.x,c.z); const lim=RC_HW+0.35;
    if(Math.abs(c.off)>lim){ const s=Math.sign(c.off), i=c.i, nx=T.nx[i], nz=T.nz[i];
      c.off=s*lim; c.x=T.px[i]+T.tx[i]*c.al+nx*c.off; c.z=T.pz[i]+T.tz[i]*c.al+nz*c.off;
      const vx=Math.sin(c.vh)*c.spd, vz=Math.cos(c.vh)*c.spd, vn=(vx*nx+vz*nz)*s;
      if(vn>0){ const tx=vx-nx*s*vn*1.12, tz=vz-nz*s*vn*1.12, sp=Math.hypot(tx,tz), imp=vn/Math.max(1,c.spd);
        if(sp>0.5) c.vh=Math.atan2(tx,tz); c.spd=sp*(1-0.22*imp); c.h=angLerp(c.h,c.vh,Math.min(1,0.2+imp*0.5));
        if(this.time>c.wallT&&vn>3){ c.wallT=this.time+0.35; this.shake=Math.min(0.5,0.1+imp*0.5); sfx('hit'); vib(25); burst(this.scene,c.x+nx*s*1.1,c.y+0.7,c.z+nz*s*1.1,'#ffd23f',8,5,true); } } }
    c.ry+=this.rampH(c.i,c.al/T.sp,c.off);
    // ---- hauteur, sauts ----
    // le bolide colle à la route sur les bosses (moins de vols involontaires), sauf après un tremplin
    const prevAir=c.air; c.vy-=(this.time<(c.rampT||0)+1.2?30:30+c.spd*0.5)*dt; c.y+=c.vy*dt;
    if(c.y<=c.ry){ if(c.air&&c.airT>0.45){ this.shake=0.4; sfx('boom'); this.nitro=Math.min(1,this.nitro+0.12); if(c.airT>0.8) banner('🦘 Super saut !'); } c.vy=Math.max(c.vy,(c.ry-c.prevRy)/Math.max(dt,1e-3)); if(c.vy<0) c.vy=0; c.y=c.ry; c.air=false; c.airT=0; }
    else if(c.y>c.ry+0.12){ c.air=true; c.airT+=dt; this.nitro=Math.min(1,this.nitro+dt*0.1); }
    c.prevRy=c.ry;
    // ---- tours et rang ----
    const pi=c.pi===undefined?c.i:c.pi;
    if(c.i>=N*0.45&&c.i<=N*0.55) c.cp=true;
    if(pi>N*0.8&&c.i<N*0.2&&c.cp){ c.lap++; c.cp=false;
      if(c.lap>1){ const lt=this.raceT-c.lapT; if(!c.best||lt<c.best) c.best=lt; } c.lapT=this.raceT;
      for(const p of this.picks) p.on=true;
      if(this.mode!=='elim'){ if(c.lap===this.laps) banner('🔔 Dernier tour !'); else if(c.lap>1&&c.lap<=this.laps) banner('🏁 Tour '+c.lap+' / '+this.laps); }
      if(c.lap>this.laps&&this.phase==='race') this.finish(); }
    if(pi<N*0.2&&c.i>N*0.8){ c.lap--; c.cp=true; }
    c.pi=c.i;
    // ---- coincé ou à l'envers ----
    if(this.phase==='race'){ const ta=Math.atan2(T.tx[c.i],T.tz[c.i]), dd=Math.abs(((c.h-ta+Math.PI)%TAU+TAU)%TAU-Math.PI);
      c.wrong=dd>2.1?c.wrong+dt:0; if(c.wrong>1.2&&c.wrong-dt<=1.2) banner('↩️ Mauvais sens : fais demi-tour !');
      c.stuck=c.spd<3?c.stuck+dt:0; if(c.wrong>4||c.stuck>3) this.respawn(); }
    // ---- ramassage ----
    for(const p of this.picks){ if(!p.on) continue; if(Math.hypot(p.x-c.x,p.z-c.z)<2.4&&Math.abs(p.y-c.y)<3){ p.on=false;
      if(p.k==='n'){ this.nitro=Math.min(1,this.nitro+0.34); sfx('gem'); burst(this.scene,p.x,p.y+1.2,p.z,'#4fd8ff',8,4,true); } else { addCoins(1); sfx('coin'); } } }
    for(const p of this.picks){ p.g.visible=p.on; if(p.on) p.g.rotation.y+=dt*2.5; }
    this.bonusTick(dt); this.modeTick(dt);
    // ---- adversaires ----
    this.placeAIs(dt);
    this.placeCar();
    // ---- effets ----
    if(c.drift){ const rx=c.x-Math.sin(c.h)*1.8, rz=c.z-Math.cos(c.h)*1.8; if(Math.random()<0.5) burst(this.scene,rx+rand(-0.8,0.8),c.y+0.3,rz,'#d8d4e8',1,1.5); }
    if(c.nitT>0){ const bx=c.x-Math.sin(c.h)*4.4, bz=c.z-Math.cos(c.h)*4.4, r=Math.random(); burst(this.scene,bx+rand(-0.5,0.5),c.y+0.55,bz+rand(-0.5,0.5),c.full?(r<0.5?'#ff8a2a':'#ffd23f'):(r<0.5?'#7fe6ff':'#ffffff'),1,1.4,true); }
    this.streakTick(dt); this.kick=Math.max(0,(this.kick||0)-dt);
    engineSet(clamp(c.spd/RCT.nit,0,1)); this.shake=Math.max(0,this.shake-dt*1.6);
  },
  placeCar(){
    const c=this.car, T=this.T, pc=this.pcar;
    if(!c.air){ const N=T.N, a=(c.i+3)%N, b=(c.i-3+N)%N; c.pitch=lerp(c.pitch,-Math.atan2(T.py[a]-T.py[b],6*T.sp),0.3); }
    else c.pitch=lerp(c.pitch,-Math.atan2(c.vy,Math.max(8,c.spd))*0.5,0.1);
    const slip=((c.h-c.vh+Math.PI)%TAU+TAU)%TAU-Math.PI; c.roll=lerp(c.roll,clamp(-slip*0.35+(inp.x||0)*0.04,-0.12,0.12),0.15);
    if(pc){ pc.g.position.set(c.x,c.y,c.z); pc.g.rotation.set(c.pitch,c.h,c.roll);
      for(const w of pc.wh){ w.sp.rotation.x+=c.spd*0.05; if(w.front) w.pv.rotation.y=-(inp.x||0)*0.45; }
      const on=c.nitT>0; if(pc.fo&&pc.foF!==!!c.full){ pc.foF=!!c.full; pc.fo.color.set(c.full?'#ff6a1a':'#3f7bff'); }
      for(const f of pc.fl){ f.visible=on; if(on){ const L=(c.full?1.5:1.1)+Math.random()*0.45+(this.kick||0)*0.8, w=0.9+Math.random()*0.25; f.scale.set(w,L,w); } } }
    // le héros est assis dans le bolide
    const sx=-0.25; P.x=c.x+Math.sin(c.h)*sx; P.z=c.z+Math.cos(c.h)*sx; P.y=c.y+0.46; P.yaw=c.h;
  },
  placeAIs(dt){
    const T=this.T, N=T.N, c=this.car, pprog=this.prog();
    for(const a of this.ais){
      if(a.out){ a.car.g.visible=false; a.A.root.visible=false; continue; }
      if(this.phase==='race'||this.phase==='done'){
        const i=((Math.floor(a.s)%N)+N)%N; let km=0; for(let d=0;d<30;d+=3) km=Math.max(km,Math.abs(T.k[(i+d)%N]));
        let tgt=RCT.top*a.base*clamp(1-km*3.5,0.72,1); const dp=pprog-a.s;
        if(dp>120) tgt*=1.3; else if(dp>45) tgt*=1.12; else if(dp<-70) tgt*=0.9;
        a.nT-=dt; if(a.nT<=0){ a.nT=rand(7,14); a.nit=2; } if(a.nit>0){ a.nit-=dt; tgt*=1.3; }
        if(a.crash>0){ a.crash-=dt; tgt*=0.25; }
        if(a.padT>0){ a.padT-=dt; tgt*=1.3; }
        a.spd+=(tgt-a.spd)*Math.min(1,(a.padT>0?2:0.8)*dt);
        a.laneT-=dt; if(a.laneT<=0){ a.laneT=rand(2.5,5.5); a.to=rand(-6.4,6.4); }
        a.o+=(a.to-a.o)*Math.min(1,1.5*dt);
        a.s+=a.spd*dt/T.sp;
        if(!a.fin&&a.s>=this.laps*N){ a.fin=this.raceT||1; }
      }
      const i=((Math.floor(a.s)%N)+N)%N, j=(i+1)%N, f=a.s-Math.floor(a.s);
      a.x=lerp(T.px[i],T.px[j],f)+T.nx[i]*a.o; a.z=lerp(T.pz[i],T.pz[j],f)+T.nz[i]*a.o; const ry=lerp(T.py[i],T.py[j],f)+this.rampH(i,f,a.o);
      a.vy-=30*dt; a.y+=a.vy*dt; if(a.y<=ry){ a.vy=Math.max(0,(ry-(a.pry===undefined?ry:a.pry))/Math.max(dt,1e-3)); a.y=ry; } a.pry=ry;
      a.h=Math.atan2(T.tx[i],T.tz[i])+(a.crash>0&&!a.flip?a.crash*5:0);
      let fr=0, fy=0; if(a.flip>0){ a.flip-=dt; const u=1-a.flip/1.5; fr=u*TAU*1.5; fy=Math.sin(Math.min(1,u)*Math.PI)*4.5; if(a.flip<=0){ a.flip=0; a.s-=10; } }
      a.car.g.position.set(a.x,a.y+fy,a.z); a.car.g.rotation.set(0,a.h,fr);
      for(const w of a.car.wh) w.sp.rotation.x+=a.spd*0.05;
      for(const fl of a.car.fl) fl.visible=a.nit>0;
      a.A.root.visible=!a.flip; a.A.root.position.set(a.x-Math.sin(a.h)*0.25,a.y+0.46,a.z-Math.cos(a.h)*0.25); a.A.root.rotation.set(0,a.h,0); animAvatar(a.A,dt,0,true);
    }
    // les bolides se poussent ; un bon coup fait faire un tonneau à l'adversaire (accrochage)
    if(this.phase==='race') for(const a of this.ais){ if(a.out||a.flip) continue; const dx=a.x-c.x, dz=a.z-c.z, d=Math.hypot(dx,dz);
      if(d<2.6&&d>0.01&&Math.abs(a.y-c.y)<2){ const i=((Math.floor(a.s)%N)+N)%N, push=(2.6-d)/2, lat=(dx*T.nx[i]+dz*T.nz[i])/d, M=this.mass||1;
        a.o=clamp(a.o+lat*push*M,-RC_HW+0.8,RC_HW-0.8); c.x-=dx/d*push/M; c.z-=dz/d*push/M;
        const rel=c.spd-a.spd, fwd=(dx*Math.sin(c.vh)+dz*Math.cos(c.vh))/d, st=this.lastSt||0, side=Math.abs(lat)>0.5&&Math.sign(st)===-Math.sign(lat)&&Math.abs(st)>0.45&&c.spd>16;
        if(a.crash<=0&&(c.shield>0||(rel>3.5&&fwd>0.3)||side||(M>1.3&&c.spd>20))) this.takedown(a);
        else if(this.time>(a.hitT||0)){ a.hitT=this.time+0.4; c.spd*=0.97; sfx('hit'); } } }
    for(let x=0;x<this.ais.length;x++) for(let y=x+1;y<this.ais.length;y++){ const a=this.ais[x], b=this.ais[y];
      if(!a.out&&!b.out&&Math.abs(a.s-b.s)<4&&Math.abs(a.o-b.o)<2.4){ const s=a.o<b.o?-1:1; a.to=clamp(a.o+s*3,-6.4,6.4); b.to=clamp(b.o-s*3,-6.4,6.4); } }
  },
  prog(){ const c=this.car; return (c.lap-1)*this.T.N+c.i; },
  place(){ if(this.done) return this.fplace; const p=this.prog(); let r=1; for(const a of this.ais) if(!a.out&&(a.fin||a.s>p)) r++; return Math.min(1+this.ais.length,r); },
  skidMark(){ const c=this.car; for(const s of [-1,1]){ const m=this.skids[this.skI++%this.skids.length]; const x=c.x-Math.sin(c.h)*1.35+Math.cos(c.h)*s*1.0, z=c.z-Math.cos(c.h)*1.35-Math.sin(c.h)*s*1.0;
    m.position.set(x,c.y+0.05,z); m.rotation.y=c.vh; m.visible=true; } },
  respawn(){ const T=this.T, c=this.car, i=c.i; c.x=T.px[i]; c.z=T.pz[i]; c.y=T.py[i]+0.5; c.vy=0; c.h=c.vh=Math.atan2(T.tx[i],T.tz[i]); c.spd=10; c.stuck=0; c.wrong=0; banner('🔁 Retour sur la piste'); },
  finish(lost){
    if(this.mode==='trial') this.ghostSave();
    const place=lost?1+this.ais.filter(a=>!a.out).length:this.place(); this.fplace=place; this.phase='done'; this.done=true; const c=this.car;
    let coins=Math.max(0,(7-place)*8)+this.td*3+(place===1?30:0); if(this.mode==='trial') coins=10+(this.ghostBeat?25:0); if(this.mode==='elim') coins=lost?5+this.td*3:60+this.td*3;
    addCoins(coins); S.race.n=(S.race.n||0)+1; S.race.td=(S.race.td||0)+this.td;
    const won=this.mode==='trial'?true:this.mode==='elim'?!lost:place===1;
    if(won){ if(this.mode!=='trial'){ S.race.wins=(S.race.wins||0)+1; } const bk=this.circ; S.race.bt=S.race.bt||{}; if(this.mode!=='elim'&&(!S.race.bt[bk]||this.raceT<S.race.bt[bk])) S.race.bt[bk]=this.raceT;
      if(!S.race.best||this.raceT<S.race.best) S.race.best=this.raceT; sfx('win'); confetti(this.scene,c.x,c.y+3,c.z); if(PA) PA.waveT=4; }
    save(); engineSet(0.3);
    if(this.mode==='champ') return this.champResult(place,coins);
    const C=RC_CIRC[this.circ], stats=[['Circuit',C.ic+' '+C.n],['Temps',fmtTime(this.raceT)],['Meilleur tour',c.best?fmtTime(c.best):'-']];
    if(this.mode==='trial') stats.push(['Record',this.ghostBeat?'🎉 Nouveau record !':(this.ghostT?fmtTime(this.ghostT):'-')]); else stats.unshift(['Place',place+'e / '+(1+this.ais.length)]);
    stats.push(['Accrochages',this.td],['Pièces gagnées','+'+coins]);
    showResult({icon:this.mode==='elim'?(lost?'💥':'🏆'):this.mode==='trial'?'⏱️':place===1?'🏆':place<=3?'🥈':'🏁',
      title:this.mode==='elim'?(lost?'Éliminé !':'Dernier survivant !'):this.mode==='trial'?(this.ghostBeat?'Nouveau record !':'Contre-la-montre'):place===1?'Victoire !':'Arrivée : '+place+'e',
      sub:(this.hero?this.hero.n+' · ':'')+RC_MODES[this.mode].n,stats});
  },
  camUpd(dt){
    const c=this.car; let tx, ty, tz, lx, ly, lz;
    if(this.phase==='pick'||this.phase==='menu'){ const a=this.time*0.25; tx=c.x+Math.cos(a)*16; tz=c.z+Math.sin(a)*16; ty=c.y+6; lx=c.x; ly=c.y+1; lz=c.z; }
    else { const fx=Math.sin(c.h), fz=Math.cos(c.h), d=8.6+Math.min(c.spd,36)*0.055+(this.kick||0)*1.5; tx=c.x-fx*d; tz=c.z-fz*d; ty=c.y+3.3+c.spd*0.02; lx=c.x+fx*6; ly=c.y+1.3; lz=c.z+fz*6;
      /* dans les virages, la caméra regarde aussi où va la route (on voit le virage arriver) */
      const T=this.T; if(T&&this.phase!=='done'){ const N=T.N, j=(c.i+14)%N, ta=Math.atan2(T.tx[c.i],T.tz[c.i]), he=Math.abs(((c.h-ta+Math.PI)%TAU+TAU)%TAU-Math.PI);
        if(he<1.0){ const w=0.45*(1-he); lx+=(T.px[j]-lx)*w; lz+=(T.pz[j]-lz)*w; ly+=(T.py[j]+1.3-ly)*w*0.5; } }
      if(!this._cp) this._la=null; const la=this._la||(this._la={x:lx,y:ly,z:lz}), kl=damp(6,dt); la.x=lerp(la.x,lx,kl); la.y=lerp(la.y,ly,kl); la.z=lerp(la.z,lz,kl); lx=la.x; ly=la.y; lz=la.z; }
    const k=this.phase==='pick'||this.phase==='menu'?1:damp(7,dt);
    if(!this._cp){ this._cp=new THREE.Vector3(tx,ty,tz); } const cp=this._cp; cp.x=lerp(cp.x,tx,k); cp.y=lerp(cp.y,ty,damp(5,dt)); cp.z=lerp(cp.z,tz,k);
    if(this.phase!=='pick'&&this.phase!=='menu'&&this.T){ const o=this._co||(this._co={i:c.i}), T=this.T; if(Math.abs(o.i-c.i)>40) o.i=c.i; this.trackAt(o,cp.x,cp.z); const lim=RC_HW+0.6;
      if(Math.abs(o.off)>lim){ const e=o.off-Math.sign(o.off)*lim; cp.x-=T.nx[o.i]*e; cp.z-=T.nz[o.i]*e; } }
    const sh=(this.shake+(c.nitT>0&&this.phase==='race'?0.07:0))*0.5; camera.position.set(cp.x+rand(-sh,sh),cp.y+rand(-sh,sh),cp.z+rand(-sh,sh)); camera.lookAt(lx,ly,lz);
    const fov=clamp(62+c.spd*0.3+(c.nitT>0?(c.full?18:14):0),60,96); if(Math.abs(camera.fov-fov)>0.05){ camera.fov=lerp(camera.fov,fov,damp(4,dt)); camera.updateProjectionMatrix(); }
    cam.px=camera.position.x; cam.py=camera.position.y; cam.pz=camera.position.z;
    if(PA){ PA.root.rotation.set(c.pitch,c.h,c.roll); }
  },
  hud(){
    const c=this.car; setText('rcLap',this.mode==='elim'?'Tour '+Math.max(1,c.lap):clamp(c.lap,1,this.laps)+'/'+this.laps); setText('rcPos',this.phase==='pick'||this.phase==='menu'?'-':this.place()+'/'+(1+this.ais.filter(a=>!a.out).length)); this.hudX(); setText('rcTime',fmtTime(this.raceT));
    setText('rcKmh',Math.round(c.spd*7.2)); const nb=$('rcNit'); if(nb){ nb.style.width=Math.round(this.nitro*100)+'%'; nb.parentNode&&nb.parentNode.classList&&nb.parentNode.classList.toggle('full',this.nitro>=0.99); }
    const tb=c.nitT>0, ln=$('rcLines'); if(ln){ ln.style.opacity=tb?'1':'0'; ln.classList&&ln.classList.toggle('go',tb); }
    const bo=$('rcBoost'); if(bo){ bo.style.opacity=tb?(c.full?'1':'0.8'):'0'; bo.classList&&bo.classList.toggle('full',!!c.full); }
    const sp=$('rcSpd'); if(sp&&sp.classList) sp.classList.toggle('turbo',tb);
    const b=$('rcNB'); if(b&&b.style){ const n=Math.floor(this.nitro/0.33+1e-6); b.style.setProperty('--p',String(Math.round(this.nitro*100)));
      b.classList.toggle('ok',this.nitro>=0.3); b.classList.toggle('on',tb); b.classList.toggle('max',this.nitro>=0.99); setText('rcCh',this.nitro>=0.99?'MAX':n>0?'×'+n:''); }
    this.drawMap();
  },
  drawMap(){
    const cv=$('rcMap'); if(!cv||!cv.getContext) return; const g=cv.getContext('2d'), T=this.T, W=cv.width, H=cv.height;
    if(!this.mapB){ let a=1e9,b=-1e9,e=1e9,f=-1e9; for(let i=0;i<T.N;i+=4){ a=Math.min(a,T.px[i]); b=Math.max(b,T.px[i]); e=Math.min(e,T.pz[i]); f=Math.max(f,T.pz[i]); } const sc=Math.min((W-24)/(b-a),(H-24)/(f-e)); this.mapB={a,e,sc,ox:(W-(b-a)*sc)/2,oz:(H-(f-e)*sc)/2}; }
    const B=this.mapB, X=x=>B.ox+(x-B.a)*B.sc, Z=z=>H-B.oz-(z-B.e)*B.sc;
    if(!this.mapBg){ const b=makeCanvas(W,H), q=b.getContext('2d'); q.fillStyle='rgba(29,24,70,.55)'; q.fillRect(0,0,W,H); q.strokeStyle='#ffffff'; q.lineWidth=7; q.lineJoin='round'; q.beginPath();
      for(let i=0;i<=T.N;i+=4){ const k=i%T.N; if(!i) q.moveTo(X(T.px[k]),Z(T.pz[k])); else q.lineTo(X(T.px[k]),Z(T.pz[k])); } q.closePath(); q.stroke(); q.fillStyle='#ffd23f'; q.fillRect(X(T.px[0])-3,Z(T.pz[0])-6,6,12); this.mapBg=b; }
    g.clearRect(0,0,W,H); g.drawImage(this.mapBg,0,0);
    for(const a of this.ais){ if(a.out) continue; g.fillStyle='#ff4f8b'; g.beginPath(); g.arc(X(a.x),Z(a.z),6,0,TAU); g.fill(); }
    if(this.gh&&this.gh.vis){ g.fillStyle='rgba(160,232,255,.9)'; g.beginPath(); g.arc(X(this.gh.x),Z(this.gh.z),6,0,TAU); g.fill(); }
    const c=this.car; g.fillStyle='#ffd23f'; g.strokeStyle='#1d1846'; g.lineWidth=3; g.beginPath(); g.arc(X(c.x),Z(c.z),8,0,TAU); g.fill(); g.stroke();
  },
  // virages serrés : panneaux à chevrons sur le mur extérieur, flèches dans le sens du virage
  mkChev(){
    const T=this.T, N=T.N, sc=this.scene, R=i=>1/Math.max(1e-6,Math.abs(T.k[(i+N)%N])), mins=[];
    const cand=[]; for(let i=0;i<N;i++){ const r=R(i); if(r<32&&r<=R(i-1)&&r<=R(i+1)) cand.push(i); }
    cand.sort((a,b)=>R(a)-R(b)).forEach(i=>{ if(!mins.some(m=>{ const d=((m-i)%N+N)%N; return Math.min(d,N-d)<26&&Math.sign(T.k[m])===Math.sign(T.k[i]); })) mins.push(i); });
    const tex=dir=>rcTex(128,64,(g,w,h)=>{ g.fillStyle='#e63946'; g.fillRect(0,0,w,h); g.fillStyle='#ffffff'; g.fillRect(0,0,w,5); g.fillRect(0,h-5,w,5);
      for(let k=0;k<3;k++){ const x0=14+k*36; g.beginPath(); if(dir>0){ g.moveTo(x0,10); g.lineTo(x0+16,10); g.lineTo(x0+34,h/2); g.lineTo(x0+16,h-10); g.lineTo(x0,h-10); g.lineTo(x0+18,h/2); }
        else { g.moveTo(x0+34,10); g.lineTo(x0+18,10); g.lineTo(x0,h/2); g.lineTo(x0+18,h-10); g.lineTo(x0+34,h-10); g.lineTo(x0+16,h/2); } g.closePath(); g.fill(); } });
    const mat={}, M=dir=>mat[dir]||(mat[dir]=rcOwn(new THREE.MeshBasicMaterial({map:tex(dir),side:THREE.DoubleSide}))), geo=geoC('rcchev',()=>new THREE.PlaneGeometry(2.7,1.35));
    this.chev=mins.map(m=>{ const s=Math.sign(T.k[m])||1; for(const d of [-20,-13,-6,1,8]){ const i=((m+d)%N+N)%N, o=s*(RC_HW+1.3);
        const p=new THREE.Mesh(geo,M(-s)); p.position.set(T.px[i]+T.nx[i]*o,T.py[i]+1.75,T.pz[i]+T.nz[i]*o); p.rotation.y=Math.atan2(-s*T.nx[i],-s*T.nz[i]); sc.add(p); } return m; });
  },
  // traits de vitesse qui défilent autour du bolide pendant le turbo
  mkStreaks(){ const m=rcOwn(new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})), g=geoC('rcstr',()=>new THREE.BoxGeometry(0.06,0.06,4.5));
    this.strM=m; this.strA=0; this.str=[];
    for(let k=0;k<36;k++){ const s=new THREE.Mesh(g,m); s.visible=false; s.frustumCulled=false; this.scene.add(s); this.str.push({m:s,z:rand(-6,46),lat:(Math.random()<0.5?-1:1)*rand(2.5,10),y:rand(0.4,6)}); } },
  streakTick(dt){ const c=this.car; if(!this.str) return; const on=c.nitT>0&&this.phase==='race'; this.strA=clamp(this.strA+(on?dt*4:-dt*2.5),0,1);
    const a=this.strA; this.strM.opacity=a*0.6; this.strM.color.set(c.full?'#ffd9a0':'#dff6ff');
    const fx=Math.sin(c.h), fz=Math.cos(c.h), rx=-fz, rz=fx;
    for(const s of this.str){ s.m.visible=a>0.01; if(!s.m.visible) continue; s.z-=c.spd*1.6*dt;
      if(s.z<-8){ s.z=rand(32,48); s.lat=(Math.random()<0.5?-1:1)*rand(2.5,10); s.y=rand(0.4,6); }
      s.m.position.set(c.x+fx*s.z+rx*s.lat,c.y+s.y,c.z+fz*s.z+rz*s.lat); s.m.rotation.set(0,c.h,0); s.m.scale.z=1+c.spd*0.03; } },
  idle(dt){ this.update(dt); },
  stop(){ engineStop(true); for(const a of this.ais) disposeAvatar(a.A); camera.fov=60; camera.updateProjectionMatrix(); RC_CHAMP.stopT=performance.now(); }
};
/* ---------- menus, garage, bonus, modes (Turbo Bolides) ---------- */
{ const R=GAMES.race;
  R.tutoReady=function(){ return this.phase==='count'||this.phase==='race'||this.phase==='wait'; };
  R.raceMenu=function(){
    this.phase='menu'; this.showCar(S.race.car);
    const items=Object.keys(RC_MODES).map(k=>({ic:RC_MODES[k].ic,t:RC_MODES[k].n,d:RC_MODES[k].d,on:k===this.mode&&k!=='champ',cb:()=>{
      this.mode=k; if(k!=='champ'){ S.race.mode=k; save(); this.circMenu(); return; }
      this.cupMenu(); }}));
    const car=RC_CARS[S.race.car]||RC_CARS.eclair; items.push({ic:'🔧',t:'Garage',d:car.ic+' '+car.n+' · voitures et améliorations',bg:'#fff4d6',cb:()=>this.garage()});
    openChoice({title:'🏎️ Turbo Bolides',sub:'Comment veux-tu jouer ?',close:false,items});
  };
  R.circMenu=function(){
    const items=Object.keys(RC_CIRC).map(k=>{ const C=RC_CIRC[k], bt=S.race.bt&&S.race.bt[k]; return {ic:C.ic,t:C.n,d:bt?'🏆 Record : '+fmtTime(bt):'Pas encore de record',on:k===this.circ,cb:()=>this.useCirc(k)}; });
    items.push({ic:'⬅️',t:'Retour',d:'Changer de mode',cb:()=>this.raceMenu()});
    openChoice({title:RC_MODES[this.mode].ic+' '+RC_MODES[this.mode].n+' : quel circuit ?',close:false,items});
  };
  R.useCirc=function(k){ if(!RC_CHAMP.on){ S.race.circ=k; save(); }
    if(k!==this.circ||(this.builtMode==='trial')!==(this.mode==='trial')) this.rebuild(k); this.laps=this.mode==='elim'?99:RC_LAPS; this.afterMenu(); };
  R.afterMenu=function(){
    if(NET.role==='host'&&netLive()){ netShare('rcm',this.mode==='champ'?'race':this.mode); netShare('rcc',this.circ); netShare('rcgo',1); }
    if(this.mode==='trial') this.ghostLoad();
    this.phase='pick'; heroPick(this,'race',h=>this.chosen(h));
  };
  R.guestGo=function(){ const m=netGet('rcm','race'), c=netGet('rcc','ville'); this.mode=RC_MODES[m]&&m!=='champ'?m:'race';
    const k=RC_CIRC[c]?c:'ville'; if(k!==this.circ||(this.builtMode==='trial')!==(this.mode==='trial')) this.rebuild(k); this.laps=this.mode==='elim'?99:RC_LAPS; this.afterMenu(); };
  R.rebuild=function(k){
    const old=this.scene; if(PA&&PA.root.parent) PA.root.parent.remove(PA.root); NET.players.forEach(p=>netFreeP(p));
    for(const a of this.ais||[]) disposeAvatar(a.A); clearParts(); this.amb=[]; this.skyDome=null; this.pvCar=null; this.gh=null; this.shM=null; this.bon=null; this.ramps=null; disposeScene(old);
    this.scene=new THREE.Scene(); this.circ=k; this.mapBg=null; this.mapB=null; this._cp=null; this.setup(); if(PA) this.scene.add(PA.root); snapCam();
  };
  { const su=R.setup; R.setup=function(){ this.builtMode=this.mode; const r=su.apply(this,arguments); return r; }; }
  R.showCar=function(k){ const C=RC_CARS[k]||RC_CARS.eclair; if(this.pvCar) this.scene.remove(this.pvCar.g);
    if(this.phase!=='menu'){ this.pvCar=null; return; } const m=rcCarMesh(C.c,C.s), c=this.car; m.g.position.set(c.x,c.y,c.z); m.g.rotation.set(0,c.h,0); this.scene.add(m.g); this.pvCar=m; };
  { const ch=R.chosen; R.chosen=function(h){ if(this.pvCar){ this.scene.remove(this.pvCar.g); this.pvCar=null; } return ch.apply(this,arguments); }; }
  R.garageApply=function(car){ const u=S.race.up||{}, pk=Object.assign({top:1,grip:1,nitro:1},this.pk||{});
    pk.top*=car.top*(1+0.035*(u.eng||0)); pk.grip*=car.grip*(1+0.05*(u.grip||0)); pk.nitro*=car.nit*(1+0.12*(u.nit||0)); this.pk=pk; this.mass=car.mass*(1+0.12*(u.body||0)); };
  R.garage=function(){
    const own=S.race.cars, items=[];
    for(const k of Object.keys(RC_CARS)){ const C=RC_CARS[k], has=own.indexOf(k)>=0, sel=S.race.car===k;
      items.push({ic:C.ic,t:C.n,d:C.d,on:sel,lock:!!C.champ&&!has,tag:sel?'✅ Choisie':has?'Prendre':C.champ?'🏆':'🪙 '+C.price,cb:()=>{
        if(!has){ if(S.coins<C.price){ toast('🪙 Il te manque '+(C.price-S.coins)+' pièces'); sfx('nope'); this.garage(); return; } S.coins-=C.price; own.push(k); updateCoinsUI(true); sfx('buy'); }
        S.race.car=k; save(); toast(C.ic+' '+C.n+' : c\'est ta voiture !'); this.showCar(k); this.garage(); }}); }
    items.push({ic:'⚙️',t:'Améliorations',d:'Moteur, turbo, pneus, carrosserie',bg:'#e7efff',cb:()=>this.upgrades()});
    items.push({ic:'⬅️',t:'Retour',d:'Choisir le mode',cb:()=>this.raceMenu()});
    openChoice({title:'🔧 Garage · 🪙 '+S.coins,sub:'Touche une voiture pour la prendre',close:false,items});
  };
  R.upgrades=function(){
    const u=S.race.up, items=Object.keys(RC_UPS).map(k=>{ const U=RC_UPS[k], lv=u[k]||0, cost=(lv+1)*50, max=lv>=5;
      return {ic:U.ic,t:U.n+' '+'★'.repeat(lv)+'☆'.repeat(5-lv),d:U.d,tag:max?'MAX':'🪙 '+cost,cb:()=>{
        if(!max){ if(S.coins<cost){ toast('🪙 Il te manque '+(cost-S.coins)+' pièces'); sfx('nope'); } else { S.coins-=cost; u[k]=lv+1; updateCoinsUI(true); save(); sfx('buy'); toast(U.ic+' '+U.n+' : niveau '+(lv+1)+' !'); } }
        this.upgrades(); }}; });
    items.push({ic:'⬅️',t:'Retour',d:'Garage',cb:()=>this.garage()});
    openChoice({title:'⚙️ Améliorations · 🪙 '+S.coins,sub:'Elles servent pour toutes tes voitures',close:false,items});
  };
  /* ---------- bonus sur la piste : flèches, tremplins, boîtes surprises ---------- */
  R.mkBonus=function(){
    const T=this.T, N=T.N, sc=this.scene; this.bon=[]; this.ramps=[];
    const pt=rcTex(64,64,(g,w,h)=>{ g.fillStyle='#08325c'; g.fillRect(0,0,w,h); g.fillStyle='#5ff3ff'; for(const y0 of [6,34]){ g.beginPath(); g.moveTo(6,y0+22); g.lineTo(w/2,y0); g.lineTo(w-6,y0+22); g.lineTo(w-6,y0+30); g.lineTo(w/2,y0+10); g.lineTo(6,y0+30); g.fill(); } });
    const pm=rcOwn(new THREE.MeshBasicMaterial({map:pt}));
    for(const [f,o] of [[0.1,-3.6],[0.36,3.6],[0.6,0],[0.86,-3.6]]){ const i=Math.floor(f*N); sc.add(rcRibbon(T,o+2.2,o-2.2,0.07,0.07,4.8,pm,i,i+4)); this.bon.push({k:'pad',i,o,n:4}); }
    const rt=rcTex(32,32,(g,w,h)=>{ for(let k=0;k<4;k++){ g.fillStyle=k%2?'#1d1846':'#ffd23f'; g.fillRect(k*8,0,8,h); } }), rm=rcOwn(new THREE.MeshLambertMaterial({map:rt}));
    for(const [f,o] of [[0.27,-3.4],[0.71,3.4]]){ let i=Math.floor(f*N); for(let t=0;t<60&&Math.abs(T.k[i])>0.0045;t++) i=(i+3)%N;
      const n=4, j=(i+n)%N, g=new THREE.Group(); g.position.set((T.px[i]+T.px[j])/2+T.nx[i]*o,(T.py[i]+T.py[j])/2,(T.pz[i]+T.pz[j])/2+T.nz[i]*o); g.rotation.y=Math.atan2(T.tx[i],T.tz[i]);
      const w=mk(box(4.4,0.3,n*T.sp+0.4),rm); w.rotation.x=-0.24; w.position.y=0.55; g.add(w); const sd=mk(box(4.4,1.3,0.3),lam('#2b2d42')); sd.position.set(0,0.66,n*T.sp/2+0.05); g.add(sd);
      sc.add(g); this.bon.push({k:'ramp',i,o,n,hw:2.2}); this.ramps.push({i,o,n,hw:2.2}); }
    const qt=rcTex(64,64,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,w,h); gr.addColorStop(0,'#ff4fd8'); gr.addColorStop(1,'#7b4ff0'); g.fillStyle=gr; g.fillRect(0,0,w,h); g.strokeStyle='#ffffff'; g.lineWidth=5; g.strokeRect(3,3,w-6,h-6); g.fillStyle='#ffffff'; g.font='bold 46px system-ui,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('?',w/2,h/2+3); });
    const qm=rcOwn(new THREE.MeshLambertMaterial({map:qt,emissive:'#6a2bd0',emissiveIntensity:0.55}));
    for(const f of [0.18,0.47,0.79]){ const i=Math.floor(f*N); for(const o of [-4.6,0,4.6]){ const g=new THREE.Group(), b=mk(box(1.3,1.3,1.3),qm); b.position.y=1.3; g.add(b);
        const x=T.px[i]+T.nx[i]*o, z=T.pz[i]+T.nz[i]*o; g.position.set(x,T.py[i],z); sc.add(g); this.bon.push({k:'box',g,b,x,z,y:T.py[i],on:true,t:0}); } }
  };
  R.bonusTick=function(dt){
    const c=this.car, T=this.T, N=T.N; if(!this.bon) return;
    for(const b of this.bon){
      if(b.k==='box'){ if(!b.on){ b.t-=dt; if(b.t<=0) b.on=true; } b.g.visible=b.on;
        if(b.on){ b.b.rotation.y+=dt*2; b.b.rotation.x+=dt*1.1; b.b.position.y=1.3+Math.sin(this.time*3+b.x)*0.2;
          if(this.phase==='race'&&Math.hypot(b.x-c.x,b.z-c.z)<2.4&&Math.abs(b.y-c.y)<3){ b.on=false; b.t=6; burst(this.scene,b.x,b.y+1.3,b.z,'#ff4fd8',12,5,true); this.item(); } }
        continue; }
      let di=c.i-b.i; if(di<-N/2) di+=N; if(di>N/2) di-=N;
      if(b.k==='pad'){ if(this.phase==='race'&&!c.air&&di>=0&&di<=b.n&&Math.abs(c.off-b.o)<2.4){ if(!(c.nitT>0.3)) sfx('boing'); c.nitT=Math.max(c.nitT,1.1); }
        for(const a of this.ais){ if(a.out) continue; const ai=((Math.floor(a.s)%N)+N)%N; let d2=ai-b.i; if(d2<-N/2) d2+=N; if(d2>=0&&d2<=b.n&&Math.abs(a.o-b.o)<2.4) a.padT=1.1; } }
      if(b.k==='ramp'&&this.phase==='race'&&!c.air&&c.spd>12&&di>=b.n-1&&di<=b.n&&Math.abs(c.off-b.o)<b.hw+0.6&&this.time>(c.rampT||0)){
        c.rampT=this.time+0.8; c.vy=Math.max(c.vy,4+c.spd*0.12); c.air=true; c.y+=0.2; sfx('boing'); banner('🦘 Tremplin !'); this.nitro=Math.min(1,this.nitro+0.1); }
    }
    if(c.shield>0){ c.shield-=dt;
      if(!this.shM){ const m=rcOwn(new THREE.MeshBasicMaterial({color:'#7fe9ff',transparent:true,opacity:0.28,depthWrite:false,blending:THREE.AdditiveBlending})); this.shM=new THREE.Mesh(sph(2.8),m); this.scene.add(this.shM); }
      this.shM.visible=true; this.shM.position.set(c.x,c.y+0.9,c.z); this.shM.scale.set(1,0.7,1.25).multiplyScalar(1+Math.sin(this.time*9)*0.04);
    } else if(this.shM) this.shM.visible=false;
  };
  R.rampH=function(i,f,off){ const rs=this.ramps; if(!rs||!rs.length) return 0; const N=this.T.N;
    for(const r of rs){ let di=i-r.i; if(di<-N/2) di+=N; if(di>N/2) di-=N; const u=(di+f)/r.n;
      if(u>=0&&u<=1&&Math.abs(off-r.o)<r.hw+0.4) return 0.08+u*1.24; } return 0; };
  R.item=function(){
    const c=this.car, r=Math.random(); sfx('gem'); vib(30);
    if(r<0.3){ this.nitro=1; c.nitT=Math.max(c.nitT,2); c.full=true; banner('🔥 Turbo plein !'); }
    else if(r<0.58){ c.shield=6; banner('🛡️ Bouclier : fonce dans les adversaires !'); }
    else if(r<0.85){ let n=0; for(const a of this.ais) if(!a.out&&!a.flip&&Math.hypot(a.x-c.x,a.z-c.z)<24){ this.takedown(a,true); n++; }
      this.shake=0.6; for(let k=0;k<12;k++){ const an=k/12*TAU; burst(this.scene,c.x+Math.sin(an)*4,c.y+1,c.z+Math.cos(an)*4,'#ffd23f',2,6,true); }
      banner(n?'💥 Onde de choc ! '+n+' adversaire'+(n>1?'s':'')+' en tonneau !':'💥 Onde de choc… personne autour !'); }
    else { addCoins(5); sfx('coin'); banner('🪙 +5 pièces !'); }
  };
  R.takedown=function(a,quiet){
    a.crash=2.6; a.flip=1.5; a.spd*=0.3; this.td++; this.nitro=Math.min(1,this.nitro+0.3); this.shake=0.55; addCoins(3); sfx('boom'); vib(60);
    burst(this.scene,a.x,a.y+1,a.z,'#ffd23f',16,7,true); if(!quiet){ this.slowT=0.45; banner('💥 ACCROCHAGE ! '+a.n+' fait un tonneau !'); }
  };
  /* ---------- modes : élimination, contre-la-montre ---------- */
  R.modeTick=function(dt){
    if(this.mode==='elim'&&this.phase==='race'){ if(this.elT===undefined) this.elT=25; this.elT-=dt;
      if(this.elT<=0){ this.elT=25; const p=this.prog(); let last=null, lp=p; for(const a of this.ais) if(!a.out&&a.s<lp){ lp=a.s; last=a; }
        if(!last){ banner('💥 Tu étais dernier : éliminé !'); this.finish(true); return; }
        last.out=true; burst(this.scene,last.x,last.y+1,last.z,'#ff4f6b',22,8,true); sfx('boom'); banner('💥 '+last.n+' est éliminé !');
        if(!this.ais.some(a=>!a.out)) this.finish(false); } }
    if(this.mode==='trial'&&(this.phase==='race'||this.phase==='done')) this.ghostTick(dt);
  };
  R.hudX=function(){ const p=$('rcXp'); if(!p) return; let t='';
    if(this.mode==='elim'&&this.phase==='race') t='💥 '+Math.max(0,Math.ceil(this.elT===undefined?25:this.elT))+' s';
    else if(this.mode==='trial') t=this.gDelta!==undefined&&this.phase==='race'?'👻 '+(this.gDelta>0?'+':'−')+Math.abs(this.gDelta).toFixed(1)+' s':this.ghostT?'👻 '+fmtTime(this.ghostT):'👻 —';
    else if(this.mode==='champ') t='🏆 '+(RC_CHAMP.i+1)+'/3';
    p.style.display=t?'':'none'; if(t) setText('rcX',t); };
  R.ghostLoad=function(){ this.ghostT=0; this.gData=null; this.gDelta=undefined; this.gRec=[]; this.ghostBeat=false;
    try{ const g=JSON.parse(localStorage.getItem(RC_GKEY)||'{}')[this.circ]; if(g&&Array.isArray(g.d)&&g.d.length>=16&&isFinite(g.t)){ this.ghostT=g.t; this.gData=g.d; } }catch(e){} };
  R.ghostMesh=function(){ const m=rcCarMesh('#9fe8ff',0), gm=rcOwn(new THREE.MeshBasicMaterial({color:'#9fe8ff',transparent:true,opacity:0.32,depthWrite:false})); m.g.traverse(o=>{ if(o.isMesh) o.material=gm; }); this.scene.add(m.g); return m; };
  R.ghostTick=function(dt){
    const c=this.car;
    if(this.phase==='race'){ this.gRecT=(this.gRecT||0)-dt; if(this.gRecT<=0){ this.gRecT+=0.1; (this.gRec=this.gRec||[]).push(+c.x.toFixed(2),+c.z.toFixed(2),+c.y.toFixed(2),+c.h.toFixed(3)); } }
    const d=this.gData; if(!d) return; const n=d.length/4, f=this.raceT/0.1, i=Math.min(n-2,Math.floor(f)), u=Math.min(1,f-i);
    if(!this.gh) this.gh={m:this.ghostMesh(),x:0,z:0,vis:true,mi:0}; const gh=this.gh;
    if(f>=n-1){ gh.m.g.visible=false; gh.vis=false; }
    else { const k=i*4; gh.vis=true; gh.m.g.visible=true; gh.x=lerp(d[k],d[k+4],u); gh.z=lerp(d[k+1],d[k+5],u); gh.m.g.position.set(gh.x,lerp(d[k+2],d[k+6],u),gh.z); gh.m.g.rotation.set(0,angLerp(d[k+3],d[k+7],u),0); }
    let bi=gh.mi, bd=1e9; for(let j=Math.max(0,gh.mi-15);j<Math.min(n,gh.mi+40);j++){ const dx=d[j*4]-c.x, dz=d[j*4+1]-c.z, q=dx*dx+dz*dz; if(q<bd){ bd=q; bi=j; } }
    gh.mi=bi; if(bd<400&&this.phase==='race') this.gDelta=this.raceT-bi*0.1;
  };
  R.ghostSave=function(){ const rec=this.gRec, t=this.raceT; if(!rec||rec.length<16) return; this.ghostBeat=!this.ghostT||t<this.ghostT;
    if(this.ghostBeat){ try{ const all=JSON.parse(localStorage.getItem(RC_GKEY)||'{}'); all[this.circ]={t,d:rec.slice(0,12000)}; localStorage.setItem(RC_GKEY,JSON.stringify(all)); }catch(e){} } };
  /* ---------- championnat ---------- */
  R.champResult=function(place,coins){
    const ai=this.ais.slice().sort((x,y)=>(x.fin&&y.fin)?x.fin-y.fin:x.fin?-1:y.fin?1:y.s-x.s), order=ai.map(a=>a.n); order.splice(place-1,0,'__me');
    order.forEach((k,i)=>{ RC_CHAMP.pts[k]=(RC_CHAMP.pts[k]||0)+(RC_PTS_TAB[i]||0); });
    const tab=Object.keys(RC_CHAMP.pts).map(k=>[k,RC_CHAMP.pts[k]]).sort((a,b)=>b[1]-a[1]), rank=tab.findIndex(x=>x[0]==='__me')+1;
    const stats=tab.slice(0,6).map(([k,v],i)=>[(i+1)+'. '+(k==='__me'?'⭐ '+S.name:'🤖 '+k),v+' pts']);
    if(RC_CHAMP.i<RC_CHAMP.order.length-1){ RC_CHAMP.i++; RC_CHAMP.cont=true; const C=RC_CIRC[RC_CHAMP.order[RC_CHAMP.i]];
      showResult({icon:'🏆',title:'Course '+RC_CHAMP.i+'/3 : '+place+'e',sub:'Championnat · +'+coins+' 🪙 · prochaine course : '+C.ic+' '+C.n,stats,again:'▶️ Course suivante'}); return; }
    const bonus=[150,80,50][rank-1]||0; if(bonus) addCoins(bonus); let gift='';
    if(RC_CHAMP.cup&&rank<=3){ const W=S.race.cups||(S.race.cups={}); if(!W[RC_CHAMP.cup]||rank<W[RC_CHAMP.cup]) W[RC_CHAMP.cup]=rank; }
    if(rank===1){ S.race.champW=(S.race.champW||0)+1; if(S.race.cars.indexOf('fantome')<0){ S.race.cars.push('fantome'); gift='👻 La voiture Fantôme est à toi ! '; } }
    save(); RC_CHAMP.on=false; RC_CHAMP.cont=false;
    showResult({icon:rank===1?'👑':rank<=3?'🥈':'🏁',title:rank===1?'Champion !':'Championnat : '+rank+'e',sub:gift+(bonus?'Bonus +'+bonus+' 🪙':'Retente ta chance !'),stats});
  };
  R.pillars=function(col){ const T=this.T, N=T.N, mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), pil=[];
    for(let i=0;i<N;i+=9) if(T.py[i]>1.4) for(const s2 of [1,-1]) pil.push([T.px[i]+T.nx[i]*s2*(RC_HW-1.2),T.py[i],T.pz[i]+T.nz[i]*s2*(RC_HW-1.2)]);
    if(!pil.length) return; const pm=new THREE.InstancedMesh(cyl(0.7,0.8,1,10),texC('stone',col),pil.length);
    pil.forEach(([x,y,z],n)=>{ mtx.compose(v.set(x,(y-1.2)/2,z),q.identity(),sv.set(1,Math.max(0.1,y-1.2),1)); pm.setMatrixAt(n,mtx); }); pm.instanceMatrix.needsUpdate=true; pm.castShadow=true; this.scene.add(pm); };
  /* ---------- décor : désert ---------- */
  R.buildDesert=function(C){
    const sc=this.scene, T=this.T, N=T.N, rnd=mulberry32(91), mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    const PAL=C.pal||{}, gr=new THREE.Mesh(new THREE.PlaneGeometry(900,700),texMat('sand',PAL.ground||'#f2c98e',120,90)); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.set(10,-0.06,100); gr.receiveShadow=true; sc.add(gr);
    const near=(x,z,r)=>{ for(let i=0;i<N;i+=3){ const dx=x-T.px[i], dz=z-T.pz[i]; if(dx*dx+dz*dz<r*r) return true; } return false; };
    // mesas du canyon (piles de blocs rouges et orangés)
    const cols=PAL.mesa||['#c4532a','#d9783f','#b8462a','#e0955a'], mesas=cols.map(()=>[]);
    for(let t=0;t<700&&mesas.flat().length<140;t++){ const x=-320+rnd()*640, z=-130+rnd()*460, w=10+rnd()*22, d=10+rnd()*22; if(near(x,z,Math.max(w,d)*0.75+16)) continue;
      const h=8+rnd()*(Math.hypot(x,z-80)>180?55:30); mesas[Math.floor(rnd()*4)].push([x,z,w,h,d,rnd()*3]); }
    mesas.forEach((L,k)=>{ if(!L.length) return; const im=new THREE.InstancedMesh(boxS(1,1,1),texC('stone',cols[k]),L.length*2);
      L.forEach(([x,z,w,h,d,a],n)=>{ q.setFromAxisAngle(up,a); mtx.compose(v.set(x,h/2,z),q,sv.set(w,h,d)); im.setMatrixAt(n*2,mtx); mtx.compose(v.set(x,h+2,z),q,sv.set(w*0.7,4,d*0.7)); im.setMatrixAt(n*2+1,mtx); });
      im.instanceMatrix.needsUpdate=true; im.castShadow=true; im.receiveShadow=true; sc.add(im); });
    // cactus
    const cac=[]; for(let t=0;t<900&&cac.length<(PAL.noCac?0:110);t++){ const x=-260+rnd()*520, z=-90+rnd()*360; if(near(x,z,13)) continue; cac.push([x,z,2.5+rnd()*3.5]); }
    const tr=new THREE.InstancedMesh(cyl(0.45,0.5,1,8),lam('#3c9a4a'),cac.length), ar=new THREE.InstancedMesh(cyl(0.3,0.32,1,8),lam('#3c9a4a'),cac.length*2);
    cac.forEach(([x,z,h],n)=>{ mtx.compose(v.set(x,h/2,z),q.identity(),sv.set(1,h,1)); tr.setMatrixAt(n,mtx);
      for(const s of [0,1]){ const sd=s?1:-1; mtx.compose(v.set(x+sd*0.75,h*0.55+s*0.4,z),q.identity(),sv.set(1,h*0.45,1)); ar.setMatrixAt(n*2+s,mtx); } });
    [tr,ar].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.castShadow=true; sc.add(m); });
    // rochers
    const rk=[]; for(let t=0;t<500&&rk.length<80;t++){ const x=-280+rnd()*560, z=-100+rnd()*380; if(near(x,z,12)) continue; rk.push([x,z,0.8+rnd()*2.2,rnd()*3]); }
    const ri=new THREE.InstancedMesh(oct(1),lam(PAL.rock||'#a8653d'),rk.length); rk.forEach(([x,z,s2,a],n)=>{ q.setFromAxisAngle(up,a); mtx.compose(v.set(x,s2*0.45,z),q,sv.set(s2,s2*0.8,s2)); ri.setMatrixAt(n,mtx); });
    ri.instanceMatrix.needsUpdate=true; ri.castShadow=true; sc.add(ri);
    this.pillars(PAL.pil||'#d8a070');
    // panneaux de virage
    for(let i=0;i<N;i+=40){ if(Math.abs(T.k[i])<0.01) continue; const s2=T.k[i]>0?1:-1, x=T.px[i]+T.nx[i]*s2*(RC_HW+3.2), z=T.pz[i]+T.nz[i]*s2*(RC_HW+3.2);
      const sg=textSprite(256,128,2.4); setSprite(sg,T.k[i]>0?'◀◀':'▶▶','rgba(255,122,26,.95)','#ffffff'); sg.position.set(x,T.py[i]+2.4,z); sc.add(sg); }
    addAmb(this,{color:PAL.amb||'#ffe2b0',size:0.18,n:90,w:120,h:14,rel:true});
  };
  /* ---------- décor : volcan en éruption (désert de basalte, cratère et lacs de lave) ---------- */
  R.buildVolcano=function(C){
    this.buildDesert(C); const sc=this.scene, T=this.T, N=T.N, rnd=mulberry32(17), lm=rcOwn(new THREE.MeshBasicMaterial({color:'#ff7a1a'}));
    const near=(x,z,r)=>{ for(let i=0;i<N;i+=3){ const dx=x-T.px[i], dz=z-T.pz[i]; if(dx*dx+dz*dz<r*r) return true; } return false; };
    const vm=new THREE.Mesh(cone(1,1,24),texC('stone','#3a2420')); vm.scale.set(150,170,150); vm.position.set(40,83,430); sc.add(vm);
    const cr=new THREE.Mesh(cyl(1,1,1,24),lm); cr.scale.set(14,2,14); cr.position.set(40,150,430); sc.add(cr);
    for(let k=0;k<5;k++){ const fl=new THREE.Mesh(box(1,1,1),lm); fl.scale.set(5,1.2,70); fl.position.set(40+(k-2)*12,110-k%2*14,395); fl.rotation.x=-0.75; fl.rotation.y=(k-2)*0.25; sc.add(fl); }
    let n=0; for(let t=0;t<300&&n<9;t++){ const x=-240+rnd()*480, z=-80+rnd()*330, r=5+rnd()*9; if(near(x,z,r+13)) continue;
      const p=new THREE.Mesh(geoC('rclava',()=>new THREE.CircleGeometry(1,24)),lm); p.scale.set(r,r,1); p.rotation.x=-Math.PI/2; p.position.set(x,0.05,z); sc.add(p); n++; }
    addAmb(this,{kind:'embers',color:'#ff8a2a',size:0.22,n:220,glow:true,w:110,h:30,rel:true});
  };
  /* ---------- décor : plage tropicale (sable, lagon, palmiers, cabanes) ---------- */
  R.buildBeach=function(C){
    const sc=this.scene, T=this.T, N=T.N, rnd=mulberry32(29), mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    const near=(x,z,r)=>{ for(let i=0;i<N;i+=3){ const dx=x-T.px[i], dz=z-T.pz[i]; if(dx*dx+dz*dz<r*r) return true; } return false; };
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(520,330),texMat('sand','#f7e2b0',90,60)); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.set(12,-0.06,85); gr.receiveShadow=true; sc.add(gr);
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(2600,2200),rcOwn(new THREE.MeshLambertMaterial({color:'#2ec4d6',emissive:'#0a4a6a',emissiveIntensity:0.3}))); sea.geometry.userData.own=true; sea.rotation.x=-Math.PI/2; sea.position.set(12,-0.45,85); sc.add(sea);
    let lr=0; for(let r=52;r>=14;r-=4) if(!near(10,85,r+12)){ lr=r; break; }
    if(lr){ const lg=new THREE.Mesh(new THREE.CircleGeometry(lr,40),rcOwn(new THREE.MeshLambertMaterial({color:'#5fe0e8',emissive:'#1a7a8a',emissiveIntensity:0.3}))); lg.geometry.userData.own=true; lg.rotation.x=-Math.PI/2; lg.position.set(10,0.02,85); sc.add(lg); }
    // palmiers penchés (troncs et feuilles instanciés)
    const pal=[]; for(let t=0;t<1200&&pal.length<120;t++){ const x=-235+rnd()*490, z=-70+rnd()*300; if(near(x,z,12)||(lr&&Math.hypot(x-10,z-85)<lr+2)) continue; pal.push([x,z,6+rnd()*5,rnd()*TAU]); }
    const tr=new THREE.InstancedMesh(cyl(0.28,0.4,1,8),lam('#a8763f'),pal.length), lf=new THREE.InstancedMesh(box(3.4,0.12,0.9),lam('#2fae58'),pal.length*7);
    pal.forEach(([x,z,h,a],n)=>{ const lx=Math.sin(a)*h*0.18, lz=Math.cos(a)*h*0.18; q.setFromEuler(new THREE.Euler(Math.cos(a)*0.18,0,-Math.sin(a)*0.18)); mtx.compose(v.set(x+lx/2,h/2,z+lz/2),q,sv.set(1,h,1)); tr.setMatrixAt(n,mtx);
      for(let k=0;k<7;k++){ const b=k/7*TAU+a; q.setFromEuler(new THREE.Euler(0,b,-0.4,'YXZ')); mtx.compose(v.set(x+lx,h,z+lz),q,sv.set(1,1,1)); mtx.multiply(new THREE.Matrix4().makeTranslation(1.5,0,0)); lf.setMatrixAt(n*7+k,mtx); } });
    [tr,lf].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.castShadow=true; m.frustumCulled=false; sc.add(m); });
    // cabanes de plage et parasols
    for(let t=0,n=0;t<400&&n<14;t++){ const x=-220+rnd()*450, z=-55+rnd()*270; if(near(x,z,15)||(lr&&Math.hypot(x-10,z-85)<lr+5)) continue; n++;
      const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rnd()*TAU; sc.add(g);
      if(n%2){ const b=mk(box(4,2.6,3.6),lam(['#ffd6a0','#9fe8ff','#ffc8dc'][n%3])); b.position.y=1.3; g.add(b); const r=mk(cone(3.4,2.2,4),lam('#d9a85a')); r.position.y=3.7; r.rotation.y=Math.PI/4; g.add(r); }
      else { const p=mk(cyl(0.08,0.08,3,6),lam('#ffffff')); p.position.y=1.5; g.add(p); const u=mk(cone(2,0.8,10),lam(['#ff4f6b','#ffd23f','#2ec4b6'][n%3])); u.position.y=3.1; g.add(u); } }
    // rochers
    const rk=[]; for(let t=0;t<400&&rk.length<50;t++){ const x=-240+rnd()*500, z=-80+rnd()*320; if(near(x,z,12)) continue; rk.push([x,z,0.8+rnd()*2,rnd()*3]); }
    const ri=new THREE.InstancedMesh(oct(1),lam('#9a8a7a'),rk.length); rk.forEach(([x,z,s2,a],n)=>{ q.setFromAxisAngle(up,a); mtx.compose(v.set(x,s2*0.4,z),q,sv.set(s2,s2*0.8,s2)); ri.setMatrixAt(n,mtx); });
    ri.instanceMatrix.needsUpdate=true; ri.castShadow=true; sc.add(ri);
    this.pillars('#e8d8b0');
    addAmb(this,{color:'#ffffff',size:0.15,n:60,w:120,h:14,rel:true});
    addClouds(this,10,[60,200],[70,100],[-140,280]);
  };
  /* ---------- décor : montagne enneigée ---------- */
  R.buildSnow=function(C){
    const sc=this.scene, T=this.T, N=T.N, rnd=mulberry32(53), mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(900,700),texMat('snow','#ffffff',110,85)); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.set(10,-0.06,90); gr.receiveShadow=true; sc.add(gr);
    const lake=new THREE.Mesh(new THREE.CircleGeometry(38,40),rcOwn(new THREE.MeshLambertMaterial({color:'#a9dcff',emissive:'#2a5a8a',emissiveIntensity:0.25}))); lake.geometry.userData.own=true; lake.rotation.x=-Math.PI/2; lake.position.set(-100,0.02,80); sc.add(lake);
    const near=(x,z,r)=>{ for(let i=0;i<N;i+=3){ const dx=x-T.px[i], dz=z-T.pz[i]; if(dx*dx+dz*dz<r*r) return true; } return false; };
    // sapins
    const pin=[]; for(let t=0;t<1400&&pin.length<230;t++){ const x=-280+rnd()*560, z=-110+rnd()*380; if(near(x,z,13)||Math.hypot(x+100,z-80)<44) continue; pin.push([x,z,5+rnd()*6]); }
    const tk=new THREE.InstancedMesh(cyl(0.3,0.38,1,6),lam('#6b4a2b'),pin.length), lv=new THREE.InstancedMesh(cone(1,1,8),lam('#1f6b4a'),pin.length*3), sn=new THREE.InstancedMesh(cone(1,1,8),lam('#f4f9ff'),pin.length);
    pin.forEach(([x,z,h],n)=>{ mtx.compose(v.set(x,h*0.12,z),q.identity(),sv.set(1,h*0.25,1)); tk.setMatrixAt(n,mtx);
      for(let k=0;k<3;k++){ const r=(1.9-k*0.5)*h/8, y=h*(0.3+k*0.22); mtx.compose(v.set(x,y,z),q.identity(),sv.set(r,h*0.34,r)); lv.setMatrixAt(n*3+k,mtx); }
      mtx.compose(v.set(x,h*0.86,z),q.identity(),sv.set(h*0.1,h*0.14,h*0.1)); sn.setMatrixAt(n,mtx); });
    [tk,lv,sn].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.castShadow=true; sc.add(m); });
    // grandes montagnes au loin
    const mt=[]; for(let k=0;k<22;k++){ const a=k/22*TAU+rnd()*0.2, r=330+rnd()*90; mt.push([Math.cos(a)*r+10,Math.sin(a)*r+80,60+rnd()*70,90+rnd()*120]); }
    const mb=new THREE.InstancedMesh(cone(1,1,7),lam('#7f93b8'),mt.length), mc=new THREE.InstancedMesh(cone(1,1,7),lam('#ffffff'),mt.length);
    mt.forEach(([x,z,w,h],n)=>{ mtx.compose(v.set(x,h/2-2,z),q.identity(),sv.set(w,h,w)); mb.setMatrixAt(n,mtx); mtx.compose(v.set(x,h*0.83-2,z),q.identity(),sv.set(w*0.36,h*0.36,w*0.36)); mc.setMatrixAt(n,mtx); });
    [mb,mc].forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.frustumCulled=false; sc.add(m); });
    this.pillars('#c8d4e8');
    addAmb(this,{kind:'snow',color:'#ffffff',size:0.24,n:340,w:90,h:26,rel:true});
    addClouds(this,8,[50,160],[70,100],[-120,260]);
  };
}
SONGS.race={bpm:150,root:57,scale:[0,2,3,5,7,8,10],lead:'sawtooth',bass:'square',prog:[0,5,3,6],mel:[0,null,3,null,5,null,7,5, 3,null,5,null,3,2,0,null, 0,null,3,null,5,null,8,7, 5,null,3,null,2,null,null,null],drum:'k.hsk.hsk.hsk.hs',vol:0.55,octBass:true};
GAME_EXTRA.push({id:'race',ic:'🏎️',t:'Turbo Bolides',d:'9 circuits, garage et améliorations, 3 coupes, contre-la-montre, élimination, bonus et accrochages spectaculaires !',bg:'linear-gradient(140deg,#ff7e5f,#6a3cff)',
  best:()=>S.race.wins?'🏆 '+S.race.wins+' victoire'+(S.race.wins>1?'s':'')+(S.race.best?' · '+fmtTime(S.race.best):''):S.race.n?'🏁 '+S.race.n+' course'+(S.race.n>1?'s':''):'Nouveau !'});
