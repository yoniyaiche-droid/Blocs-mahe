/* =========================================================
   35. Parler en direct pendant le jeu en ligne (voix)
   - Bouton 🎙️ à côté de 💬 (et dans la fenêtre 👥) : le micro
     est coupé au départ. Toucher = allumer / couper ;
     garder appuyé = talkie-walkie (on parle tant qu'on appuie).
   - La voix passe par le même chemin que le jeu (direct WebRTC,
     sinon relais Supabase) : 16 000 sons par seconde compressés
     en ADPCM (4 bits), morceaux de 40 ms ({t:'v',a:base64,l:niveau}).
   - Son propre (déc. 2026, retours sur vrais téléphones : « ça
     coupe, ça grésille, trop de retard ») : au micro, vrai filtre
     anti-repliement avant de passer à 16 000 ; au haut-parleur,
     lecture continue dans un AudioWorklet (une file par copain,
     lissage entre les échantillons, fondus, pas de clic entre
     les morceaux), file courte (60 à 110 ms en direct) qui grandit
     si le réseau a des trous ou arrive par paquets (relais), puis
     redescend toute seule ; limiteur de volume.
     La fenêtre 👥 dit si la connexion est directe ou par relais.
     Les silences ne sont pas envoyés. L'hôte renvoie la voix
     d'un invité aux autres invités.
   - On voit qui parle : 🔊 au-dessus de sa tête et « 🔊 Léo »
     à côté du bouton ; la musique baisse pendant qu'un copain
     parle. 🔇 dans la fenêtre 👥 pour ne plus entendre.
   - Le micro est rendu 60 s après l'avoir coupé, quand l'appli
     passe en arrière-plan ou quand on quitte la partie.
   ========================================================= */
const VC_SR=16000, VC_N=640;
const IMA_IDX=[-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8];
const IMA_STEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const VC={on:false,hear:true,st:null,src:null,proc:null,zero:null,busy:false,buf:new Float32Array(VC_N),bn:0,acc:0,cnt:0,pos:0,ep:{p:0,i:0},quiet:9,qt:9,lv:0,wkOK:null,wkP:null,
  peers:new Map(),spk:new Map(),out:null,outAC:null,wkAC:null,offT:0,pd:null,told:false,tapT:0,fT:0,duckG:null,duckV:-1,sent:0,got:0,played:0,drop:0,under:0};
/* ---------- compression ADPCM (chaque morceau porte son état de départ : il se décode seul) ---------- */
function vcEnc(s,st){ const n=s.length, u=new Uint8Array(3+((n+1)>>1)); let p=st.p, ix=st.i;
  u[0]=p&255; u[1]=(p>>8)&255; u[2]=ix;
  for(let k=0;k<n;k++){ let step=IMA_STEP[ix], d=s[k]-p, nb=0; if(d<0){ nb=8; d=-d; }
    let vd=step>>3; if(d>=step){ nb|=4; d-=step; vd+=step; } step>>=1; if(d>=step){ nb|=2; d-=step; vd+=step; } step>>=1; if(d>=step){ nb|=1; vd+=step; }
    p+=nb&8?-vd:vd; p=p>32767?32767:p<-32768?-32768:p; ix+=IMA_IDX[nb]; ix=ix<0?0:ix>88?88:ix;
    if(k&1) u[3+(k>>1)]|=nb<<4; else u[3+(k>>1)]=nb; }
  st.p=p; st.i=ix; return u; }
function vcDec(u){ if(!u||u.length<4) return null; let p=u[0]|u[1]<<8; if(p>32767) p-=65536; let ix=Math.min(88,u[2]); const n=(u.length-3)*2, f=new Float32Array(n);
  for(let k=0;k<n;k++){ const b=u[3+(k>>1)], nb=k&1?b>>4:b&15, step=IMA_STEP[ix]; let vd=step>>3; if(nb&4) vd+=step; if(nb&2) vd+=step>>1; if(nb&1) vd+=step>>2;
    p+=nb&8?-vd:vd; p=p>32767?32767:p<-32768?-32768:p; ix+=IMA_IDX[nb]; ix=ix<0?0:ix>88?88:ix; f[k]=p/32768; }
  return f; }
