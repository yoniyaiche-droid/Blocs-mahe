/* ---------- contours ----------  (à la suite de sculpture.js, dans le même Worker)
   L'IA sculpte une forme proche de la photo, pas identique. Ici on cherche d'où chaque photo a été prise, puis on déforme doucement le modèle
   jusqu'à ce que son contour, vu de cet endroit, soit celui de la photo. Repère du modèle : X = largeur, Y = hauteur, Z = vers l'avant.
   Caméra : [azimut, hauteur, roulis, perspective, échelle, u, v] ; u et v en fraction de la hauteur du cadre. */
const CADRE = 320, CALAGE = 128;                 // hauteur du cadre, en points : déformation, recherche de la caméra

function distances(m, w, h, signe) {             // distance (en points) à la case la plus proche telle que !m === (signe < 0) ; Felzenszwalb, exact
  const n = Math.max(w, h), d = new Float32Array(w * h), f = new Float64Array(n), q = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = (signe > 0) === !!m[i] ? 0 : 1e9;
  const passe = (o, pas, l) => {
    for (let i = 0; i < l; i++) f[i] = d[o + i * pas]; let k = 0; q[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let i = 1; i < l; i++) { let s; do { const p = q[k]; s = (f[i] + i * i - f[p] - p * p) / (2 * (i - p)); } while (s <= z[k] && --k >= 0); q[++k] = i; z[k] = s; z[k + 1] = Infinity; }
    for (let i = 0, j = 0; i < l; i++) { while (z[j + 1] < i) j++; d[o + i * pas] = (i - q[j]) ** 2 + f[q[j]]; }
  };
  for (let x = 0; x < w; x++) passe(x, w, h); for (let y = 0; y < h; y++) passe(y * w, 1, w); return d.map(Math.sqrt);
}
const signee = (m, w, h) => { const a = distances(m, w, h, -1), b = distances(m, w, h, 1); return a.map((x, i) => Math.max(-25, Math.min(25, x - b[i]))); };      // positive dedans
function adoucir(a, w, h, sigma) {               // trois moyennes glissantes : presque un flou gaussien
  const R = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2)), t = new Float32Array(Math.max(w, h)), k = 1 / (2 * R + 1);
  const passe = (o, pas, l) => { let s = 0; for (let i = 0; i < l; i++) t[i] = a[o + i * pas]; for (let i = -R; i <= R; i++) s += t[Math.max(0, Math.min(l - 1, i))]; for (let i = 0; i < l; i++) { a[o + i * pas] = s * k; s += t[Math.min(l - 1, i + R + 1)] - t[Math.max(0, i - R)]; } };
  for (let n = 0; n < 3; n++) { for (let y = 0; y < h; y++) passe(y * w, 1, w); for (let x = 0; x < w; x++) passe(x, w, h); } return a;
}
function encadrer(s, l, h, H, seuil = 0.5) {                  // silhouette d'une photo de l × h, recadrée autour du sujet dans un cadre de hauteur H
  let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1; for (let i = 0; i < s.m.length; i++) if (s.m[i]) { const x = i % s.w, y = (i - x) / s.w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ex = l / s.w, ey = h / s.h, bl = (x1 - x0 + 1) * ex, bh = (y1 - y0 + 1) * ey, k = 0.76 * H / Math.max(bh, bl / 1.6), large = bl * k + 0.24 * H, W = Math.ceil(large), flo = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((x + 0.5 - large / 2) / k + (x0 * ex + bl / 2)) / ex - 0.5, b = ((y + 0.5 - H / 2) / k + (y0 * ey + bh / 2)) / ey - 0.5, i = Math.floor(a), j = Math.floor(b), t = a - i, v = b - j, g = (i, j) => i >= 0 && j >= 0 && i < s.w && j < s.h && s.m[j * s.w + i] ? 1 : 0; flo[y * W + x] = (g(i, j) * (1 - t) + g(i + 1, j) * t) * (1 - v) + (g(i, j + 1) * (1 - t) + g(i + 1, j + 1) * t) * v; }
  adoucir(flo, W, H, 1); return { w: W, h: H, m: Uint8Array.from(flo, x => x > seuil ? 1 : 0), haut: bh * k / H, milieu: large / H / 2, vers: { k, large, cx: x0 * ex + bl / 2, cy: y0 * ey + bh / 2 } };
}
function tourner3(c) {
  const [az, el, ro] = c, a = Math.cos(az), b = Math.sin(az), e = Math.cos(el), f = Math.sin(el), r = Math.cos(ro), s = Math.sin(ro);
  const x = [a, 0, -b], y = [-f * b, e, -f * a], z = [e * b, f, e * a]; return [x.map((v, i) => r * v - s * y[i]), x.map((v, i) => s * v + r * y[i]), z];
}
function projeter(P, c, H, sortie) {             // u, v en points du cadre
  const [x, y, z] = tourner3(c), n = P.length / 3; for (let i = 0; i < n; i++) { const a = P[3 * i], b = P[3 * i + 1], d = P[3 * i + 2], f = H * c[4] / (1 - c[3] * (z[0] * a + z[1] * b + z[2] * d)); sortie[2 * i] = (x[0] * a + x[1] * b + x[2] * d) * f + H * c[5]; sortie[2 * i + 1] = H * c[6] - (y[0] * a + y[1] * b + y[2] * d) * f; } return sortie;
}
function ombre(q, f, w, h) {                     // silhouette du modèle : tous ses triangles remplis
  const m = new Uint8Array(w * h);
  for (let t = 0; t < f.length; t += 3) {
    const a = 2 * f[t], b = 2 * f[t + 1], c = 2 * f[t + 2], ax = q[a], ay = q[a + 1], bx = q[b], by = q[b + 1], cx = q[c], cy = q[c + 1], y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    for (let y = y0; y <= y1; y++) {
      const s = y + 0.5; let g = Infinity, d = -Infinity; const coupe = (x0, y0, x1, y1) => { if ((y0 <= s) !== (y1 <= s)) { const x = x0 + (s - y0) / (y1 - y0) * (x1 - x0); if (x < g) g = x; if (x > d) d = x; } }; coupe(ax, ay, bx, by); coupe(bx, by, cx, cy); coupe(cx, cy, ax, ay);
      for (let x = Math.max(0, Math.ceil(g - 0.5)), e = Math.min(w - 1, Math.floor(d - 0.5)); x <= e; x++) m[y * w + x] = 1;
    }
  }
  return m;
}
const recouvrement = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; } return u ? i / u : 0; };
function simplexe(f, x0, pas, tours) {           // Nelder et Mead
  const n = x0.length, S = [x0, ...pas.map((p, i) => x0.map((x, j) => i === j ? x + p : x))].map(x => ({ x, y: f(x) })), vers = (c, p, k) => { const x = c.map((v, i) => v + k * (p.x[i] - v)); return { x, y: f(x) }; };
  for (let t = n + 1; t < tours;) {
    S.sort((a, b) => a.y - b.y); const c = x0.map((_, j) => S.slice(0, n).reduce((s, p) => s + p.x[j], 0) / n), pire = S[n], r = vers(c, pire, -1); t++;
    if (r.y < S[0].y) { const e = vers(c, pire, -2); t++; S[n] = e.y < r.y ? e : r; } else if (r.y < S[n - 1].y) S[n] = r;
    else { const k = r.y < pire.y ? vers(c, r, 0.5) : vers(c, pire, 0.5); t++; if (k.y < Math.min(r.y, pire.y)) S[n] = k; else { for (let i = 1; i <= n; i++) S[i] = vers(S[0].x, S[i], 0.5); t += n; } }
  }
  return S.sort((a, b) => a.y - b.y)[0];
}
function semer(v, f, n) {                        // n points répartis sur la surface
  const s = new Float64Array(f.length / 3); let t = 0;
  for (let i = 0; i < s.length; i++) { const a = 3 * f[3 * i], b = 3 * f[3 * i + 1], c = 3 * f[3 * i + 2], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2]; s[i] = t += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X); }
  const P = new Float32Array(3 * n); let i = 0, g = 1; const hasard = () => (g = g * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) { while (i < s.length - 1 && s[i] < (k + 0.5) / n * t) i++; let a = hasard(), b = hasard(); if (a + b > 1) { a = 1 - a; b = 1 - b; } for (let j = 0; j < 3; j++) { const o = v[3 * f[3 * i] + j]; P[3 * k + j] = o + a * (v[3 * f[3 * i + 1] + j] - o) + b * (v[3 * f[3 * i + 2] + j] - o); } } return P;
}
function trouverCamera(P, vue, c0, fin) {        // la caméra qui superpose le mieux le modèle à la photo
  const { w, h, m, D } = vue, q = new Float32Array(P.length / 3 * 2), g = new Uint8Array(w * h), e = new Uint8Array(w * h), total = m.reduce((s, x) => s + x, 0), k = fin ? 0.4 : 1;
  return simplexe(c => {
    projeter(P, c, h, q); g.fill(0); let hors = 0; for (let i = 0; i < q.length; i += 2) { const x = Math.floor(q[i]), y = Math.floor(q[i + 1]); if (x >= 1 && y >= 1 && x < w - 1 && y < h - 1) g[y * w + x] = 1; else hors++; }
    e.set(g); for (let i = w; i < w * (h - 1); i++) if (!g[i] && (g[i - 1] && g[i + 1] || g[i - w] && g[i + w])) e[i] = 1;      // petits trous entre les points
    let s = 0; for (let i = 0; i < e.length; i++) if (e[i] !== m[i]) s += D[i]; return s / total + 20 * hors / (q.length / 2) + Math.abs(c[3]) * 0.02 + Math.abs(c[2]) * 0.3 + (c[3] < 0 || c[3] > 0.7 ? 1 : 0);
  }, c0, [0.1, 0.08, 0.02, 0.1, 0.015, 0.012, 0.012].map(x => x * k), fin ? 200 : 260);
}
function glisser(mo, ph, w, h, sigma) {          // pour chaque point du modèle vu de face, où il devrait être sur la photo : déplacement en points, lisse
  const b = signee(mo, w, h), a = signee(ph, w, h), gx = new Float32Array(w * h), gy = new Float32Array(w * h), dx = new Float32Array(w * h), dy = new Float32Array(w * h), l = adoucir(b.slice(), w, h, 1.3), pres = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; gx[i] = (l[i + 1] - l[i - 1]) / 2; gy[i] = (l[i + w] - l[i - w]) / 2; if (Math.abs(b[i]) < 24) pres.push(i); }
  for (let t = 0; t < 120; t++) {
    for (const i of pres) {
      const x = i % w, y = (i - x) / w, u = Math.max(0, Math.min(w - 1.001, x + dx[i])), v = Math.max(0, Math.min(h - 1.001, y + dy[i])), p = Math.floor(u), r = Math.floor(v), s = u - p, z = v - r, j = r * w + p;
      const e = ((a[j] * (1 - s) + a[j + 1] * s) * (1 - z) + (a[j + w] * (1 - s) + a[j + w + 1] * s) * z - b[i]) * Math.exp(-((b[i] / 11) ** 2)) * 0.5 / Math.max(0.3, gx[i] * gx[i] + gy[i] * gy[i]); dx[i] -= e * gx[i]; dy[i] -= e * gy[i];
    }
    if (t % 4 === 3) { const g = t > 36 ? sigma : sigma * 1.6; adoucir(dx, w, h, g); adoucir(dy, w, h, g); }
  }
  // le déplacement du bord est réparti dans tout l'intérieur, comme une peau tendue : pas de creux ni de pli près du contour
  const bord = Uint8Array.from(b, x => Math.abs(x) <= 1 ? 1 : 0); return [tendre(dx, bord, w, h), tendre(dy, bord, w, h)].map(d => adoucir(d, w, h, 2));
}
function tendre(a, fixe, w, h) {                 // équation de Laplace entre les points fixes, du grossier au fin
  let r = new Float32Array(w * h);
  if (Math.min(w, h) > 6) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2), s = new Float32Array(W * H), n = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) if (fixe[i]) { const x = i % w, j = ((i - x) / w >> 1) * W + (x >> 1); s[j] += a[i]; n[j]++; }
    const g = tendre(s.map((v, i) => n[i] ? v / n[i] : 0), n, W, H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.max(0, Math.min(W - 1.001, x / 2 - 0.25)), v = Math.max(0, Math.min(H - 1.001, y / 2 - 0.25)), p = Math.floor(u), q = Math.floor(v), t = u - p, z = v - q, j = q * W + p; r[y * w + x] = (g[j] * (1 - t) + g[j + 1] * t) * (1 - z) + (g[j + W] * (1 - t) + g[j + W + 1] * t) * z; }
  }
  for (let i = 0; i < a.length; i++) if (fixe[i]) r[i] = a[i];
  for (let t = 0; t < 24; t++) for (let y = 0; y < h; y++) for (let x = (y + t) & 1; x < w; x += 2) { const i = y * w + x; if (!fixe[i]) r[i] += 1.5 * ((r[x ? i - 1 : i + 1] + r[x < w - 1 ? i + 1 : i - 1] + r[y ? i - w : i + w] + r[y < h - 1 ? i + w : i - w]) / 4 - r[i]); } return r;
}
/* vues : [{ nom, silhouette {w, h, m}, l, h }] (l et h : taille de la photo). Modifie M.v ; rend le recouvrement des contours, vue par vue. */
function epouserPhotos(M, vues, progres = () => { }) {
  const n = M.v.length / 3, utile = new Uint8Array(n); for (const i of M.f) utile[i] = 1; const y = []; for (let i = 0; i < n; i++) if (utile[i]) y.push(M.v[3 * i + 1]);
  const haut = y.reduce((a, b) => Math.max(a, b), 0), v = M.v.slice(); for (let i = 1; i < v.length; i += 3) v[i] -= haut / 2; const q = new Float32Array(2 * n), L = [];
  const mesurer = o => recouvrement(ombre(projeter(v, o.c, CADRE, q), M.f, o.grand.w, CADRE), o.grand.m);
  let P = semer(v, M.f, 30000);
  vues.forEach((vue, k) => {
    progres(0.02 + 0.3 * k / vues.length); const grand = encadrer(vue.silhouette, vue.l, vue.h, CADRE), petit = encadrer(vue.silhouette, vue.l, vue.h, CALAGE, 0.31),      // 0,31 : un demi-point plus large, comme le modèle dessiné par points
      a = distances(petit.m, petit.w, CALAGE, -1), b = distances(petit.m, petit.w, CALAGE, 1); petit.D = a.map((x, i) => Math.max(x, b[i]));
    const essais = { face: [0, 0.3, -0.3], dos: [Math.PI, Math.PI + 0.3, Math.PI - 0.3] }[vue.nom] || [1.57, 1.27, 1.87, -1.57, -1.27, -1.87]; let mieux = null;
    for (const az of essais) { const r = trouverCamera(P, petit, [az, 0.08, 0, 0.15, petit.haut / haut, petit.milieu, 0.5], false); if (!mieux || r.y < mieux.y) mieux = r; }
    const o = { nom: vue.nom, grand, petit, c: mieux.x }; o.avant = mesurer(o); if (o.avant > 0.8) L.push(o); else L.ecartees = [...(L.ecartees || []), { nom: vue.nom, avant: o.avant }];
  });
  // la face passe en dernier : c'est elle qui compte le plus
  // Le dos a le même contour que la face, et un côté le même que l'autre : deux photos qui se contredisent étireraient le modèle.
  // La forme suit donc la face (largeur et hauteur) et le meilleur des deux côtés (profondeur seulement) ; les autres photos ne servent qu'aux couleurs.
  const cote = L.filter(o => /gauche|droit/.test(o.nom)).sort((a, b) => b.avant - a.avant)[0], face = L.find(o => o.nom === 'face') || L.find(o => o.nom === 'dos');
  const ordre = [cote, face].filter(Boolean), tours = ordre.length > 1 ? [7.2, 5.6, 4.8, 4, 3.4] : [7.2, 4.8, 3.4]; let pas = 0;
  for (const [tour, sigma] of tours.entries()) for (const o of ordre) {
    progres(0.32 + 0.66 * pas++ / (tours.length * ordre.length)); if (tour < 3) { P = semer(v, M.f, 30000); o.c = trouverCamera(P, o.petit, o.c, true).x; }
    const w = o.grand.w, [dx, dy] = glisser(ombre(projeter(v, o.c, CADRE, q), M.f, w, CADRE), o.grand.m, w, CADRE, sigma), [X, Y, Z] = tourner3(o.c);
    for (let i = 0; i < n; i++) {
      const x = Math.max(0, Math.min(w - 1.001, q[2 * i] - 0.5)), y = Math.max(0, Math.min(CADRE - 1.001, q[2 * i + 1] - 0.5)), p = Math.floor(x), r = Math.floor(y), s = x - p, t = y - r, j = r * w + p, lire = a => (a[j] * (1 - s) + a[j + 1] * s) * (1 - t) + (a[j + w] * (1 - s) + a[j + w + 1] * s) * t;
      const f = (1 - o.c[3] * (Z[0] * v[3 * i] + Z[1] * v[3 * i + 1] + Z[2] * v[3 * i + 2])) / (CADRE * o.c[4]), a = lire(dx) * f, b = o === cote && face ? 0 : -lire(dy) * f; for (let k = 0; k < 3; k++) v[3 * i + k] += a * X[k] + b * Y[k];
    }
  }
  for (const o of L) if (!ordre.includes(o)) { P = semer(v, M.f, 30000); o.c = trouverCamera(P, o.petit, o.c, true).x; }
  const scores = L.map(o => ({ nom: o.nom, avant: o.avant, apres: mesurer(o), camera: o.c, cadre: o.grand }));
  M.v.set(v); normaliser(M); return { scores, ecartees: L.ecartees || [], v };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { epouserPhotos, encadrer, ombre, projeter });
