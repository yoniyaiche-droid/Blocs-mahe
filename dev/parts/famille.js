/* =========================================================
   51. Trophées 🏆, espace parents 👨‍👩‍👧 et voix qui lit 🔊
       TROS : trophées calculés à partir de la sauvegarde (v = où on en
       est, n = but, c = pièces). S.tro.g = trophées déjà reçus.
       S.par = {d:{jour:secondes}, g:{jeu:secondes}, lim:minutes par
       jour (0 = libre), xd/xm : rallonge du jour, net:jeu en ligne,
       lect:lecture automatique des tutoriels}. Les réglages restent sur
       le téléphone, rien n'est envoyé.
   ========================================================= */
const _hn=()=>homeD().n, _sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
const TROS=[
  {id:'t1',ic:'👣',t:'Premiers pas',d:'Joue à un jeu',n:1,c:20,v:()=>_sum(_hn())},
  {id:'t5',ic:'🧭',t:'Curieux',d:'Essaie 5 jeux différents',n:5,c:40,v:()=>Object.keys(_hn()).length},
  {id:'t12',ic:'🗺️',t:'Explorateur',d:'Essaie 12 jeux différents',n:12,c:80,v:()=>Object.keys(_hn()).length},
  {id:'tall',ic:'🌍',t:'Tour du monde',d:'Essaie tous les jeux',n:0,c:150,v:()=>Object.keys(_hn()).length},
  {id:'j3',ic:'🔥',t:'Fidèle',d:'Reviens 3 jours de suite',n:3,c:50,v:()=>S.daily.streak||0},
  {id:'j7',ic:'☄️',t:'Super fidèle',d:'Reviens 7 jours de suite',n:7,c:120,v:()=>S.daily.streak||0},
  {id:'c5',ic:'🐷',t:'Tirelire',d:'Aie 500 pièces d\'un coup',n:500,c:30,v:()=>S.coins},
  {id:'c30',ic:'💎',t:'Coffre-fort',d:'Aie 3000 pièces d\'un coup',n:3000,c:100,v:()=>S.coins},
  {id:'ph',ic:'📸',t:'Photographe',d:'Prends une photo dans un jeu',n:1,c:30,v:()=>photoAll().length},
  {id:'net',ic:'🤝',t:'Meilleurs copains',d:'Joue avec un copain',n:1,c:80,v:()=>troS().net},
  {id:'av',ic:'🎩',t:'Grand style',d:'Aie 6 accessoires',n:6,c:50,v:()=>S.owned.hat.length+S.owned.face.length+S.owned.acc.length-5},
  {id:'bu',ic:'🧱',t:'Architecte',d:'Pose 60 blocs au Bâtisseur',n:60,c:50,v:()=>S.build.length},
  {id:'fo1',ic:'🏆',t:'Champion',d:'Gagne la Coupe des Tirs',n:1,c:100,v:()=>footS().cups},
  {id:'fo2',ic:'⚽',t:'Buteur en or',d:'15 points aux Tirs en folie',n:15,c:70,v:()=>footS().serie},
  {id:'lu1',ic:'🛷',t:'Roi de la glisse',d:'Descends 1000 m en luge',n:1000,c:60,v:()=>lugeS().best},
  {id:'lu2',ic:'🌌',t:'Sous les aurores',d:'Descends 1700 m en luge',n:1700,c:120,v:()=>lugeS().best},
  {id:'zi1',ic:'🎵',t:'Musicien',d:'Gagne 10 étoiles en musique',n:10,c:60,v:()=>zikStars()},
  {id:'zi2',ic:'🎼',t:'Maestro',d:'5 étoiles en Normal ou Expert',n:1,c:120,v:()=>{ zikStars(); return Object.values(S.zik.st).some(a=>a[1]===5||a[2]===5)?1:0; }},
  {id:'pi1',ic:'🍕',t:'Pizzaïolo',d:'Sers 10 pizzas',n:10,c:50,v:()=>pizS().served},
  {id:'pi2',ic:'👨‍🍳',t:'Grand chef',d:'Réussis 15 pizzas parfaites',n:15,c:110,v:()=>pizS().perf},
  {id:'to',ic:'🏢',t:'Gratte-ciel',d:'Empile 30 blocs dans la Tour',n:30,c:60,v:()=>S.best.tower||0},
  {id:'ar',ic:'⚔️',t:'Gladiateur',d:'Atteins la vague 6 de l\'Arène',n:6,c:60,v:()=>S.best.arena||0},
  {id:'ob',ic:'🌈',t:'Sauteur',d:'Finis un monde du Parcours',n:1,c:60,v:()=>S.ob.done.filter(Boolean).length},
  {id:'ro',ic:'👑',t:'Dernier debout',d:'Gagne une Bataille Royale',n:1,c:120,v:()=>S.best.royaleWins||0},
  {id:'ra',ic:'🏎️',t:'Pilote',d:'Gagne une course',n:1,c:70,v:()=>S.race.wins||0},
  {id:'eg',ic:'🐣',t:'Éleveur',d:'Aie 4 animaux dans ta base',n:4,c:50,v:()=>(S.egg.slots||[]).filter(s=>s&&s.k==='pet').length},
  {id:'pr',ic:'🏴‍☠️',t:'Grand pirate',d:'Trouve le trésor de l\'Océan',n:1,c:120,v:()=>S.pir.wins||0},
  /* niveaux, voyage, duel, joueurs et fêtes (sections 52 à 60) */
  {id:'lv5',ic:'🎖️',t:'Aventurier',d:'Atteins le niveau 5',n:5,c:60,v:()=>voyS().lv},
  {id:'lv10',ic:'🥇',t:'Héros',d:'Atteins le niveau 10',n:10,c:120,v:()=>voyS().lv},
  {id:'lv20',ic:'🦸',t:'Super-héros',d:'Atteins le niveau 20',n:20,c:300,v:()=>voyS().lv},
  {id:'s50',ic:'⭐',t:'Petit ciel étoilé',d:'Gagne 50 étoiles en tout',n:50,c:80,v:()=>allStars()},
  {id:'s100',ic:'🌟',t:'Voie lactée',d:'Gagne 100 étoiles en tout',n:100,c:150,v:()=>allStars()},
  {id:'s200',ic:'🌠',t:'Galaxie',d:'Gagne 200 étoiles en tout',n:200,c:300,v:()=>allStars()},
  {id:'vo1',ic:'🗝️',t:'Premier coffre',d:'Ouvre un coffre du Grand Voyage',n:1,c:60,v:()=>_sum(voyS().c)},
  {id:'vo8',ic:'🏰',t:'Grand voyageur',d:'Ouvre les 8 coffres du Voyage',n:8,c:500,v:()=>_sum(voyS().c)},
  {id:'du5',ic:'🤜',t:'Bon joueur',d:'Joue 5 duels',n:5,c:50,v:()=>duoS().n},
  {id:'du9',ic:'🤖',t:'Plus fort que Titania',d:'Bats le robot n° 5 au duel',n:1,c:150,v:()=>VN.b('du',4)},
  {id:'lu3',ic:'🏔️',t:'Trop rapide !',d:'Échappe à l\'Avalanche en luge',n:1,c:100,v:()=>VN.b('lg',3)},
  {id:'to2',ic:'🚀',t:'Décollage',d:'Fais décoller la fusée de la Tour',n:1,c:120,v:()=>VN.b('tw',8)},
  {id:'fo3',ic:'🪐',t:'Champion des planètes',d:'Gagne la Coupe Galactique',n:1,c:200,v:()=>VN.b('ft',2)},
  {id:'pi3',ic:'📖',t:'Livre de recettes',d:'Trouve 16 recettes de pizza',n:16,c:150,v:()=>VN.rec()},
  {id:'zi3',ic:'🎤',t:'Star de la scène',d:'Réussis 5 concerts',n:5,c:150,v:()=>VN.cnt('zk')},
  {id:'pr3',ic:'⚓',t:'Roi des 3 mers',d:'Trouve le trésor des 3 mers',n:3,c:200,v:()=>VN.cnt('pir')},
  {id:'te3',ic:'🗿',t:'Archéologue',d:'Trouve le trésor des 3 temples',n:3,c:200,v:()=>VN.cnt('tpl')},
  {id:'be2',ic:'🧊',t:'Dompteur des glaces',d:'Bats la Reine Boréale',n:1,c:150,v:()=>nivS('bs').b2?1:0},
  {id:'eg2',ic:'🥚',t:'Album complet',d:'Trouve 20 animaux dans les œufs',n:20,c:200,v:()=>VN.eggs()},
  {id:'br3',ic:'🤪',t:'Collectionneur fou',d:'Découvre 30 brainrots',n:30,c:200,v:()=>S.br.dex.length},
  {id:'ob10',ic:'🏃',t:'Rien ne m\'arrête',d:'Finis les 10 mondes du Parcours',n:10,c:250,v:()=>S.ob.done.filter(Boolean).length},
  {id:'fe1',ic:'🎉',t:'Fêtard',d:'Gagne les 3 lots d\'une fête',n:3,c:100,v:()=>Math.max(0,...Object.values(famS().h||{}).map(x=>x|0))},
  {id:'fe5',ic:'🗓️',t:'Toutes les saisons',d:'Gagne un lot dans 5 fêtes',n:5,c:400,v:()=>Object.keys(famS().h||{}).length}];
