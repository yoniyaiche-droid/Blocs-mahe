// Monde de Blocs : 6 pouvoirs de plus, grimper aux murs, costumes et Soleil (section 62)
const {T,P,S,ev,frames,check,fin,start}=require('./base.js');
S.sound=false; S.mc.fo={rb:false}; S.mc.mode='survival'; S.mc.cash=5000; S.mc.time='day'; S.mc.ab='never'; S.mc.di={g:0}; S.mc.view='short'; S.mc.pw=undefined; S.mc.wg=undefined; S.mc.cs=undefined;
start('mc'); frames(20); const G=()=>T.getG(); let g=G(); g.setMode('survival'); g.closePanel(); g.hp=20;
const jump=v=>ev('jumpHeld='+v), down=v=>ev('downHeld='+v), joy=(x,y)=>ev(`joy.x=${x};joy.y=${y}`);
const plat=(cx,cz,y,r)=>{ for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){ g.setB(cx+a,y-1,cz+b,3); for(let h=0;h<18&&y+h<39;h++) if(g.get(cx+a,y+h,cz+b)) g.setB(cx+a,y+h,cz+b,0); } };
const X0=Math.floor(P.x), Z0=Math.floor(P.z), Y0=20; g.spawn=[X0+0.5,Y0,Z0+0.5]; plat(X0,Z0,Y0,16);
/* caméra à π : pousser le joystick vers le haut fait avancer vers +z */
const pose=(x,z)=>{ g.wgClose&&g.wgClose(); g.clOff&&g.clOff(); P.x=X0+0.5+(x||0); P.z=Z0+0.5+(z||0); P.y=Y0; P.vx=P.vy=P.vz=0; P.fall=0; P.knock=0; P.yaw=0; P.onGround=true; joy(0,0); jump(false); down(false); g.hp=20; ev('cam.yaw=Math.PI'); frames(3); };
const zomb=(x,z,hp)=>{ const n=g.mobs.length; for(let i=0;i<60&&g.mobs.length===n;i++) g.spawnMob('zombie',4,10); const e=g.mobs[g.mobs.length-1]; Object.assign(e,{x:X0+0.5+x,y:Y0,z:Z0+0.5+z,vx:0,vy:0,vz:0,hp:hp||10,keep:true,kb:0}); return e; };
const vide=()=>{ for(const e of g.mobs) if(e.kind==='zombie') e.dead=true; frames(2); };
const tap=k=>{ g.pwChoose(k); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); };
const tenir=(k,n)=>{ g.pwChoose(k); g.pwE=100; g.pwDown(); for(let i=0;i<n;i++){ g.pwE=Math.max(g.pwE,50); frames(1); } g.pwUp(); };
pose();
for(const k of ['feu','eau','vent','nuage','lave','terre','toxique','glace','foudre','plante','soleil','espace']){ g.pwBuy(k); g.closePanel(); }
check(S.mc.pw.own.length===12,'12 pouvoirs achetés'); S.mc.wg.on=false; frames(3);

/* toxique */
pose(); vide(); let z=zomb(0,4,12); tenir('toxique',50); check(g.pwZ.length>0&&z.hp<12,'on crache des nuages toxiques ('+g.pwZ.length+' nuages, vie du monstre '+z.hp.toFixed(1)+')'); check(z.sick>g.time,'le monstre est malade (il ralentit)');
{ const h=z.hp; frames(60); check(z.hp<h||z.dead,'le nuage reste et continue d\'agir'); check(g.hp===20,'le nuage ne fait rien au joueur'); }
{ const v=g.mobs.find(e=>e.kind==='cow'||e.kind==='pig'); if(v){ const q=g.pwZ[0]; Object.assign(v,{x:q.x,y:Y0,z:q.z}); const h=v.hp; frames(60); check(v.hp===h&&!v.dead,'les animaux ne sont pas blessés'); v.dead=true; frames(2); } }
pose(); vide(); g.pwZ=[]; tenir('toxique',40); { const n=g.pwZ.length; z=zomb(0,4,30); tenir('feu',20); check(n>0&&g.pwZ.length<n&&z.hp<24,'du feu dessus : boum vert ('+z.hp.toFixed(1)+' / 30)'); }
pose(); vide(); g.pwZ=[]; tenir('toxique',40); { const n=g.pwZ.length; tenir('eau',20); check(g.pwZ.length<n,'l\'eau nettoie le nuage'); }
pose(); vide(); g.pwZ=[]; tenir('toxique',40); tap('vent'); frames(50); check(g.pwT.some(t=>t.el==='toxique'),'une tornade qui passe dedans devient toxique'); frames(420); check(g.pwZ.length===0,'les nuages finissent par partir');

