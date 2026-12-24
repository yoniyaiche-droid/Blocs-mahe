/* =========================================================
   52. Encore plus de niveaux : 6 mondes de Parcours (fond marin,
       ville néon, horlogerie, jardin géant, fête foraine, château
       céleste), 4 mondes Saute-Nuage, 4 niveaux de Jungle et
       3 circuits de Turbo Bolides
   ========================================================= */
/* ---------- Parcours : un monde = une suite de pas (W.seq) ----------
   s(dx,dy,trou,largeur,longueur,matière,options) : plateforme suivante
   (dx,dy par rapport à la précédente, « trou » = vide à sauter)
   cp : point de contrôle · pad : trampoline · fin : arrivée
   star : étoile au-dessus de la plateforme · side : plateforme cachée avec étoile
   bar : barre qui tourne · pend : boule qui se balance · pat : boule qui patrouille · jet : flamme */
{ const O=GAMES.obby;
  O.buildSeq=function(W){
    const G_=this, M=W.mats(), path=this.path=[]; let x=0, y=0, e=4, L=null, n=0;
    this.cps=[{x:0,y:0,z:1.5}]; this.flags={};
    const put=(dx,dy,g,w,d,mat,props,th)=>{ x+=dx; y+=dy; const z=e-g-d/2; e=z-d/2; const b=G_.plat(x,y,z,w,d,mat,props,th); L={b,x,y,z,w,d}; path.push(b); return b; };
    const q={M,G:G_,last:()=>L,
      s(dx,dy,g,w,d,mat,props,th){ put(dx,dy,g,w,d,mat,props,th); const o=props||{}; if(!o.mv&&!o.fall&&!o.blink&&!o.bounce&&(n++%2===0)) makeCoin(G_,x,y+1.2,L.z); return q; },
      cp(dx,dy,g){ const k=G_.cps.length; put(dx,dy,g,6,6,M.cp,{cp:k},1); G_.cps.push({x,y,z:L.z+1}); G_.flags[k]=makeFlag(G_,x+2.4,y,L.z-2.4); return q; },
      pad(dx,dy,g,v,mat){ put(dx,dy,g,3,3,mat||M.pad,{bounce:v}); if(!G_.pad) G_.pad=L.b; return q; },
      fin(dx,dy,g){ x+=dx; y+=dy; G_.finish(x,y,e-g-3,M.fin); path.push(G_.fin); G_.zEnd=e-g-6; return q; },
      star(up,dx,dz){ G_.star(L.x+(dx||0),L.y+up,L.z+(dz||0)); return q; },
      side(dx,dy,dz,mat,props){ const b=G_.plat(L.x+dx,L.y+dy,L.z+dz,2.2,2.2,mat||M.a,props); G_.star(L.x+dx,L.y+dy+1.3,L.z+dz); (G_.sides||(G_.sides=[])).push(b); return q; },
      coin(up,dx,dz){ makeCoin(G_,L.x+(dx||0),L.y+up,L.z+(dz||0)); return q; },
      bar(sp,ph,len,dz){ G_.spin(L.x,L.y+0.35,L.z+(dz||0),len||5,sp,ph||0); return q; },
      jet(dz,per,on,ph,dx){ G_.jet(L.x+(dx||0),L.y,L.z+dz,per,on,ph); return q; },
      pend(dz,sp,ph){ const g=new THREE.Group(); g.position.set(L.x,L.y+7,L.z+dz); const rope=mk(box(0.12,5.2,0.12),lam('#6a5a4a'),false); rope.position.y=-2.6; g.add(rope); const ball=mk(sph(0.75),M.ball||emat('#ff2e4d','#7a0018')); ball.position.y=-5.6; g.add(ball); G_.scene.add(g); G_.pends.push({g,x:L.x,y:L.y+7,z:L.z+dz,sp,ph:ph||0}); return q; },
      pat(dz,amp,sp,ph){ const g=M.foe?M.foe():mk(sph(0.5),emat('#ff2e4d','#7a0018')); G_.scene.add(g); G_.pats.push({g,x:L.x,y:L.y+0.55,z:L.z+dz,amp,sp,ph:ph||0}); return q; }};
    G_.plat(0,0,0,8,8,M.cp,{cp:0},1.2); e=-4;
    W.seq(q);
  };
  O.dangers=function(dt){ const t=this.time; let hit=false;
    for(const p of this.pends){ const a=Math.sin(t*p.sp+p.ph)*0.95; p.g.rotation.z=a; const bx=p.x+Math.sin(a)*5.6, by=p.y-Math.cos(a)*5.6;
      if(Math.hypot(P.x-bx,P.z-p.z)<0.75+P.hw*0.8&&P.y<by+0.7&&P.y+P.h>by-0.7) hit=true; }
    for(const p of this.pats){ const nx=p.x+Math.sin(t*p.sp+p.ph)*p.amp, dir=Math.cos(t*p.sp+p.ph)>=0?1:-1; p.g.position.set(nx,p.y+Math.abs(Math.sin(t*6))*0.08,p.z); p.g.rotation.y=dir>0?Math.PI/2:-Math.PI/2;
      if(Math.hypot(P.x-nx,P.z-p.z)<0.5+P.hw*0.8&&P.y<p.y+0.5&&P.y+P.h>p.y-0.5) hit=true; }
    return hit; };
}
/* décor le long du parcours, posé dans un seul groupe puis fusionné */
function obAlong(G_,n,x0,x1,y0,y1,fn){ const g=new THREE.Group(), z1=G_.zEnd||-120, rise=Math.max(4,(G_.fin?G_.fin.y1:8)); for(let i=0;i<n;i++){ const sd=i%2?1:-1, z=rand(z1-14,14), k=clamp(-z/Math.abs(z1),0,1); const o=fn(i,sd); if(!o) continue; o.position.set(sd*rand(x0,x1),rand(y0,y1)+k*rise*0.8,z); g.add(o); } staticMerge(g); G_.scene.add(g); return g; }
function obFloor(G_,mat,y){ const pg=new THREE.PlaneGeometry(420,560); pg.userData.own=true; const m=new THREE.Mesh(pg,mat); m.rotation.x=-Math.PI/2; m.position.set(0,y,-90); m.receiveShadow=false; G_.scene.add(m); return m; }
const obOwn=m=>{ m.userData.own=true; return m; };
const obPart=(g,geo,mat,x,y,z,sx,sy,sz)=>{ const m=mk(geo,mat,false); m.position.set(x,y,z); if(sx!==undefined) m.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz); g.add(m); return m; };
OBW.push(
  /* ---------- monde 5 : Fond Marin (on flotte un peu) ---------- */
  {n:'Fond Marin',ic:'🐠',bg:'linear-gradient(140deg,#0a5a9a,#2fe0d0)',grav:0.62,
    sky:{top:'#0a4a8a',mid:'#1f8fc8',bot:'#4fc8e0',sun:{u:0.5,el:62,r:26,c:'#d8fbff',glow:'rgba(180,250,255,.7)',gl:8},near:26,far:130},
    lights:{hemi:['#c8f6ff','#2a6a8a',0.7],sun:['#d8fbff',0.6]},amb:{kind:'rise',color:'#d8fbff',size:0.24,n:240,rel:true},
    mats:()=>({cp:texC('sand','#fff0d0'),a:texC('rock','#ff9f8f'),b:texC('rock','#c89fff'),c:texC('sand','#ffe6b0'),pad:emat('#ff8fe0','#8a1a6a'),fin:texC('gold'),ball:emat('#3a2a5a','#1a0a3a'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,sph(0.5),lam('#ff9f1c'),0,0,0,0.7,0.9,1); obPart(g,cone(0.35,0.5,8),lam('#ff6a3a'),0,0,-0.65).rotation.x=Math.PI/2; for(const s of [-1,1]) obPart(g,sph(0.1),lam('#1d1846'),s*0.3,0.12,0.3); return g; }}),
    seq(q){ const M=q.M;
      q.s(0,0,2.2,3,3,M.a).s(2.4,1,2.6,3,3,M.b).s(-2.2,1.2,2.8,3,3,M.a).side(-4.6,1.2,-1,M.b)
       .pad(1.2,0,2.4,13,M.pad).s(0,3.6,3,3.4,3.4,M.b).s(-1,-1,3,3,3,M.a).cp(1,0.6,2.6)
       .s(0,0,2.6,3,3,M.c,{mv:{ax:'x',amp:3,spd:0.9,ph:0}}).s(0,0.8,3,3,3,M.c,{mv:{ax:'x',amp:3,spd:0.9,ph:2.2}}).star(3.4)
       .s(0,0.6,3,4,12,M.a,{conv:[0,2]},1).pat(-2,1.5,1.6,0).pat(3,1.5,1.9,1.4).cp(0,0.6,2.4)
       .pad(0,0,2.4,13,M.pad).pad(1.6,2.4,3,13,M.pad).pad(-1.8,2.4,3,13,M.pad).star(4.6)
       .s(0.4,2.6,3,3.4,3.4,M.b).s(-1,0.8,3,2.8,2.8,M.a,{mv:{ax:'y',amp:1,spd:1,ph:0}}).fin(0.6,1.4,3); },
    deco(G_){ obFloor(G_,texMat('sand','#7ab8b0',70,90),-9.5);
      obAlong(G_,46,8,24,-9,-4,(i)=>{ const g=new THREE.Group(), c=['#ff7a9a','#ffb04a','#c88fff','#5fe0c0','#ffe066'][i%5], h=rand(2.5,7);
        if(i%3===0){ for(let k=0;k<4;k++){ const m=obPart(g,cyl(0.25,0.4,1,8),lam(c),rand(-1,1),h*0.4,rand(-1,1),1,h*(0.5+k*0.15),1); m.rotation.z=rand(-0.35,0.35); obPart(g,sph(0.45),lam(c),m.position.x,h*0.75,m.position.z); } }
        else if(i%3===1){ for(let k=0;k<5;k++){ const m=obPart(g,box(0.3,1,0.12),lam(k%2?'#2fae6a':'#4fd08a'),rand(-1.2,1.2),h*0.5,rand(-1.2,1.2),1,h,1); m.rotation.z=rand(-0.2,0.2); } }
        else { obPart(g,oct(1),texC('rock','#8aa0b8'),0,0.5,0,rand(1.2,2.4),rand(1,2),rand(1.2,2.4)); }
        return g; });
    } },
  /* ---------- monde 6 : Ville Néon ---------- */
  {n:'Ville Néon',ic:'🌃',bg:'linear-gradient(140deg,#120a3a,#ff4fd8)',grav:1,
    sky:{top:'#05041a',mid:'#1a1048',bot:'#4a1f7a',stars:500,moon:{u:0.3,el:36,r:16},skyline:{c:'#120c30',win:['#ff7ad9','#7ff0ff','#ffd27a']},near:46,far:190},
    lights:{hemi:['#a89cff','#2a1a50',0.6],sun:['#c8d4ff',0.6]},amb:{kind:'embers',color:'#7ff0ff',size:0.14,n:160,glow:true,rel:true},
    mats:()=>({cp:texC('metal','#8a8ab8'),a:texC('asphalt','#c8c0ff'),b:texC('metal','#6a6aa0'),h:emat('#2bffd5','#0a8a70'),k:emat('#ff4fd8','#8a0a6a'),pad:emat('#ffd23f','#8a6a00'),fin:texC('metal','#ffe680'),ball:emat('#ff2e8a','#a0004a'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,box(0.9,0.6,0.9),lam('#3a3a5a'),0,0,0); obPart(g,box(0.7,0.2,0.1),emat('#ff2e4d','#d0002a'),0,0.08,0.47); obPart(g,sph(0.14),emat('#7ff0ff','#1a9ac0'),0,0.45,0); return g; }}),
    seq(q){ const M=q.M;
      q.s(0,0.4,1.6,4,5,M.a,null,14).s(2.6,0.8,1.6,3,3,M.a,null,14).s(-1.6,0.9,1.6,3,3,M.h,{blink:{per:3.2,on:2.2,ph:0}}).s(-1.6,0.6,1.5,3,3,M.k,{blink:{per:3.2,on:2.2,ph:1.6}})
       .cp(1,0.5,1.6).s(0,0,1.4,4,14,M.a,null,14).bar(1.4,0,5,3).bar(-1.6,1.2,5,-3.5).star(2.6,0,0)
       .s(0,0.4,1.8,3.2,4,M.b,{mv:{ax:'x',amp:3,spd:1.1,ph:0}}).s(0,0.6,1.8,3.2,4,M.b,{mv:{ax:'x',amp:3,spd:1.2,ph:2}}).side(5.6,1,0,M.k)
       .cp(0,0.6,1.8).s(0,0,1.4,3.4,9,M.b,{conv:[0,2.2]},1).pat(1,1.3,2,0).s(1.8,0.9,1.6,2.6,2.6,M.k,{blink:{per:2.8,on:1.9,ph:0}}).s(-2.4,0.9,1.6,2.6,2.6,M.h,{blink:{per:2.8,on:1.9,ph:1.4}})
       .side(-4.4,0.9,0,M.a).s(1.2,0.8,1.6,3,3,M.a,null,14).pad(0,0,1.6,20).fin(0,5.4,2.4); },
    deco(G_){ obFloor(G_,texMat('asphalt','#8a80c8',60,80),-12); const W2=[emat('#2bffd5','#0a8a70'),emat('#ff4fd8','#8a0a6a'),emat('#ffd23f','#8a6a00'),emat('#7f8cff','#2a2a9a')];
      obAlong(G_,34,9,30,-12,-12,(i)=>{ const g=new THREE.Group(), h=rand(10,30), w=rand(4,7); obPart(g,box(1,1,1),lam(['#1d1846','#2a1f5a','#241a4a'][i%3]),0,h/2,0,w,h,w);
        for(let k=2;k<h-1;k+=2.6) obPart(g,box(1,1,1),W2[(i+Math.floor(k))%4],0,k,0,w*1.02,0.18,w*1.02); if(i%4===0) obPart(g,box(1,1,1),W2[i%3],0,h+1.6,0,w*0.7,2.4,0.3); return g; }); } },
  /* ---------- monde 7 : Horlogerie ---------- */
  {n:'Grande Horloge',ic:'⚙️',bg:'linear-gradient(140deg,#5a3a1a,#ffb347)',grav:1,
    sky:{top:'#2a1a10',mid:'#7a4a20',bot:'#ffc878',sun:{u:0.65,el:14,r:28,c:'#fff0c0',glow:'rgba(255,190,100,.85)',gl:7},near:42,far:180},
    lights:{hemi:['#ffe6c0','#5a3a20',0.62],sun:['#ffd8a0',0.8]},amb:{kind:'dust',color:'#ffe0a0',size:0.18,n:160,glow:true,rel:true},
    mats:()=>({cp:texC('wood','#ffd8a0'),a:texC('metal','#e8b060'),b:texC('metal','#c0885a'),c:texC('wood','#d8a070'),pad:emat('#ffd23f','#7a5a00'),fin:texC('gold'),ball:lam('#8a5a2a'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,cyl(0.5,0.5,0.35,8),texC('metal','#d89a50'),0,0,0).rotation.x=Math.PI/2; for(let k=0;k<8;k++){ const a=k/8*TAU; obPart(g,box(0.22,0.22,0.3),lam('#a86a30'),Math.cos(a)*0.55,Math.sin(a)*0.55,0); } return g; }}),
    seq(q){ const M=q.M;
      q.s(0,0.3,1.5,3.4,3.4,M.a).s(1.6,0.6,1.5,3,3,M.b,{mv:{ax:'y',amp:1,spd:1.3,ph:0}}).s(-1.8,0.8,1.5,3,3,M.b,{mv:{ax:'y',amp:1,spd:1.3,ph:3}}).s(0,0.6,1.5,3,3,M.c)
       .cp(0,0.4,1.5).s(0,0,1.4,3.4,13,M.a,null,1).pend(3.5,1.7,0).pend(-0.5,1.7,1.4).pend(-4.5,1.7,2.8).star(1.4,0,1.5)
       .s(0,0.6,1.8,3,3,M.b,{mv:{ax:'x',amp:3,spd:1.2,ph:0}}).s(0.6,0.8,1.6,2.6,2.6,M.c,{fall:true}).s(-1.6,0.9,1.5,2.6,2.6,M.c,{fall:true}).side(-4.4,0.8,0,M.a)
       .cp(1,0.8,1.5).s(0,0,1.4,6,6,M.a,null,1).bar(1.5,0,5.6).s(0,0,1.4,3.2,8,M.b,{conv:[0,2.6]},1).pat(0,1.2,2.2,0)
       .s(0,3.2,2,3.6,3.4,M.c,{mv:{ax:'o',amp:3,spd:0.6,ph:0}}).s(0,3.2,1.8,3.6,3.4,M.a).star(3.2,0,3.6).s(1.4,0.8,1.5,2.6,2.6,M.b).pad(-1.2,0,1.5,20).fin(0,5.2,2.4); },
    deco(G_){ obFloor(G_,texMat('wood','#8a5a34',40,60),-11);
      const gear=(r,c)=>{ const g=new THREE.Group(); obPart(g,cyl(1,1,0.5,20),texC('metal',c),0,0,0,r,1,r).rotation.x=Math.PI/2; const n=Math.round(r*4); for(let k=0;k<n;k++){ const a=k/n*TAU; const m=obPart(g,box(0.7,0.7,0.5),texC('metal',c),Math.cos(a)*(r+0.25),Math.sin(a)*(r+0.25),0); m.rotation.z=a; } obPart(g,cyl(1,1,0.7,12),lam('#6a4020'),0,0,0,r*0.3,1,r*0.3).rotation.x=Math.PI/2; return staticMerge(g); };
      G_.turn=[]; for(let i=0;i<18;i++){ const sd=i%2?1:-1, z=-i*7.4+4, r=[3,4.6,2.2,5.6][i%4], g=gear(r,['#e8b060','#c0885a','#a8a8b8'][i%3]); g.position.set(sd*(10+r+(i%3)*4),(-z*0.12)+rand(-5,6),z-4); g.rotation.y=sd*-0.5; G_.scene.add(g); G_.turn.push({g,s:(i%2?0.4:-0.4)*3/r}); } } },
  /* ---------- monde 8 : Jardin Géant ---------- */
  {n:'Jardin Géant',ic:'🍄',bg:'linear-gradient(140deg,#3fae4a,#ffe066)',grav:1,
    sky:{top:'#3a9cf0',mid:'#9fe0ff',bot:'#e8ffd8',sun:{u:0.28,el:38,r:20,c:'#fffbe0',glow:'rgba(255,250,200,.85)',gl:7},near:55,far:210},
    lights:{hemi:['#ffffff','#6a9a4a',0.72],sun:['#fff6d8',0.78]},amb:{kind:'petals',color:'#ffd6f0',size:0.24,n:170,rel:true},
    mats:()=>({cp:texC('dirt','#e0b080'),a:texC('leaves','#c8ff9a'),b:texC('wood','#d8a878'),pad:emat('#ff4f5f','#6a0a18'),fin:texC('leaves','#ffe680'),ball:lam('#ffd23f'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,sph(0.5),lam('#e6303f'),0,-0.1,0,1,0.75,1.15); obPart(g,box(0.06,0.5,1.1),lam('#1d1846'),0,0.02,0); obPart(g,sph(0.26),lam('#1d1846'),0,-0.1,0.55); for(const s of [-1,1]){ obPart(g,sph(0.12),lam('#1d1846'),s*0.28,0.16,0.15); obPart(g,sph(0.12),lam('#1d1846'),s*0.3,0.1,-0.25); } return g; }}),
    seq(q){ const M=q.M;
      q.s(0,0.3,1.5,3,4,M.a).s(-1.8,0.7,1.5,2.8,2.8,M.a,{fall:true}).s(1.8,0.7,1.5,2.8,2.8,M.a,{fall:true}).pad(0,0,1.5,17).s(0,4.2,1.8,4,4,M.b).pad(1.6,0,1.6,17).side(4.6,3.4,-3,M.a).s(-1.2,4.2,1.8,3.4,3.4,M.b)
       .cp(0,0.5,1.5).s(0,0,1.4,3.2,14,M.b,null,1).pat(4,1.2,2,0).pat(0,1.2,2.2,1.2).pat(-4,1.2,2.4,2.6).star(2.6,0,-2)
       .s(0,0.6,1.7,3,3,M.a,{mv:{ax:'z',amp:1.2,spd:1.1,ph:0}}).s(1,0.6,2,3,3,M.a,{mv:{ax:'x',amp:2.6,spd:1.2,ph:0}}).cp(0,0.6,1.8)
       .s(1.6,0.8,1.5,2.4,2.4,M.b).s(-2.8,0.9,1.4,2.4,2.4,M.b).s(2.6,0.9,1.4,2.4,2.4,M.a,{fall:true}).pad(-1.2,0.2,1.5,19).star(5.4).s(0,5,1.8,3.4,3.4,M.b).s(0,0.4,1.6,3,3,M.a,{mv:{ax:'x',amp:3,spd:1.3,ph:0}}).fin(0,0.9,1.8); },
    deco(G_){ obFloor(G_,texMat('meadow','#ffffff',60,80),-9);
      obAlong(G_,44,8,26,-9,-9,(i)=>{ const g=new THREE.Group();
        if(i%4===0){ const h=rand(6,14), c=['#ff4f5f','#ffb020','#b06bff'][i%3]; obPart(g,cyl(0.7,1,1,12),lam('#fff0dc'),0,h/2,0,1,h,1); obPart(g,sph(1),lam(c),0,h,0,3.6,2,3.6); for(let k=0;k<6;k++){ const a=k/6*TAU; obPart(g,sph(0.45),lam('#ffffff'),Math.cos(a)*2.4,h+1.3,Math.sin(a)*2.4); } }
        else if(i%4===1){ const h=rand(8,16), c=['#ff8fc7','#ffffff','#ffd23f','#9fd0ff'][i%4]; obPart(g,cyl(0.18,0.24,1,8),lam('#3fae4a'),0,h/2,0,1,h,1); for(let k=0;k<8;k++){ const a=k/8*TAU; const m=obPart(g,sph(0.8),lam(c),Math.cos(a)*1.6,h+Math.sin(a)*1.6,0,1.1,1.1,0.4); } obPart(g,sph(0.9),lam('#ffb020'),0,h,0.2,1,1,0.6); }
        else { const h=rand(5,12); for(let k=0;k<3;k++){ const m=obPart(g,box(0.5,1,0.12),lam(k%2?'#4cc157':'#2f9e48'),k-1,h/2,0,1,h,1); m.rotation.z=(k-1)*0.16; } }
        return g; }); addClouds(G_,14,[16,44],[16,34],[-130,10]); } },
  /* ---------- monde 9 : Fête Foraine ---------- */
  {n:'Fête Foraine',ic:'🎡',bg:'linear-gradient(140deg,#ff4f8b,#ffd23f)',grav:1,
    sky:{top:'#1a1a5a',mid:'#7a3a9a',bot:'#ff9a7a',stars:260,sun:{u:0.5,el:5,r:26,c:'#ffd8a0',glow:'rgba(255,150,110,.8)',gl:7},near:50,far:200},
    lights:{hemi:['#ffd8f0','#6a4a8a',0.68],sun:['#ffd0b0',0.72]},amb:{kind:'rise',color:'#ffe066',size:0.2,n:130,glow:true,rel:true},
    mats:()=>({cp:texC('candy','#ffe0ec'),a:tmat('#ff5f7a'),b:tmat('#4fa8ff'),c:tmat('#ffd23f'),d:tmat('#5fd38a'),pad:emat('#ff9f1c','#8a3a00'),fin:texC('gold'),ball:emat('#ffd23f','#8a5a00'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,cyl(0.55,0.65,0.45,12),lam('#4f7bff'),0,-0.2,0); obPart(g,cyl(0.7,0.7,0.16,14),lam('#2b2d42'),0,-0.32,0); obPart(g,sph(0.3),lam('#ffe0c8'),0,0.25,0); obPart(g,cone(0.22,0.4,10),lam('#ff4f8b'),0,0.6,0); return g; }}),
    seq(q){ const M=q.M, R=4.6;
      q.s(0,0.4,1.5,3,3,M.a).pad(1.8,0,1.5,16,M.b).s(-1.4,3.4,1.7,3,3,M.c).pad(-1.4,0,1.5,16,M.a).s(1.6,3.4,1.7,3.4,3.4,M.d).cp(0,0.4,1.5);
      /* grande roue : 4 nacelles, on monte dedans en bas et on descend en haut */
      q.s(0,R+0.2,2.2,2.8,2.6,M.a,{mv:{ax:'o',amp:R,spd:0.42,ph:0},wheel:1}); const L=q.last(), W=q.G; for(let k=1;k<4;k++) W.plat(L.x,L.y,L.z,2.8,2.6,[M.b,M.c,M.d][k-1],{mv:{ax:'o',amp:R,spd:0.42,ph:k*Math.PI/2},wheel:1});
      W.wheelAt=[L.x,L.y,L.z,R]; W.star(L.x+R,L.y+1.6,L.z);
      q.s(0,R+0.1,1.9,4.4,4,M.c).s(0,0.4,1.4,3.2,12,M.b,null,1).pat(3,1.2,2.2,0).pat(-1,1.2,2.4,1.5).bar(1.7,0,4.6,-4.4).cp(0,0.5,1.6)
       .s(0,0,1.4,7,7,M.a,null,1).bar(1.3,0,6.6).star(1.5,2.9,-2.9).s(0,0.6,1.7,3,3,M.d,{mv:{ax:'x',amp:3.2,spd:1.3,ph:0}}).s(0,0.6,1.7,3,3,M.c,{mv:{ax:'x',amp:3.2,spd:1.3,ph:3.1}})
       .pad(0,0.3,1.7,18,M.b).pad(1.8,2.6,2,18,M.a).side(4.8,3.4,-1.6,M.d).s(-1.6,4.4,1.8,3.2,3.2,M.c).fin(0,0.8,1.8); },
    deco(G_){ obFloor(G_,texMat('grass','#7a8ac8',60,80),-10);
      const [wx,wy,wz,R]=G_.wheelAt; const w=new THREE.Group(); const ring=new THREE.Mesh(obGeo(new THREE.TorusGeometry(R,0.16,8,40)),emat('#ffd23f','#7a5a00')); w.add(ring); for(let k=0;k<4;k++){ const b=mk(box(0.18,R*2,0.18),lam('#ffffff'),false); b.rotation.z=k*Math.PI/4; w.add(b); } w.position.set(wx,wy-0.3,wz-1.7); G_.scene.add(w); G_.turn=[{g:w,s:0.42}];
      obAlong(G_,30,9,26,-10,-10,(i)=>{ const g=new THREE.Group(), c=['#ff5f7a','#4fa8ff','#ffd23f','#5fd38a'][i%4];
        if(i%3===0){ obPart(g,cyl(3,3,4,16),lam('#ffffff'),0,2,0); obPart(g,cone(3.8,3.4,16),lam(c),0,5.6,0); obPart(g,sph(0.4),lam('#ffd23f'),0,7.5,0); }
        else if(i%3===1){ const h=rand(8,15); obPart(g,cyl(0.05,0.05,1,6),lam('#ffffff'),0,h/2,0,1,h,1); for(let k=0;k<4;k++) obPart(g,sph(0.9),lam(['#ff5f7a','#4fa8ff','#ffd23f','#5fd38a'][k]),Math.cos(k*1.6)*1.1,h+(k%2)*1.1,Math.sin(k*1.6)*1.1,1,1.2,1); }
        else { const h=rand(4,8); obPart(g,box(0.3,1,0.3),lam('#3a2a5a'),0,h/2,0,1,h,1); for(let k=0;k<5;k++) obPart(g,sph(0.28),emat(['#ffd23f','#ff7ad9','#7ff0ff'][k%3],'#6a4a00'),0,h-k*0.7,0.25); }
        return g; }); } },
  /* ---------- monde 10 : Château Céleste (le grand final) ---------- */
  {n:'Château Céleste',ic:'🏰',bg:'linear-gradient(140deg,#ffd23f,#8f7bff)',grav:0.9,
    sky:{top:'#4a4ad0',mid:'#b49af0',bot:'#ffe8d0',sun:{u:0.5,el:18,r:30,c:'#fff8e0',glow:'rgba(255,230,180,.9)',gl:8},near:60,far:240},
    lights:{hemi:['#fff4ff','#a89ad0',0.74],sun:['#fff0d8',0.8]},amb:{kind:'fireflies',color:'#fff3a0',size:0.24,n:180,glow:true,rel:true},
    mats:()=>({cp:texC('gold'),a:texC('stone','#fff0ff'),b:texC('stone','#d8c8ff'),c:tmat('#ffffff'),k:tmat('#ffd6f0'),pad:emat('#8f7bff','#3a1a9a'),fin:texC('gold'),ball:emat('#ffd23f','#8a5a00'),
      foe:()=>{ const g=new THREE.Group(); obPart(g,sph(0.5),lam('#ffffff'),0,0,0,1,0.85,1); for(const s of [-1,1]){ obPart(g,sph(0.36),lam('#ffffff'),s*0.4,-0.1,0); obPart(g,sph(0.09),lam('#1d1846'),s*0.16,0.08,0.45); } const b=obPart(g,box(0.4,0.07,0.06),lam('#1d1846'),0,0.24,0.44); return g; }}),
    seq(q){ const M=q.M;
      q.s(0,0.4,1.6,3.4,5,M.a).s(-2,0.9,1.6,2.8,2.8,M.c,{fall:true}).s(2.2,0.9,1.6,2.8,2.8,M.k,{blink:{per:3,on:2.1,ph:0}}).s(-1.6,0.9,1.6,2.8,2.8,M.k,{blink:{per:3,on:2.1,ph:1.5}}).s(1,0.8,1.6,3,3,M.b).cp(0,0.4,1.6)
       .s(0,0,1.5,3.6,15,M.a,null,1).pend(4.5,1.6,0).bar(1.5,0,4.8,0.5).pend(-4,1.8,1.2).side(4.4,1,-5,M.c).s(0,0.6,1.8,3,3,M.b,{mv:{ax:'y',amp:1.4,spd:1.1,ph:0}}).s(0,1.4,1.8,3,3,M.b,{mv:{ax:'x',amp:3.2,spd:1.2,ph:0}}).cp(0,0.6,1.9)
       .pad(0,0,1.6,17).s(1.2,4.6,1.9,2.6,2.6,M.c,{fall:true}).pad(-1.8,0,1.7,17).star(5.2).s(0.6,4.6,1.9,3.2,3.2,M.a).s(0,0,1.5,3.4,10,M.b,{conv:[0,2.4]},1).pat(2,1.3,2.2,0).pat(-2,1.3,2.4,1.6).cp(0,0.5,1.7)
       .s(0,3.4,2.2,3.6,3.4,M.c,{mv:{ax:'o',amp:3.2,spd:0.65,ph:0}}).s(0,3.4,1.9,3.6,3.4,M.a).s(2,0.9,1.6,2.4,2.4,M.k,{blink:{per:2.6,on:1.8,ph:0}}).s(-2.4,0.9,1.6,2.4,2.4,M.k,{blink:{per:2.6,on:1.8,ph:1.3}}).s(1,0.8,1.6,6,6,M.a,null,1).bar(1.7,0,5.6).star(1.4,2.3,-2.3)
       .pad(0,0,1.6,21).fin(0,5.8,2.6); },
    deco(G_){ addClouds(G_,30,[9,44],[-10,34],[G_.zEnd-10,14]);
      obAlong(G_,18,12,30,-10,-2,(i)=>{ const g=new THREE.Group(), h=rand(9,18), r=rand(1.8,2.8); obPart(g,cyl(1,1.1,1,14),texC('stone','#f4e8ff'),0,h/2,0,r,h,r); obPart(g,cone(1,1,14),lam(['#ff8fc7','#8f7bff','#ffd23f'][i%3]),0,h+r*0.9,0,r*1.35,r*2,r*1.35); obPart(g,sph(0.35),lam('#ffd23f'),0,h+r*2,0); for(let k=0;k<3;k++) obPart(g,box(0.5,1,0.2),emat('#fff3a0','#a07800'),0,h*0.3+k*2.4,r*1.02); obPart(g,sph(1),lam('#ffffff'),0,0,0,r*2.4,r*0.9,r*2.4); return g; });
      const cols=['#ff4d6d','#ff9f1c','#ffd23f','#3ad17a','#2ec4b6','#4f7bff','#9b5de5']; cols.forEach((c,i)=>{ const m=new THREE.Mesh(obGeo(new THREE.TorusGeometry(80-i*2.6,1.3,8,48,Math.PI)),obOwn(new THREE.MeshBasicMaterial({color:c,fog:false}))); m.position.set(0,4,G_.zEnd-70); G_.scene.add(m); }); } }
);
function obGeo(g){ g.userData.own=true; return g; }
{ const O=GAMES.obby, up=O.update;
  O.update=function(dt){ if(this.turn) for(const q of this.turn) q.g.rotation.z+=q.s*dt; return up.call(this,dt); }; }

