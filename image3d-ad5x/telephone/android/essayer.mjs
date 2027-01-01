// Essaie l'application sur un Android branché ou virtuel (Node 22, adb) :
//   node essayer.mjs APPLI-ESSAI.apk PHOTO.jpg DOSSIER_CAPTURES
// L'APK doit être fabriqué avec --essai. Tout passe par de vrais appuis sur l'écran.
// Avec SCULPTER=1, essaie aussi une vraie sculpture : la photo part sur le serveur public et prend le calcul gratuit du jour.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const [apk, photo, captures] = process.argv.slice(2), APPLI = 'fr.image3d.ad5x';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 30 }), sh = c => adb('shell', c).toString().trim();
const pause = ms => new Promise(r => setTimeout(r, ms));
const verifier = (test, texte) => { console.log(test ? 'OK   ' : 'ECHEC', texte); if (!test) process.exitCode = 1; };
const capture = nom => fs.writeFileSync(`${captures}/${nom}.png`, adb('exec-out', 'screencap', '-p'));
const montrer = (...noms) => { try { console.log('IMAGE', execFileSync('montage', [...noms.map(n => `${captures}/${n}.png`), '-resize', '300x', '-tile', `${noms.length}x`, '-geometry', '+4+4', '-quality', '60', 'jpg:-'], { maxBuffer: 1 << 26 }).toString('base64')); } catch { /* ImageMagick absent */ } };      // visible dans le journal
async function attendre(quoi, test, ms = 30000) {
  const fin = Date.now() + ms; let v;
  while (Date.now() < fin) { try { v = await test(); if (v) return v; } catch (e) { v = e.message; } await pause(400); }
  capture('bloque'); try { console.log('IMAGE', execFileSync('convert', [`${captures}/bloque.png`, '-resize', '240x', '-quality', '50', 'jpg:-']).toString('base64')); } catch { /* ImageMagick absent */ }
  if (v === 'pas de réponse') { await brancher().catch(() => {}); console.log('après rebranchement :', await page.lire('document.readyState+" "+location.href').catch(e => e.message)); }
  const t = page ? await page.lire("['action','message','attente','mesures'].map(i=>i+' : '+document.getElementById(i).textContent).join(' | ')+' | '+(window.pannes||[]).join(' // ')").catch(e => e.message) : '';
  throw new Error(`Attente trop longue : ${quoi} (${v}) ${t}`);
}

