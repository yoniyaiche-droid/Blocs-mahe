/* =========================================================
   38. Mode photo : cadrage automatique, visée automatique,
       aperçu de la photo (dans tous les jeux)
   - 🏠 → 📸 Mode photo : le jeu se met en pause, les boutons
     disparaissent, la caméra se place toute seule (🤳 Cadrage
     auto) : de trois quarts devant toi, jamais derrière un mur
     (elle cherche un angle dégagé), plus loin si tu es dans un
     véhicule. Glisser = tourner autour, ➖ ➕ = zoom.
   - 🎯 Viser : la caméra vise aussi un copain, un animal, un
     monstre, un adversaire… (toucher encore = suivant, puis
     plus rien) et vous met tous les deux sur la photo.
   - 👋 : ton personnage fait coucou.
   - Après le déclic : grand aperçu avec 📤 Partager, 🗑️ Effacer,
     📸 Encore, ✅ Terminé. Les autres photos (drone 📸…)
     montrent une vignette qu'on peut toucher pour l'aperçu.
   ========================================================= */
const PH={on:false,auto:true,ti:-1,tg:null,cands:[],yaw:0,pitch:0.2,dist:4.5,F:null,zoom:1,drag:null,pinch:null,ui:null,prev:null,thumbT:0};
const PH_EMO={mobs:'🐾 Animal',ents:'🤖 Robot',ais:'🏎️',foes:'👾 Ennemi',npcs:'🧑 Habitant',crabs:'🦀 Crabe',aliens:'👽 Extraterrestre',smon:'🐙 Monstre marin'};
const PH_KIND={zombie:'🧟 Zombie',villager:'🧑‍🌾 Villageois',cow:'🐄 Vache',pig:'🐖 Cochon',sheep:'🐑 Mouton',chicken:'🐔 Poule',horse:'🐴 Cheval',wolf:'🐺 Loup',cat:'🐱 Chat',dog:'🐶 Chien',fox:'🦊 Renard',bee:'🐝 Abeille',fish:'🐟 Poisson',whale:'🐋 Baleine',turtle:'🐢 Tortue',lizard:'🦎 Lézard'};
/* qui est sur la photo : toi (et ton véhicule) */
function phSubject(){ const g=G; let h=1.8, far=5.4;
  if(g&&g.id==='mc'&&(g.ride||g.pass)){ const t=g.ride?g.ride.type:(g.passPose&&g.passPose(g.pass.id)||{}).type; far=t==='plane'||t==='rocket'||t==='ufo'?10:t==='heli'?9:7.5; h=1.4; }
  else if(g&&g.id==='race'&&g.car){ far=8; h=1.2; }
  else if(g&&g.kart){ far=6.5; h=1.3; }
  return {x:P.x,y:P.y+h*0.5,z:P.z,yaw:P.yaw||0,far}; }
/* ce qu'on peut viser : copains, animaux, monstres, adversaires… (moins de 30 m) */
function phFind(){ const out=[], g=G, v3=new THREE.Vector3();
  const add=(x,y,z,n,o)=>{ if(![x,y,z].every(Number.isFinite)) return; const d=Math.hypot(x-P.x,z-P.z); if(d<1.3||d>30||Math.abs(y-P.y)>14) return; out.push({x,y,z,n,o,d}); };
  if(typeof NET!=='undefined') NET.players.forEach(p=>{ if(p.A&&p.A.root.visible&&p.A.root.parent){ const q=p.A.root.position; add(q.x,q.y+0.9,q.z,'🧑 '+p.name,p); } });
  if(g) for(const k of Object.keys(PH_EMO)){ const a=g[k]; if(!Array.isArray(a)||!a.length||a.length>300) continue;
    for(const e of a){ if(!e||typeof e!=='object'||e.dead||e.alive===false||e.out||e.isPlayer) continue;
      const o=e.m&&e.m.isObject3D?e.m:e.A&&e.A.root?e.A.root:e.g&&e.g.isObject3D?e.g:e.mesh&&e.mesh.isObject3D?e.mesh:null;
      if(o&&!o.visible) continue; let x=e.x, y=e.y, z=e.z; if(o){ o.getWorldPosition(v3); x=v3.x; y=v3.y; z=v3.z; }
      if(!Number.isFinite(z)) z=P.z; if(!Number.isFinite(y)) y=P.y;
      const nm=PH_KIND[e.kind]||(k==='ais'&&e.n?'🏎️ '+String(e.n).slice(0,14):PH_EMO[k]);
      add(x,y+0.8,z,nm,e); } }
  out.sort((a,b)=>a.d-b.d); return out.slice(0,8); }
