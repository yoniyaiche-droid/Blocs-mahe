/* =========================================================
   48. Étoiles en Musique 🎵 (jeu n° 18) : jeu de rythme. Les étoiles
       descendent sur 3 ou 4 couloirs, on touche la bonne couleur quand
       elles arrivent sur l'anneau : c'est le doigt qui joue la mélodie,
       le jeu fait la basse et la batterie. Airs traditionnels (domaine
       public) et airs inventés ici. « Piano libre » : 8 touches,
       4 instruments, on enregistre et on réécoute son morceau.
       L'horloge suit le son (AC.currentTime) et repart sans saut après
       une pause ; sans son, elle suit le temps du jeu.
   ========================================================= */
/* mel : « degré/durée » (durée en noires, 1 par défaut, r = silence) ; ch : un accord par 2 noires */
const ZK=[
  {id:'lune',ic:'🌙',t:'Au clair de la lune',bpm:104,root:60,need:0,rep:1,mel:'0,0,0,1,2/2,1/2,0,2,1,1,0/4,0,0,0,1,2/2,1/2,0,2,1,1,0/4,1,1,1,1,-2/2,-2/2,1,0,-1,-2,-3/4,0,0,0,1,2/2,1/2,0,2,1,1,0/4',ch:'0004040000040400 4455444400040400',c:'#4f7bff'},
  {id:'jacques',ic:'🔔',t:'Frère Jacques',bpm:112,root:62,need:0,rep:2,mel:'0,1,2,0,0,1,2,0,2,3,4/2,2,3,4/2,4/.5,5/.5,4/.5,3/.5,2,0,4/.5,5/.5,4/.5,3/.5,2,0,0,-3,0/2,0,-3,0/2',ch:'0000000000004040',c:'#ff8a1f'},
  {id:'vent',ic:'🎄',t:'Vive le vent',bpm:132,root:62,need:0,rep:1,mel:'2,2,2/2,2,2,2/2,2,4,0/1.5,1/.5,2/4,3,3,3/1.5,3/.5,3,2,2,2/.5,2/.5,2,1,1,2,1/2,4/2,2,2,2/2,2,2,2/2,2,4,0/1.5,1/.5,2/4,3,3,3/1.5,3/.5,3,2,2,2/.5,2/.5,4,4,3,1,0/4',ch:'00000000330044440000000033004400',c:'#22b573'},
  {id:'maman',ic:'⭐',t:'Ah ! vous dirai-je maman',bpm:116,root:60,need:4,rep:1,mel:'0,0,4,4,5,5,4/2,3,3,2,2,1,1,0/2,4,4,3,3,2,2,1/2,4,4,3,3,2,2,1/2,0,0,4,4,5,5,4/2,3,3,2,2,1,1,0/2',ch:'003030400304030400303040',c:'#ffb020'},
  {id:'joie',ic:'🎻',t:'Hymne à la joie',bpm:126,root:62,need:8,rep:1,mel:'2,2,3,4,4,3,2,1,0,0,1,2,2/1.5,1/.5,1/2,2,2,3,4,4,3,2,1,0,0,1,2,1/1.5,0/.5,0/2,1,1,2,0,1,2/.5,3/.5,2,0,1,2/.5,3/.5,2,1,0,1,-3/2,2,2,3,4,4,3,2,1,0,0,1,2,1/1.5,0/.5,0/2',ch:'00440004004400404040404400440040',c:'#b06bff'},
  {id:'gloup',ic:'👾',t:'La danse des Gloupis',bpm:138,root:64,need:12,rep:2,mel:'0,2/.5,2/.5,4,2,5,4/.5,2/.5,4/2,3,5/.5,5/.5,7,5,4/.5,3/.5,2/.5,1/.5,0/2,4/.5,4/.5,7,4/.5,4/.5,7,5/.5,4/.5,3/.5,2/.5,3,1,2,4/.5,3/.5,2,1,0/.5,0/.5,2,0/2',ch:'0000334000003340',c:'#3ad17a'},
  {id:'fusee',ic:'🚀',t:'La fusée des étoiles',bpm:152,root:57,need:17,rep:2,mel:'0/.5,2/.5,4/.5,7/.5,4,2,5/.5,4/.5,2/.5,4/.5,0/2,3/.5,5/.5,7/.5,9/.5,7,5,4/.5,2/.5,1/.5,2/.5,4/2,7,7/.5,8/.5,9,7,5/.5,7/.5,5/.5,4/.5,2,4,3/.5,4/.5,5/.5,3/.5,4,1,2/.5,1/.5,-1/.5,1/.5,0/2',ch:'0000334055334400',c:'#ff4f8b'}];
