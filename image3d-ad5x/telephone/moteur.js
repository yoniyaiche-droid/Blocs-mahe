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
  const n = Math.ceil(sigma * 3), noyau = new Float32Array(2 * n + 1);
  let s = 0;
  for (let i = -n; i <= n; i++) s += noyau[i + n] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i <= 2 * n; i++) noyau[i] /= s;
  const miroir = (i, m) => { if (m === 1) return 0; const p = 2 * (m - 1); i = ((i % p) + p) % p; return i < m ? i : p - i; };
  const b = new Float32Array(a.length);
  const bord = new Int32Array(nx + 2 * n); for (let i = 0; i < bord.length; i++) bord[i] = miroir(i - n, nx) * c;
  for (let y = 0; y < ny; y++) { const o = y * nx * c;
    for (let x = 0; x < nx; x++) for (let k = 0; k < c; k++) { let t = 0; for (let i = 0; i <= 2 * n; i++) t += a[o + bord[x + i] + k] * noyau[i]; b[o + x * c + k] = t; } }
  a.fill(0);
  const l = nx * c;
  for (let y = 0; y < ny; y++) { const o = y * l;
    for (let i = -n; i <= n; i++) { const q = miroir(y + i, ny) * l, p = noyau[i + n]; for (let x = 0; x < l; x++) a[o + x] += b[q + x] * p; } }
  return a;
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

