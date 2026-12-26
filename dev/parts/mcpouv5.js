/* =========================================================
   65. Monde de Blocs : le « Méga coup » 👊 et Biscoto 💪
   - Biscoto : hercule de cirque inventé pour Blocs Mahé (moustaches,
     maillot rayé, gants géants). Costume gratuit (`lib:1`) ajouté à la
     FIN de CSK ; touche dans la palette (`M.heGo('biscoto')`).
   - Méga coup : pouvoir « poing », à la fin de PWK, offert avec le
     premier. Garder appuyé = charger (`this.pg`, 0 à 1), lâcher =
     un gant géant sur ressort (`this.pgF`). Coup bien chargé : les
     monstres montent dans le ciel puis éclatent en étoiles (`pgSky`).
     Biscoto (`pg:1`) charge plus vite et frappe plus loin.
     Les blocs, les animaux et les villageois ne risquent rien.
   - En ligne : {pw:'poing',a:[x,y,z,dx,dz,niveau,charge]}.
   - S.mc.fo.pg = monstres envoyés dans le ciel (trophées).
   ========================================================= */
PWK.push('poing');
PW.poing={n:'Méga coup',s:'Boum !',de:'du méga coup',ic:'👊',c:'#19b8a6',cost:8,cd:0.45,price:80,d:'Garde le bouton appuyé pour charger, puis lâche : BOUM ! Un gant géant envoie les monstres dans le ciel.'};
for(const [k,l] of Object.entries({poing:['#ffffff','#fff0b0','#ffc93c'],vent_poing:['#ffffff','#d9fff9','#7fe6da'],pgst:['#ffffff','#ffe14a','#ffb72e']})) PWP[k]=l.map(pwRgb);
HPW.biscoto='poing';
HFO.push({n:'Méga coup',ic:'👊',p:'Boum',el:['poing'],hit:6,pg:1,d:'Ton méga coup se charge plus vite et part plus loin.'}); HNB[5]=HFO.length;
CS.biscoto={n:'Biscoto',ic:'💪',hr:1,lib:1,el:['poing'],price:0,pg:1,hit:10,arm:0.5,soft:1,d:'L\'homme le plus fort du cirque ! Un seul méga coup, et les monstres s\'envolent jusqu\'aux étoiles.',mk(){ const c='#fff6e3', n='#27406e', t='#19b8a6', d='#0f8f82', g='#ffc93c', h='#e2672a', b='#8a4b22';
  const o={b:[[0.84,0.4,0.5,c,0,1.15,0],[0.72,0.36,0.42,c,0,0.84,0],[0.85,0.07,0.51,n,0,1.29,0],[0.85,0.07,0.51,n,0,1.14,0],[0.85,0.07,0.51,n,0,0.99,0],[0.73,0.06,0.43,n,0,0.86,0],[0.76,0.15,0.47,b,0,0.71,0],[0.24,0.21,0.04,g,0,0.71,0.245],...emb('etoile',b,0.71,0.27,0.026)],
    a:[[0.31,0.28,0.33,c,0,-0.04,0],[0.32,0.07,0.34,n,0,-0.04,0],[0.42,0.1,0.44,g,0.03,-0.25,0],[0.52,0.46,0.56,t,0.05,-0.51,0.03],[0.44,0.1,0.05,d,0.05,-0.62,0.32],[0.16,0.24,0.18,d,-0.2,-0.46,0.22],[0.2,0.2,0.03,g,0.05,-0.43,0.315]],
    l:[[0.335,0.34,0.35,n,0,-0.17,0],[0.3,0.14,0.31,c,0,-0.38,0],[0.36,0.24,0.45,b,0,-0.55,0.03],[0.37,0.05,0.46,g,0,-0.44,0.03]]};
  o.h=[[0.58,0.11,0.58,h,0,0.29,0],[0.6,0.34,0.09,h,0,0.12,-0.27],[0.36,0.17,0.2,h,0,0.41,0.15],[0.22,0.14,0.15,h,0.05,0.54,0.2],...symX([[0.06,0.24,0.32,h,0.28,0.13,-0.08],[0.16,0.05,0.04,h,0.13,0.155,0.275],[0.2,0.1,0.07,h,0.1,-0.09,0.3],[0.13,0.08,0.07,h,0.25,-0.05,0.3],[0.07,0.16,0.07,h,0.32,0.03,0.3],[0.1,0.06,0.07,h,0.285,0.12,0.3]])]; return o; }};
CSK.push('biscoto');