function vcB64(u){ let s=''; for(let i=0;i<u.length;i+=4096) s+=String.fromCharCode.apply(null,u.subarray(i,i+4096)); return btoa(s); }
function vcUnB64(t){ const s=atob(t), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; }
/* ---------- micro → morceaux de 0,1 s ----------
   Le micro est lu par un AudioWorklet (fil audio : rien n'est perdu même si
   l'image est lente), sinon par un ScriptProcessor (anciens navigateurs). */
const VC_WK=`
/* micro : filtre passe-bas (sinus cardinal fenêtré, 18 coefficients, table de 64 phases) puis 16 000 échantillons/s, morceaux de 640 (40 ms) */
class VcCap2 extends AudioWorkletProcessor{
  constructor(){ super(); const sr=sampleRate, H=8, PH=64, K=2*H+2, fc=Math.min(0.45,7000/sr); this.H=H; this.PH=PH; this.K=K; this.st=sr/16000;
    this.tab=new Float32Array((PH+1)*K);
    for(let p=0;p<=PH;p++){ const fr=p/PH; let sum=0;
      for(let k=0;k<K;k++){ const d=k-H-fr, x=2*fc*d, sc=Math.abs(x)<1e-9?1:Math.sin(Math.PI*x)/(Math.PI*x), a=Math.abs(d)/(H+1), w=a>=1?0:0.42+0.5*Math.cos(Math.PI*a)+0.08*Math.cos(2*Math.PI*a), v=sc*w; this.tab[p*K+k]=v; sum+=v; }
      for(let k=0;k<K;k++) this.tab[p*K+k]/=sum||1; }
    this.R=4096; this.ring=new Float32Array(this.R); this.w=0; this.t=H+1; this.out=new Float32Array(640); this.n=0; }
  process(inp){ const x=inp[0]&&inp[0][0]; if(!x) return true; const R=this.R, ring=this.ring, H=this.H, K=this.K, tab=this.tab;
    for(let i=0;i<x.length;i++) ring[(this.w+i)%R]=x[i]; this.w+=x.length;
    while(this.t+H+1<this.w){ const b=Math.floor(this.t), o=Math.round((this.t-b)*this.PH)*K, s0=b-H; let v=0;
      for(let k=0;k<K;k++) v+=ring[(s0+k)%R]*tab[o+k];
      this.out[this.n++]=v; if(this.n>=640){ this.port.postMessage(this.out.slice(0)); this.n=0; } this.t+=this.st; }
    return true; } }
registerProcessor('vc-cap2',VcCap2);
/* haut-parleur : une file par copain, lecture continue (interpolation cubique 16 000 → sortie), fondus, file qui s'adapte */
class VcPlay extends AudioWorkletProcessor{
  constructor(){ super(); this.N=32768; this.b=new Float32Array(this.N); this.w=0; this.r=0; this.on=false; this.tgt=1760; this.g=0; this.lv=0; this.ok=0; this.last=-1e9; this.step=16000/sampleRate; this.under=0; this.skip=0; this.rep=0;
    this.port.onmessage=e=>{ const d=e.data; if(!(d instanceof Float32Array)) return; const N=this.N;
      if(this.w-this.r+d.length>N-512){ this.r=this.w+d.length-this.tgt; this.skip++; }
      for(let i=0;i<d.length;i++) this.b[(this.w+i)%N]=d[i]; this.w+=d.length;
      /* écart entre deux arrivées (relais : paquets toutes les 120 ms) : la file est au moins aussi longue */
      const gap=(currentFrame-this.last)*16000/sampleRate; this.last=currentFrame;
      if(gap>0&&gap<16000){ this.jg=Math.max(gap,(this.jg||0)*0.95); const want=Math.min(4800,Math.max(960,this.jg+480)); if(want>this.tgt){ this.tgt=want; this.ok=0; } } }; }
  process(_,outs){ const o=outs[0][0], n=o.length, N=this.N, b=this.b; let have=this.w-this.r;
    if(++this.rep>=375){ this.rep=0; this.port.postMessage({tgt:this.tgt,have:Math.round(have),under:this.under,skip:this.skip}); }
    if(!this.on){ if(have>=this.tgt){ this.on=true; this.g=0; } else { o.fill(0); return true; } }
    if(have>this.tgt*3+4800){ this.r=this.w-this.tgt; this.skip++; have=this.tgt; }
    const st=this.step*(have>this.tgt*1.8+480?1.05:1);
    for(let i=0;i<n;i++){ have=this.w-this.r; let v=this.lv;
      if(have>=4){ const ip=Math.floor(this.r), f=this.r-ip, y0=b[(ip-1+N)%N], y1=b[ip%N], y2=b[(ip+1)%N], y3=b[(ip+2)%N];
        v=y1+0.5*f*(y2-y0+f*(2*y0-5*y1+4*y2-y3+f*(3*(y1-y2)+y3-y0))); this.r+=st; if(this.g<1) this.g=Math.min(1,this.g+0.01); }
      else { this.g=Math.max(0,this.g-0.02); if(this.g<=0){ for(let k=i;k<n;k++) o[k]=0; this.on=false;
          if(currentFrame-this.last<sampleRate*0.25){ this.under++; this.tgt=Math.min(4800,this.tgt+320); this.ok=0; }
          this.lv=0; return true; } }
      this.lv=v; o[i]=v*this.g; }
    this.ok+=n; if(this.ok>sampleRate&&this.tgt>Math.max(960,(this.jg||0)+480)){ this.tgt-=160; this.ok=0; }
    return true; } }
registerProcessor('vc-play',VcPlay);`;
function vcLoadWk(){ if(VC.wkOK===AC) return Promise.resolve(true); if(VC.wkP&&VC.wkAC===AC) return VC.wkP;
  if(!AC||!AC.audioWorklet||!window.AudioWorkletNode) return Promise.resolve(false);
  VC.wkAC=AC; const u=URL.createObjectURL(new Blob([VC_WK],{type:'application/javascript'})), ac=AC;
  VC.wkP=ac.audioWorklet.addModule(u).then(()=>{ if(VC.wkAC===ac) VC.wkOK=ac; return true; },()=>false).finally(()=>URL.revokeObjectURL(u)); return VC.wkP; }