/* ---------- Saute-Nuage : nouveaux morceaux, 2 ennemis, 2 boss, 4 mondes ----------
   D = porte fermée (s'ouvre quand le boss est battu) · Y / R = boss */
Object.assign(PK,{
  N:['................','................','................','................','................','.........ooo....','.........-----..','...ooo..........','..-----.........','................','##............##','##............##'],
  T2:['..................','..................','..................','.....oo...oo......','..................','..................','..................','..................','..................','...T....T....T....','####...##...##..##','####...##...##..##'],
  O2:['..................','..................','..................','..................','...############...','...############...','..................','......o..o..o.....','..................','......^..^..^...e.','##################','##################'],
  D2:['................','................','................','................','...........o....','................','..........###...','.......o..###...','......###.###...','..o...###.###...','####..###.###..#','####..###.###..#'],
  U2:['....................','....................','..........*.........','....................','.......bbbbbb.......','....................','....---......---....','....................','..--..........--....','......e.^^.e........','####################','####################'],
  E2:['..................','..............*...','..................','........ooooo.....','........-------...','..................','..................','..................','..................','....V....e....e...','##################','##################'],
  M2:['..........................','..........................','..........................','..........................','..........................','..........................','..........................','........o.o......o.o......','..........................','......M.......M...........','####....................##','####....................##'],
  BO:['.....................D..','.....................D..','.....................D..','.....................D..','.....................D..','.....................D..','.....................D..','......---.....---....D..','.....................D..','.c.............Y.....D..','########################','########################']});