/* angle dégagé : rien entre la caméra et le sujet */
function phClear(F,yaw,pitch,dist){ const cp=Math.cos(pitch), dx=Math.sin(yaw)*cp, dy=Math.sin(pitch), dz=Math.cos(yaw)*cp; return camCollide(F.x,F.y,F.z,dx,dy,dz,dist); }
function phAim(dt,snap){
  const s=phSubject(); let F={x:s.x,y:s.y,z:s.z}, yaw=PH.yaw, pitch=PH.pitch, dist=s.far;
  const t=PH.tg; if(t&&t.o&&t.o.A&&t.o.A.root){ const q=t.o.A.root.position; t.x=q.x; t.y=q.y+0.9; t.z=q.z; }
  if(t){ const sep=Math.hypot(t.x-s.x,t.z-s.z), th=Math.tan(Math.min(camera.fov*Math.PI/360*Math.max(0.35,camera.aspect),1.2)); F={x:(s.x+t.x)/2,y:(s.y+t.y)/2,z:(s.z+t.z)/2};
    /* assez loin pour que les deux tiennent dans la largeur (écran en hauteur : champ étroit) */
    dist=Math.min(60,Math.max(s.far,(sep/2+1.2)/th)); }
  if(PH.auto){ let base;
    if(t){ const a=Math.atan2(t.x-s.x,t.z-s.z), a1=a+Math.PI/2, a2=a-Math.PI/2, cy=Math.atan2(camera.position.x-F.x,camera.position.z-F.z);
      base=Math.abs(Math.atan2(Math.sin(a1-cy),Math.cos(a1-cy)))<Math.abs(Math.atan2(Math.sin(a2-cy),Math.cos(a2-cy)))?a1:a2; }
    else base=s.yaw+0.55;
    let best=base, bc=-1; pitch=0.2;
    for(const o of [0,0.5,-0.5,1.0,-1.0,1.6,-1.6,Math.PI]){ const c=phClear(F,base+o,0.2,dist*PH.zoom); if(c>=dist*PH.zoom*0.92){ best=base+o; bc=c; break; } if(c>bc){ bc=c; best=base+o; } }
    if(bc<dist*PH.zoom*0.6){ pitch=0.55; }   /* tout est bouché : on regarde de plus haut */
    yaw=best; }
  const k=snap?1:Math.min(1,dt*4);
  PH.yaw+=Math.atan2(Math.sin(yaw-PH.yaw),Math.cos(yaw-PH.yaw))*k; PH.pitch+=(pitch-PH.pitch)*k;
  const kf=snap?1:Math.min(1,dt*12); if(!PH.F) PH.F={x:F.x,y:F.y,z:F.z}; PH.F.x+=(F.x-PH.F.x)*kf; PH.F.y+=(F.y-PH.F.y)*kf; PH.F.z+=(F.z-PH.F.z)*kf; PH.dist+=(dist-PH.dist)*k; }