async function vcNode(){
  if(await vcLoadWk()){ try{
      const n=new AudioWorkletNode(AC,'vc-cap2',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});
      n.port.onmessage=e=>{ try{ vcBlock(e.data); }catch(_){} }; return n; }catch(e){} }
  const pr=AC.createScriptProcessor(4096,1,1); pr.onaudioprocess=e=>{ try{ vcIn(e.inputBuffer.getChannelData(0),AC.sampleRate); }catch(_){} }; return pr; }
function vcBlock(b){ if(!VC.on||!netOn()||!(b instanceof Float32Array)){ VC.lv*=0.7; return; } vcChunk(b); }
function vcIn(x,sr){
  if(!VC.on||!netOn()){ VC.bn=0; VC.acc=0; VC.cnt=0; VC.lv*=0.7; return; }
  const r=Math.max(1,sr/VC_SR), b=VC.buf; let acc=VC.acc, cnt=VC.cnt, pos=VC.pos;
  for(let i=0;i<x.length;i++){ acc+=x[i]; cnt++; pos+=1; if(pos>=r){ pos-=r; b[VC.bn++]=acc/cnt; acc=0; cnt=0; if(VC.bn>=VC_N){ VC.bn=0; vcChunk(b); } } }
  VC.acc=acc; VC.cnt=cnt; VC.pos=pos; }
