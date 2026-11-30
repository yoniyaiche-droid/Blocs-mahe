const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const choose=async txt=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.querySelector('b')&&e.querySelector('b').textContent.indexOf(txt)>=0); if(!b){ log.push('bouton introuvable: '+txt); return false; } b.click(); await wait(600); return true; };
const hero=async()=>{ const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); await wait(800); };
let G; const drive=()=>{ if(!G||!G.T||!G.car) return; const Tt=G.T, N=Tt.N, c=G.car, la=(c.i+8)%N, ta=Math.atan2(Tt.tx[la],Tt.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.x=Math.max(-0.7,Math.min(0.7,-d*3-c.off*0.05)); };
T.startGame('race'); await wait(1800); G=T.getG();
await choose('Course'); await choose(window.__circ||'Ville au coucher'); await wait(500); await hero(); await wait(4300); G=T.getG();
const iv=setInterval(drive,30);
await wait(2500); const btn=document.getElementById('rcNB'); log.push('départ : turbo '+G.nitro.toFixed(2)+' classes bouton='+btn.className+' badge='+document.getElementById('rcCh').textContent);
await window.__shot('tb1_normal');
G.useNitro(); await wait(700); log.push('turbo : vitesse '+Math.round(G.car.spd*7.2)+' km/h fov '+T.cam&&0); await window.__shot('tb2_turbo');
await wait(2600); G.nitro=1; G.useNitro(); await wait(800); log.push('super turbo : vitesse '+Math.round(G.car.spd*7.2)+' km/h'); await window.__shot('tb3_super');
await wait(4500); G.nitro=0.1; G.useNitro(); await wait(120); log.push('vide : classes='+btn.className); await window.__shot('tb4_vide');
// virage serré : on se place avant le plus serré
const Tt=G.T, N=Tt.N; let mi=0, mk=0; for(let i=0;i<N;i++) if(Math.abs(Tt.k[i])>mk){ mk=Math.abs(Tt.k[i]); mi=i; }
const c=G.car, i0=(mi-26+N)%N; c.i=i0; c.x=Tt.px[i0]; c.z=Tt.pz[i0]; c.y=c.ry=c.prevRy=Tt.py[i0]; c.vy=0; c.h=c.vh=Math.atan2(Tt.tx[i0],Tt.tz[i0]); c.spd=30; G._cp=null; c.nitT=0;
await wait(200); await window.__shot('tb5_virage'); log.push('chevrons : '+(G.chev?G.chev.length:0)+' virages signalés');
await wait(500); await window.__shot('tb6_virage2');
clearInterval(iv); T.joy.x=0;
return log.join('\n');
