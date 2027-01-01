'use strict';
/* Moteur image -> modèle 3D, version téléphone. Même logique que ../moteur.py
   (mêmes noms, mêmes réglages), exécuté dans un Web Worker pour ne jamais figer la page.
   Repère : X = largeur, Y = longueur, Z = épaisseur, en millimètres. */

const VOLUME_AD5X = [220, 220, 220], DENSITE_PLA = 1.24;
const RETRAIT = 0.01;        // mm : largeur des parois « verticales » du cadre
const FOND_MINI = 0.4;       // mm gardés sous une gravure
const RECOUVREMENT = 1.0;    // mm d'anneau noyés dans la pièce
let solides = null;          // moteur de solides « manifold » (WebAssembly)

const arrondi4 = v => Math.round(v * 1e4) / 1e4;
const marge = r => (r.cadre ? r.cadre_largeur : 0) + (r.finition === 'socle' ? r.socle_debord : 0);
const saillieAnneau = r => r.finition === 'anneau' ? r.anneau_trou + 1 + r.anneau_paroi : 0;

/* ---------- couches ---------- */
function caler(z, r) {
  return arrondi4(r.premiere_couche + Math.max(0, Math.round((z - r.premiere_couche) / r.hauteur_couche)) * r.hauteur_couche);
}
function hauteursPaliers(r) {
  const hauts = []; let z = 0;
  for (const c of r.couches) {
    let haut = caler(z + c.epaisseur, r);
    if (haut <= z + 1e-6) haut = arrondi4(z + (z ? r.hauteur_couche : r.premiere_couche));
    hauts.push(haut); z = haut;
  }
  return hauts;
}
function planCouleurs(r) {
  let z = 0;
  const numero = h => Math.round((h - r.premiere_couche) / r.hauteur_couche) + 1;
  return hauteursPaliers(r).map((haut, i) => {
    const p = { couche: r.couches[i], z_debut: z, z_fin: haut, premiere: z ? numero(z) + 1 : 1,
      derniere: numero(haut), z_affiche: arrondi4(z ? z + r.hauteur_couche : r.premiere_couche) };
    z = haut; return p;
  });
}

/* ---------- image ----------  src = {w, h, d} avec d en RVBA 8 bits */
function redimensionner(src, c, nx, ny) {
  const { w, h, d } = src, out = new Float32Array(nx * ny * c), ligne = new Float32Array(w * c);
  const lire = y => {
    let p = y * w * 4, q = 0;
    if (c === 1) for (; q < w; p += 4) ligne[q++] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
    else for (let x = 0; x < w; x++, p += 4) { ligne[q++] = d[p] / 255; ligne[q++] = d[p + 1] / 255; ligne[q++] = d[p + 2] / 255; }
  };
  if (nx <= w && ny <= h) {                      // moyenne des pixels couverts
    const sx = w / nx, sy = h / ny, col = new Int32Array(w), part = new Float32Array(w), tampon = new Float32Array(nx * c);
    for (let x = 0; x < w; x++) { col[x] = Math.min(nx - 1, Math.floor(x / sx + 1e-9)); part[x] = Math.min(1, (col[x] + 1) * sx - x); }
    for (let y = 0; y < h; y++) {
      lire(y); tampon.fill(0);
      for (let x = 0; x < w; x++) for (let k = 0; k < c; k++) {
        const v = ligne[x * c + k], i = col[x] * c + k;
        tampon[i] += v * part[x];
        if (part[x] < 1 && col[x] < nx - 1) tampon[i + c] += v * (1 - part[x]);
      }
      const j = Math.min(ny - 1, Math.floor(y / sy + 1e-9)), a = Math.min(1, (j + 1) * sy - y), f = 1 / (sx * sy);
      for (let i = 0, o = j * nx * c; i < nx * c; i++) out[o + i] += tampon[i] * a * f;
      if (a < 1 && j < ny - 1) for (let i = 0, o = (j + 1) * nx * c; i < nx * c; i++) out[o + i] += tampon[i] * (1 - a) * f;
    }
  } else {                                       // agrandissement : interpolation
    let haut = -1, a = new Float32Array(nx * c), b = new Float32Array(nx * c);
    const etaler = (y, t) => {
      lire(y);
      for (let x = 0; x < nx; x++) {
        const u = Math.max(0, Math.min(w - 1, (x + 0.5) * w / nx - 0.5)), i = Math.floor(u), i2 = Math.min(w - 1, i + 1), g = u - i;
        for (let k = 0; k < c; k++) t[x * c + k] = ligne[i * c + k] * (1 - g) + ligne[i2 * c + k] * g;
      }
    };
    for (let y = 0; y < ny; y++) {
      const v = Math.max(0, Math.min(h - 1, (y + 0.5) * h / ny - 0.5)), j = Math.floor(v), g = v - j;
      if (j !== haut) { etaler(j, a); etaler(Math.min(h - 1, j + 1), b); haut = j; }
      for (let i = 0, o = y * nx * c; i < nx * c; i++) out[o + i] = a[i] * (1 - g) + b[i] * g;
    }
  }
  return out;
}

function flou(a, nx, ny, c, sigma) {
  const n = Math.ceil(sigma * 3), noyau = new Float32Array(n + 1), l = nx * c, m = n * c;
  let s = 0; for (let i = -n; i <= n; i++) s += noyau[Math.abs(i)] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i <= n; i++) noyau[i] /= s;
  const miroir = (i, t) => { if (t === 1) return 0; const p = 2 * (t - 1); i = ((i % p) + p) % p; return i < t ? i : p - i; };
  const b = new Float32Array(a.length), ligne = new Float32Array(l + 2 * m), centre = noyau[0];
  for (let y = 0; y < ny; y++) {                 // le noyau est symétrique : les points vont par deux
    const o = y * l; ligne.set(a.subarray(o, o + l), m);
    for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { ligne[i * c + k] = a[o + miroir(i - n, nx) * c + k]; ligne[m + l + i * c + k] = a[o + miroir(nx + i, nx) * c + k]; }
    for (let x = 0; x < l; x++) { let t = ligne[x + m] * centre; for (let i = 1, g = x + m - c, d = x + m + c; i <= n; i++, g -= c, d += c) t += (ligne[g] + ligne[d]) * noyau[i]; b[o + x] = t; }
  }
  for (let y = 0; y < ny; y++) {
    const o = y * l; for (let x = 0; x < l; x++) a[o + x] = b[o + x] * centre;
    for (let i = 1; i <= n; i++) { const g = miroir(y - i, ny) * l, d = miroir(y + i, ny) * l, p = noyau[i]; for (let x = 0; x < l; x++) a[o + x] += (b[g + x] + b[d + x]) * p; }
  }
  return a;
}
function grandFlou(a, nx, ny, sigma) {           // flou large, calculé en réduction : même rendu, bien plus vite
  const k = Math.floor(sigma / 3); if (k < 2) return flou(a.slice(), nx, ny, 1, sigma);
  const w = Math.ceil(nx / k), h = Math.ceil(ny / k), b = new Float32Array(w * h), n = new Uint16Array(w * h), o = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++) for (let x = 0, j = Math.floor(y / k) * w; x < nx; x++) { const i = j + Math.floor(x / k); b[i] += a[y * nx + x]; n[i]++; }
  for (let i = 0; i < b.length; i++) b[i] /= n[i];
  flou(b, w, h, 1, sigma / k);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) o[y * nx + x] = lireCarte(b, w, h, (x + 0.5) / (w * k), (y + 0.5) / (h * k));
  return o;
}

function pretraiter(src, r, nx, ny) {
  const couleur = r.mode === 'paliers', c = couleur ? 3 : 1, a = redimensionner(src, c, nx, ny), n = a.length;
  let g = 1, d = 0;                              // a * g + d
  if (r.niveaux_auto && !couleur) {
    const h = new Uint32Array(4097); for (let i = 0; i < n; i++) h[Math.round(Math.max(0, Math.min(1, a[i])) * 4096)]++;
    let t = 0, i = 0; while (t + h[i] <= n * 0.01) t += h[i++]; const bas = i / 4096;
    t = 0; i = 4096; while (t + h[i] <= n * 0.01) t += h[i--]; const haut = i / 4096;
    if (haut - bas > 1e-3) { g = 1 / (haut - bas); d = -bas * g; }
  }
  d = (d - 0.5) * r.contraste + 0.5 + r.luminosite; g *= r.contraste;
  const e = 1 / r.gamma;
  for (let i = 0; i < n; i++) {
    let v = a[i] * g + d; v = v < 0 ? 0 : v > 1 ? 1 : v;
    if (e !== 1) v = Math.pow(v, e);
    a[i] = r.inverser ? 1 - v : v;
  }
  const sigma = r.flou_mm * (nx - 1) / r.largeur;
  return sigma > 0.15 ? flou(a, nx, ny, c, sigma) : a;
}

/* ---------- couleurs ---------- */
const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const TABLE_LIN = Float32Array.from({ length: 4097 }, (_, i) => lin(i / 4096));
const cub = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
function versLab(r, v, b, o, i) {                // composantes de 0 à 1
  r = TABLE_LIN[Math.round(r * 4096)]; v = TABLE_LIN[Math.round(v * 4096)]; b = TABLE_LIN[Math.round(b * 4096)];
  const x = cub((0.412453 * r + 0.35758 * v + 0.180423 * b) / 0.950456), y0 = 0.212671 * r + 0.71516 * v + 0.072169 * b,
    y = cub(y0), z = cub((0.019334 * r + 0.119193 * v + 0.950227 * b) / 1.088754);
  o[i] = y0 > 0.008856 ? 116 * y - 16 : 903.3 * y0; o[i + 1] = 500 * (x - y); o[i + 2] = 200 * (y - z);
}
const labDe = rvb => { const o = [0, 0, 0]; versLab(rvb[0] / 255, rvb[1] / 255, rvb[2] / 255, o, 0); return o; };
const ecart2 = (a, i, b) => (a[i] - b[0]) ** 2 + (a[i + 1] - b[1]) ** 2 + (a[i + 2] - b[2]) ** 2;

function calculerPalette(src, r) {               // K-Means en Lab, sur une image réduite
  const n = r.couches.length, k = Math.min(1, 128 / Math.max(src.w, src.h));
  const nx = Math.max(2, Math.round(src.w * k)), ny = Math.max(2, Math.round(src.h * k)), a = pretraiter(src, r, nx, ny), m = nx * ny;
  const lab = new Float32Array(m * 3); for (let i = 0; i < m; i++) versLab(a[3 * i], a[3 * i + 1], a[3 * i + 2], lab, 3 * i);
  let graine = 7; const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  let mieux = Infinity, resultat = null;
  for (let essai = 0; essai < 5; essai++) {
    const centres = [[...lab.subarray(3 * Math.floor(hasard() * m)).subarray(0, 3)]];
    const d = new Float64Array(m).fill(Infinity);
    while (centres.length < n) {
      let total = 0; const c = centres[centres.length - 1];
      for (let i = 0; i < m; i++) total += d[i] = Math.min(d[i], ecart2(lab, 3 * i, c));
      let t = hasard() * total, i = 0; while (i < m - 1 && (t -= d[i]) > 0) i++;
      centres.push([lab[3 * i], lab[3 * i + 1], lab[3 * i + 2]]);
    }
    let cout = 0, sommes;
    for (let tour = 0; tour < 40; tour++) {
      sommes = centres.map(() => [0, 0, 0, 0, 0, 0, 0]); cout = 0;
      for (let i = 0; i < m; i++) {
        let g = 0, best = Infinity; for (let j = 0; j < n; j++) { const e = ecart2(lab, 3 * i, centres[j]); if (e < best) { best = e; g = j; } }
        cout += best; const s = sommes[g]; s[0]++; for (let q = 0; q < 3; q++) { s[1 + q] += lab[3 * i + q]; s[4 + q] += a[3 * i + q]; }
      }
      let bouge = 0;
      centres.forEach((c, j) => { const s = sommes[j]; if (s[0]) for (let q = 0; q < 3; q++) { const v = s[1 + q] / s[0]; bouge += Math.abs(v - c[q]); c[q] = v; } });
      if (bouge < 0.05) break;
    }
    if (cout < mieux) { mieux = cout; resultat = centres.map((c, j) => ({ lab: c, rvb: [4, 5, 6].map(q => Math.round(255 * sommes[j][q] / (sommes[j][0] || 1))) })); }
  }
  return resultat.sort((x, y) => x.lab[0] - y.lab[0]);
}

