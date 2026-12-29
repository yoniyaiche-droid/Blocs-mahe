/* =========================================================
   57. Le Grand Voyage 🗺️ : une carte d'aventure à travers tous les jeux,
       niveau du joueur (XP) et objets qu'on gagne au lieu de les acheter
       VOY : chapitres = 6 étapes {id,g:jeu,t:objectif,n:but,v:()=>où on en
       est (lu dans la sauvegarde), go:réglage avant de lancer} + un coffre.
       Une étape réussie = un cadeau à ouvrir sur la carte. Le chapitre
       suivant s'ouvre avec 4 étapes réussies, le coffre avec les 6.
       S.voy = {x:XP, lv:niveau atteint, g:{étape:1} cadeaux ouverts,
       c:[coffres ouverts], r:{étape:1} étapes déjà annoncées}.
   ========================================================= */
/* ---------- objets à gagner (won = comment) ---------- */
HATS.push({id:'antennes',name:'Antennes',ic:'👽',price:0,won:'Niveau 3'},{id:'licorne',name:'Licorne',ic:'🦄',price:0,won:'Niveau 8'},{id:'flamme',name:'Cheveux de feu',ic:'🔥',price:0,won:'Niveau 16'},
  {id:'champi',name:'Champignon',ic:'🍄',price:0,won:'Voyage 2'},{id:'tricorne',name:'Tricorne',ic:'🏴‍☠️',price:0,won:'Voyage 3'},{id:'pompon',name:'Bonnet à pompon',ic:'🧶',price:0,won:'Voyage 5'},{id:'cosmo',name:'Casque de l\'espace',ic:'👩‍🚀',price:0,won:'Voyage 7'},{id:'etoiles',name:'Couronne d\'étoiles',ic:'🌟',price:0,won:'Voyage 8'});