PK.BO2=PK.BO.map(r=>r.replace('Y','R'));
const plGateMat=()=>matC('plGate',()=>new THREE.MeshLambertMaterial({map:plTex(g=>{ g.fillStyle='#6a5acd'; g.fillRect(0,0,64,64); g.fillStyle='#8f7bff'; g.fillRect(6,0,12,64); g.fillRect(26,0,12,64); g.fillRect(46,0,12,64); g.fillStyle='#ffd23f'; g.fillRect(0,26,64,10); g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=3; g.strokeRect(1,1,62,62); })}));
Object.assign(PE,{
  j:{n:'Ressortou',w:0.9,h:0.9,sp:1.2,col:'#5fd35f',brain(L,f,dt){ f.jt=(f.jt===undefined?rand(0.6,1.6):f.jt)-dt; const air=f.vy!==0; if(!air&&f.jt<=0){ f.jt=rand(1.3,2.1); f.vy=13; } f.spd=air?0.001:1.2; f.g.scale.y=air?1.15:1; }},
  d:{n:'Foncedur',w:1.1,h:1,sp:1.1,col:'#8a8ab8',brain(L,f){ const dx=P.x-f.x, near=Math.abs(dx)<6.5&&Math.abs(P.y-f.y)<1.6; if(near&&!f.rush&&Math.sign(dx)===f.dir) sfx('squeak'); f.rush=near&&Math.sign(dx)===f.dir; f.spd=f.rush?4.2:1.1; f.g.rotation.z=f.rush?-0.12*f.dir:0; }},
  Y:{n:'Roi Patapouf',w:2.3,h:2.1,sp:2,boss:1,col:'#b06bff',brain:plBossBrain},
  R:{n:'Général Tic-Tac',w:2.2,h:2.2,sp:2.3,boss:1,col:'#ff5f4a',brain:plBossBrain}});
