'use strict';
{
const $ = id => document.getElementById(id), copie = o => JSON.parse(JSON.stringify(o));
const fr = (n, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const hex = c => '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
const html = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- état ---------- */
const POINTS_MAXI = 12e6;
const COUCHES = [0.8, 0.6, 0.6, 0.6].map((epaisseur, i) => ({ rang: i, bobine: i, epaisseur }));
const E = {
  r: { mode: 'figurine', luminosite: 0, contraste: 1, gamma: 1, flou_mm: 0.2, niveaux_auto: true, inverser: false,
    largeur: 100, longueur: 75, pas: 0.2, natif: false, debout: false, type_relief: 'bas_relief', base: 1.6, relief: 2.4, ep_min: 0.8, ep_max: 3.2,
    premiere_couche: 0.2, hauteur_couche: 0.2, nettoyage: 0.6, couches: copie(COUCHES),
    cadre: false, cadre_largeur: 3, cadre_hauteur: 4, finition: 'sans', socle_debord: 5, socle_epaisseur: 1.2,
    anneau_trou: 5, anneau_paroi: 3, anneau_epaisseur: 2, anneau_position: 0.5,
    fig_taille: 80, fig_dos: 'arrondi', fig_socle: true, fig_volume: 0.8, fig_relief: 0.6, fig_details: 0.6, decoupe: 0.5 },
  bobines: [[30, 85, 205], [40, 165, 70], [215, 35, 35], [20, 20, 22]],   // bleu, vert, rouge, noir
  auto: true, proportions: true, libre: false, fondNoir: false, veut: { stl: true, obj: false, couleurs: true, txt: false }, onglet: 'type'
};
const INITIAL = copie(E.r);
const reprendre = d => {                         // ne garde que des valeurs du même type que celles d'origine
  if (!d || typeof d !== 'object') return;
  const fusion = (a, b) => { for (const k in a) if (b && typeof b[k] === typeof a[k] && Array.isArray(b[k]) === Array.isArray(a[k])) { if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) fusion(a[k], b[k]); else a[k] = copie(b[k]); } };
  fusion(E, d);
};
const memoriser = () => { try { localStorage.setItem('image3d-ad5x', JSON.stringify(E)); } catch (e) { /* stockage refusé : tant pis */ } window.claude?.hot?.snapshot?.(() => copie(E)); };

let photo = null, nom = 'exemple', exemple = true, rev = 0, palette = null, plan = null, stats = null, apres = null, vue = '3d', pret = null, occupe = '', refaire = false, secours = false, sansSolides = false, recadrer = true, tourner = true, minuterie = 0;
let source = null, transparente = false, adresse = '', nomChoisi = '', saisie = '', bobineOuverte = -1, garde = '', ecrit = false;
let sujet = null, analyse = null, affinage = null, retouche = null, traits = [], pinceau = 'enlever', largeurPinceau = 0.05;      // figurine : détourage
const figurine = () => E.r.mode === 'figurine';

/* ---------- moteur (Web Worker) ---------- */
const texte = id => $(id).textContent, octets = Uint8Array.from(atob(texte('wasm').trim()), c => c.charCodeAt(0));
const script = URL.createObjectURL(new Blob([texte('code-moteur')], { type: 'text/javascript' }));
let moteur;
function demarrerMoteur() {
  moteur?.terminate(); moteur = new Worker(script); occupe = '';
  moteur.onmessage = ({ data: d }) => recevoir(d);
  moteur.onerror = e => { e.preventDefault(); recevoir({ type: 'erreur', origine: occupe, texte: 'Le calcul a échoué (' + (e.message || 'erreur du navigateur') + ').' }); };
  if (!sansSolides) moteur.postMessage({ type: 'moteur', wasm: octets });
  if (photo) envoyerPhoto();
}
function envoyerPhoto() {
  const d = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, photo.width, photo.height).data;
  moteur.postMessage({ type: 'image', w: photo.width, h: photo.height, d: d.buffer }, [d.buffer]);
  if (sujet) moteur.postMessage({ type: 'sujet', sujet });
  if (retouche) moteur.postMessage({ type: 'retouche', retouche });
}
function modifie() {
  rev++; pret = null; garde = ''; dire(''); memoriser(); montrerAction(); infoFinesse(); minuterie ||= setTimeout(() => { minuterie = 0; lancerApercu(); }, 16);      // en continu : l'aperçu suit le doigt
}
function lancerApercu() {
  if (!photo || (figurine() && analyse)) return;
  if (figurine() && !sujet) { chercherSujet(); return; }
  if (occupe) { refaire = true; return; }
  occupe = 'apercu'; $('attente').textContent = 'Calcul…';
  moteur.postMessage({ type: 'apercu', rev, r: E.r, auto: E.auto, bobines: E.bobines });
}
function recevoir(d) {
  if (d.type === 'progres') { $('action').firstChild.style.width = d.fraction * 100 + '%'; dire(d.texte); return; }
  occupe = '';
  if (d.type === 'apercu') {
    apres = d.apres; stats = d.stats; montrerPiece(d.vue); if (d.cadre && affinage?.sujet === sujet) affiner(d.cadre);
    if (d.rev === rev && d.palette) { palette = d.palette; plan = d.plan; E.r.couches = d.couches; memoriser(); if (E.onglet === 'type') rendre(); }
    if (E.onglet === 'fichiers') rendre();
    montrerStats(); dessiner2D(); $('attente').textContent = exemple ? "Image d'exemple" : affinage ? 'Affinage…' : '';
  } else if (d.type === 'final') {
    if (d.rev === rev) { pret = d; stats = d.stats; montrerStats(); dire(d.stats.etanche ? 'Modèle étanche, prêt à télécharger.' : 'Attention : des trous subsistent, le slicer devra réparer.'); if (E.onglet === 'fichiers') rendre(); } else dire('Réglages modifiés : appuie encore sur « Créer le fichier 3D ».');
  } else {
    (window.pannes ||= []).push(`${d.origine} : ${d.detail || d.texte}`); finAffinage(); fermerModeles(); $('attente').textContent = '';
    if (d.plantage) sansSolides = true;
    if ((d.memoire || d.plantage) && !secours) { secours = true; occupe = d.origine; moteur.terminate(); setTimeout(() => { demarrerMoteur(); if (d.origine === 'final') creer(); else lancerApercu(); }, 700); return; }      // un second essai dans un moteur tout neuf ; si le moteur de solides a planté (vieux navigateur), on continue sans lui
    dire(d.texte);
  }
  secours = false;
  montrerAction();
  if (refaire) { refaire = false; lancerApercu(); }
}

/* ---------- figurine : recherche du sujet ----------
   Deux analyses en même temps, chacune dans son Worker (ia.js), fermées aussitôt après pour rendre la mémoire au téléphone. */