/* bras tiré en arrière pendant la charge, gant qui grossit au départ, et les gros bras de Biscoto */
{ const aa=animAvatar; animAvatar=function(A,dt,spd,gr){ const r=aa.apply(this,arguments);
    if(A.pgc>0){ const q=A.pgc; A.arms[1].rotation.x=0.5+q*0.75+Math.sin(A.t*46)*0.07*q; A.arms[0].rotation.x=lerp(A.arms[0].rotation.x,-1.25,damp(16,dt)); const s=1+q*0.28; A.arms[1].scale.set(s,s,s); A._pg=1; }
    else if(A.pgp>0){ A.pgp-=dt; const q=Math.max(0,A.pgp)/0.38, s=1+q*0.6; A.arms[1].rotation.x=-1.58+(1-q)*0.4; A.arms[0].rotation.x=0.7*q; A.arms[1].scale.set(s,s,s); A._pg=1; }
    else if(A._pg){ A._pg=0; A.arms[1].scale.set(1,1,1); }
    if(A.cst&&A.cst.k==='biscoto'){ if(A.hpo>0){ const s=Math.sin(A.t*15)*0.16; A.arms[0].rotation.x=A.arms[1].rotation.x=0; A.arms[0].rotation.z=2.25+s; A.arms[1].rotation.z=-2.25-s; A.head.rotation.x=0; A._bi=1; } else if(A._bi){ A._bi=0; A.arms[1].rotation.z=0; } } else if(A._bi){ A._bi=0; A.arms[1].rotation.z=0; }
    return r; }; }