function vcChunk(b){ let e=0; for(let i=0;i<b.length;i++) e+=b[i]*b[i]; const rms=Math.sqrt(e/b.length); VC.lv=rms;
  /* pendant qu'un copain parle, seuil plus haut : l'écho de sa voix dans le haut-parleur ne repart pas vers lui */
  const tn=typeof performance!=='undefined'?performance.now():0; let gate=0.005; VC.peers.forEach(q=>{ if(tn-q.rx<300) gate=0.02; });
  if(rms<gate){ VC.qt+=b.length/VC_SR; if(VC.qt>0.6) return; } else VC.qt=0;
  const s=new Int16Array(b.length); for(let i=0;i<b.length;i++){ const v=b[i]*32767; s[i]=v>32767?32767:v<-32768?-32768:v; }
  netSend({t:'v',a:vcB64(vcEnc(s,VC.ep)),l:Math.min(9,Math.round(rms*90))}); VC.sent++; }
async function vcStart(){
  if(VC.st) return true; if(VC.busy) return false;
  const md=navigator.mediaDevices; unlockAudio();
  if(!md||!md.getUserMedia||!AC||!AC.createScriptProcessor||!AC.createMediaStreamSource){ banner('🎙️ Le micro ne marche pas ici : ouvre Blocs Mahé dans Chrome ou Safari.'); sfx('nope'); return false; }
  VC.busy=true;
  try{ const st=await md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
    if(!netOn()||VC.st){ st.getTracks().forEach(t=>t.stop()); return !!VC.st; }
    unlockAudio(); const pr=await vcNode();
    if(!netOn()||VC.st){ st.getTracks().forEach(t=>t.stop()); try{ pr.disconnect(); }catch(e){} return !!VC.st; }
    const src=AC.createMediaStreamSource(st), z=AC.createGain(); z.gain.value=0;
    src.connect(pr); pr.connect(z); z.connect(AC.destination);
    Object.assign(VC,{st,src,proc:pr,zero:z,bn:0,acc:0,cnt:0,pos:0,quiet:9,qt:9});
    st.getTracks().forEach(t=>{ t.onended=()=>{ if(VC.st===st){ vcStop(); vcSet(false); } }; });
    return true;
  }catch(e){ const deny=e&&(e.name==='NotAllowedError'||e.name==='SecurityError');
    banner(deny?'🚫 Micro refusé : autorise le micro pour Blocs Mahé dans les réglages du téléphone.':'🎙️ Aucun micro trouvé sur cet appareil.'); sfx('nope'); return false; }
  finally{ VC.busy=false; } }
function vcStop(){ const st=VC.st; VC.st=null;
  try{ if(VC.src) VC.src.disconnect(); if(VC.proc){ VC.proc.onaudioprocess=null; if(VC.proc.port) VC.proc.port.onmessage=null; VC.proc.disconnect(); } if(VC.zero) VC.zero.disconnect(); }catch(e){}
  VC.src=VC.proc=VC.zero=null; VC.lv=0; if(st) st.getTracks().forEach(t=>{ try{ t.stop(); }catch(e){} }); }
async function vcSet(on){
  if(on){ if(VC.on) return; if(!netOn()){ banner('👥 Rejoins une partie en ligne pour parler à tes copains'); return; }
    VC.on=true; vcUI(); sfx('click');
    const ok=await vcStart(); if(!ok){ VC.on=false; vcUI(); return; }
    if(VC.on&&!VC.told){ VC.told=true; banner('🎙️ Micro allumé : tes copains t\'entendent !'); } }
  else { if(!VC.on) return; VC.on=false; VC.offT=Date.now(); VC.bn=0; vcUI(); sfx('click'); } }
function vcUI(){ const b=$('netMic'); if(b){ b.classList.toggle('on',VC.on); b.setAttribute('aria-pressed',VC.on?'true':'false'); } netRender(); if(mode==='menu') netBadge(); }
/* ---------- haut-parleur : chaque copain a sa petite file d'attente ---------- */
function vcOut(){ if(!VC.out||VC.outAC!==AC){ const g=AC.createGain(), c=AC.createDynamicsCompressor(); g.gain.value=1.5;
    /* limiteur : la voix ne sature jamais (pas de grésillement quand le copain crie) */
    try{ c.threshold.value=-12; c.knee.value=6; c.ratio.value=12; c.attack.value=0.003; c.release.value=0.2; }catch(e){} g.connect(c); c.connect(AC.destination); VC.out=g; VC.outAC=AC; VC.peers.clear(); } return VC.out; }
