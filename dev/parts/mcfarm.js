/* =========================================================
   42. Monde de Blocs : cannes à sucre 🎋, machine à jus 🧃,
       imprimante 3D 🖨️ (figurines et selle de dragon)
   - Canne à sucre (bloc 56) : pousse au bord de l'eau (générée
     avec le monde), se récolte (les morceaux au-dessus tombent
     aussi), se replante sur herbe/terre/sable et repousse
     jusqu'à 3 blocs de haut.
   - Machine à jus (objet 186) : touche-la avec une canne → les
     rouleaux tournent, le verre se remplit → 🥤 Jus de canne
     (objet 185, compté). Boire (⚔️ ou toucher le sol avec le jus
     en main) : +6 ❤️ en survie et ⚡ énergie 25 s (plus vite,
     plus haut). Ton dragon 🐉 adore ça aussi.
   - Imprimante 3D (objet 188) : on choisit un modèle (12
     figurines ou 🏇 selle de dragon) et une couleur de filament
     (4 bobines ou arc-en-ciel), l'objet apparaît couche par couche
     (plan de coupe), puis on le récupère. Les figurines se posent
     comme les squishies (objets 200 à 259). En survie : 1 canne
     à sucre par impression (le vrai filament PLA est fait avec
     des plantes comme la canne à sucre ou le maïs).
   ========================================================= */
mdef(56,'Canne à sucre',[63,63,62],{hard:0.2,glass:1,c:'#7fd35a',cane:1});
MITEMS[185]={n:'Jus de canne',ic:'🥤',juice:1,d:'Bois-le : +6 ❤️ et plein d\'énergie !'};
MITEMS[186]={n:'Machine à jus de canne',ic:'🧃',mach:'juicer',price:60,d:'Touche-la avec une canne à sucre : elle fait du jus !'};
MITEMS[187]={n:'Selle de dragon',ic:'🏇',saddle:1,price:40,d:'Touche ton dragon pour lui mettre la selle, puis monte dessus !'};
MITEMS[188]={n:'Imprimante 3D',ic:'🖨️',mach:'printer',price:120,d:'Choisis un modèle et une couleur : elle l\'imprime couche par couche !'};
const PRT=[{n:'Dinosaure',ic:'🦖'},{n:'Fusée',ic:'🚀'},{n:'Trophée',ic:'🏆'},{n:'Pieuvre',ic:'🐙'},{n:'Chat',ic:'🐱'},{n:'Dé',ic:'🎲'},
  {n:'Plante en pot',ic:'🪴'},{n:'Robot',ic:'🤖'},{n:'Étoile',ic:'⭐'},{n:'Mini dragon',ic:'🐉'},{n:'Château',ic:'🏰'},{n:'Petite voiture',ic:'🚗'}];