ACCS.push({id:'orbit',name:'Étoiles tournantes',ic:'💫',price:0,won:'Niveau 5'},{id:'robot',name:'Mini-robot',ic:'🤖',price:0,won:'Niveau 12'},{id:'ailor',name:'Ailes d\'or',ic:'🕊️',price:0,won:'Niveau 20'},
  {id:'ballon',name:'Ballon cœur',ic:'🎈',price:0,won:'Voyage 1'},{id:'arcciel',name:'Cape arc-en-ciel',ic:'🌈',price:0,won:'Voyage 4'},{id:'dragon',name:'Ailes de dragon',ic:'🐲',price:0,won:'Voyage 6'});
{ const bh=buildHat; buildHat=function(id,av){
    const g=new THREE.Group(); let spin=null; const add=(geo,m,x,y,z,p)=>{ const o=mk(geo,m); o.position.set(x,y,z); (p||g).add(o); return o; };
    switch(id){
      case 'antennes': add(box(0.54,0.07,0.54),lam('#3ad17a'),0,-0.02,0); for(const s of [-1,1]){ const a=add(cyl(0.025,0.025,0.42,6),lam('#3ad17a'),s*0.2,0.2,0); a.rotation.z=-s*0.35; add(sph(0.09),emat('#ffe14d','#8a6a00'),s*0.275,0.42,0); } break;
      case 'licorne': { const h=add(cone(0.09,0.48,10),emat('#ffd76a','#6a4a00'),0,0.24,0.2); h.rotation.x=0.35; ['#ff7ac8','#9b7bff','#5fd0ff','#7be8a8'].forEach((c,i)=>add(sph(0.15),lam(c),0,0.06-i*0.13,-0.1-i*0.09)); for(const s of [-1,1]) add(cone(0.08,0.2,6),lam('#ffffff'),s*0.2,0.1,0.02); } break;
      case 'flamme': { const c=['#ff4a1c','#ff8a1c','#ffd23f']; for(let i=0;i<9;i++){ const a=i/9*TAU, r=i%3===0?0.08:0.2, o=add(cone(0.12,0.3+(i%3)*0.12,7),emat(c[i%3],['#7a1400','#7a3400','#7a5a00'][i%3]),Math.cos(a)*r,0.14+(i%3)*0.05,Math.sin(a)*r); o.rotation.z=-Math.cos(a)*0.4; o.rotation.x=Math.sin(a)*0.4; } } break;
      case 'champi': { const c=add(sph(0.42),lam('#e63946'),0,0.02,0); c.scale.y=0.68; add(cyl(0.36,0.3,0.06,16),lam('#fff3dc'),0,-0.05,0); [[0,0.29,0.05],[0.24,0.14,0.22],[-0.26,0.13,0.2],[0.05,0.13,-0.34],[-0.3,0.12,-0.14],[0.33,0.1,-0.1]].forEach(p=>{ const d=add(sph(0.08),lam('#ffffff'),p[0],p[1],p[2]); d.scale.setScalar(p[1]>0.2?1.1:0.85); }); } break;
      case 'tricorne': { const k=lam('#2b2333'), y=lam('#ffc83d'); add(cyl(0.27,0.29,0.2,16),k,0,0.1,0); for(let i=0;i<3;i++){ const p=new THREE.Group(); p.rotation.y=i*TAU/3; g.add(p); const b=add(box(0.72,0.2,0.05),k,0,0.1,-0.27,p); b.rotation.x=-0.35; add(box(0.72,0.035,0.06),y,0,0.2,-0.305,p); } add(sph(0.075),lam('#ffffff'),0,0.12,0.33); add(box(0.05,0.26,0.05),lam('#ff4f6d'),0.26,0.3,-0.05).rotation.z=-0.5; } break;
      case 'pompon': { const m=lam('#4f7bff'), w=lam('#ffffff'); const c=add(sph(0.33),m,0,0.05,0); c.scale.y=0.95; add(cyl(0.34,0.34,0.13,18),w,0,-0.03,0); add(cyl(0.335,0.335,0.045,18),lam('#ff4f8b'),0,0.12,0); add(sph(0.13),w,0,0.41,0); } break;
      case 'cosmo': { const d=add(sph(0.5),matC('cosmoV',()=>new THREE.MeshLambertMaterial({color:'#bfe8ff',transparent:true,opacity:0.32,depthWrite:false})),0,-0.18,0); d.castShadow=false; add(cyl(0.4,0.42,0.1,20),lam('#ffffff'),0,-0.52,0); add(box(0.1,0.24,0.24),lam('#ff7a2f'),-0.48,-0.18,0); add(box(0.1,0.24,0.24),lam('#ff7a2f'),0.48,-0.18,0); add(cyl(0.02,0.02,0.24,6),lam('#c0c8d4'),0.48,0.05,0); add(sph(0.05),emat('#ff4f6d','#7a0018'),0.48,0.18,0); } break;
      case 'etoiles': { add(cyl(0.3,0.3,0.05,20),emat('#ffd23f','#7a5a00'),0,0.0,0); spin=new THREE.Group(); spin.position.y=0.26; g.add(spin); for(let i=0;i<6;i++){ const a=i/6*TAU, s=add(oct(0.1),emat(RAIN[i],shadeHex(RAIN[i],0.45)),Math.cos(a)*0.36,(i%2)*0.1,Math.sin(a)*0.36,spin); s.scale.z=0.6; } add(oct(0.13),emat('#ffffff','#8a8a4a'),0,0.32,0); } break;
      default: return bh(id,av);
    }
    return {g,spin}; }; }
{ const ba=buildAcc; buildAcc=function(id,av,body,head){
    if(!['orbit','robot','ailor','ballon','arcciel','dragon'].includes(id)) return ba(id,av,body,head);
    const g=new THREE.Group(); body.add(g); let anim=null; const add=(geo,m,x,y,z,p)=>{ const o=mk(geo,m); o.position.set(x,y,z); (p||g).add(o); return o; };
    if(id==='orbit'){ const p=new THREE.Group(); p.position.y=1.05; g.add(p); const L=[]; for(let i=0;i<3;i++){ const a=i/3*TAU, s=add(oct(0.12),emat(['#ffd23f','#ff7ac8','#6fd8ff'][i],['#7a5a00','#7a1a4a','#0a4a7a'][i]),Math.cos(a)*0.85,0,Math.sin(a)*0.85,p); s.scale.z=0.55; L.push(s); } anim=(A,dt)=>{ p.rotation.y+=dt*1.7; L.forEach((s,i)=>{ s.position.y=Math.sin(A.t*2.4+i*2.1)*0.2; s.rotation.y+=dt*3; }); }; }
    else if(id==='robot'){ const p=new THREE.Group(); g.add(p); add(box(0.28,0.24,0.24),lam('#e8eef8'),0,0,0,p); add(box(0.2,0.11,0.03),lam('#1d1846'),0,0.01,0.12,p); for(const s of [-1,1]) add(sph(0.032),emat('#5ff0ff','#0a8a9a'),s*0.05,0.01,0.14,p); add(cyl(0.012,0.012,0.12,5),lam('#8d99ae'),0,0.17,0,p); add(sph(0.035),emat('#ff4f6d','#7a0018'),0,0.24,0,p); const r=add(box(0.36,0.015,0.05),lam('#4f7bff'),0,-0.14,0,p); anim=(A,dt)=>{ p.position.set(0.62,1.72+Math.sin(A.t*2.2)*0.07,-0.12+Math.sin(A.t*1.3)*0.05); p.rotation.y=Math.sin(A.t*0.9)*0.4; r.rotation.y+=dt*22; }; }
    else if(id==='ballon'){ const p=new THREE.Group(); p.position.set(-0.42,1.1,-0.2); g.add(p); const st=add(cyl(0.01,0.01,1.1,4),lam('#ffffff'),0,0.5,0,p); st.castShadow=false; const m=lam('#ff3d6e'); for(const s of [-1,1]) add(sph(0.18),m,s*0.12,1.24,0,p).scale.z=0.8; const c=add(cone(0.25,0.34,14),m,0,1.04,0,p); c.rotation.x=Math.PI; c.scale.z=0.75; anim=(A,dt,mv)=>{ p.rotation.x=lerp(p.rotation.x,(mv?-0.5:-0.12)+Math.sin(A.t*2)*0.06,damp(5,dt)); p.rotation.z=0.18+Math.sin(A.t*1.4)*0.07; }; }
    else if(id==='arcciel'){ const p=new THREE.Group(); p.position.set(0,1.32,-0.21); g.add(p); RAIN.slice(0,6).forEach((c,i)=>add(box(0.12,0.98,0.045),lam(c),-0.3+i*0.12,-0.48,0,p)); add(sph(0.06),emat('#ffd23f','#7a5a00'),0,0.02,0.42,p); anim=(A,dt,mv)=>{ p.rotation.x=lerp(p.rotation.x,(mv?0.55:0.08)+Math.sin(A.t*7)*0.05,damp(6,dt)); }; }
    else { const or=id==='ailor', ws=[], m=or?emat('#ffd76a','#5a4200'):lam('#7a2fd0'), m2=or?emat('#fff3c4','#5a5030'):lam('#ff7a3a'); for(const s of [-1,1]){ const p=new THREE.Group(); p.position.set(s*0.12,1.22,-0.22); g.add(p); for(let i=0;i<(or?4:3);i++){ const w=add(box(0.5-i*0.07,or?0.13:0.2,0.035),i%2?m2:m,s*(0.3+i*0.03),0.16-i*(or?0.14:0.17),0,p); w.rotation.z=s*(0.5-i*0.3); } if(!or) add(cone(0.05,0.18,6),lam('#fff3dc'),s*0.5,0.36,0,p); ws.push([p,s]); } anim=(A,dt,mv)=>{ for(const [p,s] of ws) p.rotation.y=s*(0.42+Math.sin(A.t*(mv?12:3.2))*0.35); }; }
    return {g,anim}; }; }

