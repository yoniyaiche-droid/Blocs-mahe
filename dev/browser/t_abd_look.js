// Soucoupes farceuses : captures d'écran (rayon sur un villageois, 💪, vaisseau-mère, défenses, boutique, réglages).
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
window.addEventListener('error',e=>log.push('erreur: '+e.message+' @'+e.lineno));
const S=T.getS(); S.mc.ab='never'; S.mc.abtk=[]; T.startGame('mc'); await wait(1800); let G=T.getG(); if(G.closePanel) G.closePanel(); const P=T.P; P.fly=false;
for(let i=0;i<40&&!G.villages.length;i++) await wait(200);
const V=G.villages.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
P.x=V.x-6.5; P.z=V.z-6.5; P.y=G.colTop(Math.floor(P.x),Math.floor(P.z))+0.2; await wait(2500);
const vs=G.mobs.filter(e=>e.kind==='villager'&&!e.dead&&e.vil===V); ok(vs.length>=4,'village chargé ('+vs.length+' villageois)');
// défenses posées près de moi
const gy=(x,z)=>G.colTop(Math.floor(x),Math.floor(z))+0;
G.addDef('turret',P.x+3,gy(P.x+3,P.z),P.z-1); G.addDef('radar',P.x-3,gy(P.x-3,P.z),P.z-1);
// soucoupe sur un villageois
const v=vs[0]; G.raidStart(true); G.raid.tg={kind:'vil',e:v}; G.raid.x=v.x; G.raid.z=v.z; G.raid.y=v.y+11; G.raid.hp=999;
T.cam.yaw=Math.atan2(P.x-v.x,P.z-v.z); T.cam.pitch=0.05; T.cam.dist=6;
for(let i=0;i<30&&!(G.raid&&G.raid.lift>2.5);i++) await wait(150);
await window.__shot('ab1_rayon_villageois'); ok(G.raid&&v.beamed,'le rayon soulève '+v.name);
G.raidHurt(9999); await wait(250); const vp=!!v.para; await window.__shot('ab2_parachute'); ok(vp,'soucoupe chassée : '+v.name+' redescend en parachute');
for(let i=0;i<60&&G.raid;i++) await wait(200);
// moi dans le rayon
G.raidStart(true); G.raid.tg={kind:'me'}; G.raid.x=P.x; G.raid.z=P.z; G.raid.y=P.y+12; G.raid.hp=999;
for(let i=0;i<40&&!(G.raid&&G.raid.lift>2);i++) await wait(150);
await window.__shot('ab3_moi_rayon'); ok(getComputedStyle(document.getElementById('abdEsc')).display!=='none','bouton 💪 affiché');
// vaisseau-mère
S.mc.abtk=[[V.x+','+V.z,'Lucie',1],[V.x+','+V.z,'Hugo',3]]; G.raidEnd(); G.shipEnter('capture'); await wait(3500); T.cam.yaw=-Math.PI/2+0.25; T.cam.pitch=0.55; T.cam.dist=11; await wait(900);
await window.__shot('ab4_vaisseau'); ok(!!G.ship&&G.ship.cages.length===2,'vaisseau-mère avec 2 villageois en bulles');
const s=G.ship; P.x=s.cx-9; P.z=s.cz+0.3; await wait(800); ok(!G.ship&&!!G.para,'bouton rouge : on saute en parachute'); await wait(2600); await window.__shot('ab5_saut');
for(let i=0;i<60&&G.para;i++) await wait(200);
// boutique et réglages
G.openPanel('shop'); await wait(300); const b=document.querySelector('#mcPanel .mcp-b')||document.getElementById('mcPanel'); const bodies=document.querySelectorAll('#mcPanel > div'); const bd=bodies[1]; if(bd) bd.scrollTop=99999; await wait(300); await window.__shot('ab6_boutique');
ok(/Défenses anti-soucoupe/.test(document.getElementById('mcPanel').textContent),'boutique : rayon « Défenses anti-soucoupe »');
G.openPanel('settings'); await wait(300); const bd2=document.querySelectorAll('#mcPanel > div')[1]; if(bd2) bd2.scrollTop=99999; await wait(300); await window.__shot('ab7_reglages');
ok(/Extraterrestres farceurs/.test(document.getElementById('mcPanel').textContent),'réglages : Jamais / Parfois / Souvent');
G.closePanel(); const sh=G.addDef('shield',P.x+5,gy(P.x+5,P.z+5),P.z+5); sh.fl=1.5; T.cam.yaw=Math.atan2(P.x-sh.x,P.z-sh.z); T.cam.dist=9; T.cam.pitch=0.3; await wait(500); await window.__shot('ab8_bouclier');
return log.join('\n')+(fails?'\nÉCHEC ('+fails+')':'\nTOUT EST BON');