function associerBobines(palette, bobines) {     // la bobine la plus ressemblante, sans doublon
  const b = bobines.map(labDe); let mieux = Infinity, choix = null;
  (function essayer(pris, cout) {
    if (cout >= mieux) return;
    if (pris.length === palette.length) { mieux = cout; choix = pris; return; }
    b.forEach((c, j) => { if (!pris.includes(j)) essayer([...pris, j], cout + Math.sqrt(ecart2(palette[pris.length].lab, 0, c))); });
  })([], 0);
  return choix;
}

function etages(a, nx, ny, palette, r) {
  const m = nx * ny, n = palette.length, e = new Uint8Array(m), o = [0, 0, 0], table = [];
  r.couches.forEach((c, niveau) => table[c.rang] = niveau);
  for (let i = 0; i < m; i++) {
    versLab(a[3 * i], a[3 * i + 1], a[3 * i + 2], o, 0);
    let g = 0, best = Infinity; for (let j = 0; j < n; j++) { const d = ecart2(o, 0, palette[j].lab); if (d < best) { best = d; g = j; } }
    e[i] = table[g];
  }
  const rayon = Math.min(Math.round(r.nettoyage * (nx - 1) / r.largeur / 2), 127, (Math.min(nx, ny) - 1) >> 1);
  if (rayon < 1) return e;
  // Filtre médian : avec 4 étages au plus, il suffit de compter les points (images cumulées).
  const out = new Uint8Array(m).fill(n - 1), l = nx + 1, cumul = new Uint32Array(l * (ny + 1));
  for (let t = n - 2; t >= 0; t--) {
    for (let y = 0; y < ny; y++) { let s = 0; for (let x = 0; x < nx; x++) { s += e[y * nx + x] <= t; cumul[(y + 1) * l + x + 1] = cumul[y * l + x + 1] + s; } }
    for (let y = 0; y < ny; y++) {
      const y0 = Math.max(0, y - rayon), y1 = Math.min(ny, y + rayon + 1);
      for (let x = 0; x < nx; x++) {
        const x0 = Math.max(0, x - rayon), x1 = Math.min(nx, x + rayon + 1);
        if (2 * (cumul[y1 * l + x1] - cumul[y0 * l + x1] - cumul[y1 * l + x0] + cumul[y0 * l + x0]) > (y1 - y0) * (x1 - x0)) out[y * nx + x] = t;
      }
    }
  }
  return out;
}

/* ---------- carte de hauteurs ---------- */
function tailleGrille(src, r, pas) {
  if (pas === undefined) { if (r.natif) return [src.w, src.h]; pas = r.pas; }
  return [Math.max(2, Math.round(r.largeur / pas) + 1), Math.max(2, Math.round(r.longueur / pas) + 1)];
}
function compter(nx, ny, r) {
  const plus = 4 * ((r.cadre ? 1 : 0) + (r.finition === 'socle' ? 1 : 0)); nx += plus; ny += plus;
  const tour = 2 * (nx + ny) - 4;
  return { sommets: nx * ny + tour + 1, triangles: 2 * (nx - 1) * (ny - 1) + 3 * tour };
}
function construireChamp(src, r, palette, nx, ny) {
  const a = pretraiter(src, r, nx, ny), z = new Float32Array(nx * ny);
  if (r.mode === 'paliers') { const h = hauteursPaliers(r), e = etages(a, nx, ny, palette, r); for (let i = 0; i < z.length; i++) z[i] = h[e[i]]; }
  else if (r.mode === 'lithophanie') for (let i = 0; i < z.length; i++) z[i] = r.ep_max - (r.ep_max - r.ep_min) * a[i];
  else if (r.type_relief === 'gravure') { const p = Math.min(r.relief, Math.max(0, r.base - FOND_MINI)); for (let i = 0; i < z.length; i++) z[i] = r.base - p * (1 - a[i]); }
  else for (let i = 0; i < z.length; i++) z[i] = r.base + r.relief * a[i];
  // La première ligne de l'image est en haut : elle devient le plus grand Y.
  const zr = new Float32Array(z.length); for (let y = 0; y < ny; y++) zr.set(z.subarray(y * nx, (y + 1) * nx), (ny - 1 - y) * nx);
  const axe = (t, n) => Array.from({ length: n }, (_, i) => t * i / (n - 1));
  let c = { x: axe(r.largeur, nx), y: axe(r.longueur, ny), z: zr };
  const couche = v => r.mode === 'paliers' ? caler(v, r) : v;
  if (r.cadre) c = entourer(c, r.cadre_largeur, couche(r.cadre_hauteur));
  if (r.finition === 'socle') c = entourer(c, r.socle_debord, couche(r.socle_epaisseur));
  return c;
}
function entourer(c, largeur, hauteur) {
  const axe = v => { const f = v[v.length - 1]; return [v[0] - largeur, v[0] - RETRAIT, ...v, f + RETRAIT, f + largeur]; };
  const nx = c.x.length, ny = c.y.length, l = nx + 4, z = new Float32Array(l * (ny + 4)).fill(hauteur);
  for (let y = 0; y < ny; y++) z.set(c.z.subarray(y * nx, (y + 1) * nx), (y + 2) * l + 2);
  return { x: axe(c.x), y: axe(c.y), z };
}

/* ---------- figurine ----------
   Le sujet est détouré, gonflé des deux côtés (une section de membre est un cercle quand volume = 1),
   puis l'avant suit la profondeur estimée et les petits détails de la photo. L'arrière reste lisse : la photo ne le montre pas.
   sujet = {zone, masque (n × n), profondeur (pw × ph)} vient de ia.js, puis relief = {zone, profondeur, pw, ph}, vu de plus près ; retouche = {w, h, d} (1 : ajouter, 2 : enlever). */