const PCOL=[{n:'rouge',c:'#e63946'},{n:'jaune',c:'#ffd23f'},{n:'bleu',c:'#3b82f6'},{n:'vert',c:'#3ad17a'},{n:'arc-en-ciel',c:'rainbow'}];
const PRT_SADDLE=99;
const prtId=(m,c)=>200+m*5+c;
PRT.forEach((p,m)=>PCOL.forEach((q,c)=>{ MITEMS[prtId(m,c)]={n:p.n+' ('+q.n+')',ic:p.ic,squish:true,prt:[m,c]}; }));
/* les figurines imprimées */
function prtMesh(m,ci){
  const g=new THREE.Group(), PAL=['#e63946','#ffd23f','#3b82f6','#3ad17a'], rb=PCOL[ci]&&PCOL[ci].c==='rainbow'; let k=0;
  const C=()=>rb?PAL[(k++)%4]:PCOL[ci]?PCOL[ci].c:'#e63946', DK='#1d1846', WH='#ffffff';
  const A=(w,h,d,x,y,z,c)=>{ const q=mk(box(w,h,d),lam(c||C())); q.position.set(x,y,z); g.add(q); return q; };
  const S=(r,x,y,z,c)=>{ const q=mk(sph(r),lam(c||C())); q.position.set(x,y,z); g.add(q); return q; };
  const Y=(a,b,h,x,y,z,c,s)=>{ const q=mk(cyl(a,b,h,s||12),lam(c||C())); q.position.set(x,y,z); g.add(q); return q; };
  const K=(r,h,x,y,z,c,s)=>{ const q=mk(cone(r,h,s||8),lam(c||C())); q.position.set(x,y,z); g.add(q); return q; };
  const eyes=(y,z,dx,s)=>{ for(const e of [-1,1]){ A(s||0.06,s||0.06,0.02,e*dx,y,z,WH); A((s||0.06)*0.5,(s||0.06)*0.5,0.02,e*dx,y,z+0.012,DK); } };
  switch(m){
    case 0: { A(0.34,0.3,0.5,0,0.36,0); const hd=C(); A(0.28,0.24,0.34,0,0.62,0.3,hd); A(0.24,0.08,0.26,0,0.48,0.32,hd); eyes(0.68,0.47,0.08);
      for(let i=-2;i<=2;i++) A(0.03,0.04,0.02,i*0.04,0.52,0.47,WH);
      for(const s of [-1,1]){ A(0.12,0.26,0.16,s*0.12,0.12,-0.05); A(0.06,0.12,0.06,s*0.14,0.42,0.27).rotation.x=0.6; }
      const t=A(0.16,0.14,0.42,0,0.32,-0.42); t.rotation.x=0.35; for(let i=0;i<3;i++) K(0.05,0.1,0,0.56-i*0.04,0.1-i*0.16); break; }
    case 1: { Y(0.15,0.15,0.5,0,0.4,0); K(0.15,0.26,0,0.78,0); Y(0.16,0.16,0.05,0,0.58,0); S(0.065,0,0.5,0.13,'#9fe8ff');
      for(let i=0;i<3;i++){ const a=i/3*TAU, f=A(0.03,0.22,0.16,Math.sin(a)*0.18,0.2,Math.cos(a)*0.18); f.rotation.y=a; } Y(0.08,0.11,0.1,0,0.1,0,'#5b5f6b'); break; }
    case 2: { A(0.34,0.07,0.34,0,0.035,0); A(0.26,0.07,0.26,0,0.1,0); Y(0.045,0.07,0.2,0,0.23,0); Y(0.2,0.1,0.26,0,0.46,0,null,16);
      for(const s of [-1,1]){ A(0.04,0.16,0.04,s*0.22,0.48,0); A(0.08,0.04,0.04,s*0.19,0.56,0); A(0.08,0.04,0.04,s*0.19,0.4,0); } Y(0.21,0.21,0.02,0,0.59,0,null,16); break; }
    case 3: { const h=S(0.2,0,0.46,0); h.scale.set(1,1.2,1); eyes(0.47,0.19,0.08,0.08);
      for(let i=0;i<8;i++){ const a=i/8*TAU, x=Math.sin(a), z=Math.cos(a); const s1=A(0.07,0.07,0.2,x*0.18,0.2,z*0.18); s1.rotation.y=a; s1.rotation.x=0.9; const s2=A(0.06,0.06,0.16,x*0.3,0.07,z*0.3); s2.rotation.y=a; s2.rotation.x=0.2; } break; }
    case 4: { const c0=C(); A(0.3,0.26,0.44,0,0.22,-0.04,c0); A(0.3,0.26,0.26,0,0.46,0.2,c0); eyes(0.5,0.33,0.07); A(0.05,0.03,0.02,0,0.43,0.335,'#ff8fb0');
      for(const s of [-1,1]){ K(0.06,0.12,s*0.1,0.64,0.2); A(0.08,0.12,0.08,s*0.1,0.06,0.12); A(0.08,0.12,0.08,s*0.1,0.06,-0.2); A(0.14,0.01,0.01,s*0.12,0.42,0.34,DK); }
      const t=A(0.06,0.06,0.3,0,0.42,-0.36); t.rotation.x=-0.8; break; }
    case 5: { A(0.42,0.42,0.42,0,0.21,0); const dot=(x,y,z)=>A(0.07,0.07,0.07,x,y,z,WH);
      dot(0,0.21,0.2); for(const [a,b] of [[-1,-1],[1,1],[0,0],[-1,1],[1,-1]]) dot(a*0.11,0.42,b*0.11); for(const [a,b] of [[-1,-1],[0,0],[1,1]]) dot(0.2,0.21+a*0.11,b*0.11); break; }
    case 6: { Y(0.17,0.12,0.24,0,0.12,0,null,10); Y(0.17,0.17,0.03,0,0.245,0,'#6b4220',10); Y(0.025,0.025,0.32,0,0.4,0,'#3fae4a',6);
      for(const [a,y] of [[0,0.32],[2.1,0.42],[4.2,0.5]]){ const l=A(0.18,0.03,0.08,Math.sin(a)*0.09,y,Math.cos(a)*0.09,'#3fae4a'); l.rotation.y=a+Math.PI/2; l.rotation.z=0.3; }
      for(let i=0;i<5;i++){ const a=i/5*TAU; S(0.06,Math.sin(a)*0.07,0.6,Math.cos(a)*0.07); } S(0.05,0,0.61,0,'#ffd23f'); break; }
    case 7: { const b=C(); for(const s of [-1,1]){ A(0.1,0.2,0.12,s*0.09,0.1,0,'#9aa0aa'); A(0.08,0.24,0.08,s*0.22,0.38,0,b); }
      A(0.34,0.28,0.24,0,0.34,0,b); A(0.14,0.08,0.02,0,0.36,0.125,'#5ffbf1'); A(0.28,0.22,0.24,0,0.6,0); eyes(0.62,0.125,0.07,0.07);
      A(0.12,0.03,0.02,0,0.54,0.125,DK); Y(0.012,0.012,0.12,0,0.77,0,'#9aa0aa',6); S(0.035,0,0.84,0,'#ff4d4d'); break; }
    case 8: { if(THREE.ExtrudeGeometry&&THREE.Shape){ const sh=new THREE.Shape(); for(let i=0;i<10;i++){ const a=Math.PI/2+i*Math.PI/5, r=i%2?0.13:0.3; i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r); }
        const geo=geoC('PSTAR',()=>new THREE.ExtrudeGeometry(sh,{depth:0.1,bevelEnabled:false})), st=mk(geo,lam(C())); st.position.set(0,0.4,-0.05); g.add(st); }
      else A(0.4,0.4,0.1,0,0.4,0); A(0.22,0.06,0.16,0,0.03,0); eyes(0.42,0.065,0.06,0.06); break; }
    case 9: { const d=dragonMesh(rb?'#e63946':PCOL[ci]?PCOL[ci].c:'#e63946',rb); d.g.scale.setScalar(0.12); g.add(d.g); break; }
    case 10: { const c0=C(); A(0.44,0.26,0.44,0,0.13,0,c0); for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const t=C(); A(0.14,0.42,0.14,x*0.22,0.21,z*0.22,t); for(const [a,b] of [[-1,-1],[1,1]]) A(0.04,0.06,0.04,x*0.22+a*0.05,0.45,z*0.22+b*0.05,t); }
      for(let i=-2;i<=2;i++) A(0.05,0.06,0.04,i*0.08,0.29,0.2,c0); A(0.12,0.16,0.02,0,0.08,0.221,DK); Y(0.008,0.008,0.2,0.22,0.55,0.22,'#9aa0aa',5); A(0.1,0.06,0.01,0.27,0.62,0.22,'#ffd23f'); break; }
    case 11: { const c0=C(); A(0.3,0.12,0.56,0,0.13,0,c0); A(0.26,0.12,0.3,0,0.25,-0.03,c0); A(0.27,0.09,0.02,0,0.25,0.125,'#9fe8ff'); A(0.27,0.09,0.02,0,0.25,-0.185,'#9fe8ff');
      for(const [x,z] of [[-1,1],[1,1],[-1,-1],[1,-1]]){ const w=Y(0.06,0.06,0.04,x*0.16,0.07,z*0.18,DK,10); w.rotation.z=Math.PI/2; } A(0.05,0.03,0.01,-0.09,0.14,0.282,'#fff3a0'); A(0.05,0.03,0.01,0.09,0.14,0.282,'#fff3a0'); break; }
    case PRT_SADDLE: { const s=saddleMesh(rb?'#e63946':PCOL[ci]?PCOL[ci].c:'#8b4a22'); s.position.y=0.05; g.add(s); break; }
  }
  return g; }