function plBossBrain(L,f,dt){
  if(f.hp===undefined){ f.hp=3; f.bt=1.5; f.home=f.x; }
  if(!f.seen){ f.spd=0.001; if(Math.abs(P.x-f.x)<13){ f.seen=1; sfx('horn'); banner('👑 '+PE[f.k].n+' ! Saute 3 fois sur sa tête'); } return; }
  if(f.stun>0){ f.stun-=dt; f.spd=0.001; f.g.scale.set(1.15,0.7+Math.sin(L.time*24)*0.06,1.15); if(f.stun<=0) f.g.scale.set(1,1,1); return; }
  const air=f.vy!==0; f.bt-=dt;
  if(!air){ if(f.wasAir){ f.wasAir=0; sfx('boom'); L.shk=0.25; burst(L.scene,f.x,f.y+0.1,0.6,'#ffffff',10,5); if(Math.abs(P.x-f.x)<3.4&&L.onGround&&Math.abs(P.y-f.y)<0.6) L.hurt(); }
    if(f.bt<=0){ f.bt=rand(1.6,2.6)-(3-f.hp)*0.35; f.vy=15; f.jd=Math.sign(P.x-f.x)||1; f.wasAir=1; sfx('boing'); }
    else if(Math.random()<dt*1.5) f.dir=Math.sign(P.x-f.x)||1; }
  else f.dir=f.jd||f.dir;
  f.spd=(air?4:2)+(3-f.hp)*0.8; if(Math.abs(f.x-f.home)>8.5) { f.dir=Math.sign(f.home-f.x); f.jd=f.dir; }
}
function plBossHit(L,f){
  if(f.hp===undefined) f.hp=3; if(f.stun>0) return false; f.hp--; f.stun=1.1; f.vy=0; f.wasAir=0; sfx('hit'); burst(L.scene,f.x,f.y+1.6,0.6,'#ffd23f',14,6,true);
  if(f.hp>0){ banner(f.hp===1?'💥 Encore 1 fois !':'💥 Bravo ! Encore '+f.hp+' fois'); return false; }
  for(const k in L.boxes){ const b=L.boxes[k]; if(b.ch!=='D') continue; L.map[k]='.'; L.scene.remove(b.m); if(b.y<8) burst(L.scene,b.m.position.x,b.y,0.6,'#8f7bff',5,5); delete L.boxes[k]; }
  confetti(L.scene,f.x,f.y+2,0.5); sfx('win'); addCoins(30); banner('🏆 '+PE[f.k].n+' est battu ! La porte s\'ouvre · +30 🪙'); return true;
}
{ const pm0=plEnemyMesh; plEnemyMesh=function(k){
    if('jdYR'.indexOf(k)<0) return pm0(k);
    const g=new THREE.Group(), add=(geo,mat,x,y,z)=>{ const m=mk(geo,mat); m.position.set(x,y,z); g.add(m); return m; };
    const eyes=(x,y,z,r)=>{ for(const q of [-1,1]){ add(sph(r),lam('#ffffff'),x,y,q*z); add(sph(r*0.55),lam('#1d1846'),x+r*0.7,y,q*z); } };
    if(k==='j'){ add(sph(0.42),lam('#5fd35f'),0,0.5,0).scale.set(1.1,0.9,1); add(sph(0.3),lam('#d8ffb0'),0.12,0.4,0).scale.set(1.1,0.8,1.05); eyes(0.22,0.85,0.2,0.14); for(let i=0;i<3;i++) add(cyl(0.2,0.2,0.05,10),lam('#c0c8d4'),0,0.05+i*0.07,0); }
    else if(k==='d'){ add(box(1,0.8,0.8),lam('#8a8ab8'),0,0.5,0); add(box(0.3,0.5,0.9),lam('#6a6a98'),0.45,0.55,0); eyes(0.55,0.75,0.22,0.1); for(const q of [-1,1]){ const h=add(cone(0.1,0.45,8),lam('#fff3d6'),0.6,0.95,q*0.3); h.rotation.z=-0.9; } for(const x of [-0.3,0.3]) add(box(0.24,0.2,0.7),lam('#4a4a70'),x,0.1,0); }
    else if(k==='Y'){ add(sph(1),lam('#b06bff'),0,0.95,0).scale.set(1.15,0.95,1); add(sph(0.75),lam('#e8d0ff'),0.25,0.75,0).scale.set(1.1,0.85,1); eyes(0.75,1.3,0.32,0.2); add(box(0.1,0.1,0.6),lam('#5a2a8a'),1.05,0.8,0); for(const q of [-1,1]){ add(sph(0.3),lam('#8a4ad8'),0.2,0.12,q*0.5); add(sph(0.26),lam('#b06bff'),0.1,1,q*1.0); }
      const c=add(cyl(0.5,0.45,0.3,10),lam('#ffd23f'),0,1.95,0); for(let i=0;i<5;i++){ const a=i/5*TAU; add(cone(0.12,0.3,6),lam('#ffd23f'),Math.cos(a)*0.4,2.2,Math.sin(a)*0.4); } }
    else { add(box(1.7,1.2,1.3),lam('#ff5f4a'),0,1.0,0); add(box(1.2,0.8,1),lam('#ffd23f'),0.1,1.85,0); eyes(0.72,1.95,0.26,0.18); add(box(0.1,0.12,0.6),lam('#1d1846'),0.72,1.6,0); add(box(0.2,0.6,0.7),lam('#ffffff'),0.8,1.0,0); for(const x of [-0.45,0.45]) add(box(0.5,0.42,1.1),lam('#3a3a5a'),x,0.2,0); add(cyl(0.12,0.12,0.5,8),lam('#c0c8d4'),-1.05,1.1,0).rotation.z=Math.PI/2; add(box(0.12,0.8,0.3),lam('#c0c8d4'),-1.3,1.1,0); add(cone(0.35,0.7,10),lam('#4f7bff'),0.1,2.55,0); }
    return g; }; }
{ const L=GAMES.plat, cu=L.camUpd; L.camUpd=function(dt){ cu.call(this,dt); if(this.shk>0){ this.shk-=dt; camera.position.y+=Math.sin(this.time*70)*this.shk*0.6; } }; }
/* accessoires des nouveaux mondes : fn(groupe,échelle,numéro) posé tous les quelques pas */
const plProps=fn=>(L,P1,rnd)=>{ const all=new THREE.Group(); P1.forEach(([x,z,k],n)=>{ const g=new THREE.Group(); fn(g,k,n,rnd); g.position.set(x,2,z); all.add(g); }); staticMerge(all); L.scene.add(all); };
PWORLDS.push(
  {n:'Forêt des Lampions',ic:'🏮',e:'j',E:'f',lv:'S N H Q J K2 T2 A O2 K2 C D2 Z R G',bg:'linear-gradient(140deg,#1d2a5a,#ff8a3c)',dark:1,
    sky:{top:'#0a0c28',mid:'#20285a',bot:'#5a4a8a',stars:500,moon:{u:0.4,el:34,r:18},hills:[['#1a2448',20,0,0.012],['#141a38',11,0,0.02]],near:36,far:130},
    lights:{hemi:['#a8b4ff','#2a2440',0.58],sun:['#ffd8b0',0.55]},top:'#3f8a6a',dirt:'#4a3a52',plat:'#ffb04a',far:['#28305c','#1c2348'],amb:{kind:'fireflies',color:'#ffd27a',size:0.24,n:90,glow:true,rel:true},
    mkProp(L,P1,rnd){ plProps((g,k,n)=>{ obPart(g,cyl(0.3,0.4,1,8),lam('#5a3a4a'),0,2*k,0,1,4*k,1); obPart(g,sph(1),lam(n%2?'#2f6a5a':'#3a7a62'),0,4.6*k,0,2*k,1.5*k,1.8*k); if(n%2===0){ obPart(g,cyl(0.02,0.02,1,5),lam('#2b2d42'),1.1*k,3.6*k,0.9,1,1.2,1); obPart(g,sph(0.42),matC('plamp'+n%3,()=>new THREE.MeshBasicMaterial({color:['#ff8a3c','#ffd23f','#ff5f7a'][n%3]})),1.1*k,3*k,0.9,1,1.15,1); obPart(g,box(0.4,0.1,0.4),lam('#2b2d42'),1.1*k,3*k+0.5,0.9); } })(L,P1,rnd); for(let x=16;x<L.NW;x+=44){ const pl=new THREE.PointLight('#ffb060',1.1,22,1.6); pl.position.set(x,6,-1); L.scene.add(pl); } }},
  {n:'Volcan Chocolat',ic:'🍫',e:'d',E:'h',lv:'S A D2 K U2 K2 M2 F O2 E2 K2 L X Z R BO G',bg:'linear-gradient(140deg,#5a2a1a,#ff8a4a)',
    sky:{top:'#4a2038',mid:'#b8584a',bot:'#ffc48a',sun:{u:0.6,el:12,r:26,c:'#ffe8c0',glow:'rgba(255,150,90,.85)',gl:7},hills:[['#7a3a34',24,0,0.01],['#5a2828',13,0,0.018]],near:48,far:155},
    lights:{hemi:['#ffe0c8','#6a3a2a',0.64],sun:['#ffd0a0',0.78]},top:'#fff0d8',dirt:'#6a3a22',plat:'#d88a4a',far:['#8a4a3a','#6a342e'],amb:{kind:'embers',color:'#ffb060',size:0.18,n:90,glow:true,rel:true},
    mkProp:plProps((g,k,n)=>{ if(n%3===0){ obPart(g,cone(1.6,1,10),lam('#5a2e1c'),0,1.6*k,0,k,3.2*k,k); obPart(g,cone(1.62,1,10),lam('#fff0d8'),0,2.7*k,0,0.42*k,1.1*k,0.42*k); } else if(n%3===1){ obPart(g,box(0.4,1,0.4),lam('#fff0d8'),0,1.4*k,0,1,2.8*k,1); obPart(g,box(0.42,0.3,0.42),lam('#ff5f7a'),0,1*k,0); obPart(g,box(0.42,0.3,0.42),lam('#ff5f7a'),0,2*k,0); obPart(g,sph(0.7),lam('#ff8fc7'),0,3*k,0); } else { obPart(g,box(1.8,1,1),lam('#7a4628'),0,0.5*k,0,k,k,k); obPart(g,box(1.8,1,1),lam('#8a5432'),0.2,1.5*k,0,0.8*k,k,k); } })},
  {n:'Banquise Étoilée',ic:'🐧',e:'s',E:'j',lv:'S H N X J K2 D2 W F C K2 T2 O2 Q U2 G',bg:'linear-gradient(140deg,#2a4aa8,#a8f0ff)',
    sky:{top:'#0a1a4a',mid:'#2a6ab8',bot:'#b8f0ff',stars:600,nebula:['rgba(80,255,190,.25)','rgba(120,160,255,.2)'],hills:[['#c8e4fa',22,0,0.01],['#a0c8ec',12,0,0.018]],near:50,far:160},
    lights:{hemi:['#e0f4ff','#5a7ab8',0.72],sun:['#ffffff',0.66]},top:'#ffffff',dirt:'#8fc4f0',plat:'#7fd8ff',far:['#b8dcf8','#8fbce8'],amb:{kind:'snow',color:'#ffffff',size:0.2,n:170,rel:true},
    mkProp:plProps((g,k,n)=>{ if(n%3===2){ obPart(g,sph(1),texC('snow'),0,0.2,0,1.8*k,1.6*k,1.4*k); obPart(g,box(0.8,0.9,0.5),lam('#4a6aa8'),0,0.45,1.2*k); } else { for(let j=0;j<3;j++){ obPart(g,cone(1,1,9),lam('#2f7a7a'),0,(1.2+j)*k,0,(1.5-j*0.35)*k,1.6*k,(1.5-j*0.35)*k); obPart(g,cone(1,1,9),lam('#ffffff'),0,(1.6+j)*k,0,(1.05-j*0.28)*k,0.8*k,(1.05-j*0.28)*k); } } })},
  {n:'Fabrique de Jouets',ic:'🧸',e:'d',E:'j',lv:'S Q T2 U2 K2 M2 H O2 E2 K2 D2 F N K Z K2 X BO2 G',bg:'linear-gradient(140deg,#ff5f7a,#4f7bff)',
    sky:{top:'#3a6ae8',mid:'#ffb0d0',bot:'#fff0c8',sun:{u:0.35,el:24,r:22,c:'#fff8d8',glow:'rgba(255,230,180,.8)',gl:7},near:58,far:170},
    lights:{hemi:['#fff4ff','#8a7ab0',0.7],sun:['#fff0d8',0.76]},top:'#ff8fa8',dirt:'#5a8af0',plat:'#ffd23f',far:['#ffc8dc','#c8d0ff'],amb:{kind:'petals',color:'#ffe066',size:0.18,n:90,rel:true},
    mkProp:plProps((g,k,n)=>{ const c=['#ff5f7a','#ffd23f','#4fa8ff','#5fd38a','#b06bff']; if(n%3===0){ for(let j=0;j<3;j++) obPart(g,box(1.4,1.4,1.4),lam(c[(n+j)%5]),(j%2)*0.3-0.15,(0.7+j*1.4)*k,0,k); } else if(n%3===1){ obPart(g,sph(0.9),lam('#c98b5a'),0,0.9*k,0,k,1.05*k,k); obPart(g,sph(0.7),lam('#c98b5a'),0,2.2*k,0,k); for(const s of [-1,1]){ obPart(g,sph(0.28),lam('#a86a3a'),s*0.5*k,2.8*k,0,k); obPart(g,sph(0.08),lam('#1d1846'),s*0.22*k,2.3*k,0.64*k); } obPart(g,sph(0.24),lam('#f0d0a8'),0,2.05*k,0.6*k,k); } else { obPart(g,cyl(0.9,0.9,1,16),lam(c[n%5]),0,0.8*k,0,k,1.6*k,k); obPart(g,cyl(0.95,0.95,0.16,16),lam('#ffffff'),0,1.6*k,0,k); obPart(g,cyl(0.95,0.95,0.16,16),lam('#ffffff'),0,0.1,0,k); } })});