let page;
function diagnostic() {                            // la page ne répond plus : application fermée, page rechargée ou page occupée ?
  capture('muette'); montrer('muette'); console.log('page muette | application', sh(`pidof ${APPLI} || echo fermée`), '| liaison', page.readyState, '| démarrée', page.pid);
  console.log(sh(`logcat -d -v time | grep -iE "${APPLI}|sandboxed|webview|lowmemory|am_kill|Force stopping|ANR in" | grep -v "adbd\\|InputDispatcher" | tail -45 | cut -c1-230`)); console.log(sh('free -m | head -2; top -b -n 1 -m 8 | tail -9 | cut -c1-120'));
}
async function brancher() {
  await attendre('la page', async () => {
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${sh(`pidof ${APPLI}`)}`);
    const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && x.url.startsWith('https://'));
    if (!t) return false; if (page) { page.onclose = null; page.close(); } page = new WebSocket(t.webSocketDebuggerUrl); await new Promise((ok, non) => { page.onopen = ok; page.onerror = non; }); page.pid = sh(`pidof ${APPLI}`); page.onclose = () => console.log('liaison fermée'); return true;
  });
  let n = 0; const suite = new Map(); page.onmessage = m => { const d = JSON.parse(m.data), f = suite.get(d.id); suite.delete(d.id); f?.(d); };
  page.lire = expression => new Promise((ok, non) => {
    const id = ++n; suite.set(id, d => d.result?.exceptionDetails ? non(new Error(d.result.exceptionDetails.exception?.description)) : ok(d.result?.result?.value));
    page.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } })); setTimeout(() => { if (!suite.has(id)) return; suite.delete(id); if (!page.muette) { page.muette = true; diagnostic(); } non(new Error('pas de réponse')); }, 25000);
  });
}
// La vue 3D est-elle vraiment dessinée ? Compte les pixels qui ne sont pas le fond, et montre l'image lue dans la page puis celle de l'écran.
async function vue3D(nom) {
  const r = await page.lire(`(()=>{try{const {rendu,scene,camera}=vue3D();if(!rendu)return {rendu:false};rendu.render(scene,camera);const g=rendu.getContext(),e=rendu.domElement,w=g.drawingBufferWidth,h=g.drawingBufferHeight,p=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-10)+Math.abs(p[i+1]-31)+Math.abs(p[i+2]-34)>12)n++;
    const d=document.createElement('canvas');d.width=300;d.height=300*h/w;rendu.render(scene,camera);d.getContext('2d').drawImage(e,0,0,300,d.height);
    return {perdu:g.isContextLost(),erreur:g.getError(),gl:rendu.capabilities.isWebGL2,tampon:[w,h],page:[e.clientWidth,e.clientHeight],cache:e.hidden,dessin:Math.round(1000*n/(w*h))/10+' %',triangles:rendu.info.render.triangles,camera:camera.position.toArray().map(Math.round),image:d.toDataURL('image/jpeg',.6).split(',')[1]}}catch(x){return {panne:x.stack}}})()`).catch(e => ({ panne: e.message }));
  if (r?.image) { fs.writeFileSync(`${captures}/${nom}_page.jpg`, Buffer.from(r.image, 'base64')); console.log('IMAGE', r.image); delete r.image; } console.log('vue 3D', nom, JSON.stringify(r)); capture(nom); montrer(nom); return r;
}
const texte = id => page.lire(`document.getElementById('${id}').textContent`);
function ecran() {                                 // uiautomator refuse parfois, quand l'écran bouge encore
  for (let i = 0; i < 5; i++) try { sh('rm -f /sdcard/e.xml; uiautomator dump /sdcard/e.xml'); const n = sh('cat /sdcard/e.xml').match(/<node [^>]*>/g); if (n) return n; } catch (e) { execFileSync('sleep', ['1']); }
  return [];
}
const centre = n => { const [a, b, c, d] = n.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number); return `${(a + c) >> 1} ${(b + d) >> 1}`; };
let haut = 0;                                      // hauteur de la barre d'état, au-dessus de la page
async function appuyer(selecteur) {
  const [x, y] = await page.lire(`(()=>{const e=document.querySelector('${selecteur}');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio]})()`);
  sh(`input tap ${Math.round(x)} ${Math.round(y + haut)}`); await pause(500);
}
const calme = () => attendre("l'aperçu", async () => /mm/.test(await texte('mesures')) && !/Calcul|Préparation|Recherche|Affinage/.test(await texte('attente')));
const accueil = () => attendre("l'accueil", () => page.lire("!document.getElementById('invite').hidden"));
const creer = async () => { await appuyer('#action'); await attendre('le calcul', async () => /Télécharger/.test(await texte('action')) && !await page.lire("document.getElementById('action').disabled"), 90000); };
const enregistrer = async () => { await appuyer('#action'); return attendre("l'enregistrement", async () => (await texte('message')).match(/^(.+) est dans le dossier/)?.[1], 60000); };
const recuperer = nom => { adb('pull', `/sdcard/Download/${nom}`, `${captures}/recu`); return fs.readFileSync(`${captures}/recu`); };

fs.mkdirSync(captures, { recursive: true });
sh('rm -rf /sdcard/Download/*; mkdir -p /sdcard/Pictures'); adb('push', photo, '/sdcard/Pictures/essai.jpg');
sh('content call --uri content://media --method scan_volume --arg external_primary');
adb('install', '-r', apk); sh(`am start -W -n ${APPLI}/.MainActivity`);
await brancher(); await accueil(); await pause(1500); capture('1_ouverture');
console.log('Android', sh('getprop ro.build.version.release'), '|', await page.lire('navigator.userAgent.match(/Chrome.\\d+/)[0]'), '|', await page.lire('innerWidth+"x"+innerHeight'));
haut = Number(ecran().find(n => /class="android.webkit.WebView"/.test(n)).match(/bounds="\[\d+,(\d+)\]/)[1]);
verifier(haut > 0, `la page commence sous la barre d'état (${haut} px)`);
verifier(await page.lire('document.documentElement.scrollWidth <= innerWidth'), 'rien ne dépasse en largeur');

await appuyer('[data-seg=mode][data-v=figurine]'); await calme();
let nom; await creer(); nom = await enregistrer(); let f = recuperer(nom);
verifier(nom === 'exemple_figurine.stl' && f.length === 84 + 50 * f.readUInt32LE(80) && f.readUInt32LE(80) > 1e5, `STL dans Téléchargements : ${nom}, ${f.length} octets`);
await vue3D('2_enregistre');
nom = await enregistrer(); verifier(/\(1\)\.stl$/.test(nom), `deuxième fois, sans écraser : ${nom}`);
await appuyer('#partager'); await pause(2500); capture('3_partage');
const feuille = sh('dumpsys activity activities | grep -iE "topResumed|mResumed" | head -2'); verifier(/chooser|resolver/i.test(feuille), 'menu de partage ouvert'); sh('input keyevent 4'); await pause(800);

