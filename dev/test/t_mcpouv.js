// Monde de Blocs : pouvoirs des 6 éléments et ailes de dragon (section 61)
const {T,P,S,ev,frames,check,fin,start}=require('./base.js');
S.sound=false; S.mc.fo={rb:false}; S.mc.mode='survival'; S.mc.cash=30; S.mc.time='day'; S.mc.ab='never'; S.mc.di={g:0}; S.mc.view='short'; S.mc.pw=undefined; S.mc.wg=undefined;
start('mc'); frames(20); const G=()=>T.getG(); let g=G(); g.setMode('survival'); g.closePanel(); g.hp=20;
const rl=(k,v)=>ev(k+'='+v), jump=v=>ev('jumpHeld='+v), down=v=>ev('downHeld='+v), joy=(x,y)=>ev(`joy.x=${x};joy.y=${y}`);
/* un endroit plat et dégagé : grande dalle de pierre en hauteur, loin des monstres marins */
const plat=(cx,cz,y,r)=>{ for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){ g.setB(cx+a,y-1,cz+b,3); for(let h=0;h<14&&y+h<39;h++) if(g.get(cx+a,y+h,cz+b)) g.setB(cx+a,y+h,cz+b,0); } };
const X0=Math.floor(P.x), Z0=Math.floor(P.z), Y0=24; g.spawn=[X0+0.5,Y0,Z0+0.5]; plat(X0,Z0,Y0,16);
const pose=(x,z)=>{ g.wgClose&&g.wgClose(); P.x=X0+0.5+(x||0); P.z=Z0+0.5+(z||0); P.y=Y0; P.vx=P.vy=P.vz=0; P.fall=0; P.yaw=0; P.onGround=true; joy(0,0); jump(false); down(false); g.hp=20; ev('cam.yaw=Math.PI'); frames(3); };
const zomb=(x,z,hp)=>{ const n=g.mobs.length; for(let i=0;i<60&&g.mobs.length===n;i++) g.spawnMob('zombie',4,10); const e=g.mobs[g.mobs.length-1]; Object.assign(e,{x:X0+0.5+x,y:Y0,z:Z0+0.5+z,vx:0,vy:0,vz:0,hp:hp||10,keep:true,kb:0}); return e; };
const vide=()=>{ for(const e of g.mobs) if(e.kind==='zombie') e.dead=true; frames(2); };
pose();

/* 1. cadeau */
check(g.pwSel()===''&&!g.pwHas('feu')&&S.mc.pw.own.length===0,'au départ : aucun pouvoir, bouton cadeau 🎁');
g.pwDown(); check(g.panel==='pouv','toucher 🎁 ouvre la fenêtre des pouvoirs');
const cash=S.mc.cash; g.pwBuy('feu');
check(g.pwHas('feu')&&S.mc.cash===cash&&S.mc.wg.lv===1&&S.mc.wg.on,'premier pouvoir gratuit, avec des ailes de dragon');
check(!g.pwBuy('eau')&&!g.pwHas('eau'),'le deuxième s\'achète (30 pièces ne suffisent pas)'); g.closePanel();
S.mc.cash=1000; for(const k of ['vent','nuage','eau','lave','terre']) g.pwBuy(k); g.closePanel();
check(S.mc.pw.own.length===6&&S.mc.cash===1000-60*3-80*2,'les 6 pouvoirs achetés (reste '+S.mc.cash+' 🪙)');