const TRO={ok:null,t:0};
function troS(){ if(TRO.ok&&S.tro===TRO.ok) return TRO.ok; const d=S.tro&&typeof S.tro==='object'?S.tro:{}, g={}; if(d.g&&typeof d.g==='object') for(const t of TROS) if(d.g[t.id]) g[t.id]=1; return TRO.ok=S.tro={g,net:d.net?1:0}; }
const troN=t=>t.n||GAME_LIST.length, troCount=()=>Object.keys(troS().g).length;
function troCheck(){ const T=troS(), got=[]; for(const t of TROS){ if(T.g[t.id]) continue; let v=0; try{ v=t.v(); }catch(e){} if(v>=troN(t)){ T.g[t.id]=1; got.push(t); } } if(!got.length) return 0;
  const c=got.reduce((a,t)=>a+t.c,0); S.coins+=c; updateCoinsUI(true); save(); sfx('win'); const m=got.length===1?'🏆 Trophée : '+got[0].ic+' '+got[0].t+' ! +'+c+' 🪙':'🏆 '+got.length+' trophées gagnés ! +'+c+' 🪙'; toast(m); if(mode==='game'&&G&&!G.over) banner(m); else if(mode==='menu') celebrateLobby(); return got.length; }
function troPanel(){ const o=famBox('🏆 Mes trophées',troCount()+' sur '+TROS.length); const g=el('div','trg'); o.appendChild(g); const T=troS().g;
  for(const t of TROS.slice().sort((a,b)=>(T[b.id]?1:0)-(T[a.id]?1:0))){ const on=!!T[t.id], n=troN(t); let v=0; try{ v=Math.min(n,t.v()); }catch(e){} const c=el('div','tr'+(on?' on':'')), i=el('span'), b=el('b'), d=el('p'); i.textContent=t.ic; b.textContent=t.t; d.textContent=t.d; c.appendChild(i); c.appendChild(b); c.appendChild(d); if(on){ const e=el('em'); e.textContent='✔ +'+t.c+' 🪙'; c.appendChild(e); } else { const u=el('u'), f=el('i'); f.style.width=Math.round(v/n*100)+'%'; u.appendChild(f); c.appendChild(u); const e=el('small'); e.textContent=Math.floor(v)+' / '+n; c.appendChild(e); } g.appendChild(c); } }