const ZKL=[['Facile','3 couloirs, tout doux',3],['Normal','4 couloirs',4],['Expert','4 couloirs et des accords !',4]], ZKC=['#ff4f8b','#ffc933','#3ad17a','#4fa8ff'], ZKM=[0,2,4,5,7,9,11];
function zikS(){ const d=S.zik&&typeof S.zik==='object'?S.zik:{}, st={}, s=d.st&&typeof d.st==='object'?d.st:{}; for(const k of ZK){ const a=Array.isArray(s[k.id])?s[k.id]:[]; st[k.id]=[0,1,2].map(i=>Number.isFinite(a[i])?Math.max(0,Math.min(5,Math.floor(a[i]))):0); }
  const rec=Array.isArray(d.rec)?d.rec.filter(n=>Array.isArray(n)&&Number.isFinite(n[0])&&n[0]>=0&&n[0]<200&&n[1]>=0&&n[1]<8).slice(0,300).map(n=>[+n[0],n[1]|0,(n[2]|0)&3]):[];
  return S.zik=ZK.ok={st,rec,lv:d.lv===1||d.lv===2?d.lv:0,w:d.w?1:0,ins:[1,2,3].includes(d.ins)?d.ins:0}; }
const zikStars=()=>{ const Z=S.zik&&S.zik.st&&S.zik===ZK.ok?S.zik:zikS();   /* une seule vérification : les autres gardent la même référence */
  return ZK.reduce((n,k)=>n+Math.max(...Z.st[k.id]),0); };
const zkNote=(k,d)=>{ const o=Math.floor(d/7); return k.root+ZKM[((d%7)+7)%7]+12*o; };
/* morceau → liste de notes {t (s), d, m, lane, gold} et accords ; n couloirs */
function zkChart(k,lv){
  const sp=60/k.bpm, raw=[]; let b=0; for(let r=0;r<k.rep;r++) for(const x of k.mel.split(',')){ const [a,l]=x.split('/'), len=l?+l:1; if(a!=='r') raw.push({b,len,g:parseInt(a,10),al:a.endsWith('#')?1:a.endsWith('b')?-1:0}); b+=len; }
  const L=ZKL[lv][2], gs=[...new Set(raw.map(n=>n.g))].sort((x,y)=>x-y), out=[]; let pl=-1, pg=null, pb=-9;
  raw.forEach((n,i)=>{ const auto=lv===0&&(n.b%1!==0||(k.bpm>=130&&n.b%2!==0&&n.len<1.5&&i%2)); let q=Math.min(L-1,Math.floor(gs.indexOf(n.g)/gs.length*L)); if(!auto){ if(q===pl&&n.g!==pg&&n.b-pb<=1) q=n.g>pg?Math.min(L-1,q+1):Math.max(0,q-1); pl=q; pg=n.g; pb=n.b; }
    out.push({t:n.b*sp,len:n.len*sp,m:zkNote(k,n.g)+n.al,lane:q,auto}); if(lv===2&&(k.me?(n.b-(k.pk||0))%6===0:n.b%8===0)&&n.len>=1) out.push({t:n.b*sp,len:n.len*sp,m:zkNote(k,n.g+2),lane:(q+2)%L}); });
  let c=0; for(const n of out) if(!n.auto&&++c%12===0) n.gold=1;
  return {notes:out,dur:b*sp,sp,beats:b,ch:k.ch.replace(/ /g,''),n:c}; }