function lireCarte(c, w, h, x, y) {              // interpolation, x et y de 0 à 1
  const u = Math.max(0, Math.min(w - 1, x * w - 0.5)), v = Math.max(0, Math.min(h - 1, y * h - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const i2 = Math.min(w - 1, i + 1), j2 = Math.min(h - 1, j + 1);
  return (c[j * w + i] * (1 - a) + c[j * w + i2] * a) * (1 - b) + (c[j2 * w + i] * (1 - a) + c[j2 * w + i2] * a) * b;
}
function regions(m, w, h, valeur) {              // groupes de points voisins égaux à valeur : numéro par point, et taille
  const num = new Int32Array(w * h), tailles = [0], pile = new Int32Array(w * h), bords = [false];
  for (let d = 0; d < m.length; d++) {
    if (m[d] !== valeur || num[d]) continue;
    const k = tailles.length; let t = 0, n = 1, bord = false; pile[0] = d; num[d] = k;
    while (n) {
      const p = pile[--n], x = p % w, g = x > 0, e = x < w - 1, a = p >= w, b = p < w * (h - 1); t++; if (!(g && e && a && b)) bord = true;
      if (g && !num[p - 1] && m[p - 1] === valeur) { num[p - 1] = k; pile[n++] = p - 1; }
      if (e && !num[p + 1] && m[p + 1] === valeur) { num[p + 1] = k; pile[n++] = p + 1; }
      if (a && !num[p - w] && m[p - w] === valeur) { num[p - w] = k; pile[n++] = p - w; }
      if (b && !num[p + w] && m[p + w] === valeur) { num[p + w] = k; pile[n++] = p + w; }
    }
    tailles.push(t); bords.push(bord);
  }
  return { num, tailles, bords };
}
function extreme(a, w, h, R, signe) {            // plus grand (signe 1) ou plus petit (signe -1) dans un carré de côté 2R + 1
  const b = new Float32Array(a.length).fill(-Infinity), c = new Float32Array(a.length).fill(-Infinity);
  for (let y = 0; y < h; y++) for (let d = -R; d <= R; d++) for (let x = Math.max(0, -d), o = y * w, n = Math.min(w, w - d); x < n; x++) { const v = signe * a[o + x + d]; if (v > b[o + x]) b[o + x] = v; }
  for (let y = 0; y < h; y++) for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) for (let x = 0, o = y * w, q = j * w; x < w; x++) if (b[q + x] > c[o + x]) c[o + x] = b[q + x];
  return c.map(v => signe * v);
}
function aidesProfondeur(s) {                    // une fois par photo
  if (s.aides) return s.aides;
  const { masque, n, profondeur: p, pw, ph } = s, R = Math.round(0.07 * Math.max(pw, ph)), creux = extreme(extreme(p, pw, ph, R, -1), pw, ph, R, 1);
  const saillie = p.map((v, i) => v - creux[i]);                       // ce qui dépasse, en étroit : bras, queue, oreilles
  const w = Math.ceil(pw / 3), h = Math.ceil(ph / 3), c = [0, 1, 2, 3].map(() => new Float32Array(w * h));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {            // profondeur moyenne du sujet sûr et du fond sûr, autour de chaque point
    const u = (x + 0.5) / w, v = (y + 0.5) / h, a = lireCarte(masque, n, n, u, v), z = lireCarte(p, pw, ph, u, v), i = y * w + x;
    if (a > 0.85) { c[0][i] = z; c[1][i] = 1; } else if (a < 0.08 && lireCarte(saillie, pw, ph, u, v) < 0.12) { c[2][i] = z; c[3][i] = 1; }
  }
  for (const t of c) flou(t, w, h, 1, 0.05 * Math.max(w, h));
  return s.aides = { saillie, w, h, c };
}
/* Détourage sans modèle (page web seule) : couleurs du sujet et du fond apprises sur la photo, frontière placée par coupe minimale (méthode « GrabCut »). */
function melange(lab, qui, v, K, graine) {       // K couleurs typiques des points tels que qui[i] === v : moyenne, covariance inverse, poids
  const idx = []; for (let i = 0; i < qui.length; i++) if (qui[i] === v) idx.push(i); if (idx.length < 20) return null;
  const c = []; c.push(idx[Math.floor(idx.length / 2)]); const d = new Float32Array(idx.length).fill(1e9);
  while (c.length < K) { const b = 3 * c[c.length - 1]; let m = -1, q = 0; for (let j = 0; j < idx.length; j++) { const a = 3 * idx[j], e = (lab[a] - lab[b]) ** 2 + (lab[a + 1] - lab[b + 1]) ** 2 + (lab[a + 2] - lab[b + 2]) ** 2; if (e < d[j]) d[j] = e; if (Math.min(d[j], 2500) > m) { m = Math.min(d[j], 2500); q = j; } } c.push(idx[q]); }
  let mu = c.map(i => [lab[3 * i], lab[3 * i + 1], lab[3 * i + 2]]); const cl = new Uint8Array(idx.length);
  for (let t = 0; t < 6; t++) {
    const s = mu.map(() => [0, 0, 0, 0]);
    for (let j = 0; j < idx.length; j++) { const a = 3 * idx[j]; let m = 1e9, q = 0; for (let k = 0; k < K; k++) { const e = (lab[a] - mu[k][0]) ** 2 + (lab[a + 1] - mu[k][1]) ** 2 + (lab[a + 2] - mu[k][2]) ** 2; if (e < m) { m = e; q = k; } } cl[j] = q; const z = s[q]; z[0] += lab[a]; z[1] += lab[a + 1]; z[2] += lab[a + 2]; z[3]++; }
    mu = s.map((z, k) => z[3] ? [z[0] / z[3], z[1] / z[3], z[2] / z[3]] : mu[k]);
  }
  const g = mu.map(m => ({ m, n: 0, s: [0, 0, 0, 0, 0, 0] }));
  for (let j = 0; j < idx.length; j++) { const a = 3 * idx[j], o = g[cl[j]], x = lab[a] - o.m[0], y = lab[a + 1] - o.m[1], z = lab[a + 2] - o.m[2]; o.n++; o.s[0] += x * x; o.s[1] += x * y; o.s[2] += x * z; o.s[3] += y * y; o.s[4] += y * z; o.s[5] += z * z; }
  return g.filter(o => o.n > 4).map(o => {
    const [a, b, c, e, f, i] = o.s.map((v, k) => v / o.n + (k === 0 || k === 3 || k === 5 ? 6 : 0)), A = e * i - f * f, B = c * f - b * i, C = b * f - c * e, D = a * A + b * B + c * C;
    return { m: o.m, i: [A / D, B / D, C / D, (a * i - c * c) / D, (b * c - a * f) / D, (a * e - b * b) / D], l: Math.log(o.n / idx.length) - 0.5 * Math.log(D) };
  });
}
function cout(g, lab, a) { let m = -1e9; for (const o of g) { const x = lab[a] - o.m[0], y = lab[a + 1] - o.m[1], z = lab[a + 2] - o.m[2], s = o.i, v = o.l - 0.5 * (x * x * s[0] + 2 * x * y * s[1] + 2 * x * z * s[2] + y * y * s[3] + 2 * y * z * s[4] + z * z * s[5]); if (v > m) m = v; } return -m; }
function coupeMinimale(w, h, t, cd, cb) {        // t : source − puits par point ; cd, cb : liens vers la droite et le bas. Rend 1 du côté de la source.
  const n = w * h, r = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)], pas = [1, -1, w, -w], x = Float32Array.from(t), niveau = new Int32Array(n), file = new Int32Array(n), pos = new Uint8Array(n), prec = new Int8Array(n);
  for (let i = 0; i < n; i++) { if (i % w < w - 1) { r[0][i] = cd[i]; r[1][i + 1] = cd[i]; } if (i < n - w) { r[2][i] = cb[i]; r[3][i + w] = cb[i]; } }
  for (;;) {
    niveau.fill(-1); let a = 0, b = 0, vu = false; for (let i = 0; i < n; i++) if (x[i] > 1e-4) { niveau[i] = 0; file[b++] = i; }
    while (a < b) { const i = file[a++]; if (x[i] < -1e-4) vu = true; for (let k = 0; k < 4; k++) if (r[k][i] > 1e-4) { const j = i + pas[k]; if (niveau[j] < 0) { niveau[j] = niveau[i] + 1; file[b++] = j; } } }
    if (!vu) { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = niveau[i] >= 0 ? 1 : 0; return m; }
    pos.fill(0);
    for (let s = 0; s < n; s++) while (x[s] > 1e-4 && niveau[s] === 0) {      // chemins les plus courts, en profondeur
      let i = s; prec[s] = -1;
      for (;;) {
        if (x[i] < -1e-4) { let f = Math.min(x[s], -x[i]); for (let j = i; j !== s; j -= pas[prec[j]]) f = Math.min(f, r[prec[j]][j - pas[prec[j]]]); for (let j = i; j !== s;) { const k = prec[j], p = j - pas[k]; r[k][p] -= f; r[k ^ 1][j] += f; j = p; } x[s] -= f; x[i] += f; break; }
        let avance = false; while (pos[i] < 4) { const k = pos[i]; if (r[k][i] > 1e-4 && niveau[i + pas[k]] === niveau[i] + 1) { i += pas[k]; prec[i] = k; avance = true; break; } pos[i]++; }
        if (avance) continue; if (i === s) { niveau[s] = -2; break; } const p = i - pas[prec[i]]; niveau[i] = -2; pos[p]++; i = p;
      }
    }
  }
}
function separer(lab, w, h, G = 50, P = 1.2) {
  const n = w * h, qui = new Uint8Array(n), bord = new Uint8Array(n), e = Math.max(2, Math.round(0.03 * Math.min(w, h)));
  for (let i = 0; i < n; i++) { const x = i % w, y = (i - x) / w; bord[i] = x < e || x >= w - e || y < e || y >= h - e ? 1 : 0; }
  // Départ : est « sujet » ce que les couleurs du bord expliquent mal, surtout vers le centre
  let F = melange(lab, bord, 1, 5); const u = new Float32Array(n), cd = new Float32Array(n), cb = new Float32Array(n), a = new Float32Array(n); let moy = 0, nb = 0;
  for (let i = 0; i < n; i++) { const x = (i % w + 0.5) / w - 0.5, y = (Math.floor(i / w) + 0.5) / h - 0.5; a[i] = P * (1 - 2.2 * Math.max(Math.abs(x), Math.abs(y)) - 1.2 * (x * x + y * y)); }
  const d2 = (i, j) => (lab[3 * i] - lab[3 * j]) ** 2 + (lab[3 * i + 1] - lab[3 * j + 1]) ** 2 + (lab[3 * i + 2] - lab[3 * j + 2]) ** 2;
  for (let i = 0; i < n; i++) { if (i % w < w - 1) { moy += d2(i, i + 1); nb++; } if (i < n - w) { moy += d2(i, i + w); nb++; } } const beta = nb / (2 * moy + 1e-6);
  for (let i = 0; i < n; i++) { if (i % w < w - 1) cd[i] = 0.5 + G * Math.exp(-beta * d2(i, i + 1)); if (i < n - w) cb[i] = 0.5 + G * Math.exp(-beta * d2(i, i + w)); }
  for (let i = 0; i < n; i++) u[i] = cout(F, lab, 3 * i); const typique = (() => { const b = []; for (let i = 0; i < n; i++) if (bord[i]) b.push(u[i]); b.sort((p, q) => p - q); return b[Math.floor(0.9 * b.length)]; })();
  let m = coupeMinimale(w, h, u.map((v, i) => bord[i] ? -40 : Math.max(-8, Math.min(8, v - typique - 1)) + 2 * a[i]), cd, cb), B;
  for (let t = 0; t < 5; t++) {
    for (let i = 0; i < n; i++) qui[i] = m[i]; F = melange(lab, qui, 0, 6) || F; B = melange(lab, qui, 1, 6); if (!B) break;
    const s = coupeMinimale(w, h, u.map((v, i) => bord[i] ? -6 + Math.max(-8, Math.min(5, cout(F, lab, 3 * i) - cout(B, lab, 3 * i))) : Math.max(-10, Math.min(10, cout(F, lab, 3 * i) - cout(B, lab, 3 * i))) + a[i]), cd, cb); let dif = 0; for (let i = 0; i < n; i++) dif += s[i] !== m[i]; m = s; if (dif < 0.001 * n) break;
  }
  return { m, F, B };
}
function sujetSimple(src, w, h) {
  const k = Math.min(1, 200 / Math.max(w, h)), pw = Math.max(8, Math.round(w * k)), ph = Math.max(8, Math.round(h * k));
  const couleurs = (w, h) => { const a = redimensionner(src, 3, w, h), lab = new Float32Array(3 * w * h); for (let i = 0; i < w * h; i++) { versLab(Math.min(1, a[3 * i]), Math.min(1, a[3 * i + 1]), Math.min(1, a[3 * i + 2]), lab, 3 * i); lab[3 * i] *= 0.6; } return lab; };      // la clarté compte moins : une ombre reste du fond
  const { m: p, F, B } = separer(couleurs(pw, ph), pw, ph), m = new Float32Array(w * h); if (!B) return m;
  const lab = couleurs(w, h);                    // en grand, seule la frontière est à revoir
  for (let i = 0; i < w * h; i++) { const x = i % w, s = lireCarte(p, pw, ph, (x + 0.5) / w, ((i - x) / w + 0.5) / h); m[i] = s > 0.99 || (s > 0.01 && cout(F, lab, 3 * i) - cout(B, lab, 3 * i) + 16 * (s - 0.5) > 0) ? 1 : 0; }
  return m;
}
let derniereDecoupe = null;
function detourer(src, r, sujet, retouche) {     // silhouette nette {w, h, m} sur toute la photo ; gardée tant que rien ne change
  const g = derniereDecoupe; if (sujet && g && g.sujet === sujet && g.retouche === retouche && g.decoupe === r.decoupe) return g.silhouette;
  const silhouette = decouper(src, r, sujet, retouche); derniereDecoupe = { sujet, retouche, decoupe: r.decoupe, silhouette }; return silhouette;
}
function decouper(src, r, sujet, retouche) {
  const k = 768 / Math.max(src.w, src.h), w = Math.max(8, Math.round(src.w * k)), h = Math.max(8, Math.round(src.h * k)), n = w * h, m = new Uint8Array(n);
  if (sujet && sujet.alpha) { const t = sujet.alpha; for (let i = 0; i < n; i++) m[i] = lireCarte(t.d, t.w, t.h, (i % w + 0.5) / w, (Math.floor(i / w) + 0.5) / h) > 128 ? 1 : 0; }
  else if (!sujet || !sujet.masque) { const s = (sujet && sujet.simple) || sujetSimple(src, w, h); if (sujet) sujet.simple = s; for (let i = 0; i < n; i++) m[i] = s[i]; }
  else {
    // Le masque dit « où », la profondeur dit « jusqu'où » : dans le doute, un point est gardé s'il est à la distance du sujet plutôt qu'à celle du fond.
    const fort = 0.75 - 0.5 * r.decoupe, faible = 0.25 - 0.22 * r.decoupe, dehors = 0.35 - 0.3 * r.decoupe, { zone: z, masque, n: nm, profondeur, pw, ph } = sujet, { saillie, w: aw, h: ah, c } = aidesProfondeur(sujet);
    const p = new Float32Array(n).fill(-9), ok = new Uint8Array(n), pile = new Int32Array(n); let q = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w - z.x) / z.w, v = ((y + 0.5) / h - z.y) / z.h, i = y * w + x; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const a = lireCarte(masque, nm, nm, u, v); let note = a, net = false; p[i] = lireCarte(profondeur, pw, ph, u, v);
      if (a < 0.95) {
        const f = lireCarte(c[1], aw, ah, u, v), b = lireCarte(c[3], aw, ah, u, v);
        if (f > 0.02 && b > 0.02) { const loin = lireCarte(c[2], aw, ah, u, v) / b, e = lireCarte(c[0], aw, ah, u, v) / f - loin; if (e > 0.06) { const d = (p[i] - loin) / e; net = e > 0.2 && d > dehors + 0.5; note = 0.4 * a + 0.6 * Math.max(0, Math.min(1, d)); } }
      }
      if (a > 0.2 && note > fort) { m[i] = 1; pile[q++] = i; } else ok[i] = net || (a > faible && note > 0.35) || (a < 0.95 && lireCarte(saillie, pw, ph, u, v) > dehors) ? 1 : 0;
    }
    const voir = (j, i) => { if (!m[j] && ok[j] && Math.abs(p[j] - p[i]) < 0.02) { m[j] = 1; pile[q++] = j; } };
    while (q) { const i = pile[--q], x = i % w; if (x) voir(i - 1, i); if (x < w - 1) voir(i + 1, i); if (i >= w) voir(i - w, i); if (i < n - w) voir(i + w, i); }
  }
  if (retouche) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = retouche.d[Math.min(retouche.h - 1, Math.floor((y + 0.5) / h * retouche.h)) * retouche.w + Math.min(retouche.w - 1, Math.floor((x + 0.5) / w * retouche.w))]; if (t) m[y * w + x] = t === 1 ? 1 : 0;
  }
  const pleins = regions(m, w, h, 1); let g = 0; pleins.tailles.forEach((t, i) => { if (t > (g ? pleins.tailles[g] : 0)) g = i; });
  if (!g || pleins.tailles[g] < 60) throw new Error("Aucun sujet trouvé. Dans l'onglet Découpe, choisis « Ajouter » et peins-le au doigt.");
  for (let i = 0; i < n; i++) m[i] = pleins.num[i] === g ? 1 : 0;      // une figurine est d'un seul morceau
  const vides = regions(m, w, h, 0); for (let i = 0; i < n; i++) if (!m[i] && !vides.bords[vides.num[i]] && vides.tailles[vides.num[i]] < 0.004 * pleins.tailles[g]) m[i] = 1;
  return { w, h, m };
}
function cadrer({ w, h, m }) {                    // zone du sujet sur la photo, de 0 à 1, avec un peu de marge
  let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const g = 0.06 * (x1 - x0), e = 0.06 * (y1 - y0), x = Math.max(0, x0 - g) / w, y = Math.max(0, y0 - e) / h; return { x, y, w: Math.min(1, (x1 + 1 + g) / w) - x, h: Math.min(1, (y1 + 1 + e) / h) - y };
}
function gonfler(dedans, nx, ny, pas) {          // résout l'équation de Poisson du grossier au fin : surface ronde et lisse
  const niveaux = [{ d: dedans, nx, ny, pas }];
  while (Math.min(niveaux[0].nx, niveaux[0].ny) > 24) {
    const f = niveaux[0], x2 = (f.nx + 1) >> 1, y2 = (f.ny + 1) >> 1, d = new Uint8Array(x2 * y2);
    for (let y = 0; y < y2; y++) for (let x = 0; x < x2; x++) d[y * x2 + x] = f.d[2 * y * f.nx + 2 * x];
    niveaux.unshift({ d, nx: x2, ny: y2, pas: 2 * f.pas });
  }
  let a = null, av = null;
  for (const t of niveaux) {
    const b = new Float32Array(t.nx * t.ny), c = t.pas * t.pas, l = t.nx;
    if (a) for (let y = 0; y < t.ny; y++) for (let x = 0; x < l; x++) if (t.d[y * l + x]) b[y * l + x] = lireCarte(a, av.nx, av.ny, (x / 2 + 0.5) / av.nx, (y / 2 + 0.5) / av.ny);
    const tours = a ? 60 : 400;
    for (let s = 0; s < 2 * tours; s++) for (let y = 1; y < t.ny - 1; y++) for (let x = 1 + ((y + s) & 1), i = y * l + x; x < l - 1; x += 2, i += 2)
      if (t.d[i]) b[i] += 1.7 * ((b[i - 1] + b[i + 1] + b[i - l] + b[i + l] + c) / 4 - b[i]);
    a = b; av = t;
  }
  return a;
}
let dernieresFormes = null;
function formes(src, r, sujet, silhouette, pas, garder) {        // tout ce qui ne dépend pas des curseurs ; gardé pour que l'aperçu suive le doigt
  const k = dernieresFormes, avecDetails = r.fig_details > 0;
  if (k && k.silhouette === silhouette && k.sujet === sujet && k.relief === (sujet && sujet.relief) && k.taille === r.fig_taille && k.pas === pas && k.src === src && (k.D || !avecDetails)) return k;
  const { w, h, m } = silhouette; let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const mm = r.fig_taille / Math.max(y1 - y0 + 1, x1 - x0 + 1), haute = (y1 - y0 + 1) * mm, b = 3, nx = Math.ceil((x1 - x0 + 1) * mm / pas) + 2 * b, ny = Math.ceil(haute / pas) + 2 * b;
  const X = x => (x0 * mm + (x - b) * pas), Y = y => (y0 * mm + (y - b) * pas);      // mm depuis le coin haut gauche de la photo
  // Contour lissé : la silhouette est floutée puis coupée à la moitié.
  const doux = new Float32Array((w + 8) * (h + 8)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) doux[(y + 4) * (w + 8) + x + 4] = m[y * w + x];
  // Sujet coupé par le bas de la photo (buste) : il continue sous le bord, pour garder son épaisseur jusqu'au socle.
  let coupe = 0; if (y1 === h - 1) for (let x = 0; x < w; x++) coupe += m[(h - 1) * w + x];
  for (let y = h + 4; coupe && y < h + 8; y++) doux.copyWithin(y * (w + 8), (h + 3) * (w + 8), (h + 4) * (w + 8));
  flou(doux, w + 8, h + 8, 1, Math.max(2, 0.6 / mm));
  const s = new Float32Array(nx * ny), dedans = new Uint8Array(nx * ny), sol = coupe ? Math.floor(haute / pas) + b : ny - 1;
  for (let y = 1; y < Math.min(ny - 1, sol); y++) for (let x = 1; x < nx - 1; x++) { const v = lireCarte(doux, w + 8, h + 8, (X(x) / mm + 4) / (w + 8), (Y(y) / mm + 4) / (h + 8)) - 0.5, i = y * nx + x; s[i] = Math.abs(v) < 1e-3 ? 1e-3 : v; dedans[i] = s[i] > 0 ? 1 : 0; }
  for (let i = 0; i < s.length; i++) if (!dedans[i] && s[i] >= 0) s[i] = -0.5;
  // Épaisseur ronde, calculée à 0,2 mm au plus fin : elle est lisse, un pas plus petit n'y ajoute rien.
  const q = Math.max(1, Math.round(0.2 / pas)), gx = Math.ceil(nx / q), gy = Math.ceil(ny / q), suite = coupe ? Math.round(0.6 * coupe * mm / pas / q) : 0, d = new Uint8Array(gx * (gy + suite)), sq = Math.min(gy, Math.ceil(sol / q));
  for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) d[y * gx + x] = dedans[y * q * nx + x * q];
  for (let y = sq; suite && y < gy + suite - 1; y++) d.copyWithin(y * gx, (sq - 1) * gx, sq * gx);
  const g = gonfler(d, gx, gy + suite, pas * q); for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(2 * Math.max(0, g[i]));
  flou(g, gx, gy + suite, 1, Math.max(0.6, 0.45 / pas / q));
  let I = g, maxi = 0; if (q > 1) { I = new Float32Array(nx * ny); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) I[y * nx + x] = lireCarte(g, gx, gy + suite, (x / q + 0.5) / gx, (y / q + 0.5) / (gy + suite)); }
  for (let i = 0; i < nx * ny; i++) if (I[i] > maxi) maxi = I[i];
  // Profondeur, ramenée entre 0 et 1 sur le sujet seulement.
  let P = null, M = null;
  if (sujet && sujet.profondeur) {
    P = new Float32Array(nx * ny); const v = sujet.relief || sujet, z = v.zone, H = h * mm, L = w * mm, tri = [], saut = Math.max(7, Math.round(nx * ny / 9000));
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x; P[i] = lireCarte(v.profondeur, v.pw, v.ph, (X(x) / L - z.x) / z.w, (Y(y) / H - z.y) / z.h); if (I[i] > 0.25 * maxi && i % saut === 0) tri.push(P[i]); }
    tri.sort((a, c) => a - c); const bas = tri[Math.floor(tri.length * 0.03)] || 0, haut = tri[Math.floor(tri.length * 0.97)] || 1, e = 1 / Math.max(0.03, haut - bas);
    for (let i = 0; i < P.length; i++) P[i] = Math.max(-0.1, Math.min(1.1, (P[i] - bas) * e));
    // Modelé : ce qui avance ou recule par rapport à son voisinage (nez, visière, bras devant le corps), en mm et sans le bruit.
    const large = grandFlou(P, nx, ny, 0.06 * r.fig_taille / pas); M = grandFlou(P, nx, ny, 0.01 * r.fig_taille / pas);
    for (let i = 0; i < M.length; i++) { const d = M[i] - large[i], a = Math.min(0.3, Math.max(0, Math.abs(d) - 0.004)); M[i] = 0.5 * r.fig_taille * (d < 0 ? -a : a); }
  }
  // Petits détails : écart de clarté avec le voisinage.
  let D = null;
  if (avecDetails) {
    const cw = Math.min(src.w, Math.round(w * mm / pas)), ch = Math.min(src.h, Math.round(h * mm / pas)), c = redimensionner(src, 1, cw, ch); D = new Float32Array(nx * ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[y * nx + x] = lireCarte(c, cw, ch, X(x) / (w * mm), Y(y) / (h * mm));
    flou(D, nx, ny, 1, Math.max(0.5, 0.6 / pas)); const v = grandFlou(D, nx, ny, Math.max(1, 0.025 * r.fig_taille / pas)); for (let i = 0; i < D.length; i++) { const d = D[i] - v[i], a = Math.min(1, 3 * Math.max(0, Math.abs(d) - 0.05)); D[i] = d < 0 ? -a : a; }
  }
  // Pieds : où poser le socle, et jusqu'où l'étendre pour que la pièce ne bascule pas.
  let px0 = Infinity, px1 = -Infinity, cx = 0, n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y * w + x]) { cx += x; n++; if (y > y1 - 0.1 * (y1 - y0)) { px0 = Math.min(px0, x); px1 = Math.max(px1, x); } }
  const lourd = cx / n + 0.5, ecart = 0.15 * (x1 - x0), gauche = Math.min(px0, lourd - ecart), droite = Math.max(px1 + 1, lourd + ecart);      // le socle va des pieds jusque sous le centre de gravité
  const pied = { bas: (h - 1 - y1) * mm, milieu: (gauche + droite) / 2 * mm, demi: (droite - gauche) / 2 * mm, haut: haute };
  const t = { silhouette, sujet, relief: sujet && sujet.relief, taille: r.fig_taille, pas, src, nx, ny, s, dedans, I, maxi, P, M, D, pied, largeur: w * mm, longueur: h * mm, x0: x0 * mm - b * pas, y0: y0 * mm - b * pas };
  dernieresFormes = garder ? t : null; return t;
}
function figurine(src, r, sujet, retouche, pasVoulu, garder) {
  const silhouette = detourer(src, r, sujet, retouche), F = formes(src, r, sujet, silhouette, pasVoulu, garder), { nx, ny, I, P, M, D, dedans } = F, maxi = F.maxi * r.fig_volume;
  const e = 0.4, plat = r.fig_dos === 'plat', avant = new Float32Array(nx * ny), arriere = new Float32Array(nx * ny), creux = 1.3 * r.fig_relief, bordure = 1 / (0.35 * maxi + 1e-6), gros = plat ? 1.3 : 1;
  for (let i = 0; i < avant.length; i++) {
    const t = I[i] * r.fig_volume, b = Math.min(1, t * bordure); let z = t * gros; if (P) z = z * (1 + creux * (P[i] - 0.5)) + r.fig_relief * M[i] * b; if (D) z += r.fig_details * D[i] * b;
    avant[i] = z > e ? z : e; arriere[i] = plat || t < e ? -e : -t;
  }
  const pas = F.pas, L = F.longueur, m = contourner(F.s, avant, arriere, nx, ny, e, x => F.x0 + x * pas, y => L - F.y0 - y * pas), pied = { ...F.pied, devant: 0, derriere: 0, noye: 0 }, prise = enfoncement(pied);
  for (let y = Math.max(0, Math.floor(0.85 * pied.haut / pas)); y < ny; y++) for (let x = 0; x < nx; x++) {
    const i = y * nx + x; if (!dedans[i]) continue; if (avant[i] > pied.devant) pied.devant = avant[i]; if (-arriere[i] > pied.derriere) pied.derriere = -arriere[i];
    if (L - F.y0 - y * pas < pied.bas + prise) pied.noye += (avant[i] - arriere[i]) * pas * pas;
  }
  const ligne = Math.floor((L - F.y0 - pied.bas - prise - 1) / pas);          // juste au-dessus du socle
  return { m, r: { ...r, largeur: F.largeur, longueur: L, debout: r.fig_socle || !plat }, pied, silhouette, ligne };
}
function contourner(s, avant, arriere, nx, ny, e, X, Y) {        // « marching squares » : deux faces et un ruban, étanche par construction
  let pleines = 0, mixtes = 0, points = 0;
  for (let y = 0; y < ny - 1; y++) for (let x = 0, i = y * nx; x < nx - 1; x++, i++) { const n = (s[i] > 0) + (s[i + 1] > 0) + (s[i + nx] > 0) + (s[i + nx + 1] > 0); if (n === 4) pleines++; else if (n) mixtes++; if (s[i] > 0) points++; }
  const v = new Float32Array(6 * (points + nx + ny + 2 * mixtes)), f = new Uint32Array(3 * (4 * pleines + 8 * mixtes)), noeud = new Int32Array(nx * ny).fill(-1), coupeH = new Int32Array(nx * ny).fill(-1), coupeV = new Int32Array(nx * ny).fill(-1);
  let nv = 0, nf = 0; const rangs = new Uint32Array(ny);              // rangs : où commencent les faces de chaque ligne
  const ajouter = (x, y, za, zr) => { const i = 6 * nv; v[i] = v[i + 3] = X(x); v[i + 1] = v[i + 4] = Y(y); v[i + 2] = za; v[i + 5] = zr; return nv++; };      // un sommet devant (2i), un derrière (2i + 1)
  const pn = i => { if (noeud[i] < 0) { const x = i % nx; noeud[i] = ajouter(x, (i - x) / nx, avant[i], arriere[i]); } return noeud[i]; };
  const coupe = (i, droite) => { const t = droite ? coupeH : coupeV, j = droite ? i + 1 : i + nx; if (t[i] < 0) { const k = Math.max(0.08, Math.min(0.92, s[i] / (s[i] - s[j]))), x = i % nx, y = (i - x) / nx; t[i] = ajouter(droite ? x + k : x, droite ? y : y + k, e, -e); } return t[i]; };
  const faces = (a, b, c) => { f[nf++] = 2 * a; f[nf++] = 2 * c; f[nf++] = 2 * b; f[nf++] = 2 * a + 1; f[nf++] = 2 * b + 1; f[nf++] = 2 * c + 1; };
  const ruban = (a, b) => { f[nf++] = 2 * a; f[nf++] = 2 * b; f[nf++] = 2 * b + 1; f[nf++] = 2 * a; f[nf++] = 2 * b + 1; f[nf++] = 2 * a + 1; };
  for (let y = 0; y < ny - 1; y++) for (let x = 0, i = y * nx; x < nx - 1; x++, i++) {
    if (!x) rangs[y] = nf; const d = [s[i] > 0, s[i + 1] > 0, s[i + nx + 1] > 0, s[i + nx] > 0], n = d[0] + d[1] + d[2] + d[3]; if (!n) continue;
    if (n === 4) { const a = pn(i), b = pn(i + 1), c = pn(i + nx + 1), g = pn(i + nx); if (Math.abs(avant[i] - avant[i + nx + 1]) <= Math.abs(avant[i + 1] - avant[i + nx])) { faces(a, b, c); faces(a, c, g); } else { faces(b, c, g); faces(b, g, a); } continue; }
    const coins = [i, i + 1, i + nx + 1, i + nx], arete = k => k === 0 ? coupe(i, true) : k === 1 ? coupe(i + 1, false) : k === 2 ? coupe(i + nx, true) : coupe(i, false);
    if (n === 2 && d[0] === d[2]) { for (let k = 0; k < 4; k++) if (d[k]) { const b = arete(k), c = arete((k + 3) % 4); faces(pn(coins[k]), b, c); ruban(b, c); } continue; }
    const p = []; let bord = 0; for (let k = 0; k < 4; k++) { if (d[k]) p.push(pn(coins[k])); if (d[k] !== d[(k + 1) % 4]) { if (d[k]) bord = p.length; p.push(arete(k)); } }
    for (let k = 1; k < p.length - 1; k++) faces(p[0], p[k], p[k + 1]); ruban(p[bord], p[(bord + 1) % p.length]);
  }
  const couvercle = y => {                       // ferme la partie basse quand on la sépare du reste à la ligne y, avec de petites pointes :
    const t = [], pointes = []; let n = 2 * nv;    // sur un couvercle plat, le moteur de solides supprimerait des sommets alignés
    for (let x = 0, i = y * nx; x < nx - 1; x++, i++) {
      if (!(s[i] > 0 || s[i + 1] > 0)) continue; const a = 2 * (s[i] > 0 ? noeud[i] : coupeH[i]), b = 2 * (s[i + 1] > 0 ? noeud[i + 1] : coupeH[i]);
      pointes.push((v[3 * a] + v[3 * b]) / 2, v[3 * a + 1] + (x % 2 ? 0.3 : 0.5), (v[3 * a + 2] + v[3 * b + 2] + v[3 * a + 5] + v[3 * b + 5]) / 4); t.push(a, b, n, b, b + 1, n, b + 1, a + 1, n, a + 1, a, n++);
    }
    return { v: pointes, f: t };
  };
  return { v: v.slice(0, 6 * nv), f: f.slice(0, nf), rangs, couvercle };
}
const enfoncement = pied => Math.max(1.5, 0.035 * pied.haut);
function socleFigurine(pied) {                   // disque ovale ; la figurine s'y enfonce un peu
  const { haut, demi, milieu, devant, derriere } = pied, n = 128, a = Math.max(demi + 4, 0.2 * haut), b = Math.max((devant + derriere) / 2 + 3, 0.17 * haut);
  const y1 = pied.bas + enfoncement(pied), y0 = y1 - 3, z = (devant - derriere) / 2, v = [], f = [], c = 2 * n;
  for (let i = 0; i < n; i++) { const x = milieu + a * Math.cos(2 * Math.PI * i / n), p = z + b * Math.sin(2 * Math.PI * i / n); v.push(x, y0, p, x, y1, p); }
  v.push(milieu, y0, z, milieu, y1, z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(c, 2 * i, 2 * j, c + 1, 2 * j + 1, 2 * i + 1, 2 * j, 2 * i, 2 * i + 1, 2 * j, 2 * i + 1, 2 * j + 1); }
  return { v: Float32Array.from(v), f: Uint32Array.from(f) };
}
function reunir(a, b) {                          // les deux pièces côte à côte, sans calculer leur union
  const v = new Float32Array(a.v.length + b.v.length), f = new Uint32Array(a.f.length + b.f.length), n = a.v.length / 3; v.set(a.v); v.set(b.v, a.v.length); f.set(a.f); for (let i = 0; i < b.f.length; i++) f[a.f.length + i] = b.f[i] + n; return { v, f };
}