/* 2. feu */
pose(); vide(); let z=zomb(0,5,10); const c0=S.mc.cash; g.pwChoose('feu'); g.pwE=100; g.pwDown(); check(!!g.pwJet,'feu : le jet part tant que le bouton est appuyé'); frames(20);
check(z.hp<10,'les flammes brûlent le monstre (vie '+z.hp.toFixed(1)+')'); frames(150); g.pwUp();
check(z.dead&&S.mc.cash>=c0+8,'monstre vaincu, pièces gagnées (+'+(S.mc.cash-c0)+')'); check(g.pwE<100,'l\'énergie baisse ('+Math.round(g.pwE)+')'); { const e=g.pwE; frames(120); check(g.pwE>e,'puis remonte toute seule'); }
const vache=g.mobs.find(e=>e.kind==='cow'||e.kind==='pig'); if(vache){ Object.assign(vache,{x:P.x,y:Y0,z:P.z+2.5}); const h=vache.hp; g.pwE=100; g.pwDown(); frames(40); g.pwUp(); check(vache.hp===h&&!vache.dead,'les animaux ne sont pas blessés'); vache.dead=true; frames(2); }
{ g.setB(X0,Y0+1,Z0+5,8); g.setB(X0,Y0+1,Z0+4,7); g.pwE=100; g.pwDown(); frames(60); g.pwUp(); check(g.get(X0,Y0+1,Z0+5)===8&&g.get(X0,Y0+1,Z0+4)===7,'le feu ne casse ni le bois ni les feuilles'); g.setB(X0,Y0+1,Z0+5,0); g.setB(X0,Y0+1,Z0+4,0); }

/* 3. eau */
pose(); vide(); z=zomb(0,4,40); g.pwChoose('eau'); g.pwE=100; g.hp=15; const d0=z.z-P.z; g.pwDown(); frames(70); g.pwUp();
check(z.z-P.z>d0+1,'eau : le monstre est repoussé ('+d0.toFixed(1)+' → '+(z.z-P.z).toFixed(1)+' m)'); check(g.hp>15,'l\'eau soigne un peu ('+g.hp+')'); vide();
{ g.setB(X0,Y0-1,Z0+6,2); g.setB(X0,Y0,Z0+6,56); g.pwE=100; g.pwDown(); frames(90); g.pwUp(); check(g.get(X0,Y0+1,Z0+6)===56,'et fait pousser la canne à sucre'); for(let h=0;h<3;h++) g.setB(X0,Y0+h,Z0+6,0); g.setB(X0,Y0-1,Z0+6,3); }

/* 4. vent */
pose(-2,0); vide(); z=zomb(-2,4,10); g.pwChoose('vent'); g.pwE=100; g.pwDown(); g.pwUp(); check(g.pwT.length===1,'vent : une tornade part'); let mx=0; for(let i=0;i<150;i++){ frames(1); if(!z.dead) mx=Math.max(mx,z.y-Y0); } check(mx>2.5,'elle soulève le monstre ('+mx.toFixed(1)+' m)'); check(z.hp<10||z.dead,'et lui fait mal en le lâchant (vie '+z.hp+')'); frames(200); check(g.pwT.length===0&&!z.tw,'la tornade disparaît'); vide();
pose(); S.mc.wg.on=false; g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); { let m=0; for(let i=0;i<110;i++){ const t=g.pwT[0]; if(t&&i>25&&P.onGround){ P.x=t.x; P.z=t.z; } frames(1); m=Math.max(m,P.y-Y0); } check(m>3.5,'entrer dans la tornade propulse très haut ('+m.toFixed(1)+' m)'); } S.mc.wg.on=true; frames(120);

