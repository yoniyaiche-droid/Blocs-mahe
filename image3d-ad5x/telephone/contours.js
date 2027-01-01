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
    S.sort((a, b) => a.y - b.y); if (S[n].y - S[0].y < 2e-4) break; const c = x0.map((_, j) => S.slice(0, n).reduce((s, p) => s + p.x[j], 0) / n), pire = S[n], r = vers(c, pire, -1); t++;
    if (r.y < S[0].y) { const e = vers(c, pire, -2); t++; S[n] = e.y < r.y ? e : r; } else if (r.y < S[n - 1].y) S[n] = r;
    else { const k = r.y < pire.y ? vers(c, r, 0.5) : vers(c, pire, 0.5); t++; if (k.y < Math.min(r.y, pire.y)) S[n] = k; else { for (let i = 1; i <= n; i++) S[i] = vers(S[0].x, S[i], 0.5); t += n; } }
  }
  return S.sort((a, b) => a.y - b.y)[0];
}
function semer(v, f, n) {                        // n points répartis sur la surface : triangle et place dans ce triangle, pour les retrouver quand le modèle se déforme
  const s = new Float64Array(f.length / 3); let t = 0;
  for (let i = 0; i < s.length; i++) { const a = 3 * f[3 * i], b = 3 * f[3 * i + 1], c = 3 * f[3 * i + 2], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2]; s[i] = t += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X); }
  const S = { n, t: new Uint32Array(n), a: new Float32Array(n), b: new Float32Array(n) }; let i = 0, g = 1; const hasard = () => (g = g * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) { while (i < s.length - 1 && s[i] < (k + 0.5) / n * t) i++; let a = hasard(), b = hasard(); if (a + b > 1) { a = 1 - a; b = 1 - b; } S.t[k] = 3 * i; S.a[k] = a; S.b[k] = b; } return S;
}
function placer(S, v, f) {                       // où sont ces points, et vers où regarde la surface
  const P = new Float32Array(3 * S.n), N = new Float32Array(3 * S.n);
  for (let k = 0; k < S.n; k++) { const t = S.t[k], a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2], r = S.a[k], s = S.b[k], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2], p = y * Z - z * Y, q = z * X - x * Z, o = x * Y - y * X, l = Math.hypot(p, q, o) || 1; P[3 * k] = v[a] + r * x + s * X; P[3 * k + 1] = v[a + 1] + r * y + s * Y; P[3 * k + 2] = v[a + 2] + r * z + s * Z; N[3 * k] = p / l; N[3 * k + 1] = q / l; N[3 * k + 2] = o / l; } return { P, N };
}
const teinter = (r, g, b, o, i) => { o[i] = 0.3 * r + 0.59 * g + 0.11 * b; o[i + 1] = r - g; o[i + 2] = (r + g) / 2 - b; };      // clarté, rouge-vert, jaune-bleu
function teintes(M, S, brut) {                   // couleur du modèle de l'IA en chacun de ces points ; null s'il n'en a pas. brut : rouge, vert, bleu tels quels, écrits là
  if (!M.c && !(M.groupes && M.groupes.some(g => g.image))) return null; const C = brut || new Float32Array(3 * S.n), { f, uv, c } = M, k = [0, 0, 0], de = (M.groupes || []).filter(g => g.image);
  for (let i = 0; i < S.n; i++) {
    const t = S.t[i], a = f[t], b = f[t + 1], d = f[t + 2], r = S.a[i], s = S.b[i], o = 1 - r - s, g = de.find(g => t >= g.debut && t < g.debut + g.nombre); for (let q = 0; q < 3; q++) k[q] = c ? 255 * (o * c[3 * a + q] + r * c[3 * b + q] + s * c[3 * d + q]) : 255;
    if (g && uv) { const I = g.image, U = o * uv[2 * a] + r * uv[2 * b] + s * uv[2 * d], V = o * uv[2 * a + 1] + r * uv[2 * b + 1] + s * uv[2 * d + 1], x = Math.floor((U - Math.floor(U)) * I.w), y = Math.floor((V - Math.floor(V)) * I.h), R = Math.max(1, Math.round(I.w / 1024)), m = [0, 0, 0]; let n = 0; for (let e = -1; e <= 1; e++) for (let h = -1; h <= 1; h++) { const j = 4 * (Math.max(0, Math.min(I.h - 1, y + e * R)) * I.w + Math.max(0, Math.min(I.w - 1, x + h * R))); for (let q = 0; q < 3; q++) m[q] += I.d[j + q]; n++; } for (let q = 0; q < 3; q++) k[q] *= m[q] / n / 255; }
    if (brut) C.set(k, 3 * i); else teinter(k[0], k[1], k[2], C, 3 * i);
  } return C;
}
function couleursDe(vue, e) {                    // la photo vue dans le cadre e : trois teintes par point, et les points sûrs (loin du bord)
  const { w, h, m, vers } = e, I = vue.image, C = new Float32Array(3 * w * h), sur = new Uint8Array(w * h); if (!I) return null; const ex = I.w / vue.l, ey = I.h / vue.h, N = Math.max(1, Math.min(6, Math.ceil(ex / vers.k))), t = [0, 0, 0];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!m[i] || !m[i - 1] || !m[i + 1] || !m[i - w] || !m[i + w]) continue; sur[i] = 1; let r = 0, g = 0, b = 0;
    for (let p = 0; p < N; p++) for (let q = 0; q < N; q++) { const a = Math.max(0, Math.min(I.w - 1, Math.floor(((x + (q + 0.5) / N - vers.large / 2) / vers.k + vers.cx) * ex))), c = Math.max(0, Math.min(I.h - 1, Math.floor(((y + (p + 0.5) / N - h / 2) / vers.k + vers.cy) * ey))), j = 4 * (c * I.w + a); r += I.d[j]; g += I.d[j + 1]; b += I.d[j + 2]; }
    const n = N * N; teinter(r / n, g / n, b / n, t, 0); C.set(t, 3 * i);
  } return { C, sur };
}
/* Ressemblance entre la photo et le modèle vu par la caméra c : d'abord le contour, puis ce qu'il y a dedans. Le contour seul ne suffit pas :
   un objet rond, ou pareil des deux côtés, a presque le même de trois quarts avant et de trois quarts arrière. */