/* ---------- maillage ----------  {v: Float32Array (x,y,z…), f: Uint32Array (a,b,c…)} */
function mailler(c) {
  const nx = c.x.length, ny = c.y.length, n = nx * ny, nt = 2 * (nx + ny) - 4, z = c.z;
  const v = new Float32Array(3 * (n + nt + 1)), f = new Uint32Array(3 * (2 * (nx - 1) * (ny - 1) + 3 * nt));
  let p = 0, q = 0;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { v[p++] = c.x[x]; v[p++] = c.y[y]; v[p++] = z[y * nx + x]; }
  for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const a = y * nx + x, b = a + 1, d = a + nx, e = d + 1;
    if (Math.abs(z[a] - z[e]) <= Math.abs(z[b] - z[d])) { f[q] = a; f[q + 1] = b; f[q + 2] = e; f[q + 3] = a; f[q + 4] = e; f[q + 5] = d; }
    else { f[q] = a; f[q + 1] = b; f[q + 2] = d; f[q + 3] = b; f[q + 4] = e; f[q + 5] = d; }
    q += 6;
  }
  const tour = new Uint32Array(nt); let t = 0;
  for (let x = 0; x < nx - 1; x++) tour[t++] = x;
  for (let y = 0; y < ny - 1; y++) tour[t++] = y * nx + nx - 1;
  for (let x = nx - 1; x > 0; x--) tour[t++] = (ny - 1) * nx + x;
  for (let y = ny - 1; y > 0; y--) tour[t++] = y * nx;
  for (let i = 0; i < nt; i++) {
    const s = (i + 1) % nt, b = n + i, bs = n + s;
    v[p++] = v[3 * tour[i]]; v[p++] = v[3 * tour[i] + 1]; v[p++] = 0;
    f[q++] = b; f[q++] = bs; f[q++] = tour[s]; f[q++] = b; f[q++] = tour[s]; f[q++] = tour[i]; f[q++] = n + nt; f[q++] = bs; f[q++] = b;
  }
  v[p++] = (c.x[0] + c.x[nx - 1]) / 2; v[p++] = (c.y[0] + c.y[ny - 1]) / 2; v[p] = 0;
  return { v, f };
}