/* ---------- Course de la Jungle : dalles qui tombent, radeaux, flammes, 4 niveaux ----------
   q dalle qui tombe · m radeau qui glisse · j flamme */
Object.assign(JK,{
  F1:['#######','..qqq..','..qOq..','..qqq..','..qOq..','#######'],
  F2:['#######','..q.q..','...q...','..q.q..','...q...','..qOq..','#######'],
  M1:['#######','.......','...m...','.......','#######'],
  M3:['#######','.......','...m...','.......','...m...','.......','#######'],
  J1:['#######','j#j#j#j','#######','#j#j#j#','#######'],
  J2:['#######','jj#o#jj','#######','##jjj##','#######','jj#o#jj','#######'],
  CR:['#######','#o#c#o#','##cbc##','#######','##clc##','#######'],
  CI:['#######','#c#i#c#','#######','##ixi##','#######','#######']});
{ const J=GAMES.jungle;
  J.mkTrap=function(ch,x,z,r,c){ const sc=this.scene, L=this.L||{};
    if(ch==='q'){ const m=mk(box(1.42,0.42,1.42),lam(L.fall||'#d8b070')); m.position.set(x,-0.21,z); sc.add(m); const cr=mk(box(1.0,0.04,0.14),lam('#7a5a3a'),false); cr.position.y=0.22; cr.rotation.y=0.6; m.add(cr); this.traps.push({k:ch,x,z,m,b:this.solid(x-0.75,-0.42,z-0.75,x+0.75,0,z+0.75,null,{trap:1}),s:0,t:0,vy:0}); }
    else if(ch==='m'){ const g=new THREE.Group(); for(let i=0;i<4;i++){ const w=mk(cyl(0.24,0.24,2.6,10),texC('wood','#d8a878')); w.rotation.z=Math.PI/2; w.position.set(0,-0.24,-0.63+i*0.42); g.add(w); } g.position.set(x,0,z); sc.add(g); const b=this.solid(x-1.3,-0.4,z-0.9,x+1.3,0,z+0.9,null,{trap:1}); b.dx=0; b.dz=0; this.traps.push({k:ch,x,z,cx:x,g,b,ph:r*0.35}); }
    else { const n=mk(cyl(0.42,0.5,0.14,12),lam('#3a2a2a')); n.position.set(x,0.05,z); sc.add(n); const fm=new THREE.MeshBasicMaterial({color:'#ffb030',transparent:true,opacity:0.88}); fm.userData.own=true; const f=new THREE.Mesh(cyl(0.16,0.42,2.2,10),fm); f.position.set(x,1.2,z); sc.add(f); this.traps.push({k:ch,x,z,f,ph:(r%2)*1.3}); } };
  J.updTraps=function(dt){ const t=this.time;
    for(const q of this.traps){ if(Math.abs(q.z-P.z)>34) continue;
      if(q.k==='q'){
        if(q.s===0){ if(P.onGround&&P.ground===q.b){ q.s=1; q.t=0.75; sfx('nope'); } }
        else if(q.s===1){ q.t-=dt; q.m.position.x=q.x+Math.sin(t*60)*0.05; if(q.t<=0){ q.s=2; q.t=2.6; q.vy=0; this.gridRemove(q.b); } }
        else { q.t-=dt; q.vy+=22*dt; q.m.position.y-=q.vy*dt; if(q.t<=0){ q.s=0; q.m.position.set(q.x,-0.21,q.z); this.gridAdd(q.b); } } }
      else if(q.k==='m'){ const nx=q.cx+Math.sin(t*1.05+q.ph)*2.7; q.b.dx=nx-q.x; q.x=nx; this.gridRemove(q.b); q.b.x0=nx-1.3; q.b.x1=nx+1.3; this.gridAdd(q.b); q.g.position.x=nx; q.g.position.y=Math.sin(t*2+q.ph)*0.03; }
      else { const k=(t+q.ph)%2.6, on=k<1.1, warn=!on&&k>2.1; q.f.visible=on||warn; q.f.scale.set(on?1:0.4,on?1+Math.sin(t*30)*0.08:0.14,on?1:0.4); q.f.position.y=on?1.2:0.25;
        if(on&&Math.abs(P.x-q.x)<0.62&&Math.abs(P.z-q.z)<0.62&&P.y<2.1) this.hurt(); } } };
}
JLV.push(
  {n:'Marais Brumeux',ic:'🐸',lv:'S C F1 R W K M1 F2 X P K W CR V F1 C K M3 H l P2 G',bg:'linear-gradient(140deg,#3a6a5a,#a8d08a)',water:1,fall:'#b8a060',
   sky:{top:'#4a7a78',mid:'#8fb8a0',bot:'#c8e0b8',sun:{u:0.4,el:14,r:22,c:'#fffbe0',glow:'rgba(240,255,200,.7)',gl:7},hills:[['#4a7a5a',24,0,0.012],['#3a6048',13,0,0.02]],near:20,far:88},
   lights:{hemi:['#e8ffe0','#4a6a50',0.66],sun:['#f4ffd8',0.6]},top:'#7ab84a',side:'#6a5a3a',wall:'#5a6a50',leaf:'#4a8a4a',amb:{kind:'fireflies',color:'#e8ff9a',size:0.2,n:90,glow:true,rel:true}},
  {n:'Volcan Grondant',ic:'🌋',lv:'S CI J1 C K F1 R J2 X K L J1 CR F2 K SW J2 Br C P J1 G',bg:'linear-gradient(140deg,#4a1a1a,#ff7a2f)',dark:1,fall:'#8a5a4a',
   sky:{top:'#1a0810',mid:'#5a1a1a',bot:'#ff8a4a',sun:{u:0.5,el:8,r:28,c:'#ffc080',glow:'rgba(255,110,40,.85)',gl:7},hills:[['#3a1414',32,0,0.01],['#280c0c',18,0,0.018]],near:26,far:105},
   lights:{hemi:['#ffc0a0','#4a1a14',0.6],sun:['#ffb080',0.8]},top:'#7a5a58',side:'#4a2a2a',wall:'#4a3234',leaf:'#6a4a3a',lantern:1,amb:{kind:'embers',color:'#ff9a3a',size:0.2,n:140,glow:true,rel:true}},
  {n:'Cité Engloutie',ic:'🏛️',lv:'S C M1 W CR K M3 SW U W K F1 H X M1 K Br V L CI W C G',bg:'linear-gradient(140deg,#1a8aa8,#a8ffe8)',water:1,fall:'#d0e8e0',
   sky:{top:'#1a6ab8',mid:'#6fd0e8',bot:'#d8fff4',sun:{u:0.35,el:44,r:22,c:'#ffffff',glow:'rgba(220,255,250,.8)',gl:7},hills:[['#6fb8b0',20,0,0.01]],near:32,far:125},
   lights:{hemi:['#f0ffff','#5a9aa0',0.72],sun:['#ffffff',0.78]},top:'#86c8b8',side:'#6a9898',wall:'#7aa0a0',leaf:'#3aa88a',amb:{kind:'rise',color:'#ffffff',size:0.18,n:90,rel:true}},
  {n:'Cime des Étoiles',ic:'🌌',lv:'S J1 F2 CR K M3 P2 SW J2 K H F1 L CI K M3 Br F2 X K SW J1 F1 C G',bg:'linear-gradient(140deg,#140a3a,#ff6bd6)',dark:1,fall:'#8f7bff',
   sky:{top:'#050214',mid:'#1a0f48',bot:'#4a2a8a',stars:1100,nebula:['rgba(255,107,214,.24)','rgba(95,251,241,.18)'],moon:{u:0.5,el:26,r:22},near:26,far:115},
   lights:{hemi:['#c8b8ff','#2a1a50',0.58],sun:['#e0d8ff',0.6]},top:'#6a5ac0',side:'#3a2a70',wall:'#4a3a88',leaf:'#8f5ad8',lantern:1,amb:{kind:'dust',color:'#ffd6ff',size:0.2,n:130,glow:true,rel:true}});

