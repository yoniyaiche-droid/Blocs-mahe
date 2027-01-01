/* ---------- détails ----------  (à la suite de contours.js, dans le même Worker)
   L'IA refait les motifs de travers. Une fois le modèle calé sur les photos, on y projette leurs vraies couleurs (habiller),
   puis les motifs sont gravés dans la pièce : le clair ressort, le sombre se creuse (graver). */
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
    L.push({ c: s.camera, axes: tourner3(s.camera), w, h, z, devant, bord: distances(s.cadre.m, s.cadre.w, CADRE, -1), lw: s.cadre.w, vers: s.cadre.vers, image: vue.image, ex: vue.image.w / vue.l, ey: vue.image.h / vue.h, fort: s.nom === 'face' ? 3 : 1 });
  }
  if (!L.length) return false;
  const coul = [0, 0, 0, 0];                     // et la confiance dans les motifs : faible près du contour, où la photo a des reflets
  const voir = (o, px, py, pz, nx, ny, nz) => {  // poids et couleur de la photo en ce point du modèle
    const [X, Y, Z] = o.axes, face = nx * Z[0] + ny * Z[1] + nz * Z[2]; if (face < 0.2) return 0; const p = Z[0] * px + Z[1] * py + Z[2] * pz, f = CADRE * o.c[4] / (1 - o.c[3] * p), u = (X[0] * px + X[1] * py + X[2] * pz) * f + CADRE * o.c[5], w = CADRE * o.c[6] - (Y[0] * px + Y[1] * py + Y[2] * pz) * f;
    const a = Math.floor(u * FIN), b = Math.floor(w * FIN); if (a < 0 || b < 0 || a >= o.w || b >= o.h) return 0; const i = b * o.w + a; if (o.devant[i] > p + 0.03 || o.z[i] > p + 0.012) return 0;
    const bord = o.bord[Math.floor(w) * o.lw + Math.floor(u)], poids = lisser(0.2, 0.5, face) * lisser(1.5, 5, bord); if (!poids) return 0; coul[3] = lisser(0.35, 0.6, face) * lisser(4, 12, bord);
    const { k, cx, cy, large } = o.vers, I = o.image, x = Math.max(0, Math.min(I.w - 1.001, ((u - large / 2) / k + cx) * o.ex - 0.5)), y = Math.max(0, Math.min(I.h - 1.001, ((w - CADRE / 2) / k + cy) * o.ey - 0.5)), g = Math.floor(x), h = Math.floor(y), s = x - g, t = y - h, j = 4 * (h * I.w + g), e = 4 * I.w;
    for (let q = 0; q < 3; q++) coul[q] = (I.d[j + q] * (1 - s) + I.d[j + 4 + q] * s) * (1 - t) + (I.d[j + e + q] * (1 - s) + I.d[j + e + 4 + q] * s) * t; return poids;
  };
  const somme = [0, 0, 0, 0, 0], meler = (px, py, pz, nx, ny, nz) => { somme.fill(0); let p = 0; for (const o of L) { const w = voir(o, px, py, pz, nx, ny, nz); if (!w) continue; p = Math.max(p, w); const g = w * w * o.fort; for (let q = 0; q < 4; q++) somme[q] += g * coul[q]; somme[4] += g; } if (p) for (let q = 0; q < 4; q++) somme[q] /= somme[4]; return p; };
  // là où aucune photo ne voit, les couleurs de l'IA sont accordées à celles des photos (même moyenne, même contraste)
  const accorder = (lire, ecrire, n, poids) => {
    const A = [0, 0, 0], B = [0, 0, 0], A2 = [0, 0, 0], B2 = [0, 0, 0]; let t = 0; for (let i = 0; i < n; i++) { const w = poids[i]; if (w < 128) continue; t++; for (let q = 0; q < 3; q++) { const a = lire(i, q, 0), b = lire(i, q, 1); A[q] += a; A2[q] += a * a; B[q] += b; B2[q] += b * b; } }
    const ok = t > 200, g = A.map((a, q) => ok ? Math.max(0.6, Math.min(1.7, Math.sqrt(Math.max(4, B2[q] / t - (B[q] / t) ** 2) / Math.max(4, A2[q] / t - (a / t) ** 2)))) : 1);
    for (let i = 0; i < n; i++) { const w = poids[i] / 255; for (let q = 0; q < 3; q++) { const a = lire(i, q, 0), b = ok ? (a - A[q] / t) * g[q] + B[q] / t : a; ecrire(i, q, b * (1 - w) + lire(i, q, 1) * w); } }
  };
  const avecImage = M.groupes && M.uv && M.groupes.some(g => g.image);
  if (avecImage) for (const g of M.groupes) {
    if (!g.image) continue; const { w, h, d } = g.image, neuf = new Uint8ClampedArray(w * h * 3), motif = new Uint8Array(w * h).fill(173), poids = new Uint8Array(w * h), f = M.f, uv = M.uv;
    for (let t = g.debut; t < g.debut + g.nombre; t += 3) {
      const [a, b, c] = [f[t], f[t + 1], f[t + 2]], nx = N[3 * a] + N[3 * b] + N[3 * c], ny = N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1], nz = N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2]; if (!L.some(o => nx * o.axes[2][0] + ny * o.axes[2][1] + nz * o.axes[2][2] > 0)) continue;
      const du = Math.floor(Math.min(uv[2 * a], uv[2 * b], uv[2 * c])), dv = Math.floor(Math.min(uv[2 * a + 1], uv[2 * b + 1], uv[2 * c + 1])), ax = (uv[2 * a] - du) * w, ay = (uv[2 * a + 1] - dv) * h, bx = (uv[2 * b] - du) * w, by = (uv[2 * b + 1] - dv) * h, cx = (uv[2 * c] - du) * w, cy = (uv[2 * c + 1] - dv) * h;
      const D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!D) continue; const marge = 1.5 * Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), Math.hypot(cx - bx, cy - by)) / Math.abs(D);      // un point de plus tout autour : pas de couture
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1.5)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) + 0.5)); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1.5)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) + 0.5)); x <= x1; x++) {
        let s = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / D, r = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / D; if (s < -marge || r < -marge || s + r > 1 + marge) continue; const dedans = s >= 0 && r >= 0 && s + r <= 1, i = y * w + x; if (!dedans && poids[i]) continue;
        s = Math.max(0, Math.min(1, s)); r = Math.max(0, Math.min(1 - s, r)); const k = 1 - s - r, en = (A, j) => k * A[3 * a + j] + s * A[3 * b + j] + r * A[3 * c + j], X = en(N, 0), Y = en(N, 1), Z = en(N, 2), l = Math.hypot(X, Y, Z) || 1, p = meler(en(v, 0), en(v, 1), en(v, 2), X / l, Y / l, Z / l);
        if (255 * p < poids[i]) continue;       // texture partagée par deux endroits (les deux faces d'une coque) : le mieux vu gagne
        poids[i] = Math.round(255 * p); if (p) { for (let q = 0; q < 3; q++) neuf[3 * i + q] = somme[q]; motif[i] = 128 + 127 * somme[3]; }
      }
    }
    const o = new Uint8ClampedArray(d.length).fill(255); accorder((i, q, photo) => photo ? neuf[3 * i + q] : d[4 * i + q], (i, q, x) => { o[4 * i + q] = x; }, w * h, poids); for (let i = 0; i < w * h; i++) o[4 * i + 3] = motif[i]; g.image = { w, h, d: o, habillee: true };      // dans la transparence : la confiance, de 128 à 255
  } else {                                       // modèle sans couleurs : une couleur par point
    const n = v.length / 3, neuf = new Float32Array(3 * n), poids = new Uint8Array(n), m = [0, 0, 0]; let t = 0; for (let i = 0; i < n; i++) { const p = meler(v[3 * i], v[3 * i + 1], v[3 * i + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2]); poids[i] = Math.round(255 * p); if (p) { for (let q = 0; q < 3; q++) { neuf[3 * i + q] = somme[q]; m[q] += p * somme[q]; } t += p; } } if (!t) return false;
    M.c = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) M.c[3 * i + q] = (poids[i] / 255 * neuf[3 * i + q] + (1 - poids[i] / 255) * m[q] / t) / 255; if (!M.groupes) M.groupes = [{ debut: 0, nombre: M.f.length, image: null }]; if (!M.uv) M.uv = new Float32Array(2 * n);
  }
  return true;
}

