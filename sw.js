// Blocs Mahé : permet de rejouer même sans connexion après la première visite
// (three.js, la police et les images sont hébergés avec le jeu : tout marche sans internet)
// CACHE = la page, renouvelée à chaque version ; FIXE = les gros fichiers, gardés tant qu'ils ne changent pas.
// CACHE, FIXE et IMGS sont remplis par deploy.py.
const CACHE='blocs-mahe-1798137412';
const FIXE='blocs-mahe-fixe-6ec28dfe14';
const PAGE=['./index.html','./manifest.webmanifest'];
const CORE=['./three.min.js','./baloo2.woff2','./icon-192.png','./icon-512.png'];
const IMGS=['./img/arena.webp','./img/beast.webp','./img/brainrot.webp','./img/build.webp','./img/duo.webp','./img/eggs.webp','./img/foot.webp','./img/island.webp','./img/jungle.webp','./img/luge.webp','./img/mc.webp','./img/obby.webp','./img/pirates.webp','./img/pizza.webp','./img/plat.webp','./img/race.webp','./img/royale.webp','./img/temple.webp','./img/tower.webp','./img/zik.webp'];
const keep=(name,L)=>caches.open(name).then(c=>Promise.all(L.map(u=>c.match(u).then(h=>h||c.add(u)))));
self.addEventListener('install',e=>{
  e.waitUntil(Promise.all([caches.open(CACHE).then(c=>c.addAll(PAGE)),keep(FIXE,CORE)]).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('blocs-mahe')===0&&k!==CACHE&&k!==FIXE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
// un moment après le démarrage, la page demande de garder les images de l'accueil pour le mode hors ligne
self.addEventListener('message',e=>{ if(e.data==='images') e.waitUntil(keep(FIXE,IMGS).catch(()=>{})); });
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url); if(u.origin!==self.location.origin||u.pathname.endsWith('/version.txt')) return;
  if(r.mode==='navigate'){ // la page : d'abord internet (pour avoir les mises à jour), sinon la copie gardée
    e.respondWith(fetch(r.url,{cache:'no-cache'}).then(res=>{ if(!res.ok) throw res; if(/\/(index\.html)?$/.test(u.pathname)){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put('./index.html',cp)); } return res; }).catch(()=>caches.match('./index.html')));
    return;
  }
  if(u.search) return;   // demande ponctuelle : directement sur internet
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{ if(res&&res.ok){ const cp=res.clone(), fx=/\/img\/|\.woff2$|three\.min\.js$|\.png$/.test(u.pathname); caches.open(fx?FIXE:CACHE).then(c=>c.put(r,cp)); } return res; })));
});