/* fenêtre toute simple, réutilisée par les trophées et l'espace parents */
function famBox(title,sub){ let m=$('famBox'); if(!m){ m=el('div','modal'); m.id='famBox'; document.body.appendChild(m); m.addEventListener('click',e=>{ if(e.target===m) famClose(); }); } m.innerHTML=''; m.classList.add('on'); const b=el('div','box fam'), h=el('div','famh'), t=el('b'), x=el('button','iconbtn'); t.textContent=title; x.textContent='✖️'; x.setAttribute('aria-label','Fermer'); x.addEventListener('click',()=>{ sfx('click'); famClose(); }); h.appendChild(t); if(sub){ const s=el('span'); s.textContent=sub; h.appendChild(s); } h.appendChild(x); b.appendChild(h); const c=el('div','famc'); b.appendChild(c); m.appendChild(b); return c; }
function famClose(){ const m=$('famBox'); if(m){ m.classList.remove('on'); m.innerHTML=''; } if(FAM.back){ const f=FAM.back; FAM.back=null; f(); } }
/* ---------- espace parents ---------- */
const FAM={ok:null,t:0,wrong:0,till:0,warn:'',back:null,stop:false};
function parS(){ if(FAM.ok&&S.par===FAM.ok) return FAM.ok; const d=S.par&&typeof S.par==='object'?S.par:{}, o={}, g={}, n=v=>Number.isFinite(v)&&v>0?Math.min(1e7,Math.round(v)):0; if(d.d&&typeof d.d==='object') Object.keys(d.d).filter(k=>/^\d{4}-\d{1,2}-\d{1,2}$/.test(k)).slice(-14).forEach(k=>{ if(n(d.d[k])) o[k]=n(d.d[k]); }); if(d.g&&typeof d.g==='object') for(const k in d.g) if(GAMES[k]&&n(d.g[k])) g[k]=n(d.g[k]);
  return FAM.ok=S.par={d:o,g,lim:[15,20,30,45,60,90,120].includes(d.lim)?d.lim:0,xd:typeof d.xd==='string'?d.xd.slice(0,12):'',xm:n(d.xm),net:d.net!==false,lect:d.lect===true}; }