/* 5. nuages */
pose(0,14); P.yaw=0; g.pwChoose('nuage'); g.pwE=100; g.pwCd=0; { for(let a=-16;a<=16;a++) for(let b=17;b<=30;b++) for(let h=0;h<12;h++) if(g.get(X0+a,Y0-1+h,Z0+b)) g.setB(X0+a,Y0-1+h,Z0+b,0); } frames(2);
g.pwDown(); g.pwUp(); frames(80); const nb=g.pwB.filter(b=>b.k==='nuage'&&b.sol).length; check(nb>=4,'nuages : un pont se forme au-dessus du vide ('+nb+' nuages)'); joy(0,1); ev('cam.yaw=Math.PI'); let ymin=99; for(let i=0;i<110;i++){ frames(1); ymin=Math.min(ymin,P.y); } joy(0,0); check(P.z>Z0+19&&ymin>Y0-0.3,'on marche dessus sans tomber (z +'+(P.z-Z0).toFixed(1)+', y mini '+(ymin-Y0).toFixed(2)+')'); check(g.changes&&g.get(Math.floor(P.x),Y0-1,Math.floor(P.z))===0,'les nuages ne sont pas écrits dans le monde');
pose(); g.pwB.forEach(b=>{ b.life=0; }); frames(3); check(g.pwB.length===0,'les nuages disparaissent'); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); frames(60); { const t=g.pwB.filter(b=>b.k==='nuage').map(b=>b.top-Y0); check(t.length>=5&&t[0]===1&&t[1]===2,'sur le plat : un escalier vers le ciel ('+t.join(', ')+')'); } joy(0,1); { let m=0; for(let i=0;i<200;i++){ frames(1); m=Math.max(m,P.y-Y0); } joy(0,0); check(m>=4,'on le monte en marchant ('+m.toFixed(1)+' m)'); }
pose(); g.pwB.forEach(b=>{ b.life=0; }); S.mc.wg.on=false; frames(3); P.y=Y0+11; P.onGround=false; P.vy=-9; frames(6); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); g.hp=20; frames(40); check(P.onGround&&P.y>Y0+5&&g.hp===20,'en tombant : un coussin de nuage nous rattrape (y +'+(P.y-Y0).toFixed(1)+', vie '+g.hp+')');
P.y=Y0+10; P.vy=0; g.pwB.forEach(b=>{ b.life=0; }); frames(1); P.onGround=false; g.hp=20; { let i=0; while(!P.onGround&&i++<200) frames(1); } check(g.hp<20,'sans ailes ni nuage, une grande chute fait mal (vie '+g.hp+')'); S.mc.wg.on=true;

/* 6. lave */
pose(); vide(); z=zomb(0,4,12); g.pwChoose('lave'); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); frames(60); check(g.pwB.some(b=>b.k==='lave'),'lave : le sol s\'ouvre'); check(z.hp<8||z.dead,'elle touche le monstre (vie '+z.hp.toFixed(1)+')'); check(g.get(X0,Y0-1,Z0+4)===3,'le sol reste comme avant'); vide();
{ g.pwChoose('eau'); g.pwDown(); frames(30); g.pwUp(); check(g.pwB.some(b=>b.k==='pierre'),'de l\'eau sur la lave : elle devient de la pierre'); g.pwB.forEach(b=>{ b.life=0; }); frames(2); }
{ for(let a=-3;a<=3;a++) for(let b=2;b<=14;b++) g.setB(X0+a,Y0-1,Z0+b,10); pose(0,0); P.yaw=0; g.pwChoose('lave'); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); frames(60); const p=g.pwB.filter(b=>b.k==='pierre'&&b.sol); check(p.length>=3&&p[0].y1===Y0,'sur l\'eau : un pont de pierre ('+p.length+' pierres)'); g.pwB.forEach(b=>{ b.life=0; }); for(let a=-3;a<=3;a++) for(let b=2;b<=14;b++) g.setB(X0+a,Y0-1,Z0+b,3); frames(3); }

/* 7. terre */
pose(); vide(); g.pwChoose('terre'); g.pwE=100; g.pwCd=0; P.yaw=0; g.pwDown(); g.pwUp(); frames(40); { const m=g.pwB.filter(b=>b.k==='terre'&&b.sol); check(m.length>=5,'terre : un mur sort du sol ('+m.length+' colonnes)'); joy(0,1); frames(60); joy(0,0); check(P.z<Z0+3,'on ne le traverse pas (z +'+(P.z-Z0).toFixed(1)+')'); z=zomb(0,6,10); z.z=Z0+6; frames(60); check(z.z>Z0+3||Math.abs(z.x-P.x)>2,'le monstre est arrêté par le mur'); vide(); g.pwB.forEach(b=>{ b.life=0; }); frames(3); check(g.get(X0,Y0,Z0+2)===0&&g.get(X0,Y0,Z0+3)===0,'le mur ne reste pas dans le monde'); }
pose(); z=zomb(3,0,20); P.y=Y0+9; P.onGround=false; P.vy=0; frames(2); z.x=P.x+3; z.z=P.z; g.pwE=100; g.pwCd=0; g.hp=20; g.pwDown(); g.pwUp(); check(!!g.pwSlam,'terre en l\'air : grand plongeon'); { let i=0; while(g.pwSlam&&i++<120) frames(1); } frames(2); check(g.hp===20&&z.hp<20,'choc au sol : le monstre est secoué (vie '+z.hp+'), pas nous ('+g.hp+')'); vide();