function anneau(r) {
  const R0 = r.anneau_trou / 2, R = R0 + r.anneau_paroi, bord = r.longueur + marge(r), g = -marge(r), d = r.largeur + marge(r);
  let cx = (g + d) / 2; if (d - g > 2 * R) cx = g + R + r.anneau_position * (d - g - 2 * R);
  const cy = bord + R0 + 1, pied = bord - RECOUVREMENT, contour = [[cx + R, pied]], trou = [];
  for (let i = 0; i <= 64; i++) contour.push([cx + R * Math.cos(Math.PI * i / 64), cy + R * Math.sin(Math.PI * i / 64)]);
  contour.push([cx - R, pied]);
  for (let i = 0; i < 96; i++) trou.push([cx + R0 * Math.cos(-Math.PI * i / 48), cy + R0 * Math.sin(-Math.PI * i / 48)]);
  const plan = new solides.CrossSection([contour, trou], 'Positive');
  const s = plan.extrude(r.mode === 'paliers' ? caler(r.anneau_epaisseur, r) : r.anneau_epaisseur); plan.delete();
  return s;
}

function souder(v, f) {                          // un STL ne connaît que les positions : sommets confondus = un seul
  const n = v.length / 3, bits = new Uint32Array(Float32Array.from(v, x => x + 0).buffer), taille = 2 ** Math.ceil(Math.log2(n * 2 + 2));
  const table = new Int32Array(taille).fill(-1), numero = new Uint32Array(n), w = new Float32Array(v.length); let m = 0;
  for (let i = 0; i < n; i++) {
    const a = bits[3 * i], b = bits[3 * i + 1], c = bits[3 * i + 2];
    let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)); h = (h ^ (h >>> 15)) & (taille - 1);
    for (; ; h = (h + 1) & (taille - 1)) {
      const j = table[h];
      if (j < 0) { table[h] = i; numero[i] = m; w[3 * m] = v[3 * i]; w[3 * m + 1] = v[3 * i + 1]; w[3 * m + 2] = v[3 * i + 2]; m++; break; }
      if (bits[3 * j] === a && bits[3 * j + 1] === b && bits[3 * j + 2] === c) { numero[i] = numero[j]; break; }
    }
  }
  const g = new Uint32Array(f.length); let q = 0;
  for (let i = 0; i < f.length; i += 3) { const a = numero[f[i]], b = numero[f[i + 1]], c = numero[f[i + 2]]; if (a !== b && b !== c && c !== a) { g[q++] = a; g[q++] = b; g[q++] = c; } }
  return { v: w.slice(0, 3 * m), f: g.slice(0, q) };
}