/* ---------- Turbo Bolides : 3 circuits et 3 coupes ---------- */
RC_CIRC.champi={n:'Forêt des Champignons',ic:'🍄',sign:'CHAMPI TURBO',build:'buildChampi',fog:['#5ac0a0','#d8ffd8',80,420],
  pts:[[0,0,0],[80,-4,0],[150,2,2],[196,40,5],[188,92,8],[140,112,6],[100,88,3],[62,112,1],[80,160,2],[40,196,4],[-20,180,2],[-40,130,0],[-92,118,3],[-130,160,6],[-182,130,5],[-188,66,2],[-140,20,0],[-70,-2,0]],
  sky:{top:'#2f9a9a',mid:'#8fe0c0',bot:'#f0ffd8',under:'#b8f0c8',sun:{u:0.3,el:34,r:20,c:'#fffbe0',glow:'rgba(250,255,210,.8)',gl:7},hills:[['#6fc88a',38,0,0.006],['#4fa86a',22,0,0.012]],near:80,far:420},
  light:{hemi:['#f4ffe8','#5a8a5a',0.76],sun:['#fff8d8',0.92],dir:[25,38,12]},road:{base:'#4a4458',wall:['#ff4f5f','#ffffff','#ffd23f','#ffffff']}};
RC_CIRC.bonbon={n:'Pays des Bonbons',ic:'🍬',sign:'BONBON TURBO',build:'buildBonbon',fog:['#ffb0dc','#fff0f8',85,430],bloom:0.5,bloomTh:0.8,
  pts:[[0,0,1],[86,2,1],[150,-14,3],[204,14,6],[206,74,9],[160,104,6],[168,160,3],[112,190,1],[60,158,3],[20,110,6],[-34,126,8],[-60,180,5],[-128,186,2],[-176,140,1],[-160,84,3],[-186,30,5],[-130,-6,3],[-64,-4,1]],
  sky:{top:'#7fa8ff',mid:'#ffb8e0',bot:'#fff0d8',under:'#ffd0e8',sun:{u:0.25,el:26,r:22,c:'#fff8e0',glow:'rgba(255,220,240,.85)',gl:7},hills:[['#ffc8e4',36,0,0.007],['#ff9fcf',20,0,0.013]],near:85,far:430},
  light:{hemi:['#fff4fc','#c88ab0',0.78],sun:['#fff0e8',0.88],dir:[-25,38,15]},road:{base:'#7a4a5a',wall:['#ff5fa8','#ffffff','#5fd8ff','#ffffff']}};