let fichiersIA = null, avance = 0;
const scriptIA = URL.createObjectURL(new Blob([texte('code-ia')], { type: 'text/javascript' }));
const chargerIA = () => fichiersIA ||= Promise.all(['moteur.bin', 'sujet.bin', 'volume.bin'].map(async f => {
  const r = await fetch('ia/' + f); if (!r.ok) throw new Error(f);
  const morceaux = [], l = r.body.getReader(); for (let m = await l.read(); !m.done; m = await l.read()) { morceaux.push(m.value); avance += m.value.length; if (analyse) $('attente').textContent = `Préparation : ${fr(avance / 1e6)} Mo sur ${$('code-ia').dataset.poids}`; }
  const b = new Blob(morceaux), t = new Uint8Array(await b.slice(0, 2).arrayBuffer());
  return t[0] === 0x1f && t[1] === 0x8b ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob() : b;
})).catch(e => { fichiersIA = null; avance = 0; throw e; });
function ouvrirModele(wasm, modele) {
  const w = new Worker(scriptIA); let ok, non;
  w.onmessage = ({ data: m }) => m.erreur ? non?.(new Error(m.erreur)) : ok(m.carte); w.onerror = e => { e.preventDefault(); non?.(new Error(e.message)); };
  w.postMessage({ wasm, modele });
  return { passer: q => new Promise((a, b) => { ok = a; non = b; w.postMessage(q); }), fermer: () => w.terminate() };
}
let modeles = null, oubli = 0;
function preparerModeles() {                     // dès l'appui sur « Choisir une photo » : ils s'ouvrent pendant que l'on choisit
  clearTimeout(oubli); oubli = setTimeout(fermerModeles, 120000);
  return modeles ||= chargerIA().then(([wasm, decoupe, volume]) => ({ A: ouvrirModele(wasm, decoupe), B: ouvrirModele(wasm, volume) })).catch(e => { modeles = null; throw e; });
}
function fermerModeles() { const m = modeles; modeles = null; m?.then(({ A, B }) => { A.fermer(); B.fermer(); }, () => { /* pas ouverts */ }); }
function autour(a, w, h, seuil) {                // zone du sujet, de 0 à 1, avec de la marge
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let i = 0; i < a.length; i++) if (a[i] > seuil) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0 || y1 <= y0) return null;
  const mx = 0.25 * (x1 - x0), my = 0.25 * (y1 - y0), x = Math.max(0, x0 - mx) / w, y = Math.max(0, y0 - my) / h; return { x, y, w: Math.min(1, (x1 + mx) / w) - x, h: Math.min(1, (y1 + my) / h) - y };
}
function aRevoir({ masque, n, profondeur: p, pw, ph }) {        // petit sujet : la zone à regarder de plus près, sans couper un bras que le masque n'a pas vu
  const t = pw * ph, dedans = new Uint8Array(t), pile = [], aire = z => z ? z.w * z.h : 1;
  for (let i = 0; i < t; i++) if (masque[Math.floor((Math.floor(i / pw) + 0.5) / ph * n) * n + Math.floor((i % pw + 0.5) / pw * n)] > 0.5) { dedans[i] = 1; pile.push(i); }
  while (pile.length) { const i = pile.pop(), x = i % pw; for (const j of [x ? i - 1 : i, x < pw - 1 ? i + 1 : i, i >= pw ? i - pw : i, i < t - pw ? i + pw : i]) if (!dedans[j] && Math.abs(p[j] - p[i]) < 0.03) { dedans[j] = 1; pile.push(j); } }
  const large = autour(dedans, pw, ph, 0), serre = autour(masque, n, n, 0.15); return aire(large) < 0.35 ? large : aire(serre) < 0.12 ? serre : null;
}
async function analyserPhoto(jeton, alpha) {
  const entiere = { x: 0, y: 0, w: 1, h: 1 }, { A, B } = await preparerModeles(); if (analyse !== jeton) return null;
  modeles = null; $('attente').textContent = 'Recherche du sujet…'; jeton.fermer = () => { A.fermer(); B.fermer(); };
  try {
    const t = toile(1e6, '#fff'), src = { w: t.width, h: t.height, d: t.getContext('2d').getImageData(0, 0, t.width, t.height).data };
    const cote = (v, zone) => 14 * Math.max(6, Math.round(v * Math.sqrt(600 / (zone.w * src.w * zone.h * src.h))));      // environ 600 carrés de 14 × 14 points, quel que soit le format
    const passe = async zone => {
      const pw = cote(zone.w * src.w, zone), ph = cote(zone.h * src.h, zone);
      const [masque, profondeur] = await Promise.all([alpha ? null : A.passer({ src, zone, w: 320, h: 320 }), B.passer({ src, zone, w: pw, h: ph })]); return { zone, masque, n: 320, profondeur, pw, ph };
    };
    const debut = await passe(alpha && autour(alpha.d, alpha.w, alpha.h, 128) || entiere), z = alpha ? null : aRevoir(debut), trouve = z ? await passe(z) : debut;
    A.fermer(); return { trouve, B, src, cote };
  } catch (e) { jeton.fermer(); throw e; }
}
async function affiner(cadre) {                  // la figurine est déjà affichée : le volume du sujet est regardé de plus près, puis l'aperçu se précise
  const a = affinage; if (a.lance) return; a.lance = true;
  try {
    const profondeur = await a.B.passer({ src: a.src, zone: cadre, w: a.cote(cadre.w * a.src.w, cadre), h: a.cote(cadre.h * a.src.h, cadre) });
    if (affinage === a) { const [pw, ph] = [a.cote(cadre.w * a.src.w, cadre), a.cote(cadre.h * a.src.h, cadre)]; sujet.relief = { zone: cadre, profondeur, pw, ph }; moteur.postMessage({ type: 'relief', relief: sujet.relief }); }
  } catch (e) { console.warn(e); }
  if (affinage === a) { finAffinage(); rev++; $('attente').textContent = ''; if (a.ensuite) creer(); else lancerApercu(); }
}
function finAffinage() { affinage?.B.fermer(); affinage = null; }
async function chercherSujet() {
  if (analyse) return;
  let alpha = null, trouve = null;
  if (transparente) { const t = toile(6e5), d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data; alpha = { w: t.width, h: t.height, d: new Uint8Array(d.length / 4).map((_, i) => d[4 * i + 3]) }; }
  if (exemple) {                                 // le volume de l'ourson est déjà calculé : l'attente sert à préparer la première photo
    const d = atob(texte('ourson').trim()); trouve = { zone: { x: 0, y: 0, w: 1, h: 1 }, profondeur: Float32Array.from(d, c => c.charCodeAt(0) / 255), pw: 84, ph: d.length / 84 }; chargerIA().catch(() => { /* on réessaiera avec la photo */ });
  } else {
    const jeton = analyse = { arreter() { this.fermer?.(); if (analyse === this) analyse = null; } };
    $('attente').textContent = 'Recherche du sujet…'; montrerAction();
    let suite = null; try { suite = await analyserPhoto(jeton, alpha); } catch (e) { console.warn(e); if (analyse === jeton && !alpha) dire('Détourage simple : il marche surtout sur un fond uni. Corrige-le dans Découpe' + (window.Telephone ? '.' : ", ou utilise l'application Android, qui découpe bien mieux.")); }
    if (analyse !== jeton) { suite?.B.fermer(); return; }                      // une autre photo a été choisie entre-temps
    analyse = null; trouve = suite?.trouve; affinage = suite; $('attente').textContent = '';
  }
  sujet = { ...trouve, alpha }; if (affinage) affinage.sujet = sujet; moteur.postMessage({ type: 'sujet', sujet }); montrerAction(); if (figurine()) lancerApercu();
}
function envoyerRetouche() { moteur.postMessage({ type: 'retouche', retouche }); modifie(); }
function peindreSujet(ev) {                      // un appui peint un rond, un glissé peint un trait
  const c = $('c2d'), b = c.getBoundingClientRect(), s = getComputedStyle(c), g = parseFloat(s.paddingLeft), h = parseFloat(s.paddingTop), l = b.width - 2 * g, t = b.height - h - parseFloat(s.paddingBottom), k = Math.min(l / c.width, t / c.height);
  const x = (ev.clientX - b.left - g - (l - c.width * k) / 2) / k / c.width, y = (ev.clientY - b.top - h - (t - c.height * k) / 2) / k / c.height, avant = peindreSujet.avant || [x, y];
  const q = 512 / Math.max(photo.width, photo.height);
  if (!retouche) retouche = { w: Math.max(2, Math.round(photo.width * q)), h: Math.max(2, Math.round(photo.height * q)), d: null };
  retouche.d ||= new Uint8Array(retouche.w * retouche.h);
  const r = largeurPinceau * 512 / 2, n = Math.ceil(Math.hypot((x - avant[0]) * retouche.w, (y - avant[1]) * retouche.h) / Math.max(1, r / 3)) || 1, dessin = c.getContext('2d');
  for (let i = 1; i <= n; i++) {
    const u = (avant[0] + (x - avant[0]) * i / n) * retouche.w, v = (avant[1] + (y - avant[1]) * i / n) * retouche.h;
    for (let j = Math.max(0, Math.floor(v - r)); j <= Math.min(retouche.h - 1, v + r); j++) for (let o = Math.max(0, Math.floor(u - r)); o <= Math.min(retouche.w - 1, u + r); o++) if ((o - u) ** 2 + (j - v) ** 2 <= r * r) retouche.d[j * retouche.w + o] = pinceau === 'ajouter' ? 1 : 2;
    dessin.fillStyle = pinceau === 'ajouter' ? '#ff7a6644' : '#0a1f2266'; dessin.beginPath(); dessin.arc(u / retouche.w * c.width, v / retouche.h * c.height, r / retouche.w * c.width, 0, 7); dessin.fill();
  }
  peindreSujet.avant = [x, y];
}
{
  const c = $('c2d'); let doigt = null;
  c.addEventListener('pointerdown', ev => { if (E.onglet !== 'decoupe' || vue !== 'apres' || doigt !== null || !sujet) return; doigt = ev.pointerId; c.setPointerCapture(doigt); traits.push(retouche?.d ? retouche.d.slice() : null); if (traits.length > 20) traits.shift(); peindreSujet.avant = null; peindreSujet(ev); });
  c.addEventListener('pointermove', ev => { if (ev.pointerId === doigt) peindreSujet(ev); });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, ev => { if (ev.pointerId === doigt) { doigt = null; envoyerRetouche(); rendre(); } });
}