/* Déplace les points de la pièce : motifs clairs vers l'extérieur, motifs sombres vers l'intérieur. « force » de 0 à 1. */
function graver(G, r, v, F) {
  const { d, n, L, P, ny, o, pas } = G, { cases, rvb, connu, motif } = surface(G), force = r.fig_motifs ?? 0.6; if (!force) return; const H = r.fig_taille, haut = force * Math.min(1, 0.009 * H), bloc = Math.max(1.5 * pas, 0.017 * H), lum = new Float32Array(cases.length), lab = [0, 0, 0];
  const X = Math.ceil(G.nx * pas / bloc) + 4, Y = Math.ceil(ny * pas / bloc) + 4, Z = Math.ceil(G.nz * pas / bloc) + 4; let S = new Float32Array(X * Y * Z), W = new Float32Array(X * Y * Z);      // moyenne des alentours : une grille grossière
  const ou = i => [(i % L) * pas / bloc + 1, (((i / L) | 0) % ny) * pas / bloc + 1, ((i / P) | 0) * pas / bloc + 1], coins = (i, f) => { const [x, y, z] = ou(i), a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = x - a, t = y - b, u = z - c; for (let q = 0; q < 8; q++) f((c + (q >> 2)) * X * Y + (b + (q >> 1 & 1)) * X + a + (q & 1), (q & 1 ? s : 1 - s) * (q >> 1 & 1 ? t : 1 - t) * (q >> 2 ? u : 1 - u)); };
  cases.forEach((i, j) => { if (!connu[j]) return; versLab(rvb[3 * j] / 255, rvb[3 * j + 1] / 255, rvb[3 * j + 2] / 255, lab, 0); lum[j] = lab[0]; coins(i, (c, w) => { S[c] += w * lab[0]; W[c] += w; }); });
  for (const e of [1, X, X * Y]) { const flou = A => { const B = A.slice(); for (let i = e; i < A.length - e; i++) B[i] = (A[i - e] + 2 * A[i] + A[i + e]) / 4; return B; }; S = flou(S); W = flou(W); }
  const ecart = new Float32Array(cases.length), tri = []; cases.forEach((i, j) => { if (!connu[j]) return; let s = 0, w = 0; coins(i, (c, k) => { s += k * S[c]; w += k * W[c]; }); ecart[j] = (lum[j] - s / w) * motif[j] / 255; if (j % 7 === 0) tri.push(Math.abs(ecart[j])); });
  tri.sort((a, b) => a - b); const unite = Math.max(9, tri[Math.floor(0.95 * tri.length)] || 0), plat = Math.max(0.05 * H * 0.2, 2 * pas);
  const case_ = new Int32Array(n).fill(-1); cases.forEach((i, j) => { case_[i] = j; }); const num = G.num, C = [0, 1, L, L + 1, P, P + 1, P + L, P + L + 1], dh = new Float32Array(v.length / 3); let sol = Infinity; for (let i = 1; i < v.length; i += 3) if (v[i] < sol) sol = v[i];
  for (let i = 0; i < n; i++) { const s = num[i]; if (s < 0) continue; let t = 0, k = 0, libre = true; for (const c of C) { const j = case_[i + c]; if (j >= 0) { if (!connu[j]) libre = false; t += ecart[j]; k++; } } if (!k || !libre) continue; const x = t / k / unite, a = Math.abs(x); dh[s] = haut * Math.sign(x) * lisser(0.15, 0.7, a) * lisser(0, plat, v[3 * s + 1] - sol - 0.3); }
  for (let tour = 0; tour < 2; tour++) {          // des bords francs mais pas en escalier
    const s = new Float32Array(dh.length), k = new Uint8Array(dh.length); for (const f of F) for (let t = 0; t < f.length; t += 3) for (let q = 0; q < 3; q++) { const a = f[t + q], b = f[t + (q + 1) % 3]; if (k[a] < 250) { s[a] += dh[b]; k[a]++; } } for (let i = 0; i < dh.length; i++) if (k[i] && dh[i]) dh[i] = 0.4 * dh[i] + 0.6 * s[i] / k[i]; }
  const N = new Float32Array(v.length); for (const f of F) for (let t = 0; t < f.length; t += 3) { const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2], p = y * Z - z * Y, q = z * X - x * Z, r = x * Y - y * X; for (const k of [a, b, c]) { N[k] += p; N[k + 1] += q; N[k + 2] += r; } }
  for (let s = 0; s < dh.length; s++) if (dh[s]) { const l = Math.hypot(N[3 * s], N[3 * s + 1], N[3 * s + 2]); if (l) for (let k = 0; k < 3; k++) v[3 * s + k] += dh[s] * N[3 * s + k] / l; }
}
if (typeof module !== 'undefined') Object.assign(module.exports, { habiller, graver });