await appuyer('label.photo'); await pause(3500); capture('4_choix');
let choisi = null;
for (let i = 0; i < 4 && !choisi; i++) {           // selon la version : liste de fichiers ou grille de photos
  const n = ecran(); choisi = n.find(x => /text="essai.jpg"/.test(x)) || n.find(x => /content-desc="(Photo|Image)[^"]*(taken|\d)/i.test(x)) || n.find(x => /resource-id="[^"]*(icon_thumb|icon_thumbnail)"/.test(x));
  if (!choisi) { console.log(n.map(x => x.match(/text="[^"]+"|content-desc="[^"]+"/g)).filter(Boolean).slice(0, 25).join(' ; ')); await pause(1500); }
}
sh(`input tap ${centre(choisi)}`); await pause(1500);
const ajouter = ecran().find(x => /text="(Add|Done|Select|Open)[^"]*"/.test(x)); if (ajouter && !/image3d/.test(sh('dumpsys activity activities | grep -i topResumed | head -1'))) sh(`input tap ${centre(ajouter)}`);
const depart = Date.now(); await attendre('la photo', async () => (await texte('attente')) === '', 60000); await calme();
console.log('photo analysée en', ((Date.now() - depart) / 1000).toFixed(1), 's'); await pause(800); capture('5_photo');
verifier(!/simple/.test(await texte('message')), `figurine détourée : ${await texte('mesures')} ${await texte('message')}`);
await appuyer('[data-onglet=decoupe]'); await pause(500); capture('5b_decoupe'); await appuyer('[data-onglet=type]');
await creer(); nom = await enregistrer(); f = recuperer(nom); verifier(/^(photo|essai)_figurine\.stl$/.test(nom) && f.length === 84 + 50 * f.readUInt32LE(80), `figurine dans Téléchargements : ${nom}, ${f.length} octets`);