RC_CIRC.orbite={n:'Anneau de l\'Espace',ic:'🪐',sign:'ORBITE TURBO',build:'buildOrbite',night:1,fog:['#0a0620','#1a1048',120,520],bloom:0.95,bloomTh:0.6,
  pts:[[0,0,10],[90,-6,10],[158,14,14],[196,66,20],[160,118,24],[96,120,20],[60,160,16],[0,190,14],[-66,170,18],[-90,112,24],[-150,96,20],[-186,50,14],[-150,4,10],[-70,-6,10]],
  sky:{top:'#030112',mid:'#0e0830',bot:'#241458',under:'#0a0624',stars:1400,nebula:['rgba(255,79,216,.24)','rgba(90,140,255,.24)','rgba(43,255,213,.14)'],planet:{u:0.62,el:22,r:58,c:'#ffb86b',glow:'rgba(255,190,120,.35)',ring:'rgba(255,235,210,.75)',band:'rgba(140,60,30,.25)'},near:120,far:520},
  light:{hemi:['#b8b0ff','#1a1040',0.62],sun:['#ffffff',0.85],dir:[20,40,-10]},road:{base:'#26244a',wall:['#2bffd5','#7f8cff','#ff4fd8','#7f8cff']}};
const RC_CUPS=[{id:'terre',ic:'🥉',n:'Coupe de la Terre',order:['ville','desert','neige']},{id:'feu',ic:'🥈',n:'Coupe du Feu et de l\'Eau',order:['nuit','volcan','plage']},{id:'reve',ic:'🥇',n:'Coupe des Rêves',order:['champi','bonbon','orbite']}];
{ const R=GAMES.race;
  const nearF=T=>(x,z,r)=>{ for(let i=0;i<T.N;i+=3){ const dx=x-T.px[i], dz=z-T.pz[i]; if(dx*dx+dz*dz<r*r) return true; } return false; };
  /* pose n objets au hasard hors de la piste : fn(i) donne un groupe fait une fois, copié en instances */
  const scatter=(R_,rnd,n,r,parts,sMin,sMax,y)=>{ const near=nearF(R_.T), L=[]; for(let t=0;t<n*12&&L.length<n;t++){ const x=-270+rnd()*540, z=-100+rnd()*380, s=sMin+rnd()*(sMax-sMin); if(near(x,z,r+s)) continue; L.push([x,z,s,rnd()*TAU]); }
    const mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), rel=new THREE.Matrix4(), e=new THREE.Euler();
    for(const [geo,mat,px,py,pz,sx,sy,sz,rz] of parts){ const im=new THREE.InstancedMesh(geo,mat,L.length); rel.compose(new THREE.Vector3(px,py,pz),new THREE.Quaternion().setFromEuler(e.set(0,0,rz||0)),new THREE.Vector3(sx,sy,sz));
      L.forEach(([x,z,s,a],i)=>{ q.setFromAxisAngle(up,a); mtx.compose(v.set(x,y||0,z),q,sv.set(s,s,s)); mtx.multiply(rel); im.setMatrixAt(i,mtx); }); im.instanceMatrix.needsUpdate=true; im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false; R_.scene.add(im); }
    return L; };
  const ground=(R_,kind,col)=>{ const gr=new THREE.Mesh(new THREE.PlaneGeometry(900,700),texMat(kind,col,120,90)); gr.geometry.userData.own=true; gr.rotation.x=-Math.PI/2; gr.position.set(10,-0.06,100); gr.receiveShadow=true; R_.scene.add(gr); };
  const chevrons=(R_,col)=>{ const T=R_.T; for(let i=0;i<T.N;i+=40){ if(Math.abs(T.k[i])<0.01) continue; const s2=T.k[i]>0?1:-1, sg=textSprite(256,128,2.4); setSprite(sg,T.k[i]>0?'◀◀':'▶▶',col,'#ffffff'); sg.position.set(T.px[i]+T.nx[i]*s2*(RC_HW+3.2),T.py[i]+2.4,T.pz[i]+T.nz[i]*s2*(RC_HW+3.2)); R_.scene.add(sg); } };
  R.buildChampi=function(){ const rnd=mulberry32(41); ground(this,'meadow','#c8f0b0');
    const cap=(c)=>[[cyl(0.5,0.75,1,12),lam('#fff4e0'),0,2.2,0,1,4.4,1],[sph(1),lam(c),0,4.6,0,2.6,1.5,2.6],[sph(0.4),lam('#ffffff'),1.3,5.5,0.6,1,0.6,1],[sph(0.4),lam('#ffffff'),-1.1,5.6,-0.9,1,0.6,1],[sph(0.4),lam('#ffffff'),0.1,6,0.9,1,0.6,1]];
    scatter(this,rnd,42,16,cap('#ff4f5f'),1,3.4); scatter(this,rnd,34,16,cap('#ffb020'),0.8,2.6); scatter(this,rnd,26,17,cap('#8f7bff'),1.2,4.2);
    scatter(this,rnd,90,13,[[cyl(0.4,0.5,1,8),lam('#8a5a33'),0,2,0,1,4,1],[sph(1),lam('#3fae5a'),0,5,0,2.6,2.4,2.6]],0.8,1.7); scatter(this,rnd,70,12,[[sph(1),texC('stone','#a8c0a0'),0,0.3,0,1.4,0.9,1.1]],0.6,2);
    this.pillars('#d8c8b0'); chevrons(this,'rgba(255,79,95,.95)'); addAmb(this,{kind:'petals',color:'#fff3a0',size:0.2,n:120,w:120,h:18,rel:true}); addClouds(this,10,[60,200],[70,100],[-140,280]); };
  R.buildBonbon=function(){ const rnd=mulberry32(53); ground(this,'snow','#f2a8cc');
    const lol=c=>[[cyl(0.14,0.14,1,8),lam('#ffffff'),0,2.6,0,1,5.2,1],[cyl(1,1,1,20),lam(c),0,5.8,0,1.7,0.5,1.7,0],[cyl(1,1,1,20),lam('#ffffff'),0,5.8,0,1.1,0.54,1.1,0],[cyl(1,1,1,20),lam(c),0,5.8,0,0.6,0.58,0.6,0]].map((p,i)=>i?[p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],Math.PI/2]:p);
    scatter(this,rnd,36,14,lol('#ff5fa8'),1,2.4); scatter(this,rnd,30,14,lol('#5fc8ff'),1,2.4); scatter(this,rnd,24,14,lol('#ffb020'),1,2.2);
    const cane=[[cyl(0.35,0.35,1,10),texC('candy'),0,3,0,1,6,1],[sph(0.36),lam('#ff7ab8'),0,6,0,1,1,1],[cyl(0.35,0.35,1,10),texC('candy'),0.9,6.1,0,1,1.8,1,Math.PI/2],[cyl(0.35,0.35,1,10),texC('candy'),1.8,5.4,0,1,1.4,1]]; scatter(this,rnd,34,14,cane,0.8,2);
    scatter(this,rnd,44,16,[[cyl(1.6,1.3,1,14),texC('wood','#ffc890'),0,0.7,0,1,1.4,1],[sph(1.7),lam('#ff9fd0'),0,1.9,0,1,0.8,1],[sph(1.2),lam('#fff0f8'),0,2.9,0,1,0.75,1],[sph(0.42),lam('#e6303f'),0,3.9,0,1,1,1]],0.9,2.8); scatter(this,rnd,80,12,[[sph(0.8),lam('#8fe8c8'),0,0.5,0,1,0.8,1]],0.5,1.4);
    this.pillars('#ffd8ec'); chevrons(this,'rgba(255,95,168,.95)'); addAmb(this,{kind:'petals',color:'#ffffff',size:0.2,n:130,w:120,h:18,rel:true}); addClouds(this,14,[60,200],[60,95],[-140,280]); };
  R.buildOrbite=function(){ const sc=this.scene, T=this.T, rnd=mulberry32(67), mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sv=new THREE.Vector3(), e=new THREE.Euler();
    /* météorites tout autour, planètes et arches lumineuses au-dessus de la piste */
    const near=nearF(T), A=[]; for(let t=0;t<900&&A.length<170;t++){ const x=-300+rnd()*620, z=-150+rnd()*480, y=-50+rnd()*110, s=1.5+rnd()*8; if(near(x,z,18+s)&&y>-12) continue; A.push([x,y,z,s]); }
    const im=new THREE.InstancedMesh(oct(1),texC('stone','#8a7ac8'),A.length); A.forEach(([x,y,z,s],n)=>{ q.setFromEuler(e.set(rnd()*3,rnd()*3,rnd()*3)); mtx.compose(v.set(x,y,z),q,sv.set(s,s*0.8,s*1.1)); im.setMatrixAt(n,mtx); }); im.instanceMatrix.needsUpdate=true; im.frustumCulled=false; sc.add(im);
    [['#ff8fc7',34,-140,40,300],['#5fd8ff',24,230,60,200],['#8fff9a',18,-240,30,-60],['#ffd23f',14,60,75,60]].forEach(([c,r,x,y,z])=>{ const p=mk(sph(1),lam(c),false); p.scale.setScalar(r); p.position.set(x,y,z); sc.add(p); const rg=new THREE.Mesh(obGeo(new THREE.TorusGeometry(r*1.6,r*0.09,6,48)),lam('#fff0d8')); rg.rotation.x=1.25; rg.position.copy(p.position); sc.add(rg); });
    const cols=['#2bffd5','#ff4fd8','#ffd23f','#7f8cff']; for(let k=0,i=30;i<T.N-20;i+=46,k++){ const g=new THREE.Mesh(geoC('rcArc',()=>new THREE.TorusGeometry(RC_HW+3,0.35,8,30,Math.PI)),matC('rcArc'+k%4,()=>new THREE.MeshBasicMaterial({color:cols[k%4]}))); g.position.set(T.px[i],T.py[i]-0.4,T.pz[i]); g.rotation.y=Math.atan2(T.tx[i],T.tz[i]); sc.add(g); }
    sc.add(rcRibbon(T,RC_HW+1.4,-RC_HW-1.4,-1.25,-1.25,12,rcOwn(new THREE.MeshLambertMaterial({color:'#3a3478',side:THREE.DoubleSide}))));
    sc.add(rcRibbon(T,RC_HW+1.9,RC_HW+1.5,-0.6,-0.6,12,rcOwn(new THREE.MeshBasicMaterial({color:'#2bffd5',side:THREE.DoubleSide})))); sc.add(rcRibbon(T,-RC_HW-1.5,-RC_HW-1.9,-0.6,-0.6,12,rcOwn(new THREE.MeshBasicMaterial({color:'#ff4fd8',side:THREE.DoubleSide}))));
    addAmb(this,{kind:'dust',color:'#d8d0ff',size:0.3,n:220,glow:true,w:140,h:50,rel:true}); };
  /* menu du championnat : trois coupes, la suivante s'ouvre quand on gagne la précédente */
  R.cupMenu=function(){ const won=S.race.cups||{}; openChoice({title:'🏆 Quelle coupe ?',sub:'Finis dans les 3 premiers pour ouvrir la coupe suivante.',close:false,
      items:RC_CUPS.map((c,i)=>{ const lock=i>0&&!(won[RC_CUPS[i-1].id]>0); return {ic:c.ic,t:c.n,d:lock?'Finis sur le podium de la '+RC_CUPS[i-1].n:c.order.map(k=>RC_CIRC[k].ic).join(' → ')+(won[c.id]?' · '+['','👑 gagnée','2e','3e'][won[c.id]]:''),lock,cb:()=>{ RC_CHAMP.on=true; RC_CHAMP.cup=c.id; RC_CHAMP.order=c.order.slice(); RC_CHAMP.i=0; RC_CHAMP.pts={}; RC_CHAMP.cont=false; this.useCirc(RC_CHAMP.order[0]); }}; }).concat([{ic:'⬅️',t:'Retour',d:'Changer de mode',cb:()=>this.raceMenu()}])}); };
}