/* glace */
pose(); vide(); z=zomb(0,4,40); tenir('glace',70); check(z.ice>g.time&&!!z.icm,'glace : le monstre est gelé'); { const x=z.x, zz=z.z; g.hp=20; frames(50); check(Math.hypot(z.x-x,z.z-zz)<0.1&&g.hp===20,'il ne bouge plus et n\'attaque plus'); }
{ const h=z.hp; tap('foudre'); frames(10); check(z.hp<h-8&&!(z.ice>g.time),'un gros coup brise la glace ('+h.toFixed(1)+' → '+z.hp.toFixed(1)+')'); }
vide(); z=zomb(0,4,60); tenir('glace',70); frames(330); check(!z.icm,'la glace fond toute seule');
pose(0,0); vide(); for(let a=-3;a<=3;a++) for(let b=2;b<=12;b++){ g.setB(X0+a,Y0-1,Z0+b,10); g.setB(X0+a,Y0-2,Z0+b,3); } frames(3); tenir('glace',30); { const n=g.pwB.filter(b=>b.gl).length; check(n>=2,'l\'eau devient un chemin de glace ('+n+' plaques)'); P.z=Z0+0.5+3; P.y=Y0+0.3; P.vy=0; frames(30); check(P.y>Y0-0.4&&!g.inWater,'on marche dessus (y '+(P.y-Y0).toFixed(2)+')'); }
g.pwFlush(); plat(X0,Z0,Y0,14);

/* foudre */
pose(); vide(); z=zomb(0,5,20); const z2=zomb(2,8,20); tap('foudre'); check(z.hp<16&&z2.hp<17,'foudre : touche le monstre puis saute au suivant ('+z.hp+', '+z2.hp.toFixed(1)+')'); check(g.pwCx.length>0,'on voit l\'éclair'); frames(60); check(g.pwCx.length===0,'puis il disparaît');
vide(); z=zomb(0,5,40); tenir('eau',12); { const h=z.hp; tap('foudre'); check(h-z.hp>9,'mouillé : éclair bien plus fort (−'+(h-z.hp).toFixed(1)+')'); }
/* nature */
pose(); vide(); z=zomb(0,4,40); tap('plante'); frames(40); check(z.root>g.time&&z.hp<38,'nature : les lianes attrapent le monstre'); { const x=z.x, q=z.z; g.hp=20; frames(40); check(Math.hypot(z.x-x,z.z-q)<0.2,'il est coincé'); }
vide(); pose(); P.y=Y0+6; P.onGround=false; P.vy=0; tap('plante'); { check(g.pwB.some(b=>b.k==='champi'),'en l\'air : un champignon géant pousse'); let m=0, hit=false; for(let i=0;i<200;i++){ const v=P.vy; frames(1); if(v<0&&P.vy>10) hit=true; if(hit) m=Math.max(m,P.y-Y0); } check(hit&&m>5,'il fait rebondir ('+m.toFixed(1)+' m)'); check(g.hp===20,'sans se faire mal'); }
/* soleil et espace */
g.pwFlush(); pose(); vide(); z=zomb(0,7,30); tenir('soleil',50); check(z.hp<24&&z.stun>g.time-0.2,'soleil : le rayon éblouit et blesse ('+z.hp.toFixed(1)+')');
vide(); pose(); z=zomb(2,6,40); const z3=zomb(-2,6,40); tap('espace'); frames(40); check(Math.hypot(z.x-z3.x,z.z-z3.z)<3.5,'espace : le trou noir attire les monstres ('+Math.hypot(z.x-z3.x,z.z-z3.z).toFixed(1)+' m entre eux)'); check(g.grav<0.6,'et le joueur est tout léger'); { let m=0; for(let i=0;i<160;i++){ frames(1); m=Math.max(m,z.y-Y0); } check(m>2&&z.hp<34,'puis il les recrache ('+m.toFixed(1)+' m, vie '+z.hp.toFixed(1)+')'); } check(g.pwCx.length===0,'le trou noir se referme');
vide(); frames(300);