if (process.env.SCULPTER) {
  await appuyer('[data-seg=mode][data-v=sculpture]'); await attendre('le sujet détouré', async () => /Sculpter/.test(await texte('action')) && !await page.lire("document.getElementById('action').disabled")); await pause(500); capture('5c_sujet');
  console.log('réseau :', sh('ping -c 1 -W 5 huggingface.co 2>&1 | tail -2; true').replace(/\n/g, ' '));
  for (const u of ['https://trellis-community-trellis.hf.space/config', 'https://vast-ai-triposg.hf.space/config', 'https://huggingface.co/api/whoami-v2']) console.log(' ', u, await page.lire(`(async()=>{const t=Date.now(),c=new AbortController();setTimeout(()=>c.abort(),12000);try{const r=await fetch('${u}',{signal:c.signal});const n=(await r.text()).length;return r.status+' '+n+' octets '+(Date.now()-t)+' ms'}catch(e){return e.name+' '+e.message+' '+(Date.now()-t)+' ms'}})()`).catch(e => e.message));
  const t = Date.now(); await appuyer('#action'); let avant = ''; const suivi = setInterval(async () => { const x = (await texte('invite').catch(() => '')).replace(/\d+ s/, ''); if (x !== avant) console.log(`  ${Math.round((Date.now() - t) / 1000)} s`, avant = x); }, 1500); await pause(6000); capture('5d_attente'); await attendre('la sculpture', async () => !/en cours/.test(await texte('action')), 280000); clearInterval(suivi); await pause(2500); await vue3D('5e_original');
  const m = await texte('message'); console.log('sculpture :', m, `${Math.round((Date.now() - t) / 1000)} s`, await texte('mesures')); capture('5e_sculpture'); verifier(/terminée|photo de face|gratuit du jour/.test(m), 'le serveur a répondu');
  if (!/gratuit du jour/.test(m)) {
    await appuyer('[data-vue="3d"]'); await pause(800); await vue3D('5f_piece'); await appuyer('[data-onglet=impression]'); await appuyer('[data-nombre="3"]'); await calme(); capture('5g_couleurs'); await appuyer('[data-onglet=fichiers]'); await appuyer('#b-glb'); await creer(); nom = await enregistrer();
    fs.writeFileSync(`${captures}/sculpture.zip`, recuperer(nom)); verifier(/_sculpture\.zip$/.test(nom), `sculpture dans Téléchargements : ${nom}`); await appuyer('[data-onglet=modeles]'); await pause(1000); capture('5h_modeles'); await appuyer('[data-onglet=type]'); await pause(500); capture('5i_contours');
    console.log('contours :', await page.lire("[...document.querySelectorAll('#panneau p')].map(e=>e.textContent).find(x=>/Contour/.test(x))||'aucun'")); montrer('5c_sujet', '5e_sculpture', '5f_piece', '5g_couleurs', '5i_contours');
  }
}
if (process.env.MODELE) {                         // un modèle en couleurs (GLB) ouvert depuis l'onglet Modèles
  await appuyer('[data-onglet=type]'); await appuyer('[data-seg=mode][data-v=sculpture]'); await pause(500); await appuyer('[data-onglet=modeles]'); await attendre("l'ouverture d'un fichier", () => page.lire("!!document.getElementById('fichier-modele')"));
  await page.lire(`(()=>{const t=atob('${fs.readFileSync(process.env.MODELE).toString('base64')}'),o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);const d=new DataTransfer(),e=document.getElementById('fichier-modele');d.items.add(new File([o],'boule.glb',{type:'model/gltf-binary'}));e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  await attendre('le modèle', async () => /mm/.test(await texte('mesures')) && /Créer/.test(await texte('action')), 60000); await pause(1500); const a = await vue3D('5j_original'); await appuyer('[data-vue="3d"]'); await pause(800); const b = await vue3D('5k_piece');
  verifier(a.triangles > 5000 && b.triangles > 5000 && parseFloat(a.dessin) > 20 && parseFloat(b.dessin) > 20, `modèle en couleurs affiché : ${a.dessin}, ${b.dessin}`); await appuyer('[data-onglet=type]');
}
await appuyer('[data-seg=mode][data-v=relief]'); await calme(); verifier(/× 66,7/.test(await texte('mesures')), `tableau : ${await texte('mesures')}`);

await appuyer('[data-seg=mode][data-v=paliers]'); await calme(); await appuyer('#bobine-2'); await pause(500); capture('6_teintes');
await appuyer('[data-teinte=jaune]'); await calme(); await creer(); nom = await enregistrer(); f = recuperer(nom);
verifier(/_couleurs\.zip$/.test(nom) && f.readUInt32LE(0) === 0x04034b50, `zip des couleurs : ${nom}, ${f.length} octets`); capture('7_couleurs');

await appuyer('[data-onglet=fichiers]'); await appuyer('#nom'); await pause(1200); capture('8_clavier');
verifier(await page.lire("(()=>{const r=document.getElementById('nom').getBoundingClientRect();return document.activeElement.id==='nom'&&r.bottom<=innerHeight&&r.top>=0})()"), 'le nom reste visible au-dessus du clavier'); sh('input keyevent 4'); await pause(600);

sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); await pause(2500); capture('9_couche');
verifier(/× 66,7/.test(await texte('mesures')), 'la photo reste là quand le téléphone est tourné'); sh('settings put system user_rotation 0'); await pause(1500);

await appuyer('[data-onglet=type]'); await appuyer('[data-seg=mode][data-v=relief]'); await appuyer('[data-onglet=taille]'); await appuyer('[data-remplir]');
await page.lire("(()=>{const q=document.getElementById('qualite');q.value='0.08';q.dispatchEvent(new Event('change',{bubbles:true}))})()"); await calme();
const info = await texte('info-finesse'), debut = Date.now(); await appuyer('#action');
const fin = await attendre('la grande pièce', async () => { const a = await texte('action'), m = await texte('message'); return /Télécharger/.test(a) ? a : /mémoire/.test(m) && m; }, 150000).catch(e => e.message);
console.log('grande pièce :', info, '->', fin, `${Math.round((Date.now() - debut) / 1000)} s`); capture('10_grande');
verifier(sh(`pidof ${APPLI}`) !== '', "l'application ne se ferme pas");

sh(`am force-stop ${APPLI}`); sh(`am start -W -n ${APPLI}/.MainActivity`); await brancher(); await calme();
verifier(await page.lire("JSON.parse(localStorage.getItem('image3d-ad5x')).bobines[2].join()==='250,215,40'"), 'bobines retenues après fermeture'); capture('11_retour');
sh('input keyevent 3'); await pause(1000); sh('input swipe 300 1500 300 300 300'); await pause(1500); capture('12_icone');
const ouvertures = [];                          // ouvertures à froid, réglages effacés : l'accueil doit toujours arriver
for (let i = 0; i < 6; i++) { sh(`pm clear ${APPLI}`); const t = Date.now(); sh(`am start -W -n ${APPLI}/.MainActivity`); await brancher(); await accueil(); ouvertures.push(((Date.now() - t) / 1000).toFixed(1)); }
verifier(ouvertures.length === 6, `six ouvertures à froid : ${ouvertures.join(' ')} s`);
console.log('erreurs Java :', sh(`logcat -d -s AndroidRuntime:E | grep -c ${APPLI} || true`)); process.exit();