/* ---------- photo ---------- */
function toile(pixels, fond) {                   // la photo sur un fond uni, réduite si elle dépasse « pixels »
  const { image, l, h } = source, k = Math.min(1, Math.sqrt(pixels / (l * h))), c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(l * k)); c.height = Math.max(2, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true }); if (fond) { g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height); }
  g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height); return c;
}
function peindre() {                             // 12 Mpx : au-delà, les téléphones manquent de mémoire
  photo = toile(POINTS_MAXI, transparente && E.fondNoir ? '#000' : '#fff'); palette = plan = null; envoyerPhoto();
}
function adopter(image, l, h) {
  source = { image, l, h }; const t = toile(25e4), d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data;
  transparente = false; for (let i = 3; i < d.length && !transparente; i += 4) transparente = d[i] < 250;
  analyse?.arreter(); finAffinage(); sujet = retouche = null; traits = []; nomChoisi = ''; recadrer = true; peindre(); proportionner('largeur');
  if (E.r.largeur + 2 * bord() > 220 || E.r.longueur + 2 * bord() + saillie() > 220) remplir(); else modifie();
  rendre();
  if (transparente && !exemple && !figurine()) dire(`Image transparente : fond ${E.fondNoir ? 'noir' : 'blanc'}, à changer dans Retouches.`);
}
async function ouvrir(f) {
  if (!f) return;
  dire('Ouverture de la photo…');
  const url = URL.createObjectURL(f), avant = adresse;
  try {
    const i = new Image(); i.src = url; await i.decode();
    nom = f.name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60); if (!/\D/.test(nom)) nom = 'photo'; exemple = false;      // Android ne donne parfois qu'un numéro
    dire(''); adopter(i, i.naturalWidth, i.naturalHeight); adresse = url; if (avant) URL.revokeObjectURL(avant);
  } catch (e) { URL.revokeObjectURL(url); dire("Ce téléphone ne sait pas lire cette image. Essaie un fichier JPG ou PNG."); }
}
function paysage() {                             // image d'exemple, aux couleurs des quatre bobines
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1000; c.height = 750;
  const poly = (couleur, ...p) => { g.fillStyle = couleur; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
  const ciel = g.createLinearGradient(0, 0, 0, 560); ciel.addColorStop(0, '#1a46b4'); ciel.addColorStop(1, '#3f78e6'); g.fillStyle = ciel; g.fillRect(0, 0, 1000, 750);
  g.fillStyle = '#dc2a2a'; g.beginPath(); g.arc(680, 250, 125, 0, 7); g.fill();
  poly('#16161a', [0, 520], [210, 210], [330, 380], [470, 170], [700, 480], [820, 370], [1000, 540], [1000, 750], [0, 750]);
  g.fillStyle = '#2fae50'; g.beginPath(); g.moveTo(0, 590); g.bezierCurveTo(260, 470, 420, 640, 640, 570); g.bezierCurveTo(800, 520, 900, 560, 1000, 520); g.lineTo(1000, 750); g.lineTo(0, 750); g.fill();
  for (const [x, y, t] of [[120, 690, 150], [250, 720, 110], [800, 700, 170], [910, 725, 120]]) for (let k = 0; k < 3; k++) poly('#141418', [x, y - t + k * t * .22], [x + t * (.16 + k * .07), y - t * .6 + k * t * .24], [x - t * (.16 + k * .07), y - t * .6 + k * t * .24]);
  return c;
}

function ourson() {                              // exemple pour la figurine, sur fond transparent
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 700; c.height = 900;
  const rond = (x, y, a, b, clair, fonce, t = 0) => { const d = g.createRadialGradient(x - a * .3, y - b * .4, a * .1, x, y, Math.max(a, b) * 1.1); d.addColorStop(0, clair); d.addColorStop(1, fonce); g.fillStyle = d; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); };
  for (const s of [-1, 1]) { rond(350 + s * 130, 120, 62, 62, '#c98a4b', '#8a5526'); rond(350 + s * 130, 122, 34, 34, '#f0c9a0', '#d9a878'); rond(350 + s * 115, 770, 92, 95, '#c98a4b', '#85501f'); rond(350 + s * 190, 520, 62, 128, '#c98a4b', '#85501f', s * -.45); }
  rond(350, 590, 185, 215, '#cf9152', '#8a5526'); rond(350, 620, 118, 140, '#f6d9b6', '#dcb083'); rond(350, 245, 192, 172, '#d79a5b', '#8f5a29'); rond(350, 305, 82, 62, '#f9e3c6', '#e2bb90');
  g.fillStyle = '#1c1512'; for (const [x, y, a, b] of [[278, 225, 17, 21], [422, 225, 17, 21], [350, 278, 27, 18]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#1c1512'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(350, 296); g.lineTo(350, 318); g.arc(325, 318, 25, 0, Math.PI * .8); g.moveTo(350, 318); g.arc(375, 318, 25, Math.PI, Math.PI * .2, true); g.stroke();
  for (const s of [-1, 1]) rond(350 + s * 125, 800, 46, 50, '#f0c9a0', '#d9a878'); return c;
}
const montrerExemple = () => { const i = figurine() ? ourson() : paysage(); adopter(i, i.width, i.height); };

/* ---------- taille ---------- */
const bord = () => (E.r.cadre ? E.r.cadre_largeur : 0) + (E.r.finition === 'socle' ? E.r.socle_debord : 0);
const saillie = () => E.r.finition === 'anneau' ? E.r.anneau_trou + 1 + E.r.anneau_paroi : 0;
function proportionner(depuis) {
  if (!photo || !E.proportions) return;
  const q = photo.height / photo.width, a = v => Math.round(v * 100) / 100;
  if (depuis === 'largeur') E.r.longueur = a(E.r.largeur * q); else E.r.largeur = a(E.r.longueur / q);
}
const grille = () => E.r.natif ? [photo.width, photo.height] : [E.r.largeur, E.r.longueur].map(v => Math.max(2, Math.round(v / E.r.pas) + 1));
function infoFinesse() {
  const p = $('info-finesse'); if (!p || !photo) return;
  if (figurine()) { p.textContent = stats ? `STL d'environ ${poids(140 * stats.dimensions[0] * stats.dimensions[2] / E.r.pas ** 2)}.${tropFin()}` : ''; return; }
  const [nx, ny] = grille(); let t = `${fr(nx)} × ${fr(ny)} points`;
  if (E.r.mode !== 'paliers') t += `, STL d'environ ${poids(100 * nx * ny)}`;
  p.textContent = t + '.' + (tropFin() || (nx > photo.width * 1.05 ? " Plus fin que la photo : cela n'ajoute pas de détails." : ''));
}
function tropFin() {
  if (figurine()) { const f = E.r.fig_taille * (stats ? Math.sqrt(stats.dimensions[0] * stats.dimensions[2]) / Math.max(stats.dimensions[0], stats.dimensions[2]) : 1); return (f / E.r.pas) ** 2 > 1.6e6 ? ` Trop fin pour un téléphone à cette taille : choisis ${fr(Math.ceil(f / 12.6) / 100, 2)} mm ou plus.` : ''; }
  const [nx, ny] = grille(); if (nx * ny <= POINTS_MAXI * 1.05) return '';
  return ` Trop fin pour un téléphone à cette taille : choisis ${fr(Math.ceil(Math.sqrt(E.r.largeur * E.r.longueur / POINTS_MAXI) * 100) / 100, 2)} mm ou plus.`;
}
function remplir() {
  if (figurine()) { if (stats) { E.r.fig_taille = Math.floor(E.r.fig_taille * 0.985 * 220 / Math.max(...stats.dimensions)); rendre(); modifie(); } return; }
  const k = Math.min((220 - 2 * bord()) / E.r.largeur, (220 - 2 * bord() - saillie()) / E.r.longueur);
  if (k <= 0) { dire('Le cadre ou le socle est trop large pour le plateau.'); return; }
  E.r.largeur = Math.floor(E.r.largeur * k * 10 + 1e-6) / 10; E.r.longueur = Math.floor(E.r.longueur * k * 10 + 1e-6) / 10; rendre(); modifie();
}

/* ---------- réglages ---------- */
const QUALITES = [['0.5', 'Rapide (0,50 mm)'], ['0.3', 'Normal (0,30 mm)'], ['0.2', 'Fin (0,20 mm)'], ['0.12', 'Très fin (0,12 mm)'], ['0.08', 'Ultra-fin (0,08 mm)'], ['natif', 'Native (1 pixel = 1 point)'], ['libre', 'Personnalisée']];
const ONGLETS = () => figurine() ? [['type', 'Pièce'], ['decoupe', 'Découpe'], ['taille', 'Taille'], ['fichiers', 'Fichiers']] : [['type', 'Pièce'], ['retouches', 'Retouches'], ['taille', 'Taille'], ['contour', 'Contour'], ['fichiers', 'Fichiers']];
const TYPES = [['figurine', 'Figurine', 'découpée, en volume'], ['relief', 'Tableau', 'en relief ou gravé'], ['lithophanie', 'Lithophanie', 'photo à éclairer'], ['paliers', 'Couleurs', 'tableau en 2 à 4 couleurs']];
const BORNES = {};                               // clé -> [mini, maxi, pas, décimales]
const seg = (k, choix, nom) => `<div class="seg" role="group" aria-label="${nom}">${choix.map(([v, t]) => `<button data-seg="${k}" data-v="${v}" aria-pressed="${String(E.r[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const num = (k, nom, mini, maxi, pas, d = 2) => { BORNES[k] = [mini, maxi, pas, d]; return `<div class="ligne"><span id="n-${k}">${nom}</span>${champ(k, E.r[k], nom, d)}</div>`; };
const champ = (k, valeur, nom, d = 2) => `<span class="pas"><button data-pas="${k}" data-s="-1" aria-label="Diminuer : ${nom}">−</button><input id="v-${k}" data-num="${k}" inputmode="decimal" aria-label="${nom}" value="${fr(valeur, d)}"><small>mm</small><button data-pas="${k}" data-s="1" aria-label="Augmenter : ${nom}">+</button></span>`;
const cur = (k, nom, mini, maxi, unite = '') => `<label class="cur"><span>${nom}</span><output id="o-${k}">${fr(E.r[k], 2)}${unite}</output><input id="c-${k}" type="range" data-cur="${k}" data-u="${unite}" min="${mini}" max="${maxi}" step="0.01" value="${E.r[k]}"></label>`;
const bas = (k, nom, coche, off) => `<label class="bas"><span>${nom}</span><input type="checkbox" id="b-${k}" data-bas="${k}" ${coche ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`;

const PAGES = {
  type() {
    const r = E.r; let t = `<div class="types" role="group" aria-label="Type de pièce">${TYPES.map(([v, n, d]) => `<button data-seg="mode" data-v="${v}" aria-pressed="${r.mode === v}">${n}<small>${d}</small></button>`).join('')}</div>`;
    if (r.mode === 'figurine') return t + num('fig_taille', 'Taille (plus grand côté)', 10, 400, 5) + seg('fig_dos', [['arrondi', 'Dos arrondi'], ['plat', 'Dos plat']], 'Dos') + bas('fig_socle', 'Socle pour tenir debout', r.fig_socle) +
      cur('fig_volume', 'Épaisseur', 0.3, 1.3) + cur('fig_relief', 'Creux et bosses', 0, 1) + cur('fig_details', 'Petits détails', 0, 1.5, ' mm') +
      `<p>${r.fig_dos === 'plat' && !r.fig_socle ? "Elle s'imprime couchée sur le dos, sans support." : "Elle s'imprime debout : Flash Studio ajoutera les supports."} La photo ne montre pas l'arrière : il est lisse.</p>`;
    if (r.mode === 'relief') return t + seg('type_relief', [['bas_relief', 'Le clair ressort'], ['gravure', 'Le sombre est creusé']], 'Sens du relief') +
      num('base', r.type_relief === 'gravure' ? 'Épaisseur de la plaque' : 'Épaisseur de la base', 0.2, 200, 0.2) + num('relief', r.type_relief === 'gravure' ? 'Profondeur creusée' : 'Hauteur du relief', 0, 200, 0.2);
    if (r.mode === 'lithophanie') return t + num('ep_min', 'Épaisseur des blancs', 0.2, 50, 0.1) + num('ep_max', 'Épaisseur des noirs', 0.2, 50, 0.1) + "<p>L'aperçu imite la pièce éclairée par l'arrière. Utilise un filament blanc ou très clair.</p>";
    t += `<p>Touche une bobine pour indiquer la couleur chargée dans l'imprimante.</p><div class="bobines">${E.bobines.map((b, i) => `<button id="bobine-${i}" data-bobine="${i}" aria-expanded="${i === bobineOuverte}"><span class="disque" style="--c:${hex(b)}"></span>${i + 1} ${couleur(b)}</button>`).join('')}</div>`;
    if (bobineOuverte >= 0) t += `<div class="teintes" role="group" aria-label="Couleur de la bobine ${bobineOuverte + 1}">${Object.entries(TEINTES).map(([k, c]) => `<button data-teinte="${k}"><span class="disque" style="--c:${hex(c)}"></span>${k}</button>`).join('')}<label class="autre"><span class="disque"></span>autre<input type="color" data-autre value="${hex(E.bobines[bobineOuverte])}" aria-label="Autre couleur"></label></div>`;
    t += `<div class="seg" role="group" aria-label="Nombre de couleurs">${[2, 3, 4].map(n => `<button data-nombre="${n}" aria-pressed="${r.couches.length === n}">${n} couleurs</button>`).join('')}</div>`;
    t += '<div>' + r.couches.map((c, i) => {
      const p = plan?.length === r.couches.length ? plan[i] : null, teinte = palette?.length === r.couches.length ? hex(palette[c.rang]) : '#35585c'; BORNES['etage' + i] = [0.04, 50, 0.2, 2];
      return `<div class="etage"><b><i style="--c:${teinte}"></i>${i ? 'Étage ' + (i + 1) : 'Étage 1, le fond'}<small>${p ? `Z de ${fr(p.z_debut, 2)} à ${fr(p.z_fin, 2)} mm` : '&nbsp;'}</small></b>${champ('etage' + i, c.epaisseur, `Épaisseur de l'étage ${i + 1}`)}
        <div class="choix">${E.bobines.map((b, j) => `<button data-etage="${i}" data-b="${j}" aria-pressed="${c.bobine === j}" aria-label="Étage ${i + 1} : bobine ${j + 1}"><span class="disque" style="--c:${hex(b)}"></span></button>`).join('')}</div>
        <div class="fleches"><button data-monter="${i}" ${i === r.couches.length - 1 ? 'disabled' : ''} aria-label="Monter cette couleur">▲</button><button data-descendre="${i}" ${i ? '' : 'disabled'} aria-label="Descendre cette couleur">▼</button></div></div>`;
    }).reverse().join('') + '</div>';
    if (!E.auto) t += '<button data-auto>Choisir les bobines automatiquement</button>';
    return t + num('premiere_couche', 'Première couche', 0.04, 1, 0.01) + num('hauteur_couche', 'Hauteur de couche', 0.04, 1, 0.01) + cur('nettoyage', 'Effacer les petits îlots', 0, 5, ' mm') + '<p>Mets les mêmes hauteurs de couche dans le slicer.</p>';
  },
  decoupe: () => `<p>Le sujet gardé est entouré. Peins sur la photo avec le doigt pour corriger.</p><div class="seg" role="group" aria-label="Pinceau"><button data-pinceau="enlever" aria-pressed="${pinceau === 'enlever'}">Enlever</button><button data-pinceau="ajouter" aria-pressed="${pinceau === 'ajouter'}">Ajouter</button></div>` +
    `<label class="cur"><span>Taille du pinceau</span><output></output><input id="largeur-pinceau" type="range" min="0.01" max="0.2" step="0.005" value="${largeurPinceau}"></label>` +
    `<div class="deux"><button data-defaire ${traits.length ? '' : 'disabled'}>Annuler le trait</button><button data-effacer ${retouche ? '' : 'disabled'}>Tout effacer</button></div>` + (transparente ? '' : cur('decoupe', 'Étendue du sujet trouvé', 0, 1)),
  retouches: () => (transparente ? bas('fondNoir', "Fond noir derrière l'image", E.fondNoir) : '') + cur('luminosite', 'Luminosité', -1, 1) + cur('contraste', 'Contraste', 0, 3) + cur('gamma', 'Gamma', 0.2, 4) + cur('flou_mm', 'Flou (lissage)', 0, 5, ' mm') +
    bas('niveaux_auto', 'Étirer les niveaux', E.r.niveaux_auto, E.r.mode === 'paliers') + bas('inverser', 'Inverser (négatif)', E.r.inverser) + '<button data-raz>Remettre à zéro</button>',
  taille: () => (figurine() ? num('fig_taille', 'Taille (plus grand côté)', 10, 400, 5) : num('largeur', "Largeur de l'image", 1, 5000, 5) + num('longueur', "Longueur de l'image", 1, 5000, 5) + bas('proportions', 'Garder les proportions', E.proportions) +
    bas('debout', 'Pièce debout (plus de détails)', E.r.debout && E.r.mode !== 'paliers', E.r.mode === 'paliers')) + '<button data-remplir>Remplir le plateau 220 × 220</button>' +
    `<div class="ligne"><span>Qualité</span><select id="qualite" aria-label="Qualité">${QUALITES.filter(q => !figurine() || q[0] !== 'natif').map(([v, t]) => `<option value="${v}" ${(E.r.natif ? 'natif' : E.libre ? 'libre' : String(E.r.pas)) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` +
    (E.libre && !E.r.natif ? num('pas', 'Un point tous les', 0.02, 20, 0.01, 3) : '') + '<p id="info-finesse"></p>',
  contour() {
    const r = E.r; let t = bas('cadre', 'Cadre de maintien', r.cadre);
    if (r.cadre) t += num('cadre_largeur', 'Largeur du cadre', 0.4, 100, 0.5) + num('cadre_hauteur', 'Hauteur du cadre', 0.2, 200, 0.2);
    t += seg('finition', [['sans', 'Sans'], ['socle', 'Socle plat'], ['anneau', 'Porte-clés']], 'Finition');
    if (r.finition === 'socle') t += num('socle_debord', 'Débord du socle', 0.4, 100, 0.5) + num('socle_epaisseur', 'Épaisseur du socle', 0.2, 100, 0.2);
    if (r.finition === 'anneau') t += seg('anneau_position', [[0, 'À gauche'], [0.5, 'Au centre'], [1, 'À droite']], "Position de l'anneau") + num('anneau_trou', 'Diamètre du trou', 1, 50, 0.5) + num('anneau_paroi', 'Largeur de la paroi', 0.8, 30, 0.5) + num('anneau_epaisseur', "Épaisseur de l'anneau", 0.4, 50, 0.2);
    return t;
  },
  fichiers() {
    const s = stats, e = s && !s.final ? '≈ ' : ''; let t = `<label class="ligne"><span>Nom du fichier</span><input class="texte" id="nom" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" ${occupe === 'final' ? 'disabled' : ''} value="${html(nomFichier())}"></label>` + bas('stl', 'STL, pour le slicer', E.veut.stl) + bas('obj', 'OBJ', E.veut.obj) + (E.veut.obj ? bas('couleurs', "Couleurs dans l'OBJ", E.veut.couleurs) : '') + bas('txt', 'Fiche des réglages et des couleurs', E.veut.txt);
    if (s) t += '<dl>' + [['Dimensions', s.dimensions.map(d => fr(d, 2)).join(' × ') + ' mm'], ...(figurine() && !s.final ? [] : [['Sommets', e + fr(s.sommets)], ['Triangles', e + fr(s.triangles)], ['Taille du STL', e + poids(84 + 50 * s.triangles)]]),
      ...(s.leger ? [['Poids de PLA, rempli à 15 %', '≈ ' + fr(s.leger) + ' g']] : []),
      ['Volume', e + fr(s.volume, 2) + ' cm³'], ['Poids de PLA, pièce pleine', e + fr(s.poids, 1) + ' g'],
      ...s.volumes.map((v, i) => [`Bobine ${E.r.couches[i]?.bobine + 1}`, e + fr(v * 1.24, 1) + ' g'])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + '</dl>';
    if (s && s.triangles > 3e6 && E.r.mode !== 'paliers') t += '<p>Fichier très lourd : le calcul peut manquer de mémoire sur un téléphone.</p>';
    return t;
  }
};
const TEINTES = { noir: [20, 20, 22], blanc: [245, 245, 245], gris: [140, 140, 140], rouge: [215, 35, 35], orange: [245, 130, 30], jaune: [250, 215, 40], vert: [40, 165, 70], bleu: [30, 85, 205], 'bleu ciel': [110, 185, 240], violet: [120, 60, 170], rose: [245, 130, 175], marron: [115, 70, 40], beige: [225, 200, 165] };
const couleur = b => Object.keys(TEINTES).reduce((m, k) => { const d = TEINTES[k].reduce((s, x, i) => s + (x - b[i]) ** 2, 0); return d < m[1] ? [k, d] : m; }, ['', Infinity])[0];

function rendre() {
  const a = document.activeElement, actif = a?.id, haut = $('panneau').scrollTop, tape = actif && actif === saisie ? [a.value, a.selectionStart] : null;
  if (!ONGLETS().some(o => o[0] === E.onglet)) E.onglet = 'type';
  $('onglets').innerHTML = ONGLETS().map(([k, t]) => `<button role="tab" id="t-${k}" data-onglet="${k}" aria-selected="${E.onglet === k}" aria-controls="panneau">${t}</button>`).join('');
  saisie = ''; $('panneau').innerHTML = PAGES[E.onglet](); $('panneau').scrollTop = haut;
  const n = actif && $(actif); if (n) n.focus({ preventScroll: true });
  if (n && tape) { n.value = tape[0]; n.setSelectionRange(tape[1], tape[1]); saisie = actif; }   // une saisie en cours n'est jamais effacée
  infoFinesse();
}
function poser(k, v) {                           // valeur numérique, avec bornes
  const [mini, maxi, , d] = BORNES[k]; v = Math.min(maxi, Math.max(mini, Math.round(v * 10 ** d) / 10 ** d));
  if (k.startsWith('etage')) E.r.couches[+k.slice(5)].epaisseur = v; else E.r[k] = v;
  if (k === 'largeur' || k === 'longueur') { proportionner(k); for (const q of ['largeur', 'longueur']) $('v-' + q).value = fr(E.r[q], 2); } else $('v-' + k).value = fr(v, d);
  modifie();
}
const lire = k => k.startsWith('etage') ? E.r.couches[+k.slice(5)].epaisseur : E.r[k];

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.onglet) { const v = d.onglet === 'decoupe' ? 'apres' : E.onglet === 'decoupe' ? '3d' : vue; E.onglet = d.onglet; if (v !== vue) montrerVue(v); $('panneau').scrollTop = 0; rendre(); memoriser(); }
  else if (d.seg) { E.r[d.seg] = d.seg === 'anneau_position' ? +d.v : d.v; if (d.seg === 'mode') { analyse?.arreter(); if (d.v !== 'figurine') finAffinage(); E.veut.txt = d.v === 'paliers'; stats = null; recadrer = tourner = true; if (exemple) montrerExemple(); } rendre(); modifie(); }
  else if (d.pinceau) { pinceau = d.pinceau; rendre(); }
  else if ('defaire' in d) { const t = traits.pop(); if (retouche) retouche.d = t; if (!t) retouche = null; envoyerRetouche(); rendre(); }
  else if ('effacer' in d) { traits.push(retouche.d); retouche = null; envoyerRetouche(); rendre(); }
  else if (d.pas) poser(d.pas, lire(d.pas) + d.s * BORNES[d.pas][2]);
  else if (d.nombre) { const n = +d.nombre; E.r.couches = COUCHES.slice(0, n).map((c, i) => ({ ...c, epaisseur: E.r.couches[i]?.epaisseur ?? c.epaisseur })); E.auto = true; palette = plan = null; rendre(); modifie(); }
  else if (d.etage) { E.auto = false; E.r.couches[+d.etage].bobine = +d.b; rendre(); modifie(); }
  else if (d.monter || d.descendre) {            // les couleurs s'échangent, les épaisseurs restent à leur étage
    const i = +(d.monter ?? d.descendre), j = d.monter ? i + 1 : i - 1, c = E.r.couches, a = c[i], z = c[j];
    c[i] = { ...z, epaisseur: a.epaisseur }; c[j] = { ...a, epaisseur: z.epaisseur }; rendre(); modifie();
  }
  else if ('auto' in d) { E.auto = true; rendre(); modifie(); }
  else if ('raz' in d) { for (const k of ['luminosite', 'contraste', 'gamma', 'flou_mm', 'niveaux_auto', 'inverser']) E.r[k] = INITIAL[k]; rendre(); modifie(); }
  else if ('remplir' in d || b.id === 'reduire') remplir();
  else if (d.vue) montrerVue(d.vue);
  else if (d.angle) cadrer(ANGLES[d.angle === 'biais' && figurine() ? 'figurine' : d.angle]);
  else if (d.bobine) { bobineOuverte = bobineOuverte === +d.bobine ? -1 : +d.bobine; rendre(); document.querySelector('.teintes')?.scrollIntoView({ block: 'nearest' }); }
  else if (d.teinte) { E.bobines[bobineOuverte] = [...TEINTES[d.teinte]]; bobineOuverte = -1; rendre(); modifie(); }
  else if (b.id === 'partager') window.Telephone.partager();
  else if (b.id === 'action') pret ? enregistrer() : creer();
  else if (b.id === 'annuler') { demarrerMoteur(); dire('Annulé.'); montrerAction(); }
});
$('panneau').addEventListener('input', ev => {
  const x = ev.target, d = x.dataset;
  if (x.id === 'largeur-pinceau') largeurPinceau = +x.value;
  if (d.num || x.id === 'nom') saisie = x.id;
  if (x.id === 'nom') {                          // un STL seul se renomme ; un zip contient le nom, il faut le refaire
    nomChoisi = propre(x.value); garde = '';
    if (pret) pret = pret.contenu.length === 1 && pret.nom.endsWith('.stl') ? { ...pret, nom: nomFichier() + '.stl' } : null;
    montrerAction();
  }
  if (!d.cur) return;
  E.r[d.cur] = +ev.target.value; $('o-' + d.cur).textContent = fr(E.r[d.cur], 2) + d.u; modifie();
});
$('panneau').addEventListener('change', ev => {
  const x = ev.target, d = x.dataset; saisie = '';
  if (x.id === 'nom') x.value = nomFichier();
  else if (d.num) { const v = parseFloat(x.value.replace(/\s/g, '').replace(',', '.')); Number.isFinite(v) ? poser(d.num, v) : x.value = fr(lire(d.num), BORNES[d.num][3]); }
  else if (d.bas) {
    const k = d.bas;
    if (k === 'fondNoir') { E.fondNoir = x.checked; dire(''); peindre(); dessiner2D(); rendre(); modifie(); return; }
    if (k in E.veut) { E.veut[k] = x.checked; pret = null; garde = ''; memoriser(); montrerAction(); rendre(); return; }
    if (k === 'proportions') { E.proportions = x.checked; proportionner('largeur'); } else E.r[k] = x.checked;
    rendre(); modifie();
  }
  else if ('autre' in d) { const n = parseInt(x.value.slice(1), 16); E.bobines[bobineOuverte] = [n >> 16, (n >> 8) & 255, n & 255]; rendre(); modifie(); }
  else if (x.id === 'qualite') { E.r.natif = x.value === 'natif'; E.libre = x.value === 'libre'; if (!E.r.natif && !E.libre) E.r.pas = +x.value; rendre(); modifie(); }
});
// Une case réaffichée pendant la saisie n'envoie plus « change » d'elle-même en la quittant.
$('panneau').addEventListener('focusout', ev => { if (saisie && ev.target.id === saisie) ev.target.dispatchEvent(new Event('change', { bubbles: true })); });
$('panneau').addEventListener('keydown', ev => { if (ev.key === 'Enter' && /^(nom|v-)/.test(ev.target.id)) ev.target.blur(); });
$('onglets').addEventListener('keydown', ev => {
  const s = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!s) return;
  const o = ONGLETS(), i = (o.findIndex(x => x[0] === E.onglet) + s + o.length) % o.length; $('t-' + o[i][0]).click(); $('t-' + o[i][0]).focus();
});
$('fichier').addEventListener('click', () => { if (figurine()) preparerModeles().catch(() => { /* on réessaiera avec la photo */ }); });
$('fichier').addEventListener('change', ev => { ouvrir(ev.target.files[0]); ev.target.value = ''; });
addEventListener('dragover', ev => ev.preventDefault());
addEventListener('drop', ev => { ev.preventDefault(); ouvrir(ev.dataTransfer.files[0]); });

/* ---------- fichiers ---------- */
const propre = t => t.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\.(stl|obj|zip|txt|mtl)$/i, '').replace(/^[.\s]+|[.\s]+$/g, '');
const nomFichier = () => nomChoisi || nom + { figurine: '_figurine', relief: '_relief', lithophanie: '_litho', paliers: '_couleurs' }[E.r.mode];
const poids = n => n < 1e6 ? fr(Math.max(1, n / 1e3)) + '\u00a0Ko' : fr(n / 1e6, 1) + '\u00a0Mo';
const dire = t => { $('message').textContent = t; };
function montrerAction() {
  const b = $('action'), rien = !E.veut.stl && !E.veut.obj && !E.veut.txt, calcul = occupe === 'final';
  b.classList.toggle('pret', !!pret); b.disabled = calcul || rien || ecrit || !!analyse; $('annuler').hidden = !calcul; $('partager').hidden = !garde || calcul; if ($('nom')) $('nom').disabled = calcul || ecrit; if (!calcul) b.firstChild.style.width = 0;
  b.lastChild.textContent = calcul ? 'Calcul en cours…' : pret ? `Télécharger ${pret.nom} (${poids(pret.blob.size)})` : 'Créer le fichier 3D';
}
function creer() {
  if (!photo) return;
  const trop = tropFin(); if (trop) { dire(trop.trim()); return; }
  if (affinage && figurine()) { affinage.ensuite = true; dire('Les derniers détails arrivent…'); if (!occupe) lancerApercu(); return; }
  garde = ''; if (occupe) { moteur.terminate(); demarrerMoteur(); }        // un aperçu en cours ne fait pas attendre
  fermerModeles(); clearTimeout(minuterie); minuterie = 0; refaire = false; occupe = 'final'; montrerAction();
  moteur.postMessage({ type: 'final', rev, r: E.r, auto: E.auto, bobines: E.bobines, veut: E.veut, nom: nomFichier() });
}
async function enregistrer() {
  const { nom: filename, blob: data } = pret;
  if (window.Telephone) { await ecrireTelephone(filename, data); return; }
  if (window.claude?.use) {                      // page ouverte dans Claude : l'enregistrement passe par l'application
    const d = await window.claude.use('downloads');
    if (!d) { dire("L'enregistrement n'est pas disponible ici. Ouvre cette page dans ton navigateur."); return; }
    try { await d.save({ filename, data }); dire(`${filename} est dans tes téléchargements.`); }
    catch (e) {
      dire({ declined: 'Enregistrement annulé.', rate_limited: 'Une demande est déjà ouverte : réessaie dans un instant.', too_large: 'Fichier trop lourd pour cette application : choisis une qualité moins fine.',
        host_unavailable: 'Cette application ne peut pas enregistrer de fichier. Ouvre la page dans ton navigateur.' }[e?.code] || "L'enregistrement n'a pas marché. Ouvre la page dans ton navigateur.");
    }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); dire(`${filename} est dans tes téléchargements.`);
}
async function ecrireTelephone(fichier, data) {  // application Android : le fichier est passé par morceaux à Java (MainActivity)
  const t = window.Telephone, base64 = b => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1)); l.onerror = () => non(l.error); l.readAsDataURL(b); });
  ecrit = true; montrerAction(); dire('Enregistrement…'); let vrai = '';
  try {
    let ok = t.ouvrir(fichier);
    for (let p = 0; ok && p < data.size; p += 1572864) { ok = t.ecrire(await base64(data.slice(p, p + 1572864))); $('action').firstChild.style.width = Math.min(100, 100 * p / data.size) + '%'; }
    vrai = t.fermer(ok);
  } catch (e) { t.fermer(false); }
  ecrit = false; garde = vrai; montrerAction();
  dire(vrai ? `${vrai} est dans le dossier Téléchargements.` : "L'enregistrement n'a pas marché. Vérifie qu'il reste de la place sur le téléphone.");
}
function montrerStats() {
  const s = stats; if (!s) return;
  $('mesures').textContent = `${s.dimensions.map(d => fr(d, d % 1 > 0.04 && d % 1 < 0.96 ? 1 : 0)).join(' × ')} mm, ${s.leger ? '≈ ' : ''}${fr(s.leger || s.poids, 0)} g`;
  $('alerte').hidden = !s.trop.length; $('alerte').firstChild.textContent = `Trop grand pour l'AD5X : ${s.trop.join(', ')}`;
}