/* ---------- portrait de l'avatar (petite image ronde, sans toucher à l'écran) ---------- */
const AVP=new Map();
function avaPic(av,cos){ const k=JSON.stringify(av)+(cos||''); if(AVP.has(k)) return AVP.get(k); let url='';
  try{ const N=192, sc=new THREE.Scene(), cm=new THREE.PerspectiveCamera(24,1,0.1,30), A=makeAvatar(av,null); sc.add(A.root); sc.add(new THREE.HemisphereLight(0xffffff,0xb0a8c8,0.75)); const s=new THREE.DirectionalLight(0xffffff,0.6); s.position.set(3,5,6); sc.add(s);
    A.root.rotation.y=-0.32; cm.position.set(0,1.72,3.7); cm.lookAt(0,1.6,0); if(cos&&cos[0]==='!') cubView(A,cos.slice(1),cm); else if(cos&&cos[0]==='@') anView(A,cos.slice(1),cm); else if(cos&&cos[0]==='#') apView(A,cos.slice(1),cm); else if(cos){ cosOn(A,cos); A.root.rotation.y=-0.5; cm.position.set(0,1.45,5.9); cm.lookAt(0,1.05,0); } for(let i=0;i<4;i++) animAvatar(A,0.05,0,true);
    const rt=new THREE.WebGLRenderTarget(N,N,{format:THREE.RGBAFormat}), px=new Uint8Array(N*N*4), cc=new THREE.Color(), ca=renderer.getClearAlpha(); rt.texture.encoding=renderer.outputEncoding; renderer.getClearColor(cc); const sh=renderer.shadowMap.enabled; renderer.shadowMap.enabled=false;
    try{ renderer.setRenderTarget(rt); renderer.setClearColor(0,0); renderer.clear(); renderer.render(sc,cm); renderer.readRenderTargetPixels(rt,0,0,N,N,px); } finally{ renderer.setRenderTarget(null); renderer.setClearColor(cc,ca); renderer.shadowMap.enabled=sh; rt.dispose(); disposeAvatar(A); }
    const c=makeCanvas(N,N), g=c.getContext('2d'), im=g.createImageData(N,N); for(let y=0;y<N;y++) im.data.set(px.subarray((N-1-y)*N*4,(N-y)*N*4),y*N*4); g.putImageData(im,0,0); const d=makeCanvas(96,96), q=d.getContext('2d'); q.imageSmoothingQuality='high'; q.drawImage(c,0,0,96,96); url=d.toDataURL(); if(typeof url!=='string') url=''; }catch(e){ url=''; }
  if(AVP.size>260) AVP.clear(); AVP.set(k,url); return url; }
function avaEl(av,cls){ const w=el('span','avp '+(cls||'')), u=avaPic(av); if(u){ const i=el('img'); i.alt=''; i.src=u; w.appendChild(i); } else w.textContent='🙂'; return w; }

/* ---------- les étapes ---------- */
const VN={ n:id=>homeD().n[id]||0, min:id=>(parS().g[id]||0)/60, b:(k,i,m)=>(nivS(k).st[i]|0)&(m||1)?1:0, st:k=>nivStars(k), cnt:(k,m)=>nivS(k).st.filter(x=>x&(m||1)).length,
  eggs:()=>(Array.isArray(nivS('egg').dex)?nivS('egg').dex.length:0), rec:()=>(Array.isArray(nivS('pz').rec)?nivS('pz').rec.length:0), duo:()=>{ const d=S.duo&&typeof S.duo==='object'?S.duo:{}; return Number.isFinite(d.n)?d.n:0; } };
