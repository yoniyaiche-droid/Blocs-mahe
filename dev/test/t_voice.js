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
ctx.VC.on=true; ctx.VC.quiet=0; sent.length=0;
const mic=new Float32Array(48000); for(let i=0;i<48000;i++) mic[i]=0.2*Math.sin(2*Math.PI*300*i/48000);
for(let i=0;i<48000;i+=4096) ctx.vcIn(mic.subarray(i,i+4096),48000);
ok(sent.length===10&&sent.every(m=>m.t==='v'&&typeof m.a==='string'&&m.l>=1),'1 s au micro (48 kHz) → '+sent.length+' morceaux envoyés avec leur niveau');
sent.length=0; const sil=new Float32Array(48000*2); for(let i=0;i<sil.length;i+=4096) ctx.vcIn(sil.subarray(i,i+4096),48000);
ok(sent.length<=7,'2 s de silence → seulement '+sent.length+' morceaux (fin de phrase), puis plus rien');
sent.length=0; ctx.VC.on=false; for(let i=0;i<48000;i+=4096) ctx.vcIn(mic.subarray(i,i+4096),48000);
ok(sent.length===0,'micro coupé → rien n\'est envoyé');
sent.length=0; ctx.VC.on=true; const m44=new Float32Array(44100); for(let i=0;i<44100;i++) m44[i]=0.2*Math.sin(2*Math.PI*300*i/44100);
for(let i=0;i<44100;i+=4096) ctx.vcIn(m44.subarray(i,i+4096),44100);
ok(sent.length>=9&&sent.length<=10,'micro à 44 100 aussi : '+sent.length+' morceaux par seconde');
// lecture du micro sur le fil audio (AudioWorklet) : blocs de 128 sons → morceaux de 0,1 s à 16 000
{ const wk={sampleRate:48000}; vm.createContext(wk); vm.runInContext("var out=[]; class AudioWorkletProcessor{constructor(){this.port={postMessage:m=>out.push(m)};}} function registerProcessor(n,c){ this.C=c; this.N=n; }"+ctx.VC_WK,wk);
  const pr=new wk.C(); const blk=new Float32Array(128); let t=0; for(let k=0;k<375;k++){ for(let i=0;i<128;i++,t++) blk[i]=0.2*Math.sin(2*Math.PI*300*t/48000); ok_=pr.process([[blk]]); }
  const out=vm.runInContext('out',wk);
  ok(wk.N==='vc-cap'&&out.length===10&&out.every(b=>b.length===1600),'AudioWorklet : 1 s de micro → '+out.length+' morceaux de 1600 sons');
  sent.length=0; ctx.VC.on=true; ctx.VC.quiet=0; out.forEach(b=>ctx.vcBlock(new Float32Array(b))); ok(sent.length===10,'chaque morceau du fil audio part ('+sent.length+')');
  sent.length=0; ctx.VC.on=false; out.forEach(b=>ctx.vcBlock(b)); ok(sent.length===0,'micro coupé : les morceaux du fil audio sont jetés'); }
var ok_;
console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON'); process.exit(fails?1:0);