function estEtanche(m) {                         // chaque arête parcourue une fois dans un sens, une fois dans l'autre
  const n = m.v.length / 3, f = m.f, debut = new Uint32Array(n + 2), liste = new Uint32Array(f.length);
  for (let i = 0; i < f.length; i++) { const q = f[i % 3 === 2 ? i - 2 : i + 1]; debut[Math.min(f[i], q) + 2]++; }
  for (let i = 2; i < n + 2; i++) debut[i] += debut[i - 1];
  for (let i = 0; i < f.length; i++) { const p = f[i], q = f[i % 3 === 2 ? i - 2 : i + 1]; liste[debut[Math.min(p, q) + 1]++] = p < q ? 2 * q : 2 * p + 1; }
  for (let p = 0; p < n; p++) for (let i = debut[p]; i < debut[p + 1]; i++) {      // rangées au plus petit de leurs deux sommets
    let meme = 0, oppose = 0; for (let j = debut[p]; j < debut[p + 1]; j++) { if (liste[j] === liste[i]) meme++; else if ((liste[j] ^ liste[i]) === 1) oppose++; }
    if (meme !== 1 || oppose !== 1) return false;
  }
  return true;
}

function volumeSous(m, plafond = Infinity) {     // mm3, flux de min(z, plafond) à travers la surface
  const { v, f } = m; let t = 0;
  for (let i = 0; i < f.length; i += 3) {
    const a = 3 * f[i], b = 3 * f[i + 1], c = 3 * f[i + 2];
    t += ((v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[b + 1] - v[a + 1]) * (v[c] - v[a])) *
      (Math.min(v[a + 2], plafond) + Math.min(v[b + 2], plafond) + Math.min(v[c + 2], plafond));
  }
  return t / 6;
}

function decouperZ(m, niveaux) {                 // coupe les triangles aux hauteurs données, sans ouvrir la surface
  let v = Array.from(m.v), f = Array.from(m.f);
  for (const zc of niveaux) {
    const signe = i => { const e = v[3 * i + 2] - zc; return Math.abs(e) < 1e-4 ? 0 : Math.sign(e); };
    const g = [], milieux = new Map(), n = v.length / 3;
    const milieu = (a, b) => {
      if (a > b) [a, b] = [b, a];
      const cle = a * n * 4 + b; let i = milieux.get(cle);
      if (i === undefined) {
        const t = (zc - v[3 * a + 2]) / (v[3 * b + 2] - v[3 * a + 2]); i = v.length / 3; milieux.set(cle, i);
        v.push(Math.fround(v[3 * a] + t * (v[3 * b] - v[3 * a])), Math.fround(v[3 * a + 1] + t * (v[3 * b + 1] - v[3 * a + 1])), Math.fround(zc));
      }
      return i;
    };
    for (let i = 0; i < f.length; i += 3) {
      const s = [signe(f[i]), signe(f[i + 1]), signe(f[i + 2])];
      if (Math.min(...s) >= 0 || Math.max(...s) <= 0) { g.push(f[i], f[i + 1], f[i + 2]); continue; }
      const pose = s.indexOf(0), k = pose >= 0 ? pose : s.indexOf(-(s[0] + s[1] + s[2]));
      const p = f[i + k], q = f[i + (k + 1) % 3], t = f[i + (k + 2) % 3];
      if (pose >= 0) { const a = milieu(q, t); g.push(p, q, a, p, a, t); }
      else { const a = milieu(p, q), b = milieu(p, t); g.push(p, a, b, a, q, t, a, t, b); }
    }
    f = g;
  }
  return { v: Float32Array.from(v), f: Uint32Array.from(f) };
}
function etagesFaces(m, hauts) {
  const e = new Uint8Array(m.f.length / 3);
  for (let i = 0; i < e.length; i++) {
    const z = [0, 1, 2].map(k => m.v[3 * m.f[3 * i + k] + 2]), milieu = (Math.min(...z) + Math.max(...z)) / 2 - 1e-3;
    let k = 0; while (k < hauts.length - 1 && hauts[k] < milieu) k++; e[i] = k;
  }
  return e;
}

/* ---------- modèle complet ---------- */
function verifier(r) {
  const ok = (test, texte) => { if (!test) throw new Error(texte); };
  ok(r.largeur > 0 && r.longueur > 0 && (r.natif || r.pas > 0), 'La largeur et la longueur doivent être positives.');
  ok(r.mode !== 'lithophanie' || (r.ep_min > 0 && r.ep_min <= r.ep_max), "L'épaisseur des blancs doit être plus petite que celle des noirs.");
  ok(r.mode !== 'figurine' || r.fig_taille > 0, 'La taille doit être positive.');
  ok(r.mode !== 'relief' || r.base > 0, "L'épaisseur de la base doit être positive.");
}
function generer(src, r, palette, pas, progres = () => { }, sujet = null, retouche = null) {
  verifier(r);
  if (r.mode === 'figurine') return genererFigurine(src, r, sujet, retouche, pas, progres);
  if (r.mode === 'paliers') r = { ...r, debout: false };
  const [nx, ny] = tailleGrille(src, r, pas);
  progres(0.05, "Préparation de l'image…");
  const champ = construireChamp(src, r, palette, nx, ny);
  progres(0.35, 'Construction du maillage…');
  let m = mailler(champ);
  if (r.finition === 'anneau' && !solides) throw new Error("L'anneau de porte-clés ne peut pas être ajouté sur ce navigateur.");
  if (solides && (r.mode === 'paliers' || r.finition === 'anneau')) {
    progres(0.5, r.mode === 'paliers' ? 'Allègement des zones plates…' : "Ajout de l'anneau…");
    let s = new solides.Manifold(new solides.Mesh({ numProp: 3, vertProperties: m.v, triVerts: m.f })); m = null;
    const suite = t => { s.delete(); s = t; };
    if (r.mode === 'paliers') suite(s.simplify(0.002));
    if (r.finition === 'anneau') { const a = anneau(r); suite(s.add(a)); a.delete(); }
    const b = s.getMesh(); m = souder(b.vertProperties, b.triVerts); s.delete();
  }
  progres(0.75, "Contrôle de l'étanchéité…");
  return mesurer(m, r, pas === undefined);
}
function extraire(v, f) {                        // seulement les sommets utilisés par ces faces
  const numero = new Int32Array(v.length / 3).fill(-1), g = new Uint32Array(f.length), w = []; let n = 0;
  for (let i = 0; i < f.length; i++) { const a = f[i]; if (numero[a] < 0) { numero[a] = n++; w.push(v[3 * a], v[3 * a + 1], v[3 * a + 2]); } g[i] = numero[a]; }
  return { v: Float32Array.from(w), f: g };
}
const joindre = (a, b) => { const c = new a.constructor(a.length + b.length); c.set(a); c.set(b, a.length); return c; };
function unir(x, y) {
  const [a, b] = [x, y].map(m => new solides.Manifold(new solides.Mesh({ numProp: 3, vertProperties: m.v, triVerts: m.f }))), c = a.add(b), t = c.getMesh(); a.delete(); b.delete(); c.delete(); return { v: t.vertProperties, f: t.triVerts };
}
function poserSurSocle(m, base, ligne) {         // seul le bas de la figurine est uni au socle : le reste n'y touche pas
  if (ligne > 1 && ligne < m.rangs.length - 1) {
    const k = m.rangs[ligne], ferme = m.couvercle(ligne);
    if (k && ferme.f.length) {
      const u = unir(extraire(joindre(m.v, ferme.v), joindre(m.f.subarray(k), ferme.f)), base), y = m.v[3 * ferme.f[0] + 1] + 1e-4, g = new Uint32Array(u.f.length); let n = 0;
      for (let i = 0; i < u.f.length; i += 3) { const a = u.f[i], b = u.f[i + 1], c = u.f[i + 2]; if (u.v[3 * a + 1] < y && u.v[3 * b + 1] < y && u.v[3 * c + 1] < y) { g[n++] = a; g[n++] = b; g[n++] = c; } }
      const tout = reunir({ v: m.v, f: m.f.subarray(0, k) }, { v: u.v, f: g.subarray(0, n) }), s = souder(tout.v, tout.f); if (estEtanche(s)) return { ...s, etanche: true };
    }
  }
  const t = unir(m, base); return souder(t.v, t.f);
}
function genererFigurine(src, r, sujet, retouche, pasApercu, progres) {
  progres(0.05, 'Mise en volume…');
  const fin = r.natif ? 0.15 : r.pas, fig = figurine(src, r, sujet, retouche, pasApercu ? Math.max(fin, r.fig_taille / pasApercu) : fin, !!pasApercu); let { m } = fig, moins = 0;
  if (r.fig_socle) {
    const base = socleFigurine(fig.pied);
    if (pasApercu || !solides) { m = reunir(m, base); moins = fig.pied.noye; }      // à l'écran la différence ne se voit pas
    else {
      progres(0.45, 'Ajout du socle…'); m = poserSurSocle(m, base, fig.ligne);
    }
  }
  progres(0.75, "Contrôle de l'étanchéité…");
  return { ...mesurer(m, fig.r, !pasApercu, moins), silhouette: fig.silhouette };
}
function mesurer(m, r, controler = true, moins = 0) {        // moins : mm3 comptés deux fois
  const etanche = controler ? m.etanche || estEtanche(m) : null, volumes = [];
  let bas = [Infinity, Infinity, Infinity], haut = [-Infinity, -Infinity, -Infinity], coupe = null;
  for (let i = 0; i < m.v.length; i++) { const k = i % 3, x = m.v[i]; if (x < bas[k]) bas[k] = x; if (x > haut[k]) haut[k] = x; }
  if (r.mode === 'paliers') {
    const h = hauteursPaliers(r); coupe = decouperZ(m, h.slice(0, -1)); let avant = 0;
    h.forEach((z, i) => { const t = volumeSous(coupe, i === h.length - 1 ? Infinity : z); volumes.push((t - avant) / 1000); avant = t; });
  }
  const t = haut.map((x, k) => x - bas[k]), volume = (volumeSous(m) - moins) / 1000;
  return { m, coupe, r, bas, haut, etanche, volume, poids: volume * DENSITE_PLA, leger: r.mode === 'figurine' ? poidsLeger(m, volume) : 0, volumes, dimensions: r.debout ? [t[0], t[2], t[1]] : t };
}
function poidsLeger(m, volume) {                 // deux parois de 0,42 mm et 15 % de remplissage
  const { v, f } = m; let t = 0;
  for (let i = 0; i < f.length; i += 3) {
    const a = 3 * f[i], b = 3 * f[i + 1], c = 3 * f[i + 2], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    t += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
  }
  const coque = Math.min(volume, t * 0.84 / 1000); return DENSITE_PLA * (coque + 0.15 * (volume - coque));
}
function orienter(mod, v) {                      // centré sur le plateau, posé en Z = 0, debout si demandé
  const { bas, haut, r } = mod, cx = (bas[0] + haut[0]) / 2, cy = (bas[1] + haut[1]) / 2, cz = (bas[2] + haut[2]) / 2, o = new Float32Array(v.length);
  for (let i = 0; i < v.length; i += 3) {
    o[i] = v[i] - cx;
    if (r.debout) { o[i + 1] = cz - v[i + 2]; o[i + 2] = v[i + 1] - bas[1]; } else { o[i + 1] = v[i + 1] - cy; o[i + 2] = v[i + 2] - bas[2]; }
  }
  return o;
}
const horsGabarit = d => ['largeur', 'profondeur', 'hauteur'].map((nom, i) => d[i] > VOLUME_AD5X[i] + 1e-3 ? `${nom} ${d[i].toFixed(1).replace('.', ',')} mm` : '').filter(Boolean);

function couleursSommets(src, mod) {             // couleur de l'image à chaque sommet, gris clair en dehors
  const { m: { v }, r } = mod, c = new Uint8Array(v.length).fill(205);
  for (let i = 0; i < v.length; i += 3) {
    const u = v[i] / r.largeur, w = 1 - v[i + 1] / r.longueur;
    if (u < -1e-5 || u > 1 + 1e-5 || w < -1e-5 || w > 1 + 1e-5) continue;
    const p = 4 * (Math.max(0, Math.min(src.h - 1, Math.round(w * (src.h - 1)))) * src.w + Math.max(0, Math.min(src.w - 1, Math.round(u * (src.w - 1)))));
    c[i] = src.d[p]; c[i + 1] = src.d[p + 1]; c[i + 2] = src.d[p + 2];
  }
  return c;
}

