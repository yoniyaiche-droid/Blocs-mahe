/* =========================================================
   50. Nouvel accueil : le Monde de Blocs en grand, tuiles rapides
       (copains, défis, trophées, surprise, partager), « Reprendre »,
       catégories, favoris et vraies images des jeux (img/<id>.webp,
       prises par dev/browser/images.js ; sans image : dégradé + emoji).
       renderPlay() de la section « Interface de l'accueil » appelle
       homeDraw(). openGame(id) lance un jeu depuis l'accueil.
   ========================================================= */
const HCAT=[['all','🎮','Tous'],['fav','❤️','Favoris'],['new','✨','Nouveaux'],['act','⚡','Action'],['adr','🎯','Adresse'],['ave','🗺️','Aventure'],['cre','🎨','Création']];
const HTAG={mc:'cre ave',royale:'act',brainrot:'act',eggs:'ave',obby:'adr',arena:'act',island:'ave',build:'cre',pirates:'ave',race:'act',plat:'adr ave',jungle:'act adr',temple:'ave',beast:'ave',tower:'adr',foot:'adr act',luge:'act adr',zik:'cre adr',pizza:'cre',duo:'adr act'};
const HNEW=['duo','pizza','zik','luge','foot'];
const HM={cat:'all',daily:false,bad:{}};
function homeS(){ const d=S.home&&typeof S.home==='object'?S.home:{}, ok=k=>typeof k==='string'&&!!GAMES[k], n={}; if(d.n&&typeof d.n==='object') for(const k in d.n) if(ok(k)&&Number.isFinite(d.n[k])&&d.n[k]>0) n[k]=Math.min(1e6,Math.floor(d.n[k]));
  return HM.s=S.home={fav:Array.isArray(d.fav)?[...new Set(d.fav.filter(ok))].slice(0,40):[],last:ok(d.last)?d.last:'',n}; }