function vcPeer(id){ const out=vcOut(); let p=VC.peers.get(id);
  if(!p){ p={t:0,lead:0.16,rx:0,g:AC.createGain(),wk:null,st:null}; p.g.connect(out); VC.peers.set(id,p); }
  if(!p.wk&&VC.wkOK===AC){ try{ p.wk=new AudioWorkletNode(AC,'vc-play',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]}); p.wk.connect(p.g); p.wk.port.onmessage=e=>{ p.st=e.data; }; }catch(e){ p.wk=null; } }
  return p; }
function vcDrop(p){ try{ p.g.disconnect(); if(p.wk){ p.wk.port.onmessage=null; p.wk.disconnect(); } }catch(e){} }
function vcPlay(id,f){
  if(VC.wkOK!==AC) vcLoadWk();
  const p=vcPeer(id), nowP=performance.now();
  if(p.wk){ p.rx=nowP; p.wk.port.postMessage(f,[f.buffer]); VC.played++; return; }
  /* sans AudioWorklet (vieux navigateurs) : morceaux programmés les uns après les autres */
  const sr=AC.sampleRate, r=sr/VC_SR, n=Math.floor(f.length*r), bf=AC.createBuffer(1,n,sr), o=bf.getChannelData(0), m=f.length-1;
  for(let i=0;i<n;i++){ const x=i/r, j=x|0, t=x-j; o[i]=j<m?f[j]+(f[j+1]-f[j])*t:f[m]; }
  const now=AC.currentTime;
  if(p.t<now+0.01){ if(nowP-p.rx<400) p.lead=Math.min(0.6,p.lead+0.06); p.t=now+p.lead; VC.under++; }
  else if(p.t-now>p.lead+1.2){ p.rx=nowP; VC.drop++; return; }
  else p.lead=Math.max(0.16,p.lead-0.0005);
  /* en retard (les morceaux sont arrivés d'un coup) : on lit un peu plus vite pour rattraper */
  const rate=p.t-now>p.lead+0.3?1.06:1;
  p.rx=nowP; const s=AC.createBufferSource(); s.buffer=bf; s.playbackRate.value=rate; s.connect(p.g); s.start(p.t); p.t+=bf.duration/rate; VC.played++; }
function vcGot(id,d){
  if(typeof id!=='string'||typeof d.a!=='string'||d.a.length<8||d.a.length>6000) return false;
  let u; try{ u=vcUnB64(d.a); }catch(e){ return false; }
  const l=Number.isInteger(d.l)?Math.max(0,Math.min(9,d.l)):0; VC.got++;
  if(l>=1) VC.spk.set(id,performance.now());
  if(VC.hear&&AC){ if(AC.state==='running'){ const f=vcDec(u); if(f) vcPlay(id,f); }
    else if(Date.now()-VC.tapT>15000){ VC.tapT=Date.now(); netFeed('🔊 Touche l\'écran pour entendre tes copains'); } }
  return true; }
/* ---------- qui parle : 🔊 au-dessus de la tête, nom à côté du bouton, musique plus douce ---------- */
function vcTag(){ const c=makeCanvas(128,128), g=c.getContext('2d');
  g.fillStyle='rgba(255,255,255,.94)'; g.beginPath(); g.arc(64,58,50,0,Math.PI*2); g.fill(); g.beginPath(); g.moveTo(46,98); g.lineTo(60,124); g.lineTo(76,102); g.fill();
  g.fillStyle='#7b4ff0'; g.fillRect(30,46,18,26); g.beginPath(); g.moveTo(46,46); g.lineTo(68,28); g.lineTo(68,90); g.lineTo(46,72); g.fill();
  g.strokeStyle='#7b4ff0'; g.lineWidth=7; g.lineCap='round'; g.beginPath(); g.arc(70,59,16,-0.8,0.8); g.stroke(); g.beginPath(); g.arc(70,59,30,-0.8,0.8); g.stroke();
  const t=new THREE.CanvasTexture(c), mt=new THREE.SpriteMaterial({map:t,depthWrite:false,transparent:true}), s=new THREE.Sprite(mt);
  s.scale.set(0.62,0.62,1); s.position.y=3.38; s.renderOrder=11; return {s,t,mt}; }
