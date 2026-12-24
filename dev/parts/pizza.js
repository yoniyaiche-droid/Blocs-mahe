/* =========================================================
   49. Pizzeria des Monstres 🍕 (jeu n° 19) : les créatures commandent,
       on étale la sauce et le fromage avec le doigt, on pose les
       garnitures une à une, on surveille le four (zone dorée) et on
       sert. Chaque jour amène plus de clients et un ingrédient ; les
       pièces améliorent la pizzeria. Personne ne part fâché : la
       patience ne joue que sur le pourboire. « Atelier libre » : la
       pizza qu'on veut. Icônes dessinées ici (pzIcon), pas d'emojis
       récents que les vieux téléphones n'affichent pas.
   ========================================================= */
const PZ={R:1.12, Y:1.12, S:0.55,
  P:[{k:'tom',n:'Tomate',c:'#e0402a',c2:'#b92a18',day:1},{k:'crm',n:'Crème',c:'#fff1d8',c2:'#f0d9ac',day:3},{k:'pes',n:'Pesto',c:'#6fae3a',c2:'#4c8526',day:6},{k:'fro',n:'Fromage',c:'#ffd75e',c2:'#ffbf33',day:1}],
  I:[{k:'chp',n:'Champignon',day:1},{k:'oli',n:'Olive',day:1},{k:'poi',n:'Poivron',day:2},{k:'mai',n:'Maïs',day:3},{k:'ana',n:'Ananas',day:4},{k:'ver',n:'Ver bonbon',day:5},{k:'oei',n:'Œil gelée',day:7},{k:'eto',n:'Étoile',day:9}],
  UP:[{k:'four',ic:'🔥',n:'Four magique',d:'Zone dorée plus grande',c:[60,140,260]},{k:'sal',ic:'🛋️',n:'Salon douillet',d:'Les clients patientent mieux',c:[50,120,220]},{k:'tip',ic:'💰',n:'Tirelire',d:'Plus de pourboires',c:[70,160,300]},{k:'dec',ic:'🎉',n:'Déco de fête',d:'Guirlandes, plantes et ballons',c:[80,150,240]}],
  NM:['Bloup','Zigou','Mimosa','Grignote','Patapouf','Zouzou','Crocoton','Plouf','Biscoto','Tournevrille','Pistache','Moustik','Gribouille','Bouldog','Flocon','Ratapoil']};
function pizS(){ const d=S.piz&&typeof S.piz==='object'?S.piz:{}, u=d.up&&typeof d.up==='object'?d.up:{}, n=(v,a,b,z)=>Number.isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):z; return S.piz={day:n(d.day,1,999,1),best:n(d.best,0,3,0),served:n(d.served,0,1e6,0),perf:n(d.perf,0,1e6,0),up:{four:n(u.four,0,3,0),sal:n(u.sal,0,3,0),tip:n(u.tip,0,3,0),dec:n(u.dec,0,3,0)}}; }
const pzSc=()=>PZ.P.filter(p=>p.k!=='fro').map(p=>p.k), PZX={};   /* PZX : dessins des ingrédients de la section 56 */
/* petites images des ingrédients (boutons et commandes) */
const PZIC={};
function pzIcon(k){
  if(PZIC[k]) return PZIC[k]; const c=makeCanvas(72,72), g=c.getContext('2d'), O=(x,y,rx,ry,f,r)=>{ g.fillStyle=f; g.beginPath(); g.ellipse(x,y,rx,ry===undefined?rx:ry,r||0,0,TAU); g.fill(); }; const P_=PZ.P.find(p=>p.k===k);
  if(PZX[k]&&PZX[k].ic) PZX[k].ic(g,O); else if(P_&&k!=='fro'){ O(36,40,28,24,P_.c2); O(36,37,28,24,P_.c); O(27,30,9,5,'rgba(255,255,255,.45)',-0.5); }
  else if(k==='fro'){ g.fillStyle='#ffbf33'; g.beginPath(); g.moveTo(8,52); g.lineTo(8,38); g.lineTo(62,24); g.lineTo(64,52); g.fill(); g.fillStyle='#ffe07a'; g.beginPath(); g.moveTo(8,38); g.lineTo(40,16); g.lineTo(62,24); g.fill(); O(24,45,5,5,'#f0a51e'); O(44,42,7,6,'#f0a51e'); O(56,48,4,3,'#f0a51e'); }
  else if(k==='chp'){ O(36,30,26,19,'#c79a6b'); g.fillStyle='#f7ead6'; g.beginPath(); g.moveTo(26,34); g.lineTo(46,34); g.quadraticCurveTo(44,50,48,62); g.lineTo(24,62); g.quadraticCurveTo(28,50,26,34); g.fill(); O(36,34,20,7,'#fff6e6'); }
  else if(k==='oli'){ O(36,36,25,22,'#3b3350'); O(30,29,8,5,'rgba(255,255,255,.35)',-0.5); O(36,37,10,9,'#e0402a'); }
  else if(k==='poi'){ g.strokeStyle='#2fa84f'; g.lineWidth=9; g.beginPath(); for(let i=0;i<=40;i++){ const a=i/40*TAU, r=20+Math.abs(Math.sin(a*2))*6; g[i?'lineTo':'moveTo'](36+Math.cos(a)*r,36+Math.sin(a)*r); } g.stroke(); g.strokeStyle='#8fe08a'; g.lineWidth=3; g.stroke(); }
  else if(k==='mai'){ for(const [x,y] of [[24,26],[42,22],[52,38],[34,40],[20,46],[42,54]]){ O(x,y,9,8,'#f5a800'); O(x-1,y-1,8,7,'#ffd23f'); } }
  else if(k==='ana'){ g.fillStyle='#ffd23f'; g.beginPath(); g.moveTo(10,22); g.quadraticCurveTo(36,8,62,22); g.lineTo(44,60); g.quadraticCurveTo(36,64,28,60); g.fill(); g.strokeStyle='#e8a317'; g.lineWidth=3; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(22+i*14,17); g.lineTo(31+i*5,60); g.stroke(); } }
  else if(k==='ver'){ g.lineCap='round'; g.strokeStyle='#e0408f'; g.lineWidth=15; g.beginPath(); g.moveTo(12,46); g.bezierCurveTo(22,14,34,66,46,34); g.quadraticCurveTo(50,22,58,24); g.stroke(); g.strokeStyle='#ff8fc7'; g.lineWidth=9; g.stroke(); O(56,21,3,3,'#1d1846'); O(62,25,2.5,2.5,'#1d1846'); }
  else if(k==='oei'){ O(36,36,26,26,'#e7f3ff'); O(36,36,14,14,'#35c98a'); O(36,36,7,7,'#1d1846'); O(28,27,6,5,'rgba(255,255,255,.95)'); }
  else if(k==='eto'){ g.fillStyle='#ffb020'; g.beginPath(); for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2, r=i%2?13:30; g.lineTo(36+Math.cos(a)*r,38+Math.sin(a)*r); } g.fill(); g.fillStyle='#ffe066'; g.beginPath(); for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2, r=i%2?9:22; g.lineTo(36+Math.cos(a)*r,37+Math.sin(a)*r); } g.fill(); }
  return PZIC[k]=c.toDataURL?c.toDataURL():''; }