const parLeft=()=>{ const P_=parS(), k=dayKey(); return P_.lim?P_.lim*60+(P_.xd===k?P_.xm*60:0)-(P_.d[k]||0):1e9; };
/* question pour les grands : fn si c'est juste, fail si c'est faux ou fermé */
function parGate(fn,fail){ const now=Date.now(); if(now<FAM.till){ toast('🔒 Trop d\'erreurs : attends '+Math.ceil((FAM.till-now)/1000)+' s'); sfx('nope'); return; } const a=6+Math.floor(Math.random()*4), b=6+Math.floor(Math.random()*4), r=a*b, L=new Set([r]); while(L.size<6) L.add(Math.max(12,r+Math.round((Math.random()-0.5)*24))); const V=[...L].sort((x,y)=>x-y);
  const c=famBox('🔒 Réservé aux parents'); FAM.back=fail||null; const p=el('p','parq'); p.textContent='Combien font '+a+' × '+b+' ?'; c.appendChild(p); const g=el('div','parn'); c.appendChild(g); for(const v of V){ const q=el('button'); q.textContent=v; q.addEventListener('click',()=>{ if(v===r){ sfx('click'); FAM.wrong=0; FAM.back=null; famClose(); fn(); } else { sfx('nope'); FAM.wrong++; if(FAM.wrong>=3){ FAM.wrong=0; FAM.till=Date.now()+60000; } toast('Ce n\'est pas ça !'); famClose(); } }); g.appendChild(q); } }