function estEtanche(m) {                         // chaque arête orientée une seule fois, avec son opposée
  const n = m.v.length / 3, f = m.f, a = new Float64Array(f.length), b = new Float64Array(f.length);
  for (let i = 0; i < f.length; i += 3) for (let k = 0; k < 3; k++) { const p = f[i + k], q = f[i + (k + 1) % 3]; a[i + k] = p * n + q; b[i + k] = q * n + p; }
  a.sort(); b.sort();
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] || (i && a[i] === a[i - 1])) return false;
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
  ok(r.mode !== 'relief' || r.base > 0, "L'épaisseur de la base doit être positive.");
}
function generer(src, r, palette, pas, progres = () => { }) {
  verifier(r);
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
  const etanche = estEtanche(m), volumes = [];
  let bas = [Infinity, Infinity, Infinity], haut = [-Infinity, -Infinity, -Infinity], coupe = null;
  for (let i = 0; i < m.v.length; i++) { const k = i % 3, x = m.v[i]; if (x < bas[k]) bas[k] = x; if (x > haut[k]) haut[k] = x; }
  if (r.mode === 'paliers') {
    const h = hauteursPaliers(r); coupe = decouperZ(m, h.slice(0, -1)); let avant = 0;
    h.forEach((z, i) => { const t = volumeSous(coupe, i === h.length - 1 ? Infinity : z); volumes.push((t - avant) / 1000); avant = t; });
  }
  const t = haut.map((x, k) => x - bas[k]), volume = volumeSous(m) / 1000;
  return { m, coupe, r, bas, haut, etanche, volume, poids: volume * DENSITE_PLA, volumes, dimensions: r.debout ? [t[0], t[2], t[1]] : t };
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
  const titre = r.mode === 'paliers' ? 'Multi-couleurs par paliers (IFS)' : r.mode === 'lithophanie' ? 'Lithophanie' : r.type_relief === 'gravure' ? 'Gravure' : 'Bas-relief';
  const t = ["Image3D AD5X - fiche d'impression", '='.repeat(60), '', `Modèle        : ${nom}`, `Mode          : ${titre}`,
    `Dimensions    : ${d.map(f2).join(' x ')} mm (X x Y x Z)`, `Volume        : ${f2(mod.volume)} cm3`,
    `Poids de PLA  : ${mod.poids.toFixed(1)} g si la pièce est pleine (remplissage 100 %, sans la purge)`];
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
function preparerVue(mod, bobines) {
  const { r } = mod;
  if (r.mode === 'paliers') {                    // une couleur par triangle
    const m = mod.coupe, o = orienter(mod, m.v), e = etagesFaces(m, hauteursPaliers(r)), v = new Float32Array(m.f.length * 3), c = new Uint8Array(m.f.length * 3);
    for (let i = 0; i < m.f.length; i++) { const k = bobines[r.couches[e[(i / 3) | 0]].bobine]; for (let j = 0; j < 3; j++) { v[3 * i + j] = o[3 * m.f[i] + j]; c[3 * i + j] = k[j]; } }
    return { v, c, f: null, lumineux: false };
  }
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
function reglerCouches(src, r, auto, bobines) {
  if (r.mode !== 'paliers') return { r, palette: null };
  const palette = calculerPalette(src, r);
  if (auto) { const choix = associerBobines(palette, bobines); r = { ...r, couches: r.couches.map(c => ({ ...c, bobine: choix[c.rang] })) }; }
  return { r, palette };
}

/* ---------- dialogue avec la page ---------- */
if (typeof WorkerGlobalScope !== 'undefined') {
  let pleine = null, petite = null, pret = null;
  const resume = (mod, final, src) => ({ dimensions: mod.dimensions, volume: mod.volume, poids: mod.poids, volumes: mod.volumes, etanche: mod.etanche, final, trop: horsGabarit(mod.dimensions),
    ...(final ? { sommets: mod.m.v.length / 3, triangles: mod.m.f.length / 3 } : compter(...tailleGrille(src, mod.r), mod.r)) });
  onmessage = async ({ data: q }) => {
    try {
      if (q.type === 'moteur') { pret = Module({ wasmBinary: q.wasm }).then(s => { s.setup(); solides = s; }, () => { /* pas de WebAssembly ici : on s'en passe */ }); await pret; return; }
      await pret;
      if (q.type === 'image') {
        pleine = { w: q.w, h: q.h, d: new Uint8ClampedArray(q.d) };
        const k = Math.min(1, 800 / Math.max(q.w, q.h)), w = Math.max(2, Math.round(q.w * k)), h = Math.max(2, Math.round(q.h * k));
        if (k === 1) { petite = pleine; return; }
        const a = redimensionner(pleine, 3, w, h), d = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) { for (let j = 0; j < 3; j++) d[4 * i + j] = a[3 * i + j] * 255; d[4 * i + 3] = 255; }
        petite = { w, h, d }; return;
      }
      const { r, palette } = reglerCouches(petite, q.r, q.auto, q.bobines);
      if (q.type === 'apercu') {
        const apres = imageApres(petite, r, palette, q.bobines), [nx] = tailleGrille(pleine, r);
        const mod = generer(petite, r, palette, Math.max(r.largeur / (nx - 1), Math.max(r.largeur, r.longueur) / 320)), vue = preparerVue(mod, q.bobines);
        postMessage({ type: 'apercu', rev: q.rev, couches: r.couches, palette: palette && palette.map(p => p.rvb), plan: r.mode === 'paliers' ? planCouleurs(r) : null, apres, vue, stats: resume(mod, false, pleine) },
          [apres.d.buffer, vue.v.buffer, vue.c.buffer]);
      } else if (q.type === 'final') {
        const dire = (fraction, texte) => postMessage({ type: 'progres', fraction, texte });
        const mod = generer(pleine, r, palette, undefined, dire), fichiers = [];
        dire(0.85, 'Écriture des fichiers…');
        if (q.veut.stl) fichiers.push({ nom: q.nom + '.stl', d: ecrireSTL(mod) });
        if (q.veut.obj) fichiers.push(...ecrireOBJ(mod, q.nom, q.veut.couleurs, pleine, q.bobines));
        if (q.veut.txt) fichiers.push({ nom: q.nom + '.txt', d: new TextEncoder().encode(texteFiche(mod, q.bobines, q.nom)) });
        dire(0.93, 'Préparation…');
        const seul = fichiers.length === 1 && !q.veut.obj, blob = seul ? new Blob([fichiers[0].d], { type: 'application/octet-stream' }) : await zipper(fichiers);
        postMessage({ type: 'final', rev: q.rev, blob, nom: seul ? fichiers[0].nom : q.nom + '.zip', contenu: fichiers.map(f => f.nom), stats: resume(mod, true, pleine) });
      }
    } catch (e) {
      const memoire = e instanceof RangeError || /memory|allocation/i.test(e.message);
      postMessage({ type: 'erreur', origine: q.type, texte: memoire ? 'Le téléphone manque de mémoire pour cette finesse. Choisis une qualité moins fine.' : e.message });
    }
  };
}
if (typeof module !== 'undefined') module.exports = { generer, reglerCouches, ecrireSTL, ecrireOBJ, texteFiche, zipper, hauteursPaliers, planCouleurs, calculerPalette, associerBobines, compter, tailleGrille, charger: s => { solides = s; } };