/* ---------- fichiers ---------- */
function ecrireSTL(mod) {
  const v = orienter(mod, mod.m.v), f = mod.m.f, n = f.length / 3, tampon = new ArrayBuffer(84 + 50 * n), d = new DataView(tampon);
  new Uint8Array(tampon, 0, 80).fill(32).set(new TextEncoder().encode('Image3D AD5X - STL binaire - mm'));
  d.setUint32(80, n, true);
  for (let i = 0, p = 84; i < f.length; i += 3, p += 50) {
    const a = 3 * f[i], b = 3 * f[i + 1], c = 3 * f[i + 2];
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z) || 1;
    d.setFloat32(p, x / l, true); d.setFloat32(p + 4, y / l, true); d.setFloat32(p + 8, z / l, true);
    for (let k = 0, q = p + 12; k < 3; k++) { const s = k ? (k === 1 ? b : c) : a; for (let j = 0; j < 3; j++, q += 4) d.setFloat32(q, v[s + j], true); }
  }
  return new Uint8Array(tampon);
}
function ecrireOBJ(mod, nom, couleurs, src, bobines) {
  const { r } = mod, paliers = couleurs && r.mode === 'paliers', m = paliers ? mod.coupe : mod.m, v = orienter(mod, m.v), f = m.f;
  const morceaux = [], code = new TextEncoder(); let t = [`# Image3D AD5X - unites : mm\n${paliers ? `mtllib ${nom}.mtl\n` : ''}o modele\n`];
  const vider = force => { if (force || t.length > 50000) { morceaux.push(code.encode(t.join(''))); t = []; } };
  const c = couleurs && !paliers ? couleursSommets(src, mod) : null;
  for (let i = 0; i < v.length; i += 3) {
    t.push(`v ${v[i].toFixed(5)} ${v[i + 1].toFixed(5)} ${v[i + 2].toFixed(5)}${c ? ` ${(c[i] / 255).toFixed(3)} ${(c[i + 1] / 255).toFixed(3)} ${(c[i + 2] / 255).toFixed(3)}` : ''}\n`); vider();
  }
  const face = i => { t.push(`f ${f[i] + 1} ${f[i + 1] + 1} ${f[i + 2] + 1}\n`); vider(); };
  const fichiers = [];
  if (paliers) {
    const e = etagesFaces(m, hauteursPaliers(r)); let mtl = '';
    r.couches.forEach((k, j) => {
      const mat = `etage${j + 1}_bobine${k.bobine + 1}`; t.push(`usemtl ${mat}\n`);
      for (let i = 0; i < e.length; i++) if (e[i] === j) face(3 * i);
      mtl += `newmtl ${mat}\nKd ${bobines[k.bobine].map(x => (x / 255).toFixed(4)).join(' ')}\nKa 0 0 0\nKs 0 0 0\nd 1\n\n`;
    });
    fichiers.push({ nom: nom + '.mtl', d: code.encode(mtl) });
  } else for (let i = 0; i < f.length; i += 3) face(i);
  vider(true);
  const d = new Uint8Array(morceaux.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of morceaux) { d.set(x, p); p += x.length; }
  return [{ nom: nom + '.obj', d }, ...fichiers];
}

const NOMS = { noir: [20, 20, 22], blanc: [245, 245, 245], gris: [128, 128, 128], 'gris clair': [200, 200, 200], rouge: [215, 35, 35], orange: [245, 130, 30],
  jaune: [250, 215, 40], vert: [40, 165, 70], 'vert clair': [150, 215, 110], bleu: [30, 85, 205], 'bleu ciel': [110, 185, 240], violet: [120, 60, 170],
  rose: [245, 130, 175], marron: [115, 70, 40], beige: [225, 200, 165] };
function nomCouleur(rvb) { const l = labDe(rvb); return Object.keys(NOMS).sort((a, b) => ecart2(labDe(NOMS[a]), 0, l) - ecart2(labDe(NOMS[b]), 0, l))[0]; }

function texteFiche(mod, bobines, nom) {
  const { r, dimensions: d } = mod, f2 = v => v.toFixed(2), trait = '-'.repeat(60);
  const titre = r.mode === 'figurine' ? 'Figurine' : r.mode === 'paliers' ? 'Multi-couleurs par paliers (IFS)' : r.mode === 'lithophanie' ? 'Lithophanie' : r.type_relief === 'gravure' ? 'Gravure' : 'Bas-relief';
  const t = ["Image3D AD5X - fiche d'impression", '='.repeat(60), '', `Modèle        : ${nom}`, `Mode          : ${titre}`,
    `Dimensions    : ${d.map(f2).join(' x ')} mm (X x Y x Z)`, `Volume        : ${f2(mod.volume)} cm3`,
    `Poids de PLA  : ${mod.poids.toFixed(1)} g si la pièce est pleine (remplissage 100 %, sans la purge)`];
  if (mod.leger) t.push(`                environ ${mod.leger.toFixed(0)} g avec 2 parois et 15 % de remplissage (sans les supports)`);
  const trop = horsGabarit(d);
  if (trop.length) t.push('', "!! ATTENTION : la pièce dépasse le volume de l'AD5X (220 x 220 x 220 mm) : " + trop.join(', '));
  t.push('', 'Réglages conseillés dans le slicer', trait);
  const brim = r.debout ? '- Pièce debout : ajouter une bordure (brim) de 5 mm.' : '- Poser la pièce à plat, sans support.';
  if (r.mode === 'paliers') {
    const plan = planCouleurs(r);
    t.push(`- Hauteur de la première couche : ${f2(r.premiere_couche)} mm  (à respecter exactement)`, `- Hauteur de couche             : ${f2(r.hauteur_couche)} mm  (à respecter exactement)`,
      '- Hauteur de couche variable    : désactivée', '- Remplissage                   : 100 %', '- Poser la pièce à plat, sans support.', '', 'Couleurs, du bas vers le haut', trait);
    plan.forEach((p, k) => {
      const b = p.couche.bobine;
      t.push(`Étage ${k + 1} : bobine ${b + 1} (${nomCouleur(bobines[b])})`,
        `          Z de ${f2(p.z_debut)} à ${f2(p.z_fin)} mm, couches ${p.premiere} à ${p.derniere}, environ ${(mod.volumes[k] * DENSITE_PLA).toFixed(1)} g`);
    });
    t.push('', 'Changements de filament', trait, `Départ : bobine ${plan[0].couche.bobine + 1} (à choisir comme filament de l'objet).`);
    let n = 0;
    plan.slice(1).forEach((p, k) => {
      const b = p.couche.bobine;
      if (b === plan[k].couche.bobine) { t.push(`Z = ${f2(p.z_debut)} mm : rien à faire, on reste sur la bobine ${b + 1}.`); return; }
      t.push(`${++n}) Z = ${f2(p.z_debut)} mm : passer à la bobine ${b + 1}.`, `   Dans l'aperçu, choisir la couche ${p.premiere} (Z affiché : ${f2(p.z_affiche)} mm).`);
    });
    t.push('', `Nombre de changements : ${n}`, '', 'Comment faire dans le slicer', trait, "1. Importer le STL et choisir la bobine de départ pour l'objet.",
      "2. Découper (« Trancher »), puis ouvrir l'aperçu.", '3. Amener le curseur vertical des couches sur la couche indiquée.',
      '4. Clic droit sur le « + » du curseur, « Changer de filament », choisir la bobine.', '5. Refaire pour chaque changement, puis découper à nouveau.');
  } else if (r.mode === 'lithophanie') t.push(`- Épaisseur : ${f2(r.ep_min)} mm pour les blancs, ${f2(r.ep_max)} mm pour les noirs.`, '- Filament blanc ou très clair, remplissage 100 %.', '- Hauteur de couche : 0.12 mm.', brim);
  else if (r.mode === 'figurine') t.push('- Hauteur de couche : 0.12 mm.', '- Remplissage : 15 %, 2 ou 3 parois.',
    ...(r.debout ? ['- Supports : arborescents (« arbre »), à partir de 45°.', '- Ajouter une bordure (brim) de 5 mm.', '- Retirer les supports par petits morceaux, à la pince.'] : ['- Posée sur son dos plat, sans support.']));
  else t.push('- Hauteur de couche : 0.12 à 0.20 mm.', '- Remplissage : 15 à 20 %, 4 couches pleines dessus.', brim);
  return '\ufeff' + t.join('\r\n') + '\r\n';
}