function vcFrame(){
  const now=performance.now(); if(now-VC.fT<150) return; VC.fT=now;
  if(!netOn()){ if(VC.on||VC.st||VC.peers.size||VC.spk.size) vcReset(); return; }
  if(AC&&AC.state==='running'&&VC.wkOK!==AC&&!(VC.wkP&&VC.wkAC===AC)) vcLoadWk();   /* prêt avant que le copain parle */
  if(!VC.on&&VC.st&&!VC.busy&&Date.now()-VC.offT>60000) vcStop();
  const names=[]; VC.spk.forEach((t,id)=>{ if(now-t>700){ VC.spk.delete(id); return; } const p=NET.players.get(id); if(p) names.push(p.name); });
  const pill=$('netTalk'); if(pill){ const tx=names.length?'🔊 '+names.join(', '):''; if(pill._t!==tx){ pill._t=tx; pill.textContent=tx; pill.classList.toggle('on',!!tx); } }
  const b=$('netMic'); if(b&&b.style&&b.style.setProperty){ const lv=VC.on?Math.min(10,Math.round(VC.lv*120)):0; if(b._lv!==lv){ b._lv=lv; b.style.setProperty('--lv',lv+'px'); } }
  NET.players.forEach((p,id)=>{ const A=p.A; if(!A||!A.root) return; const on=VC.spk.has(id);
    if(!A.vtag){ if(!on) return; const T=vcTag(); A.vtag=T.s; A.root.add(T.s); if(!A.extra) A.extra=[]; A.extra.push(T.t,T.mt); }
    A.vtag.visible=on; });
  if(typeof BGM!=='undefined'&&BGM.g&&AC&&BGM.song){ const want=(VC.spk.size?0.3:1)*(BGM.song.vol||0.7);
    if(VC.duckG!==BGM.g){ VC.duckG=BGM.g; VC.duckV=BGM.song.vol||0.7; }
    if(Math.abs(VC.duckV-want)>0.001){ VC.duckV=want; try{ BGM.g.gain.setTargetAtTime(want,AC.currentTime,0.15); }catch(e){} } } }
function vcReset(){ VC.on=false; VC.pd=null; vcStop();
  VC.peers.forEach(vcDrop); VC.peers.clear(); VC.spk.clear();
  const b=$('netMic'); if(b) b.classList.remove('on'); const t=$('netTalk'); if(t){ t._t=''; t.textContent=''; t.classList.remove('on'); } }
/* ---------- fenêtre 👥 : allumer le micro, couper le son des copains ---------- */
function vcPanel(){ const b=$('netPanel'); if(!b||!b.classList.contains('on')||!netOn()||NET.busy) return; const body=b.children&&b.children[1]; if(!body) return;
  const box=el('div','vc-box'), h=el('h4'), p=el('p','net-small'); h.textContent='🎙️ Parler en direct'; box.appendChild(h);
  p.textContent='Touche 🎙️ pour allumer ou couper ton micro, ou garde-le appuyé pour parler comme avec un talkie-walkie. Tes copains t\'entendent seulement quand ton micro est allumé (bouton rouge).'; box.appendChild(p);
  const lk=vcLink(), q2=el('p','net-small'); q2.textContent=lk==='relay'?'🌐 Connexion par Internet (relais) : la voix arrive avec un peu plus de retard. Sur le même Wi-Fi, la connexion est souvent directe.':lk==='p2p'?'📶 Connexion directe entre les téléphones : la voix arrive vite.':'⏳ Connexion en cours…'; box.appendChild(q2);
  const mk=(txt,cls,fn)=>{ const q=el('button','net-btn'+(cls?' '+cls:'')); q.textContent=txt; q.addEventListener('click',fn); box.appendChild(q); return q; };
  mk(VC.on?'🔴 Couper mon micro':'🎙️ Allumer mon micro',VC.on?'vc-on':'',()=>{ unlockAudio(); vcSet(!VC.on); });
  mk(VC.hear?'🔊 J\'entends mes copains':'🔇 Je n\'entends plus mes copains','gray',()=>{ sfx('click'); unlockAudio(); VC.hear=!VC.hear;
    if(!VC.hear){ VC.peers.forEach(vcDrop); VC.peers.clear(); } netRender(); });
  const last=body.lastChild; if(last&&last.classList&&last.classList.contains('red')) body.insertBefore(box,last); else body.appendChild(box); }