function juger(S, vue, fin) {
  const { w, h, m, D, teinte } = vue, { P, N, C } = S, n = P.length / 3, V = 7, q = new Float32Array(2 * n), g = new Uint8Array(w * h), e = new Uint8Array(w * h), total = m.reduce((s, x) => s + x, 0), z = new Float32Array(w * h), T = new Float32Array(V * w * h), nb = new Uint16Array(w * h), prof = new Float32Array(n), x = new Float64Array(8), G = new Float64Array(64), EPS = 9;
  return c => {
    projeter(P, c, h, q); g.fill(0); let hors = 0; for (let i = 0; i < q.length; i += 2) { const x = Math.floor(q[i]), y = Math.floor(q[i + 1]); if (x >= 1 && y >= 1 && x < w - 1 && y < h - 1) g[y * w + x] = 1; else hors++; }
    e.set(g); for (let i = w; i < w * (h - 1); i++) if (!g[i] && (g[i - 1] && g[i + 1] || g[i - w] && g[i + w])) e[i] = 1;      // petits trous entre les points
    let s = 0; for (let i = 0; i < e.length; i++) if (e[i] !== m[i]) s += D[i]; s = s / total + 20 * hors / n + Math.abs(c[3]) * 0.02 + Math.abs(c[2]) * 0.3 + (c[3] < 0 || c[3] > 0.7 ? 1 : 0); if (!teinte) return s;
    const [X, Y, Z] = tourner3(c); z.fill(-9); for (let i = 0; i < n; i++) { prof[i] = -9; if (Z[0] * N[3 * i] + Z[1] * N[3 * i + 1] + Z[2] * N[3 * i + 2] < 0.1) continue; const x = Math.floor(q[2 * i]), y = Math.floor(q[2 * i + 1]); if (x < 0 || y < 0 || x >= w || y >= h) continue; const p = prof[i] = Z[0] * P[3 * i] + Z[1] * P[3 * i + 1] + Z[2] * P[3 * i + 2], j = y * w + x; if (p > z[j]) z[j] = p; }
    T.fill(0); nb.fill(0); for (let i = 0; i < n; i++) { if (prof[i] === -9) continue; const j = Math.floor(q[2 * i + 1]) * w + Math.floor(q[2 * i]); if (prof[i] < z[j] - 0.03) continue; nb[j]++; const o = V * j, a = N[3 * i], b = N[3 * i + 1], d = N[3 * i + 2]; T[o] += 99 * (X[0] * a + X[1] * b + X[2] * d); T[o + 1] += 99 * (Y[0] * a + Y[1] * b + Y[2] * d); T[o + 2] += 99 * (Z[0] * a + Z[1] * b + Z[2] * d); if (C) { T[o + 3] += C[3 * i]; T[o + 4] += C[3 * i + 1]; T[o + 5] += C[3 * i + 2]; } }
    // la clarté de la photo s'explique par celle du modèle et par l'éclairage (le sens de la surface) ; les teintes, par celles du modèle
    let k = 0, aa = 0, ab = 0, bb = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0; G.fill(0); for (let j = 0; j < nb.length; j++) if (nb[j] && teinte.sur[j]) { k++; const o = V * j, r = 1 / nb[j], c = 3 * j; x[0] = 1; for (let t = 0; t < 4; t++) x[t + 1] = T[o + t] * r; x[5] = teinte.C[c]; for (let t = 0; t < 6; t++) for (let u = t; u < 6; u++) G[8 * t + u] += x[t] * x[u]; const p = T[o + 4] * r, q = T[o + 5] * r, y = teinte.C[c + 1], z = teinte.C[c + 2]; aa += p * p + q * q; ab += p * y + q * z; bb += y * y + z * z; a1 += p; a2 += q; b1 += y; b2 += z; }
    if (k < 50) return s + 0.3; const mb = G[5] / k, vL = G[45] / k - mb * mb; for (let t = 1; t < 5; t++) G[9 * t] += 4 * k;
    for (let t = 0; t < 5; t++) { const d = G[9 * t]; if (d > 1e-9) for (let u = t + 1; u < 6; u++) { const f = G[8 * t + u] / d; for (let v = u; v < 6; v++) G[8 * u + v] -= f * G[8 * t + v]; } }      // moindres carrés : ce qui reste inexpliqué
    const va = (aa - (a1 * a1 + a2 * a2) / k) / k, vb = (bb - (b1 * b1 + b2 * b2) / k) / k, vab = Math.max(0, (ab - (a1 * b1 + a2 * b2) / k) / k); return s + CONTENU * (G[45] / k + vb - vab * vab / (va + 4) + EPS) / (vL + vb + EPS);
  };
}
const CONTENU = 0.25;
const trouverCamera = (S, vue, c0, fin) => simplexe(juger(S, vue), c0, [0.1, 0.08, 0.02, 0.1, 0.015, 0.012, 0.012].map(x => x * (fin ? 0.4 : 1)), fin ? 110 : 200);
const TOURS = { face: [0, 60], dos: [180, 60] };                // où chercher, en degrés : autour de la face ou du dos ; les photos de côté, de trois quarts avant à trois quarts arrière
function departs(S, vue, nom) {                  // essaie vite tout le tour permis, et rend les meilleurs points de départ
  const { w, h, m } = vue, note = juger(S, vue), n = S.P.length / 3, q = new Float32Array(2 * n), essais = [], boite = (f, n) => { const x = []; let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < n; i++) if (f(i, x)) { if (x[0] < a) a = x[0]; if (x[0] > b) b = x[0]; if (x[1] < c) c = x[1]; if (x[1] > d) d = x[1]; } return [a, b, c, d]; };
  const B = boite((i, o) => { o[0] = i % w + 0.5; o[1] = (i / w | 0) + 0.5; return m[i]; }, w * h), [milieu, large] = TOURS[nom] || [null, 0], angles = []; if (milieu === null) for (let a = 20; a <= 160; a += 7) angles.push(a, -a); else for (let a = -large; a <= large; a += 7.5) angles.push(milieu + a);
  for (const a of angles) { let mieux = null; for (const el of [0, 0.15, 0.35]) {
    const c = [a * Math.PI / 180, el, 0, 0.15, 1, 0, 0]; projeter(S.P, c, h, q); const b = boite((i, o) => { o[0] = q[2 * i]; o[1] = q[2 * i + 1]; return true; }, n), k = Math.sqrt((B[1] - B[0]) * (B[3] - B[2]) / (b[1] - b[0]) / (b[3] - b[2])); c[4] = k; c[5] = ((B[0] + B[1]) / 2 - k * (b[0] + b[1]) / 2) / h; c[6] = ((B[2] + B[3]) / 2 - k * (b[2] + b[3]) / 2) / h;
    const y = note(c); if (!mieux || y < mieux.y) mieux = { a, x: c, y }; } essais.push(mieux); }
  essais.sort((a, b) => a.y - b.y); const L = []; for (const e of essais) if (L.length < 3 && e.y < 1.7 * essais[0].y + 0.05 && !L.some(o => Math.abs(((o.a - e.a) % 360 + 540) % 360 - 180) < 14)) L.push(e); return L;
}
function glisser(mo, ph, w, h, sigma, pas, ecart) {          // pour chaque point du modèle vu de face, où il devrait être sur la photo : déplacement en points, lisse
  const b = signee(mo, w, h), a = signee(ph, w, h), gx = new Float32Array(w * h), gy = new Float32Array(w * h), dx = new Float32Array(w * h), dy = new Float32Array(w * h), l = adoucir(b.slice(), w, h, 1.3), pres = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; gx[i] = (l[i + 1] - l[i - 1]) / 2; gy[i] = (l[i + w] - l[i - w]) / 2; if (Math.abs(b[i]) < 24) pres.push(i); }
  for (let t = 0; t < pas; t++) {
    for (const i of pres) {
      const x = i % w, y = (i - x) / w, u = Math.max(0, Math.min(w - 1.001, x + dx[i])), v = Math.max(0, Math.min(h - 1.001, y + dy[i])), p = Math.floor(u), r = Math.floor(v), s = u - p, z = v - r, j = r * w + p;
      const e = ((a[j] * (1 - s) + a[j + 1] * s) * (1 - z) + (a[j + w] * (1 - s) + a[j + w + 1] * s) * z - b[i]) * Math.exp(-((b[i] / 11) ** 2)) * 0.5 / Math.max(0.3, gx[i] * gx[i] + gy[i] * gy[i]); const X = dx[i] - e * gx[i], Y = dy[i] - e * gy[i], k = Math.min(1, 16 / Math.hypot(X, Y)); dx[i] = X * k; dy[i] = Y * k;      // jamais plus de 5 % de la hauteur : un câble absent de la photo ne doit pas s'envoler
    }
    if (t % 4 === 3) { const g = t > pas / 3 ? sigma : sigma * 1.6; adoucir(dx, w, h, g); adoucir(dy, w, h, g); }
  }
  // le déplacement du bord est réparti dans tout l'intérieur, comme une peau tendue : pas de creux ni de pli près du contour
  const bord = Uint8Array.from(b, x => Math.abs(x) <= 1 ? 1 : 0), poids = adoucir(Float32Array.from(bord), w, h, 9), moy = [dx, dy].map(d => adoucir(d.map((x, i) => bord[i] ? x : 0), w, h, 9));
  // un fond de fente (entrejambe, dessous de bras) plus bas que sur la photo ne doit pas entraîner ce qui l'entoure : l'écart avec le contour voisin est limité
  for (let i = 0; i < w * h; i++) if (bord[i]) { const X = moy[0][i] / poids[i], Y = moy[1][i] / poids[i], e = Math.hypot(dx[i] - X, dy[i] - Y), k = e > ecart ? ecart / e : 1; dx[i] = X + (dx[i] - X) * k; dy[i] = Y + (dy[i] - Y) * k; }
  return [tendre(dx, bord, w, h), tendre(dy, bord, w, h)].map(d => adoucir(d, w, h, 2));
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
const vuDe = (S, o, f) => {                      // appelle f(i, j) pour chaque point semé que la photo o voit bien ; j : son point dans le cadre
  const { w, h } = o.grand, { P, N } = S, q = projeter(P, o.c, h, new Float32Array(2 * S.n)), Z = tourner3(o.c)[2], W = w >> 1, H = h >> 1, z = new Float32Array(W * H).fill(-9), prof = i => Z[0] * P[3 * i] + Z[1] * P[3 * i + 1] + Z[2] * P[3 * i + 2], ou = i => { const x = q[2 * i], y = q[2 * i + 1]; return x < 0 || y < 0 || x >= 2 * W || y >= 2 * H ? -1 : (y >> 1) * W + (x >> 1); };
  for (let i = 0; i < S.n; i++) { const j = ou(i), p = prof(i); if (j >= 0 && p > z[j]) z[j] = p; }
  for (let i = 0; i < S.n; i++) { if (Z[0] * N[3 * i] + Z[1] * N[3 * i + 1] + Z[2] * N[3 * i + 2] < 0.35) continue; const j = ou(i); if (j < 0 || prof(i) < z[j] - 0.03) continue; const k = Math.floor(q[2 * i + 1]) * w + Math.floor(q[2 * i]); if (o.teinte.sur[k]) f(i, k); }
};
function peindre(S, o) {                         // les points vus par cette photo prennent ses couleurs, ramenées à la clarté et au contraste du modèle
  const T = o.teinte.C, A = [0, 0, 0], B = [0, 0, 0]; let n = 0, a2 = 0, b2 = 0; vuDe(S, o, (i, k) => { n++; for (let t = 0; t < 3; t++) { const a = S.C[3 * i + t], b = T[3 * k + t]; A[t] += a; B[t] += b; a2 += a * a; b2 += b * b; } }); if (n < 200) return;
  const va = a2 / n - A.reduce((s, x) => s + (x / n) ** 2, 0), vb = b2 / n - B.reduce((s, x) => s + (x / n) ** 2, 0), g = Math.sqrt((va + 9) / (vb + 9)); vuDe(S, o, (i, k) => { if (S.peint[i]) return; S.peint[i] = 1; for (let t = 0; t < 3; t++) S.C[3 * i + t] = (T[3 * k + t] - B[t] / n) * g + A[t] / n; });
}
/* vues : [{ nom, silhouette {w, h, m}, l, h, image }] (l et h : taille de la photo). Modifie M.v ; rend le recouvrement des contours, vue par vue. */
function epouserPhotos(M, vues, progres = () => { }) {
  const n = M.v.length / 3, utile = new Uint8Array(n); for (const i of M.f) utile[i] = 1; const y = []; for (let i = 0; i < n; i++) if (utile[i]) y.push(M.v[3 * i + 1]);
  const haut = y.reduce((a, b) => Math.max(a, b), 0), v = M.v.slice(); for (let i = 1; i < v.length; i += 3) v[i] -= haut / 2; const q = new Float32Array(2 * n), L = [];
  const mesurer = o => recouvrement(ombre(projeter(v, o.c, CADRE, q), M.f, o.grand.w, CADRE), o.grand.m);
  const S = semer(v, M.f, 22000), s = semer(v, M.f, 9000), suivre = () => Object.assign(S, placer(S, v, M.f)); suivre(); Object.assign(s, placer(s, v, M.f)); S.C = teintes(M, S); s.C = teintes(M, s); S.peint = new Uint8Array(S.n);
  const preparer = (vue, H, seuil) => { const e = encadrer(vue.silhouette, vue.l, vue.h, H, seuil), a = distances(e.m, e.w, H, -1), b = distances(e.m, e.w, H, 1); e.D = a.map((x, i) => Math.max(x, b[i])); e.teinte = couleursDe(vue, e); return e; };
  vues.forEach((vue, k) => {
    progres(0.02 + 0.3 * k / vues.length); const grand = encadrer(vue.silhouette, vue.l, vue.h, CADRE), petit = preparer(vue, CALAGE, 0.31), mini = preparer(vue, CALAGE / 2, 0.31);      // 0,31 : un demi-point plus large, comme le modèle dessiné par points
    let mieux = null; for (const d of departs(s, mini, vue.nom)) { const r = trouverCamera(S, petit, d.x, false); if (!mieux || r.y < mieux.y) mieux = r; }
    const o = { nom: vue.nom, grand, petit, c: mieux.x, y: mieux.y, teinte: couleursDe(vue, grand) }; o.avant = mesurer(o); if (o.avant > 0.8) L.push(o); else L.ecartees = [...(L.ecartees || []), { nom: vue.nom, avant: o.avant }];
  });
  // la face passe en dernier : c'est elle qui compte le plus
  // Le dos a le même contour que la face, et un côté le même que l'autre : deux photos qui se contredisent étireraient le modèle.
  // La forme suit donc la face (largeur et hauteur) et le meilleur des deux côtés (profondeur seulement) ; les autres photos ne servent qu'aux couleurs.
  const cotes = L.filter(o => /gauche|droit/.test(o.nom)).sort((a, b) => a.avant - b.avant), face = L.find(o => o.nom === 'face') || L.find(o => o.nom === 'dos');
  const ordre = [...cotes, face].filter(Boolean), tours = ordre.length > 1 ? [7.2, 5.6, 4.8, 4, 3.4] : [7.2, 4.8, 3.4]; let pas = 0;
  for (const [tour, sigma] of tours.entries()) for (const o of ordre) {
    const k0 = o === face || cotes.length < 2 ? 1 : 0.7;
    progres(0.32 + 0.66 * pas++ / (tours.length * ordre.length)); if (tour < 3) { suivre(); o.c = trouverCamera(S, o.petit, o.c, true).x; }
    const w = o.grand.w, [dx, dy] = glisser(ombre(projeter(v, o.c, CADRE, q), M.f, w, CADRE), o.grand.m, w, CADRE, sigma, tour ? 60 : 120, [2.5, 1.2, 0.8][Math.min(tour, 2)]), [X, Y, Z] = tourner3(o.c);
    for (let i = 0; i < n; i++) {
      const x = Math.max(0, Math.min(w - 1.001, q[2 * i] - 0.5)), y = Math.max(0, Math.min(CADRE - 1.001, q[2 * i + 1] - 0.5)), p = Math.floor(x), r = Math.floor(y), s = x - p, t = y - r, j = r * w + p, lire = a => (a[j] * (1 - s) + a[j + 1] * s) * (1 - t) + (a[j + w] * (1 - s) + a[j + w + 1] * s) * t;
      const f = (1 - o.c[3] * (Z[0] * v[3 * i] + Z[1] * v[3 * i + 1] + Z[2] * v[3 * i + 2])) / (CADRE * o.c[4]), a = lire(dx) * f * k0, b = o !== face && face ? 0 : -lire(dy) * f; for (let k = 0; k < 3; k++) v[3 * i + k] += a * X[k] + b * Y[k];
    }
  }
  // La face est calée. Chaque autre photo est recalée sur ce que les précédentes montrent déjà : un œil vu par deux photos doit tomber au même endroit.
  suivre(); if (S.C && face.teinte) { peindre(S, face); for (const o of L.filter(o => o !== face).sort((a, b) => a.y - b.y)) { o.c = trouverCamera(S, o.petit, o.c, true).x; if (o.teinte) peindre(S, o); } }
  else for (const o of L) if (!ordre.includes(o)) o.c = trouverCamera(S, o.petit, o.c, true).x;
  const scores = L.map(o => ({ nom: o.nom, avant: o.avant, apres: mesurer(o), camera: o.c, cadre: o.grand }));
  M.v.set(v); normaliser(M); return { scores, ecartees: L.ecartees || [], v };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { epouserPhotos, encadrer, ombre, projeter });
