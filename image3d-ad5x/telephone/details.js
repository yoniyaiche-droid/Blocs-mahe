/* ---------- détails ----------  (à la suite de contours.js, dans le même Worker)
   L'IA refait les motifs de travers. Une fois le modèle calé sur les photos, on y projette leurs vraies couleurs (habiller).
   C'est la vue « Couleurs » ; motifs.js y lit ensuite ce qui doit être gravé dans la pièce. */
const lisser = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function normales(v, f) {                        // une par point, adoucies, même là où la texture est coupée
  const n = v.length / 3, meme = new Map(), de = new Uint32Array(n), N = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) { const c = (Math.round(v[3 * i] * 65536) + 131072) * 68719476736 + (Math.round(v[3 * i + 1] * 65536) + 131072) * 262144 + Math.round(v[3 * i + 2] * 65536) + 131072, q = meme.get(c); if (q === undefined) meme.set(c, i); de[i] = q === undefined ? i : q; }
  for (let t = 0; t < f.length; t += 3) {
    const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2], p = y * Z - z * Y, q = z * X - x * Z, r = x * Y - y * X;
    for (let k = 0; k < 3; k++) { const o = 3 * de[f[t + k]]; N[o] += p; N[o + 1] += q; N[o + 2] += r; }
  }
  for (let i = 0; i < n; i++) { const o = 3 * de[i], l = de[i] === i ? Math.hypot(N[o], N[o + 1], N[o + 2]) || 1 : 1; for (let k = 0; k < 3; k++) N[3 * i + k] = N[o + k] / l; } return N;
}
function doubler({ w, h, d }) {                  // texture deux fois plus fine dans chaque sens, adoucie
  const W = 2 * w, o = new Uint8ClampedArray(16 * w * h); for (let y = 0; y < 2 * h; y++) {
    const a = Math.max(0, (y - 1) >> 1) * w, b = Math.min(h - 1, (y + 1) >> 1) * w, v = y & 1 ? 0.25 : 0.75; for (let x = 0; x < W; x++) { const e = Math.max(0, (x - 1) >> 1), f = Math.min(w - 1, (x + 1) >> 1), u = x & 1 ? 0.25 : 0.75, p = 4 * (y * W + x); for (let q = 0; q < 3; q++) o[p + q] = (d[4 * (a + e) + q] * (1 - u) + d[4 * (a + f) + q] * u) * (1 - v) + (d[4 * (b + e) + q] * (1 - u) + d[4 * (b + f) + q] * u) * v; o[p + 3] = 255; }
  } return { w: W, h: 2 * h, d: o };
}
const GRIS = 110, SOMBRE = 12, corriger = (x, g) => Math.max((x + SOMBRE) * g - SOMBRE, 0.6 * g * x);      // change la clarté sans jamais écraser un objet sombre en noir
/* Deux photos n'ont pas la même lumière, et les couleurs de l'IA en ont encore une autre. On compare, zone par zone, la teinte moyenne de chaque photo à celle
   de l'IA au même endroit ; on en tire un écart qui varie doucement sur toute la surface, prolongé là où aucune photo ne voit. Rend des gains par point du modèle :
   un tableau par photo, puis un pour l'IA. */
