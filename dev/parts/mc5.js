/* =========================================================
   30. Monde de Blocs : routes pour conduire, aéroports avec
       pistes d'atterrissage, océans profonds (gravier, coraux,
       épaves avec trésor), voiture garée près de l'île
   ========================================================= */
mdef(43,'Asphalte',49,{hard:1.4,c:'#3a3b40'});
mdef(44,'Peinture blanche',50,{hard:1.4,c:'#f2f2f2'});
mdef(45,'Béton',51,{hard:1.6,c:'#b9bcc4'});
mdef(46,'Gravier',52,{hard:0.6,c:'#6f6a66'});
mdef(47,'Feu de piste',53,{hard:0.5,glow:1,c:'#ff4f4f'});
{ const ba=mcBuildAtlas; let done=false;
  mcBuildAtlas=function(){ const t=ba.apply(this,arguments); if(done||!mcAtlasC) return t; done=true;
    const g=mcAtlasC.getContext('2d'), rnd=mulberry32(4321), ri=n=>Math.floor(rnd()*n);
    const T=(i,fn)=>{ const ox=(i%8)*16, oy=Math.floor(i/8)*16; fn((x,y,col)=>{ if(x<0||y<0||x>15||y>15) return; g.fillStyle=col; g.fillRect(ox+x,oy+y,1,1); }); };
    const nz=(P,r,gg,b,v)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const f=1+(rnd()-0.5)*v; P(x,y,'rgb('+Math.round(r*f)+','+Math.round(gg*f)+','+Math.round(b*f)+')'); } };
    T(49,P=>{ nz(P,58,59,64,0.22); for(let i=0;i<14;i++) P(ri(16),ri(16),'#55565c'); });
    T(50,P=>{ nz(P,240,240,236,0.06); for(let i=0;i<4;i++) P(ri(16),ri(16),'#d6d6d2'); });
    T(51,P=>{ nz(P,185,188,196,0.1); for(let k=0;k<16;k++){ P(k,0,'#9a9da5'); P(0,k,'#9a9da5'); } });
    T(52,P=>{ nz(P,111,106,102,0.3); for(let i=0;i<22;i++) P(ri(16),ri(16),rnd()<0.5?'#8d8580':'#4f4a47'); });
    T(53,P=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const d=Math.hypot(x-7.5,y-7.5); P(x,y,d<3?'#fff2f2':d<5.5?'#ff4f4f':'#3a3b40'); } });
    t.needsUpdate=true; return t; }; }
{ const M=GAMES.mc, RD={sp:160,o:92,hw:3};
  M.roadRX=function(k,Z){ return RD.o+RD.sp*k+Math.round((vnoise(this.seed+51+k*7,0,Z,70)-0.5)*28); };
  M.roadRZ=function(m,X){ return RD.o+RD.sp*m+Math.round((vnoise(this.seed+53+m*7,X,0,70)-0.5)*28); };
  // la route qui passe sur cette colonne : écart au centre, sens, position le long de la route, centre
  M.roadOf=function(X,Z){ const k=Math.round((X-RD.o)/RD.sp), cx=this.roadRX(k,Z), m=Math.round((Z-RD.o)/RD.sp), cz=this.roadRZ(m,X), a=Math.abs(X-cx)<=RD.hw, b=Math.abs(Z-cz)<=RD.hw;
    if(!a&&!b) return null; if(a&&b) return {d:Math.max(Math.abs(X-cx),Math.abs(Z-cz)),both:true,run:Z,cx,cz};
    return a?{d:X-cx,run:Z,cx,cz:Z}:{d:Z-cz,run:X,cx:X,cz}; };
  // hauteur de la chaussée : terrain lissé sur 24 blocs autour du centre de la route, jamais sous l'eau
  M.roadY=function(X,Z){ let s=0; for(let a=-12;a<=12;a+=6) for(let b=-12;b<=12;b+=6) s+=Math.max(MSEA,this.hNew(X+a,Z+b)); return clamp(Math.round(s/25),MSEA+1,MCH-12); };
  M.stampRoad=function(W,x,z,X,Z,bridge){
    if(this.ocSafe&&this.ocSafe.has(ck(X>>4,Z>>4))) return;
    const r=this.roadOf(X,Z); if(!r) return; const h=this.hNew(X,Z), wet=h<MSEA; if(wet!==!!bridge) return;
    if(Math.max(Math.abs(X-MCW/2),Math.abs(Z-MCD/2))<MCW/2+2) return;
    const y=this.roadY(r.cx,r.cz), I=yy=>(yy*16+z)*16+x, ad=Math.abs(r.d), edge=ad===RD.hw&&!r.both, run=((r.run%48)+48)%48;
    if(wet){ // pont : tablier, piliers, parapets et lanternes (un temple englouti qui dépasse reste intact)
      const free=yy=>!W[I(yy)]||MB[W[I(yy)]].liquid; if(!free(y)) return;
      W[I(y)]=edge?4:43; if(!edge&&r.d===0&&!r.both&&run%6<3) W[I(y)]=44; if(free(y-1)) W[I(y-1)]=4;
      if(run%12===0&&!r.both) for(let yy=y-2;yy>=1&&free(yy);yy--) W[I(yy)]=4;
      if(edge&&free(y+1)){ W[I(y+1)]=4; if(run%16===0&&free(y+2)) W[I(y+2)]=18; }
      return; }
    const tunnel=h>y+6;
    for(let yy=h+1;yy<y;yy++) W[I(yy)]=yy<y-1?2:3;
    W[I(y)]=edge?4:43; if(!edge&&r.d===0&&!r.both&&run%6<3) W[I(y)]=44;
    for(let yy=y+1;yy<=Math.min(y+6,MCH-1);yy++) W[I(yy)]=0;
    for(let yy=y+7;yy<MCH;yy++){ const b=W[I(yy)]; if(b===6||b===7) W[I(yy)]=0; }
    if(tunnel){ if(r.d===0&&run%8===0) W[I(y+6)]=18; }                 // tunnel éclairé
    else if(edge&&run%24===0){ W[I(y+1)]=4; W[I(y+2)]=4; W[I(y+3)]=4; W[I(y+4)]=18; } // lampadaire
  };
  /* ---- aéroports ---- */
  M.regionA=function(rx,rz){
    const cache=this.acache||(this.acache=new Map()), k=ck(rx,rz); if(cache.has(k)) return cache.get(k);
    let Q=null; const RS=208, r=mulberry32(Math.floor(ihash(rx,rz,this.seed+61)*4294967296));
    if(r()<0.85) for(let t=0;t<24&&!Q;t++){ const x=rx*RS+56+Math.floor(r()*(RS-112)), z=rz*RS+56+Math.floor(r()*(RS-112)), ax=r()<0.5;
      if(Math.hypot(Math.max(-x,x-MCW,0),Math.max(-z,z-MCD,0))<60) continue;
      let mn=99, mx=-99, wet=0, sum=0, n=0; for(let a=-48;a<=48;a+=8) for(let b=-6;b<=18;b+=6){ const X=ax?x+a:x+b, Z=ax?z+b:z+a, h=this.hNew(X,Z); mn=Math.min(mn,h); mx=Math.max(mx,h); sum+=h; n++; if(h<=MSEA) wet++; }
      if(wet>3||mx-mn>12) continue;
      if(this.ocSafe&&this.ocSafe.size){ let hit=false; for(let a=-64;a<=64&&!hit;a+=16) for(let b=-16;b<=32&&!hit;b+=16){ const X=ax?x+a:x+b, Z=ax?z+b:z+a; if(this.ocSafe.has(ck(X>>4,Z>>4))) hit=true; } if(hit) continue; }
      Q=this.buildAirport(r,x,z,clamp(Math.round(sum/n),MSEA+2,MCH-16),ax); }
    cache.set(k,Q); if(Q) (this.airports||(this.airports=[])).push(Q); return Q; };
  // un point est-il dans un aéroport (marge m) ? les villages et les pyramides laissent la place aux aéroports
  M.inAirport=function(x,z,m){ for(const Q of this.airportsNear(x-80,z-80,x+80,z+80)){ const u=Q.ax?x-Q.x:z-Q.z, v=Q.ax?z-Q.z:x-Q.x;
      if(Math.abs(u)<=54+m&&v>=-12-m&&v<=26+m) return true; } return false; };
  M.airportsNear=function(x0,z0,x1,z1){ const RS=208, out=[]; for(let rx=Math.floor(x0/RS);rx<=Math.floor(x1/RS);rx++) for(let rz=Math.floor(z0/RS);rz<=Math.floor(z1/RS);rz++){ const Q=this.regionA(rx,rz); if(Q) out.push(Q); } return out; };
  M.buildAirport=function(r,cx,cz,T,ax){
    const ops=new Map(), op=k=>{ let o=ops.get(k); if(!o){ o={cols:[],puts:[]}; ops.set(k,o); } return o; };
    const at=(u,v)=>ax?[cx+u,cz+v]:[cx+v,cz+u], put=(u,v,y,id)=>{ if(y<1||y>=MCH) return; const [x,z]=at(u,v); op(ck(x>>4,z>>4)).puts.push(x,y,z,id); };
    const L=46, Wd=5, A=Wd+3, F=Wd+16;   // demi-longueur et demi-largeur de la piste, début et fin du parking
    for(let u=-L-8;u<=L+8;u++) for(let v=-Wd-7;v<=F+5;v++){ const [x,z]=at(u,v), d=Math.max(0,Math.abs(u)-L-4,-Wd-3-v,v-F-1), h0=this.hNew(x,z);
      op(ck(x>>4,z>>4)).cols.push(x,z,d<=0?T:Math.round(lerp(T,h0,d/4))); }
    // la piste : béton, lignes blanches, bandes de seuil, feux
    for(let u=-L;u<=L;u++) for(let v=-Wd;v<=Wd;v++){ const end=Math.abs(u)>=L-6&&Math.abs(u)<=L-2&&v!==0&&Math.abs(v)<Wd&&Math.abs(v)%2===1;
      put(u,v,T,Math.abs(v)===Wd||end||(v===0&&((u%8)+8)%8<4&&Math.abs(u)<L-8)?44:45); }
    for(let u=-L;u<=L;u+=6) for(const v of [-Wd-1,Wd+1]) put(u,v,T,47);
    for(let v=-Wd;v<=Wd;v+=2) for(const u of [-L-1,L+1]) put(u,v,T,47);
    // voie de circulation et parking des avions
    for(let u=-3;u<=3;u++) for(let v=Wd+1;v<A;v++) put(u,v,T,43);
    for(let u=-28;u<=28;u++) for(let v=A;v<=F;v++) put(u,v,T,(v===A||v===F)&&u%4===0?44:43);
    // hangar ouvert vers la piste
    for(let u=-26;u<=-10;u++) for(let v=F-8;v<=F;v++){ const wall=u===-26||u===-10||v===F; for(let y=T+1;y<=T+6;y++) put(u,v,y,wall&&!(v===F&&y===T+3&&u%3===0)?45:wall?9:0);
      put(u,v,T+7,45); if(!wall&&u%4===0&&v===F-4) put(u,v,T+6,18); }
    // tour de contrôle
    for(let u=16;u<=20;u++) for(let v=F-4;v<=F;v++){ const e=u===16||u===20||v===F-4||v===F;
      for(let y=T+1;y<=T+12;y++) put(u,v,y,y<=T+8?(e?45:y===T+1?45:0):y<=T+11?(e?9:0):45);
      if(!e) put(u,v,T+9,45); }
    put(18,F-2,T+13,18);
    // manche à air
    for(let y=T+1;y<=T+5;y++) put(32,F-2,y,4); put(33,F-2,T+5,21); put(34,F-2,T+5,20); put(35,F-2,T+5,21);
    const p=at(-L+9,0), c=at(8,A+4);
    return {x:cx,z:cz,top:T,ops,ax,airport:true,key:'ap'+cx+','+cz,plane:[p[0]+0.5,T+1,p[1]+0.5,ax?Math.PI/2:0],car:[c[0]+0.5,T+1,c[1]+0.5,ax?Math.PI/2:0]};
  };
  /* ---- épaves au fond des océans profonds ---- */
  M.regionW=function(rx,rz){
    const cache=this.wcache||(this.wcache=new Map()), k=ck(rx,rz); if(cache.has(k)) return cache.get(k);
    let Q=null; const RS=120, r=mulberry32(Math.floor(ihash(rx,rz,this.seed+67)*4294967296));
    if(r()<0.7) for(let t=0;t<12&&!Q;t++){ const x=rx*RS+16+Math.floor(r()*(RS-32)), z=rz*RS+16+Math.floor(r()*(RS-32)); let mx=-99, sum=0, n=0;
      for(let a=-8;a<=8;a+=4) for(let b=-8;b<=8;b+=4){ const h=this.hNew(x+a,z+b); mx=Math.max(mx,h); sum+=h; n++; }
      if(mx>4) continue; Q=this.buildWreck(r,x,z,Math.round(sum/n)); }
    cache.set(k,Q); return Q; };
  M.wrecksNear=function(x0,z0,x1,z1){ const RS=120, out=[]; for(let rx=Math.floor(x0/RS);rx<=Math.floor(x1/RS);rx++) for(let rz=Math.floor(z0/RS);rz<=Math.floor(z1/RS);rz++){ const Q=this.regionW(rx,rz); if(Q) out.push(Q); } return out; };
  M.buildWreck=function(r,cx,cz,T){
    const ops=new Map(), op=k=>{ let o=ops.get(k); if(!o){ o={cols:[],puts:[]}; ops.set(k,o); } return o; }, ax=r()<0.5;
    const at=(u,v)=>ax?[cx+u,cz+v]:[cx+v,cz+u], put=(u,v,y,id)=>{ if(y<1||y>=MCH) return; const [x,z]=at(u,v); op(ck(x>>4,z>>4)).puts.push(x,y,z,id); };
    for(let u=-7;u<=7;u++){ const hw=Math.abs(u)>=6?0:Math.abs(u)>=4?1:2;
      for(let v=-hw;v<=hw;v++){ put(u,v,T+1,8);
        for(let y=T+2;y<=T+4;y++){ const side=Math.abs(v)===hw; put(u,v,y,side&&!(y===T+4&&r()<0.35)?(y===T+3?6:8):y<=MSEA?10:0); } } }
    for(let y=T+2;y<=Math.min(MSEA-1,T+9);y++) put(1,0,y,6);
    for(let v=-2;v<=2;v++) put(1,v,Math.min(MSEA-2,T+7),8);
    put(-3,0,T+2,35); const [x,z]=at(-3,0), key=x+','+(T+2)+','+z; this.chestInfo.set(key,'big-sea');
    put(3,0,T+2,39); put(-5,0,T+2,39);
    return {x:cx,z:cz,top:T,ops,wet:true,wreck:true,chests:[key]};
  };
  /* ---- génération : avant les villages (routes, fonds marins), après les temples (ponts, aéroports, épaves) ---- */
  M.genPre=function(W,cx,cz){
    const x0=cx*16, z0=cz*16, sd=this.seed;
    for(let z=0;z<16;z++) for(let x=0;x<16;x++){ const X=x0+x, Z=z0+z, h=this.hNew(X,Z), I=yy=>(yy*16+z)*16+x;
      if(h<=MSEA-3&&W[I(h)]===5&&W[I(h+1)]===10){ const q=ihash(X,Z,sd+71);
        if(h<=4) W[I(h)]=46;
        if(h>=3&&q<0.05){ const n=1+Math.floor(q*60)%3; for(let yy=h+1;yy<=Math.min(h+n,MSEA-1);yy++) W[I(yy)]=q<0.025?40:41; }
        else if(h<=4&&q>0.995) W[I(h)]=39; }
      this.stampRoad(W,x,z,X,Z,false); }
  };
  M.genPost=function(W,cx,cz){
    const x0=cx*16, z0=cz*16;
    for(let z=0;z<16;z++) for(let x=0;x<16;x++) this.stampRoad(W,x,z,x0+x,z0+z,true);
    // ponton entre l'île de départ et la route de l'est
    if(z0<=MCD/2+1&&z0+15>=MCD/2-1&&!(this.ocSafe&&this.ocSafe.has(ck(cx,cz)))){ const rx=this.roadRX(0,MCD/2)-RD.hw;
      for(let x=0;x<16;x++){ const X=x0+x; if(X<MCW-1||X>=rx) continue; for(let Z=MCD/2-1;Z<=MCD/2+1;Z++){ const z=Z-z0, I=yy=>(yy*16+z)*16+x;
        if(this.hNew(X,Z)<=MSEA){ W[I(MSEA+1)]=8; for(let yy=MSEA+2;yy<=MSEA+4;yy++) W[I(yy)]=0; if(Z!==MCD/2&&(X%6===0)) W[I(MSEA+2)]=18; } } } }
    for(const Q of this.airportsNear(x0-64,z0-64,x0+80,z0+80)) this.stampVillage(W,cx,cz,Q);
    for(const Q of this.wrecksNear(x0-24,z0-24,x0+40,z0+40)) this.stampVillage(W,cx,cz,Q);
  };
  /* ---- un avion et une voiture garés à chaque aéroport, une voiture sur la route près de l'île ---- */
  M.apTick=function(dt){
    this.apT=(this.apT||0)-dt; if(this.apT>0||!this.looted||!this.vehicles) return; this.apT=1;
    if(!this.looted.has('rc0')&&this.vehicles.length<28){ const z=MCD/2+4, x=this.roadRX(0,z), y=this.roadY(x,z);
      this.addVehicle('car','#e63946',x+1.5,y+1,z+0.5,0); this.looted.add('rc0'); this.dirtySave=true; }
    for(const Q of this.airportsNear(P.x-90,P.z-90,P.x+90,P.z+90)){ const d=Math.hypot(Q.x-P.x,Q.z-P.z); if(d>95) continue;
      if(!this.looted.has(Q.key)&&this.vehicles.length<27){ this.addVehicle('plane','#f4f4f4',...Q.plane); this.addVehicle('car','#3b5bdb',...Q.car); this.looted.add(Q.key); this.dirtySave=true; }
      if(!this.apSeen) this.apSeen=new Set(); if(d<70&&!this.apSeen.has(Q.key)){ this.apSeen.add(Q.key); banner('✈️ Un aéroport ! Un avion t\'attend au bout de la piste'); } }
  };
  { const up=M.update; M.update=function(dt){ const r=up.apply(this,arguments); try{ this.apTick(dt); }catch(e){ console.warn(e); } return r; }; }
}
