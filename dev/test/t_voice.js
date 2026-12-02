// Voix en ligne : compression ADPCM (aller-retour), découpage du micro, file d'attente.
const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync('/home/claude/blocs-mahe/dev/parts/voice.js','utf8');
const cut=src.indexOf('/* ---------- micro');
const sent=[]; const ctx={btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),netOn:()=>true,netSend:m=>sent.push(m),AC:null,Math,Float32Array,Int16Array,Uint8Array,String,Map,performance:{now:()=>0}};
vm.createContext(ctx); vm.runInContext(src.slice(0,cut)+src.slice(cut).split('async function vcStart')[0]+';this.VC=VC;this.vcEnc=vcEnc;this.vcDec=vcDec;this.vcB64=vcB64;this.vcUnB64=vcUnB64;this.vcIn=vcIn;this.IMA_STEP=IMA_STEP;this.VC_WK=VC_WK;this.vcBlock=vcBlock;',ctx);
let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; };
ok(ctx.IMA_STEP.length===89,'table ADPCM complète (89 pas)');
// voix de synthèse : plusieurs fréquences qui changent + souffle
const N=16000, x=new Int16Array(N); let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647-0.5);
for(let i=0;i<N;i++){ const t=i/16000, env=0.5+0.5*Math.sin(t*6); x[i]=Math.round(9000*env*(Math.sin(2*Math.PI*(180+60*Math.sin(t*3))*t)+0.5*Math.sin(2*Math.PI*720*t)+0.25*Math.sin(2*Math.PI*1900*t))+300*rnd()); }
let st={p:0,i:0}, es=0, ns=0, bytes=0, b64=0;
for(let c=0;c<N;c+=1600){ const ch=x.subarray(c,c+1600), u=ctx.vcEnc(ch,st), a=ctx.vcB64(u); bytes+=u.length; b64+=a.length; const f=ctx.vcDec(ctx.vcUnB64(a));
  for(let i=0;i<ch.length;i++){ const d=ch[i]-f[i]*32768; es+=ch[i]*ch[i]; ns+=d*d; } }
const snr=10*Math.log10(es/ns);
ok(snr>20,'le son décompressé ressemble à l\'original (rapport signal/bruit '+snr.toFixed(1)+' dB)');
ok(bytes===10*803,'1 seconde de voix = '+bytes+' octets (au lieu de 32 000)');
ok(b64<11000,'1 seconde envoyée = '+b64+' caractères (10 messages de '+(b64/10)+')');
// chaque morceau se décode tout seul (on peut en perdre un)
{ const s2={p:0,i:0}; const u1=ctx.vcEnc(x.subarray(0,1600),s2), u2=ctx.vcEnc(x.subarray(1600,3200),s2), f2=ctx.vcDec(u2); let e=0,n=0; for(let i=0;i<1600;i++){ const d=x[1600+i]-f2[i]*32768; e+=x[1600+i]**2; n+=d*d; } ok(10*Math.log10(e/n)>18,'un morceau se décode même si le précédent est perdu'); }
ok(ctx.vcDec(new Uint8Array(2))===null,'un morceau abîmé est ignoré');
// micro à 48 000 → 16 000 sons par seconde, morceaux de 0,1 s, silences non envoyés
ctx.VC.on=true; ctx.VC.quiet=0; ctx.VC.qt=0; sent.length=0;
const mic=new Float32Array(48000); for(let i=0;i<48000;i++) mic[i]=0.2*Math.sin(2*Math.PI*300*i/48000);
for(let i=0;i<48000;i+=4096) ctx.vcIn(mic.subarray(i,i+4096),48000);
ok(sent.length===25&&sent.every(m=>m.t==='v'&&typeof m.a==='string'&&m.l>=1),'1 s au micro (48 kHz) → '+sent.length+' morceaux de 40 ms envoyés avec leur niveau');
sent.length=0; const sil=new Float32Array(48000*2); for(let i=0;i<sil.length;i+=4096) ctx.vcIn(sil.subarray(i,i+4096),48000);
ok(sent.length<=16,'2 s de silence → seulement '+sent.length+' morceaux (fin de phrase), puis plus rien');
sent.length=0; ctx.VC.on=false; for(let i=0;i<48000;i+=4096) ctx.vcIn(mic.subarray(i,i+4096),48000);
ok(sent.length===0,'micro coupé → rien n\'est envoyé');
sent.length=0; ctx.VC.on=true; const m44=new Float32Array(44100); for(let i=0;i<44100;i++) m44[i]=0.2*Math.sin(2*Math.PI*300*i/44100);
for(let i=0;i<44100;i+=4096) ctx.vcIn(m44.subarray(i,i+4096),44100);
ok(sent.length>=24&&sent.length<=25,'micro à 44 100 aussi : '+sent.length+' morceaux par seconde');
// fil audio (AudioWorklet) : micro filtré puis 16 000/s, et lecture continue chez le copain
const wkCode=src.slice(src.indexOf('const VC_WK=`')+13,src.indexOf('`;',src.indexOf('const VC_WK=`')));
function mkWk(sr){ const wk={sampleRate:sr,currentFrame:0,Math,Float32Array}; vm.createContext(wk); vm.runInContext("var out=[]; class AudioWorkletProcessor{constructor(){this.port={postMessage:m=>out.push(m)};}} var REG={}; function registerProcessor(n,c){ REG[n]=c; }"+wkCode,wk); return wk; }
const rmsOf=a=>Math.sqrt(a.reduce((q,v)=>q+v*v,0)/a.length);
for(const sr of [48000,44100]){ const wk=mkWk(sr), C=vm.runInContext('REG',wk)['vc-cap2'];
  const run=f=>{ const pr=new C(), blk=new Float32Array(128); let t=0; vm.runInContext('out.length=0',wk); for(let k=0;k<Math.ceil(sr/128);k++){ for(let i=0;i<128;i++,t++) blk[i]=0.3*Math.sin(2*Math.PI*f*t/sr); pr.process([[blk]]); } return vm.runInContext('out',wk).map(a=>a); };
  const lo=run(1000), hi=run(12000), all=a=>{ const r=[]; a.slice(2).forEach(b=>r.push(...b)); return r; };
  const gLo=rmsOf(all(lo))/(0.3/Math.SQRT2), gHi=rmsOf(all(hi))/(0.3/Math.SQRT2);
  ok(lo.length>=24&&lo.every(b=>b.length===640)&&Math.abs(gLo-1)<0.05, sr+' : la voix (1 000 Hz) passe sans changer ('+(gLo*100).toFixed(0)+' %), '+lo.length+' morceaux de 40 ms par seconde');
  ok(gHi<0.03, sr+' : les sifflements aigus (12 000 Hz) sont coupés ('+(20*Math.log10(gHi)).toFixed(0)+' dB) : plus de grésillement par repliement'); }
{ /* ancien filtre (moyenne) pour comparer */ const r=3; let acc=0,c=0,pos=0; const o=[]; for(let t=0;t<48000;t++){ acc+=0.3*Math.sin(2*Math.PI*12000*t/48000); c++; pos+=1; if(pos>=r){ pos-=r; o.push(acc/c); acc=0; c=0; } }
  console.log('    (avant : les 12 000 Hz revenaient à '+(20*Math.log10(rmsOf(o)/(0.3/Math.SQRT2))).toFixed(0)+' dB, en grésillement à 4 000 Hz)'); }