function egaliser(M, v, N, L, voir, coul) {
  const S = semer(v, M.f, 50000), { P, N: F } = placer(S, v, M.f), C = new Float32Array(3 * S.n), K = L.length, T = 40, zones = new Map(), Z = [], cle = (a, b, c, d) => (((a + 64) * 256 + b + 64) * 256 + c + 64) * 6 + d, sens = (x, y, z) => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return a >= b && a >= c ? (x > 0 ? 0 : 1) : b >= c ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5; };
  if (!teintes(M, S, C)) C.fill(GRIS);
  for (let i = 0; i < S.n; i++) {                // zones : petits cubes, séparés selon le côté vers lequel regarde la surface
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], nx = F[3 * i], ny = F[3 * i + 1], nz = F[3 * i + 2], k = cle(Math.floor(x * T), Math.floor(y * T), Math.floor(z * T), sens(nx, ny, nz)); let o = zones.get(k);
    if (!o) { o = { i: Z.length, c: [Math.floor(x * T), Math.floor(y * T), Math.floor(z * T)], p: [0, 0, 0], n: [0, 0, 0], k: 0, w: new Float64Array(K), q: new Float64Array(K), a: new Float64Array(3 * K), b: new Float64Array(3 * K), v: [], g: [] }; zones.set(k, o); Z.push(o); } o.k++; o.p[0] += x; o.p[1] += y; o.p[2] += z; o.n[0] += nx; o.n[1] += ny; o.n[2] += nz;
    for (let j = 0; j < K; j++) { const w = voir(L[j], x, y, z, nx, ny, nz); if (!w) continue; o.w[j] += w; o.q[j] += w * (0.15 + L[j].droit) * L[j].fort; for (let q = 0; q < 3; q++) { o.a[3 * j + q] += w * C[3 * i + q]; o.b[3 * j + q] += w * coul[q]; } }
  }
  for (const o of Z) { const l = Math.hypot(...o.n) || 1; for (let q = 0; q < 3; q++) { o.p[q] /= o.k; o.n[q] /= l; } }
  const proche = (o, p, n) => Math.exp(-T * T * ((o.p[0] - p[0]) ** 2 + (o.p[1] - p[1]) ** 2 + (o.p[2] - p[2]) ** 2) / 1.6), pareil = (o, n) => o.n[0] * n[0] + o.n[1] * n[1] + o.n[2] * n[2];
  const autour = (c, f) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) for (let e = 0; e < 6; e++) { const o = zones.get(cle(c[0] + a, c[1] + b, c[2] + d, e)); if (o) f(o); } };
  for (const o of Z) autour(o.c, u => { const g = proche(u, o.p) * Math.max(0.04, pareil(u, o.n)); if (g > 0.004) { o.v.push(u.i); o.g.push(g); } });
  // prolonge des valeurs connues (sûreté s, de 0 à 1) à toute la surface, en douceur
  const etendre = (D, s, tours) => { const R = D.slice(); for (let t = 0; t < tours; t++) for (let k = 0; k < Z.length; k++) { const i = t & 1 ? Z.length - 1 - k : k, o = Z[i], f = 8 * s[i]; let g = f, a = f * D[3 * i], b = f * D[3 * i + 1], c = f * D[3 * i + 2]; for (let e = 0; e < o.v.length; e++) { const j = o.v[e], h = o.g[e]; if (j === i) continue; g += h; a += h * R[3 * j]; b += h * R[3 * j + 1]; c += h * R[3 * j + 2]; } if (g > 1e-6) { R[3 * i] = a / g; R[3 * i + 1] = b / g; R[3 * i + 2] = c / g; } } return R; };
  const B = new Float64Array(3 * Z.length), poids = new Float64Array(Z.length), sur = new Float64Array(Z.length), E = L.map((_, j) => {
    const D = new Float64Array(3 * Z.length), s = new Float64Array(Z.length); for (const o of Z) { let w = 0, k = 0, m = 0; const a = [0, 0, 0], b = [0, 0, 0]; for (let e = 0; e < o.v.length; e++) { const u = Z[o.v[e]], g = o.g[e]; if (pareil(u, o.n) < 0.3) continue; w += g * u.w[j]; k += g * u.k; m += g * u.q[j]; for (let q = 0; q < 3; q++) { a[q] += g * u.a[3 * j + q]; b[q] += g * u.b[3 * j + q]; } } if (w < 0.5) continue;
      s[o.i] = Math.min(1, 1.5 * w / k); const r = (m / k) ** 4; for (let q = 0; q < 3; q++) { const d = D[3 * o.i + q] = Math.max(-1.5, Math.min(1.5, Math.log((b[q] / w + SOMBRE) / (a[q] / w + SOMBRE)))); B[3 * o.i + q] += r * d; } poids[o.i] += r; sur[o.i] = Math.max(sur[o.i], s[o.i]); } return etendre(D, s, 60);
  });
  for (let i = 0; i < Z.length; i++) if (poids[i]) for (let q = 0; q < 3; q++) B[3 * i + q] /= poids[i]; const R = etendre(B, sur, 300), n = v.length / 3, G = Array.from({ length: K + 1 }, () => new Float32Array(3 * n).fill(1)), t = new Float64Array(3 * K + 3);
  for (let i = 0; i < n; i++) {
    const p = [v[3 * i], v[3 * i + 1], v[3 * i + 2]], m = [N[3 * i], N[3 * i + 1], N[3 * i + 2]]; let g = 0; t.fill(0); autour(p.map(x => Math.floor(x * T)), o => { const h = proche(o, p) * Math.max(0.02, pareil(o, m)); g += h; for (let q = 0; q < 3; q++) { t[3 * K + q] += h * R[3 * o.i + q]; for (let j = 0; j < K; j++) t[3 * j + q] += h * E[j][3 * o.i + q]; } }); if (!g) continue;
    for (let q = 0; q < 3; q++) { const r = t[3 * K + q] / g; G[K][3 * i + q] = Math.exp(r); for (let j = 0; j < K; j++) G[j][3 * i + q] = Math.exp(Math.max(-0.8, Math.min(0.8, r - t[3 * j + q] / g))); }
  } return G;
}
/* contours : résultat d'epouserPhotos ; vues : avec « image » {w, h, d} en plus. Remplace les textures (ou les couleurs) de M. Rend vrai si une photo a servi. */
function habiller(M, vues, contours) {
  const v = contours.v, N = normales(v, M.f), FIN = 3, L = [];
  for (const s of contours.scores) {
    const vue = vues.find(x => x.nom === s.nom); if (!vue || !vue.image) continue; const w = s.cadre.w * FIN, h = CADRE * FIN, q = projeter(v, s.camera, h, new Float32Array(v.length / 3 * 2)), Z = tourner3(s.camera)[2], z = new Float32Array(w * h).fill(-9), f = M.f;
    const prof = i => Z[0] * v[3 * i] + Z[1] * v[3 * i + 1] + Z[2] * v[3 * i + 2];
    for (let t = 0; t < f.length; t += 3) {      // profondeur de ce que la photo voit
      const [a, b, c] = [f[t], f[t + 1], f[t + 2]], ax = q[2 * a], ay = q[2 * a + 1], bx = q[2 * b], by = q[2 * b + 1], cx = q[2 * c], cy = q[2 * c + 1], D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!D) continue; const pa = prof(a), pb = prof(b), pc = prof(c);
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) - 0.5)); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) - 0.5)); x <= x1; x++) {
        const s1 = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / D, s2 = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / D; if (s1 < 0 || s2 < 0 || s1 + s2 > 1) continue; const p = pa + s1 * (pb - pa) + s2 * (pc - pa), i = y * w + x; if (p > z[i]) z[i] = p;
      }
    }
    // près du bord d'un membre qui passe devant, la photo montre ce membre et pas ce qu'il y a derrière
    const R = 4, t = z.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = z[y * w + x]; for (let k = -R; k <= R; k++) { const a = x + k; if (a >= 0 && a < w && z[y * w + a] > m) m = z[y * w + a]; } t[y * w + x] = m; }
    const devant = new Float32Array(w * h); for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let m = t[y * w + x]; for (let k = -R; k <= R; k++) { const a = y + k; if (a >= 0 && a < h && t[a * w + x] > m) m = t[a * w + x]; } devant[y * w + x] = m; }
    L.push({ c: s.camera, axes: tourner3(s.camera), w, h, z, devant, bord: distances(s.cadre.m, s.cadre.w, CADRE, -1), lw: s.cadre.w, vers: s.cadre.vers, image: vue.image, ex: vue.image.w / vue.l, ey: vue.image.h / vue.h, fort: s.nom === 'face' ? 1.35 : 1 });
  }
  if (!L.length) return false;
  const coul = [0, 0, 0];
  const voir = (o, px, py, pz, nx, ny, nz) => {  // confiance (0 à 1) et couleur de la photo en ce point du modèle ; o.droit : à quel point elle le voit de face
    const [X, Y, Z] = o.axes, face = nx * Z[0] + ny * Z[1] + nz * Z[2]; if (face < 0.2) return 0; const p = Z[0] * px + Z[1] * py + Z[2] * pz, f = CADRE * o.c[4] / (1 - o.c[3] * p), u = (X[0] * px + X[1] * py + X[2] * pz) * f + CADRE * o.c[5], w = CADRE * o.c[6] - (Y[0] * px + Y[1] * py + Y[2] * pz) * f;
    const a = Math.floor(u * FIN), b = Math.floor(w * FIN); if (a < 0 || b < 0 || a >= o.w || b >= o.h) return 0; const i = b * o.w + a; if (o.devant[i] > p + 0.03 || o.z[i] > p + 0.012) return 0;
    const bord = o.bord[Math.floor(w) * o.lw + Math.floor(u)], poids = lisser(0.2, 0.5, face) * lisser(1.5, 6, bord); if (!poids) return 0; o.droit = face;      // au ras du contour, la photo n'a que des reflets
    const { k, cx, cy, large } = o.vers, I = o.image, x = Math.max(0, Math.min(I.w - 1.001, ((u - large / 2) / k + cx) * o.ex - 0.5)), y = Math.max(0, Math.min(I.h - 1.001, ((w - CADRE / 2) / k + cy) * o.ey - 0.5)), g = Math.floor(x), h = Math.floor(y), s = x - g, t = y - h, j = 4 * (h * I.w + g), e = 4 * I.w;
    for (let q = 0; q < 3; q++) coul[q] = (I.d[j + q] * (1 - s) + I.d[j + 4 + q] * s) * (1 - t) + (I.d[j + e + q] * (1 - s) + I.d[j + e + 4 + q] * s) * t; return poids;
  };
  const gains = egaliser(M, v, N, L, voir, coul);      // pour chaque photo, puis pour les couleurs de l'IA : de quoi les amener toutes à la même lumière
  /* En chaque point, la photo qui le voit le mieux l'emporte presque seule : mélanger deux photos dédoublerait les motifs. Leurs écarts de lumière ont
     déjà disparu, le passage de l'une à l'autre ne se voit donc pas. gain(j, q) : gain de la photo j, teinte q, en ce point. */
  const somme = [0, 0, 0, 0], meler = (px, py, pz, nx, ny, nz, gain) => {
    somme.fill(0); let p = 0; for (let j = 0; j < L.length; j++) { const o = L[j], w = voir(o, px, py, pz, nx, ny, nz); if (!w) continue; p = Math.max(p, w); let g = w * (0.15 + o.droit) * o.fort; g *= g; g *= g; g *= g; g *= g; for (let q = 0; q < 3; q++) somme[q] += g * corriger(coul[q], gain(j, q)); somme[3] += g; }
    if (p) for (let q = 0; q < 3; q++) somme[q] /= somme[3]; return p;
  };
  const avecImage = M.groupes && M.uv && M.groupes.some(g => g.image);
  if (avecImage) for (const g of M.groupes) {
    if (!g.image) continue; if (M.groupes.length === 1 && Math.max(g.image.w, g.image.h) <= 2048) g.image = doubler(g.image);      // la photo est plus fine que la texture de l'IA
    const { w, h, d } = g.image, neuf = new Uint8ClampedArray(w * h * 3), poids = new Uint8Array(w * h), deja = new Uint8Array(w * h), f = M.f, uv = M.uv;
    for (let t = g.debut; t < g.debut + g.nombre; t += 3) {
      const [a, b, c] = [f[t], f[t + 1], f[t + 2]];
      const du = Math.floor(Math.min(uv[2 * a], uv[2 * b], uv[2 * c])), dv = Math.floor(Math.min(uv[2 * a + 1], uv[2 * b + 1], uv[2 * c + 1])), ax = (uv[2 * a] - du) * w, ay = (uv[2 * a + 1] - dv) * h, bx = (uv[2 * b] - du) * w, by = (uv[2 * b + 1] - dv) * h, cx = (uv[2 * c] - du) * w, cy = (uv[2 * c + 1] - dv) * h;
      const D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!D) continue; const marge = 1.5 * Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), Math.hypot(cx - bx, cy - by)) / Math.abs(D);      // un point de plus tout autour : pas de couture
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1.5)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) + 0.5)); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1.5)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) + 0.5)); x <= x1; x++) {
        let s = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / D, r = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / D; if (s < -marge || r < -marge || s + r > 1 + marge) continue; const dedans = s >= 0 && r >= 0 && s + r <= 1, i = y * w + x; if (!dedans && deja[i]) continue;
        s = Math.max(0, Math.min(1, s)); r = Math.max(0, Math.min(1 - s, r)); const k = 1 - s - r, en = (A, j) => k * A[3 * a + j] + s * A[3 * b + j] + r * A[3 * c + j], X = en(N, 0), Y = en(N, 1), Z = en(N, 2), l = Math.hypot(X, Y, Z) || 1, p = meler(en(v, 0), en(v, 1), en(v, 2), X / l, Y / l, Z / l, (j, q) => en(gains[j], q));
        if (255 * p < poids[i] || !p && deja[i]) continue;       // texture partagée par deux endroits (les deux faces d'une coque) : le mieux vu gagne
        poids[i] = Math.round(255 * p); deja[i] = 1; const e = lisser(0.35, 0.65, p); for (let q = 0; q < 3; q++) neuf[3 * i + q] = (p ? somme[q] * e : 0) + (e < 1 ? corriger(d[4 * i + q], en(gains[L.length], q)) * (1 - e) : 0);
      }
    }
    const o = new Uint8ClampedArray(d); for (let i = 0; i < w * h; i++) { if (deja[i]) for (let q = 0; q < 3; q++) o[4 * i + q] = neuf[3 * i + q]; o[4 * i + 3] = poids[i] < 128 ? SANS_PHOTO : 255; } g.image = { w, h, d: o, habillee: true };
  } else {                                       // modèle sans couleurs : une couleur par point
    const n = v.length / 3, c = new Float32Array(3 * n), ia = gains[L.length]; for (let i = 0; i < n; i++) { const p = meler(v[3 * i], v[3 * i + 1], v[3 * i + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2], (j, q) => gains[j][3 * i + q]), e = lisser(0.35, 0.65, p); for (let q = 0; q < 3; q++) c[3 * i + q] = Math.max(0, Math.min(1, ((p ? somme[q] * e : 0) + corriger(M.c ? 255 * M.c[3 * i + q] : GRIS, ia[3 * i + q]) * (1 - e)) / 255)); }
    M.c = c; if (!M.groupes) M.groupes = [{ debut: 0, nombre: M.f.length, image: null }]; if (!M.uv) M.uv = new Float32Array(2 * n);
  }
  return true;
}

if (typeof module !== 'undefined') Object.assign(module.exports, { habiller });
