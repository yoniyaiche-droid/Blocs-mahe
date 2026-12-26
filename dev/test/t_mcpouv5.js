// Monde de Blocs : méga coup et Biscoto (section 65)
const {T,P,S,ev,frames,check,fin,start}=require('./base.js');
S.sound=false; S.mc.mode='survival'; S.mc.cash=5000; S.mc.time='day'; S.mc.ab='never'; S.mc.view='short'; S.mc.pw=undefined; S.mc.wg=undefined; S.mc.cs=undefined; S.mc.an=undefined; S.mc.fo=undefined;
start('mc'); frames(20); const G=()=>T.getG(); let g=G(); g.setMode('survival'); g.closePanel(); g.hp=20;
const jump=v=>ev('jumpHeld='+v), down=v=>ev('downHeld='+v), joy=(x,y)=>ev(`joy.x=${x};joy.y=${y}`), PA=()=>ev('PA'), f1=v=>v.toFixed(1);
const plat=(cx,cz,y,r)=>{ for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){ g.setB(cx+a,y-1,cz+b,3); for(let h=0;h<18&&y+h<39;h++) if(g.get(cx+a,y+h,cz+b)) g.setB(cx+a,y+h,cz+b,0); } };
const X0=Math.floor(P.x), Z0=Math.floor(P.z), Y0=20; g.spawn=[X0+0.5,Y0,Z0+0.5]; plat(X0,Z0,Y0,18);
const pose=(x,z)=>{ g.wgClose&&g.wgClose(); g.clOff&&g.clOff(); g.pwUp(); P.x=X0+0.5+(x||0); P.z=Z0+0.5+(z||0); P.y=Y0; P.vx=P.vy=P.vz=0; P.fall=0; P.knock=0; P.yaw=0; P.onGround=true; P.inv=0; joy(0,0); jump(false); down(false); g.hp=20; g.pwE=100; g.pwCd=0; g.anCd=0; g.preVy=0; ev('cam.yaw=Math.PI'); frames(3); };
const bete=(k,x,z,hp)=>{ const n=g.mobs.length; for(let i=0;i<90&&g.mobs.length===n;i++) k==='zombie'?g.spawnMob(k,4,10):g.amiNew(k); const e=g.mobs[g.mobs.length-1]; if(!e) return {kind:k,dead:true}; Object.assign(e,{x:X0+0.5+x,y:Y0,z:Z0+0.5+z,vx:0,vy:0,vz:0,hp:hp||10,keep:true,kb:0}); return e; };
const vide=()=>{ for(const e of g.mobs) if(e.kind!=='villager') e.dead=true; frames(2); };
const eau=(on,p)=>{ for(let a=-10;a<=10;a++) for(let b=-10;b<=10;b++) for(let h=1;h<=(p||6);h++) g.setB(X0+a,Y0-h,Z0+b,on?10:3); frames(2); };

pose(); g.pwBuy('feu'); g.closePanel(); frames(5); S.mc.wg.on=false; check(S.mc.pw.own.includes('poing'),'le méga coup est offert avec le premier pouvoir');
const charge=n=>{ g.pwE=100; g.pwCd=0; g.pwDown(); frames(n); };

/* ---------------- Biscoto ---------------- */
g.heGo('biscoto'); frames(3); check(PA().cst&&PA().cst.k==='biscoto'&&S.mc.pw.sel==='poing'&&!S.mc.cs.own.length,'touche 💪 : costume gratuit et méga coup choisi'); g.heGo('mygalo'); frames(3); check(PA().cst.k==='mygalo'&&S.mc.pw.sel==='toile','de Biscoto à Mygalo : les toiles'); g.heGo('mygalo'); frames(3); check(!PA().cst&&S.mc.pw.sel==='feu','redevenu soi : l\'ancien pouvoir revient'); frames(60);
{ const s=g.netState(); g.heGo('biscoto'); frames(3); const f=g.netState()[5], k=ev('CSK')[((f>>11)&15)+((f>>15)&3)*16-1]; check(k==='biscoto','les copains voient Biscoto ('+k+')'); g.heGo('biscoto'); frames(80); }