/* 8. étoiles */
{ S.mc.pw.x.vent=19; pose(); g.pwChoose('vent'); g.pwE=100; g.pwCd=0; g.pwDown(); g.pwUp(); check(ev("pwLv('vent')")===2,'à 20 utilisations : 2 étoiles'); frames(300); }

/* 9. ailes de dragon */
pose(); vide(); g.wg.e=1; jump(true); let m9=0; for(let i=0;i<200;i++){ frames(1); m9=Math.max(m9,P.y-Y0); } check(g.wg.op&&m9>9,'ailes : garder ▲ fait décoller ('+m9.toFixed(1)+' m)'); check(!P.fly,'ce n\'est pas le vol du mode créatif'); jump(false); joy(0,1); frames(30); { const y=P.y, z1=P.z, t=60; frames(t); const vz=(P.z-z1)/(t/60), vy=(P.y-y)/(t/60); check(vz>9&&vy<0&&vy>-3,'lâcher : on plane vite et doucement ('+vz.toFixed(1)+' m/s, '+vy.toFixed(1)+' m/s vers le bas)'); }
joy(0,0); P.x=X0+0.5; P.z=Z0+0.5; down(true); frames(20); check(P.vy<-7,'▼ : on pique ('+P.vy.toFixed(1)+')'); g.hp=20; { let i=0; while(!P.onGround&&i++<400) frames(1); } frames(3); down(false); check(!g.wg.op&&g.hp===20,'atterrissage : ailes repliées, aucun mal'); check(P.fall===0||P.fall===undefined,'la marche normale revient');
P.y=Y0+13; P.vy=0; P.onGround=false; { let i=0, o=false; while(!P.onGround&&i++<900){ frames(1); o=o||g.wg.op; } frames(3); check(o&&g.hp===20,'grande chute : elles s\'ouvrent toutes seules (vie '+g.hp+')'); }
g.wg.e=0.1; g.wg.tired=false; jump(true); frames(110); check(g.wg.tired||g.wg.e<0.3,'sans endurance, on ne monte plus (énergie '+g.wg.e.toFixed(2)+')'); jump(false); { let i=0; while(!P.onGround&&i++<900) frames(1); } frames(120); check(g.wg.e>0.9,'au sol, elles se reposent ('+g.wg.e.toFixed(2)+')');
check((S.mc.wg.m||0)>5,'distance volée comptée ('+S.mc.wg.m+' m)'); S.mc.cash=500; check(g.wgBuy(2)&&g.wgLv()===2&&S.mc.cash===380,'ailes d\'orage achetées (120 🪙)');

