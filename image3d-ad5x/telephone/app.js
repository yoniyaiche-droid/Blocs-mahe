'use strict';
{
const $ = id => document.getElementById(id), copie = o => JSON.parse(JSON.stringify(o));
const fr = (n, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const hex = c => '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
const html = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- état ---------- */
const COUCHES = [0.8, 0.6, 0.6, 0.6].map((epaisseur, i) => ({ rang: i, bobine: i, epaisseur }));
const E = {
  r: { mode: 'relief', luminosite: 0, contraste: 1, gamma: 1, flou_mm: 0.2, niveaux_auto: true, inverser: false,
    largeur: 100, longueur: 75, pas: 0.2, natif: false, debout: false, type_relief: 'bas_relief', base: 1.6, relief: 2.4, ep_min: 0.8, ep_max: 3.2,
    premiere_couche: 0.2, hauteur_couche: 0.2, nettoyage: 0.6, couches: copie(COUCHES),
    cadre: false, cadre_largeur: 3, cadre_hauteur: 4, finition: 'sans', socle_debord: 5, socle_epaisseur: 1.2,
    anneau_trou: 5, anneau_paroi: 3, anneau_epaisseur: 2, anneau_position: 0.5 },
  bobines: [[30, 85, 205], [40, 165, 70], [215, 35, 35], [20, 20, 22]],   // bleu, vert, rouge, noir
  auto: true, proportions: true, veut: { stl: true, obj: false, couleurs: true, txt: false }, onglet: 'type'
};
const INITIAL = copie(E.r);
const reprendre = d => {                         // ne garde que des valeurs du même type que celles d'origine
  if (!d || typeof d !== 'object') return;
  const fusion = (a, b) => { for (const k in a) if (b && typeof b[k] === typeof a[k] && Array.isArray(b[k]) === Array.isArray(a[k])) { if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) fusion(a[k], b[k]); else a[k] = copie(b[k]); } };
  fusion(E, d);
};
const memoriser = () => { try { localStorage.setItem('image3d-ad5x', JSON.stringify(E)); } catch (e) { /* stockage refusé : tant pis */ } window.claude?.hot?.snapshot?.(() => copie(E)); };

let photo = null, nom = 'exemple', exemple = true, rev = 0, palette = null, plan = null, stats = null, apres = null, vue = '3d', pret = null, occupe = '', refaire = false, recadrer = true, minuterie = 0;

/* ---------- moteur (Web Worker) ---------- */
const texte = id => $(id).textContent, octets = Uint8Array.from(atob(texte('wasm').trim()), c => c.charCodeAt(0));
const adresse = URL.createObjectURL(new Blob([texte('code-moteur')], { type: 'text/javascript' }));
let moteur;
function demarrerMoteur() {
  moteur?.terminate(); moteur = new Worker(adresse); occupe = '';
  moteur.onmessage = ({ data: d }) => recevoir(d);
  moteur.onerror = e => { e.preventDefault(); recevoir({ type: 'erreur', origine: occupe, texte: 'Le calcul a échoué (' + (e.message || 'erreur du navigateur') + ').' }); };
  moteur.postMessage({ type: 'moteur', wasm: octets });
  if (photo) envoyerPhoto();
}
function envoyerPhoto() {
  const d = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, photo.width, photo.height).data;
  moteur.postMessage({ type: 'image', w: photo.width, h: photo.height, d: d.buffer }, [d.buffer]);
}
function modifie() {
  rev++; pret = null; memoriser(); montrerAction(); clearTimeout(minuterie); minuterie = setTimeout(lancerApercu, 110);
}
function lancerApercu() {
  if (!photo) return;
  if (occupe) { refaire = true; return; }
  occupe = 'apercu'; $('attente').textContent = 'Calcul…';
  moteur.postMessage({ type: 'apercu', rev, r: E.r, auto: E.auto, bobines: E.bobines });
}
function recevoir(d) {
  if (d.type === 'progres') { $('action').firstChild.style.width = d.fraction * 100 + '%'; dire(d.texte); return; }
  occupe = '';
  if (d.type === 'apercu') {
    apres = d.apres; stats = d.stats; montrerPiece(d.vue);
    if (d.rev === rev && d.palette) { palette = d.palette; plan = d.plan; E.r.couches = d.couches; memoriser(); if (E.onglet === 'type') rendre(); }
    if (E.onglet === 'fichiers') rendre();
    montrerStats(); dessiner2D(); $('attente').textContent = exemple ? "Image d'exemple" : '';
  } else if (d.type === 'final') {
    if (d.rev === rev) { pret = d; stats = d.stats; montrerStats(); dire(d.stats.etanche ? 'Modèle étanche, prêt pour le slicer.' : 'Attention : des trous subsistent, le slicer devra réparer.'); if (E.onglet === 'fichiers') rendre(); }
  } else { $('attente').textContent = ''; dire(d.texte); }
  montrerAction();
  if (refaire) { refaire = false; lancerApercu(); }
}

