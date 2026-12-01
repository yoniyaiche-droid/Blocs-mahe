const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[];
const choose=async txt=>{ const b=[...document.querySelectorAll('#choice.on .ch-it')].find(e=>e.querySelector('b')&&e.querySelector('b').textContent.indexOf(txt)>=0); if(b) b.click(); await wait(600); };
let G; const drive=()=>{ if(!G||!G.T||!G.car) return; const Tt=G.T, N=Tt.N, c=G.car, la=(c.i+8)%N, ta=Math.atan2(Tt.tx[la],Tt.tz[la]); let d=((ta-c.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; T.joy.x=Math.max(-0.7,Math.min(0.7,-d*3-c.off*0.05)); };
T.startGame('race'); await wait(1800); await choose('Contre-la-montre'); await choose(window.__circ||'Canyon'); await wait(500); const it=document.querySelectorAll('#choice.on .ch-it'); if(it.length) it[0].click(); await wait(4500); G=T.getG();
const iv=setInterval(drive,30);
const Tt=G.T, N=Tt.N; let mi=0, mk=0; for(let i=0;i<N;i++) if(Math.abs(Tt.k[i])>mk){ mk=Math.abs(Tt.k[i]); mi=i; }
const c=G.car, i0=(mi-40+N)%N; c.i=i0; c.x=Tt.px[i0]; c.z=Tt.pz[i0]; c.y=c.ry=c.prevRy=Tt.py[i0]; c.vy=0; c.h=c.vh=Math.atan2(Tt.tx[i0],Tt.tz[i0]); c.spd=30; G._cp=null; c.nitT=0;
await wait(1150); await window.__shot('cv1'); await wait(500); await window.__shot('cv2');
clearInterval(iv); T.joy.x=0; return 'ok';