/* ---------------- charge et coup ---------------- */
{ pose(); vide(); g.pwChoose('poing'); let z=bete('zombie',0,3,60); charge(4); check(!!g.pg&&PA().pgc>0,'garder appuyé : le bras se charge'); g.pwUp(); frames(2); const h1=z.hp; check(h1<60&&h1>40&&!z.dead,'petit appui : petit coup ('+f1(60-h1)+')'); check(PA().pgc===0&&!g.pg&&g.pgF.some(f=>f.on),'le gant part'); frames(60); check(!g.pgF.some(f=>f.on)&&PA()._pg===0,'le gant et le bras reprennent leur taille');
  pose(); vide(); z=bete('zombie',0,5,200); const d=bete('zombie',0,-6,60); const v=S.mc.fo.pg|0; charge(90); check(g.pg.q===1,'chargé à fond'); g.pwUp(); frames(25); const y=z.y; check(y>Y0+3&&!z.dead,'gros coup : le monstre monte dans le ciel (+'+f1(y-Y0)+' m)'); frames(60); check(z.dead&&(S.mc.fo.pg|0)===v+1,'puis il éclate en étoiles, et ça compte'); check(d.hp===60,'celui de derrière n\'a rien'); vide(); }
{ pose(); vide(); const c=bete('cow',0,2.5,10), b0=[]; for(let h=0;h<3;h++) g.setB(X0,Y0+h,Z0+4,4); charge(90); g.pwUp(); frames(60); check(!c.dead&&c.hp===10,'les animaux n\'ont jamais mal'); check([0,1,2].every(h=>g.get(X0,Y0+h,Z0+4)===4),'les constructions restent debout'); for(let h=0;h<3;h++) g.setB(X0,Y0+h,Z0+4,0); vide(); }
{ pose(); g.pwE=9; g.pwCd=0; g.pwDown(); frames(12); const q=g.pg?g.pg.q:0; g.pwUp(); check(q<0.35&&g.pwE>=0&&g.pwE<4,'peu d\'énergie : petite charge ('+q.toFixed(2)+')'); g.pwE=3; g.pwCd=0; g.pwDown(); check(!g.pg,'plus d\'énergie : rien'); g.pwUp(); }
{ const R=k=>{ S.mc.cs.on=k; pose(); vide(); const z=bete('zombie',0,12.5,200); z.root=z.stun=g.time+99; g.pwChoose('poing'); charge(100); const t=g.pg.q; g.pwUp(); frames(70); const r=z.dead; vide(); return r; }; const a=R(''), b=R('biscoto'); check(b&&!a,'Biscoto touche plus loin ('+a+' → '+b+')'); pose(); let n=0; g.pwE=100; g.pwCd=0; g.pwDown(); while(g.pg&&g.pg.q<1&&n++<200) frames(1); g.pwUp(); S.mc.cs.on=''; frames(30); pose(); let m=0; g.pwE=100; g.pwCd=0; g.pwDown(); while(g.pg&&g.pg.q<1&&m++<200) frames(1); g.pwUp(); check(n<m*0.75,'et il se charge plus vite ('+n+' images au lieu de '+m+')'); }
{ pose(); g.pwE=100; g.pwCd=0; g.pwDown(); frames(20); g.openPanel('pouv'); frames(3); check(!g.pg&&PA().pgc===0,'ouvrir une fenêtre annule la charge'); g.closePanel(); g.pwUp(); g.pwDown(); frames(10); g.pwChoose('feu'); frames(2); check(!g.pg,'changer de pouvoir aussi'); g.pwUp(); g.pwChoose('poing'); }
{ const HFO=ev('HFO'), HNB=ev('HNB'); check(HNB[5]===HFO.length&&HFO.length<=16&&HFO[HFO.length-1].pg===1,'super-force « Méga coup » dans l\'atelier'); S.mc.cs.mh=ev('heroE')([0,1,0,0,0,HFO.length-1]); g.cosWear('perso'); frames(3); check(!!g.cosP().pg&&S.mc.pw.sel==='poing','elle agit'); g.cosWear('perso'); frames(2); }

/* ---------------- reçu d'un copain, au hasard, quitter ---------------- */
{ pose(); vide(); const v=S.mc.fo.pg|0, z=bete('zombie',2,6,60); g.pwGo('poing',[P.x+2,P.y,P.z,0,1,1,1],false); frames(90); check(z.dead&&(S.mc.fo.pg|0)===v,'coup d\'un copain : le monstre s\'envole, sans compter pour nous'); vide(); }
{ let n=0; const R=Math.random; for(let i=0;i<600;i++){ const r=R(); if(r<0.05) g.heGo(R()<0.5?'biscoto':'mygalo'); else if(r<0.08) g.pwChoose(R()<0.8?'poing':'feu'); else if(r<0.35){ g.pwE=100; g.pwCd=0; g.pwDown(); n++; } else if(r<0.6) g.pwUp(); else if(r<0.64) g.pwPal(); else if(r<0.66) g.anHas&&(S.mc.an={own:['loup'],n:{}},g.anGo('loup')); else if(r<0.68&&g.anK) g.anOut(); else if(r<0.75) jump(R()<0.5); else if(r<0.8) bete('zombie',R()*8-4,R()*8-4,20); if(P.y<Y0-6||Math.hypot(P.x-X0,P.z-Z0)>14) pose(); frames(2); } check(n>50&&g.pgF.length<=4,n+' coups au hasard sans erreur ('+g.pgF.length+' gants)'); g.pwUp(); if(g.anK) g.anOut(); jump(false); vide(); }
{ S.mc.cs.on=''; frames(3); pose(); g.heGo('biscoto'); frames(3); charge(60); ev('exitGame()'); check(!g.pg&&!g.pgF.length&&!g.pgS.length,'quitter le jeu : tout est rangé'); start('mc'); frames(10); g=G(); frames(5); check(PA().cst&&PA().cst.k==='biscoto','en revenant : toujours Biscoto'); }
fin();
