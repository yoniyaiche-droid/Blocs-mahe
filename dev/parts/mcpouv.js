/* =========================================================
   61. Monde de Blocs : pouvoirs des éléments ✨ et ailes de dragon 🐉
   - Bouton ✨ (#mcPow, touche R) à pied : lance le pouvoir choisi.
     🔥 Feu et 💧 Eau : garder appuyé. 🌪️ Vent, ☁️ Nuages, 🌋 Lave,
     ⛰️ Terre : un appui. Petit bouton 🔄 (#mcPowSel, touche T) : choisir.
   - Aucun pouvoir ne casse les constructions : murs, nuages et lave
     sont des objets à part (`this.pwB`, vus par `query`), jamais
     écrits dans le monde ni dans la sauvegarde.
   - S.mc.pw = {own:[éléments], sel, x:{élément: utilisations}} ;
     étoiles à 20 et 60 utilisations (plus fort, plus loin).
     S.mc.wg = {lv 0-3, on, c: couleur, m: mètres volés}.
     Le premier pouvoir et les ailes sont offerts (🎁) ; les autres
     s'achètent ou se trouvent dans les coffres. Créatif : tout.
   - Ailes : garder ▲ pour décoller, lâcher pour planer, ▼ pour piquer.
     Elles s'ouvrent toutes seules en cas de grande chute.
     `P.fall` donne la vitesse verticale, `speedMul` la vitesse.
   - En ligne : netMsg {pw, a} (un pouvoir lancé), {pj} (jet de feu ou
     d'eau) ; ailes dans les bits 32 à 512 de l'état du joueur.
   ========================================================= */
const PWK=['feu','vent','nuage','eau','lave','terre'];
const PW={
  feu:{n:'Feu',de:'du feu',ic:'🔥',c:'#ff7a1a',hold:1,cost:20,price:60,d:'Garde le bouton appuyé : de grandes flammes brûlent les monstres.'},
  vent:{n:'Vent',de:'du vent',ic:'🌪️',c:'#a8efe0',cost:30,cd:0.8,price:60,d:'Une tornade avance et fait tourner les monstres. Entre dedans : elle te lance très haut !'},
  nuage:{n:'Nuages',de:'des nuages',ic:'☁️',c:'#ffffff',cost:24,cd:0.6,price:60,d:'Un pont de nuages au-dessus du vide, un escalier vers le ciel, ou un coussin si tu tombes.'},
  eau:{n:'Eau',de:'de l\'eau',ic:'💧',c:'#3aa0ff',hold:1,cost:15,price:60,d:'Garde le bouton appuyé : le jet repousse les monstres, te soigne et fait pousser les cannes à sucre.'},
  lave:{n:'Lave',de:'de la lave',ic:'🌋',c:'#ff4a1a',cost:36,cd:0.9,price:80,d:'Des volcans jaillissent du sol devant toi. Sur l\'eau, la lave devient un pont de pierre.'},
  terre:{n:'Terre',de:'de la terre',ic:'⛰️',c:'#a9713c',cost:28,cd:0.8,price:80,d:'Un mur de terre sort du sol pour te protéger. En l\'air : grand choc qui secoue tout autour !'}};
const PWLV=[0,20,60], PWE=100;
const WGC=[{n:'Rouge',a:'#d62839',m:'#ffb02e',m2:'#ff8a1f',h:'#fff3c4'},{n:'Orage',a:'#3a49b8',m:'#8fe0ff',m2:'#54b6f0',h:'#eef6ff'},{n:'Or',a:'#d98a00',m:'#fff0a0',m2:'#ffd23f',h:'#ffffff'},{n:'Phénix',a:'#ff4d1a',m:'#ffe15a',m2:'#ff9a1f',h:'#fffbe0'}];
const WGL=[null,{n:'Ailes de dragon',e:6,s:1.75,up:6.2},{n:'Ailes d\'orage',e:11,s:2.05,up:7,price:120},{n:'Ailes d\'or',e:20,s:2.35,up:7.8,price:240}];
let pwVu=null;
function pwS(){ let W=S.mc.pw; if(!W||typeof W!=='object'||!Array.isArray(W.own)) W=S.mc.pw={own:[],sel:'',x:{}}; if(!W.x||typeof W.x!=='object') W.x={}; if(W!==pwVu){ pwVu=W; W.own=W.own.filter(k=>PW[k]); if(W.sel&&!PW[W.sel]) W.sel=''; } return W; }
function wgS(){ let W=S.mc.wg; if(!W||typeof W!=='object') W=S.mc.wg={lv:0,on:false,c:0,m:0}; return W; }
const pwLv=k=>{ const n=pwS().x[k]||0; return n>=PWLV[2]?3:n>=PWLV[1]?2:1; };
const pwRgb=h=>{ const n=parseInt(h.slice(1),16); return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]; };
const PWP={}; for(const [k,l] of Object.entries({feu:['#fff6c0','#ffe06a','#ffb62a','#ff7d1c','#f0471a','#a82a1c','#4a3f48'],eau:['#ffffff','#c8f1ff','#7fd0ff','#3aa0ff','#2f7fff'],vap:['#ffffff','#eef3f8','#d5dee8'],
  vent:['#ffffff','#d9fff6','#a8efe0','#8fd6c8'],vent_feu:['#fff2a0','#ffb62a','#ff7d1c','#f0471a'],vent_eau:['#ffffff','#9fe0ff','#3aa0ff'],nuage:['#ffffff','#eaf2fb'],lave:['#fff2a0','#ffc23a','#ff8a1f','#ff4a1a','#b3261a','#43303a'],terre:['#8b5a2b','#a9713c','#6b4220','#5fbf4a'],pierre:['#8d8f94','#6f7176','#a9abb0'],or:['#ffd23f','#fff3c4']})) PWP[k]=l.map(pwRgb);
/* boîtes colorées réunies dans une seule géométrie : [largeur,hauteur,profondeur,couleur,x,y,z] */
function voxGeo(key,list){ return geoC('VX'+key,()=>{ const g=new THREE.BufferGeometry(), F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]], p=[], n=[], c=[], ix=[]; let v=0;
  for(const [w,h,d,col,x,y,z] of list){ const C=pwRgb(col); for(const f of F){ const u=[f[1],f[2],f[0]], t=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ p.push(x+(f[0]+u[0]*a+t[0]*b)*w/2,y+(f[1]+u[1]*a+t[1]*b)*h/2,z+(f[2]+u[2]*a+t[2]*b)*d/2); n.push(f[0],f[1],f[2]); c.push(C[0],C[1],C[2]); }
      ix.push(v,v+1,v+2,v,v+2,v+3); v+=4; } }
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); g.computeBoundingSphere(); return g; }); }
const voxMat=()=>matC('VXM',()=>new THREE.MeshLambertMaterial({vertexColors:true}));

/* ---------------- ailes sur le dos d'un personnage ---------------- */
function wgOn(A,c){ c=WGC[c]?c:0; if(!A||!A.body) return null; if(A.wgs&&A.wgs.c===c) return A.wgs; if(A.wgs) wgOff(A); const K=WGC[c], g=new THREE.Group(), L=[];
  for(const s of [-1,1]){ const wp=new THREE.Group(), wo=new THREE.Group(), inn=[[0.86,0.13,0.13,K.a,s*0.43,0,0]], out=[[1.1,0.11,0.11,K.a,s*0.55,0,0]];
    [0.7,0.84,0.95].forEach((h,i)=>{ const x=s*(0.17+i*0.28); inn.push([0.28,h,0.05,K.m,x,-h/2,0],[0.05,h+0.1,0.08,K.m2,x+s*0.14,-h/2-0.03,0]); });
    [0.98,0.86,0.66,0.4].forEach((h,i)=>{ const x=s*(0.14+i*0.27); out.push([0.27,h,0.05,K.m,x,-h/2,0],[0.05,h+0.12,0.08,K.m2,x+s*0.135,-h/2-0.04,0]); });
    inn.push([0.12,0.26,0.12,K.h,s*0.86,0.15,0]); out.push([0.24,0.09,0.09,K.h,s*1.2,0.02,0]);
    const mi=mk(voxGeo('wgi'+c+s,inn),voxMat()), mo=mk(voxGeo('wgo'+c+s,out),voxMat()); wp.position.set(s*0.13,1.24,-0.25); wo.position.set(s*0.86,0,0); wp.add(mi); wo.add(mo); wp.add(wo); g.add(wp); L.push({wp,wo,s}); }
  A.body.add(g); return A.wgs={g,L,c,k:0,ln:0,fl:0,op:false,up:false,dn:false}; }
function wgOff(A){ if(!A||!A.wgs) return; A.body.remove(A.wgs.g); A.wgs=null; if(A.body.rotation) A.body.rotation.x=0; A.body.position.z=0; if(A.head&&A.head.rotation) A.head.rotation.x=0; }
function wgPose(A,dt,spd){ const W=A.wgs, k=W.k=lerp(W.k,W.op?1:0,damp(9,dt)); W.fl+=dt*(W.op?(W.up?12:W.dn?0:3):1.6); W.g.scale.setScalar(lerp(0.84,1,k)); W.g.position.y=lerp(0.18,0,k); const a=Math.sin(W.fl), am=W.up?0.72:W.dn?0.03:0.13, rest=Math.sin(W.fl)*0.05;
  for(const q of W.L){ const s=q.s; q.wp.rotation.z=s*lerp(1.08+rest,W.dn?0.75:0.16,k); q.wp.rotation.y=s*lerp(0.5,(W.dn?0.75:0.05)+a*am,k); q.wo.rotation.z=s*lerp(-2.15,W.dn?-0.95:-0.2,k); q.wo.rotation.y=s*lerp(0.1,a*am*0.85,k); }
  W.ln=lerp(W.ln,k*(W.op?clamp(spd/9,0,1)*(W.dn?1.45:W.up?0.85:1.15):0),damp(7,dt)); const ln=W.ln; A.body.rotation.x=ln; A.body.position.y+=1-Math.cos(ln); A.body.position.z=-Math.sin(ln);
  if(A.head&&A.head.rotation) A.head.rotation.x=-ln*0.72; if(k>0.3&&!A.sit){ const q=k*Math.min(1,ln*1.4); A.legs[0].rotation.x=lerp(A.legs[0].rotation.x,0.12+a*0.08,q); A.legs[1].rotation.x=lerp(A.legs[1].rotation.x,0.12-a*0.08,q); } }
{ const aa=animAvatar; animAvatar=function(A,dt,spd){ const r=aa.apply(this,arguments); if(A.wgs) wgPose(A,dt,spd); return r; }; }