/* toutes les étoiles gagnées, tous jeux confondus */
function allStars(){ let n=0; for(const k in S.niv||{}) if(Array.isArray((S.niv[k]||{}).st)&&k!=='mod') n+=nivStars(k); for(const a of [S.ob.st,S.plat.st]) for(const b of a) n+=nivBits(b|0); try{ n+=zikStars(); }catch(e){} return n; }
const VOY=[
  {n:'Le Village des Blocs',ic:'🏡',bg:'linear-gradient(180deg,#8fe08a,#4fc3a8)',de:['🌼','🌳','🏠','🐑','🌻'],coin:100,gift:['acc','ballon'],s:[
    {id:'mc3',g:'mc',t:'Joue 3 minutes au Monde de Blocs',n:3,v:()=>VN.min('mc')},
    {id:'tw0',g:'tower',t:'Construis la cabane, tout en haut',n:1,v:()=>VN.b('tw',0),go:()=>{ TW_GO=0; }},
    {id:'pz5',g:'pizza',t:'Sers 5 pizzas à tes monstres',n:5,v:()=>pizS().served},
    {id:'lg0',g:'luge',t:'Descends la Piste des Marmottes',n:1,v:()=>VN.b('lg',0),go:()=>{ LG_GO=0; }},
    {id:'bu20',g:'build',t:'Pose 20 blocs au Bâtisseur',n:20,v:()=>S.build.length},
    {id:'ob1',g:'obby',t:'Finis un monde du Parcours',n:1,v:()=>S.ob.done.filter(Boolean).length}]},
  {n:'La Forêt des Animaux',ic:'🌳',bg:'linear-gradient(180deg,#5fce7a,#2f9e6a)',de:['🌲','🦋','🍄','🐿️','🌿'],coin:150,gift:['hat','champi'],s:[
    {id:'eg3',g:'eggs',t:'Trouve 3 animaux différents',n:3,v:VN.eggs},
    {id:'bs4',g:'beast',t:'Attrape 4 bestioles',n:4,v:()=>S.beast.caught.length},
    {id:'du1',g:'duo',t:'Fais un duel à deux ou contre le robot',n:1,v:VN.duo},
    {id:'pl1',g:'plat',t:'Finis un monde Saute-Nuage',n:1,v:()=>S.plat.st.filter(x=>x&1).length},
    {id:'ju1',g:'jungle',t:'Traverse un niveau de la Jungle',n:1,v:()=>S.jungle.best.filter(x=>x>0).length},
    {id:'zi6',g:'zik',t:'Gagne 6 étoiles en musique',n:6,v:()=>zikStars()}]},
  {n:'L\'Île au Trésor',ic:'🏝️',bg:'linear-gradient(180deg,#ffd98a,#3fb8e0 34%,#2a8fd0)',de:['🌴','🐚','🦀','⛵','🐠'],coin:200,gift:['hat','tricorne'],s:[
    {id:'is1',g:'island',t:'Gagne une étoile sur l\'Île',n:1,v:()=>VN.st('isl')},
    {id:'pi1',g:'pirates',t:'Trouve le trésor d\'une mer',n:1,v:()=>Math.max(VN.st('pir')?1:0,S.pir.wins)},
    {id:'te1',g:'temple',t:'Trouve le trésor d\'un temple',n:1,v:()=>Math.max(S.temple.done||0,VN.cnt('tpl'))},
    {id:'ar5',g:'arena',t:'Atteins la vague 5 de l\'Arène',n:5,v:()=>S.best.arena||0},
    {id:'lg1',g:'luge',t:'Descends la Forêt des Sapins',n:1,v:()=>VN.b('lg',1),go:()=>{ LG_GO=nivOpen('lg',1)?1:0; }},
    {id:'ra1',g:'race',t:'Gagne une course',n:1,v:()=>S.race.wins||0}]},
  {n:'La Ville des Lumières',ic:'🌃',bg:'linear-gradient(180deg,#5b3fb8,#2a1f6a)',de:['🏙️','🎡','🚦','✨','🎷'],coin:250,gift:['acc','arcciel'],dk:1,s:[
    {id:'br8',g:'brainrot',t:'Découvre 8 brainrots',n:8,v:()=>S.br.dex.length},
    {id:'ro5',g:'royale',t:'Finis dans les 5 premiers en Bataille Royale',n:1,v:()=>S.best.royalePlace>0&&S.best.royalePlace<=5?1:0},
    {id:'tw2',g:'tower',t:'Construis la tour du vent',n:1,v:()=>VN.b('tw',2),go:()=>{ TW_GO=nivOpen('tw',2)?2:null; }},
    {id:'ft0',g:'foot',t:'Gagne la Coupe des Monstres',n:1,v:()=>Math.max(VN.b('ft',0),footS().cups)},
    {id:'zk0',g:'zik',t:'Joue le concert de la Fête de l\'école',n:1,v:()=>VN.b('zk',0)},
    {id:'mq3',g:'mc',t:'Réussis 3 missions du Monde de Blocs',n:3,v:()=>S.mc.st.done||0}]},
  {n:'Les Monts Glacés',ic:'❄️',bg:'linear-gradient(180deg,#c8ecff,#6fa8e8)',de:['⛄','🏔️','🐧','❄️','🎿'],coin:300,gift:['hat','pompon'],s:[
    {id:'lg3',g:'luge',t:'Échappe à l\'Avalanche',n:1,v:()=>VN.b('lg',3),go:()=>{ LG_GO=nivOpen('lg',3)?3:null; }},
    {id:'pl4',g:'plat',t:'Finis 4 mondes Saute-Nuage',n:4,v:()=>S.plat.st.filter(x=>x&1).length},
    {id:'pj10',g:'pizza',t:'Arrive au jour 10 de la pizzeria',n:10,v:()=>pizS().day},
    {id:'ob4',g:'obby',t:'Finis 4 mondes du Parcours',n:4,v:()=>S.ob.done.filter(Boolean).length},
    {id:'mo2',g:'build',t:'Termine 2 modèles au Bâtisseur',n:2,v:()=>nivS('mod').st.filter(Boolean).length},
    {id:'ju4',g:'jungle',t:'Traverse 4 niveaux de la Jungle',n:4,v:()=>S.jungle.best.filter(x=>x>0).length}]},
  {n:'Le Volcan des Dragons',ic:'🌋',bg:'linear-gradient(180deg,#ff9f4a,#b5283a 45%,#5a1638)',de:['🐉','🔥','🪨','💥','🦖'],coin:400,gift:['acc','dragon'],dk:1,s:[
    {id:'bsb',g:'beast',t:'Gagne le Badge de l\'Orage',n:1,v:()=>S.beast.badge?1:0},
    {id:'te2',g:'temple',t:'Trouve le trésor de 2 temples',n:2,v:()=>Math.max(VN.cnt('tpl'),S.temple.done?1:0)},
    {id:'ar2',g:'arena',t:'Conquiers 2 arènes',n:2,v:()=>VN.cnt('ar')},
    {id:'eg10',g:'eggs',t:'Trouve 10 animaux différents',n:10,v:VN.eggs},
    {id:'rc1',g:'race',t:'Gagne une coupe de Turbo Bolides',n:1,v:()=>Object.keys(S.race.cups||{}).length},
    {id:'ro1',g:'royale',t:'Gagne une Bataille Royale',n:1,v:()=>S.best.royaleWins||0}]},
  {n:'La Station des Étoiles',ic:'🚀',bg:'linear-gradient(180deg,#2a2466,#0f0c2e)',de:['🪐','⭐','🛰️','☄️','🌙'],coin:500,gift:['hat','cosmo'],dk:1,s:[
    {id:'moon',g:'mc',t:'Marche sur la Lune',n:1,v:()=>S.mc.st.moon?1:0},
    {id:'tw8',g:'tower',t:'Fais décoller la fusée',n:1,v:()=>VN.b('tw',8),go:()=>{ TW_GO=nivOpen('tw',8)?8:null; }},
    {id:'ft2',g:'foot',t:'Gagne la Coupe Galactique',n:1,v:()=>VN.b('ft',2)},
    {id:'zi35',g:'zik',t:'Gagne 35 étoiles en musique',n:35,v:()=>zikStars()},
    {id:'pr8',g:'pizza',t:'Trouve 8 recettes secrètes',n:8,v:VN.rec},
    {id:'lg5',g:'luge',t:'Descends la Vallée de Cristal',n:1,v:()=>VN.b('lg',5),go:()=>{ LG_GO=nivOpen('lg',5)?5:null; }}]},
  {n:'Le Palais des Légendes',ic:'👑',bg:'linear-gradient(180deg,#ffe08a,#e8952a 40%,#a0459a)',de:['🏰','💎','🎺','🏆','🎆'],coin:1000,gift:['hat','etoiles'],s:[
    {id:'pi3',g:'pirates',t:'Trouve le trésor des 3 mers',n:3,v:()=>VN.cnt('pir')},
    {id:'bs2',g:'beast',t:'Bats la Reine Boréale',n:1,v:()=>nivS('bs').b2?1:0},
    {id:'br20',g:'brainrot',t:'Découvre 20 brainrots',n:20,v:()=>S.br.dex.length},
    {id:'ob8',g:'obby',t:'Finis 8 mondes du Parcours',n:8,v:()=>S.ob.done.filter(Boolean).length},
    {id:'is6',g:'island',t:'Gagne 6 étoiles sur les îles',n:6,v:()=>VN.st('isl')},
    {id:'st99',g:'',t:'Gagne 100 étoiles en tout, dans n\'importe quel jeu',n:100,v:()=>allStars()}]}];