GAMES.zik={
  hint:'Touches D F J K (ou 1 2 3 4) : jouer les étoiles',
  hudHTML:'<div class="pill">⭐ <b id="zkP">0</b></div><div class="pill" id="zkC">🎵 ×1</div>',
  far:260, bloom:0.85, bloomTh:0.6, noAutoCam:true, introS:'Touche la couleur quand l\'étoile arrive !',
  tutoReady(){ return this.ph==='menu'||this.ph==='play'; },
  start(){ zikS(); this.frozen=true; this.ph='menu'; this.t=0; this.beat=0; this.pul=0; this.fx=[]; this.notes=[]; this.cnt=0; this.L=4; this.pts=0; this.combo=0; if(PA&&PA.tag) PA.tag.visible=false; this.show(); this.lanes(4);
    Object.assign(P,{x:0,y:1.0,z:-15.5,vx:0,vy:0,vz:0,onGround:true}); P.yaw=0;
    if(this.redo) { const r=this.redo; GAMES.zik.redo=null; this.play(r[0],r[1]); } else this.menu(); },
  menu(){ const Z=S.zik, n=zikStars(); this.ph='menu'; gxSet(''); this.lay='';
    openChoice({title:'🎵 Étoiles en Musique',close:false,wide:true,sub:'⭐ '+n+' étoiles gagnées · niveau '+ZKL[Z.lv][0].toLowerCase(),items:[
      {ic:'🎹',t:'Piano libre',d:'Invente ta musique et enregistre-la !',bg:'linear-gradient(140deg,#7b4ff0,#ff4f8b)',cb:()=>this.piano()},
      {ic:'🎤',t:'Les concerts',d:'3 musiques à la suite · ⭐ '+nivStars('zk')+'/'+ZKT.length*3,bg:'linear-gradient(140deg,#ff4f8b,#ffb020)',cb:()=>zkTours(this)},
      {ic:['🎹','🔔','🎶','🤖'][Z.ins],t:'Instrument : '+['piano','clochettes','flûte','robot'][Z.ins],d:'Touche pour changer',bg:'linear-gradient(140deg,#0ea5a5,#1d1846)',cb:()=>{ Z.ins=(Z.ins+1)%4; save(); this.menu(); [0,2,4].forEach((q,i)=>AC&&this.snd(64+[0,4,7][i],AC.currentTime+i*0.14,0.6,Z.ins,0.15)); }},
      {ic:['🐣','🎧','🔥'][Z.lv],t:'Niveau : '+ZKL[Z.lv][0],d:ZKL[Z.lv][1]+' · touche pour changer',bg:'linear-gradient(140deg,#3b4a78,#1d1846)',cb:()=>{ Z.lv=(Z.lv+1)%3; save(); this.menu(); }},
      ...ZK.map(k=>({ic:k.ic,t:k.t,lock:n<k.need,d:n<k.need?'Gagne '+k.need+' ⭐ pour l\'ouvrir':(Z.st[k.id][Z.lv]?'⭐'.repeat(Z.st[k.id][Z.lv])+'☆'.repeat(5-Z.st[k.id][Z.lv]):'Pas encore jouée'),bg:'linear-gradient(140deg,'+k.c+',#1d1846)',cb:()=>this.play(k.id,Z.lv)}))]}); },
  /* ---------- la scène de concert ---------- */
  show(){
    const sc=this.scene; setupScene(sc,'#0c0a2e','#2b1a66',60,150); addSky(this,{top:'#07061f',mid:'#1b1050',bot:'#5a2a8f',stars:700,nebula:['rgba(255,79,216,.25)','rgba(90,140,255,.25)','rgba(140,90,255,.22)'],moon:{u:0.68,el:30,r:20},spin:0.004,seed:9}); setLights(this,{hemi:['#b8a8ff','#3a2a70',0.72],sun:['#ffe6ff',0.75],dir:[6,18,14]});
    const st=new THREE.Group(), f=mk(cyl(9,9.6,1,40),lam('#3a2478'),false); f.position.set(0,0.5,-16.5); f.receiveShadow=true; st.add(f); const f2=mk(cyl(8.6,8.6,0.06,40),lam('#5b3bb5'),false); f2.position.set(0,1.02,-16.5); f2.receiveShadow=true; st.add(f2);
    for(let i=0;i<22;i++){ const a=Math.PI*i/21, m=mk(sph(0.17),matC('zkBulb'+i%3,()=>new THREE.MeshBasicMaterial({color:['#ffd23f','#ff6fb0','#6fe0ff'][i%3]})),false); m.position.set(Math.cos(a)*9.35,1.02,-16.5+Math.sin(a)*9.35); st.add(m); }
    for(const s of [-1,1]){ const m=mk(rbox(2.1,3.6,1.7,0.3),lam('#241a4d'),false); m.position.set(s*7.4,2.85,-19.5); st.add(m); for(const [y,r] of [[2,0.72],[3.6,0.5]]){ const q=mk(cyl(r,r,0.12,22),lam('#7f6bff'),false); q.rotation.x=Math.PI/2; q.position.set(s*7.4,y,-18.6); st.add(q); const c=mk(sph(r*0.45),lam('#120c30'),false); c.position.set(s*7.4,y,-18.6); st.add(c); } }
    sc.add(staticMerge(st));
    /* colonnes de lumière qui dansent */
    this.eq=[]; for(let i=0;i<13;i++){ const m=new THREE.Mesh(rbox(0.95,1,0.5,0.3),matC('zkE'+i%4,()=>new THREE.MeshLambertMaterial({color:ZKC[i%4],emissive:ZKC[i%4],emissiveIntensity:0.55}))); m.position.set((i-6)*1.25,1,-23); sc.add(m); this.eq.push(m); }
    /* projecteurs */
    this.bm=[]; for(let i=0;i<4;i++){ const m=new THREE.MeshBasicMaterial({color:ZKC[i],transparent:true,opacity:0.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}); m.userData.own=true; const g=new THREE.ConeGeometry(2.2,20,20,1,true); g.userData.own=true; g.translate(0,-10,0); const c=new THREE.Mesh(g,m); c.position.set((i-1.5)*5,18,-21); sc.add(c); this.bm.push(c); }
    /* deux copains créatures dansent avec toi */
    this.pals=[mkCrea({c:'#5fd068',c2:'#eaffd0',ex:'antennes',eyes:2}),mkCrea({c:'#ff8a5c',c2:'#ffe9c9',ex:'cornes',eyes:1})]; this.pals.forEach((p,i)=>{ p.g.position.set(i?3.9:-3.9,1.05,-16); p.g.rotation.y=i?-0.25:0.25; p.g.scale.setScalar(1.55); sc.add(p.g); });
    /* étoiles à toucher : forme partagée, une matière par couleur */
    const sh=new THREE.Shape(); for(let i=0;i<10;i++){ const a=i*Math.PI/5+Math.PI/2, r=i%2?0.27:0.56; sh[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r); } sh.closePath();
    this.sg=new THREE.ExtrudeGeometry(sh,{depth:0.16,bevelEnabled:true,bevelThickness:0.07,bevelSize:0.07,bevelSegments:2}); this.sg.userData.own=true; this.sm=ZKC.concat(['#fff3a0']).map(c=>{ const m=new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:0.5}); m.userData.own=true; return m; });
    this.pool=[]; for(let i=0;i<26;i++){ const m=new THREE.Mesh(this.sg,this.sm[0]); m.rotation.x=-0.95; m.visible=false; sc.add(m); this.pool.push(m); }
    this.rail=new THREE.Group(); sc.add(this.rail);
  },
  lanes(L){ this.L=L; const r=this.rail; for(const o of r.children.slice()){ r.remove(o); disposeScene(o); } this.pads=[]; this.lw=0;
    const c=makeCanvas(32*L,128), g=c.getContext('2d'); for(let i=0;i<L;i++){ const q=g.createLinearGradient(0,0,0,128); q.addColorStop(0,'rgba(20,14,60,.15)'); q.addColorStop(1,ZKC[i]+'66'); g.fillStyle='rgba(18,12,52,.72)'; g.fillRect(i*32,0,32,128); g.fillStyle=q; g.fillRect(i*32,0,32,128); g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(i*32,0,1,128); } g.fillRect(32*L-1,0,1,128);
    const t=new THREE.CanvasTexture(c); t.isOwn=true; const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}); m.userData.own=true; const pg=new THREE.PlaneGeometry(L,1); pg.userData.own=true; const fl=new THREE.Mesh(pg,m); fl.rotation.x=-Math.PI/2; fl.scale.y=17; fl.position.set(0,0,-3.7); r.add(fl); this.fl=fl;
    const rg=new THREE.TorusGeometry(0.42,0.055,10,30); rg.userData.own=true; for(let i=0;i<L;i++){ const pm=new THREE.MeshBasicMaterial({color:ZKC[i]}); pm.userData.own=true; const p=new THREE.Mesh(rg,pm); p.rotation.x=-Math.PI/2; p.position.set(i-(L-1)/2,0.06,0); r.add(p); const gm=new THREE.MeshBasicMaterial({color:ZKC[i],transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}); gm.userData.own=true; const gg=new THREE.PlaneGeometry(0.96,6); gg.userData.own=true; const gl=new THREE.Mesh(gg,gm); gl.rotation.x=-Math.PI/2; gl.position.set(p.position.x,0.03,-3); r.add(gl); this.pads.push({p,gl,on:0}); }
  },
  /* largeur des couloirs : tout l'écran en portrait, limitée en paysage */
  fit(){ const a=innerWidth/innerHeight, land=a>1, lw=Math.min(1.5,(land?0.62:1.0)*8.3*0.577*a*2*0.95/this.L); if(Math.abs(lw-this.lw)<0.001&&this._w===innerWidth) return; this.lw=lw; this._w=innerWidth; this.rail.scale.set(lw,Math.min(1,lw),1); this.rail.position.z=2.2;
    const e=$('zkPad'); if(e){ const w=lw*this.L/(8.3*0.577*a*2)*innerWidth; e.style.width=Math.min(innerWidth,w*1.02)+'px'; } },
  /* ---------- jouer un morceau ---------- */
  play(id,lv,tour){ closeChoice(); if(!tour) this.tour=null; this.ins=S.zik.ins;
    const k=ZK.find(x=>x.id===id)||ZK[0]; this.k=k; this.lv=lv; this.c=zkChart(k,lv); this.lanes(ZKL[lv][2]); this.ph='play'; this.pts=0; this.combo=0; this.maxc=0; this.perf=0; this.good=0; this.miss=0; this.idx=0; this.stp=0; this.notes=this.c.notes.map(n=>Object.assign({},n)); this.st=-(this.c.sp*4+0.6); this.t0=null; this.cnt=0; this.gold=0; this.over=false;
    bgmStop(); this.gain(); gxSet('<div class="zkPad" id="zkPad">'+Array.from({length:this.L},(_,i)=>'<button data-k="l'+i+'" style="--c:'+ZKC[i]+'" aria-label="Couleur '+(i+1)+'"></button>').join('')+'</div><div class="zkMsg" id="zkMsg"></div><div class="zkBar"><i id="zkBar"></i></div>'); this.fit(); $('hud').classList.add('zkPl'); banner(k.ic+' '+k.t); },
  gain(){ if(!AC) return null; if(!this.g){ this.g=AC.createGain(); this.g.gain.value=0.95; this.g.connect(AC.destination); } return this.g; },
  /* sons du jeu : instrument 0 piano, 1 clochettes, 2 flûte, 3 robot */
  snd(m,t,d,ins,v){ if(!AC||!S.sound||!this.gain()) return; try{ const f=NOTE(m), P2=[[[1,'triangle',1],[2,'sine',0.35]],[[1,'sine',1],[3.01,'sine',0.4],[5.4,'sine',0.12]],[[1,'sine',1],[2,'triangle',0.18]],[[1,'square',0.35],[0.5,'sawtooth',0.18]]][ins||0]; t=Math.max(t,AC.currentTime);
    for(const [r,ty,a] of P2){ const o=AC.createOscillator(), g=AC.createGain(); o.type=ty; o.frequency.value=f*r; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime((v||0.13)*a,t+(ins===2?0.05:0.008)); g.gain.exponentialRampToValueAtTime(0.0002,t+Math.max(0.18,d)); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+Math.max(0.18,d)+0.05); } }catch(e){} },
  drum(k,t){ if(!AC||!S.sound||!this.gain()) return; const o=BGM.g; BGM.g=this.g; try{ mdrum(k,Math.max(t,AC.currentTime)); }catch(e){} BGM.g=o; },
  /* horloge : suit le son, sans jamais sauter ; retard des écouteurs compensé pour l'image */
  clock(dt){ this.st+=dt; if(AC&&S.sound&&AC.state==='running'){ const a=AC.currentTime; if(this.t0===null) this.t0=a-this.st; const e=(a-this.t0)-this.st; if(Math.abs(e)>0.2) this.t0=a-this.st; else this.st+=e*Math.min(1,dt*5); } else this.t0=null; },
  lat(){ return AC&&this.t0!==null?clamp(Number.isFinite(AC.outputLatency)&&AC.outputLatency||AC.baseLatency||0,0,0.25):0; },
  at(t){ return this.t0+t; },
  band(){ /* basse, accords et batterie, préparés 0,25 s à l'avance */
    const c=this.c, h=c.sp/2; while(this.stp*h<this.st+0.25&&this.stp<c.beats*2){ const i=this.stp++, t=i*h; if(this.t0===null) continue; if(this.k.me){ zkValse(this,i-(this.k.pk||0)*2,t); continue; } const w=this.at(t), ro=+(c.ch[Math.floor(i/4)%c.ch.length]||0), b=zkNote(this.k,ro)-24;
      if(i%4===0){ this.snd(b+(b<40?12:0),w,c.sp*1.7,2,0.16); for(const q of [0,2,4]) this.snd(zkNote(this.k,ro+q)-(ro>3?12:0),w,c.sp*1.8,2,0.024); } if(i%4===2) this.snd(b+12,w,c.sp*0.8,2,0.07); const dk='k.h.s.h.'[i%8]; if(dk!=='.') this.drum(dk,w); }
    /* notes laissées au jeu en facile */
    for(const n of this.notes) if(n.auto&&!n.done&&n.t<this.st+0.2){ n.done=1; if(this.t0!==null) this.snd(n.m,this.at(n.t),n.len*0.95,this.ins,0.07); } },
  win(){ const h=S.ez.aim!==false; return h?[0.12,0.24]:[0.075,0.16]; },
  press(l){
    if(this.ph==='piano'){ this.key(l); return; } if(this.ph!=='play'||PAUSE||l>=this.L) return; const pd=this.pads[l]; if(pd) pd.on=1; const v=this.st-this.lat(), W=this.win(); let b=null, bd=9; for(const n of this.notes){ if(n.done||n.auto||n.lane!==l) continue; const d=Math.abs(n.t-v); if(n.t-v>W[1]) break; if(d<bd){ bd=d; b=n; } }
    if(!b||bd>W[1]){ if(this.t0!==null) this.drum('h',AC.currentTime); return; }
    b.done=1; const pf=bd<=W[0]; this.combo++; this.maxc=Math.max(this.maxc,this.combo); if(pf) this.perf++; else this.good++; this.pts+=(pf?100:60)*this.mul()+(b.gold?200:0); this.snd(b.m,AC?AC.currentTime:0,Math.max(0.3,b.len*1.05),this.ins,(pf?0.2:0.15)*(this.ins===3?0.8:1)); vib(12); if(b.gold){ this.gold++; addCoins(2); }
    this.msg(b.gold?'🌟 Étoile d\'or !':pf?'Parfait !':'Bien !',b.gold?'#ffe066':pf?'#fff':'#bfe6ff'); burst(this.scene,(l-(this.L-1)/2)*this.lw,0.4,2.2,b.gold?'#ffe066':ZKC[l],pf?8:4,3.4,true); this.pul=1; if([10,25,50,100].includes(this.combo)){ this.msg('🔥 '+this.combo+' à la suite !','#ffd23f'); if(PA) PA.waveT=1; }
  },
  mul(){ return this.combo>=50?4:this.combo>=25?3:this.combo>=10?2:1; },
  msg(t,c){ const e=$('zkMsg'); if(!e) return; e.textContent=t; e.style.color=c||'#fff'; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  fin(){ const n=this.c.n, a=n?(this.perf+this.good*0.65)/n:0, st=a>=0.93?5:a>=0.8?4:a>=0.62?3:a>=0.4?2:1, Z=S.zik, o=Z.st[this.k.id][this.lv], b0=zikStars(); this.ph='fin'; this.over=true; $('hud').classList.remove('zkPl'); if(st>o) Z.st[this.k.id][this.lv]=st; const b1=zikStars(), nw=ZK.find(k=>k.need>b0&&k.need<=b1); addCoins(st*5*(1+this.lv)+Math.floor(this.maxc/5)); save(); sfx('win'); if(PA) PA.waveT=5; confetti(this.scene,0,4,-12); confetti(this.scene,-3,3.5,-12); if(this.tour) return zkSuite(this,a); GAMES.zik.redo=[this.k.id,this.lv];
    setTimeout(()=>{ if(G===this&&this.ph==='fin') showResult({icon:st>=4?'🌟':'🎵',title:'⭐'.repeat(st)+'☆'.repeat(5-st),sub:nw?'🔓 Nouvelle musique : '+nw.t+' !':this.k.t+' · '+ZKL[this.lv][0]+(st<5?' · encore un petit effort pour 5 étoiles !':' · c\'est parfait !'),stats:[['🎯 Parfait',this.perf],['👍 Bien',this.good],['💨 Ratées',this.miss],['🔥 Meilleure série',this.maxc],['🪙 Pièces','+'+this.earned]]}); },900); },
  /* ---------- piano libre ---------- */
  piano(){ closeChoice(); this.ph='piano'; this.ins=0; this.rec=null; this.pb=null; this.lanes(4); this.rail.visible=false; this.st=0; bgmStop(); this.gain(); const N=['Do','Ré','Mi','Fa','Sol','La','Si','Do'], C=['#ff4f6b','#ff8a1f','#ffc933','#3ad17a','#22c5c5','#4f8bff','#8b5cf6','#ff4fb0'];
    gxSet('<div class="zkKeys">'+N.map((n,i)=>'<button data-k="p'+i+'" style="--c:'+C[i]+'">'+n+'</button>').join('')+'</div><div class="zkTools"><button data-k="ins" id="zkI">🎹 Piano</button><button data-k="rec" id="zkR">⏺️ Enregistrer</button><button data-k="pl" id="zkL">▶️ Écouter</button><button data-k="men">🎵 Musiques</button></div><div class="zkMsg" id="zkMsg"></div>'); $('hud').classList.add('zkPl'); this.pc=C; banner('🎹 À toi de jouer !'); this.pui(); },
  pui(){ setText('zkI',['🎹 Piano','🔔 Clochettes','🎶 Flûte','🤖 Robot'][this.ins]); setText('zkR',this.rec?'⏹️ Arrêter':'⏺️ Enregistrer'); setText('zkL',this.pb?'⏹️ Arrêter':'▶️ Écouter'); const e=$('zkL'); if(e) e.style.opacity=S.zik.rec.length?1:0.45; },
  key(i,ins,silent){ const q=ins===undefined?this.ins:ins; this.snd(60+[0,2,4,5,7,9,11,12][i],AC?AC.currentTime:0,q===1?1.2:q===2?0.7:0.8,q,q===3?0.16:0.2); this.pul=1; const e=this.eq[Math.round(2+i*8/7)]; if(e) e.userData.k=1; burst(this.scene,(i-3.5)*1.3,2.6,-13,this.pc[i],5,3.2,true); const p=this.pals[i%2]; p.j=0.35; if(!silent){ if(this.rec&&this.rec.length<300) this.rec.push([+(this.st-this.r0).toFixed(3),i,q]); if(this.rec&&this.rec.length===1){ this.r0+=this.rec[0][0]; this.rec[0][0]=0; } } },
  onBtn(k,on){ if(!on) return; if(k[0]==='l'&&k.length===2) this.press(+k[1]); else if(this.ph==='piano'){ if(k[0]==='p'&&k!=='pl') { this.key(+k[1]); return; } sfx('click');
      if(k==='ins') this.ins=(this.ins+1)%4; else if(k==='rec'){ if(this.rec){ if(this.rec.length>2){ S.zik.rec=this.rec; save(); this.msg('💾 C\'est enregistré !','#fff'); if(!S.zik.w){ S.zik.w=1; addCoins(5); } } this.rec=null; } else { this.rec=[]; this.r0=this.st; this.pb=null; this.msg('🔴 Joue ta musique !','#ff9bb0'); } }
      else if(k==='pl'){ if(this.pb) this.pb=null; else if(S.zik.rec.length){ this.rec=null; this.pb={i:0,t:-0.3}; } else this.msg('Enregistre d\'abord un morceau','#fff'); } else if(k==='men'){ this.rec=this.pb=null; this.rail.visible=true; $('hud').classList.remove('zkPl'); this.menu(); return; } this.pui(); } },
  onDown(x,y,b,pt){ if(this.ph==='play'&&y>innerHeight*0.45){ const w=this.lw*this.L/(8.3*0.577*(innerWidth/innerHeight)*2)*innerWidth, l=Math.floor((x-(innerWidth-w)/2)/w*this.L); if(l>=0&&l<this.L) this.press(l); } },
  onKey(c){ const m=this.L===3?{KeyD:0,KeyF:1,KeyJ:1,KeyK:2,Digit1:0,Digit2:1,Digit3:2,ArrowLeft:0,ArrowDown:1,ArrowUp:1,ArrowRight:2}:{KeyD:0,KeyF:1,KeyJ:2,KeyK:3,Digit1:0,Digit2:1,Digit3:2,Digit4:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3}; if(this.ph==='piano'){ const i=c.startsWith('Digit')?+c[5]-1:['KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL'].indexOf(c); if(i>=0&&i<8) this.key(i); return; } if(m[c]!==undefined) this.press(m[c]); },
  /* ---------- à chaque image ---------- */
  update(dt){
    this.t+=dt; this.pul=Math.max(0,this.pul-dt*4); this.fit();
    if(this.ph==='play'){ this.clock(dt); this.band(); const v=this.st-this.lat(), W=this.win(), sp=this.c.sp, n0=Math.ceil(-this.st/sp);
      if(this.st<0&&n0<=3&&n0>0&&n0!==this.cnt){ this.cnt=n0; this.msg(String(n0),'#fff'); if(this.t0!==null) this.drum('s',AC.currentTime); } this.beat=Math.max(0,1-(((this.st/sp)%1+1)%1)*1.6);
      const ap=[2.3,1.9,1.55][this.lv]; let u=0; for(const n of this.notes){ if(n.done||n.auto) continue; const d=n.t-v; if(d>ap) break; if(d<-W[1]){ n.done=1; this.miss++; this.combo=0; this.msg('Raté','#ff9bb0'); continue; } if(u>=this.pool.length) break; const m=this.pool[u++], q=d/ap; m.visible=true; m.material=n.gold?this.sm[4]:this.sm[n.lane]; m.position.set((n.lane-(this.L-1)/2)*this.lw,0.25+Math.max(0,q)*0.35,2.2-d/ap*14.5); m.scale.setScalar(Math.min(1.15,this.lw)*(n.gold?1.05:0.88)*clamp((1-q)*5,0.05,1)); m.rotation.z=n.gold?this.t*2:0; }
      for(;u<this.pool.length;u++) this.pool[u].visible=false; const e=$('zkBar'); if(e) e.style.width=clamp(this.st/this.c.dur,0,1)*100+'%'; if(this.st>this.c.dur+0.9) this.fin(); }
    else { for(const m of this.pool) m.visible=false; if(this.ph==='piano'){ this.st+=dt; this.beat=this.pul*0.6; const b=this.pb; if(b){ b.t+=dt; const R=S.zik.rec; while(b.i<R.length&&R[b.i][0]<=b.t){ this.key(R[b.i][1],R[b.i][2],true); const e=document.querySelector('[data-k="p'+R[b.i][1]+'"]'); if(e){ e.classList.add('down'); setTimeout(()=>e.classList.remove('down'),160); } b.i++; } if(b.i>=R.length&&b.t>R[R.length-1][0]+0.8){ this.pb=null; this.pui(); } } } else this.beat=Math.max(0,Math.sin(this.t*5))*0.6; }
    for(const p of this.pads){ p.on=Math.max(0,p.on-dt*5); p.gl.material.opacity=p.on*0.5; const k=1+p.on*0.28+this.beat*0.05; p.p.scale.set(k,k,k); }
    this.dance(dt);
  },
  idle(dt){ this.t+=dt; this.beat=Math.max(0,Math.sin(this.t*6))*0.8; this.pul=0; for(const m of this.pool) m.visible=false; this.dance(dt); },
  dance(dt){ const b=this.beat, w=Math.sin(this.t*3.2); this.pals.forEach((p,i)=>{ p.j=Math.max(0,(p.j||0)-dt); const j=p.j>0?Math.sin((1-p.j/0.35)*Math.PI)*0.9:0; p.g.position.y=1.05+b*0.35+j; p.b.rotation.z=Math.sin(this.t*3.2+i*3)*0.16; p.arms.forEach((a,k)=>{ a.rotation.z=(k?-1:1)*(1.5+Math.sin(this.t*6.4+i+k)*0.8); }); });
    this.eq.forEach((m,i)=>{ m.userData.k=Math.max(0,(m.userData.k||0)-dt*2.5); const h=0.7+Math.abs(Math.sin(this.t*2.1+i*1.3))*1.6*(0.35+b)+this.pul*1.4*Math.abs(Math.sin(i*2.7+this.t*3))+m.userData.k*4; m.scale.y=lerp(m.scale.y,h,damp(14,dt)); m.position.y=1+m.scale.y/2; });
    this.bm.forEach((c,i)=>{ c.rotation.z=Math.sin(this.t*0.7+i*1.6)*0.42; c.rotation.x=-0.25+Math.sin(this.t*0.5+i)*0.12; c.material.opacity=0.07+b*0.08+this.pul*0.05; });
    P.y=1.05+b*0.22; P.yaw=w*0.35; },
  camUpd(dt){ if(PA){ const s=1.5; PA.root.scale.setScalar(s); const a=PA.arms; if(a&&a[0]&&a[1]){ a[0].rotation.x=-2.3-Math.sin(this.t*6.4)*0.55; a[1].rotation.x=-2.3+Math.sin(this.t*6.4)*0.55; } }
    const land=innerWidth>innerHeight, pn=this.ph==='piano'||this.ph==='menu'||this.ph==='fin'; camera.position.set(0,pn?(land?4.2:5.2):6.1,pn?(land?-4.5:2):7.9); camera.lookAt(0,pn?(land?2.4:1.2):land?0.9:0.4,pn?-16:-4.6); },
  hud(){ setText('zkP',this.pts); setText('zkC','🔥 '+this.combo+' · ×'+this.mul()); },
  /* en ligne : les copains jouent dans le même groupe, à côté de moi */
  netDraw(p,dt){ netDrawDefault(this,p,dt); const i=[...NET.players.values()].indexOf(p), r=p.A.root; r.position.set((i%2?1:-1)*(1.9+(i>>1)*0.9),P.y+Math.abs(Math.sin(this.t*3.2+i))*0.12,P.z-0.8-(i>>1)); r.rotation.y=P.yaw; r.scale.setScalar(1.3); },
  netScore(){ return this.ph==='piano'?'🎹 Piano':'⭐ '+this.pts; },
  stop(){ $('hud').classList.remove('zkPl'); if(PA) PA.root.scale.setScalar(1); const g=this.g; this.g=null; this.pb=this.rec=null; if(g&&AC){ try{ g.gain.setTargetAtTime(0,AC.currentTime,0.08); setTimeout(()=>{ try{ g.disconnect(); }catch(e){} },700); }catch(e){} } }
};
GAME_EXTRA.unshift({id:'zik',ic:'🎵',t:'Étoiles en Musique',d:'20 musiques à jouer en rythme avec les étoiles, 5 concerts, et un piano pour inventer !',bg:'linear-gradient(140deg,#8b5cf6,#ff4f8b)',
  best:()=>{ const n=zikStars(); return n?'⭐ '+(n+nivStars('zk'))+' étoiles sur '+(ZK.length*5+ZKT.length*3):'Nouveau !'; }});
TUTO.zik=[{g:'none',t:'🎵 Étoiles en Musique : c\'est toi qui joues la chanson !'},{g:'tap',at:{x:0.35,y:0.84},t:'Quand une étoile arrive sur son anneau, touche la même couleur en bas.'},
  {g:'none',t:'🔥 Plus tu en réussis à la suite, plus tu marques. Si tu rates, ce n\'est pas grave !'},{g:'none',t:'🎹 Avec le piano libre, invente ta musique et enregistre-la. À toi !'}];
SONGS.zik={bpm:108,root:64,scale:[0,2,4,7,9],lead:'triangle',bass:'sine',prog:[0,3,5,4],mel:[0,null,2,null,4,null,2,null, 5,null,4,null,2,null,null,null, 4,null,5,null,7,null,5,null, 4,null,2,null,0,null,null,null],drum:'k.h.s.h.k.h.s.h.',vol:0.7,pluck:true};