/* petits bruits de souffle (vent, flammes, eau) */
function pwNoise(dur,f0,f1,q,vol,type){ if(!AC||!S.sound) return; try{ const t=AC.currentTime, s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=engNoise(); s.loop=true; f.type=type||'bandpass'; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+Math.min(0.08,dur*0.3)); g.gain.linearRampToValueAtTime(0.0001,t+dur); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t,Math.random()*0.5); s.stop(t+dur+0.05); }catch(e){} }

{ const M=GAMES.mc, NC=620;
  QT.push({k:'pow',ic:'✨',t:n=>'Utiliser '+n+' fois tes pouvoirs',lo:8,hi:16,per:3},{k:'wing',ic:'🐉',t:n=>'Voler '+n+' mètres avec tes ailes',lo:120,hi:300,per:0.2});
  { const nq=M.newQuest; M.newQuest=function(){ let q; for(let i=0;i<12;i++){ q=nq.apply(this,arguments); if(!(q.k==='pow'&&!pwS().own.length)&&!(q.k==='wing'&&!wgS().lv)) break; } return q; }; }
  const foot=g=>!g.ride&&!g.pass&&!g.piloting&&!(g.dr&&g.dr.state==='fly')&&!g.ship&&!g.eaten&&!g.frozen&&!(g.sleeping>0)&&!g.over;
  M.pwFoot=function(){ return foot(this); };
  M.pwHas=function(k){ return !!PW[k]&&(this.mode==='creative'||pwS().own.indexOf(k)>=0); };
  M.pwSel=function(){ const W=pwS(); if(!W.own.length) return ''; if(this.pwHas(W.sel)) return W.sel; return W.sel=W.own[0]; };
  M.wgLv=function(){ return this.mode==='creative'&&wgS().lv?3:wgS().lv|0; };

  /* ---------------- petits cubes des effets : un seul dessin pour tous ---------------- */
  M.pwInit=function(){ const A=new Float32Array(NC*16), C=new Float32Array(NC*3), mt=new THREE.MeshBasicMaterial({color:'#ffffff'}); mt.userData.own=true;
    const im=new THREE.InstancedMesh(boxS(1,1,1),mt,NC); im.instanceMatrix=new THREE.InstancedBufferAttribute(A,16); im.instanceColor=new THREE.InstancedBufferAttribute(C,3);
    if(im.instanceMatrix.setUsage){ im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    im.count=0; im.frustumCulled=false; im.castShadow=false; im.visible=false; this.scene.add(im); this.pwX={im,A,C,L:[]}; this.pwB=[]; this.pwT=[]; this.pwQ=[]; this.pwE=PWE; this.pwCd=0; this.pwJet=null; this.pwSlam=null; this.pwOrb=null; this.pwHeal=0; this.pwGl=null;
    this.wg={op:false,e:1,air:0,v:0,prev:false,tired:false,bst:0,m:0}; this.pwAir=0; this.pwFx(P.x,-60,P.z,0,0,0,0,0.4,0.02,0.02,'feu'); }; /* un cube invisible au départ : la carte graphique prépare l'effet tout de suite */
  /* un cube : position, vitesse, gravité, durée, taille au début et au plus gros, palette */
  M.pwFx=function(x,y,z,vx,vy,vz,g,life,s0,s1,pal,hit){ const L=this.pwX&&this.pwX.L; if(!L) return; if(L.length>=NC) L.shift(); L.push({x,y,z,vx,vy,vz,g,t:0,life,s0,s1,pal:PWP[pal],r:Math.random()*6,hit}); };
  M.pwPuff=function(x,y,z,n,spd,pal,s){ for(let i=0;i<n;i++) this.pwFx(x+rand(-0.4,0.4),y+rand(-0.2,0.3),z+rand(-0.4,0.4),rand(-1,1)*spd,rand(0,1)*spd,rand(-1,1)*spd,-1,rand(0.4,0.8),s||0.2,(s||0.2)*1.8,pal); };
  M.pwDraw=function(dt){ const X=this.pwX; if(!X) return; const {im,A,C,L}=X; let n=0;
    const put=(x,y,z,s,r,c)=>{ if(n>=NC||!(s>0.005)) return; const o=n*16, q=n*3, cs=Math.cos(r)*s, sn=Math.sin(r)*s; A[o]=cs; A[o+1]=0; A[o+2]=-sn; A[o+3]=0; A[o+4]=0; A[o+5]=s; A[o+6]=0; A[o+7]=0; A[o+8]=sn; A[o+9]=0; A[o+10]=cs; A[o+11]=0; A[o+12]=x; A[o+13]=y; A[o+14]=z; A[o+15]=1; C[q]=c[0]; C[q+1]=c[1]; C[q+2]=c[2]; n++; };
    for(const T of this.pwT){ const P0=PWP['vent_'+T.el]||PWP.vent, w=Math.min(1,T.t*2.5,(T.life-T.t)*2), N=130+T.lv*20;
      for(let i=0;i<N;i++){ const h=(i*0.618034+T.t*0.22)%1, a=(i%5)*1.2566+h*7+(i*0.37%1)*0.7+T.t*(11-4*h), R=(0.32+h*h*2+h*0.35)*w*T.sz*(0.86+(i*0.71%1)*0.24); put(T.x+Math.cos(a)*R+Math.sin(T.t*2.4+h*3)*0.4*h,T.y+0.1+h*5.4*T.sz*w,T.z+Math.sin(a)*R+Math.cos(T.t*2+h*3)*0.4*h,(0.15+0.3*h*((i%4)/3*0.8+0.35))*w,a*1.3,P0[i%P0.length]); }
      for(let i=0;i<8;i++){ const a=i*0.785+T.t*9; put(T.x+Math.cos(a)*(1.1+0.4*Math.sin(i*3+T.t*6))*w,T.y+0.2+0.5*Math.abs(Math.sin(i*2+T.t*4)),T.z+Math.sin(a)*(1.1+0.4*Math.sin(i*3+T.t*6))*w,0.16*w,a,PWP.terre[i%4]); } }
    if(this.pwCx) for(const q of this.pwCx) if(q.d) q.d(put,q);
    let j=0; for(let i=0;i<L.length;i++){ const p=L[i]; p.t+=dt; if(p.t>=p.life) continue; p.vy-=p.g*dt; const nx=p.x+p.vx*dt, ny=p.y+p.vy*dt, nz=p.z+p.vz*dt;
      if(p.hit){ const b=this.get(Math.floor(nx),Math.floor(ny),Math.floor(nz)); if(b&&!MB[b].liquid){ p.hit=0; p.life=Math.min(p.life,p.t+0.22); p.vx*=-0.12; p.vz*=-0.12; p.vy=Math.abs(p.vy)*0.2+0.6; } else { p.x=nx; p.y=ny; p.z=nz; } } else { p.x=nx; p.y=ny; p.z=nz; }
      const u=p.t/p.life, s=u<0.45?lerp(p.s0,p.s1,u/0.45):p.s1*(1-(u-0.45)/0.55); put(p.x,p.y,p.z,s,p.r+p.t*4,p.pal[Math.min(p.pal.length-1,Math.floor(u*p.pal.length))]); L[j++]=p; }
    L.length=j; if(im.count!==n) im.count=n; const v=n>0; if(im.visible!==v) im.visible=v; if(v){ im.instanceMatrix.needsUpdate=true; im.instanceColor.needsUpdate=true; } };

  /* ---------------- murs de terre, nuages, lave : objets à part ---------------- */
  M.pwCol=function(ids){ return geoC('PWC'+ids.join('_'),()=>{ const g=new THREE.BufferGeometry(), p=[], n=[], u=[], c=[], ix=[], e=0.5/128; let v=0;
      ids.forEach((id,y)=>{ const d=MB[id]; MFACES.forEach((F,f)=>{ if((f===2&&y<ids.length-1)||f===3) return; const tile=f===2?d.t[0]:d.t[2], tu=(tile%8)/8, tv=1-(Math.floor(tile/8)+1)/16;
        for(let k=0;k<4;k++){ const q=F.v[k]; p.push(q[0]-0.5,q[1]+y,q[2]-0.5); n.push(F.n[0],F.n[1],F.n[2]); u.push(tu+e+MUV[k][0]*(0.125-2*e),tv+e/2+MUV[k][1]*(0.0625-e)); c.push(1,1,1); } ix.push(v,v+1,v+2,v,v+2,v+3); v+=4; }); });
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); g.computeBoundingSphere(); return g; }); };
  M.pwAdd=function(B){ if(this.pwB.length>=90){ const o=this.pwB.shift(); this.scene.remove(o.m); } B.t=0; B.noCam=true; this.scene.add(B.m); this.pwB.push(B); return B; };
  { const qy=M.query; M.query=function(x0,x1,y0,y1,z0,z1){ const out=qy.apply(this,arguments), L=this.pwB; if(L) for(const b of L) if(b.sol&&b.x1>x0&&b.x0<x1&&b.y1>y0&&b.y0<y1&&b.z1>z0&&b.z0<z1) out.push(b); return out; }; }
  const cMat=()=>matC('PWN',()=>new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#5d6675',transparent:true,opacity:0.95}));
  M.pwCloud=function(x,z,top,ax,delay,life,big){ const w=big?4:3, l=big?4:2.1, g=voxGeo('nu'+(big?1:0),big?[[4,0.5,4,'#ffffff',0,-0.25,0],[3,0.45,3,'#e6eef8',0,-0.62,0],[1.4,0.5,1.4,'#ffffff',-1.5,-0.28,1.4],[1.5,0.55,1.3,'#f3f8ff',1.4,-0.3,-1.4],[1.2,0.4,1.2,'#dfe9f5',0.6,-0.9,0.4]]
        :[[3,0.5,2.1,'#ffffff',0,-0.25,0],[2.2,0.42,1.5,'#e6eef8',0.1,-0.6,0],[0.9,0.52,1.2,'#f6faff',-1.35,-0.3,0.25],[0.9,0.52,1.1,'#ffffff',1.35,-0.34,-0.3],[1.1,0.35,0.9,'#dce7f4',-0.3,-0.88,0.1]]), m=mk(g,cMat()); m.receiveShadow=false;
    if(ax) m.rotation.y=Math.PI/2; m.position.set(x,top+0.04,z); m.visible=false; const hw=(ax?l:w)/2, hd=(ax?w:l)/2; return this.pwAdd({k:'nuage',m,x,z,top,x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,y0:top-0.55,y1:top,delay,life:life+delay,sol:false,soft:1}); };
  M.pwEarth=function(x,z,y,h,delay,life,sol){ const ids=[]; for(let i=0;i<h;i++) ids.push(i===h-1?1:2); const m=mk(this.pwCol(ids),this.mats[0]); m.position.set(x+0.5,y-h-0.1,z+0.5); return this.pwAdd({k:'terre',m,y,h,x0:x,x1:x+1,z0:z,z1:z+1,y0:y-1,y1:y,delay,life:life+delay,sol:false,want:sol}); };
  M.pwSlab=function(x,z,y,id,life,sol){ const m=mk(this.pwCol([id]),this.mats[id===53?1:0],false), w=sol?1.05:0.9; m.scale.set(w*2,0.3,w*2); m.rotation.y=sol?0:rand(-0.3,0.3); m.position.set(x,y-0.4,z); return this.pwAdd({k:id===53?'lave':'pierre',m,x,z,y,x0:x-w,x1:x+w,z0:z-w,z1:z+w,y0:y-0.6,y1:y,delay:0,life,sol:!!sol,wet:!!sol,tk:0}); };
  M.pwCool=function(b){ if(b.k!=='lave') return; b.k='pierre'; b.m.geometry=this.pwCol([4]); b.m.material=this.mats[0]; b.life=Math.max(b.life,b.t+5); this.pwPuff(b.x,b.y+0.3,b.z,7,1.4,'vap',0.24); pwNoise(0.5,2600,900,0.7,0.05); };
  M.pwBTick=function(dt){ const L=this.pwB; let dead=false; for(const b of L){ b.t+=dt; const t=b.t-b.delay, r=b.life-b.t;
      if(b.tick) b.tick(b,t,r,dt); else
      if(b.k==='nuage'){ if(t<0) continue; if(!b.sol){ b.sol=true; b.m.visible=true; this.pwPuff(b.x,b.top,b.z,5,1.6,'nuage',0.22); if(b.me!==0) tone(620+Math.random()*180,900,0.1,'sine',0.018); } const q=t<0.25?0.4+0.6*Math.sin(t/0.25*1.9)/Math.sin(1.9):r<1.2?0.75+0.25*Math.abs(Math.sin(r*9)):1; b.m.scale.set(q,q,q); if(r<=0) this.pwPuff(b.x,b.top-0.2,b.z,8,1.8,'nuage',0.3); }
      else if(b.k==='terre'){ if(t<0) continue; const up=clamp(t/0.2,0,1), dn=clamp(r/0.5,0,1), q=Math.min(1-(1-up)*(1-up),dn); b.m.position.y=b.y-(b.h+0.1)*(1-q); b.y1=b.y+b.h*q; b.sol=b.want&&q>0.15; if(!b.go){ b.go=1; for(let i=0;i<4;i++) this.pwFx(b.x0+Math.random(),b.y+0.1,b.z0+Math.random(),rand(-2,2),rand(3,6),rand(-2,2),16,rand(0.5,0.8),0.2,0.26,'terre'); } }
      else { const q=clamp(t/0.15,0,1)*clamp(r/0.6,0,1); b.m.position.y=b.y-0.3+(b.wet?0.02:0.07)-0.25*(1-q); if(r<0.6) b.sol=false;
        if(b.k==='lave'){ if(r>0.6) this.pwLight(b.x,b.y+1.2,b.z,'#ff7a2a',1.35+0.15*Math.sin(b.t*9)); if(Math.random()<dt*5) this.pwFx(b.x+rand(-0.7,0.7),b.y+0.15,b.z+rand(-0.7,0.7),rand(-0.4,0.4),rand(1.5,3),rand(-0.4,0.4),5,rand(0.4,0.8),0.14,0.18,'lave'); b.tk-=dt; if(b.tk<=0){ b.tk=0.4; for(const e of this.mobs) if(e.kind==='zombie'&&!e.dead&&Math.abs(e.x-b.x)<1.2&&Math.abs(e.z-b.z)<1.2&&Math.abs(e.y-b.y)<1.2) this.pwHit({e},1.5,{me:b.me,burn:1.5}); } } }
      if(r<=0){ b.dead=true; dead=true; this.scene.remove(b.m); } }
    if(dead) this.pwB=L.filter(b=>!b.dead); };

  /* ---------------- cibles et dégâts (monstres, monstres marins, Grand Glouton, soucoupes) ---------------- */
  M.pwTargets=function(x,z,R){ const L=[], near=(a,b,r)=>Math.hypot(a-x,b-z)<R+r;
    for(const e of this.mobs) if(e.kind==='zombie'&&!e.dead&&near(e.x,e.z,0)) L.push({x:e.x,y:e.y+0.9,z:e.z,r:0.6,e});
    for(const m of this.smon||[]) if(!m.dead&&near(m.x,m.z,m.K.r)) L.push({x:m.x,y:m.y,z:m.z,r:m.K.r,f:n=>this.smHurt(m,n,x,m.y,z)});
    if(this.boss) this.glouTargets().forEach((T,i)=>{ if(!(T.boss&&i===1)&&near(T.x,T.z,T.r)) L.push({x:T.x,y:T.y,z:T.z,r:T.r,f:T.f}); });
    const R0=this.raid; if(R0&&R0.ph!=='flee'&&R0.ph!=='leave'&&R0.ph!=='gone'&&near(R0.x,R0.z,2.6)) L.push({x:R0.x,y:R0.y,z:R0.z,r:2.6,f:n=>this.raidHurt(n)});
    return L; };
  M.pwHit=function(T,n,o){ if(!T.e){ if(T.f) T.f(Math.max(1,Math.round(n))); return; } const e=T.e; if(e.dead) return; e.hp=(e.hp===undefined?10:e.hp)-n; if(o.me) e.byP=true;
    if(o.kx!==undefined){ e.vx=o.kx; e.vz=o.kz; if(o.ky){ e.vy=o.ky; e.onGround=false; } e.kb=o.kb||0.3; } if(o.burn) e.pf=Math.max(e.pf||0,o.burn); if(o.wet) e.pf=0;
    if(!o.soft&&(this.pwHs||0)<this.time){ this.pwHs=this.time+0.12; sfx('hit'); } if(e.hp<=0) this.killMob(e); };
  /* lueur des flammes et de la lave (on reprend la lampe déjà là : aucun coût de plus) */
  M.pwLight=function(x,y,z,c,k){ const L=this.pwGl; if(L&&L.k>k&&Math.hypot(L.x-P.x,L.z-P.z)<Math.hypot(x-P.x,z-P.z)) return; this.pwGl={x,y,z,c,k}; };
  M.pwGlow=function(dt){ const L=this.pwGl, T=this.torchL; if(!L||!T||!T.color||!T.color.set) return; L.k-=dt*2.4; const b=this.torch?1.5:0; if(L.k<=b||this.ride){ this.pwGl=null; T.color.set('#fff1c9'); T.intensity=this.ride&&this.ride.type==='sub'?1.7:b; return; } T.color.set(L.c); T.intensity=L.k; T.position.set(L.x,L.y,L.z); };
  M.pwBurn=function(dt){ this.pfT=(this.pfT||0)-dt; const tk=this.pfT<=0; if(tk) this.pfT=0.4; for(const e of this.mobs){ if(!(e.pf>0)||e.dead) continue; e.pf-=dt; if(Math.random()<dt*14) this.pwFx(e.x+rand(-0.35,0.35),e.y+rand(0.3,1.7),e.z+rand(-0.35,0.35),0,rand(1,2),0,-1,rand(0.3,0.6),0.12,0.24,'feu'); if(tk) this.pwHit({e},1,{soft:1}); } };

  /* ---------------- feu et eau : le jet ---------------- */
  M.pwJetAt=function(J,x,y,z,dx,dy,dz,lv,dt,me){ const fe=J.el==='feu', n=(J.acc||0)+dt*(fe?115:120), k=Math.floor(n), R=(fe?7:9)+lv*1.2, sp=fe?13+lv*1.5:16+lv*1.5; J.acc=n-k; if(fe) this.pwLight(x+dx*2.6,y+1.4,z+dz*2.6,'#ff9a3a',1.5+Math.random()*0.35); const ox=x+dx*0.55, oy=y+1.15, oz=z+dz*0.55;
    for(let i=0;i<k;i++){ const s=fe?0.13:0.055, v=sp*rand(0.8,1.1); this.pwFx(ox,oy,oz,(dx+rand(-s,s))*v,(dy+rand(-s,s)+(fe?0:0.12))*v,(dz+rand(-s,s))*v,fe?-3:9,R/sp*rand(0.85,1.15)+(fe?0:0.15),fe?0.12:0.16,fe?rand(0.32,0.62):rand(0.17,0.32),fe?'feu':'eau',1); }
    J.tk=(J.tk||0)-dt; if(J.tk>0) return; J.tk=0.2; const mul=[0,1,1.4,1.9][lv]; if(me||Math.hypot(x-P.x,z-P.z)<25){ J.sn=(J.sn||0)-1; if(J.sn<=0){ J.sn=2; fe?pwNoise(0.5,700,380,0.6,0.09):pwNoise(0.5,1900,1500,0.5,0.05); if(fe) tone(110,70,0.4,'sawtooth',0.02); } }
    const w=this.ray(ox,oy,oz,dx,dy,dz,R), lim=w?w.t+0.6:R;
    for(const T of this.pwTargets(x,z,R)){ const ax=T.x-ox, ay=T.y-oy, az=T.z-oz, l=Math.hypot(ax,ay,az)||1; if(l-T.r>lim||(l>1.6+T.r&&(ax*dx+ay*dy+az*dz)/l<Math.cos(Math.min(1.2,0.3+T.r/l)))) continue;
      if(fe) this.pwHit(T,1.3*mul,{me,burn:2.5,soft:l>1}); else this.pwHit(T,0.55*mul,T.e?{me,wet:1,soft:1,kx:dx*(6+lv),kz:dz*(6+lv),ky:2.2,kb:0.25}:{me}); }
    for(const T of this.pwT){ const ax=T.x-ox, az=T.z-oz, l=Math.hypot(ax,az)||1; if(l<R+1&&(ax*dx+az*dz)/l>0.8&&T.el!==J.el){ T.el=J.el; if(me){ banner(fe?'🔥🌪️ Tornade de feu !':'💧🌪️ Trombe d\'eau !'); sfx('gem'); } } }
    if(!fe) for(const b of this.pwB) if(b.k==='lave'){ const ax=b.x-ox, az=b.z-oz, l=Math.hypot(ax,az)||1; if(l<R&&(ax*dx+az*dz)/l>0.85) this.pwCool(b); }
    if(!me) return; if(fe&&w&&w.b===19) this.breakAt(w);
    if(!fe){ let gx=ox+dx*R*0.7, gz=oz+dz*R*0.7, gy=w?w.y:Math.floor(y); if(w){ gx=w.x; gz=w.z; } this.pwGrow(Math.floor(gx),gy,Math.floor(gz)); } };
  /* l'eau fait pousser les cannes à sucre */
  M.pwGrow=function(x,y,z){ this.pwGr=(this.pwGr||0)-0.2; if(this.pwGr>0) return; for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) for(let h=-3;h<=2;h++){ const X=x+a, Y=y+h, Z=z+b; if(this.get(X,Y,Z)!==56||this.get(X,Y-1,Z)===56) continue; let t=Y; while(t<MCH-1&&this.get(X,t,Z)===56) t++; if(t-Y>=3||this.get(X,t,Z)) continue;
      this.setB(X,t,Z,56); this.pwGr=0.6; this.pwPuff(X+0.5,t+0.5,Z+0.5,6,1.5,'terre',0.14); tone(500,900,0.15,'sine',0.04); if(!this._pwG){ this._pwG=1; toast('🎋 Avec l\'eau, les cannes à sucre poussent !'); } return; } };

  /* ---------------- vent, nuages, lave, terre ---------------- a = [x,y,z,dx,dz,étoiles,où : 0 sol, 1 en l'air, 2 choc au sol] */
  M.pwGo=function(el,a,me){ const [x,y,z,dx,dz]=a, lv=clamp(Math.round(a[5]),1,3), wh=a[6]|0, mul=[0,1,1.4,1.9][lv], close=me||Math.hypot(x-P.x,z-P.z)<30, ax=Math.abs(dx)>Math.abs(dz), sx=ax?Math.sign(dx)||1:0, sz=ax?0:Math.sign(dz)||1;
    if(el==='vent'){ if(this.pwT.length>=4) for(const c of this.pwT.shift().cap) c.e.tw=0; this.pwT.push({x:x+dx*2,y,z:z+dz*2,dx,dz,t:0,life:4+lv*0.9,lv,sz:0.85+lv*0.15,el:'vent',me,cap:[],tk:0,pj:0,wh}); if(close){ pwNoise(1.6,300,900,1.2,0.12); pwNoise(2.6,500,260,2,0.08); } }
    else if(el==='nuage'){ const life=9+lv*4; if(close) pwNoise(0.6,900,1600,0.8,0.04);
      if(wh){ this.pwCloud(x,z,y-0.45,false,0,life,true); return; }
      let vide=0; for(let i=1;i<=7;i++){ const X=x+sx*i, Z=z+sz*i, g=this.vGround(X,Z,y+0.4); if(g<y-1.6||this.liqAt(X,y-0.5,Z)) vide++; }
      const n=4+lv*2, br=vide>=3; for(let i=0;i<n;i++){ const X=x+sx*(1.9+i*2), Z=z+sz*(1.9+i*2), top=br?y:y+1+i; if(top>MCH+30) break; if(br&&i===0&&this.vGround(X,Z,y+0.4)>=y-0.05&&this.vGround(X+sx*0.9,Z+sz*0.9,y+0.4)>=y-0.05) continue; const h=this.get(Math.floor(X),Math.floor(top-0.3),Math.floor(Z)); if(h&&!MB[h].liquid) continue; const b=this.pwCloud(X,Z,top,ax,i*0.09,life+i*0.25); b.me=close?1:0; } }
    else if(el==='lave'){ if(close){ tone(70,38,0.9,'sawtooth',0.07); pwNoise(1.1,240,90,0.6,0.16,'lowpass'); } const n=3+lv; let gy=y; for(let i=0;i<n;i++) this.pwQ.push({t:0.05+i*0.12,f:()=>{ if(gy===null) return; const X=x+dx*(1.9+i*1.7), Z=z+dz*(1.9+i*1.7); let g=this.vGround(X,Z,gy+2.2), wet=false; let wy=Math.floor(Math.max(g,gy-3)); if(this.liqAt(X,wy+0.3,Z)||this.liqAt(X,g+0.3,Z)){ let q=Math.floor(g); while(q<MCH-1&&this.liqAt(X,q+0.3,Z)) q++; g=q; wet=true; } if(g>gy+2.3){ gy=null; return; } gy=g;
        for(let k=0;k<(wet?8:15);k++) this.pwFx(X+rand(-0.5,0.5),g+0.1,Z+rand(-0.5,0.5),rand(-1.8,1.8),rand(5,11),rand(-1.8,1.8),17,rand(0.6,1),0.24,rand(0.26,0.44),'lave',0); if(wet) this.pwPuff(X,g+0.4,Z,8,2,'vap',0.3);
        const b=this.pwSlab(X,Z,g,wet?4:53,wet?10+lv*4:4+lv,wet); b.me=me; for(const T of this.pwTargets(X,Z,1.6)) if(Math.abs(T.y-g-1)<3.5+T.r) this.pwHit(T,5*mul,{me,burn:3,kx:dx*3,kz:dz*3,ky:9,kb:0.5}); if(close) tone(90+i*12,45,0.25,'square',0.04); }}); }
    else if(el==='terre'&&wh===2){ if(close){ sfx('boom'); vib(60); } const R=4+lv; for(let i=0;i<26;i++){ const q=i/26*TAU, c=Math.cos(q), s=Math.sin(q); this.pwFx(x+c*0.8,y+0.15,z+s*0.8,c*rand(5,9),rand(2,5),s*rand(5,9),15,rand(0.5,0.8),0.24,0.34,i%3?'terre':'pierre'); }
      for(let i=0;i<8;i++){ const q=i/8*TAU+0.3, X=Math.floor(x+Math.cos(q)*2.6), Z=Math.floor(z+Math.sin(q)*2.6), g=this.vGround(X+0.5,Z+0.5,y+1.5); if(Math.abs(g-y)<2) this.pwEarth(X,Z,g,1,0.05,0.75,false); }
      for(const T of this.pwTargets(x,z,R)){ if(Math.abs(T.y-y-1)>3+T.r) continue; const ex=T.x-x, ez=T.z-z, l=Math.hypot(ex,ez)||1; this.pwHit(T,7*mul,{me,kx:ex/l*8,kz:ez/l*8,ky:9,kb:0.6}); } }
    else if(el==='terre'){ const n=lv+1, h=lv>2?4:3, cx=Math.floor(x+sx*2.7), cz=Math.floor(z+sz*2.7); if(close){ tone(80,50,0.5,'sawtooth',0.06); pwNoise(0.6,300,120,0.7,0.14,'lowpass'); }
      for(let i=-n;i<=n;i++){ const X=cx+(ax?0:i), Z=cz+(ax?i:0), g=this.vGround(X+0.5,Z+0.5,y+2); if(g>y+2||g<y-4) continue; this.pwEarth(X,Z,g,Math.abs(i)===n?h-1:h,Math.abs(i)*0.04,8+lv*3,true); }
      for(const T of this.pwTargets(cx+0.5,cz+0.5,n+1)){ const q=ax?Math.abs(T.x-cx-0.5):Math.abs(T.z-cz-0.5); if(q<1.4+T.r) this.pwHit(T,4*mul,{me,kx:sx*9,kz:sz*9,ky:9,kb:0.6}); } } };
  M.pwWind=function(dt){ for(const T of this.pwT){ T.t+=dt; const sp=T.wh?4:5.2, nx=T.x+T.dx*sp*dt, nz=T.z+T.dz*sp*dt, g=this.vGround(nx,nz,T.y+3.5); if(g<T.y+3.4){ T.x=nx; T.z=nz; } T.y=lerp(T.y,Math.max(g,T.y-6),Math.min(1,dt*6)); const end=T.t>=T.life, mul=[0,1,1.4,1.9][T.lv];
      if(!end) for(const Q of this.pwTargets(T.x,T.z,2.2*T.sz)){ if(!Q.e||Q.e.tw||Math.abs(Q.e.y-T.y)>5) continue; const e=Q.e; e.tw=1; if(T.me) e.byP=true; T.cap.push({e,a:Math.atan2(e.z-T.z,e.x-T.x),h:Math.max(0,e.y-T.y),t:0}); tone(500,1100,0.2,'sine',0.03); }
      for(const c of T.cap){ const e=c.e; if(e.dead||c.out) continue; c.t+=dt; c.a+=dt*8; c.h=Math.min(4.4*T.sz,c.h+dt*2.6); const R=0.6+c.h*0.36; e.x=T.x+Math.cos(c.a)*R; e.z=T.z+Math.sin(c.a)*R; e.y=T.y+c.h; e.vx=e.vz=0; e.vy=0; e.kb=0.2; e.yaw+=dt*10; if(e.m&&e.m.position){ e.m.position.set(e.x,e.y,e.z); e.m.rotation.y=e.yaw; } if(T.el==='feu') e.pf=Math.max(e.pf||0,1); else if(this.twFx) this.twFx(T,e,end||c.t>2.3);
        if(end||c.t>2.3){ c.out=1; e.tw=0; this.pwHit(c,(T.el==='vent'?4:6)*mul,{me:T.me,kx:Math.cos(c.a)*9,kz:Math.sin(c.a)*9,ky:8,kb:0.9}); } }
      T.tk-=dt; if(T.tk<=0&&!end){ T.tk=0.5; for(const Q of this.pwTargets(T.x,T.z,2.4)) if(!Q.e) this.pwHit(Q,3*mul,{me:T.me}); }
      T.pj-=dt; if(!end&&T.t>0.35&&T.pj<=0&&foot(this)&&!P.fly&&Math.hypot(P.x-T.x,P.z-T.z)<1.5&&P.y<T.y+3&&P.y>T.y-1.5){ T.pj=1.6; if(this.wg.op) this.wg.bst=0.9; else { if(this.para) this.paraOff(); P.fall=0; P.vy=16+T.lv*1.5; P.onGround=false; P.coyote=0; } this.pwAir=1; tone(300,1200,0.45,'sine',0.06); vib(30); if(!this._pwW){ this._pwW=1; toast(this.wgLv()&&wgS().on?'🌪️ Wouah ! Garde ▲ pour ouvrir tes ailes':'🌪️ Wouah ! La tornade t\'envoie dans les airs'); } }
      if(end) for(const c of T.cap) c.e.tw=0; }
    if(this.pwT.some(T=>T.t>=T.life)) this.pwT=this.pwT.filter(T=>T.t<T.life); };

  /* ---------------- lancer ---------------- */
  M.pwDir=function(R){ const cam3=this.fp||!IS_TOUCH, cx=cam.fx||0, cz=cam.fz||-1, cl=Math.hypot(cx,cz)||1; let dx=cam3?cx/cl:Math.sin(P.yaw), dz=cam3?cz/cl:Math.cos(P.yaw), dy=cam3?clamp((cam.fy||0)+(this.fp?0:0.22),-0.8,0.8):this.wg.op?-0.35:0, best=null, bs=-9;
    for(const T of this.pwTargets(P.x,P.z,R||12)){ const ax=T.x-P.x, ay=T.y-P.y-1.15, az=T.z-P.z, l=Math.hypot(ax,az)||1, c=(ax*dx+az*dz)/l; if(c<0.45&&l>2.5) continue; const s=c*2-l/8; if(s>bs){ bs=s; best=[ax,ay,az]; } }
    if(best) [dx,dy,dz]=best; const l=Math.hypot(dx,dy,dz)||1; return [dx/l,dy/l,dz/l,!!best]; };
  M.pwOk=function(){ return foot(this)&&(!this.panel); };
  M.pwNo=function(){ const b=$('mcPow'); if(b&&b.classList){ b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } sfx('nope'); if((this._pwN||0)<this.time){ this._pwN=this.time+6; toast('✨ Ton énergie se recharge…'); } };
  M.pwXp=function(k){ const W=pwS(), a=pwLv(k); W.x[k]=(W.x[k]||0)+1; const b=pwLv(k); this.evt('pow'); if(b>a){ banner('⭐'.repeat(b)+' Ton pouvoir '+PW[k].de+' est plus fort et va plus loin !'); sfx('win'); vib(80); burst(this.scene,P.x,P.y+1.6,P.z,PW[k].c,18,5,true); } saveSoon(); };
  M.pwDown=function(){ const k=this.pwSel(); this.pwPal(false); if(!k){ if(this.panel==='pouv') this.closePanel(); else this.openPanel('pouv'); return; } if(!this.pwOk()) return; const K=PW[k];
    if(K.hold){ if(this.mode!=='creative'&&this.pwE<8){ this.pwNo(); return; } this.pwJet={el:k,tk:0,use:0.0,nt:0}; return; } this.pwCast(k); };
  M.pwUp=function(){ this.pwJet=null; };
  M.pwCast=function(k){ const K=PW[k]; if(this.pwCd>0) return false; if(this.mode!=='creative'&&this.pwE<K.cost){ this.pwNo(); return false; }
    const air=!P.onGround&&!this.inWater&&this.vGround(P.x,P.z,P.y+0.3)<P.y-1.1, [dx,,dz]=this.pwDir(14), l=Math.hypot(dx,dz)||1; if(k!=='nuage'||!air) P.yaw=Math.atan2(dx,dz); PA.swing=0.28; this.pwCd=K.cd; if(this.mode!=='creative') this.pwE-=K.cost;
    if(k==='terre'&&air){ if(this.wg.op) this.wgClose(); if(this.para) this.paraOff(); P.fall=0; P.vy=-27; this.pwSlam={lv:pwLv(k)}; tone(900,200,0.35,'sine',0.05); this.pwXp(k); return true; }
    if(k==='nuage'&&air&&!P.fly){ if(this.wg.op) this.wgClose(); if(this.para) this.paraOff(); }
    const a=[P.x,P.y,P.z,dx/l,dz/l,pwLv(k),air?1:0].map(v=>Math.round(v*100)/100); this.pwGo(k,a,true); if(this.netR) netMsg({pw:k,a}); this.pwXp(k); return true; };
  M.pwTick=function(dt){ this.pwCd=Math.max(0,this.pwCd-dt); const J=this.pwJet, cr=this.mode==='creative';
    if(J&&(!this.pwOk()||!this.pwHas(J.el))) this.pwJet=null;
    else if(J){ const K=PW[J.el], lv=pwLv(J.el), [dx,dy,dz,tg]=this.pwDir(J.el==='feu'?9+lv:11+lv); if(tg||Math.hypot(inp.x,inp.y)<0.3) P.yaw=angLerp(P.yaw,Math.atan2(dx,dz),Math.min(1,14*dt)); if(J.el!=='toxique') PA.swing=Math.max(PA.swing,0.06); this.pwJetAt(J,P.x,P.y,P.z,dx,dy,dz,lv,dt,true);
      if(J.el==='eau'&&this.hp<20){ this.pwHeal+=dt; if(this.pwHeal>0.9){ this.pwHeal=0; this.hp++; this.pwFx(P.x,P.y+2,P.z,0,1.5,0,0,0.7,0.2,0.24,'eau'); } }
      J.use+=dt; if(J.use>=1){ J.use=0; this.pwXp(J.el); } J.nt-=dt; if(this.netR&&J.nt<=0){ J.nt=0.2; netMsg({pj:[PWK.indexOf(J.el),netR2(dx),netR2(dy),netR2(dz),lv]}); }
      if(!cr){ this.pwE-=K.cost*dt; if(this.pwE<=0){ this.pwE=0; this.pwJet=null; this.pwNo(); } } }
    if(!this.pwJet) this.pwE=Math.min(PWE,this.pwE+dt*(cr?200:13));
    if(this.pwSlam){ if(!foot(this)||P.fly||this.inWater) this.pwSlam=null; else if(P.onGround){ const a=[P.x,P.y,P.z,0,1,this.pwSlam.lv,2].map(v=>Math.round(v*100)/100); this.pwSlam=null; this.pwGo('terre',a,true); if(this.netR) netMsg({pw:'terre',a}); } else { P.vy=Math.min(P.vy,-20); this.pwFx(P.x+rand(-0.4,0.4),P.y+1.5,P.z+rand(-0.4,0.4),0,3,0,0,0.35,0.2,0.24,'terre'); } }
    if(P.onGround) this.pwAir=0;
    for(let i=this.pwQ.length-1;i>=0;i--){ const q=this.pwQ[i]; q.t-=dt; if(q.t<=0){ this.pwQ.splice(i,1); q.f(); } }
    this.pwWind(dt); this.pwBTick(dt); this.pwGlow(dt); this.pwBurn(dt); this.pwOrbT(dt); this.pwDraw(dt); this.pwHud(); };
  /* le petit cube magique qui flotte près de l'épaule, à la couleur du pouvoir */
  M.pwOrbT=function(dt){ const k=this.pwSel(), on=!!k&&foot(this)&&!this.fp; let O=this.pwOrb; if(!on){ if(O&&O.m.visible) O.m.visible=false; return; }
    if(!O){ const m=new THREE.Group(), a=mk(boxS(0.2,0.2,0.2),matC('G#ffffff',()=>new THREE.MeshBasicMaterial({color:'#ffffff'})),false), b=mk(boxS(0.13,0.13,0.13),matC('G#fff6d0',()=>new THREE.MeshBasicMaterial({color:'#fff6d0'})),false); m.add(a,b); b.position.y=0.2; this.scene.add(m); O=this.pwOrb={m,a,b,k:'',x:P.x,y:P.y+2,z:P.z}; }
    if(O.k!==k){ O.k=k; const c=PW[k].c; O.a.material=matC('G'+c,()=>new THREE.MeshBasicMaterial({color:c})); if(O.seen) this.pwPuff(O.x,O.y,O.z,5,1.5,k==='vent'?'vent':k==='nuage'?'nuage':k,0.12); O.seen=1; }
    const s=Math.sin(P.yaw), c=Math.cos(P.yaw), tx=P.x+c*0.85-s*0.25, tz=P.z-s*0.85-c*0.25, q=Math.min(1,dt*9), pu=this.pwJet?0.35:0; if(Math.hypot(tx-O.x,tz-O.z)>8){ O.x=tx; O.z=tz; O.y=P.y+1.7; } O.x=lerp(O.x,tx,q); O.z=lerp(O.z,tz,q); O.y=lerp(O.y,P.y+1.75,q);
    O.m.visible=true; O.m.position.set(O.x,O.y+Math.sin(this.time*2.6)*0.09,O.z); O.m.rotation.y+=dt*(2+pu*20); O.b.position.set(Math.sin(this.time*5)*0.24,Math.sin(this.time*3)*0.12,Math.cos(this.time*5)*0.24); O.m.scale.setScalar(0.65+0.35*this.pwE/PWE+pu); };

  /* ---------------- ailes de dragon ---------------- */
  M.wgClose=function(){ const w=this.wg; if(!w.op) return; w.op=false; if(!this.para) P.fall=0; if(this.wgCam){ cam.dist=Math.max(3,cam.dist-this.wgCam); this.wgCam=0; } };
  M.wgOpen=function(){ const w=this.wg; if(w.op) return; if(this.para) this.paraOff(); w.op=true; w.v=clamp(P.vy,-9,4); w.bst=this.pwAir?0.35:0; this.pwAir=0; if(this.wgCam===undefined||!this.wgCam){ this.wgCam=2; cam.dist+=2; } pwNoise(0.35,500,260,0.8,0.1); if((this._wgT||0)<2){ this._wgT=(this._wgT||0)+1; toast(IS_TOUCH?'🐉 ▲ monter · lâche pour planer · ▼ piquer':'🐉 Espace : monter · lâche pour planer · Maj : piquer'); } };
  M.wgTick=function(dt){ const w=this.wg, W=wgS(), lv=this.wgLv(), on=!!(lv&&W.on), L=WGL[lv]||WGL[1]; if(on!==!!PA.wgs||(on&&PA.wgs.c!==W.c)){ if(on) wgOn(PA,W.c); else { this.wgClose(); wgOff(PA); } } if(!on){ if(w.op) this.wgClose(); return; }
    const j=inp.jumpHeld&&!this.panel, dn=inp.downHeld, edge=j&&!w.prev; w.prev=j;
    if(!foot(this)||P.fly||this.pwSlam){ this.wgClose(); PA.wgs.op=!!(P.fly&&foot(this)); PA.wgs.up=PA.wgs.op&&(P.vy>1||Math.hypot(P.vx,P.vz)<3); PA.wgs.dn=false; w.e=Math.min(1,w.e+dt*0.5); return; }
    if(w.op&&(P.onGround||this.inWater)){ this.wgClose(); if(P.onGround){ this.pwPuff(P.x,P.y+0.1,P.z,5,1.6,'nuage',0.14); tone(260,140,0.12,'sine',0.04); } }
    if(!w.op){ if(P.onGround||this.inWater){ w.air=0; w.e=Math.min(1,w.e+dt*0.7); w.tired=false; } else { w.air+=dt; if((edge&&w.air>0.12)||(j&&w.air>0.42&&P.vy<2.5)||P.vy<-13) this.wgOpen(); } }
    if(w.op){ const inf=this.mode==='creative', roof=this.onMoon||P.y>200?1e9:MCH+34, up=j&&!w.tired&&P.y<roof, mv=Math.hypot(P.vx,P.vz); w.fl=(w.fl||0)+dt*(up?12:3); w.bst=Math.max(0,w.bst-dt);
      const want=w.bst>0?13:up?L.up*(0.75+0.5*Math.max(0,Math.sin(w.fl))):dn?-13:mv>3?-1.5:-2.4; w.v=lerp(w.v,want,Math.min(1,dt*(up||w.bst>0?7:4))); if(P.vy===0&&w.v>2&&!w.bst) w.v=Math.min(w.v,2); P.fall=Math.abs(w.v)<0.01?-0.01:w.v;
      if(!inf){ if(up){ w.e-=dt/L.e; if(w.e<=0){ w.e=0; w.tired=true; toast('🐉 Tes ailes se reposent : plane un peu !'); sfx('nope'); } } else w.e=Math.min(1,w.e+dt*0.07); if(w.tired&&w.e>0.22) w.tired=false; } else w.e=1;
      const d=mv*dt; if(d<5){ w.m+=d; if(w.m>=5){ const n=Math.floor(w.m); w.m-=n; W.m=(W.m||0)+n; this.evt('wing',n); } }
      if(up&&Math.sin(w.fl)>0.9&&(w.sn||0)<this.time){ w.sn=this.time+0.35; pwNoise(0.22,420,200,0.9,0.07); }
      if(mv>7&&Math.random()<dt*22){ const s=Math.random()<0.5?1:-1; this.pwFx(P.x+Math.cos(P.yaw)*1.8*s,P.y+1.3,P.z-Math.sin(P.yaw)*1.8*s,0,0.2,0,0,0.5,0.1,0.1,W.c===1?'eau':W.c===2?'or':'feu'); } }
    PA.wgs.op=w.op; PA.wgs.up=w.op&&(w.v>2.5||(!dn&&Math.hypot(P.vx,P.vz)<2)); PA.wgs.dn=w.op&&dn; };
  { const sm=M.speedMul; M.speedMul=function(){ let s=sm.apply(this,arguments); if(this.wg&&this.wg.op){ const L=WGL[this.wgLv()]||WGL[1]; s*=inp.downHeld?L.s*1.25:L.s; } return s; }; }
  { const pr=M.preStep; M.preStep=function(dt){ const r=pr.apply(this,arguments); try{ if(this.wg) this.wgTick(dt); }catch(e){ console.warn(e); } return r; }; }
  { const up=M.update; M.update=function(dt){ if(P.onGround&&((P.ground&&P.ground.soft)||this.pwSlam||this.pwAir||(this.wg&&this.wg.op))) this.preVy=0; const r=up.apply(this,arguments); try{ if(this.pwX) this.pwTick(dt); }catch(e){ console.warn(e); } return r; }; }

  /* ---------------- boutons ---------------- */
  M.pwHud=function(){ const h=$('hud'), b=$('mcPow'); if(!h||!b||!h.classList) return; const k=this.pwSel(), on=foot(this)&&!P.fly&&this.panel!=='console'||(foot(this)&&P.fly), gift=!k;
    if(this._pwOn!==on){ this._pwOn=on; h.classList.toggle('pouv',on); if(!on) this.pwPal(false); } const ic=gift?'🎁':PW[k].ic; if(this._pwIc!==ic){ this._pwIc=ic; b.innerHTML='<i>'+ic+'</i>'; b.classList.toggle('gift',gift); b.setAttribute('aria-label',gift?'Cadeau : choisir un pouvoir':'Pouvoir : '+PW[k].n); const s=$('mcPowSel'); if(s) s.style.display=gift?'none':''; b.style.setProperty('--c',gift?'#ff5da2':PW[k].c==='#ffffff'?'#8fc4ff':PW[k].c); }
    const e=Math.round(this.pwE/PWE*50)*2; if(this._pwEv!==e){ this._pwEv=e; b.style.setProperty('--e',e+'%'); }
    const w=this.wg, wv=w.op||(w.e<0.98&&!!PA.wgs); if(this._wgV!==wv){ this._wgV=wv; h.classList.toggle('wgb',wv); } if(this._wgO!==w.op){ this._wgO=w.op; h.classList.toggle('wings',w.op); } if(wv){ const q=Math.round(w.e*50)*2; if(this._wgE!==q){ this._wgE=q; const u=$('mcWgB'); if(u&&u.firstChild&&u.firstChild.style) u.firstChild.style.width=q+'%'; if(u&&u.classList) u.classList.toggle('low',w.tired||q<20); } }
    if(gift&&!this._pwTip&&on&&!this.panel&&this.time>5&&S.mc.mode){ this._pwTip=1; toast('🎁 Un cadeau t\'attend : touche 🎁 !'); } };
  M.pwChoose=function(k){ const W=pwS(); if(!this.pwHas(k)){ this.openPanel('pouv'); return; } W.sel=k; this.pwJet=null; saveSoon(); sfx('click'); banner(PW[k].ic+' '+PW[k].n+' : '+(PW[k].d.match(/^.*?[!.?](?= |$)/)||[PW[k].d])[0]); };
  M.pwPal=function(on){ const p=$('mcPowPal'); if(!p||!p.classList) return; if(on===undefined) on=!p.classList.contains('on'); if(!on){ if(p.classList.contains('on')) p.classList.remove('on'); return; } p.innerHTML='';
    for(const k of PWK){ const K=PW[k], has=this.pwHas(k), b=el('button',(pwS().sel===k?'on':'')+(has?'':' no'),'<i>'+(has?K.ic:'🔒')+'</i><span>'+(K.s||K.n)+'</span>'); b.style.setProperty('--c',K.c==='#ffffff'?'#8fc4ff':K.c); b.addEventListener('click',()=>{ this.pwPal(false); this.pwChoose(k); }); p.appendChild(b); }
    { const b=el('button','cos','<i>🎭</i><span>Costumes</span>'); b.addEventListener('click',()=>{ this.pwPal(false); this.openPanel('cost'); }); p.appendChild(b); }
    { const b=el('button','ani','<i>🐾</i><span>Animaux</span>'); b.addEventListener('click',()=>{ this.pwPal(false); this.openPanel('anim'); }); p.appendChild(b); }
    { const b=el('button','app','<i>🦎</i><span>Formes</span>'); b.addEventListener('click',()=>{ this.pwPal(false); this.openPanel('form'); }); p.appendChild(b); }
    /* dernière ligne, plus large : redevenir soi, les deux héros, les ailes */
    let w=el('div','plw'); const add=(c,h,t,f)=>{ const b=el('button',c,h); if(t) b.setAttribute('aria-label',t); b.addEventListener('click',()=>{ this.pwPal(false); f(); }); w.appendChild(b); }; p.appendChild(w);
    if(this.anK||this.apK) add('moi','<i>🧒</i><span>Moi !</span>','',()=>{ this.anK?this.anOut():this.apOut(); });
    for(const [k,c,t] of [['mygalo','myg','Araignée'],['biscoto','bis','Biscoto']]){ const on=this.heOn(k); add(c+(on?' on':''),'<i>'+CS[k].ic+'</i><span>'+t+'</span>',(on?'Enlever le costume de ':'Devenir ')+CS[k].n,()=>this.heGo(k)); }
    if(this.heOn('biscoto')) add('ten','<i>👕</i><span>Tenue</span>','Changer la tenue de Biscoto',()=>this.openPanel('tenue'));
    if(wgS().lv&&!this.anK&&!this.apK){ const on=wgS().on; add('ail'+(on?' on':''),'<i>🐉</i><span>'+(on?'Ailes ✅':'Ailes ❌')+'</span>',on?'Enlever les ailes':'Mettre les ailes',()=>this.wgSet(!on)); }
    if(w.children.length>3) w.className='plw q4';
    if(this.totPanel){ w=el('div','plw'); p.appendChild(w); add('tot','<i>🗿</i><span>Totem</span>','Le totem de Brumor',()=>this.openPanel('totem')); add('cub','<i>💝</i><span>Cubouilles</span>','Mes Cubouilles',()=>this.openPanel('cubo')); }
    p.classList.add('on'); sfx('click'); };
  M.pwNext=function(){ const L=PWK.filter(k=>this.pwHas(k)); if(!this.pwSel()||L.length<2){ this.openPanel('pouv'); return; } this.pwChoose(L[(L.indexOf(pwS().sel)+1)%L.length]); };

  /* ---------------- fenêtre « Pouvoirs et ailes » ---------------- */
  M.pwBuy=function(k){ const W=pwS(), K=PW[k], free=!W.own.length; if(this.pwHas(k)&&!free){ this.closePanel(); this.pwChoose(k); return true; }
    if(!free){ if((S.mc.cash||0)<K.price){ banner('🪙 Il te manque '+(K.price-(S.mc.cash||0))+' pièces. Combats des monstres, réussis des missions ou ouvre des coffres !'); sfx('nope'); return false; } S.mc.cash-=K.price; }
    W.own.push(k); W.sel=k; sfx('win'); vib(60); burst(this.scene,P.x,P.y+1.6,P.z,K.c,18,5,true); let t='✨ Tu as le pouvoir '+K.de+' ! '+K.d;
    if(free&&!wgS().lv){ Object.assign(wgS(),{lv:1,on:true}); t='🎁 Pouvoir '+K.de+' et ailes de dragon ! Garde ▲ appuyé pour t\'envoler'; } this.closePanel(); banner(t); save(); return true; };
  M.wgBuy=function(n){ const W=wgS(), L=WGL[n]; if(n!==W.lv+1||!L) return false; if(L.price){ if((S.mc.cash||0)<L.price){ banner('🪙 Il te manque '+(L.price-(S.mc.cash||0))+' pièces'); sfx('nope'); return false; } S.mc.cash-=L.price; } W.lv=n; if(n===1) W.on=true; W.c=n-1; sfx('win'); burst(this.scene,P.x,P.y+1.6,P.z,WGC[W.c].m,22,5,true); banner('🐉 '+L.n+' ! '+(!W.on?'Choisis « Avec les ailes » pour les porter':n===1?'Garde ▲ appuyé pour t\'envoler':'Tu voles plus vite et plus longtemps')); save(); return true; };
  M.pwPanel=function(body){ const cr=this.mode==='creative', W=pwS(), free=!W.own.length, p=el('p');
    p.textContent=free?'🎁 Choisis ton premier pouvoir : il est gratuit, et tu reçois aussi des ailes de dragon !':cr?'En créatif, tu as tous les pouvoirs. Touche un élément pour le prendre.':'🪙 '+(S.mc.cash||0)+' pièces. Les autres pouvoirs s\'achètent, ou se trouvent dans les coffres aux trésors.'; body.appendChild(p);
    for(const k of PWK){ const K=PW[k], has=this.pwHas(k)&&!free, l=pwLv(k), x=W.x[k]||0, R=this.mkRow(K.ic,K.n+(has?' '+'⭐'.repeat(l):''),K.d), b=el('button','buy'); R.r.classList.add('pwrow'); R.r.style.setProperty('--c',K.c==='#ffffff'?'#8fc4ff':K.c);
      if(has&&l<3){ const q=el('div','qbar'), u=el('u'); u.style.width=Math.round((x-PWLV[l-1])/(PWLV[l]-PWLV[l-1])*100)+'%'; q.appendChild(u); R.t.appendChild(q); }
      b.textContent=free?'🎁 Choisir':has?(W.sel===k?'✅ Choisi':'Prendre'):'🪙 '+K.price; b.addEventListener('click',()=>this.pwBuy(k)); R.r.appendChild(b); body.appendChild(R.r); }
    if(!free){ const t=el('p'); t.textContent=(IS_TOUCH?'':'⌨️ R : lancer · T : changer de pouvoir. ')+'💡 Essaie de mélanger : du feu, de la glace ou des éclairs dans une tornade 🌪️, du feu sur un nuage toxique 🤢, de l\'eau puis la foudre ⚡… et plus tu utilises un pouvoir, plus il gagne d\'étoiles.'; body.appendChild(t); } };
  /* garder ou enlever les ailes (le choix est gardé d'une partie à l'autre) */
  M.wgSet=function(on){ const W=wgS(); if(!W.lv||!!W.on===!!on) return; W.on=!!on; if(!on&&this.wg&&!this.anV) this.wgClose(); sfx('click'); if(this.pwX&&foot(this)) this.pwPuff(P.x,P.y+1.2,P.z,10,2,'nuage',0.2); tone(on?420:760,on?860:360,0.18,'triangle',0.05); if(!this.panel) toast(on?'🐉 Ailes mises ! Garde ▲ appuyé pour voler':'🎒 Ailes rangées. Tu peux les remettre quand tu veux'); saveSoon(); };
  M.wgChoix=function(body,k){ if(!wgS().lv) return; const w=el('div','wgch'); for(const [v,t] of [[true,'🐉 Avec les ailes'],[false,'🎒 Sans les ailes']]){ const s=!!wgS().on===v, b=el('button',s?'on':''); b.textContent=(s?'✅ ':'')+t; b.setAttribute('aria-pressed',s); b.addEventListener('click',()=>{ if(s){ sfx('click'); return; } this.wgSet(v); this.openPanel(k); }); w.appendChild(b); } body.appendChild(w); };
  M.wgPanel=function(body){ const cr=this.mode==='creative', G0=wgS(), lv=this.wgLv();
    const h=el('h4','set-h'); h.textContent='Ailes de dragon 🐉'; body.appendChild(h); const n=G0.lv, R=this.mkRow('🐉',n?WGL[lv].n:'Ailes de dragon',n?'Garde ▲ appuyé pour décoller et monter, lâche pour planer, ▼ pour piquer. Tu ne te fais plus mal en tombant.':'Offertes avec ton premier pouvoir ! Vole et plane, même en survie.');
    body.appendChild(R.r); this.wgChoix(body,'plus');
    const ph=!!n&&this.phenix&&this.phenix(); if(n&&G0.on&&(lv>1||ph)){ const w=el('div','prt-cols'); body.appendChild(w); for(let i=0;i<4;i++){ if(i===3?!ph:i>=lv) continue; const b=el('button',G0.c===i?'on':''); b.textContent=WGC[i].n; b.style.background=WGC[i].a; b.addEventListener('click',()=>{ G0.c=i; sfx('click'); saveSoon(); this.openPanel('plus'); }); w.appendChild(b); } }
    if(n&&!cr&&n<3){ const L=WGL[n+1], Q=this.mkRow('⬆️',L.n,n===1?'Deux fois plus d\'endurance, et plus rapides.':'Tu voles très longtemps et très vite !'), b=el('button','buy'); b.textContent='🪙 '+L.price; b.addEventListener('click',()=>{ if(this.wgBuy(n+1)) this.openPanel('plus'); }); Q.r.appendChild(b); body.appendChild(Q.r); }
    if(n){ const t=el('p'); t.textContent=(IS_TOUCH?'':'⌨️ Espace : voler · Maj : piquer. ')+'Les ailes t\'emmènent où tu veux ; contre un mur, tu peux aussi grimper !'; body.appendChild(t); } };
  { const op=M.openPanel; M.openPanel=function(kind){ this.pwPal(false); this.pwJet=null;
      if(kind==='pouv'||kind==='cost'||kind==='anim'||kind==='plus'||kind==='hero'||kind==='tenue'||kind==='form'){ op.call(this,'inv'); this.panel=kind; const p=$('mcPanel'), hd=p.children[0], body=p.children[1], tab=kind==='pouv'?0:kind==='anim'?2:kind==='form'?3:kind==='plus'?4:1; if(hd&&hd.children[0]) hd.children[0].textContent=kind==='hero'?'🎨 Crée ton héros':kind==='tenue'?'👕 Les tenues de Biscoto':['✨ Pouvoirs','🎭 Costumes et héros','🐾 Deviens un animal','🦎 Prends une forme','🐉 Ailes, bateau, Soleil'][tab]; if(body){ body.innerHTML=''; const w=el('div','pwtabs'); [['✨','Pouvoirs','pouv'],['🎭','Costumes','cost'],['🐾','Animaux','anim'],['🦎','Formes','form'],['🐉','Et plus','plus']].forEach(([ic,t,k],i)=>{ const b=el('button',i===tab?'on':'','<i>'+ic+'</i><span>'+t+'</span>'); b.addEventListener('click',()=>{ sfx('click'); this.openPanel(k); }); w.appendChild(b); }); body.appendChild(w); if(body.scrollTop) body.scrollTop=0; kind==='hero'?this.heroPanel(body):kind==='tenue'?this.tenPanel(body):tab===0?this.pwPanel(body):tab===1?this.cosPanel(body):tab===2?this.anPanel(body):tab===3?this.apPanel(body):this.plusPanel(body); } return; }
      const r=op.apply(this,arguments); if(kind==='inv'){ const p=$('mcPanel'), body=p&&p.children&&p.children[1]; if(body){ const h=el('h4','set-h'), g=el('div','invg'); h.textContent='Pouvoirs et costumes ✨'; if(!pwS().own.length){ const b=el('button','','<span class="ie">🎁</span>'), s=el('span'); s.textContent='Pouvoirs'; b.appendChild(s); b.addEventListener('click',()=>this.openPanel('pouv')); g.appendChild(b); }
          for(const k of PWK){ if(!this.pwHas(k)) continue; const b=el('button',pwS().sel===k?'on':'','<span class="ie">'+PW[k].ic+'</span>'), s=el('span'); s.textContent=PW[k].n; b.appendChild(s); b.addEventListener('click',()=>{ this.closePanel(); this.pwChoose(k); }); g.appendChild(b); }
          const b=el('button','','<span class="ie">🐉</span>'), s=el('span'); s.textContent='Ailes'; b.appendChild(s); b.addEventListener('click',()=>this.openPanel('plus')); g.appendChild(b); const c=el('button','','<span class="ie">🎭</span>'), t=el('span'); t.textContent='Costumes'; c.appendChild(t); c.addEventListener('click',()=>this.openPanel('cost')); g.appendChild(c); const a=el('button','','<span class="ie">🐾</span>'), u=el('span'); u.textContent='Animaux'; a.appendChild(u); a.addEventListener('click',()=>this.openPanel('anim')); g.appendChild(a); const f=el('button','','<span class="ie">🦎</span>'), v=el('span'); v.textContent='Formes'; f.appendChild(v); f.addEventListener('click',()=>this.openPanel('form')); g.appendChild(f); const at=body.children[1]||null; if(at){ body.insertBefore(h,at); body.insertBefore(g,at); } else { body.appendChild(h); body.appendChild(g); } } }
      return r; }; }
  { const rs=M.renderShop; M.renderShop=function(body){ const W=pwS(), h=el('h4','set-h'); h.textContent='Pouvoirs et costumes ✨'; body.appendChild(h); const R=this.mkRow('✨','Pouvoirs des éléments',W.own.length?'Feu, glace, foudre, nuages toxiques… : '+(this.mode==='creative'?'tous à toi !':W.own.length+' sur '+PWK.length+'.')+' Et tes ailes de dragon 🐉':'Feu, glace, foudre, nuages toxiques… : le premier est offert, avec des ailes de dragon 🐉 !'), b=el('button','buy'); b.textContent=W.own.length?'Voir':'🎁 Ouvrir'; b.addEventListener('click',()=>{ sfx('click'); this.openPanel('pouv'); }); R.r.appendChild(b); body.appendChild(R.r); if(this.cosRow) this.cosRow(body); if(this.anRow) this.anRow(body); return rs.apply(this,arguments); }; }
  /* un pouvoir se cache dans les coffres aux trésors (survie) */
  { const gl=M.giveLoot; M.giveLoot=function(key,h,L){ const r=gl.apply(this,arguments), W=pwS(), no=PWK.filter(k=>W.own.indexOf(k)<0); if(this.mode==='survival'&&no.length&&L&&(L.big||Math.random()<0.35)){ const k=no[Math.floor(Math.random()*no.length)]; W.own.push(k); if(W.own.length===1){ W.sel=k; if(!wgS().lv) Object.assign(wgS(),{lv:1,on:true}); } save(); setTimeout(()=>{ if(G===this) banner(PW[k].ic+' Dans le coffre, tu trouves le pouvoir '+PW[k].de+' !'); },1600); } return r; }; }

  /* ---------------- en ligne ---------------- */
  { const ns=M.netState; M.netState=function(){ const s=ns.apply(this,arguments); if(Array.isArray(s)&&PA&&PA.wgs) s[5]|=32|(PA.wgs.op?64:0)|(PA.wgs.up?128:0)|((PA.wgs.c&3)<<8); return s; }; }
  { const nd=M.netDraw; M.netDraw=function(p,dt){ if(p.A&&p.s){ const f=p.s[5]|0; if(f&32){ const w=wgOn(p.A,(f>>8)&3); if(w){ w.op=!!(f&64); w.up=!!(f&128); w.dn=false; } } else if(p.A.wgs) wgOff(p.A); }
      const r=nd.apply(this,arguments), J=p.pj; if(J&&p.A&&this.pwX){ J.t-=dt; if(J.t<=0) p.pj=null; else this.pwJetAt(J,p.x,p.y,p.z,J.d[0],J.d[1],J.d[2],J.lv,dt,false); } return r; }; }
  { const nm=M.netMsg; M.netMsg=function(from,m){ const q=NET.players.get(from), fin=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
      if(m&&PW[m.pw]&&!PW[m.pw].hold&&fin(m.a,7)){ if(!this.pwX||!q) return; const now=performance.now(); if(now-(q.pwT||0)<250) return; q.pwT=now; const a=m.a.slice(), l=Math.hypot(a[3],a[4])||1; a[3]/=l; a[4]/=l; if(Math.hypot(a[0]-P.x,a[2]-P.z)<90) this.pwGo(m.pw,a,false); return; }
      if(m&&fin(m.pj,5)){ if(!q) return; const e=PWK[m.pj[0]]; if(!PW[e]||!PW[e].hold) return; const l=Math.hypot(m.pj[1],m.pj[2],m.pj[3])||1, d=[m.pj[1]/l,m.pj[2]/l,m.pj[3]/l]; if(q.pj&&q.pj.el===e){ q.pj.d=d; q.pj.t=0.45; } else q.pj={el:e,d,t:0.45,lv:clamp(Math.round(m.pj[4]),1,3)}; return; }
      return nm?nm.apply(this,arguments):undefined; }; }

  /* ---------------- départ, fin, changement de planète ---------------- */
  M.pwFlush=function(){ for(const b of this.pwB||[]) this.scene.remove(b.m); this.pwB=[]; for(const T of this.pwT||[]) for(const c of T.cap) c.e.tw=0; this.pwT=[]; this.pwQ=[]; this.pwJet=null; this.pwSlam=null; if(this.pwGl) this.pwGl.k=0; };
  for(const f of ['enterPlanet','leavePlanet','shipEnter']) if(M[f]){ const o=M[f]; M[f]=function(){ if(this.pwX) this.pwFlush(); return o.apply(this,arguments); }; }
  { const st=M.start; M.start=function(){ this.pwX=null; this.wg=null; this.pwB=[]; this._pwIc=this._pwEv=this._pwOn=this._wgV=this._wgO=this._wgE=undefined; this.wgCam=0; const r=st.apply(this,arguments); try{ this.pwInit(); this.pwHud(); }catch(e){ console.warn(e); } return r; }; }
  { const s0=M.stop; M.stop=function(){ try{ this.pwUp(); this.pwFlush(); if(this.wg) this.wgClose(); P.fall=0; if(PA) wgOff(PA); this.pwPal(false); const h=$('hud'); if(h&&h.classList) h.classList.remove('pouv','wgb','wings'); }catch(e){ console.warn(e); } return s0.apply(this,arguments); }; }
  /* les boutons */
  { const hud=$('hud'), mkb=(id,cls,tx,lab)=>{ const b=document.createElement('button'); b.id=id; b.className=cls; b.textContent=tx; b.setAttribute('aria-label',lab); hud.appendChild(b); return b; };
    if(hud&&hud.appendChild){ const b=mkb('mcPow','rbtn ia','✨','Pouvoir'), s=mkb('mcPowSel','ia','🔄','Changer de pouvoir'), p=document.createElement('div'), w=document.createElement('div'); p.id='mcPowPal'; p.className='ia'; hud.appendChild(p); w.id='mcWgB'; w.appendChild(document.createElement('u')); hud.appendChild(w);
      holdBtn(b,()=>{ const g=G; if(g&&g.id==='mc'&&g.pwDown&&!g.over) g.pwDown(); },()=>{ if(G&&G.pwUp) G.pwUp(); }); s.addEventListener('click',()=>{ if(G&&G.id==='mc'&&G.pwPal) G.pwPal(); }); } }
  addEventListener('keydown',e=>{ if(mode!=='game'||!G||G.id!=='mc'||e.repeat||G.over||G.panel==='console'||(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName||''))) return; if(!foot(G)) return; if(e.code==='KeyR') G.pwDown(); else if(e.code==='KeyT') G.pwNext(); });
  addEventListener('keyup',e=>{ if(e.code==='KeyR'&&G&&G.pwUp) G.pwUp(); });
  addEventListener('blur',()=>{ if(G&&G.pwUp) G.pwUp(); });
}
/* trophées */
TROS.push({id:'pw1',ic:'✨',t:'Apprenti magicien',d:'Aie 3 pouvoirs dans le Monde de Blocs',n:3,c:60,v:()=>pwS().own.length},{id:'pw6',ic:'🧙',t:'Maître des éléments',d:'Aie 6 pouvoirs dans le Monde de Blocs',n:6,c:200,v:()=>pwS().own.length},{id:'pw9',ic:'🌟',t:'Pouvoir ultime',d:'Gagne 3 étoiles sur un pouvoir',n:3,c:150,v:()=>Math.max(1,...PWK.map(pwLv))},{id:'wg1',ic:'🐉',t:'Enfant dragon',d:'Vole 1000 mètres avec tes ailes',n:1000,c:120,v:()=>wgS().m||0});