for(const c of VOY) c.s=c.s.filter(s=>!s.g||GAMES[s.g]);
const VY={ok:null,pend:[],t:0};
function voyS(){ if(VY.ok&&S.voy===VY.ok) return VY.ok; const d=S.voy&&typeof S.voy==='object'&&!Array.isArray(S.voy)?S.voy:{}, o={x:Number.isFinite(d.x)?clamp(Math.floor(d.x),0,1e7):0,lv:Number.isInteger(d.lv)?clamp(d.lv,1,999):1,g:{},r:{},c:VOY.map((c,i)=>Array.isArray(d.c)&&d.c[i]?1:0)};
  for(const c of VOY) for(const s of c.s) for(const k of ['g','r']) if(d[k]&&typeof d[k]==='object'&&d[k][s.id]) o[k][s.id]=1; return VY.ok=S.voy=o; }
const voyVal=s=>{ try{ const v=+s.v(); return Number.isFinite(v)?v:0; }catch(e){ return 0; } }, voyDone=s=>!!voyS().g[s.id]||voyVal(s)>=s.n, voyCnt=i=>VOY[i].s.filter(voyDone).length, voyOpen=i=>i<=0||voyOpen(i-1)&&voyCnt(i-1)>=4||!!voyS().c[i];
/* cadeaux prêts à ouvrir (étapes + coffres) */
function voyGifts(){ const V=voyS(), L=[]; VOY.forEach((c,i)=>{ if(!voyOpen(i)) return; for(const s of c.s) if(!V.g[s.id]&&voyDone(s)) L.push(s); if(!V.c[i]&&c.s.every(s=>V.g[s.id])) L.push(c); }); return L; }
function voyNext(){ for(let i=0;i<VOY.length;i++){ if(!voyOpen(i)) return null; const s=VOY[i].s.find(q=>!voyDone(q)); if(s) return {c:i,s}; } return null; }
/* ---------- niveau du joueur ---------- */
const VY_T=['Petit explorateur','Explorateur','Aventurier','Grand aventurier','Héros','Super héros','Champion','Grand champion','Maître des jeux','Légende'];
const VY_G={3:['hat','antennes'],5:['acc','orbit'],8:['hat','licorne'],12:['acc','robot'],16:['hat','flamme'],20:['acc','ailor']};
const voyNeed=l=>(l-1)*40+(l-1)*(l-1)*8, voyTitle=l=>VY_T[Math.min(VY_T.length-1,Math.floor((l-1)/3))], itemOf=g=>(g[0]==='hat'?HATS:ACCS).find(x=>x.id===g[1]);
function voyGive(g){ if(g&&S.owned[g[0]].indexOf(g[1])<0){ S.owned[g[0]].push(g[1]); return itemOf(g); } return null; }
function voyXp(n){ const V=voyS(); if(!(n>0)) return; V.x+=Math.round(n); let up=0; while(V.x>=voyNeed(V.lv+1)&&V.lv<999){ V.lv++; up++; const c=20+V.lv*10, it=voyGive(VY_G[V.lv]); S.coins+=c; VY.pend.push({l:V.lv,c,it}); }
  if(up){ updateCoinsUI(true); save(); if(mode==='game'&&G){ if(!G.over) banner('⭐ Niveau '+V.lv+' ! Bravo '+S.name+' !'); toast('⭐ Niveau '+V.lv+' : '+voyTitle(V.lv)+' !'); sfx('win'); } else setTimeout(voyLvShow,250); } else saveSoon(); }
