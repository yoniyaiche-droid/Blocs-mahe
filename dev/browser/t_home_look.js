/* Accueil, trophées et espace parents dans Chrome : captures hm0…hm7 */
const T=window.__t, wait=ms=>new Promise(r=>setTimeout(r,ms)), log=[]; let fails=0; const ok=(c,t)=>{ log.push((c?'✔ ':'✘ ')+t); if(!c) fails++; };
const Q=s=>document.querySelector(s), QA=s=>[...document.querySelectorAll(s)], S=T.getS(), txt=(s,t)=>QA(s).find(e=>e.textContent.includes(t)), pane=Q('#pane-play');
await window.__shot('hm0'); const first=Q('#pane-play .card'); ok(/Monde de Blocs/.test(first.textContent)&&first.classList.contains('hero'),'le Monde de Blocs est le premier, en grand');
ok(QA('#pane-play .gc').length===19,'19 jeux à l\'accueil ('+QA('#pane-play .gc').length+')'); ok(QA('.nw').length===4,'4 jeux « NOUVEAU »');
pane.scrollTop=560; await wait(700); await window.__shot('hm1'); const im=QA('#pane-play img.th'); ok(im.filter(i=>i.complete&&i.naturalWidth>0).length>=6,'les vraies images se chargent ('+im.filter(i=>i.complete&&i.naturalWidth>0).length+')');
/* favoris et catégories */
QA('.favb')[1].click(); QA('.favb')[3].click(); ok(S.home.fav.length===2,'2 favoris'); txt('.chip','Action').click(); await wait(300); const na=QA('#pane-play .gc').length; ok(na>=5&&na<12&&!Q('.hero'),'catégorie Action : '+na+' jeux'); await window.__shot('hm2'); txt('.chip','Favoris').click(); await wait(200); ok(QA('#pane-play .gc').length===2,'catégorie Favoris'); txt('.chip','Tous').click(); await wait(100); pane.scrollTop=0;
/* défis */
ok(getComputedStyle(Q('.daily')).display==='none','défis repliés'); txt('.qt','Défis').click(); ok(getComputedStyle(Q('.daily')).display!=='none','un toucher les ouvre'); txt('.qt','Défis').click();
/* jouer puis reprendre */
T.startGame('luge'); await wait(700); T.exitGame(); await wait(500); ok(!!Q('.resume')&&/Luge/.test(Q('.resume').textContent),'« Reprendre » propose la luge'); ok(QA('.nw').length===3,'la luge n\'est plus « nouvelle »'); ok(S.tro&&S.tro.g.t1===1,'premier trophée gagné'); await window.__shot('hm3');
txt('.qt','Trophées').click(); await wait(300); ok(QA('.tr').length>=24&&QA('.tr.on').length>=1,'panneau : '+QA('.tr').length+' trophées, '+QA('.tr.on').length+' gagné(s)'); await window.__shot('hm4'); Q('#famBox .iconbtn').click();
/* espace parents */
const day=(()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); })(), ask=ch=>{ Q('.parbtn').click(); return gate(ch); }, gate=ch=>{ const m=Q('.parq').textContent.match(/(\d+) × (\d+)/), r=m[1]*m[2]; QA('.parn button').find(b=>(+b.textContent===r)===ch).click(); };
Q('.parbtn').click(); await wait(200); await window.__shot('hm5'); gate(false); ok(!Q('#famBox').classList.contains('on'),'mauvaise réponse : refusé'); ask(true); ok(/Espace parents/.test(Q('#famBox').textContent),'bonne réponse : espace parents ouvert');
S.par.d[day]=1700; for(let i=1;i<6;i++){ const d=new Date(Date.now()-i*864e5); S.par.d[d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()]=600*i; } txt('.parc button','30 min').click(); await wait(200); await window.__shot('hm6'); ok(S.par.lim===30,'limite de 30 minutes');
txt('.parr','Jeu en ligne').click(); ok(S.par.net===false&&!txt('.qt','Copains'),'jeu en ligne coupé : la tuile Copains disparaît'); T.netOpenPanel(); ok(!Q('#netPanel').classList.contains('on'),'et le panneau ne s\'ouvre plus'); txt('.parr','Jeu en ligne').click(); Q('#famBox .iconbtn').click();
T.startGame('zik'); await wait(300); T.closeChoice(); S.par.d[day]=1799; for(let i=0;i<60&&!Q('#famBox').classList.contains('on');i++) await wait(200); await wait(200); await window.__shot('hm7'); ok(/pause/.test(Q('#famBox').textContent)&&T.getPause()>0,'temps écoulé : écran de pause, partie figée');
txt('#famBox .net-btn','15 minutes').click(); gate(false); ok(/pause/.test(Q('#famBox').textContent),'mauvaise réponse : l\'écran de pause reste'); txt('#famBox .net-btn','15 minutes').click(); gate(true); ok(T.getPause()===0&&T.getMode()==='game','les parents ajoutent 15 minutes');
S.par.xm=0; S.par.d[day]=9999; for(let i=0;i<60&&!Q('#famBox').classList.contains('on');i++) await wait(200); txt('#famBox .net-btn','accord').click(); await wait(300); ok(T.getMode()==='menu','« D\'accord » ramène à l\'accueil'); T.startGame('luge'); ok(T.getMode()==='menu'&&Q('#famBox').classList.contains('on'),'plus de jeu aujourd\'hui'); Q('#famBox .iconbtn').click();
S.par.lim=0; return log.join('\n')+(fails?'\nÉCHECS : '+fails:'\nTOUT EST OK');
