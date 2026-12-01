// Passager : le véhicule du copain bouge-t-il sans à-coups ? (positions reçues 20 fois/s, réseau irrégulier ou relais par paquets)
const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync('/home/claude/blocs-mahe/dev/parts/ride2.js','utf8');
const fn=src.slice(src.indexOf('function vehInterp('),src.indexOf('/* véhicules des copains lissés'));
let T=0; const ctx={performance:{now:()=>T},Math,isFinite,lerp:(a,b,t)=>a+(b-a)*t,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),angLerp:(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t};
vm.createContext(ctx); vm.runInContext(fn+';this.vehInterp=vehInterp;',ctx);
let fails=0; const ok=(c,t)=>{ console.log((c?'  ✔ ':'  ✘ ')+t); if(!c) fails++; };
// voiture qui tourne en rond à 14 m/s ; le conducteur envoie toutes les 50 ms (horloge à lui), le réseau ajoute 40 à 120 ms (ou paquets de 120 ms)
function run(mode,useOld){ let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const R=20, w=14/R, pose=t=>({x:R*Math.sin(w*t),z:R*Math.cos(w*t),yaw:w*t+Math.PI/2});
  const msgs=[]; for(let ts=0;ts<8000;ts+=50){ const q=pose(ts/1000); let at=ts+500+40+rnd()*(mode==='relay'?40:80); if(mode==='relay') at=Math.ceil(at/120)*120+30*rnd(); msgs.push({at,s:[0,0,0,0,0,0,'car','#ff0000',q.x,1,q.z,q.yaw,(ts+123456)%10000000]}); }
  msgs.sort((a,b)=>a.at-b.at); const p={}; let mi=0, prev=null, sp=[], seat=[]; const old={};
  for(T=0;T<8600;T+=16.7){ while(mi<msgs.length&&msgs[mi].at<=T){ p.s=msgs[mi].s; mi++; } if(!p.s) continue;
    let q; if(useOld){ const s=p.s; if(!old.q) old.q={x:s[8],z:s[10]}; const k=Math.min(1,0.0167*12); old.q.x+=(s[8]-old.q.x)*k; old.q.z+=(s[10]-old.q.z)*k; q=old.q; } else q=ctx.vehInterp(p,p.s);
    if(prev&&T>1500) sp.push(Math.hypot(q.x-prev.x,q.z-prev.z)/0.0167); prev={x:q.x,z:q.z}; }
  const m=sp.reduce((a,b)=>a+b,0)/sp.length, sd=Math.sqrt(sp.reduce((a,b)=>a+(b-m)*(b-m),0)/sp.length); return {m,cv:sd/m,max:Math.max(...sp)}; }
for(const mode of ['direct','relay']){ const a=run(mode,true), b=run(mode,false);
  console.log('  '+mode+' : avant, vitesse affichée '+a.m.toFixed(1)+' m/s ± '+(a.cv*100).toFixed(0)+' % (pointe '+a.max.toFixed(0)+') · maintenant '+b.m.toFixed(1)+' m/s ± '+(b.cv*100).toFixed(0)+' % (pointe '+b.max.toFixed(0)+')');
  ok(b.cv<0.12&&b.cv<a.cv/2&&Math.abs(b.m-14)<1.5, mode+' : le véhicule du copain avance régulièrement (variation '+(b.cv*100).toFixed(0)+' % au lieu de '+(a.cv*100).toFixed(0)+' %)'); }
console.log(fails?'ÉCHEC ('+fails+')':'TOUT EST BON'); process.exit(fails?1:0);