/* ---------- photo ---------- */
function adopter(image, l, h) {
  const k = Math.min(1, Math.sqrt(12e6 / (l * h))), c = document.createElement('canvas');      // 12 Mpx : au-delà, les téléphones manquent de mémoire
  c.width = Math.max(2, Math.round(l * k)); c.height = Math.max(2, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height);
  photo = c; palette = plan = null; recadrer = true; envoyerPhoto(); proportionner('largeur');
  if (E.r.largeur + 2 * bord() > 220 || E.r.longueur + 2 * bord() + saillie() > 220) remplir(); else modifie();
  rendre();
}
async function ouvrir(f) {
  if (!f) return;
  dire('Ouverture de la photo…');
  const url = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = url; await i.decode();
    nom = f.name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60) || 'photo'; exemple = false; dire(''); adopter(i, i.naturalWidth, i.naturalHeight);
  } catch (e) { dire("Ce téléphone ne sait pas lire cette image. Essaie un fichier JPG ou PNG."); }
  URL.revokeObjectURL(url);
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

/* ---------- taille ---------- */
const bord = () => (E.r.cadre ? E.r.cadre_largeur : 0) + (E.r.finition === 'socle' ? E.r.socle_debord : 0);
const saillie = () => E.r.finition === 'anneau' ? E.r.anneau_trou + 1 + E.r.anneau_paroi : 0;
function proportionner(depuis) {
  if (!photo || !E.proportions) return;
  const q = photo.height / photo.width, a = v => Math.round(v * 100) / 100;
  if (depuis === 'largeur') E.r.longueur = a(E.r.largeur * q); else E.r.largeur = a(E.r.longueur / q);
}
function remplir() {
  const k = Math.min((220 - 2 * bord()) / E.r.largeur, (220 - 2 * bord() - saillie()) / E.r.longueur);
  if (k <= 0) { dire('Le cadre ou le socle est trop large pour le plateau.'); return; }
  E.r.largeur = Math.floor(E.r.largeur * k * 10 + 1e-6) / 10; E.r.longueur = Math.floor(E.r.longueur * k * 10 + 1e-6) / 10; rendre(); modifie();
}

/* ---------- réglages ---------- */
const QUALITES = [['0.5', 'Rapide (0,50 mm)'], ['0.3', 'Normal (0,30 mm)'], ['0.2', 'Fin (0,20 mm)'], ['0.12', 'Très fin (0,12 mm)'], ['0.08', 'Ultra-fin (0,08 mm)'], ['natif', 'Native (1 pixel = 1 point)']];
const ONGLETS = [['type', 'Pièce'], ['retouches', 'Retouches'], ['taille', 'Taille'], ['contour', 'Contour'], ['fichiers', 'Fichiers']];
const BORNES = {};                               // clé -> [mini, maxi, pas, décimales]
const seg = (k, choix, nom) => `<div class="seg" role="group" aria-label="${nom}">${choix.map(([v, t]) => `<button data-seg="${k}" data-v="${v}" aria-pressed="${String(E.r[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const num = (k, nom, mini, maxi, pas, valeur = E.r[k]) => { BORNES[k] = [mini, maxi, pas, 2]; return `<div class="ligne"><span id="n-${k}">${nom}</span>${champ(k, valeur, nom)}</div>`; };
const champ = (k, valeur, nom) => `<span class="pas"><button data-pas="${k}" data-s="-1" aria-label="Diminuer : ${nom}">−</button><input id="v-${k}" data-num="${k}" inputmode="decimal" aria-label="${nom}" value="${fr(valeur, 2)}"><small>mm</small><button data-pas="${k}" data-s="1" aria-label="Augmenter : ${nom}">+</button></span>`;
const cur = (k, nom, mini, maxi, unite = '') => `<label class="cur"><span>${nom}</span><output id="o-${k}">${fr(E.r[k], 2)}${unite}</output><input id="c-${k}" type="range" data-cur="${k}" data-u="${unite}" min="${mini}" max="${maxi}" step="0.01" value="${E.r[k]}"></label>`;
const bas = (k, nom, coche, off) => `<label class="bas"><span>${nom}</span><input type="checkbox" id="b-${k}" data-bas="${k}" ${coche ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`;