const parMin=s=>{ const m=Math.round(s/60); return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'); };
function parPanel(){
  const P_=parS(), c=famBox('👨‍👩‍👧 Espace parents'), sec=t=>{ const h=el('h4'); h.textContent=t; c.appendChild(h); }, k=dayKey();
  const p=el('p','parT'); p.textContent='Aujourd\'hui : '+parMin(P_.d[k]||0)+' de jeu'; c.appendChild(p);
  const w=el('div','parw'), days=[]; for(let i=6;i>=0;i--){ const t=Date.now()-i*86400000; days.push([dayKey(t),['D','L','M','M','J','V','S'][new Date(t).getDay()]]); } const mx=Math.max(1800,...days.map(d=>P_.d[d[0]]||0)); for(const [d,l] of days){ const x=el('div'), s=el('small'), b=el('i'), n=el('b'), v=P_.d[d]||0; s.textContent=v?Math.round(v/60):''; b.style.height=Math.round(4+v/mx*64)+'px'; if(d===k) b.className='on'; n.textContent=l; x.appendChild(s); x.appendChild(b); x.appendChild(n); w.appendChild(x); } c.appendChild(w); const cap=el('p','parS'); cap.textContent='Minutes de jeu par jour (7 derniers jours)'; c.appendChild(cap);
  const top=Object.entries(P_.g).sort((a,b)=>b[1]-a[1]).slice(0,3); if(top.length){ const q=el('p','parS'); q.textContent='Jeux préférés : '+top.map(([i,s])=>{ const g=GAME_LIST.find(x=>x.id===i); return (g?g.ic+' '+g.t:i)+' ('+parMin(s)+')'; }).join(' · '); c.appendChild(q); }
  sec('Temps de jeu par jour'); const g=el('div','parc'); c.appendChild(g); for(const m of [0,15,20,30,45,60,90,120]){ const b=el('button',P_.lim===m?'on':''); b.textContent=m?m<60?m+' min':parMin(m*60).replace(' h 00',' h'):'Libre'; b.addEventListener('click',()=>{ sfx('click'); P_.lim=m; FAM.warn=''; save(); parPanel(); }); g.appendChild(b); } const e=el('p','parS'); e.textContent=P_.lim?'5 minutes avant la fin, l\'enfant est prévenu. Ensuite un écran l\'invite à faire une pause ; sa partie est sauvegardée.':'Aucune limite pour le moment.'; c.appendChild(e);
  sec('Réglages'); const row=(t,d,on,fn)=>{ const b=el('button','parr'+(on?' on':'')), x=el('span'), y=el('b'), z=el('small'), s=el('i'); y.textContent=t; z.textContent=d; x.appendChild(y); x.appendChild(z); b.appendChild(x); b.appendChild(s); b.setAttribute('aria-pressed',on?'true':'false'); b.addEventListener('click',()=>{ sfx('click'); fn(); save(); parPanel(); renderPlay(); }); c.appendChild(b); };
  row('👥 Jeu en ligne avec des copains','Il faut un code pour se rejoindre, pas de liste publique',P_.net,()=>{ P_.net=!P_.net; if(!P_.net&&NET.role) netLeave(true); });
  row('🔊 Lire les tutoriels à voix haute','Pour les enfants qui ne lisent pas encore',P_.lect,()=>{ P_.lect=!P_.lect; if(P_.lect) say('Les tutoriels seront lus à voix haute.'); });
  const n=el('p','parS'); n.textContent='Blocs Mahé n\'a ni publicité, ni achat, ni compte. Ces informations restent sur ce téléphone.'; c.appendChild(n);
}
/* écran de pause quand le temps du jour est écoulé (en jeu : la partie est figée, puis retour à l'accueil) */
function parStop(inGame){ if(FAM.stop) return; FAM.stop=true; if(inGame) PAUSE++;
  const end=more=>{ FAM.stop=false; FAM.back=null; if(inGame&&mode==='game'){ if(more) PAUSE=Math.max(0,PAUSE-1); else exitGame(); } };
  const show=()=>{ const c=famBox('🌙 C\'est l\'heure de la pause !'); FAM.back=()=>end(false); const p=el('p','parq'); p.textContent='Bravo, tu as bien joué aujourd\'hui !'; c.appendChild(p); const q=el('p','parT'); q.textContent='Ta partie est sauvegardée. Va bouger, dessiner ou lire un livre : on se retrouve demain ! 👋'; c.appendChild(q);
    const a=el('button','net-btn'); a.textContent='🏠 D\'accord !'; a.addEventListener('click',()=>{ sfx('click'); famClose(); }); c.appendChild(a);
    const b=el('button','net-btn gray'); b.textContent='👨‍👩‍👧 Parents : + 15 minutes'; b.addEventListener('click',()=>{ sfx('click'); parGate(()=>{ const P_=parS(), k=dayKey(); P_.xm=(P_.xd===k?P_.xm:0)+15; P_.xd=k; FAM.warn=''; save(); end(true); toast('⏰ 15 minutes de plus !'); },show); }); c.appendChild(b); };
  show(); }
{ const dt0=dailyTick; dailyTick=function(dt){ dt0(dt); if(mode!=='game'||PAUSE) return; FAM.t+=dt; if(FAM.t<5) return; const P_=parS(), k=dayKey(), s=FAM.t; FAM.t=0; P_.d[k]=(P_.d[k]||0)+s; if(G&&G.id) P_.g[G.id]=(P_.g[G.id]||0)+s; TRO.t+=s; if(TRO.t>=20){ TRO.t=0; troCheck(); } saveSoon();
    const l=parLeft(); if(l<=0) parStop(true); else if(l<=300&&FAM.warn!==k+P_.xm){ FAM.warn=k+P_.xm; banner('⏰ Encore '+Math.max(1,Math.round(l/60))+' minutes de jeu !'); sfx('cp'); } }; }
{ const sg=startGame; startGame=function(id){ if(mode==='menu'&&parLeft()<=0){ parStop(false); return; } return sg.apply(this,arguments); }; }
{ const eg=exitGame; exitGame=function(){ sayStop(); const r=eg.apply(this,arguments); try{ troCheck(); }catch(e){} return r; }; }
{ const sr=showResult; showResult=function(){ const r=sr.apply(this,arguments); try{ if(NET.players&&NET.players.size&&netLive()) troS().net=1; troCheck(); }catch(e){} return r; }; }
/* jeu en ligne coupé par les parents */
{ const no=()=>{ toast('👨‍👩‍👧 Le jeu en ligne est coupé dans l\'espace parents'); sfx('nope'); }; const a=netOpenPanel; netOpenPanel=function(){ if(!parS().net) return no(); return a.apply(this,arguments); }; const h=netHost; netHost=function(){ if(!parS().net){ no(); return Promise.resolve(false); } return h.apply(this,arguments); }; const j=netJoin; netJoin=function(){ if(!parS().net){ no(); return Promise.resolve(false); } return j.apply(this,arguments); }; }
/* ---------- voix du téléphone ---------- */
const sayOk=()=>typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined';
function sayStop(){ try{ if(sayOk()) speechSynthesis.cancel(); }catch(e){} }
function say(t){ if(!sayOk()) return false; try{ speechSynthesis.cancel(); const x=t.replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{2BFF}\u{FE0F}\u{200D}]/gu,' ').replace(/[«»]/g,'').replace(/\s+/g,' ').trim(), u=new SpeechSynthesisUtterance(x), v=speechSynthesis.getVoices().filter(q=>/^fr/i.test(q.lang)); u.lang='fr-FR'; if(v.length) u.voice=v.find(q=>q.localService&&/fr[-_]FR/i.test(q.lang))||v.find(q=>/fr[-_]FR/i.test(q.lang))||v[0]; u.rate=0.95; u.pitch=1.1; speechSynthesis.speak(u); return true; }catch(e){ return false; } }
{ const ts=tutoStart; tutoStart=function(){ const r=ts.apply(this,arguments); if(TU.on&&TU.el&&sayOk()&&!TU.el.querySelector('.tuSay')){ const b=el('button','tuSay'); b.textContent='🔊'; b.setAttribute('aria-label','Écouter'); b.addEventListener('click',e=>{ e.stopPropagation(); const s=TU.steps[TU.i]; if(s) say(s.t); }); const q=TU.el.querySelector('.tuBar'); if(q) q.insertBefore(b,q.querySelector('.tuSkip')); } return r; }; }
{ const tn=tutoNext; tutoNext=function(){ const r=tn.apply(this,arguments); if(TU.on&&parS().lect&&S.sound){ const s=TU.steps[TU.i]; if(s) say(s.t); } return r; }; }
{ const te=tutoEnd; tutoEnd=function(){ sayStop(); return te.apply(this,arguments); }; }
/* bouton parents à côté de « Mes photos » et « Plus » */
{ const mc=moreCard; moreCard=function(p){ mc(p); const w=homeQ(p,'.morerow')||p, b=el('button','parbtn'); b.textContent='👨‍👩‍👧 Espace parents'; b.addEventListener('click',()=>{ sfx('click'); parGate(parPanel); }); w.appendChild(b); }; }