/* 10. en vol : pouvoirs, véhicule, sauvegarde */
pose(); jump(true); frames(90); g.pwChoose('feu'); g.pwE=100; g.pwDown(); frames(20); check(!!g.pwJet&&g.wg.op,'on peut cracher du feu en volant'); g.pwUp(); jump(false);
g.addVehicle('car','#ff0000',P.x,Y0,P.z,0); g.enterVehicle(g.vehicles[g.vehicles.length-1]); frames(5); check(!g.wg.op&&!P.fall,'monter en voiture replie les ailes'); g.pwDown(); check(!g.pwJet,'pas de pouvoir au volant'); g.exitVehicle(true); frames(5);
g.setMode('creative'); g.setFly(true); frames(20); check(P.fly&&!g.wg.op,'en créatif, le vol ✈️ marche comme avant'); g.setFly(false); g.setMode('survival'); { let i=0; while(!P.onGround&&i++<900) frames(1); }
g.pwChoose('terre'); g.pwE=100; g.pwCd=0; pose(); g.pwDown(); g.pwUp(); frames(30); g.saveMC(); { const {lsData}=require('./base.js'), k=[...lsData.keys()].find(k=>/mc/.test(k)), w=JSON.parse(lsData.get(k)); let ok=true; for(let i=0;i<w.ch2.length;i+=4) if(w.ch2[i+1]>=Y0&&w.ch2[i+1]<Y0+4&&w.ch2[i+3]&&Math.abs(w.ch2[i]-X0)<8&&Math.abs(w.ch2[i+2]-Z0-3)<2) ok=false; check(ok,'le mur de terre n\'est pas dans la sauvegarde'); }
const pw=JSON.stringify(S.mc.pw); ev('exitGame()'); check(!P.fall&&JSON.stringify(S.mc.pw)===pw,'quitter le jeu : tout est rangé');
start('mc'); frames(10); g=G(); check(g.pwB.length===0&&g.pwHas('lave')&&g.wgLv()>=2,'en revenant : pouvoirs et ailes toujours là'); 
/* 11. au hasard : pouvoirs, ailes, fenêtres, véhicules, lune, vaisseau… rien ne casse */
{ const cons=ev('console'), w0=cons.warn; let warn=0, der=''; cons.warn=(...a)=>{ warn++; der=a.map(x=>x&&x.stack||x).join(' ').slice(0,300); };
  S.mc.ab='often'; S.mc.time='night'; const R=n=>Math.floor(Math.random()*n), K=['feu','vent','nuage','eau','lave','terre']; let nb=0, boss=0;
  for(let i=0;i<700&&!warn;i++){ if(!T.getG()) break; const a=R(26); g.hp=20; g.pwE=100;
    if(a<9){ g.pwChoose(K[R(6)]); g.pwCd=0; g.pwDown(); nb++; } else if(a<11) g.pwUp(); else if(a<15) jump(R(3)>0); else if(a<16) down(R(2)>0); else if(a<19) joy(R(3)-1,R(3)-1); else if(a===19){ g.openPanel(['pouv','inv','shop','settings','missions'][R(5)]); frames(2); g.closePanel(); }
    else if(a===20) g.setMode(R(2)?'creative':'survival'); else if(a===21&&!g.ride&&!g.ship){ g.addVehicle('car','#ff0000',P.x,P.y,P.z,0); g.enterVehicle(g.vehicles[g.vehicles.length-1]); } else if(a===22&&g.ride) g.exitVehicle(true); else if(a===23&&i>150&&!g.ride&&!g.ship&&!boss&&g.mode==='survival'){ boss=1; g.glouStart&&g.glouStart(); }
    else if(a===24&&i>300&&!g.ship&&!g.ride&&!g.dim&&!g.boss&&R(3)===0){ g.enterPlanet('moon'); } else if(a===25&&g.dim&&g.dim!=='earth'&&R(3)===0) g.leavePlanet&&g.leavePlanet();
    g.closePanel&&g.panel&&g.closePanel(); frames(6+R(12)); if(![P.x,P.y,P.z,P.vx,P.vy,P.vz,P.fall||0].every(Number.isFinite)){ warn++; der='position '+[P.x,P.y,P.z,P.vx,P.vy,P.vz,P.fall]; } }
  cons.warn=w0; check(!warn,'au hasard : '+nb+' pouvoirs lancés en vol, en voiture, sur la Lune… sans erreur '+der); check(g.pwB.length<=90,'jamais plus de 90 objets à la fois ('+g.pwB.length+')'); jump(false); down(false); joy(0,0); }
ev('exitGame()');
fin();