async function zipper(fichiers) {
  const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = d => { let c = ~0; for (let i = 0; i < d.length; i++) c = table[(c ^ d[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const date = new Date(), jour = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(), heure = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const blocs = [], index = []; let position = 0;
  for (const { nom, d } of fichiers) {
    let z = d, methode = 0;
    if (typeof CompressionStream !== 'undefined') try { z = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); methode = 8; } catch (e) { z = d; }
    const n = new TextEncoder().encode(nom), champs = [20, 0x800, methode, heure, jour], somme = crc(d);
    const t = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    t.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
    champs.forEach((x, i) => { t.setUint16(4 + 2 * i, x, true); c.setUint16(6 + 2 * i, x, true); });
    [somme, z.length, d.length].forEach((x, i) => { t.setUint32(14 + 4 * i, x, true); c.setUint32(16 + 4 * i, x, true); });
    t.setUint16(26, n.length, true); c.setUint16(28, n.length, true); c.setUint32(42, position, true);
    blocs.push(new Uint8Array(t.buffer), n, z); index.push(new Uint8Array(c.buffer), n); position += 30 + n.length + z.length;
  }
  const taille = index.reduce((s, x) => s + x.length, 0), fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true); fin.setUint32(12, taille, true); fin.setUint32(16, position, true);
  return new Blob([...blocs, ...index, new Uint8Array(fin.buffer)], { type: 'application/zip' });
}

/* ---------- affichage ---------- */
function uni(n) { const c = new Uint8Array(n); for (let i = 0; i < n; i += 3) { c[i] = 236; c[i + 1] = 232; c[i + 2] = 222; } return c; }
function preparerVue(mod, bobines) {
  const { r } = mod;
  if (r.mode === 'paliers') {                    // une couleur par triangle
    const m = mod.coupe, o = orienter(mod, m.v), e = etagesFaces(m, hauteursPaliers(r)), v = new Float32Array(m.f.length * 3), c = new Uint8Array(m.f.length * 3);
    for (let i = 0; i < m.f.length; i++) { const k = bobines[r.couches[e[(i / 3) | 0]].bobine]; for (let j = 0; j < 3; j++) { v[3 * i + j] = o[3 * m.f[i] + j]; c[3 * i + j] = k[j]; } }
    return { v, c, f: null, lumineux: false };
  }
  if (r.mode === 'figurine') return { v: orienter(mod, mod.m.v), c: uni(mod.m.v.length), f: mod.m.f, lumineux: false };
  const { v, f } = mod.m, c = new Uint8Array(v.length), litho = r.mode === 'lithophanie', h = mod.haut[2], teinte = litho ? [255, 236, 200] : [236, 232, 222];
  for (let i = 0; i < v.length; i += 3) {
    const z = v[i + 2], l = litho ? (z <= 0 ? 0.15 : Math.exp(-1.1 * Math.max(0, z - r.ep_min))) : 0.6 + 0.4 * z / h;
    for (let j = 0; j < 3; j++) c[i + j] = l * teinte[j];
  }
  return { v: orienter(mod, v), c, f, lumineux: litho };
}
function imageApres(src, r, palette, bobines) {
  const k = Math.min(700, Math.max(src.w, src.h)) / Math.max(r.largeur, r.longueur), nx = Math.max(2, Math.round(r.largeur * k)), ny = Math.max(2, Math.round(r.longueur * k));
  const a = pretraiter(src, r, nx, ny), d = new Uint8ClampedArray(nx * ny * 4), e = r.mode === 'paliers' ? etages(a, nx, ny, palette, r) : null;
  for (let i = 0; i < nx * ny; i++) { const c = e ? bobines[r.couches[e[i]].bobine] : null; for (let j = 0; j < 3; j++) d[4 * i + j] = c ? c[j] : a[i] * 255; d[4 * i + 3] = 255; }
  return { w: nx, h: ny, d };
}
function imageDecoupe(src, { w, h, m }) {       // la photo, assombrie hors du sujet, avec un trait au bord
  const a = redimensionner(src, 3, w, h), d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, bord = m[i] && ((x && !m[i - 1]) || (x < w - 1 && !m[i + 1]) || (i >= w && !m[i - w]) || (i < w * (h - 1) && !m[i + w]));
    for (let j = 0; j < 3; j++) d[4 * i + j] = bord ? [255, 122, 102][j] : m[i] ? a[3 * i + j] * 255 : a[3 * i + j] * 50 + [10, 31, 34][j]; d[4 * i + 3] = 255;
  }
  return { w, h, d };
}
function reglerCouches(src, r, auto, bobines) {
  if (r.mode !== 'paliers') return { r, palette: null };
  const palette = calculerPalette(src, r);
  if (auto) { const choix = associerBobines(palette, bobines); r = { ...r, couches: r.couches.map(c => ({ ...c, bobine: choix[c.rang] })) }; }
  return { r, palette };
}

/* ---------- dialogue avec la page ---------- */
if (typeof WorkerGlobalScope !== 'undefined') {
  let pleine = null, petite = null, pret = null, sujet = null, retouche = null, modele = null, tour = 0, enCours = null, fini = null;      // fini : la dernière pièce fine, prête pour le fichier
  const resume = (mod, final, src) => ({ dimensions: mod.dimensions, volume: mod.volume, poids: mod.poids, leger: mod.leger, volumes: mod.volumes, etanche: mod.etanche, final, trop: horsGabarit(mod.dimensions),
    ...(final || mod.r.mode === 'figurine' ? { sommets: mod.m.v.length / 3, triangles: mod.m.f.length / 3 } : compter(...tailleGrille(src, mod.r), mod.r)) });
  const souffler = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); setTimeout(ok); }; c.port2.postMessage(0); });      // laisse passer les messages arrivés entre-temps
  async function pieceFine(q) {
    const M = await modele, cle = JSON.stringify([q.r, q.auto, q.bobines]); if (fini && fini.M === M && fini.cle === cle) return fini.mod; fini = null;
    const moi = tour, g = genererSculpture(M, q.r, q.cases || CASES_MAXI, q.auto, q.bobines);
    for (;;) { const x = g.next(); if (x.done) { fini = { M, cle, mod: x.value }; return x.value; } postMessage({ type: 'progres', fraction: 0.85 * x.value[0], texte: x.value[1] }); await souffler(); if (moi !== tour) return null; }
  }
  onmessage = async ({ data: q }) => {
    try {
      if (['modele', 'apercu', 'affiner'].includes(q.type)) tour++;      // arrête la pièce fine en cours : un réglage a changé
      if (q.type === 'moteur') { pret = Module({ wasmBinary: q.wasm }).then(s => { s.setup(); solides = s; }, () => { /* pas de WebAssembly ici : on s'en passe */ }); await pret; return; }
      await pret;
      if (q.type === 'sujet') { sujet = q.sujet; return; }
      if (q.type === 'relief') { if (sujet) sujet.relief = q.relief; return; }
      if (q.type === 'retouche') { retouche = q.retouche; return; }
      if (q.type === 'masque') {                 // détourage seul, pour la sculpture : la photo de face, ou une autre vue envoyée avec la demande
        const image = q.image || petite, silhouette = q.image ? decouper(image, q, q.sujet, null) : detourer(image, q, sujet, retouche), apres = q.image ? null : imageDecoupe(image, silhouette); postMessage({ type: 'masque', numero: q.numero, silhouette, apres }); return;
      }
      if (q.type === 'modele') {
        // vues : photos dont le modèle doit épouser les contours ; forme : résultat déjà calculé, rangé avec le modèle
        let contours = null, habille = false; dernierVolume = dernierFin = fini = null; modele = lireModele(q.tampon).then(async m => {
          if (q.vues) try { contours = epouserPhotos(m, q.vues, v => postMessage({ type: 'epouse', v: 0.7 * v })); if (contours.scores.length) habille = habiller(m, q.vues, contours); } catch (e) { console.warn(e); }      // repart toujours du modèle de l'IA, pas d'une forme déjà corrigée
          const garde = !(contours && contours.scores.length);       // sinon, on remet ce qui était rangé avec le modèle
          if (garde && q.forme && q.forme.length === m.v.length) m.v.set(q.forme);
          if (garde && q.textures && m.groupes) await Promise.all(m.groupes.map(async (g, i) => { if (g.image && q.textures[i]) g.image = { ...await decoderImage(q.textures[i], q.textures[i].type), habillee: true }; }));
          if (garde && q.teintes && q.teintes.length === m.v.length) { m.c = Float32Array.from(q.teintes, x => x / 255); m.groupes ||= [{ debut: 0, nombre: m.f.length, image: null }]; m.uv ||= new Float32Array(m.v.length / 3 * 2); }
          return m;
        }); modele.catch(() => { /* signalé ci-dessous */ }); const m = await modele; if (!q.numero) return;
        const textures = habille && m.groupes.some(g => g.image && g.image.habillee) ? await Promise.all(m.groupes.map(({ image: i }) => { if (!i || !i.habillee) return null; const c = new OffscreenCanvas(i.w, i.h); c.getContext('2d').putImageData(new ImageData(i.d, i.w, i.h), 0, 0); return c.convertToBlob({ type: 'image/webp', quality: 0.93 }); })) : null;
        const v = new Float32Array(m.v.length); for (let i = 0; i < v.length; i += 3) { v[i] = m.v[i]; v[i + 1] = -m.v[i + 2]; v[i + 2] = m.v[i + 1]; } postMessage({ type: 'modele', numero: q.numero, forme: contours && contours.scores.length ? m.v : null, textures, teintes: habille && !textures ? Uint8Array.from(m.c, x => 255 * x) : null, contours: contours && { scores: contours.scores.map(s => [s.nom, s.apres]), ecartees: contours.ecartees.map(s => s.nom) }, vue: { v, f: m.f, uv: m.uv, c: m.c, groupes: m.groupes } }, [v.buffer]); return;
      }
      if (q.type === 'image') {
        sujet = retouche = derniereDecoupe = dernieresFormes = null;
        pleine = { w: q.w, h: q.h, d: new Uint8ClampedArray(q.d) };
        const k = Math.min(1, 800 / Math.max(q.w, q.h)), w = Math.max(2, Math.round(q.w * k)), h = Math.max(2, Math.round(q.h * k));
        if (k === 1) { petite = pleine; return; }
        const a = redimensionner(pleine, 3, w, h), d = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) { for (let j = 0; j < 3; j++) d[4 * i + j] = a[3 * i + j] * 255; d[4 * i + 3] = 255; }
        petite = { w, h, d }; return;
      }
      if (q.r.mode === 'sculpture' && q.type === 'apercu') {
        const mod = finir(genererSculpture(await modele, q.r, CASES_APERCU, q.auto, q.bobines)), vue = vueSculpture(mod, q.bobines);
        postMessage({ type: 'apercu', rev: q.rev, couches: mod.r.couches, palette: mod.palette ? mod.palette.map(p => p.rvb) : null, plan: null, apres: null, vue, cadre: null, stats: resume(mod, false, pleine) }, [vue.v.buffer, vue.c.buffer]); return;
      }
      if (q.type === 'affiner') {                // la vraie pièce, aussi fine que le fichier, calculée par petites étapes dès que l'aperçu est affiché
        const mod = await (enCours = pieceFine(q)); if (!mod) return; const vue = vueSculpture(mod, q.bobines);
        postMessage({ type: 'affine', rev: q.rev, vue, stats: resume(mod, true, pleine) }, [vue.v.buffer, vue.c.buffer]); return;
      }
      const { r, palette } = reglerCouches(petite, q.r, q.auto, q.bobines);
      if (q.type === 'apercu') {
        const fig = r.mode === 'figurine', [nx] = tailleGrille(pleine, r);
        const apres = fig ? imageDecoupe(petite, detourer(petite, r, sujet, retouche)) : imageApres(petite, r, palette, q.bobines);
        const mod = fig ? generer(petite, r, null, 260, undefined, sujet, retouche) : generer(petite, r, palette, Math.max(r.largeur / (nx - 1), Math.max(r.largeur, r.longueur) / 320)), vue = preparerVue(mod, q.bobines);
        postMessage({ type: 'apercu', rev: q.rev, couches: r.couches, palette: palette && palette.map(p => p.rvb), plan: r.mode === 'paliers' ? planCouleurs(r) : null, apres, vue, cadre: fig ? cadrer(mod.silhouette) : null, stats: resume(mod, false, pleine) },
          [apres.d.buffer, vue.v.buffer, vue.c.buffer]);
      } else if (q.type === 'final') {
        dernieresFormes = null; const dire = (fraction, texte) => postMessage({ type: 'progres', fraction, texte });
        if (enCours) await enCours.catch(() => { }); const M = r.mode === 'sculpture' ? await modele : null, mod = M ? await pieceFine(q) : generer(pleine, r, palette, undefined, dire, sujet, retouche), fichiers = [];
        if (!mod) return; const vue = M && !q.vu ? vueSculpture(mod, q.bobines) : null;      // vu : la page montre déjà cette pièce
        dire(0.85, 'Écriture des fichiers…');
        if (q.veut.stl) fichiers.push(...(mod.parts ? fichiersSculpture(mod, q.bobines) : [{ nom: q.nom + '.stl', d: ecrireSTL(mod) }]));
        if (q.veut.obj) fichiers.push(...ecrireOBJ(mod, q.nom, q.veut.couleurs && !M, pleine, q.bobines));
        if (M && q.veut.glb && M.glb) fichiers.push({ nom: q.nom + '_original.glb', d: new Uint8Array(M.glb) });
        if (q.veut.txt) fichiers.push({ nom: q.nom + '.txt', d: new TextEncoder().encode(texteFiche(mod, q.bobines, q.nom)) });
        dire(0.93, 'Préparation…');
        const seul = fichiers.length === 1 && !q.veut.obj, blob = seul ? new Blob([fichiers[0].d], { type: 'application/octet-stream' }) : await zipper(fichiers);
        postMessage({ type: 'final', rev: q.rev, blob, nom: seul ? fichiers[0].nom : q.nom + '.zip', contenu: fichiers.map(f => f.nom), vue, stats: resume(mod, true, pleine) }, vue ? [vue.v.buffer, vue.c.buffer] : []);
      }
    } catch (e) {
      const plantage = typeof WebAssembly === 'object' && e instanceof WebAssembly.RuntimeError, memoire = !plantage && (e instanceof RangeError || /memory|allocation/i.test(e.message));
      postMessage({ type: 'erreur', numero: q.numero, origine: q.type, memoire, plantage, detail: e.stack || e.message, texte: memoire ? 'Le téléphone manque de mémoire pour cette finesse. Choisis une qualité moins fine.' : e.message });
    }
  };
}
if (typeof module !== 'undefined') module.exports = { generer, detourer, imageDecoupe, preparerVue, estEtanche, flou, reglerCouches, ecrireSTL, ecrireOBJ, texteFiche, zipper, hauteursPaliers, planCouleurs, calculerPalette, associerBobines, compter, tailleGrille, charger: s => { solides = s; } };