const pzImg=k=>'<img alt="" src="'+pzIcon(k)+'">';
GAMES.pizza={
  hint:'Souris : étaler et poser · les boutons du bas choisissent l\'ingrédient',
  hudHTML:'<div class="pill">📅 Jour <b id="pzD">1</b></div><div class="pill" id="pzN">👥 0/0</div>',
  far:120, bloom:0.35, bloomTh:0.88, noAutoCam:true, introS:'Étale la sauce, pose les garnitures, surveille le four !',
  tutoReady(){ return this.ph==='menu'||this.ph==='prep'; },
  start(){ pizS(); this.frozen=true; this.ph='menu'; this.t=0; this.pt=0; this.cx=0; this.q=[]; this.done=[]; this.tool='tom'; this.dr=false; this.free=false; if(PA&&PA.tag) PA.tag.visible=false; this.room(); this.mkPizza(); this.chef(); this.wear();
    if(GAMES.pizza.redo){ const q=GAMES.pizza.redo; GAMES.pizza.redo=0; if(q===2) this.rushMode(); else this.day(); } else this.menu(); },
  menu(){ this.ph='menu'; gxSet(''); const Z=S.piz, nw=this.newOf(Z.day);
    openChoice({title:'🍕 Pizzeria des Monstres',close:false,items:[
      {ic:'👾',t:'Ouvrir : jour '+Z.day,d:nw?'Nouveau : '+nw.n.toLowerCase()+' !':'Les clients ont faim !',bg:'linear-gradient(140deg,#ff5d5d,#ffb020)',cb:()=>this.day()},
      {ic:'🎨',t:'Atelier libre',d:'Invente ta pizza et trouve les '+PZREC.length+' recettes secrètes ('+pzRec().length+' trouvées)',bg:'linear-gradient(140deg,#7b4ff0,#ff4f8b)',cb:()=>this.freeMode()},
      {ic:'🛠️',t:'Améliorer',d:'Four, salon, tirelire et déco',bg:'linear-gradient(140deg,#22b573,#0ea5a5)',cb:()=>this.shop()},
      {ic:'⏱️',t:'Coup de feu',d:'2 minutes : sers le plus de clients possible !'+(nivS('pz').rush?' Record : '+nivS('pz').rush:''),bg:'linear-gradient(140deg,#ff4f8b,#7b4ff0)',cb:()=>this.rushMode()},
      {ic:'📖',t:'Carnet de recettes',d:pzRec().length+' / '+PZREC.length+' recettes secrètes',bg:'linear-gradient(140deg,#a86b2d,#ffb020)',cb:()=>pzBook(this)},
      {ic:PZL[pzLieu()].ic,t:'Voyager',d:PZL[pzLieu()].n+' · '+pzOuv()+' / '+PZL.length+' lieux ouverts',bg:PZL[pzLieu()].bg,cb:()=>pzTrip(this)}]}); },
  shop(){ const Z=S.piz; openChoice({title:'🛠️ Ma pizzeria',sub:'Tu as '+S.coins+' 🪙',onClose:()=>this.menu(),items:PZ.UP.map(U=>{ const lv=Z.up[U.k], mx=lv>=3, c=U.c[lv]; return {ic:U.ic,t:U.n+(lv?' '+'★'.repeat(lv):''),d:mx?'Au maximum !':U.d,tag:mx?'✔':c+' 🪙',bg:mx?'linear-gradient(140deg,#8b93ab,#5b6480)':'linear-gradient(140deg,#4f7bff,#7b4ff0)',cb:()=>{ if(!mx){ if(S.coins<c){ toast('🪙 Il te manque '+(c-S.coins)+' pièces'); sfx('nope'); } else { S.coins-=c; Z.up[U.k]=lv+1; updateCoinsUI(true); save(); sfx('buy'); toast(U.ic+' '+U.n+' amélioré !'); this.deco(); } } this.shop(); }}; })}); },
  newOf(d){ return PZ.P.concat(PZ.I).find(i=>i.day===d&&d>1)||null; },
  /* ---------- la salle ---------- */
  room(){
    const V=PZL[this.li=pzLieu()], C=V.c, sc=this.scene, sun=setupScene(sc,C.sky[0],C.sky[1],30,80), k=sun.shadow.camera; k.left=-9; k.right=9; k.top=9; k.bottom=-9; this.sunOff=[4,14,7]; setLights(this,{hemi:C.hemi,sun:C.sun,dir:[4,14,7]});
    const g=new THREE.Group(), A=(geo,m,x,y,z)=>{ const o=mk(geo,m); o.position.set(x,y,z); g.add(o); return o; };
    for(let x=-7;x<13;x++) for(let z=-7;z<6;z++){ const o=mk(boxS(1.2,0.1,1.2),lam((x+z)&1?C.f1:C.f2),false); o.position.set(x*1.2,-0.05,z*1.2); o.receiveShadow=true; g.add(o); }
    A(boxS(26,6.4,0.3),lam(C.mur),3.5,3.2,-7.2); A(boxS(26,1.5,0.36),lam(C.bas),3.5,0.75,-7.18); A(boxS(26,0.14,0.44),lam('#fff1d8'),3.5,1.55,-7.18);
    /* fenêtres sur la ville des monstres, tableau noir, étagères */
    for(const x of [-3.6,3.6]){ A(rbox(2.5,2.3,0.12,0.25),lam('#fff1d8'),x,3.6,-7.02); A(rbox(2.2,2,0.14,0.2),emat(C.vit[0],C.vit[1]),x,3.6,-6.99); A(boxS(0.1,2,0.16),lam('#fff1d8'),x,3.6,-6.97); A(boxS(2.2,0.1,0.16),lam('#fff1d8'),x,3.6,-6.97); }
    { const c=makeCanvas(512,256), q=c.getContext('2d'); q.fillStyle='#2f3b36'; q.fillRect(0,0,512,256); q.strokeStyle='#b9804a'; q.lineWidth=18; q.strokeRect(9,9,494,238); q.fillStyle='#fff6e0'; q.textAlign='center'; q.font='800 54px "Baloo 2",system-ui,sans-serif'; q.fillText('PIZZERIA',256,92); q.fillStyle='#ffd23f'; q.font='800 44px "Baloo 2",system-ui,sans-serif'; q.fillText(V.ens||'des Monstres',256,148); q.fillStyle='#8fe08a'; q.font='800 32px "Baloo 2",system-ui,sans-serif'; q.fillText('miam · miam · miam',256,205); const t=new THREE.CanvasTexture(c); t.isOwn=true; const m=new THREE.MeshLambertMaterial({map:t}); m.userData.own=true; const o=new THREE.Mesh(boxS(3.4,1.7,0.12),m); o.position.set(0,4.1,-7); sc.add(o); }
    /* comptoir et planche */
    A(rbox(9,1,2.9,0.12),lam('#c9834f'),0,0.5,0.55); A(rbox(9.3,0.14,3.2,0.3),lam('#fff1d8'),0,1.0,0.55); A(cyl(PZ.R+0.24,PZ.R+0.24,0.06,36),lam('#d9a066'),0,1.08,0.6);
    A(rbox(12,PZ.S,3.6,0.12),lam('#b9744a'),-1,PZ.S/2,-3.25); A(boxS(12.02,0.06,3.62),lam('#e9b27d'),-1,PZ.S,-3.25);   /* estrade : on voit bien les clients derrière le comptoir */
    /* four en brique, où va la caméra pendant la cuisson */
    const br=lam('#c2593f'), b2=lam('#e07a55'); A(rbox(4.2,1.15,2.8,0.12),lam('#8a5a44'),7.5,0.57,-2.4); { const d=A(sph(1.9),br,7.5,1.15,-2.6); d.scale.set(1.08,0.98,0.86); } for(let i=0;i<11;i++){ const a=Math.PI*i/10, o=A(rbox(0.42,0.36,0.5,0.2),i%2?b2:lam('#f0c9a0'),7.5+Math.cos(a)*1.28,1.2+Math.sin(a)*1.05,-1.05); o.rotation.z=a+Math.PI/2; }
    A(cyl(0.42,0.5,3.2,14),br,7.5,4.2,-2.9); A(cyl(0.56,0.56,0.2,14),b2,7.5,5.7,-2.9); { const o=A(cyl(1.16,1.16,0.5,28),emat('#3a1208','#2a0a02'),7.5,1.24,-1.18); o.rotation.x=Math.PI/2; o.scale.set(1,1,0.94); }
    for(let i=0;i<5;i++){ const o=A(cyl(0.12,0.12,1.1,8),lam('#8a5a32'),5.6+(i%2)*0.1,0.16+Math.floor(i/2)*0.22,-0.6+(i%2)*0.26); o.rotation.z=Math.PI/2; }
    for(const [x,c] of [[-2.6,'#ff6b6b'],[-1.9,'#ffd23f'],[-1.2,'#3ad17a'],[1.4,'#4fa8ff'],[2.1,'#ff8fc7']]){ A(cyl(0.24,0.2,0.42,12),lam(c),x,2.5,-6.75); } A(boxS(6.4,0.1,0.6),lam('#8a5a32'),-0.2,2.24,-6.8);
    if(V.deco) V.deco(A,g); sc.add(staticMerge(g)); this.fire=new THREE.Group(); this.fm=new THREE.MeshBasicMaterial({color:'#ffb347',transparent:true,opacity:0.9}); this.fm.userData.own=true; for(let i=0;i<6;i++){ const o=new THREE.Mesh(cone(0.2,0.7,8),this.fm); o.position.set(6.7+i*0.32,1.35,-1.75); this.fire.add(o); } sc.add(this.fire);
    this.lamps=[]; for(const x of [-2.2,2.2]){ const l=new THREE.Group(), w=mk(cyl(0.02,0.02,3,6),lam('#3a2a20'),false); w.position.y=1.7; const s=mk(cone(0.55,0.45,18),lam('#e0402a'),false); s.position.y=0.15; const b=new THREE.Mesh(sph(0.17),matC('pzL',()=>new THREE.MeshBasicMaterial({color:'#fff0b8'}))); b.position.y=-0.08; l.add(w,s,b); l.position.set(x,4.4,-2.2); sc.add(l); this.lamps.push(l); }
    this.dg=new THREE.Group(); sc.add(this.dg); this.deco(); addAmb(this,{kind:'dust',n:40,w:12,h:5,size:0.05,color:'#fff0c8',op:0.5});
  },
  deco(){ const g=this.dg, lv=S.piz.up.dec; while(g.children.length) g.remove(g.children[0]); if(lv>0) for(let i=0;i<17;i++){ const x=-5+i*0.625, m=new THREE.Mesh(sph(0.11),matC('pzB'+i%4,()=>new THREE.MeshBasicMaterial({color:['#ffd23f','#ff6fb0','#6fe0ff','#8fe08a'][i%4]}))); m.position.set(x,5.05-Math.abs(Math.sin(i*0.785))*0.45,-6.5); g.add(m); }
    if(lv>1) for(const x of [-4.6,4.4]){ const p=mk(cyl(0.42,0.32,0.65,14),lam('#e0785a')); p.position.set(x,0.33,-5.8); g.add(p); for(let i=0;i<6;i++){ const l=mk(sph(0.42),lam(i%2?'#2f9a4f':'#4cc26a')); l.scale.set(0.45,1.5,0.3); l.position.set(x+Math.cos(i*1.05)*0.32,1.25,-5.8+Math.sin(i*1.05)*0.32); l.rotation.set(Math.sin(i*1.05)*0.5,0,-Math.cos(i*1.05)*0.5); g.add(l); } }
    if(lv>2) for(let i=0;i<6;i++){ const x=(i<3?-1:1)*(2.5+(i%3)*0.42), y=3.4+(i%3)*0.38, b=mk(sph(0.34),lam(['#ff4f8b','#ffd23f','#4fa8ff'][i%3]),false); b.scale.y=1.18; b.position.set(x,y,-5.2); const s=mk(cyl(0.012,0.012,y-0.3,5),lam('#ffffff'),false); s.position.set(x,y/2-0.2,-5.2); g.add(b,s); } },
  chef(){ this.px=2.05; Object.assign(P,{x:2.05,y:PZ.S,z:-1.75,vx:0,vy:0,vz:0,onGround:true}); P.yaw=-0.5; },
  /* toque de chef, le temps du jeu */
  wear(){ if(!PA||!PA.head) return; const h=PA.head.children[0]; if(h) h.visible=false; const t=buildHat('toque',{shirt:'#ffffff'}); t.g.position.y=0.25; PA.head.add(t.g); },
  /* ---------- la pizza ---------- */
  mkPizza(){
    const g=new THREE.Group(); this.dM=new THREE.MeshLambertMaterial({color:'#f3d9a4'}); this.dM.userData.own=true; const b=mk(cyl(PZ.R,PZ.R*0.97,0.1,40),this.dM); b.position.y=0.05; g.add(b); const tg=new THREE.TorusGeometry(PZ.R-0.05,0.105,10,44); tg.userData.own=true; const r=mk(tg,this.dM); r.rotation.x=Math.PI/2; r.position.y=0.1; g.add(r);
    this.pc=makeCanvas(256,256); this.pg=this.pc.getContext('2d'); this.ptx=new THREE.CanvasTexture(this.pc); this.ptx.isOwn=true; this.tM=new THREE.MeshLambertMaterial({map:this.ptx,transparent:true}); this.tM.userData.own=true; const cg=new THREE.CircleGeometry(PZ.R-0.1,40); cg.userData.own=true; const d=new THREE.Mesh(cg,this.tM); d.rotation.x=-Math.PI/2; d.position.y=0.112; d.receiveShadow=true; g.add(d);
    this.tp=new THREE.Group(); g.add(this.tp); g.position.set(0,PZ.Y,0.6); this.scene.add(g); this.pz=g; this.clearPz(); },
  clearPz(){ this.pg.clearRect(0,0,256,256); this.ptx.needsUpdate=true; this.cov={}; for(const p of PZ.P) this.cov[p.k]=new Set(); this.its=[]; while(this.tp.children.length) this.tp.remove(this.tp.children[0]); this.cook=0; this.dM.color.set('#f3d9a4'); this.tM.color.set('#ffffff'); this.pz.scale.setScalar(1); this.pz.position.set(0,PZ.Y,0.6); this.pz.rotation.set(0,0,0); this.pz.visible=true; },
  /* garniture en volume */
  piece(k){ const g=new THREE.Group(), A=(geo,m,x,y,z,s)=>{ const o=mk(geo,m); o.position.set(x,y,z); if(s) o.scale.set(s[0],s[1],s[2]); g.add(o); return o; }, tor=(r,t,c)=>{ const q=geoC('pzT'+r+t,()=>new THREE.TorusGeometry(r,t,8,18)), o=A(q,lam(c),0,t,0); o.rotation.x=Math.PI/2; return o; };
    if(PZX[k]&&PZX[k].pc) PZX[k].pc(A,tor,g); else if(k==='chp'){ A(sph(0.2),lam('#c79a6b'),0,0.05,-0.05,[0.95,0.32,0.62]); A(boxS(0.13,0.07,0.2),lam('#f7ead6'),0,0.05,0.1); A(sph(0.2),lam('#fff6e6'),0,0.075,-0.04,[0.7,0.26,0.36]); }
    else if(k==='oli') tor(0.1,0.05,'#3b3350'); else if(k==='poi'){ for(let i=0;i<4;i++){ const a=i*Math.PI/2, o=tor(0.09,0.035,'#2fa84f'); o.position.x=Math.cos(a)*0.09; o.position.z=Math.sin(a)*0.09; } }
    else if(k==='mai') for(let i=0;i<5;i++) A(sph(0.07),lam(i%2?'#ffd23f':'#ffc107'),Math.cos(i*1.26)*0.11,0.05,Math.sin(i*1.26)*0.11,[1,0.8,1]);
    else if(k==='ana'){ A(cone(0.2,0.09,3),lam('#ffd23f'),0,0.06,0); A(cone(0.12,0.05,3),lam('#ffe88a'),0,0.11,0); }
    else if(k==='ver'){ for(let i=0;i<6;i++) A(sph(0.075),lam(i%2?'#ff8fc7':'#e0408f'),(i-2.5)*0.085,0.06+Math.abs(Math.sin(i*1.25))*0.09,Math.sin(i*1.4)*0.06); for(const s of [-1,1]) A(sph(0.022),lam('#1d1846'),0.27,0.13,s*0.035); }
    else if(k==='oei'){ A(sph(0.15),lam('#eef6ff'),0,0.1,0); A(sph(0.09),lam('#35c98a'),0,0.19,0.035,[1,0.6,1]); A(sph(0.05),lam('#1d1846'),0,0.235,0.045,[1,0.6,1]); }
    else if(k==='eto'){ const o=A(geoC('pzS',()=>{ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const a=i*Math.PI/5, r=i%2?0.09:0.2; s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r); } return new THREE.ExtrudeGeometry(s,{depth:0.05,bevelEnabled:true,bevelThickness:0.02,bevelSize:0.02,bevelSegments:1}); }),emat('#ffd23f','#7a5200'),0,0.03,0); o.rotation.x=-Math.PI/2; }
    return g; },
  paint(k,x,z){ const pr=PZ.P.find(p=>p.k===k), s=128/(PZ.R-0.1), u=128+x*s, v=128+z*s, g=this.pg, ch=k==='fro'; if(!ch) for(const o of pzSc()) if(o!==k&&this.cov[o].size){ /* changer de sauce : la nouvelle recouvre l'ancienne */ for(const c of [...this.cov[o]]){ const [a,b]=c.split(','); if(Math.hypot(+a*20+10-u,+b*20+10-v)<34) this.cov[o].delete(c); } }
    if(ch) for(let i=0;i<9;i++){ g.save(); g.translate(u+rand(-26,26),v+rand(-26,26)); g.rotate(rand(0,3.1)); g.fillStyle=['#ffd75e','#ffe58f','#ffc83d'][i%3]; g.fillRect(-9,-3,18,6); g.restore(); }
    else { g.fillStyle=pr.arc?'hsl('+Math.floor((Math.atan2(z,x)/TAU+1)*360%360)+',90%,68%)':pr.c; g.beginPath(); g.arc(u,v,27,0,TAU); g.fill(); g.fillStyle=pr.c2; g.globalAlpha=0.35; for(let i=0;i<3;i++){ g.beginPath(); g.arc(u+rand(-18,18),v+rand(-18,18),rand(2,5),0,TAU); g.fill(); } g.globalAlpha=1; }
    for(let a=0;a<13;a++) for(let b=0;b<13;b++){ const X=a*20+10, Y=b*20+10; if(Math.hypot(X-128,Y-128)<116&&Math.hypot(X-u,Y-v)<(ch?30:29)) this.cov[k].add(a+','+b); } this.ptx.needsUpdate=true; },
  pct(k){ if(!this.nc){ let n=0; for(let a=0;a<13;a++) for(let b=0;b<13;b++) if(Math.hypot(a*20+10-128,b*20+10-128)<116) n++; this.nc=n; } return this.cov[k].size/this.nc; },
  put(k,x,z){ if(this.its.length>=40) return; const g=this.piece(k); g.position.set(x,0.12+this.its.filter(i=>Math.hypot(i.x-x,i.z-z)<0.2).length*0.05,z); g.rotation.y=k==='ver'||k==='oei'?rand(-0.6,0.6):rand(0,6); this.tp.add(g); this.its.push({k,x,z,g,p:0.25}); sfx('pop'); vib(8); this.ui(); },
  /* ---------- commandes ---------- */
  order(day,i){
    const T=pzSet(this,day), sa=PZ.P.filter(p=>p.k!=='fro'&&p.day<=day), sc=sa[Math.random()<0.55?0:Math.floor(Math.random()*sa.length)], nk=Math.min(T.length,1+(day>2||i>1?1:0)+(day>6&&Math.random()<0.5?1:0)), nw=PZ.I.find(t=>t.day===day), it=[], pool=T.slice().sort(()=>Math.random()-0.5);
    if(nw&&i%2===0){ pool.splice(pool.indexOf(nw),1); pool.unshift(nw); } for(let q=0;q<nk;q++) it.push({k:pool[q].k,n:2+Math.floor(Math.random()*Math.min(4,1+day*0.5))}); return {s:sc.k,it}; },
  rushMode(){ const Z=S.piz; this.day(); this.rush=1; this.rt=120; this.D=Math.min(Z.day,30); this.n=99; for(let i=this.q.length;i<5;i++) this.q.push(this.cust(i)); this.crit=-1; this.next(); banner('⏱️ 2 minutes, c\'est parti !'); },
  day(){ const Z=S.piz; this.free=false; this.rush=0; this.D=Z.day; this.done=[]; this.n=Math.min(6,2+Math.ceil(Z.day/2)); this.i=0; for(const m of this.q) this.scene.remove(m.g); this.q=[]; for(let i=0;i<this.n;i++) this.q.push(this.cust(i)); pzCrit(this); const nw=this.newOf(Z.day); banner(this.crit>=0?'🎩 Un critique va venir aujourd\'hui !':nw?'✨ Nouveau : '+nw.n.toLowerCase()+' !':'👾 Jour '+Z.day+' : bienvenue !'); this.next(); },
  cust(i){ const C=[['#5fd068','#eaffd0'],['#ff8a5c','#ffe9c9'],['#9b5de5','#ecd9ff'],['#4fa8ff','#d9efff'],['#ff6fb0','#ffe0ef'],['#ffc933','#fff6cf'],['#2ec4b6','#d6fff8']][Math.floor(Math.random()*7)], m=mkCrea({c:C[0],c2:C[1],c3:'#ffd23f',ex:['cornes','oreilles','antennes','pics','feuille','crete'][Math.floor(Math.random()*6)],eyes:1+Math.floor(Math.random()*3),w:rand(0.88,1.25),h:rand(1.05,1.55)}); m.name=PZ.NM[(Math.floor(Math.random()*4)*4+i)%PZ.NM.length]; m.k=rand(1.05,1.2); m.g.scale.setScalar(m.k); m.g.position.set(-7-i*2,0,-3.6); this.scene.add(m.g); return m; },
  freeMode(){ this.free=true; this.rush=0; this.crit=-1; this.D=99; this.n=1; this.i=0; this.done=[]; for(const m of this.q) this.scene.remove(m.g); this.q=[this.cust(0)]; banner('🎨 Fais la pizza de tes rêves !'); this.next(); },
  next(){ const m=this.q[this.i]; this.clearPz(); this.ph='prep'; this.pt=0; this.pat=1; this.hint=0; this.o=this.free?null:this.order(this.D,this.i); if(this.o&&this.i===this.crit) pzCritO(this); this.cur=m; this.tool=this.o?this.o.s:'tom'; this.ui(true); this.hudT=0; },
  need(){ /* ce qui manque encore à la commande */ const o=this.o; if(!o) return []; const r=[]; if(this.pct(o.s)<0.62) r.push('s'); if(this.pct('fro')<0.5) r.push('f'); for(const t of o.it) if(this.its.filter(i=>i.k===t.k).length<t.n) r.push(t.k); return r; },
  ui(full){
    const day=this.D, tools=PZ.P.filter(p=>p.day<=day).concat(pzSet(this,day));
    if(full){ gxSet('<div class="pzO" id="pzO"></div><div class="pzB"><div class="pzT'+(tools.length>14?' many xl':tools.length>12?' many m7':tools.length>8?' many':'')+'">'+tools.map(t=>'<button data-k="t-'+t.k+'" aria-label="'+t.n+'">'+pzImg(t.k)+'<span>'+t.n+'</span></button>').join('')+'</div><div class="pzA"><button data-k="undo">↩️</button><button data-k="oven" id="pzGo">🔥 Au four !</button></div></div><div class="pzF" id="pzF"><div class="pzG" id="pzG"><u id="pzZ"></u><i id="pzI"></i></div><button data-k="out">🧤 Sortir du four !</button></div><div class="twPop" id="pzPop"></div>'); this._o=''; }
    document.querySelectorAll('.pzT button').forEach(b=>b.classList.toggle('on',b.dataset.k==='t-'+this.tool));
    const e=$('pzO'), o=this.o; if(e){ let h='<b>'+(this.cur?this.cur.name:'')+(o?'':' : « Surprends-moi ! »')+'</b>'; if(o){ const li=(k,ok,tx)=>'<span class="'+(ok?'ok':'')+'">'+pzImg(k)+tx+(ok?' ✔':'')+'</span>'; h+='<div>'+li(o.s,this.pct(o.s)>=0.62,'')+li('fro',this.pct('fro')>=0.5,'')+o.it.map(t=>{ const n=this.its.filter(i=>i.k===t.k).length; return li(t.k,n===t.n,n+'/'+t.n)+(n>t.n?'<em>trop !</em>':''); }).join('')+'</div><u><i id="pzW"></i></u>'; } if(this._o!==h){ this._o=h; e.innerHTML=h; } }
    const g=$('pzGo'); if(g) g.classList.toggle('rdy',o?!this.need().length:this.its.length>0&&this.pct('fro')>0.2);
  },
  /* ---------- four, service, note ---------- */
  bake(){ if(this.ph!=='prep') return; if(!this.its.length&&this.pct('fro')<0.15&&this.pct(this.o?this.o.s:'tom')<0.15){ banner('Mets d\'abord de la sauce et du fromage !'); sfx('nope'); return; } const r=this.need(); if(this.o&&r.length&&!this.hint){ this.hint=1; const k=r[0], n=k==='s'?'la sauce':k==='f'?'le fromage':(PZ.I.find(t=>t.k===k)||{}).n.toLowerCase(); banner('👀 Il manque encore : '+n+' !'); return; }
    this.ph='toOven'; this.pt=0; sfx('whoosh'); const w=0.2+S.piz.up.four*0.055+(S.ez.aim!==false?0.05:0); this.zn=[0.62-w/2,0.62+w/2]; const z=$('pzZ'); if(z){ z.style.left=this.zn[0]*100+'%'; z.style.width=w*100+'%'; } const B=document.querySelector('.pzB'), O=$('pzO'); if(B) B.style.display='none'; if(O) O.style.display='none'; },
  out(){ if(this.ph!=='bake') return; this.ph='back'; this.pt=0; sfx('click'); const f=$('pzF'); if(f) f.classList.remove('on'); const c=this.cook; this.ck=c<this.zn[0]?clamp(1-(this.zn[0]-c)*2.6,0.25,0.95):c>this.zn[1]?clamp(1-(c-this.zn[1])*2.6,0.2,0.95):1; this.pop(this.ck===1?'✨ Cuisson parfaite !':c<this.zn[0]?'Un peu pâle…':'Un peu grillée…'); if(this.ck===1) sfx('win'); },
  score(){ const o=this.o; if(!o) return 1; let s=0.15*Math.min(1,this.pct(o.s)/0.62)+0.1*Math.min(1,this.pct('fro')/0.5), n=0, ok=0; for(const k of pzSc()) if(k!==o.s&&this.pct(k)>0.3) s-=0.1; for(const t of o.it){ n+=t.n; const c=this.its.filter(i=>i.k===t.k).length; ok+=Math.max(0,t.n-Math.abs(c-t.n)); } for(const i of this.its) if(!o.it.some(t=>t.k===i.k)) ok-=0.6; return clamp(s+0.5*Math.max(0,ok/n)+0.25*this.ck,0,1); },
  serve(){ const s=this.score(), st=s>=0.9?3:s>=0.65?2:1, Z=S.piz, m=this.cur; this.ph='eat'; this.pt=0; this.st=st; this.done.push(st); Z.served++; if(st===3) Z.perf++; const tip=this.free?0:Math.round((st*2)*this.pat*(1+Z.up.tip*0.35)), c=this.free?3:st*4+tip; this.gain=c; const M=m.name; if(this.free&&pzTrouve(this)) return; if(this.i===this.crit){ pzCritN(this,st); return; } banner(st===3?['😋 '+M+' adore !','🤩 « Miam, parfait ! »','💖 '+M+' se régale !'][this.done.length%3]:st===2?'🙂 '+M+' aime bien !':'😅 '+M+' mange quand même !'); },
  pop(t){ const e=$('pzPop'); if(!e) return; e.textContent=t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  end(){ const Z=S.piz, a=this.done.reduce((x,y)=>x+y,0)/this.done.length, st=a>=2.6?3:a>=1.8?2:1; this.ph='end'; this.over=true; addCoins(st*6); Z.day=Math.min(999,Z.day+1); save(); sfx('win'); confetti(this.scene,0,3,-2); if(PA) PA.waveT=4; GAMES.pizza.redo=1; const nw=this.newOf(Z.day);
    showResult({icon:st===3?'🏆':'🍕',title:'Jour '+this.D+' : '+'⭐'.repeat(st)+'☆'.repeat(3-st),sub:nw?'Demain, nouveau : '+nw.n.toLowerCase()+' !':'Demain, d\'autres clients t\'attendent !',again:'➡️ Jour '+Z.day,stats:[['😋 Clients servis',this.done.length],['💖 Pizzas parfaites',this.done.filter(x=>x===3).length],['🪙 Pièces','+'+this.earned]]}); },
  /* ---------- à chaque image ---------- */
  update(dt){ this.tick(dt); }, idle(dt){ this.tick(dt); },
  tick(dt){
    this.t+=dt; this.pt+=dt; if(this.rush&&this.rt>0&&!this.over&&ph0(this)){ this.rt-=dt; if(this.rt<=0) banner('⏱️ C\'est fini ! Dernier client'); } const p=this.pt, ph=this.ph, pz=this.pz; for(const [i,l] of this.lamps.entries()) l.rotation.z=Math.sin(this.t*0.9+i)*0.05; this.fire.children.forEach((f,i)=>{ f.scale.set(1,0.7+Math.abs(Math.sin(this.t*7+i*1.9))*0.7,1); }); this.dg.children.forEach((o,i)=>{ if(o.geometry===sph(0.11)) o.scale.setScalar(1+Math.sin(this.t*4+i)*0.22); });
    for(const it of this.its) if(it.p>0){ it.p-=dt; it.g.scale.setScalar(1+Math.max(0,it.p)*1.6); }
    /* file des clients */
    this.q.forEach((m,i)=>{ m.t+=dt; const r=i-this.i; let tx=r<0?9.5:r===0?0:-1.35-r*0.95, tz=r===0?-2.35:-3.9-(r%2)*0.5; if(ph==='eat'&&r===0) tx=0; const g=m.g, d=tx-g.position.x, mv=Math.abs(d)>0.06; g.position.x+=clamp(d,-dt*4.6,dt*4.6); g.position.z=lerp(g.position.z,tz,damp(4,dt)); g.position.y=PZ.S+(mv?Math.abs(Math.sin(m.t*9))*0.28:Math.abs(Math.sin(m.t*2.2))*0.03); g.rotation.y=lerp(g.rotation.y,mv?Math.sign(d)*1.1:0,damp(8,dt)); g.visible=g.position.x<9;
      const h=r===0&&ph==='eat'; m.arms.forEach((a,k)=>{ a.rotation.z=(k?-1:1)*(h?2.3+Math.sin(m.t*14)*0.3:0.5+Math.sin(m.t*2+i)*0.1); }); const sq=h&&p<1.5?Math.sin(p*17)*0.07:Math.sin(m.t*2.4)*0.02; g.scale.set(m.k*(1-sq*0.6),m.k*(1+sq),m.k*(1-sq*0.6)); if(h&&this.st===3&&p>1.4) g.position.y=PZ.S+Math.abs(Math.sin(p*7))*0.5; });
    let cx=0; if(ph==='prep'){ if(!this.free&&this.o&&this.cur&&Math.abs(this.cur.g.position.x)<0.2) this.pat=Math.max(0,this.pat-dt/((this.D<3?95:75)*(1+S.piz.up.sal*0.35))); this.hudT-=dt; if(this.hudT<=0){ this.hudT=0.25; if(this.rush) this.hud(); const w=$('pzW'); if(w){ w.style.width=this.pat*100+'%'; w.style.background=this.pat>0.5?'#3ad17a':this.pat>0.2?'#ffb020':'#ff5d5d'; } } }
    else if(ph==='toOven'){ cx=7.5; const k=clamp(p/0.9,0,1), e=k*k*(3-2*k); pz.position.set(lerp(0,7.5,e),PZ.Y+Math.sin(k*Math.PI)*0.7,lerp(0.6,-1.25,e)); pz.scale.setScalar(lerp(1,0.78,e)); if(k>=1){ this.ph='bake'; this.pt=0; this.cook=0; const f=$('pzF'); if(f) f.classList.add('on'); } }
    else if(ph==='bake'){ cx=7.5; this.cook=Math.min(1,this.cook+dt/5.6); const c=this.cook; this.dM.color.set('#f3d9a4').lerp(_pzC.set(c<0.8?'#d9913f':'#6b3d1c'),c<0.8?c*1.1:0.88); this.tM.color.setScalar(c<0.72?1:lerp(1,0.4,(c-0.72)/0.28)); pz.rotation.y+=dt*0.6; const e=$('pzI'); if(e) e.style.left=c*100+'%'; if(Math.random()<dt*(c>0.8?9:3)) burst(this.scene,7.5+rand(-0.5,0.5),1.5,-0.9,c>0.85?'#6b6b6b':'#ffffff',1,1.2); if(c>=1) this.out(); }
    else if(ph==='back'){ const k=clamp((p-0.35)/1,0,1), e=k*k*(3-2*k); cx=lerp(7.5,0,e); pz.position.set(lerp(7.5,0,e),PZ.Y+Math.sin(k*Math.PI)*0.6,lerp(-1.25,-0.75,e)); if(k>=1) this.serve(); }
    else if(ph==='eat'){ const k=clamp(p/0.35,0,1); pz.position.set(0,lerp(PZ.Y,1.25,k),lerp(-0.75,-1.35,k)); pz.rotation.x=k*0.35; const bt=Math.floor(clamp((p-0.35)/0.3,0,4)); if(bt!==this.bt){ this.bt=bt; if(bt){ tone(170,90,0.09,'square',0.05); burst(this.scene,0,1.6,-1.2,'#ffd75e',4,2.4); } } pz.scale.setScalar(0.78*(1-bt*0.25)+0.001); if(p>1.5&&!this.paid){ this.paid=1; pz.visible=false; addCoins(this.gain); sfx('coin'); this.pop('❤️'.repeat(this.st)+' +'+this.gain+' 🪙'); if(this.st===3) for(let i=0;i<3;i++) burst(this.scene,rand(-0.8,0.8),2.4,-2,'#ff4f8b',4,3,true); }
      if(p>3.1){ this.paid=0; this.bt=0; this.i++; if(this.free){ this.q.push(this.cust(0)); this.q[this.i].g.position.x=-6; this.next(); } else if(this.rush){ if(this.rt<=0) pzRushFin(this); else { this.q.push(this.cust(this.q.length)); this.q[this.q.length-1].g.position.x=-7; this.next(); } } else if(this.i>=this.n) this.end(); else this.next(); } }
    this.cx=lerp(this.cx,cx,damp(5,dt)); const at=cx>3; P.x=lerp(P.x,at?5.35:2.05,damp(4,dt)); P.z=lerp(P.z,at?-0.7:-1.75,damp(4,dt)); P.yaw=lerp(P.yaw,at?1.9:-0.5,damp(6,dt)); P.vx=Math.abs(P.x-(at?5.35:2.05))>0.25?4:0; P.y=lerp(P.y,at?0:PZ.S,damp(6,dt));
  },
  camUpd(){ const l=innerWidth>innerHeight, f=clamp(this.cx/7.5,0,1), y=l?3.7:5.0, z=l?3.7:5.1; camera.position.set(this.cx,lerp(y,3.3,f),lerp(z,l?4.4:5.4,f)); camera.lookAt(this.cx,lerp(l?0.8:0.55,l?1.5:1.35,f),lerp(-0.9,-1.4,f)); },
  /* ---------- doigt ---------- */
  onDown(x,y){ this.dr=true; this.lx=null; this.touch(x,y,true); }, onMoveP(x,y){ if(this.dr) this.touch(x,y,false); }, onUp(){ this.dr=false; if(this.ph==='prep') this.ui(); },
  touch(px,py,first){ if(this.ph!=='prep'||PAUSE) return; _ftV.set(px/innerWidth*2-1,1-py/innerHeight*2,0.5).unproject(camera); const c=camera.position, k=(PZ.Y+0.12-c.y)/(_ftV.y-c.y), x=c.x+(_ftV.x-c.x)*k-this.pz.position.x, z=c.z+(_ftV.z-c.z)*k-this.pz.position.z, r=Math.hypot(x,z), pt=PZ.P.some(p=>p.k===this.tool); if(!(k>0)) return;
    if(pt){ if(r>PZ.R+0.25) { this.lx=null; return; } const q=r>PZ.R-0.2?(PZ.R-0.2)/r:1, X=x*q, Z=z*q; if(this.lx!==null){ const d=Math.hypot(X-this.lx,Z-this.lz), n=Math.min(12,Math.floor(d/0.13)); for(let i=1;i<=n;i++) this.paint(this.tool,lerp(this.lx,X,i/(n+1)),lerp(this.lz,Z,i/(n+1))); if(d<0.04) return; } this.paint(this.tool,X,Z); this.lx=X; this.lz=Z; this.sq=(this.sq||0)+1; if(this.sq%7===0) tone(220+Math.random()*80,180,0.05,'sine',0.02); if(this.sq%4===0) this.ui(); }
    else if(first&&r<PZ.R+0.15){ const q=r>PZ.R-0.22?(PZ.R-0.22)/r:1; this.put(this.tool,x*q,z*q); } },
  onBtn(k,on){ if(!on||PAUSE) return; if(k.startsWith('t-')){ this.tool=k.slice(2); sfx('click'); this.ui(); } else if(k==='undo'&&this.ph==='prep'){ const i=this.its.pop(); if(i){ this.tp.remove(i.g); sfx('click'); } else { this.clearPz(); sfx('click'); } this.ui(); } else if(k==='oven') this.bake(); else if(k==='out') this.out(); },
  onKey(c){ if(c==='Space'||c==='Enter'){ if(this.ph==='prep') this.bake(); else this.out(); } },
  hud(){ setText('pzD',this.D===99?'🎨':this.rush?'⏱️':S.piz.day); setText('pzN',this.free?'🎨 Atelier':this.rush?'⏱️ '+Math.max(0,Math.ceil(this.rt))+' s · 😋 '+this.done.length:'👥 '+Math.min(this.i+1||1,this.n||1)+'/'+(this.n||1)); },
  netHide(){ return true; },   /* en ligne : chacun chez soi, on compare les scores */
  netScore(){ return '🍕 '+this.done.length+' servis'; },
  stop(){ this.dr=false; }
};
const _pzC=new THREE.Color(), ph0=g=>g.ph!=='menu'&&g.ph!=='end';
GAME_EXTRA.unshift({id:'pizza',ic:'🍕',t:'Pizzeria des Monstres',d:'4 restaurants, 18 ingrédients, 16 recettes secrètes et de drôles de clients qui ont très faim !',bg:'linear-gradient(140deg,#ff5d5d,#ffb020)',
  best:()=>{ const Z=pizS(); return Z.served?'📅 Jour '+Z.day+' · '+Z.served+' pizza'+(Z.served>1?'s':''):'Nouveau !'; }});
TUTO.pizza=[{g:'none',t:'🍕 Pizzeria des Monstres : prépare ce que demande chaque client !'},{g:'swipe',at:{x:0.5,y:0.55},t:'Frotte la pizza avec ton doigt pour étaler la sauce, puis le fromage.'},
  {g:'tap',at:{x:0.5,y:0.55},t:'Choisis une garniture en bas, puis touche la pizza pour la poser. Compte bien !'},{g:'none',t:'🔥 Au four : sors la pizza quand la flèche est dans la zone dorée. Bon appétit !'}];
SONGS.pizza={bpm:116,root:65,scale:[0,2,4,5,7,9,11],lead:'triangle',bass:'triangle',prog:[0,4,0,3],mel:[4,null,4,5,4,null,2,null, 3,null,3,4,3,null,1,null, 2,null,4,null,7,null,5,4, 3,null,2,1,0,null,null,null],drum:'k.h.s.h.k.h.s.h.',vol:0.65,pluck:true};