/* fenêtre « niveau gagné », montrée à l'accueil */
function voyLvShow(){ if(mode!=='menu'||!VY.pend.length) return; const f=$('famBox'); if(f&&f.classList.contains('on')||FAM.stop) return; const L=VY.pend.splice(0), a=L[L.length-1], c=famBox('⭐ Niveau '+a.l+' !'), w=el('div','lvup'); c.appendChild(w); w.appendChild(avaEl(S.avatar,'xl')); const t=el('b'); t.textContent=voyTitle(a.l); w.appendChild(t); const p=el('p'); p.textContent='Bravo '+S.name+', tu passes au niveau '+a.l+' !'; w.appendChild(p);
  const g=el('div','lvg'); const add=(ic,x)=>{ const d=el('div'), i=el('span'), b=el('b'); i.textContent=ic; b.textContent=x; d.appendChild(i); d.appendChild(b); g.appendChild(d); }; add('🪙','+'+L.reduce((s,x)=>s+x.c,0)+' pièces'); for(const x of L) if(x.it) add(x.it.ic,x.it.name); w.appendChild(g); const nx=Object.keys(VY_G).map(Number).find(l=>l>a.l); if(nx){ const q=el('p','parS'); q.textContent='Prochain cadeau au niveau '+nx+' : '+itemOf(VY_G[nx]).ic+' '+itemOf(VY_G[nx]).name; w.appendChild(q); }
  const b=el('button','net-btn'); b.textContent='👍 Super !'; b.addEventListener('click',()=>{ sfx('click'); famClose(); if(L.some(x=>x.it)) rerender('pane-avatar',renderAvatar); renderPlay(); }); w.appendChild(b); sfx('win'); celebrateLobby(); }
/* ---------- XP gagnée en jouant ---------- */
{ const nw=nivWin; nivWin=function(){ const r=nw.apply(this,arguments); if(r&&r.plus>0) voyXp(r.plus*12); return r; }; }
{ const sr=showResult; showResult=function(){ const r=sr.apply(this,arguments); try{ voyXp(8); voyCheck(); }catch(e){} return r; }; }
{ const tc=troCheck; troCheck=function(){ const n=tc.apply(this,arguments); if(n) voyXp(n*20); return n; }; }
{ const da=dailyAdd; dailyAdd=function(){ const D=dailyEnsure(), a=Object.keys(D.done).length, r=da.apply(this,arguments), b=Object.keys(S.daily.done).length; if(b>a) voyXp((b-a)*15); return r; }; }
{ const dt0=dailyTick; dailyTick=function(dt){ dt0(dt); if(mode!=='game'||PAUSE) return; VY.t+=dt; if(VY.t>=20){ VY.t=0; voyXp(2); voyCheck(); } }; }
{ const eg=exitGame; exitGame=function(){ const r=eg.apply(this,arguments); try{ voyCheck(); setTimeout(voyLvShow,700); }catch(e){} return r; }; }
/* étape réussie : on le dit une seule fois */
function voyCheck(){ const V=voyS(); let last=null; VOY.forEach((c,i)=>{ if(!voyOpen(i)) return; for(const s of c.s) if(!V.r[s.id]&&!V.g[s.id]&&voyVal(s)>=s.n){ V.r[s.id]=1; last=s; } }); if(!last) return; saveSoon(); toast('🗺️ Étape réussie ! Un cadeau t\'attend sur la carte du Grand Voyage 🎁'); if(mode==='game'&&G&&!G.over) setTimeout(()=>{ if(G&&!G.over) banner('🗺️ Étape du Voyage réussie !'); },1300); }