function phCam(dt){
  phAim(dt,false); const F=PH.F, cp=Math.cos(PH.pitch), dx=Math.sin(PH.yaw)*cp, dy=Math.sin(PH.pitch), dz=Math.cos(PH.yaw)*cp;
  const want=PH.dist*PH.zoom, d=Math.max(1.2,Math.min(want,camCollide(F.x,F.y,F.z,dx,dy,dz,want)));
  cam.px=F.x+dx*d; cam.py=F.y+dy*d; cam.pz=F.z+dz*d; cam.fx=-dx; cam.fy=-dy; cam.fz=-dz;
  camera.position.set(cam.px,cam.py,cam.pz); camera.lookAt(F.x,F.y,F.z); if(PA&&G.fp&&!G.camUpd) PA.root.visible=true;
  if(camera.fov!==58){ camera.fov=58; camera.updateProjectionMatrix(); } }
{ const uc=updateCam; updateCam=function(dt){ if(PH.on&&G){ phCam(dt); return; } return uc.apply(this,arguments); }; }
/* ---------- l'écran du mode photo ---------- */
function phBtn(par,txt,cls,fn,lab){ const b=el('button','ph-b'+(cls?' '+cls:'')); b.textContent=txt; if(lab) b.setAttribute('aria-label',lab); b.addEventListener('click',e=>{ e.stopPropagation(); sfx('click'); fn(b); }); par.appendChild(b); return b; }
function phUI(){
  if(PH.ui) return PH.ui; const u=el('div',''); u.id='phUI'; document.body.appendChild(u);
  const top=el('div','ph-top'); u.appendChild(top);
  phBtn(top,'✖️','ph-x',()=>phClose(),'Quitter le mode photo'); const t=el('b','ph-t'); t.textContent='📸 Mode photo'; top.appendChild(t);
  phBtn(top,'🖼️','ph-x',()=>{ phClose(); photoAlbum(); },'Mes photos');
  const tip=el('div','ph-tip'); tip.textContent='Glisse pour tourner autour · 🤳 cadre tout seul · 🎯 vise un copain ou un animal'; u.appendChild(tip);
  const side=el('div','ph-side'); u.appendChild(side);
  phBtn(side,'➕','',()=>{ PH.zoom=Math.max(0.45,PH.zoom*0.8); },'Zoomer'); phBtn(side,'➖','',()=>{ PH.zoom=Math.min(2.6,PH.zoom*1.25); },'Dézoomer');
  phBtn(side,'👋','',()=>{ if(PA){ PA.waveT=1.4; PA.swing=0.28; } },'Faire coucou');
  const bot=el('div','ph-bot'); u.appendChild(bot);
  PH.bAuto=phBtn(bot,'','ph-pill',()=>{ PH.auto=!PH.auto; phSync(); });
  phBtn(bot,'','ph-shot',()=>phShoot(),'Prendre la photo');
  PH.bAim=phBtn(bot,'','ph-pill',()=>{ PH.cands=phFind(); PH.ti++; if(PH.ti>=PH.cands.length){ PH.ti=-1; PH.tg=null; if(!PH.cands.length) toast('🎯 Personne à viser près de toi'); } else { PH.tg=PH.cands[PH.ti]; PH.auto=true; } phSync(); });
  /* glisser = tourner autour, deux doigts = zoom */
  const pts=new Map();
  u.addEventListener('pointerdown',e=>{ if(e.target!==u&&e.target!==tip) return; e.preventDefault(); pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); try{ u.setPointerCapture(e.pointerId); }catch(_){} PH.pinch=null; });
  u.addEventListener('pointermove',e=>{ const q=pts.get(e.pointerId); if(!q) return; const dx=e.clientX-q.x, dy=e.clientY-q.y; q.x=e.clientX; q.y=e.clientY;
    if(pts.size>=2){ const a=[...pts.values()], d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y); if(PH.pinch) PH.zoom=clamp(PH.zoom*PH.pinch/Math.max(20,d),0.45,2.6); PH.pinch=d; return; }
    if(Math.abs(dx)+Math.abs(dy)>0){ if(PH.auto){ PH.auto=false; phSync(); } PH.yaw-=dx*0.0085; PH.pitch=clamp(PH.pitch+dy*0.006,-0.15,1.3); } });
  const end=e=>{ pts.delete(e.pointerId); if(pts.size<2) PH.pinch=null; };
  u.addEventListener('pointerup',end); u.addEventListener('pointercancel',end);
  PH.ui=u; return u; }
function phSync(){ if(PH.bAuto) { PH.bAuto.textContent=PH.auto?'🤳 Auto':'✋ Libre'; PH.bAuto.setAttribute('aria-label',PH.auto?'Cadrage automatique':'Cadrage libre'); PH.bAuto.classList.toggle('on',PH.auto); }
  if(PH.bAim){ PH.bAim.textContent=PH.tg?'🎯 '+PH.tg.n:'🎯 Viser'; PH.bAim.classList.toggle('on',!!PH.tg); } }