/* ---------------- grimper ---------------- */
for(let a=-4;a<=4;a++) for(let b=6;b<16;b++) for(let h=0;h<12;h++) g.setB(X0+a,Y0+h,Z0+b,3); frames(3);
pose(0,3); joy(0,1); frames(60); check(!g.clb.on&&P.y<Y0+2,'marcher contre un mur ne fait pas grimper'); jump(true); frames(8); jump(false); frames(40); check(g.clb.on,'sauter contre le mur : on s\'accroche'); { const y=P.y; frames(60); check(P.y>y+2.5,'pousser vers le mur : on monte ('+(P.y-Y0).toFixed(1)+' m)'); }
joy(0,0); { const y=P.y; frames(60); check(g.clb.on&&Math.abs(P.y-y)<0.1,'lâcher : on reste accroché'); } joy(1,0.05); { const x=P.x; frames(30); check(Math.abs(P.x-x)>0.5&&g.clb.on,'on glisse sur le côté ('+Math.abs(P.x-x).toFixed(1)+' m)'); }
joy(0,-1); { const y=P.y; frames(30); check(P.y<y-1.5,'tirer en arrière : on descend'); } joy(0,1); for(let i=0;i<300&&!(P.onGround&&P.y>Y0+11);i++) frames(1); joy(0,0); frames(20); check(P.y>=Y0+11.9&&!g.clb.on&&P.onGround,'arrivé en haut, on se hisse dessus (y '+(P.y-Y0).toFixed(1)+')'); check(g.hp===20&&(S.mc.cs.m||0)>=8,'mètres comptés : '+S.mc.cs.m);
pose(0,3); joy(0,1); jump(true); frames(150); check(P.y>Y0+4,'▲ gardé appuyé : on monte aussi'); jump(false); joy(0,-1); frames(4); jump(true); frames(20); check(!g.clb.on&&P.z<Z0+4.6,'en arrière + ▲ : saut depuis le mur (z '+(P.z-Z0).toFixed(1)+')'); jump(false); joy(0,0); frames(80);
S.mc.wg.on=true; pose(0,4.2); frames(5); joy(0,1); jump(true); frames(60); check(g.clb.on&&!g.wg.op,'avec les ailes aussi, le mur d\'abord'); jump(false); joy(0,0); S.mc.wg.on=false;
S.mc.cs.cl=false; pose(0,3); joy(0,1); jump(true); frames(60); check(!g.clb.on,'réglage : grimper désactivé'); jump(false); joy(0,0); S.mc.cs.cl=true; frames(60);
g.setB(X0+3,Y0,Z0,3); pose(3,-2); joy(0,1); { let on=false; for(let i=0;i<60;i++){ if(i===10) jump(true); if(i===16) jump(false); frames(1); if(g.clb.on) on=true; } check(!on,'une petite marche d\'un bloc : pas d\'escalade'); } joy(0,0); g.setB(X0+3,Y0,Z0,0);

/* ---------------- costumes ---------------- */
pose(); const PA=()=>T.getPA?T.getPA():ev('PA'); S.mc.cs.own=[]; const c0=S.mc.cash; g.cosBuy('gecko'); check(S.mc.cash===c0&&PA().cst&&PA().cst.k==='gecko','premier costume offert, tout de suite porté'); check(PA().torso.visible===false,'il remplace les habits');
{ pose(0,3); joy(0,1); jump(true); frames(20); jump(false); frames(10); const y=P.y; frames(30); const v=(P.y-y)*2; joy(0,0); check(v>5,'gecko : grimpe plus vite ('+v.toFixed(1)+' m/s)'); }
let paye=0; for(const k of ['heros','ninja','chevalier','robot','astro','dino','chimiste','yeti','requin','licorne']){ const c1=S.mc.cash; g.cosBuy(k); paye+=c1-S.mc.cash; frames(3); if(PA().cst.k!==k) check(false,k+' pas porté'); } check(S.mc.cs.own.length===11&&paye===750,'10 autres costumes achetés ('+paye+' 🪙)');
pose(); g.cosWear('chevalier'); if(S.mc.cs.on!=='chevalier') g.cosWear('chevalier'); g.hp=20; g.hurt(4); check(g.hp===18,'chevalier : moitié moins de dégâts'); const j0=g.jumpV; g.cosWear('licorne'); check(g.jumpV>j0,'licorne : saute plus haut'); g.cosWear('astro'); check(g.grav<0.6,'astronaute : gravité légère');
{ const a=g.speedMul(); g.cosWear('ninja'); check(g.speedMul()>a,'ninja : plus rapide'); } g.cosWear('ninja'); check(!PA().cst&&PA().torso.visible,'enlever le costume rend les habits');
g.openPanel('cost'); frames(2); g.openPanel('plus'); frames(2); g.openPanel('pouv'); frames(2); g.openPanel('inv'); g.closePanel(); check(true,'les onglets s\'ouvrent');
{ g.cosWear('dino'); frames(2); const s=g.netState(); check(((s[5]>>11)&15)===8,'le costume est envoyé en ligne'); g.cosWear('dino'); }