/* ---------- la carte ---------- */
const VX=[26,71,30,73,27,69], VH=112, VT=92;
function voyBox(){ let m=$('voy'); if(!m){ m=el('div','voy'); m.id='voy'; document.body.appendChild(m); } return m; }
function voyClose(){ const m=voyBox(); m.classList.remove('on'); m.innerHTML=''; if(mode==='menu') renderPlay(); }
function voyHead(b){ const V=voyS(), l=V.lv, a=voyNeed(l), n=voyNeed(l+1), w=el('div','vlv'), t=el('div','vlt'), x=el('b'), s=el('small'), u=el('u'), i=el('i'); x.textContent='Niveau '+l+' · '+voyTitle(l); i.style.width=Math.round(clamp((V.x-a)/(n-a),0,1)*100)+'%'; u.appendChild(i); s.textContent='Encore '+Math.max(1,n-V.x)+' points pour le niveau '+(l+1); t.appendChild(x); t.appendChild(u); t.appendChild(s); w.appendChild(avaEl(S.avatar)); w.appendChild(t); b.appendChild(w); return w; }
function voyOpenMap(keep){ if(mode!=='menu') return; const m=voyBox(), st=keep&&homeQ(m,'.vmap')?homeQ(m,'.vmap').scrollTop:-1; m.innerHTML=''; m.classList.add('on'); const V=voyS(), h=el('div','vhead'), r1=el('div','vh1'), t=el('b'), x=el('button','iconbtn'); t.textContent='🗺️ Le Grand Voyage'; x.textContent='✖️'; x.setAttribute('aria-label','Fermer'); x.addEventListener('click',()=>{ sfx('click'); voyClose(); }); r1.appendChild(t); r1.appendChild(x); h.appendChild(r1); voyHead(h);
  const gi=voyGifts(), stl=el('div','vst'); const chip=(q)=>{ const e=el('span'); e.textContent=q; stl.appendChild(e); }; chip('⭐ '+allStars()+' étoiles'); chip('🏆 '+troCount()+' trophées'); chip('🎁 '+Object.keys(V.g).length+'/'+VOY.reduce((a,c)=>a+c.s.length,0)); h.appendChild(stl);
  if(gi.length>1){ const b=el('button','vall'); b.textContent='🎁 Ouvrir mes '+gi.length+' cadeaux'; b.addEventListener('click',voyAll); h.appendChild(b); } m.appendChild(h);
  const map=el('div','vmap'); m.appendChild(map); const cur=voyNext(); let focus=null;
  VOY.forEach((c,i)=>{ const op=voyOpen(i), k=voyCnt(i), N=c.s.length, sec=el('section','vch'+(op?'':' off')+(c.dk?' dk':'')); sec.style.background=c.bg; const hd=el('div','vct'), b=el('b'), p=el('span'); b.textContent=c.ic+' '+(i+1)+'. '+c.n; p.textContent=op?k+'/'+N:'🔒 Réussis 4 étapes du chapitre '+i; hd.appendChild(b); hd.appendChild(p); sec.appendChild(hd);
    const f=el('div','vpath'), H=N*VH+VT+62; f.style.height=H+'px'; sec.appendChild(f); const pt=c.s.map((s,j)=>[VX[j%6],VT+j*VH]); pt.push([50,VT+N*VH]); let d='M50 -44'; let px=50, py=-44; for(const [a,e] of pt){ const my=(py+e)/2; d+=' C'+px+' '+my+' '+a+' '+my+' '+a+' '+e; px=a; py=e; }
    f.innerHTML='<svg viewBox="0 0 100 '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" class="p0"/><path d="'+d+'" class="p1"/></svg>'; c.de.concat(c.de).forEach((e,j)=>{ const o=el('i','vde'); o.textContent=e; o.style.left=[6,88,8,86,50,90,5,87,48,10][j]+'%'; o.style.top=[8,3,25,33,47,57,66,79,86,95][j]+'%'; f.appendChild(o); });
    c.s.forEach((s,j)=>{ const dn=voyDone(s), got=!!V.g[s.id], isC=cur&&cur.s===s, gm=GAME_LIST.find(q=>q.id===s.g), n=el('button','vn'+(got?' got':dn&&op?' gift':'')+(isC?' cur':'')); n.style.left=VX[j%6]+'%'; n.style.top=(VT+j*VH)+'px'; n.setAttribute('aria-label',s.t); if(gm&&op&&!HM.bad[s.g]){ const im=el('img'); im.alt=''; im.src='img/'+s.g+'.webp'; im.addEventListener('error',()=>{ if(im.remove) im.remove(); }); n.appendChild(im); } const e=el('em'); e.textContent=!op?'🔒':got?'✅':dn?'🎁':gm?gm.ic:'⭐'; n.appendChild(e); n.addEventListener('click',()=>voyTap(i,s,op)); f.appendChild(n);
      const lb=el('button','vlb '+(VX[j%6]<50?'R':'L')); lb.style.top=(VT+j*VH)+'px'; lb.style[VX[j%6]<50?'left':'right']='calc('+(VX[j%6]<50?VX[j%6]:100-VX[j%6])+'% + 46px)'; lb.textContent=s.t; if(op&&!dn&&s.n>1){ const q=el('small'); q.textContent=Math.floor(Math.min(s.n,voyVal(s)))+' / '+s.n; lb.appendChild(q); } lb.addEventListener('click',()=>voyTap(i,s,op)); f.appendChild(lb);
      if(isC){ const av=avaEl(S.avatar,'me'); av.style.left=VX[j%6]+'%'; av.style.top=(VT+j*VH)+'px'; f.appendChild(av); focus=n; } });
    const all=c.s.every(s=>V.g[s.id]), ch=el('button','vn vchest'+(V.c[i]?' got':all?' gift':'')); ch.style.left='50%'; ch.style.top=(VT+N*VH)+'px'; ch.setAttribute('aria-label','Coffre du chapitre'); const e=el('em'); e.textContent=V.c[i]?itemOf(c.gift).ic:'🧰'; ch.appendChild(e); ch.addEventListener('click',()=>voyChest(i)); f.appendChild(ch); map.appendChild(sec); });
  if(st>=0) map.scrollTop=st; else if(focus&&focus.getBoundingClientRect) setTimeout(()=>{ try{ const a=focus.getBoundingClientRect(), b=map.getBoundingClientRect(); map.scrollTop+=a.top-b.top-b.height*0.42; }catch(e){} },30);
  return m; }