const PAGES = {
  type() {
    const r = E.r; let t = seg('mode', [['relief', 'Relief'], ['lithophanie', 'Lithophanie'], ['paliers', 'Couleurs']], 'Type de pièce');
    if (r.mode === 'relief') return t + seg('type_relief', [['bas_relief', 'Le clair ressort'], ['gravure', 'Le sombre est creusé']], 'Sens du relief') +
      num('base', r.type_relief === 'gravure' ? 'Épaisseur de la plaque' : 'Épaisseur de la base', 0.2, 200, 0.2) + num('relief', r.type_relief === 'gravure' ? 'Profondeur creusée' : 'Hauteur du relief', 0, 200, 0.2);
    if (r.mode === 'lithophanie') return t + num('ep_min', 'Épaisseur des blancs', 0.2, 50, 0.1) + num('ep_max', 'Épaisseur des noirs', 0.2, 50, 0.1) + "<p>L'aperçu imite la pièce éclairée par l'arrière. Utilise un filament blanc ou très clair.</p>";
    t += `<p>Touche une bobine pour indiquer la couleur chargée dans l'imprimante.</p><div class="bobines">${E.bobines.map((b, i) => `<label><span class="disque" style="--c:${hex(b)}"></span>${i + 1} ${couleur(b)}<input type="color" data-bobine="${i}" value="${hex(b)}" aria-label="Couleur de la bobine ${i + 1}"></label>`).join('')}</div>`;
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
  retouches: () => cur('luminosite', 'Luminosité', -1, 1) + cur('contraste', 'Contraste', 0, 3) + cur('gamma', 'Gamma', 0.2, 4) + cur('flou_mm', 'Flou (lissage)', 0, 5, ' mm') +
    bas('niveaux_auto', 'Étirer les niveaux', E.r.niveaux_auto, E.r.mode === 'paliers') + bas('inverser', 'Inverser (négatif)', E.r.inverser) + '<button data-raz>Remettre à zéro</button>',
  taille: () => num('largeur', "Largeur de l'image", 1, 5000, 5) + num('longueur', "Longueur de l'image", 1, 5000, 5) + bas('proportions', 'Garder les proportions', E.proportions) +
    bas('debout', 'Pièce debout (plus de détails)', E.r.debout && E.r.mode !== 'paliers', E.r.mode === 'paliers') + '<button data-remplir>Remplir le plateau 220 × 220</button>' +
    `<div class="ligne"><span>Qualité</span><select id="qualite" aria-label="Qualité">${QUALITES.map(([v, t]) => `<option value="${v}" ${(E.r.natif ? 'natif' : String(E.r.pas)) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`,
  contour() {
    const r = E.r; let t = bas('cadre', 'Cadre de maintien', r.cadre);
    if (r.cadre) t += num('cadre_largeur', 'Largeur du cadre', 0.4, 100, 0.5) + num('cadre_hauteur', 'Hauteur du cadre', 0.2, 200, 0.2);
    t += seg('finition', [['sans', 'Sans'], ['socle', 'Socle plat'], ['anneau', 'Porte-clés']], 'Finition');
    if (r.finition === 'socle') t += num('socle_debord', 'Débord du socle', 0.4, 100, 0.5) + num('socle_epaisseur', 'Épaisseur du socle', 0.2, 100, 0.2);
    if (r.finition === 'anneau') t += seg('anneau_position', [[0, 'À gauche'], [0.5, 'Au centre'], [1, 'À droite']], "Position de l'anneau") + num('anneau_trou', 'Diamètre du trou', 1, 50, 0.5) + num('anneau_paroi', 'Largeur de la paroi', 0.8, 30, 0.5) + num('anneau_epaisseur', "Épaisseur de l'anneau", 0.4, 50, 0.2);
    return t;
  },
  fichiers() {
    const s = stats, e = s && !s.final ? '≈ ' : ''; let t = bas('stl', 'STL, pour le slicer', E.veut.stl) + bas('obj', 'OBJ', E.veut.obj) + (E.veut.obj ? bas('couleurs', "Couleurs dans l'OBJ", E.veut.couleurs) : '') + bas('txt', 'Fiche des réglages et des couleurs', E.veut.txt);
    if (s) t += '<dl>' + [['Dimensions', s.dimensions.map(d => fr(d, 2)).join(' × ') + ' mm'], ['Sommets', e + fr(s.sommets)], ['Triangles', e + fr(s.triangles)], ['Taille du STL', e + poids(84 + 50 * s.triangles)],
      ['Volume', e + fr(s.volume, 2) + ' cm³'], ['Poids de PLA, pièce pleine', e + fr(s.poids, 1) + ' g'],
      ...s.volumes.map((v, i) => [`Bobine ${E.r.couches[i]?.bobine + 1}`, e + fr(v * 1.24, 1) + ' g'])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + '</dl>';
    if (s && s.triangles > 3e6 && E.r.mode !== 'paliers') t += '<p>Fichier très lourd : le calcul peut manquer de mémoire sur un téléphone.</p>';
    return t;
  }
};
const TEINTES = { noir: [20, 20, 22], blanc: [245, 245, 245], gris: [140, 140, 140], rouge: [215, 35, 35], orange: [245, 130, 30], jaune: [250, 215, 40], vert: [40, 165, 70], bleu: [30, 85, 205], 'bleu ciel': [110, 185, 240], violet: [120, 60, 170], rose: [245, 130, 175], marron: [115, 70, 40], beige: [225, 200, 165] };
const couleur = b => Object.keys(TEINTES).reduce((m, k) => { const d = TEINTES[k].reduce((s, x, i) => s + (x - b[i]) ** 2, 0); return d < m[1] ? [k, d] : m; }, ['', Infinity])[0];

function rendre() {
  const actif = document.activeElement?.id, haut = $('panneau').scrollTop;
  $('onglets').innerHTML = ONGLETS.map(([k, t]) => `<button role="tab" id="t-${k}" data-onglet="${k}" aria-selected="${E.onglet === k}" aria-controls="panneau">${t}</button>`).join('');
  $('panneau').innerHTML = PAGES[E.onglet](); $('panneau').scrollTop = haut;
  if (actif) $(actif)?.focus({ preventScroll: true });
}
function poser(k, v) {                           // valeur numérique, avec bornes
  const [mini, maxi, , d] = BORNES[k]; v = Math.min(maxi, Math.max(mini, Math.round(v * 10 ** d) / 10 ** d));
  if (k.startsWith('etage')) E.r.couches[+k.slice(5)].epaisseur = v; else E.r[k] = v;
  if (k === 'largeur' || k === 'longueur') { proportionner(k); for (const q of ['largeur', 'longueur']) $('v-' + q).value = fr(E.r[q], 2); } else $('v-' + k).value = fr(v, 2);
  modifie();
}
const lire = k => k.startsWith('etage') ? E.r.couches[+k.slice(5)].epaisseur : E.r[k];

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.onglet) { E.onglet = d.onglet; $('panneau').scrollTop = 0; rendre(); memoriser(); }
  else if (d.seg) { E.r[d.seg] = d.seg === 'anneau_position' ? +d.v : d.v; if (d.seg === 'mode') E.veut.txt = d.v === 'paliers'; rendre(); modifie(); }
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
  else if (d.vue) { vue = d.vue; for (const x of $('vues').children) x.setAttribute('aria-pressed', x === b); dessiner2D(); }
  else if (b.id === 'centrer') cadrer();
  else if (b.id === 'action') pret ? enregistrer() : creer();
  else if (b.id === 'annuler') { demarrerMoteur(); dire('Annulé.'); montrerAction(); }
});
$('panneau').addEventListener('input', ev => {
  const d = ev.target.dataset; if (!d.cur) return;
  E.r[d.cur] = +ev.target.value; $('o-' + d.cur).textContent = fr(E.r[d.cur], 2) + d.u; modifie();
});
$('panneau').addEventListener('change', ev => {
  const x = ev.target, d = x.dataset;
  if (d.num) { const v = parseFloat(x.value.replace(/\s/g, '').replace(',', '.')); Number.isFinite(v) ? poser(d.num, v) : x.value = fr(lire(d.num), 2); }
  else if (d.bas) {
    const k = d.bas;
    if (k in E.veut) { E.veut[k] = x.checked; pret = null; memoriser(); montrerAction(); rendre(); return; }
    if (k === 'proportions') { E.proportions = x.checked; proportionner('largeur'); } else E.r[k] = x.checked;
    rendre(); modifie();
  }
  else if (d.bobine) { const n = parseInt(x.value.slice(1), 16); E.bobines[+d.bobine] = [n >> 16, (n >> 8) & 255, n & 255]; rendre(); modifie(); }
  else if (x.id === 'qualite') { E.r.natif = x.value === 'natif'; if (!E.r.natif) E.r.pas = +x.value; modifie(); }
});
$('onglets').addEventListener('keydown', ev => {
  const s = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!s) return;
  const i = (ONGLETS.findIndex(o => o[0] === E.onglet) + s + ONGLETS.length) % ONGLETS.length; E.onglet = ONGLETS[i][0]; rendre(); $('t-' + E.onglet).focus();
});
$('fichier').addEventListener('change', ev => { ouvrir(ev.target.files[0]); ev.target.value = ''; });
addEventListener('dragover', ev => ev.preventDefault());
addEventListener('drop', ev => { ev.preventDefault(); ouvrir(ev.dataTransfer.files[0]); });

/* ---------- fichiers ---------- */
const poids = n => n < 1e6 ? fr(Math.max(1, n / 1e3)) + ' Ko' : fr(n / 1e6, 1) + ' Mo';
const dire = t => { $('message').textContent = t; };
function montrerAction() {
  const b = $('action'), rien = !E.veut.stl && !E.veut.obj && !E.veut.txt, calcul = occupe === 'final';
  b.classList.toggle('pret', !!pret); b.disabled = calcul || rien; $('annuler').hidden = !calcul; if (!calcul) b.firstChild.style.width = 0;
  b.lastChild.textContent = calcul ? 'Calcul en cours…' : pret ? `Enregistrer ${pret.nom} (${poids(pret.blob.size)})` : 'Créer le fichier 3D';
}
function creer() {
  if (!photo) return;
  if (occupe) { moteur.terminate(); demarrerMoteur(); }        // un aperçu en cours ne fait pas attendre
  clearTimeout(minuterie); refaire = false; occupe = 'final'; montrerAction();
  const suffixe = { relief: '_relief', lithophanie: '_litho', paliers: '_couleurs' }[E.r.mode];
  moteur.postMessage({ type: 'final', rev, r: E.r, auto: E.auto, bobines: E.bobines, veut: E.veut, nom: nom + suffixe });
}
async function enregistrer() {
  const { nom: filename, blob: data } = pret;
  if (window.claude?.use) {                      // page ouverte dans Claude : l'enregistrement passe par l'application
    const d = await window.claude.use('downloads');
    if (!d) { dire("L'enregistrement n'est pas disponible ici. Ouvre cette page dans ton navigateur."); return; }
    try { await d.save({ filename, data }); dire(`${filename} enregistré dans tes téléchargements.`); }
    catch (e) {
      dire({ declined: 'Enregistrement annulé.', rate_limited: 'Une demande est déjà ouverte : réessaie dans un instant.', too_large: 'Fichier trop lourd pour cette application : choisis une qualité moins fine.',
        host_unavailable: 'Cette application ne peut pas enregistrer de fichier. Ouvre la page dans ton navigateur.' }[e?.code] || "L'enregistrement n'a pas marché. Ouvre la page dans ton navigateur.");
    }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); dire(`${filename} est dans tes téléchargements.`);
}
function montrerStats() {
  const s = stats; if (!s) return;
  $('mesures').textContent = `${s.dimensions.map(d => fr(d, d % 1 > 0.04 && d % 1 < 0.96 ? 1 : 0)).join(' × ')} mm, ${fr(s.poids, 0)} g`;
  $('alerte').hidden = !s.trop.length; $('alerte').firstChild.textContent = `Trop grand pour l'AD5X : ${s.trop.join(', ')}`;
}

/* ---------- vues ---------- */
function dessiner2D() {
  const c = $('c2d'), plat = vue !== '3d'; c.hidden = !plat; $('c3d').hidden = plat; $('centrer').hidden = plat;
  if (!plat) { dessiner(); return; }
  if (vue === 'avant' && photo) { const k = Math.min(1, 900 / Math.max(photo.width, photo.height)); c.width = photo.width * k; c.height = photo.height * k; c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height); }
  else if (apres) { c.width = apres.w; c.height = apres.h; c.getContext('2d').putImageData(new ImageData(apres.d, apres.w, apres.h), 0, 0); }
}
let rendu = null, camera, controles, scene, piece = null, boite, rayon = 0;
try {
  rendu = new THREE.WebGLRenderer({ canvas: $('c3d'), antialias: true }); rendu.setPixelRatio(Math.min(2, devicePixelRatio)); rendu.setClearColor(0x0a1f22);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, 2, 4000); camera.up.set(0, 0, 1); camera.position.set(-90, -260, 230);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899a0, 0.62)); const soleil = new THREE.DirectionalLight(0xffffff, 0.55); soleil.position.set(-0.5, 0.6, 0.9); camera.add(soleil); scene.add(camera);
  const plateau = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x17393e })); plateau.position.z = -0.4; scene.add(plateau);
  const traits = []; for (let i = -110; i <= 110; i += 10) traits.push(i, -110, -0.2, i, 110, -0.2, -110, i, -0.2, 110, i, -0.2);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(traits, 3)), new THREE.LineBasicMaterial({ color: 0x34626a })));
  boite = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(220, 220, 220)), new THREE.LineBasicMaterial({ color: 0x4f7f86 })); boite.position.z = 110; scene.add(boite);
  controles = new THREE.OrbitControls(camera, $('c3d')); controles.addEventListener('change', () => dessiner()); controles.minDistance = 15; controles.maxDistance = 1600;
  new ResizeObserver(() => { const s = $('scene'); rendu.setSize(s.clientWidth, s.clientHeight, false); camera.aspect = s.clientWidth / Math.max(1, s.clientHeight); camera.setViewOffset(s.clientWidth, s.clientHeight, 0, 14, s.clientWidth, s.clientHeight); dessiner(); }).observe($('scene'));
} catch (e) { rendu = null; dire("La vue 3D n'est pas disponible sur ce navigateur ; les fichiers peuvent quand même être créés."); }
let demande = 0;
function dessiner() { if (rendu && !demande) demande = requestAnimationFrame(() => { demande = 0; rendu.render(scene, camera); }); }
function montrerPiece(v) {
  if (!rendu) return;
  if (piece) { scene.remove(piece); piece.geometry.dispose(); piece.material.dispose(); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(v.v, 3)).setAttribute('color', new THREE.BufferAttribute(v.c, 3, true));
  if (v.f) g.setIndex(new THREE.BufferAttribute(v.f, 1));
  piece = new THREE.Mesh(g, v.lumineux ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 8, specular: 0x222222 }));
  scene.add(piece); boite.material.color.set(stats.trop.length ? 0xff7a66 : 0x4f7f86);
  g.computeBoundingSphere(); const s = g.boundingSphere;
  if (recadrer || Math.abs(s.radius / rayon - 1) > 0.3 || s.center.distanceTo(controles.target) > 0.3 * s.radius) { recadrer = false; cadrer(); }
  dessiner();
}
function cadrer() {
  if (!piece) return;
  const s = piece.geometry.boundingSphere, sens = camera.position.clone().sub(controles.target).normalize(), t = Math.tan(camera.fov * Math.PI / 360), h = Math.atan(t * camera.aspect), v = Math.atan(t * (1 - 84 / Math.max(168, $('scene').clientHeight)));   // place laissée aux textes et aux boutons
  rayon = s.radius; controles.target.copy(s.center); camera.position.copy(s.center).addScaledVector(sens, s.radius * 0.98 / Math.sin(Math.min(v, h))); controles.update(); dessiner();
}

/* ---------- départ ---------- */
const partir = d => {
  let garde = null; try { garde = JSON.parse(localStorage.getItem('image3d-ad5x')); } catch (e) { /* rien d'enregistré */ }
  reprendre(garde); reprendre(d); demarrerMoteur(); rendre(); montrerAction(); const p = paysage(); adopter(p, p.width, p.height);
};
window.claude?.hot?.ready ? window.claude.hot.ready(partir) : partir(window.claude?.hot?.data);
}