/* ---------------- Soleil ---------------- */
pose(); check(!S.mc.cs.own.includes('solaire'),'pas encore de combinaison solaire'); check(g.goSun()===true&&g.dim==='sun','départ vers le Soleil'); frames(30); check(S.mc.cs.own.includes('solaire')&&PA().cst.k==='solaire','combinaison offerte et portée'); check(P.y>5&&P.y<40&&g.hp===20,'on marche dessus (y '+P.y.toFixed(1)+')');
{ const ids=new Set(); for(let x=-60;x<60;x++) for(let zz=-60;zz<60;zz++){ const t=g.colTop(x,zz); ids.add(g.get(x,t-1,zz)); } check([57,58,59,53].every(i=>ids.has(i)),'surface : plasma, croûte, cristaux, magma ('+[...ids].sort((a,b)=>a-b).join(' ')+')'); }
check(g.sunO&&g.sunO.sh.length>0,'des éclats de soleil à trouver'); for(let i=0;i<5;i++){ const q=g.sunO.sh[0]; P.x=q.x; P.z=q.z; P.y=g.colTop(Math.floor(q.x),Math.floor(q.z))+0.1; P.vx=P.vy=P.vz=0; g.sunO.t=0; frames(3); P.y=g.colTop(Math.floor(q.x),Math.floor(q.z))+0.1; frames(12); } check(S.mc.cs.sun.length>=5,'éclats ramassés ('+S.mc.cs.sun.length+')');
S.mc.pw.own=S.mc.pw.own.filter(k=>k!=='soleil'); S.mc.cs.sun=S.mc.cs.sun.slice(0,4); g.sunGet({k:'99,99',x:P.x,y:P.y,z:P.z}); check(S.mc.pw.own.includes('soleil'),'5 éclats : pouvoir du Soleil gagné'); S.mc.cs.sun=Array.from({length:11},(_,i)=>i+',7'); g.sunGet({k:'98,99',x:P.x,y:P.y,z:P.z}); check(S.mc.wg.c===3&&S.mc.wg.lv>0&&!S.mc.wg.on,'12 éclats : ailes de phénix, sans les remettre de force'); S.mc.wg.on=false; frames(4);
{ let q=null; for(let r=0;r<12&&!q;r++){ P.x=30*r+15; P.z=15; P.y=g.colTop(Math.floor(P.x),15)+0.2; g.sunO.t=0; frames(4); q=g.sunO&&g.sunO.gy[0]; } check(!!q,'il y a des geysers'); if(q){ let m=0; for(let i=0;i<560;i++){ if(P.onGround){ P.x=q.x+0.5; P.z=q.z+0.5; P.y=g.colTop(q.x,q.z)+0.02; } frames(1); m=Math.max(m,P.y-q.y); } check(m>6,'l\'éruption lance très haut ('+m.toFixed(1)+' m)'); check(g.hp===20,'sans se faire mal'); } }
{ const f=g.sunO.fl[0], c=S.mc.cash; f.got=0; f.x=P.x; f.z=P.z; f.y=P.y; frames(2); check(S.mc.cash>=c+2,'câlin à une flammèche : +2 🪙'); }
check(!g.isNight(),'il ne fait jamais nuit sur le Soleil'); g.saveMC(); { const d=JSON.parse(ev("localStorage.getItem(MCKEY)")); check(d.dim==='sun','sauvegarde : on est sur le Soleil'); }
g.leavePlanet(true); frames(5); check(g.dim==='earth'&&!g.sunO&&!PA().cst,'retour sur Terre, habits normaux'); check(g.sunB.visible!==false,'le Soleil est de nouveau dans le ciel');

/* ---------------- 600 gestes au hasard ---------------- */
{ let bad=0; const K=['toxique','glace','foudre','plante','soleil','espace','feu','vent','eau']; pose(0,3); const R=Math.random; for(let i=0;i<600;i++){ const r=R(); try{ if(r<0.2) tap(K[Math.floor(R()*K.length)]); else if(r<0.3){ g.pwChoose(K[Math.floor(R()*K.length)]); g.pwE=100; g.pwDown(); } else if(r<0.4) g.pwUp(); else if(r<0.55) joy(R()*2-1,R()*2-1); else if(r<0.65) jump(R()<0.5); else if(r<0.7) down(R()<0.5); else if(r<0.75) g.cosWear(Object.keys(ev('CS'))[Math.floor(R()*12)]); else if(r<0.78) zomb(R()*8-4,R()*8-4,10); else if(r<0.79) g.goSun(); else if(r<0.8) g.leavePlanet(true); else if(r<0.81) S.mc.wg.on=!S.mc.wg.on; frames(4); }catch(e){ bad++; console.log(e.stack.slice(0,300)); } if(![P.x,P.y,P.z,P.vx,P.vy,P.vz].every(Number.isFinite)) bad++; } check(!bad,'600 gestes au hasard sans erreur'); g.pwUp(); }
fin();