{ const M=GAMES.mc, inf=g=>g.mode==='creative', CRI=['BOUM !','PAF !','BADABOUM !','ZOU !','HOP LÀ !'];
  QT.push({k:'mega',ic:'👊',t:n=>'Envoyer '+n+' monstres dans le ciel',lo:3,hi:7,per:8});
  { const nq=M.newQuest; M.newQuest=function(){ let q; for(let i=0;i<12;i++){ q=nq.apply(this,arguments); if(!(q.k==='mega'&&!pwS().own.length)) break; } return q; }; }
  /* ---------------- charger, puis lâcher ---------------- */
  M.pgMax=function(){ return inf(this)?1:clamp((this.pwE-PW.poing.cost)/(this.cosEl('poing')?9:18),0,1); };
  M.pgDown=function(){ if(this.pg||this.pwCd>0||!this.pwOk()||(PA&&PA.rb)) return; if(!inf(this)&&this.pwE<PW.poing.cost){ this.pwNo(); return; } this.pg={t:0,q:0,n:0}; };
  M.pgOff=function(){ this.pg=null; if(PA) PA.pgc=0; };
  M.pgUp=function(){ const g=this.pg; if(!g) return; this.pgOff(); if(!this.pwOk()||this.anV) return; const c=Math.max(0.12,Math.min(g.q,this.pgMax())), [dx,,dz]=this.pwDir(14), l=Math.hypot(dx,dz)||1; if(!inf(this)) this.pwE=Math.max(0,this.pwE-PW.poing.cost-c*(this.cosEl('poing')?9:18)); this.pwCd=PW.poing.cd; P.yaw=Math.atan2(dx,dz); PA.pgp=0.38;
    const a=[P.x,P.y,P.z,dx/l,dz/l,pwLv('poing'),c].map(v=>Math.round(v*100)/100); this.pwGo('poing',a,true); if(this.netR) netMsg({pw:'poing',a}); this.pwXp('poing'); };
  M.pgTick=function(dt){ const g=this.pg; if(g){ if(!this.pwOk()||this.anV||this.pwSel()!=='poing'||(PA&&PA.rb)) this.pgOff(); else { const K=this.cosP(), v=K&&K.pg?1.6:1; g.t+=dt; const b=Math.min(1,g.t/1.1*v), m=this.pgMax(); g.q=Math.min(b,Math.max(0.12,m)); PA.pgc=Math.max(0.01,g.q); this.wg&&(this.wg.air=0);
        const hx=P.x-Math.cos(P.yaw)*0.5-Math.sin(P.yaw)*0.35, hz=P.z+Math.sin(P.yaw)*0.5-Math.cos(P.yaw)*0.35; g.f=(g.f||0)+dt*(12+g.q*26); while(g.f>1){ g.f--; const a=rand(0,TAU), r=1.1; this.pwFx(hx+Math.cos(a)*r,P.y+1.1+rand(-0.7,0.7),hz+Math.sin(a)*r,-Math.cos(a)*4,0,-Math.sin(a)*4,0,0.26,0.05+g.q*0.07,0.05,g.q>0.95?'pgst':'vent_poing'); }
        const k=Math.floor(g.q*5); if(k>g.n){ g.n=k; tone(220+k*110,300+k*130,0.09,'triangle',0.04); if(k===5){ sfx('coin'); vib(25); if(!this._pgT){ this._pgT=1; toast('👊 Chargé à fond ! Lâche !'); } } } } }
    if(this.pgF) for(const f of this.pgF){ if(!f.on) continue; f.t+=dt; const u=f.t/f.d, k=u<0.32?Math.sin(u/0.32*Math.PI/2):u<0.5?1:Math.max(0,1-(u-0.5)/0.5), L=0.6+f.L*k; if(u>=1){ f.on=0; f.g.visible=f.r.visible=f.s.visible=false; continue; }
      f.g.position.set(f.x+f.dx*L,f.y,f.z+f.dz*L); f.r.position.set(f.x+f.dx*0.4,f.y,f.z+f.dz*0.4); f.r.scale.set(f.k*0.7,f.k*0.7,Math.max(0.05,L-0.4)); if(u<0.32&&Math.random()<dt*60) this.pwFx(f.g.position.x,f.y+rand(-0.5,0.5),f.g.position.z,rand(-2,2),rand(-1,2),rand(-2,2),2,0.4,0.14,0.2,'vent_poing');
      const q=Math.min(1,f.t/0.12), z=(1.1+f.c*1.2)*(q<1?q*1.2:1); f.s.visible=f.c>0.3; f.s.scale.set(z*2.67,z,1); f.s.position.set(f.x+f.dx*f.L*0.7,f.y+1.7+f.c+f.t*0.8,f.z+f.dz*f.L*0.7); f.s.material.opacity=Math.min(1,(1-u)*2.5); }
    if(this.pgS&&this.pgS.length){ for(const s of this.pgS){ s.t+=dt; const e=s.e; if(e.dead){ s.t=9; continue; } if(s.t<0.95){ e.vy=Math.max(e.vy||0,17-s.t*9); e.vx=s.vx; e.vz=s.vz; e.stun=this.time+1; if(e.m&&e.m.rotation) e.m.rotation.y+=dt*16; if(Math.random()<dt*30) this.pwFx(e.x,e.y+0.4,e.z,rand(-0.5,0.5),-2,rand(-0.5,0.5),0,0.6,0.2,0.32,'vent_poing'); } else { for(let i=0;i<16;i++) this.pwFx(e.x,e.y+1,e.z,rand(-5,5),rand(-4,5),rand(-5,5),2,rand(0.5,0.9),0.18,0.1,'pgst'); tone(1300,2100,0.22,'triangle',0.05); if(s.me) e.byP=true; e.hp=0; this.killMob(e); if(s.me){ const W=foS(); W.pg=(W.pg|0)+1; this.evt('mega'); saveSoon(); } s.t=9; } } this.pgS=this.pgS.filter(s=>s.t<9); } };
  /* ---------------- le coup : pareil chez soi et chez les copains ---------------- */
  const GLO=[[0.9,0.8,0.8,'#19b8a6',0,0,0.1],[0.8,0.7,0.2,'#22cdb9',0,0,0.55],[0.78,0.12,0.06,'#0f8f82',0,-0.12,0.66],[0.26,0.4,0.36,'#0f8f82',-0.5,0.1,0.18],[0.74,0.66,0.2,'#ffc93c',0,0,-0.36],[0.4,0.4,0.05,'#ffc93c',0,0.12,0.68]], RES=[]; for(let i=0;i<10;i++) RES.push([0.62,0.12,0.05,i%2?'#c9d2e3':'#8d99b3',0,i%2?0.17:-0.17,i/10+0.03],[0.12,0.42,0.05,i%2?'#aab5cb':'#e6ebf5',i%2?0.26:-0.26,0,i/10+0.07]);
  M.pgPool=function(){ const L=this.pgF||(this.pgF=[]); let f=L.find(q=>!q.on); if(!f&&L.length<4){ const s=textSprite(256,96,1); f={on:0,g:mk(voxGeo('pgglo',GLO),voxMat()),r:mk(voxGeo('pgres',RES),voxMat(),false),s}; for(const o of [f.g,f.r,f.s]){ o.visible=false; this.scene.add(o); } L.push(f); } return f||L[0]; };
  M.go_poing=function(a,me){ const [x,y,z,dx,dz]=a, lv=clamp(Math.round(a[5]),1,3), c=clamp(a[6],0.1,1), C=me&&this.cosP(), hero=!!(C&&C.pg), R=(3+c*(6+lv*1.5))*(hero?1.25:1), full=c>0.85, near=Math.hypot(x-P.x,z-P.z)<45;
    const f=this.pgPool(); if(f&&near){ Object.assign(f,{on:1,t:0,d:0.42+c*0.3,x,y:y+1.05,z,dx,dz,L:R,c,k:0.55+c*0.85}); f.g.visible=f.r.visible=true; f.g.scale.setScalar(f.k); const yaw=Math.atan2(dx,dz); f.g.rotation.set(0,yaw,0); f.r.rotation.set(0,yaw,0); setSprite(f.s,c>0.3?CRI[Math.floor(Math.random()*CRI.length)]:'',full?'#ffc93c':'#ffffff','#1d1846'); }
    if(near){ pwNoise(0.18+c*0.3,900,120,0.8,0.08+c*0.1); tone(170-c*40,45,0.2+c*0.25,'sine',0.09+c*0.06); tone(500,900,0.12,'triangle',0.03,0.08); if(me) vib(20+Math.round(c*70)); const n=Math.round(10+c*22); for(let i=0;i<n;i++){ const w=rand(-0.5,0.5), v=R*rand(1.4,3); this.pwFx(x+dx*0.8,y+rand(0.3,1.7),z+dz*0.8,(dx+dz*w)*v,rand(0,3),(dz-dx*w)*v,2,rand(0.25,0.5),0.14,0.26,i%3?'poing':'vent_poing'); } }
    for(const T of this.pwTargets(x,z,R)){ const ax=T.x-x, az=T.z-z, l=Math.hypot(ax,az)||1, dot=(ax*dx+az*dz)/l; if((dot<0.55&&l>2.2)||(dot<-0.2)||Math.abs(T.y-y-0.9)>4.5+T.r) continue; const e=T.e, ux=ax/l*0.6+dx*0.4, uz=az/l*0.6+dz*0.4;
      if(e&&(full||(hero&&c>0.5))){ if(e.dead||(this.pgS||[]).some(s=>s.e===e)) continue; e.web=0; e.root=0; this.pwHit(T,0,{me,kx:ux*6,kz:uz*6,ky:18,kb:1}); (this.pgS=this.pgS||[]).push({e,t:0,me,vx:ux*6,vz:uz*6}); }
      else this.pwHit(T,(5+c*13)*(1+(lv-1)*0.25)*(hero?1.4:1),{me,kx:ux*(7+c*9),kz:uz*(7+c*9),ky:5+c*7,kb:0.5}); } };
  { const pd=M.pwDown; M.pwDown=function(){ if(!this.anV&&this.pwX&&this.pwSel()==='poing'){ this.pwPal(false); if(this.pwOk()) this.pgDown(); return; } return pd.apply(this,arguments); }; }
  { const pu=M.pwUp; M.pwUp=function(){ if(this.pg) this.pgUp(); return pu.apply(this,arguments); }; }
  { const pt=M.pwTick; M.pwTick=function(dt){ const r=pt.apply(this,arguments), W=pwS(); this.pgTick(dt); if(W.own.length&&W.own.indexOf('poing')<0){ W.own.push('poing'); saveSoon(); setTimeout(()=>{ if(G===this&&!this.panel) banner('🎁 Cadeau : le 👊 méga coup ! Touche 🔄 pour le choisir'); },10500); } return r; }; }
  const vide=g=>{ g.pgOff(); for(const s of g.pgS||[]) if(!s.e.dead){ s.e.hp=0; s.e.dead=true; } g.pgS=[]; for(const f of g.pgF||[]) for(const o of [f.g,f.r,f.s]) g.scene.remove(o); g.pgF=[]; if(PA){ PA.pgp=0; if(PA.arms) for(const a of PA.arms) if(a.scale) a.scale.set(1,1,1); } };
  { const st=M.start; M.start=function(){ this.pg=null; this.pgF=[]; this.pgS=[]; return st.apply(this,arguments); }; }
  { const pf=M.pwFlush; M.pwFlush=function(){ vide(this); return pf.apply(this,arguments); }; }
}
TROS.push({id:'pg1',ic:'👊',t:'Bon voyage !',d:'Envoie 10 monstres dans le ciel avec le méga coup',n:10,c:100,v:()=>foS().pg||0},{id:'pg2',ic:'🌠',t:'Jusqu\'aux étoiles',d:'Envoie 50 monstres dans le ciel',n:50,c:300,v:()=>foS().pg||0});