/* ---------- vues ---------- */
function montrerVue(v) { vue = v; for (const x of $('vues').children) x.setAttribute('aria-pressed', x.dataset.vue === v); dessiner2D(); }
function dessiner2D() {
  const c = $('c2d'), plat = vue !== '3d'; c.hidden = !plat; $('c3d').hidden = plat; $('angles').hidden = plat;
  if (!plat) { dessiner(); return; }
  if (vue === 'avant' && photo) { const k = Math.min(1, 900 / Math.max(photo.width, photo.height)); c.width = photo.width * k; c.height = photo.height * k; c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height); }
  else if (apres) { c.width = apres.w; c.height = apres.h; c.getContext('2d').putImageData(new ImageData(apres.d, apres.w, apres.h), 0, 0); }
}
const ANGLES = { biais: [-90, -260, 230], figurine: [-90, -260, 70], dessus: [0, -0.001, 1], face: [0, -1, 0.05] };
let rendu = null, ciel, soleil, camera, controles, scene, piece = null, boite, rayon = 0;
try {
  rendu = new THREE.WebGLRenderer({ canvas: $('c3d'), antialias: true }); rendu.setPixelRatio(Math.min(2, devicePixelRatio)); rendu.setClearColor(0x0a1f22);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, 2, 4000); camera.up.set(0, 0, 1); camera.position.set(...ANGLES.biais);
  ciel = new THREE.HemisphereLight(0xffffff, 0x8899a0, 0.62); scene.add(ciel); soleil = new THREE.DirectionalLight(0xffffff, 0.55); soleil.position.set(-0.5, 0.6, 0.9); camera.add(soleil); scene.add(camera);
  const plateau = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x17393e })); plateau.position.z = -0.4; scene.add(plateau);
  const traits = []; for (let i = -110; i <= 110; i += 10) traits.push(i, -110, -0.2, i, 110, -0.2, -110, i, -0.2, 110, i, -0.2);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(traits, 3)), new THREE.LineBasicMaterial({ color: 0x34626a })));
  boite = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(220, 220, 220)), new THREE.LineBasicMaterial({ color: 0x4f7f86 })); boite.position.z = 110; scene.add(boite);
  controles = new THREE.OrbitControls(camera, $('c3d')); controles.addEventListener('change', () => dessiner()); controles.minDistance = 15; controles.maxDistance = 1600;
  new ResizeObserver(() => { const s = $('scene'); rendu.setSize(s.clientWidth, s.clientHeight, false); camera.aspect = s.clientWidth / Math.max(1, s.clientHeight); camera.setViewOffset(s.clientWidth, s.clientHeight, 0, 14, s.clientWidth, s.clientHeight); dessiner(); }).observe($('scene'));
} catch (e) { rendu = null; dire("La vue 3D n'est pas disponible sur ce navigateur ; les fichiers peuvent quand même être créés."); }
const lumineux = new THREE.MeshBasicMaterial({ vertexColors: true }), mat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 8, specular: 0x222222 });      // gardés : les recréer recompilerait le rendu
let demande = 0;
function dessiner() { if (rendu && !demande) demande = requestAnimationFrame(() => { demande = 0; rendu.render(scene, camera); }); }
function montrerPiece(v) {
  if (!rendu) return;
  if (piece) { scene.remove(piece); piece.geometry.dispose(); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(v.v, 3)).setAttribute('color', new THREE.BufferAttribute(v.c, 3, true));
  if (v.f) g.setIndex(new THREE.BufferAttribute(v.f, 1));
  piece = new THREE.Mesh(g, v.lumineux ? lumineux : mat);
  ciel.intensity = figurine() ? 0.4 : 0.62; soleil.intensity = figurine() ? 0.68 : 0.55;      // lumière plus rasante : le modelé se voit mieux
  scene.add(piece); boite.material.color.set(stats.trop.length ? 0xff7a66 : 0x4f7f86);
  g.computeBoundingSphere(); const s = g.boundingSphere;
  if (recadrer || Math.abs(s.radius / rayon - 1) > 0.3 || s.center.distanceTo(controles.target) > 0.3 * s.radius) { const neuf = tourner; recadrer = tourner = false; cadrer(neuf ? ANGLES[figurine() ? 'figurine' : 'biais'] : undefined); }
  dessiner();
}
function cadrer(angle) {                          // sans angle, celui choisi au doigt est gardé
  if (!piece) return;
  const s = piece.geometry.boundingSphere, sens = (angle ? new THREE.Vector3(...angle) : camera.position.clone().sub(controles.target)).normalize(), t = Math.tan(camera.fov * Math.PI / 360), h = Math.atan(t * camera.aspect), v = Math.atan(t * (1 - 84 / Math.max(168, $('scene').clientHeight)));   // place laissée aux textes et aux boutons
  rayon = s.radius; controles.target.copy(s.center); camera.position.copy(s.center).addScaledVector(sens, s.radius * 0.98 / Math.sin(Math.min(v, h))); controles.update(); dessiner();
}

/* ---------- départ ---------- */
const partir = d => {
  let enregistre = null; try { enregistre = JSON.parse(localStorage.getItem('image3d-ad5x')); } catch (e) { /* rien d'enregistré */ }
  if (enregistre?.r && !('fig_taille' in enregistre.r)) enregistre.r.mode = 'figurine';      // réglages d'avant la figurine
  reprendre(enregistre); reprendre(d); demarrerMoteur(); if (E.onglet === 'decoupe') E.onglet = 'type'; rendre(); montrerAction(); montrerExemple();
};
window.claude?.hot?.ready ? window.claude.hot.ready(partir) : partir(window.claude?.hot?.data);
}