/* petite fiche en bas de la carte */
function voySheet(ic,title,txt,btn,fn,extra){ const m=voyBox(), o=homeQ(m,'.vsh'); if(o&&o.remove) o.remove(); const w=el('div','vsh'), b=el('div','vsb'), i=el('span','vi'), t=el('b'), p=el('p'); i.textContent=ic; t.textContent=title; p.textContent=txt; b.appendChild(i); b.appendChild(t); b.appendChild(p); if(extra) b.appendChild(extra); const k=el('button','net-btn'); k.textContent=btn; k.addEventListener('click',()=>{ sfx('click'); if(w.remove) w.remove(); fn&&fn(); }); b.appendChild(k); w.appendChild(b); w.addEventListener('click',e=>{ if(e.target===w&&w.remove) w.remove(); }); m.appendChild(w); return w; }
function voyTap(i,s,op){ const V=voyS(), gm=GAME_LIST.find(q=>q.id===s.g); if(!op){ sfx('nope'); toast('🔒 Réussis d\'abord 4 étapes de « '+VOY[i-1].n+' »'); return; }
  if(voyDone(s)&&!V.g[s.id]) return voyTake(i,s); sfx('click'); const go=()=>{ voyClose(); if(s.go) s.go(); if(s.g) openGame(s.g); };
  const u=el('div','vbar'), f=el('i'), q=el('small'), v=Math.min(s.n,voyVal(s)); f.style.width=Math.round(v/s.n*100)+'%'; u.appendChild(f); q.textContent=V.g[s.id]?'✅ Étape réussie':Math.floor(v)+' / '+s.n; u.appendChild(q); voySheet(gm?gm.ic:'⭐',gm?gm.t:'Toutes tes étoiles',s.t,s.g?V.g[s.id]?'🔁 Rejouer':'▶ Jouer':'👍 D\'accord',s.g?go:null,u); }
const voyPay=i=>20+i*10;
function voyTake(i,s){ const V=voyS(); if(V.g[s.id]||!voyDone(s)) return; V.g[s.id]=V.r[s.id]=1; const c=voyPay(i); S.coins+=c; updateCoinsUI(true); sfx('gem'); voyXp(30); save(); toast('🎁 +'+c+' 🪙 et +30 points !'); if(VOY[i].s.every(q=>V.g[q.id])) setTimeout(()=>toast('🧰 Le coffre de « '+VOY[i].n+' » est ouvert !'),1500); else if(i+1<VOY.length&&voyCnt(i)===4) setTimeout(()=>toast('🔓 Nouveau chapitre : '+VOY[i+1].ic+' '+VOY[i+1].n+' !'),1500); voyOpenMap(true); }
function voyChest(i){ const V=voyS(), c=VOY[i], it=itemOf(c.gift); if(V.c[i]){ sfx('click'); voySheet(it.ic,it.name,'Tu l\'as gagné ! Retrouve-le dans l\'onglet Avatar.','👕 Le mettre',()=>{ S.avatar[c.gift[0]]=it.id; refreshLobbyAvatar(); save(); voyClose(); switchTab('avatar'); }); return; }
  if(!c.s.every(s=>V.g[s.id])){ sfx('nope'); voySheet('🧰','Coffre mystère','Ouvre les '+c.s.length+' cadeaux du chapitre pour gagner '+c.coin+' 🪙 et : '+it.ic+' '+it.name+' !','👍 D\'accord'); return; }
  V.c[i]=1; S.coins+=c.coin; voyGive(c.gift); updateCoinsUI(true); sfx('win'); celebrateLobby(); voyXp(80); save(); voyOpenMap(true); voySheet(it.ic,it.name+' !','Coffre ouvert : +'+c.coin+' 🪙, +80 points et un objet rien que pour toi.','👕 Le mettre',()=>{ S.avatar[c.gift[0]]=it.id; refreshLobbyAvatar(); save(); voyClose(); switchTab('avatar'); }); }
function voyAll(){ const V=voyS(); let n=0, c=0, k=0; VOY.forEach((ch,i)=>{ if(!voyOpen(i)) return; for(const s of ch.s) if(!V.g[s.id]&&voyDone(s)){ V.g[s.id]=V.r[s.id]=1; n++; c+=voyPay(i); } if(!V.c[i]&&ch.s.every(s=>V.g[s.id])){ V.c[i]=1; k++; c+=ch.coin; voyGive(ch.gift); } }); if(!n&&!k) return; S.coins+=c; updateCoinsUI(true); sfx('win'); voyXp(n*30+k*80); save(); toast('🎁 '+n+' cadeau'+(n>1?'x':'')+(k?' et '+k+' coffre'+(k>1?'s':''):'')+' : +'+c+' 🪙'); voyOpenMap(true); }
/* carte de l'accueil, juste sous le Monde de Blocs */
function voyCard(p){ const V=voyS(), nx=voyNext(), gi=voyGifts().length, ci=nx?nx.c:VOY.length-1, c=VOY[ci], b=el('button','voyc'); b.style.background=c.bg.replace('180deg','100deg'); if(c.dk) b.classList.add('dk'); b.setAttribute('aria-label','Le Grand Voyage'); b.appendChild(avaEl(S.avatar)); const l=el('em','lv'); l.textContent=V.lv; b.appendChild(l);
  const t=el('span','vt'), a=el('small'), n=el('b'), d=el('i'); a.textContent='🗺️ Le Grand Voyage'; n.textContent=c.ic+' '+c.n; d.textContent=nx?'👉 '+nx.s.t:'🏆 Voyage terminé, bravo !'; t.appendChild(a); t.appendChild(n); t.appendChild(d); b.appendChild(t); if(gi){ const g=el('em','gi'); g.textContent='🎁 '+gi; b.appendChild(g); }
  const u=el('u'), f=el('i'); f.style.width=Math.round(clamp((V.x-voyNeed(V.lv))/(voyNeed(V.lv+1)-voyNeed(V.lv)),0,1)*100)+'%'; u.appendChild(f); b.appendChild(u); b.addEventListener('click',()=>{ sfx('click'); voyOpenMap(); }); p.appendChild(b); }