function phOpen(){
  if(!G||mode!=='game'||PH.on) return; if(TU.on) tutoEnd(false);
  PH.on=true; PAUSE++; PH.auto=true; PH.ti=-1; PH.tg=null; PH.zoom=1; PH.F=null; PH.fov0=camera.fov;
  const s=phSubject(); PH.yaw=Math.atan2(camera.position.x-s.x,camera.position.z-s.z); PH.pitch=0.2; PH.dist=s.far;
  document.body.classList.add('phOn'); phUI().classList.add('on'); phSync(); }
function phClose(){ if(!PH.on) return; PH.on=false; PAUSE=Math.max(0,PAUSE-1); document.body.classList.remove('phOn'); if(PH.ui) PH.ui.classList.remove('on');
  if(PH.fov0){ camera.fov=PH.fov0; camera.updateProjectionMatrix(); } if(G&&!G.camUpd) snapCam(); }
function phShoot(){ if(!PH.on) return; photoTake('mode'); }
/* ---------- aperçu après le déclic ---------- */
function phPreview(i,big){
  const all=photoAll(), p=all[i]; if(!p) return; let m=$('phPrev');
  if(!m){ m=el('div',''); m.id='phPrev'; document.body.appendChild(m); }
  m.innerHTML=''; const box=el('div','pp-box'), img=el('img',''), cap=el('p','pp-cap'), row=el('div','pp-row'); img.src=p.u; img.alt='Ta photo';
  cap.textContent='📸 Photo gardée dans ton album'+(p.g?' · '+p.g:''); box.appendChild(img); box.appendChild(cap); box.appendChild(row); m.appendChild(box);
  const wasPause=!PH.on; if(wasPause&&mode==='game') PAUSE++;
  const close=()=>{ m.classList.remove('on'); if(wasPause&&mode==='game') PAUSE=Math.max(0,PAUSE-1); };
  phBtn(row,'📤 Partager','',()=>photoShare(p));
  phBtn(row,'🗑️ Effacer','red',()=>{ const a=photoAll(); const j=a.findIndex(q=>q.d===p.d&&q.u.length===p.u.length); if(j>=0){ a.splice(j,1); try{ localStorage.setItem(PHOTO.KEY,JSON.stringify(a)); }catch(e){} } close(); toast('🗑️ Photo effacée'); });
  if(PH.on){ phBtn(row,'📸 Encore','',()=>close()); phBtn(row,'✅ Terminé','ok',()=>{ close(); phClose(); }); }
  else phBtn(row,'✅ Fermer','ok',()=>close());
  m.classList.add('on'); }
function phThumb(){ const p=photoAll()[0]; if(!p) return; let t=$('phThumb');
  if(!t){ t=el('button','ia'); t.id='phThumb'; t.setAttribute('aria-label','Voir la photo'); document.body.appendChild(t); t.addEventListener('click',e=>{ e.stopPropagation(); t.classList.remove('on'); phPreview(0,true); }); }
  t.innerHTML=''; const im=el('img',''); im.src=p.u; t.appendChild(im); const s=el('span',''); s.textContent='📸 Voir'; t.appendChild(s);
  t.classList.add('on'); clearTimeout(PH.thumbT); PH.thumbT=setTimeout(()=>t.classList.remove('on'),4500); }
{ const pg=photoGrab; photoGrab=function(){ const n0=photoAll().length, d0=(photoAll()[0]||{}).d; const r=pg.apply(this,arguments);
    const a=photoAll(); if(a.length&&(a.length!==n0||a[0].d!==d0)){ if(PH.on) phPreview(0,true); else phThumb(); } return r; }; }
/* 🏠 → « 📸 Mode photo » (à la place de « Prendre une photo ») */
{ const pm=pauseMenu; pauseMenu=function(){ pm.apply(this,arguments); const grid=document.querySelector('#choice.on .ch-grid'); if(!grid||!G) return;
    for(const b of [...grid.children]){ if(/Prendre une photo/.test(b.textContent)){ const n=b.cloneNode(true); n.innerHTML='<span class="ic">📸</span><b>Mode photo</b><span class="d">Cadrage et visée auto</span>';
        n.addEventListener('click',()=>{ sfx('click'); closeChoice(); PAUSE=Math.max(0,PAUSE-1); phOpen(); }); grid.replaceChild(n,b); } } }; }
{ const eg=exitGame; exitGame=function(){ if(PH.on) phClose(); const m=$('phPrev'); if(m) m.classList.remove('on'); return eg.apply(this,arguments); }; }