/* connexion directe (WebRTC) ou par le relais Supabase ? */
function vcLink(){ const cs=NET.role==='host'?[...NET.conns.values()]:NET.host?[NET.host]:[]; if(!cs.length) return '?';
  if(cs.some(c=>c&&c.mode==='relay')) return 'relay'; if(cs.some(c=>c&&c.mode==='wait')) return '?'; return 'p2p'; }
/* ---------- branchements ---------- */
{ const f=netHandle; netHandle=function(from,d){
    if(d&&d.t==='v'){ if(vcGot(from,d)&&NET.role==='host') netBroadcast({t:'v',id:from,a:d.a,l:d.l},from); return; }
    return f.apply(this,arguments); }; }
{ const f=netReset; netReset=function(){ const r=f.apply(this,arguments); vcReset(); return r; }; }
{ const f=netRender; netRender=function(){ const r=f.apply(this,arguments); try{ vcPanel(); }catch(e){ console.warn(e); } return r; }; }
/* sur la carte « Jouer avec des copains » de l'accueil : rappel que le micro est allumé */
{ const f=netCard; netCard=function(p){ const r=f.apply(this,arguments); try{ if(VC.on&&netOn()){ const c=p.lastChild, sm=c&&c.querySelector&&c.querySelector('.tx span'); if(sm) sm.textContent+=' · 🎙️ micro allumé'; } }catch(e){} return r; }; }
{ const f=bgmTick; bgmTick=function(){ const r=f.apply(this,arguments); try{ vcFrame(); }catch(e){ console.warn(e); } return r; }; }
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&(VC.on||VC.st)){ VC.on=false; VC.pd=null; vcStop(); vcUI(); } });
document.addEventListener('pointerdown',()=>{ if(netOn()&&AC&&AC.state!=='running') unlockAudio(); },true);
{ const cb=$('netChatB'), nc=$('netChat'); if(cb&&cb.parentNode&&!$('netMic')){
    const b=el('button','iconbtn ia'), t=el('div'); b.id='netMic'; t.id='netTalk'; b.textContent='🎙️'; b.setAttribute('aria-label','Micro : parler à tes copains'); b.setAttribute('aria-pressed','false');
    if(nc&&nc.parentNode===cb.parentNode){ cb.parentNode.insertBefore(b,nc); cb.parentNode.insertBefore(t,nc); } else { cb.parentNode.appendChild(b); cb.parentNode.appendChild(t); }
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); unlockAudio(); try{ b.setPointerCapture(e.pointerId); }catch(_){}
      VC.pd={t:e.timeStamp||performance.now(),was:VC.on,rd:!!VC.st}; if(!VC.on) vcSet(true); });
    const up=e=>{ const d=VC.pd; if(!d) return; VC.pd=null; if(e&&e.stopPropagation) e.stopPropagation(); const long=((e&&e.timeStamp)||performance.now())-d.t>450;
      /* talkie-walkie seulement si le micro était déjà prêt (la 1re fois, il met un moment à s'ouvrir : il reste allumé) */
      if(d.was){ if(!long) vcSet(false); } else if(long&&d.rd) vcSet(false); };
    b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); }); } }