sent.length=0; ctx.VC.on=true; ctx.VC.qt=0; { const wk=mkWk(48000), pr=new (vm.runInContext('REG',wk)['vc-cap2'])(), blk=new Float32Array(128); let t=0; for(let k=0;k<375;k++){ for(let i=0;i<128;i++,t++) blk[i]=0.2*Math.sin(2*Math.PI*300*t/48000); pr.process([[blk]]); }
  vm.runInContext('out',wk).forEach(b=>ctx.vcBlock(new Float32Array(b))); ok(sent.length>=24,'chaque morceau du fil audio part ('+sent.length+')'); }
sent.length=0; ctx.VC.on=false; ctx.vcBlock(new Float32Array(640)); ok(sent.length===0,'micro coupé : les morceaux du fil audio sont jetés');
/* lecture : réseau irrégulier (direct) ou par paquets (relais), 8 s de voix continue */
for(const mode of ['direct','relais']){ const wk=mkWk(48000), Pl=vm.runInContext('REG',wk)['vc-play'], pl=new Pl(); vm.runInContext('out.length=0',wk);
  let seed2=11; const rnd2=()=>((seed2=(seed2*16807)%2147483647)/2147483647);
  /* les morceaux d'un même copain arrivent dans l'ordre (canal ordonné), avec des retards irréguliers */
  const arr=[]; let pa=0; for(let c=0;c<200;c++){ let at=c*40+40+rnd2()*(mode==='direct'?60:30); if(mode==='relais') at=Math.ceil(at/120)*120+rnd2()*40; at=Math.max(pa,at); pa=at; arr.push({at,c}); }
  let ai=0, ph=0, maxJump=0, prev=null, zeros=0, started=-1, haves=[], o=new Float32Array(128);
  for(let f=0;f<48000*8.6;f+=128){ const ms=f/48; wk.currentFrame=f; vm.runInContext('currentFrame='+f,wk);
    while(ai<arr.length&&arr[ai].at<=ms){ const d=new Float32Array(640); for(let i=0;i<640;i++) d[i]=0.5*Math.sin(2*Math.PI*440*(arr[ai].c*640+i)/16000); pl.port.onmessage({data:d}); ai++; }
    pl.process([],[[o]]);
    for(let i=0;i<128;i++){ const v=o[i]; if(started<0&&Math.abs(v)>0.01) started=f+i; if(started>=0&&ms<7900){ if(prev!==null) maxJump=Math.max(maxJump,Math.abs(v-prev)); if(Math.abs(v)<1e-6&&Math.abs(prev||0)<1e-6) zeros++; } prev=v; }
    if(ms>2000&&ms<7900) haves.push(pl.w-pl.r); }
  const lat=haves.reduce((a,b)=>a+b,0)/haves.length/16;
  console.log('    '+mode+' : file moyenne '+lat.toFixed(0)+' ms, coupures '+pl.under+', plus grand saut entre 2 échantillons '+maxJump.toFixed(3)+' (sinus seul : 0,029)');
  ok(maxJump<0.05, mode+' : pas de clic entre les morceaux (saut max '+maxJump.toFixed(3)+')');
  ok(pl.under<=2&&zeros<240, mode+' : le son ne coupe pas ('+pl.under+' coupure(s), '+(zeros/48).toFixed(0)+' ms de silence)');
  ok(lat<(mode==='direct'?130:200), mode+' : peu de retard dans la file ('+lat.toFixed(0)+' ms)'); }
var ok_;
console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON'); process.exit(fails?1:0);