/* la selle (utilisée aussi sur le dragon) */
function saddleMesh(col){ const g=new THREE.Group(), dk=shadeHex(col,0.7), A=(w,h,d,x,y,z,c)=>{ const q=mk(box(w,h,d),lam(c)); q.position.set(x,y,z); g.add(q); return q; };
  A(0.7,0.12,0.8,0,0.06,0,col); A(0.66,0.06,0.2,0,0.15,-0.3,dk); A(0.2,0.2,0.16,0,0.2,0.34,dk); A(0.24,0.05,0.2,0,0.31,0.36,'#ffd23f');
  A(0.72,0.03,0.82,0,0.0,0,'#ffd23f'); for(const s of [-1,1]){ A(0.04,0.5,0.12,s*0.37,-0.2,0.05,dk); A(0.12,0.04,0.1,s*0.4,-0.47,0.05,'#c9ced6'); }
  return g; }
{ const sm=squishMesh; squishMesh=function(id){ const it=MITEMS[id]; if(!it||!it.prt) return sm.apply(this,arguments); const g=new THREE.Group(), inner=prtMesh(it.prt[0],it.prt[1]); g.add(inner); return {g,inner}; }; }
/* textures de la canne à sucre (tuiles 62 : côté, 63 : dessus) */
{ const ba=mcBuildAtlas; let done=false;
  mcBuildAtlas=function(){ const t=ba.apply(this,arguments); if(done||!mcAtlasC) return t; done=true;
    const g=mcAtlasC.getContext('2d'), rnd=mulberry32(4242);
    const T=(i,fn)=>{ const ox=(i%8)*16, oy=Math.floor(i/8)*16; g.clearRect(ox,oy,16,16); fn((x,y,col)=>{ if(x<0||y<0||x>15||y>15) return; g.fillStyle=col; g.fillRect(ox+x,oy+y,1,1); }); };
    T(62,P=>{ for(const [x0,off] of [[2,3],[7,0],[12,6]]) for(let y=0;y<16;y++){ const joint=(y+off)%6===0, f=1+(rnd()-0.5)*0.12;
        for(let dx=0;dx<2;dx++) P(x0+dx,y,joint?'#4f8f2f':dx?'rgb('+Math.round(110*f)+','+Math.round(190*f)+','+Math.round(70*f)+')':'rgb('+Math.round(150*f)+','+Math.round(220*f)+','+Math.round(95*f)+')');
        if(joint){ P(x0-1,y,'#6fbf4a'); P(x0+2,y,'#6fbf4a'); } }
      for(const [x,y,d] of [[4,4,1],[9,9,-1],[14,2,-1],[1,11,1]]) for(let k=0;k<4;k++) P(x+k*d,y-k,'#8fdc5a'); });
    T(63,P=>{ for(const [x,y] of [[2,3],[7,8],[12,4],[5,13],[11,12]]) for(let a=0;a<2;a++) for(let b=0;b<2;b++) P(x+a,y+b,a===b?'#9ae36a':'#6fbf4a'); });
    t.needsUpdate=true; return t; }; }
{ const M=GAMES.mc;
  const PAL=['#e63946','#ffd23f','#3b82f6','#3ad17a'];
  /* ---------------- cannes à sucre ---------------- */
  { const gp=M.genPost; M.genPost=function(W,cx,cz){ const r=gp?gp.apply(this,arguments):undefined; if(this.dim&&this.dim!=='earth') return r; const sd=this.seed|0, x0=cx*16, z0=cz*16;
      for(let z=1;z<15;z++) for(let x=1;x<15;x++){ const X=x0+x, Z=z0+z; if(ihash(X*7+1,Z*13+5,sd+71)>0.16) continue;
        let y=MCH-2; while(y>1&&!W[(y*16+z)*16+x]) y--; const b=W[(y*16+z)*16+x]; if(b!==1&&b!==2&&b!==5) continue; if(W[((y+1)*16+z)*16+x]) continue;
        let wet=false; for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]) if(W[(y*16+z+c)*16+x+a]===10) wet=true; if(!wet) continue;
        const h=1+Math.floor(ihash(X,Z,sd+72)*3); for(let k=1;k<=h&&y+k<MCH;k++) W[((y+k)*16+z)*16+x]=56; }
      return r; }; }
  { const br=M.breakAt; M.breakAt=function(h){ const b=this.get(h.x,h.y,h.z), r=br.apply(this,arguments);
      if(b===56&&!this.get(h.x,h.y,h.z)){ let y=h.y+1, n=0; while(y<MCH&&this.get(h.x,y,h.z)===56){ this.setB(h.x,y,h.z,0); n++; y++; } if(n&&this.mode==='survival') this.addInv(56,n);
        if(n) burst(this.scene,h.x+0.5,h.y+1+n/2,h.z+0.5,'#7fd35a',6*n,3); }
      return r; }; }
  M.caneGrow=function(force){ if(this.dim&&this.dim!=='earth') return 0; const pcx=Math.floor(P.x)>>4, pcz=Math.floor(P.z)>>4; let n=0;
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){ const c=this.CH.get(ck(pcx+i,pcz+j)); if(!c||!c.W) continue; const W=c.W;
      for(let z=0;z<16;z++) for(let x=0;x<16;x++){ for(let y=1;y<MCH-1;y++){ if(W[(y*16+z)*16+x]!==56||W[((y-1)*16+z)*16+x]===56) continue;
          let t=y; while(t<MCH-1&&W[(t*16+z)*16+x]===56) t++; if(t-y<3&&!W[(t*16+z)*16+x]&&(force||Math.random()<0.3)){ this.setB(c.cx*16+x,t,c.cz*16+z,56); n++; } break; } } }
    return n; };
  { const pa=M.placeAt; M.placeAt=function(h){ const id=this.hot[this.sel];
      if(id===56){ const x=h.x+h.nx, y=h.y+h.ny, z=h.z+h.nz, below=this.get(x,y-1,z); if(below!==1&&below!==2&&below!==5&&below!==56){ banner('🎋 La canne à sucre se plante sur l\'herbe, la terre ou le sable (et elle aime l\'eau)'); sfx('nope'); return; }
        if(this.get(x,y,z)===56||(this.get(x,y-3,z)===56&&below===56&&this.get(x,y-2,z)===56)){ sfx('nope'); return; } }
      if(id===185) return this.drinkJuice();
      const it=MITEMS[id];
      if(it&&it.mach&&this.avail(id)){ if(this.dim&&this.dim!=='earth'){ banner(it.ic+' Pose-la sur la Terre'); sfx('nope'); return; }
        if(this.machs.length>=16){ banner('🧰 Déjà 16 machines : reste appuyé sur l\'une d\'elles pour la ranger'); sfx('nope'); return; }
        const x=h.x+h.nx, y=h.y+h.ny, z=h.z+h.nz, below=this.get(x,y-1,z), cur=this.get(x,y,z); if(!below||MB[below].liquid||(cur&&!MB[cur].liquid)) return;
        this.addMach(it.mach,x+0.5,y,z+0.5,Math.atan2(P.x-(x+0.5),P.z-(z+0.5))); sfx('place'); this.dirtySave=true;
        banner(it.mach==='juicer'?'🧃 Machine à jus posée : touche-la avec une canne à sucre 🎋':'🖨️ Imprimante 3D posée : touche-la pour imprimer un objet !'); return; }
      if(it&&it.saddle){ banner('🏇 Touche ton dragon 🐉 pour lui mettre la selle'); return; }
      return pa.apply(this,arguments); }; }
  M.caneTick=function(dt){ this.cgT=(this.cgT===undefined?20:this.cgT)-dt; if(this.cgT<=0){ this.cgT=20; this.caneGrow(false); } };
  /* ---------------- jus de canne ---------------- */
  M.drinkJuice=function(){ if((this.inv[185]||0)<1){ banner('🥤 Plus de jus : mets une canne à sucre 🎋 dans la machine à jus 🧃'); sfx('nope'); return false; }
    this.inv[185]--; this.energy=25; if(this.mode==='survival') this.hp=Math.min(20,(this.hp||0)+6);
    tone(500,300,0.12,'sine',0.06); tone(450,280,0.12,'sine',0.06,0.15); tone(420,250,0.12,'sine',0.06,0.3); tone(700,1300,0.25,'triangle',0.05,0.45);
    burst(this.scene,P.x,P.y+1.4,P.z,'#c9f26b',14,3,true); this.renderHot(); this.hud&&this.hud(); vib(40); saveSoon();
    banner('🥤 Glou glou ! Plein d\'énergie ⚡ : tu cours plus vite et tu sautes plus haut'+(this.mode==='survival'?' (+6 ❤️)':'')+' · reste : '+this.inv[185]); return true; };
  { const sp=M.speedMul; M.speedMul=function(){ const s=sp.apply(this,arguments); return this.energy>0?s*1.45:s; }; }
  { const d=Object.getOwnPropertyDescriptor(M,'jumpV'); if(d&&d.get) Object.defineProperty(M,'jumpV',{configurable:true,enumerable:true,get(){ const v=d.get.call(this); return this.energy>0?v*1.28:v; }}); }
  { const oa=M.onAction; M.onAction=function(){ if(!this.ride&&this.hot[this.sel]===185){ this.drinkJuice(); return; } return oa.apply(this,arguments); }; }
  { const rh=M.renderHot; M.renderHot=function(){ const r=rh.apply(this,arguments), w=$('mcHot'); if(!w||!w.children) return r;
      for(let i=0;i<9;i++){ if(this.hot[i]!==185) continue; const b=w.children[i]; if(!b) continue; const n=this.inv[185]||0; b.innerHTML='<span style="font-size:21px">🥤</span><b>'+n+'</b>'; b.style.opacity=n>0?'1':'0.4'; }
      return r; }; }
  /* ---------------- machines (posées comme les véhicules, rangées en restant appuyé) ---------------- */
  M.machMesh=function(k){ const g=new THREE.Group(), p={}, A=(w,h,d,c,x,y,z,par)=>{ const q=mk(box(w,h,d),typeof c==='string'?lam(c):c); q.position.set(x,y,z); (par||g).add(q); return q; };
    const glass=matC('vglass',()=>new THREE.MeshLambertMaterial({color:'#bfe6ff',transparent:true,opacity:0.55})), glw=c=>matC('G'+c,()=>new THREE.MeshBasicMaterial({color:c}));
    if(k==='juicer'){
      A(1.1,0.7,0.8,'#2fae63',0,0.35,0); A(1.14,0.08,0.84,'#f4f4f4',0,0.72,0); A(1.12,0.06,0.82,'#f4f4f4',0,0.03,0); A(0.5,0.22,0.02,'#ffffff',0,0.42,0.41);
      A(0.06,0.5,0.06,'#c9ced6',-0.45,1.0,0); A(0.06,0.5,0.06,'#c9ced6',0.45,1.0,0); A(0.96,0.06,0.12,'#c9ced6',0,1.26,0);
      p.rolls=[]; for(const x of [-0.12,0.12]){ const r=mk(cyl(0.11,0.11,0.7,12),lam('#9aa0aa')); r.rotation.z=Math.PI/2; r.position.set(0,1.0,x); g.add(r); p.rolls.push(r); }
      const fun=mk(cyl(0.3,0.12,0.25,4),lam('#ffd23f')); fun.position.set(0,1.38,0); fun.rotation.y=Math.PI/4; g.add(fun);
      const wh=new THREE.Group(); wh.position.set(0.58,1.0,0); g.add(wh); const rim=mk(cyl(0.26,0.26,0.05,10),lam('#e63946')); rim.rotation.z=Math.PI/2; wh.add(rim); const hd=mk(box(0.06,0.06,0.3),lam('#3a3a3a')); hd.position.set(0.06,0,0.13); wh.add(hd); p.wheel=wh;
      A(0.12,0.1,0.25,'#c9ced6',0,0.82,0.45); const cup=mk(cyl(0.11,0.09,0.24,12),glass); cup.position.set(0,0.86,0.62); g.add(cup);
      const jc=mk(cyl(0.095,0.08,0.2,12),lam('#c9f26b')); jc.position.set(0,0.76,0.62); jc.scale.y=0.01; g.add(jc); p.juice=jc;
      const st=mk(cyl(0.02,0.02,0.2,6),lam('#c9f26b')); st.position.set(0,0.88,0.56); st.visible=false; g.add(st); p.stream=st;
      const cn=new THREE.Group(); cn.visible=false; g.add(cn); for(const x of [-0.05,0.05]){ const s=mk(box(0.08,0.9,0.08),lam('#7fd35a')); s.position.set(x,0,0); cn.add(s); } p.cane=cn;
      A(0.2,0.14,0.02,glw('#7cff6b'),-0.34,0.5,0.41); p.led=g.children[g.children.length-1];
    } else {
      const dk='#2b2d35', mid='#454a57';
      A(1.3,0.32,1.3,dk,0,0.16,0); for(const z of [-0.61,0.61]) A(1.3,0.08,0.1,mid,0,1.62,z); for(const x of [-0.61,0.61]) A(0.1,0.08,1.3,mid,x,1.62,0); { const lid=mk(box(1.16,0.02,1.16),glass,false); lid.position.set(0,1.62,0); g.add(lid); } for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) A(0.08,1.3,0.08,mid,x*0.61,0.97,z*0.61);
      for(const [x,z,w,d] of [[0,-0.62,1.2,0.02],[-0.62,0,0.02,1.2],[0.62,0,0.02,1.2],[0,0.62,1.2,0.02]]){ const q=mk(box(w,1.22,d),glass,false); q.position.set(x,0.97,z); g.add(q); }
      A(1.0,0.04,1.0,'#1d1d24',0,0.34,0); for(let i=-2;i<=2;i++){ A(0.98,0.006,0.01,'#3a3f48',0,0.362,i*0.2); A(0.01,0.006,0.98,'#3a3f48',i*0.2,0.362,0); } p.plateY=0.36;
      const gan=new THREE.Group(); g.add(gan); A(1.22,0.06,0.08,'#9aa0aa',0,0,0,gan); p.gantry=gan;
      const hd=new THREE.Group(); gan.add(hd); A(0.18,0.16,0.16,'#e8ecf3',0,0,0,hd); A(0.12,0.04,0.12,'#ff9f1c',0,0.1,0,hd); const nz=mk(cone(0.035,0.08,6),glw('#ffb020')); nz.rotation.x=Math.PI; nz.position.y=-0.12; hd.add(nz); p.head=hd; p.nozzle=nz;
      A(0.34,0.2,0.04,'#1d1d24',0.35,0.17,0.66); const scr=A(0.28,0.14,0.01,glw('#5fd0ff'),0.35,0.17,0.685); p.screen=scr;
      p.spools=[]; PAL.forEach((c,i)=>{ const s=mk(cyl(0.16,0.16,0.12,14),lam(c)); s.rotation.z=Math.PI/2; s.position.set(-0.45+i*0.3,1.82,-0.35); g.add(s); A(0.04,0.18,0.04,'#9aa0aa',-0.45+i*0.3,1.72,-0.35); p.spools.push(s); });
      gan.position.set(0,1.4,0); hd.position.set(0,-0.12,0); }
    return {g,p}; };
  M.addMach=function(k,x,y,z,yaw){ const D=this.machMesh(k); D.g.position.set(x,y,z); D.g.rotation.y=yaw||0; this.scene.add(D.g);
    const q={mach:k,type:'mach',x,y,z,yaw:yaw||0,m:D.g,p:D.p,job:null}; this.machs.push(q); return q; };
  M.removeMach=function(q){ const i=this.machs.indexOf(q); if(i<0) return; if(q.job&&q.job.obj){ q.m.remove(q.job.obj); } this.machs.splice(i,1); this.scene.remove(q.m); burst(this.scene,q.x,q.y+0.8,q.z,'#ffffff',10,3); sfx('poof'); this.dirtySave=true; };
  { const pv=M.pickVehicle; M.pickVehicle=function(d){ const r=pv.apply(this,arguments); let best=r;
      for(const q of this.machs||[]){ const cx=q.x-cam.px, cy=q.y+0.8-cam.py, cz=q.z-cam.pz, t=cx*d[0]+cy*d[1]+cz*d[2]; if(t<0) continue;
        if(Math.hypot(cx-d[0]*t,cy-d[1]*t,cz-d[2]*t)<0.95&&Math.hypot(q.x-P.x,q.z-P.z)<10&&(!best||t<best.t)) best={v:q,t}; }
      return best; }; }
  { const en=M.enterVehicle; M.enterVehicle=function(v){ if(v&&v.mach){ this.useMach(v); return; } return en.apply(this,arguments); }; }
  { const rv=M.removeVehicle; M.removeVehicle=function(v){ if(v&&v.mach){ this.removeMach(v); const it=MITEMS[v.mach==='juicer'?186:188]; setTimeout(()=>banner('🧰 '+it.ic+' '+it.n+' rangée'),0); return; } return rv.apply(this,arguments); }; }
  M.useMach=function(q){ if(q.mach==='juicer') return this.useJuicer(q); return this.usePrinter(q); };
  M.useJuicer=function(q){ if(q.job){ toast('⏳ La machine presse la canne…'); return; }
    if(this.mode==='survival'&&!(this.inv[56]>0)){ banner('🎋 Il faut une canne à sucre : il y en a au bord de l\'eau'); sfx('nope'); return; }
    if(this.mode==='survival'){ this.inv[56]--; this.renderHot(); }
    q.job={t:0,T:2.6}; q.p.cane.visible=true; q.p.cane.position.set(0,1.75,0); sfx('click'); tone(160,120,0.3,'square',0.03); };
  M.machTick=function(dt){ const t=this.time;
    for(const q of this.machs){ const J=q.job;
      if(q.mach==='juicer'){ const p=q.p; if(!J){ p.juice.scale.y=Math.max(0.01,p.juice.scale.y-dt*0.5); p.juice.position.y=0.75+0.1*p.juice.scale.y; continue; }
        J.t+=dt; const f=J.t/J.T; p.cane.position.y=lerp(1.75,1.05,clamp(f*1.6,0,1)); p.cane.scale.y=clamp(1.3-f*1.4,0.05,1); p.rolls.forEach((r,i)=>{ r.rotation.x+=dt*(i?-9:9); }); p.wheel.rotation.x+=dt*6;
        p.stream.visible=f>0.3&&f<0.92; const k=clamp((f-0.3)/0.6,0,1); p.juice.scale.y=Math.max(0.01,k); p.juice.position.y=0.75+0.1*k;
        if(Math.floor(J.t*6)!==Math.floor((J.t-dt)*6)&&Math.hypot(q.x-P.x,q.z-P.z)<20) tone(120+Math.random()*30,90,0.08,'sawtooth',0.02);
        if(J.t>=J.T){ q.job=null; p.cane.visible=false; p.stream.visible=false; this.addInv(185,1); this.renderHot();
          burst(this.scene,q.x,q.y+1,q.z,'#c9f26b',10,3,true); sfx('coin');
          banner('🥤 +1 Jus de canne ! (tu en as '+this.inv[185]+') · Bois-le avec ⚔️ quand il est dans ta main, ou donne-le à ton dragon 🐉'); }
        continue; }
      /* imprimante */
      const p=q.p; p.spools.forEach((s,i)=>{ if(J&&!J.done&&(J.c===i||J.c===4)) s.rotation.x+=dt*2; });
      if(!J||J.done){ p.gantry.position.y=lerp(p.gantry.position.y,1.4,Math.min(1,dt*3)); p.head.position.x=lerp(p.head.position.x,-0.5,Math.min(1,dt*3)); p.gantry.position.z=lerp(p.gantry.position.z,-0.5,Math.min(1,dt*3));
        if(J&&J.done){ J.spin=(J.spin||0)+dt; J.obj.rotation.y=Math.sin(J.spin*1.5)*0.15; p.screen.material=matC('G#7cff6b',()=>new THREE.MeshBasicMaterial({color:'#7cff6b'})); }
        else p.screen.material=matC('G#5fd0ff',()=>new THREE.MeshBasicMaterial({color:'#5fd0ff'}));
        continue; }
      J.t+=dt; const f=Math.min(1,J.t/J.T), H=J.H, cy=p.plateY+f*H;
      if(J.plane){ J.plane.constant=q.y+cy; }
      else J.obj.scale.y=Math.max(0.02,f);
      const a=t*7, r=0.18+0.08*Math.sin(t*1.3); p.gantry.position.set(0,cy+0.3,Math.cos(a*0.9)*r); p.head.position.set(Math.sin(a)*r,-0.12,0);
      p.screen.material=matC(Math.floor(t*4)%2?'G#5fd0ff':'G#ffd23f',()=>new THREE.MeshBasicMaterial({color:Math.floor(t*4)%2?'#5fd0ff':'#ffd23f'}));
      if(Math.floor(J.t*5)!==Math.floor((J.t-dt)*5)&&Math.hypot(q.x-P.x,q.z-P.z)<18) tone(880+Math.random()*440,700,0.04,'square',0.012);
      if(f>=1){ J.done=true; this.prtFinish(q); } } };
  /* ---------------- imprimante 3D ---------------- */
  M.prtClip=function(obj,plane){ const mats=[]; obj.traverse(o=>{ if(o.isMesh&&o.material){ const m=o.material.clone(); m.clippingPlanes=[plane]; m.clipShadows=true; o.material=m; mats.push(m); } }); return mats; };
  M.prtStart=function(q,m,c){ if(q.job&&!q.job.done){ toast('⏳ L\'imprimante travaille déjà'); return false; }
    if(q.job&&q.job.done) this.prtCollect(q,true);
    const sad=m===PRT_SADDLE;
    if(this.mode==='survival'){ const need=sad?2:1; if((this.inv[56]||0)<need){ banner('🎋 Il faut '+need+' canne'+(need>1?'s':'')+' à sucre pour faire le filament (le vrai filament PLA est fabriqué avec des plantes comme la canne à sucre !)'); sfx('nope'); return false; } this.inv[56]-=need; this.renderHot(); }
    const obj=prtMesh(m,c); obj.position.set(0,q.p.plateY,0); q.m.add(obj);
    const job={m,c,t:0,T:sad?12:10,H:sad?0.6:0.85,obj,done:false,plane:null,mats:null};
    if(THREE.Plane&&THREE.Vector3){ try{ job.plane=new THREE.Plane(new THREE.Vector3(0,-1,0),q.y+q.p.plateY); job.mats=this.prtClip(obj,job.plane); if(typeof renderer!=='undefined'&&renderer) renderer.localClippingEnabled=true; }catch(e){ job.plane=null; } }
    if(!job.plane) obj.scale.y=0.02;
    q.job=job; sfx('click'); tone(523,659,0.12,'square',0.03); tone(659,784,0.12,'square',0.03,0.13);
    const nm=sad?'Selle de dragon 🏇':PRT[m].n+' '+PRT[m].ic;
    banner('🖨️ Impression : '+nm+' en '+PCOL[c].n+'… regarde, ça monte couche par couche !'); return true; };
  M.prtFinish=function(q){ const J=q.job; if(J.mats){ J.mats.forEach(m=>m.dispose()); } q.m.remove(J.obj); const fresh=prtMesh(J.m,J.c); fresh.position.set(0,q.p.plateY,0); q.m.add(fresh); J.obj=fresh; J.plane=null; J.mats=null;
    if(Math.hypot(q.x-P.x,q.z-P.z)<40){ tone(784,784,0.12,'square',0.04); tone(988,988,0.12,'square',0.04,0.15); tone(1319,1319,0.25,'square',0.04,0.3); banner('✅ Impression terminée ! Touche l\'imprimante pour récupérer ton objet'); } };
  M.prtCollect=function(q,quiet){ const J=q.job; if(!J||!J.done) return; q.m.remove(J.obj); q.job=null; burst(this.scene,q.x,q.y+0.7,q.z,'#ffd23f',12,3,true); if(!quiet) sfx('coin');
    if(J.m===PRT_SADDLE){ if(S.mc.own.indexOf(187)<0) S.mc.own.push(187); S.mc.sadC=J.c; saveSoon(); if(!quiet) banner('🏇 Ta selle est prête ! Touche ton dragon 🐉 pour la lui mettre'); return; }
    const id=prtId(J.m,J.c); if(!S.mc.prt) S.mc.prt=[]; if(S.mc.prt.indexOf(id)<0) S.mc.prt.push(id); saveSoon(); if(quiet) return; this.giveHot(id);
    banner(PRT[J.m].ic+' Ta figurine est dans ta main : touche le sol pour la poser ! (🎒 Blocs → Impressions 3D)'); };
  M.usePrinter=function(q){ if(q.job&&q.job.done){ this.prtCollect(q); return; } if(q.job){ toast('🖨️ Impression : '+Math.round(q.job.t/q.job.T*100)+' %'); return; }
    this.prtAt=q; this.openPanel('printer'); };
  { const op=M.openPanel; M.openPanel=function(kind){ const r=op.apply(this,arguments); const p=$('mcPanel'), body=p&&p.children&&p.children[1];
      if(kind==='printer'&&body){ const hd=p.children[0]; if(hd&&hd.children&&hd.children[0]) hd.children[0].textContent='🖨️ Imprimante 3D'; body.innerHTML='';
        const t0=el('p'); t0.textContent=this.mode==='survival'?'Choisis une couleur puis un modèle. Chaque impression utilise 1 canne à sucre 🎋 (2 pour la selle) : on en fait du filament !':'Choisis une couleur de filament, puis touche le modèle à imprimer.'; body.appendChild(t0);
        const cw=el('div','prt-cols'); body.appendChild(cw); this.prtCol=this.prtCol||0;
        PCOL.forEach((C,i)=>{ const b=el('button',this.prtCol===i?'on':''); b.style.background=C.c==='rainbow'?'linear-gradient(90deg,#e63946,#ffd23f,#3ad17a,#3b82f6)':C.c; b.textContent=C.n; b.addEventListener('click',()=>{ this.prtCol=i; [...cw.children].forEach(x=>x.classList.toggle('on',x===b)); sfx('click'); }); cw.appendChild(b); });
        const g=el('div','invg'); body.appendChild(g);
        const add=(ic,n,m)=>{ const b=el('button',null,'<span class="ie">'+ic+'</span>'), s=el('span'); s.textContent=n; b.appendChild(s); b.addEventListener('click',()=>{ const q=this.prtAt; if(!q) return; if(this.prtStart(q,m,this.prtCol||0)) this.closePanel(); }); g.appendChild(b); };
        PRT.forEach((P0,m)=>add(P0.ic,P0.n,m)); add('🏇','Selle de dragon',PRT_SADDLE);
        const t1=el('p'); t1.textContent='Le savais-tu ? Les vraies imprimantes 3D font fondre un fil de plastique et dessinent l\'objet couche par couche, de bas en haut.'; body.appendChild(t1); }
      if(kind==='inv'&&body&&S.mc.prt&&S.mc.prt.length){ const h=el('h4','set-h'); h.textContent='Impressions 3D 🖨️'; body.appendChild(h); const g=el('div','invg'); body.appendChild(g);
        for(const id of S.mc.prt){ if(!MITEMS[id]) continue; const b=el('button',this.hot[this.sel]===id?'on':'','<span class="ie">'+MITEMS[id].ic+'</span>'), s=el('span'); s.textContent=MITEMS[id].n; b.appendChild(s);
          b.addEventListener('click',()=>{ this.hot[this.sel]=id; this.renderHot(); sfx('squish'); }); g.appendChild(b); } }
      return r; }; }
  { const rs=M.renderShop; M.renderShop=function(body){ rs.apply(this,arguments); const creative=this.mode==='creative';
      const h=el('h4','set-h'); h.textContent='Ferme et atelier 🎋'; body.appendChild(h);
      for(const id of [186,188,187]){ const it=MITEMS[id], own=this.canUse(id), R=this.mkRow(it.ic,it.n,it.d), b=el('button','buy');
        b.textContent=creative?'Prendre':own?'✅ Équiper':'🪙 '+it.price;
        b.addEventListener('click',()=>{ if(!this.canUse(id)){ if((S.mc.cash||0)<it.price){ banner('🪙 Il te manque '+(it.price-S.mc.cash)+' pièces'); sfx('nope'); return; } S.mc.cash-=it.price; S.mc.own.push(id); sfx('buy'); }
          if(id===187){ S.mc.sadC=-1; this.closePanel(); banner('🏇 Selle de dragon prête ! Touche ton dragon 🐉 pour la lui mettre'); saveSoon(); return; }
          this.giveHot(id); banner(it.ic+' '+it.n+' dans ta main : touche le sol pour la poser'); this.closePanel(); });
        R.r.appendChild(b); body.appendChild(R.r); } }; }
  /* ---------------- boucle, sauvegarde ---------------- */
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.machTick(dt); this.caneTick(dt);
        if(this.energy>0){ this.energy-=dt; if(Math.random()<dt*8) burst(this.scene,P.x+rand(-0.3,0.3),P.y+rand(0.2,1.6),P.z+rand(-0.3,0.3),'#d8ff6b',1,1,true); if(this.energy<=0){ this.energy=0; toast('⚡ L\'énergie du jus est finie'); } } }catch(e){ console.warn(e); } return r; }; }
  { const sm=M.saveMC; M.saveMC=function(){ const r=sm.apply(this,arguments);
      if(NET.role==='guest') return r; try{ const raw=localStorage.getItem(MCKEY); if(!raw) return r; const data=JSON.parse(raw);
        data.mh=this.machs.map(q=>[q.mach,+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2),+q.yaw.toFixed(2),q.job&&q.job.done?q.job.m:-1,q.job&&q.job.done?q.job.c:-1]); localStorage.setItem(MCKEY,JSON.stringify(data)); }catch(e){} return r; }; }
  { const st=M.start; M.start=function(){ this.machs=[]; this.energy=0; const r=st.apply(this,arguments);
      try{ const raw=NET.role!=='guest'&&localStorage.getItem(MCKEY), sv=raw?JSON.parse(raw):null;
        if(sv&&Array.isArray(sv.mh)) for(const q of sv.mh.slice(0,16)) if(Array.isArray(q)&&(q[0]==='juicer'||q[0]==='printer')&&q.slice(1,5).every(Number.isFinite)){ const m=this.addMach(q[0],q[1],q[2],q[3],q[4]);
            if(q[0]==='printer'&&Number.isInteger(q[5])&&(q[5]===PRT_SADDLE||(q[5]>=0&&q[5]<PRT.length))&&Number.isInteger(q[6])&&q[6]>=0&&q[6]<PCOL.length){ const obj=prtMesh(q[5],q[6]); obj.position.set(0,m.p.plateY,0); m.m.add(obj); m.job={m:q[5],c:q[6],t:1,T:1,H:0.8,obj,done:true}; } } }catch(e){ console.warn(e); }
      return r; }; }
  { const s0=M.stop; M.stop=function(){ const r=s0.apply(this,arguments); for(const q of this.machs||[]) if(this.scene) this.scene.remove(q.m); this.machs=[]; this.energy=0; return r; }; }
}