const homeD=()=>HM.s&&S.home===HM.s?HM.s:homeS();
{ const sg=startGame; startGame=function(id){ const r=sg.apply(this,arguments); try{ if(G&&G.id===id||mode==='game'){ const H=homeD(); H.last=id; H.n[id]=(H.n[id]||0)+1; saveSoon(); } }catch(e){} return r; }; }
function openGame(id){ sfx('click'); if(NET.role==='guest'){ netSuggest(id); return; } startGame(id); }
/* image d'un jeu ; en cas d'absence (fichier seul, hors ligne) l'emoji sur le dégradé reste */
function homeImg(b,g){ if(HM.bad[g.id]) return; const im=el('img','th'); im.alt=''; im.decoding='async'; im.loading='lazy'; im.draggable=false; im.addEventListener('error',()=>{ HM.bad[g.id]=1; b.classList.remove('pic'); if(im.remove) im.remove(); }); im.src='img/'+g.id+'.webp'; b.classList.add('pic'); b.appendChild(im); }
function gameCard(g,big){
  const H=homeD(), w=el('div','gc'+(big?' big':'')), b=el('button','card'+(big?' hero':'')); b.style.background=g.bg; b.setAttribute('aria-label',g.t+' : '+g.d); homeImg(b,g);
  const ic=el('span','ic'); ic.textContent=g.ic; b.appendChild(ic); const tx=el('div','ct'), h=el('h3'); h.textContent=g.t; tx.appendChild(h); if(big){ const p=el('p'); p.textContent='Mine, construis et explore !'; tx.appendChild(p); } const bs=el('span','best'); const bt=g.best(); bs.textContent=bt==='Nouveau !'?'👉 À découvrir':bt; tx.appendChild(bs); b.appendChild(tx);
  if(big){ const pl=el('span','play'); pl.textContent='▶ Jouer'; b.appendChild(pl); } else if(HNEW.includes(g.id)&&!H.n[g.id]){ const nw=el('span','nw'); nw.textContent='NOUVEAU'; b.appendChild(nw); }
  b.addEventListener('click',()=>openGame(g.id)); w.appendChild(b);
  const f=el('button','favb'+(H.fav.includes(g.id)?' on':'')); f.textContent=H.fav.includes(g.id)?'❤️':'🤍'; f.setAttribute('aria-label','Favori : '+g.t); f.addEventListener('click',()=>{ const i=H.fav.indexOf(g.id); if(i>=0) H.fav.splice(i,1); else H.fav.push(g.id); sfx(i>=0?'click':'coin'); saveSoon(); if(HM.cat==='fav') rerender('pane-play',renderPlay); else { f.textContent=i>=0?'🤍':'❤️'; f.classList.toggle('on',i<0); } }); w.appendChild(f);
  return w;
}
const homeQ=(p,s)=>p.querySelector?p.querySelector(s):null;   /* les tests Node n'ont pas de vraie page */
function homeSurprise(){ const H=homeD(), L=GAME_LIST.filter(g=>g.id!==H.last), nv=L.filter(g=>!H.n[g.id]), P_=nv.length&&Math.random()<0.6?nv:L, g=P_[Math.floor(Math.random()*P_.length)]; if(!g) return; toast('🎲 '+g.ic+' '+g.t+' !'); openGame(g.id); }
function homeDraw(p){
  const H=homeD(), hi=el('div','hi'), ht=el('div'); ht.appendChild(document.createTextNode('Salut ')); const nm=el('span'), hq=el('small'); nm.textContent=S.name; ht.appendChild(nm); ht.appendChild(document.createTextNode(' !')); hq.textContent='À quoi on joue ?'; ht.appendChild(hq); hi.appendChild(ht); joBtn(hi); p.appendChild(hi);
  if(HM.cat==='fav'&&!H.fav.length) HM.cat='all';
  const live=NET.role==='host'||NET.role==='guest'; if(live) netCard(p);   /* en ligne : la grande carte avec le code */
  const mc=GAME_LIST[0], all=HM.cat==='all'; if(all){ p.appendChild(gameCard(mc,true)); voyCard(p); evCard(p); }   /* sections 57 et 60 */
  /* tuiles rapides */
  const q=el('div','qk'), tile=(ic,t,bdg,fn,id)=>{ const b=el('button','qt'), i=el('span','qi'), s=el('b'); i.textContent=ic; s.textContent=t; b.appendChild(i); b.appendChild(s); if(bdg){ const e=el('em'); e.textContent=bdg; b.appendChild(e); } if(id) b.id=id; b.addEventListener('click',fn); q.appendChild(b); return b; };
  const D=dailyEnsure(), nd=D.list.filter((c,i)=>D.done[i]).length, netOk=!(S.par&&S.par.net===false);
  if(!live&&netOk){ const b=tile('👥','Copains','',()=>{ sfx('click'); netOpenPanel(); }); b.classList.add('netcard2'); b.setAttribute('aria-label','Jouer avec des copains'); }
  tile('🎯','Défis',nd+'/'+D.list.length,()=>{ sfx('click'); HM.daily=!HM.daily; const c=homeQ(p,'.daily'); if(c) c.classList.toggle('hid',!HM.daily); }).setAttribute('aria-label','Défis du jour');
  tile('🏆','Trophées',typeof troCount==='function'?troCount()+'/'+TROS.length:'',()=>{ sfx('click'); troPanel(); });
  tile('🎲','Surprise','',homeSurprise).setAttribute('aria-label','Jeu surprise'); const sh=tile('📤','Partager','',shareApp,'bShare'); sh.setAttribute('aria-label','Partager Blocs Mahé'); p.appendChild(q);
  dailyCard(p); { const c=homeQ(p,'.daily'); if(c) c.classList.toggle('hid',!HM.daily); }
  const lg=H.last&&H.last!=='mc'?GAME_LIST.find(g=>g.id===H.last):null;
  if(lg&&all){ const b=el('button','resume'); b.style.background=lg.bg; if(!HM.bad[lg.id]){ const im=el('img'); im.alt=''; im.src='img/'+lg.id+'.webp'; im.addEventListener('error',()=>{ if(im.remove) im.remove(); }); b.appendChild(im); } const t=el('span'), a=el('small'), n=el('b'), go=el('i'); a.textContent='Reprendre'; n.textContent=lg.ic+' '+lg.t; go.textContent='▶'; t.appendChild(a); t.appendChild(n); b.appendChild(t); b.appendChild(go); b.addEventListener('click',()=>openGame(lg.id)); p.appendChild(b); }
  /* catégories */
  const c=el('div','chips'); for(const [k,ic,t] of HCAT){ if(k==='fav'&&!H.fav.length) continue; const b=el('button','chip'+(HM.cat===k?' on':'')); b.textContent=ic+' '+t; b.addEventListener('click',()=>{ sfx('click'); HM.cat=k; HM.cx=c.scrollLeft; rerender('pane-play',renderPlay); }); c.appendChild(b); } p.appendChild(c); if(HM.cx) c.scrollLeft=HM.cx;
  const wrap=el('div','cards'); p.appendChild(wrap); const L=GAME_LIST.filter(g=>all?g!==mc:HM.cat==='fav'?H.fav.includes(g.id):HM.cat==='new'?HNEW.includes(g.id):(HTAG[g.id]||'').split(' ').includes(HM.cat)); for(const g of L) wrap.appendChild(gameCard(g));
  moreCard(p);
}
/* lien direct ou raccourci d'installation : ?jeu=pizza ; attend que tout le code soit chargé */
setTimeout(()=>{ try{ const id=new URLSearchParams(location.search||'').get('jeu'); if(id&&GAMES[id]&&mode==='menu'&&NET.role!=='guest'){ if(history.replaceState) history.replaceState(null,'',location.pathname+(location.hash||'')); startGame(id); } }catch(e){} },350);
