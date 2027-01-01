/* ---------- motifs ----------  (à la suite de details.js, dans le même Worker)
   La pièce imprimée doit montrer les mêmes détails que la vue « Couleurs ». On regarde donc le modèle en couleurs de tous les côtés, comme avec
   un appareil photo (regarder), on cherche dans chaque image ce qui mérite d'être gravé (motifs), puis on déplace la surface de la pièce (graver) :
   le clair ressort, le sombre se creuse. Rien n'est réglé pour un objet précis. */
const SANS_PHOTO = 173;                          // transparence des points de texture qu'aucune photo ne montre (posée par habiller)
const NET = 1200, SAUT = 0.015;                  // NET : points d'image pour la taille de l'objet ; SAUT : différence de profondeur entre deux objets qui se cachent
const REGARDS = [[0, 0.1], [60, 0.1], [120, 0.1], [180, 0.1], [240, 0.1], [300, 0.1], [0, 0.95], [120, 0.95], [240, 0.95]];      // tour et hauteur, comme une caméra

function parLignes(A, w, h, f) {                 // même calcul sur toutes les lignes puis toutes les colonnes
  const tourner = (A, w, h) => { const B = new Float32Array(w * h), c = 32; for (let Y = 0; Y < h; Y += c) for (let X = 0; X < w; X += c) for (let y = Y, y1 = Math.min(h, Y + c); y < y1; y++) for (let x = X, x1 = Math.min(w, X + c); x < x1; x++) B[x * h + y] = A[y * w + x]; return B; };
  const B = new Float32Array(w * h); for (let y = 0; y < h; y++) f(A, B, y * w, w); const C = tourner(B, w, h); for (let x = 0; x < w; x++) f(C, B, x * h, h); return tourner(B, h, w);
}
function flouter(A, w, h, e) {                   // e petit : vrai flou gaussien ; e grand : trois moyennes glissantes, aussi rapide quelle que soit la largeur
  if (e < 2.5) { const k = Math.max(1, Math.ceil(2.5 * e)), g = Float32Array.from({ length: 2 * k + 1 }, (_, i) => Math.exp(-((i - k) ** 2) / (2 * e * e))); return parLignes(A, w, h, (A, B, o, l) => { for (let i = 0; i < l; i++) { let t = 0; for (let j = Math.max(-k, -i), m = Math.min(k, l - 1 - i); j <= m; j++) t += g[j + k] * A[o + i + j]; B[o + i] = t; } }); }
  const R = Math.max(1, Math.round((Math.sqrt(4 * e * e + 1) - 1) / 2)), T = new Float64Array(Math.max(w, h) + 1), k = 1 / (2 * R + 1);
  return parLignes(A, w, h, (A, B, o, l) => { let S = A, s0 = o; for (let n = 0; n < 3; n++) { let t = 0; for (let i = 0; i < l; i++) { t += S[s0 + i]; T[i + 1] = t; } for (let i = 0; i < l; i++) B[o + i] = k * (T[Math.min(l, i + R + 1)] - T[Math.max(0, i - R)]); S = B; } });
}
function voisinage(A, w, h, r, sens) {             // plus petite (sens 1) ou plus grande (-1) valeur dans un carré de côté 2r + 1 (van Herk)
  const c = 2 * r + 1, T = Math.max(w, h) + 2 * r, a = new Float32Array(T), b = new Float32Array(T), v = new Float32Array(T).fill(1e6);
  return parLignes(A, w, h, (A, B, o, l) => { const m = l + 2 * r; for (let i = 0; i < l; i++) v[i + r] = sens * A[o + i]; for (let i = l + r; i < m; i++) v[i] = 1e6; for (let i = 0; i < m; i++) a[i] = i % c ? Math.min(a[i - 1], v[i]) : v[i]; for (let i = m - 1; i >= 0; i--) b[i] = i === m - 1 || i % c === c - 1 ? v[i] : Math.min(b[i + 1], v[i]); for (let i = 0; i < l; i++) B[o + i] = sens * Math.min(b[i], a[i + 2 * r]); });
}
/* Q : clarté de l'image (0 à 100) ; dans : points de l'objet ; H : taille de l'objet en points. Rend une carte de -1 (creux) à 1 (bosse).
   Traits, lettres, yeux, coutures et rayures sont gardés ; les ombres, les reflets et le grain de la matière sont laissés de côté. */
function motifs(Q, dans, w, h, H) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1, bas = Infinity, haut = -Infinity; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (dans[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (Q[i] < bas) bas = Q[i]; if (Q[i] > haut) haut = Q[i]; }
  if (haut - bas < 4) return new Float32Array(w * h); x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w, x1 + 4); y1 = Math.min(h, y1 + 4);
  if ((x1 - x0) * (y1 - y0) < 0.85 * w * h) { const W = x1 - x0, h2 = y1 - y0, q = new Float32Array(W * h2), e = new Uint8Array(W * h2), o = new Float32Array(w * h); for (let y = 0; y < h2; y++) { const a = (y + y0) * w + x0; q.set(Q.subarray(a, a + W), y * W); e.set(dans.subarray(a, a + W), y * W); } const g = motifs(q, e, W, h2, H); for (let y = 0; y < h2; y++) o.set(g.subarray(y * W, (y + 1) * W), (y + y0) * w + x0); return o; }
  const n = w * h, R = Math.max(3, Math.round(0.018 * H)), un = Float32Array.from(dans), relief = new Float32Array(n), poids = new Map();
  const flou = (A, e) => { let W = poids.get(e); if (!W) poids.set(e, W = flouter(un, w, h, e)); const B = new Float32Array(n); for (let i = 0; i < n; i++) if (dans[i]) B[i] = A[i]; const V = flouter(B, w, h, e); for (let i = 0; i < n; i++) V[i] = dans[i] ? V[i] / W[i] : 0; return V; };      // calculé seulement avec les points de l'objet
  const net = flou(Q, Math.max(0.6, 0.0011 * H)), pente = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (dans[i] && dans[i - 1] && dans[i + 1] && dans[i - w] && dans[i + w]) pente[i] = Math.hypot(net[i + 1] - net[i - 1], net[i + w] - net[i - w]) / 2; }
  const vif = voisinage(pente, w, h, Math.max(2, Math.round(0.006 * H)), -1);      // la plus forte pente du voisinage : un motif a un bord franc, un reflet s'éteint doucement
  // Les motifs clairs d'abord, puis les sombres une fois les clairs effacés : sinon le vide entre deux lettres claires passerait pour un motif sombre.
  // À côté de motifs bien marqués, ce qui est bien moins contrasté (grain du cuir, tricot) n'est gravé qu'en léger.
  let A = net; for (const sens of [1, -1]) {
    const B = new Float32Array(n).fill(1e6); for (let i = 0; i < n; i++) if (dans[i]) B[i] = sens * A[i]; const e = voisinage(B, w, h, R, 1); for (let i = 0; i < n; i++) if (!dans[i]) e[i] = -1e6;
    const fond = flou(voisinage(e, w, h, R, -1), R / 3), reste = new Float32Array(n), c = new Float32Array(n), franc = new Float32Array(n);      // fond : ce qu'il y aurait sans le motif
    for (let i = 0; i < n; i++) if (dans[i]) { const x = sens * A[i] - fond[i]; reste[i] = x > 0 ? sens * fond[i] : A[i]; if (x <= 0) continue; c[i] = x; franc[i] = lisser(0.9, 1.8, vif[i] * 0.01 * H / x); }
    const plein = voisinage(voisinage(franc, w, h, R, -1), w, h, R, 1), fort = flou(voisinage(c, w, h, 2 * R, -1), R);
    for (let i = 0; i < n; i++) if (c[i] > 0) { const a = sens > 0 ? lisser(4, 15, c[i]) : 0.8 * lisser(5, 20, c[i]); relief[i] += sens * plein[i] * a * (0.3 + 0.7 * lisser(0.25, 0.6, c[i] / (fort[i] + 1))); }
    A = reste;
  }
  const lisse = grain(net, relief, dans, w, h, H); for (let i = 0; i < n; i++) if (relief[i]) relief[i] *= lisse[(i / w >> 1) * (w + 1 >> 1) + (i % w >> 1)];
  const petit = 16 * (H / 1200) ** 2, vu = new Uint8Array(n), pile = []; for (let i0 = w; i0 < n - w; i0++) if (!vu[i0] && Math.abs(relief[i0]) > 0.3) {      // un point isolé plus petit que la buse : du grain, pas un motif
    pile.length = 0; pile.push(i0); vu[i0] = 1; for (let a = 0; a < pile.length; a++) for (const e of [1, -1, w, -w]) { const j = pile[a] + e; if (j >= 0 && j < n && !vu[j] && Math.abs(relief[j]) > 0.3) { vu[j] = 1; pile.push(j); } } if (pile.length < petit) for (const j of pile) relief[j] = 0;
  }
  return flou(relief, Math.max(0.6, 0.0009 * H));
}

/* Le grain d'une matière (pierre, peau, bruit) part dans tous les sens et couvre tout ; un trait, une lettre ou une plume a des bords orientés.
   Rend, à moitié de la taille de l'image, ce qu'il faut garder du relief : 0 dans le grain, 1 ailleurs. */
function grain(net, relief, dans, w, h, H) {
  const W = w + 1 >> 1, n = W * (h + 1 >> 1), K = n / W, xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n), un = new Float32Array(n), plein = new Float32Array(n), e = H / 1200;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!dans[i] || !dans[i - 1] || !dans[i + 1] || !dans[i - w] || !dans[i + w]) continue; const a = net[i + 1] - net[i - 1], b = net[i + w] - net[i - w], j = (y >> 1) * W + (x >> 1); xx[j] += a * a; yy[j] += b * b; xy[j] += a * b; un[j]++; if (Math.abs(relief[i]) > 0.3) plein[j]++; }
  const p = flouter(xx, W, K, 2 * e), q = flouter(yy, W, K, 2 * e), s = flouter(xy, W, K, 2 * e), sens = new Float32Array(n), fort = new Float32Array(n); for (let i = 0; i < n; i++) if (un[i]) { const t = p[i] + q[i]; if (t < 1e-6) continue; fort[i] = Math.sqrt(t); sens[i] = Math.hypot(p[i] - q[i], 2 * s[i]) / fort[i]; }
  const S = flouter(sens, W, K, 8 * e), F = flouter(fort, W, K, 8 * e), P = flouter(plein, W, K, 8 * e), U = flouter(un, W, K, 8 * e), g = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) if (un[i] && F[i] > 1e-6) g[i] = 1 - (1 - lisser(0.34, 0.48, S[i] / F[i])) * lisser(0.12, 0.3, P[i] / U[i]);
  return g;
}

/* Le modèle en couleurs vu depuis une direction, sans ombre : clarté et profondeur de chaque point, puis ses motifs. */
function regarder(M, tour, haut) {
  const a = tour * Math.PI / 180, X = [Math.cos(a), 0, -Math.sin(a)], Z = [Math.cos(haut) * Math.sin(a), Math.sin(haut), Math.cos(haut) * Math.cos(a)], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], { v, f, uv, c } = M, n = v.length / 3, px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const i of f) { const q = 3 * i, x = X[0] * v[q] + X[2] * v[q + 2], y = Y[0] * v[q] + Y[1] * v[q + 1] + Y[2] * v[q + 2]; px[i] = x; py[i] = y; pz[i] = Z[0] * v[q] + Z[1] * v[q + 1] + Z[2] * v[q + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ox = 4 - x0 * NET, oy = 4 + y1 * NET, w = Math.ceil((x1 - x0) * NET) + 8, h = Math.ceil((y1 - y0) * NET) + 8, m = w * h, z = new Float32Array(m).fill(-9), de = new Int32Array(m).fill(-1); for (const i of f) if (py[i] < 9) { px[i] = px[i] * NET + ox; py[i] = 1e4 + oy - py[i] * NET; } for (let i = 0; i < n; i++) py[i] -= 1e4;
  for (let t = 0; t < f.length; t += 3) {
    const a = f[t], b = f[t + 1], c = f[t + 2], ax = px[a], ay = py[a], ux = px[b] - ax, uy = py[b] - ay, wx = px[c] - ax, wy = py[c] - ay, D = ux * wy - uy * wx; if (!D) continue; const za = pz[a], zu = pz[b] - za, zw = pz[c] - za;
    for (let y = Math.max(0, Math.ceil(ay + Math.min(0, uy, wy) - 0.5)), yf = Math.min(h - 1, Math.floor(ay + Math.max(0, uy, wy) - 0.5)); y <= yf; y++) for (let x = Math.max(0, Math.ceil(ax + Math.min(0, ux, wx) - 0.5)), xf = Math.min(w - 1, Math.floor(ax + Math.max(0, ux, wx) - 0.5)); x <= xf; x++) {
      const p = x + 0.5 - ax, q = y + 0.5 - ay, s = (p * wy - q * wx) / D, r = (ux * q - uy * p) / D; if (s < 0 || r < 0 || s + r > 1) continue; const g = za + s * zu + r * zw, i = y * w + x; if (g > z[i]) { z[i] = g; de[i] = t; }
    }
  }
  const Q = new Float32Array(m), clair = new Float32Array(m), bleu = new Float32Array(m), vive = new Float32Array(m), dans = new Uint8Array(m), zone = [0, 0, 0], lab = [0, 0, 0], k = [0, 0, 0], gr = M.groupes || [], image = []; gr.forEach((g, q) => { for (let t = g.debut; t < g.debut + g.nombre; t += 3) image[t / 3] = q; });
  for (let i = 0; i < m; i++) {
    const t = de[i]; if (t < 0) continue; dans[i] = 1; const a = f[t], b = f[t + 1], d = f[t + 2], ax = px[a], ay = py[a], ux = px[b] - ax, uy = py[b] - ay, wx = px[d] - ax, wy = py[d] - ay, D = ux * wy - uy * wx, p = i % w + 0.5 - ax, q = (i / w | 0) + 0.5 - ay, s = (p * wy - q * wx) / D, r = (ux * q - uy * p) / D, o = 1 - s - r;
    for (let j = 0; j < 3; j++) k[j] = o * c[3 * a + j] + s * c[3 * b + j] + r * c[3 * d + j]; const g = gr[image[t / 3]], I = g && g.image;
    if (I) {                                     // moyenne des points de texture couverts par ce point d'image
      const U = o * uv[2 * a] + s * uv[2 * b] + r * uv[2 * d], V = o * uv[2 * a + 1] + s * uv[2 * b + 1] + r * uv[2 * d + 1], e = Math.min(3, Math.max(0, Math.sqrt(Math.abs((uv[2 * b] - uv[2 * a]) * (uv[2 * d + 1] - uv[2 * a + 1]) - (uv[2 * b + 1] - uv[2 * a + 1]) * (uv[2 * d] - uv[2 * a])) * I.w * I.h / Math.abs(D)))), N = e < 1.3 ? 1 : e < 2.3 ? 2 : 3, tx = (U - Math.floor(U)) * I.w - 0.5, ty = (V - Math.floor(V)) * I.h - 0.5; let R = 0, G = 0, B = 0; if (I.habillee && I.d[4 * (Math.max(0, Math.min(I.h - 1, Math.round(ty))) * I.w + Math.max(0, Math.min(I.w - 1, Math.round(tx)))) + 3] === SANS_PHOTO) dans[i] = 2;
      if (N === 1) { const x = Math.floor(tx), y = Math.floor(ty), fx = tx - x, fy = ty - y, xa = Math.max(0, x), xb = Math.min(I.w - 1, x + 1), ya = Math.max(0, y) * I.w, yb = Math.min(I.h - 1, y + 1) * I.w; for (const [q, e] of [[ya + xa, (1 - fx) * (1 - fy)], [ya + xb, fx * (1 - fy)], [yb + xa, (1 - fx) * fy], [yb + xb, fx * fy]]) { R += e * I.d[4 * q]; G += e * I.d[4 * q + 1]; B += e * I.d[4 * q + 2]; } }
      else { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = 4 * (Math.max(0, Math.min(I.h - 1, Math.round(ty + y - (N - 1) / 2))) * I.w + Math.max(0, Math.min(I.w - 1, Math.round(tx + x - (N - 1) / 2)))); R += I.d[q]; G += I.d[q + 1]; B += I.d[q + 2]; } R /= N * N; G /= N * N; B /= N * N; }
      k[0] *= R / 255; k[1] *= G / 255; k[2] *= B / 255;
    }
    zone[dans[i]]++; versLab(Math.min(1, k[0]), Math.min(1, k[1]), Math.min(1, k[2]), lab, 0); clair[i] = lab[0]; bleu[i] = Math.max(0, -lab[2]); vive[i] = Math.hypot(lab[1], lab[2]); Q[i] = lab[0] + 0.35 * lab[2];      // un or sur du brun ressort mieux qu'un simple reflet gris
  }
  // Objet presque tout noir à petits motifs en couleur : un motif bleu ou violet y est plus clair que le fond (sans cela il s'efface), et une différence
  // de lumière sans couleur y est un reflet, qui compte trois fois moins. Une grande surface colorée n'est pas un motif : rien ne change.
  let noirs = 0, points = 0; for (let i = 0; i < m; i++) if (dans[i]) { points++; if (vive[i] <= 25 && clair[i] < 35) noirs++; }
  const sombre = lisser(0.6, 0.75, noirs / (points || 1)); if (sombre > 0 && vive.some(x => x > 38)) {
    const e = 0.035 * NET, un = flouter(Float32Array.from(dans, x => x ? 1 : 0), w, h, e), C = flouter(Float32Array.from(vive, x => x > 38 ? 1 : 0), w, h, e); let petits = 0; for (let i = 0; i < m; i++) if (dans[i] && vive[i] > 38 && C[i] < 0.6 * un[i]) petits++;
    const part = petits / points, inverse = 0.7 * sombre * lisser(0.002, 0.01, part), reflets = 0.67 * sombre * lisser(0.016, 0.026, part);
    if (inverse > 0) { const A = flouter(clair, w, h, e); for (let i = 0; i < m; i++) if (dans[i]) Q[i] += inverse * bleu[i] - reflets * (1 - lisser(12, 28, vive[i])) * (clair[i] - A[i] / un[i]); }
  }
  const brut = dans.slice(); if (zone[1] && zone[2]) { const u = Float32Array.from(dans, x => x === 1 ? 1 : x ? -1 : 0), f = flouter(u, w, h, 5); zone[1] = zone[2] = 0; for (let i = 0; i < m; i++) if (dans[i]) zone[dans[i] = f[i] >= 0 ? 1 : 2]++; }      // sans les petites taches isolées
  // la partie couverte par la photo et celle peinte par l'IA sont lues à part : leur raccord n'est pas un motif, et les points mélangés du raccord ne comptent pas
  let couture = null; if (zone[1] && zone[2]) { const u = new Uint8Array(m).fill(1); for (let i = w; i < m - w; i++) if (dans[i] && (dans[i - 1] === 3 - dans[i] || dans[i + 1] === 3 - dans[i] || dans[i - w] === 3 - dans[i] || dans[i + w] === 3 - dans[i])) u[i] = 0; couture = distances(u, w, h, -1); }
  const lire = () => { const L = [1, 2].filter(z => zone[z] > 0.002 * m).map(z => motifs(Q, zone[3 - z] ? dans.map((x, i) => x === z && brut[i] === z && couture[i] >= 3 ? 1 : 0) : dans.map(x => x ? 1 : 0), w, h, NET)); return L.length > 1 ? L[0].map((x, i) => x + L[1][i]) : L[0] || new Float32Array(m); };
  // au bord d'un bras qui passe devant le corps, la différence de couleur n'est pas un motif
  const seul = new Uint8Array(m); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (dans[i] && Math.abs(z[i] - z[i - 1]) < SAUT && Math.abs(z[i] - z[i + 1]) < SAUT && Math.abs(z[i] - z[i - w]) < SAUT && Math.abs(z[i] - z[i + w]) < SAUT) seul[i] = 1; }
  const loin = distances(seul, w, h, -1), r = lire(), relief = new Int8Array(m), sur = new Uint8Array(m), marge = 0.012 * NET;
  for (let i = 0; i < m; i++) if (dans[i]) { if (couture) r[i] *= lisser(3, 9, couture[i]); relief[i] = Math.round(127 * Math.max(-1, Math.min(1, r[i]))); sur[i] = Math.round(255 * lisser(0.25 * marge, marge, loin[i])); }
  return { X, Y, Z, ox, oy, w, h, z, relief, sur, Q: M.garderImages ? Q : null };
}
const RIEN = [0, 0];
/* relief à graver en un point de la surface (repère du modèle) de normale n : [valeur de -1 à 1, confiance de 0 à 1] */
function reliefEn(vues, x, y, z, nx, ny, nz, tol, o) {
  let S = 0, W = 0; for (const q of vues) {
    const face = nx * q.Z[0] + ny * q.Z[1] + nz * q.Z[2]; if (face < 0.35) continue;
    const u = (q.X[0] * x + q.X[2] * z) * NET + q.ox - 0.5, t = q.oy - (q.Y[0] * x + q.Y[1] * y + q.Y[2] * z) * NET - 0.5, a = Math.floor(u), b = Math.floor(t); if (a < 0 || b < 0 || a >= q.w - 1 || b >= q.h - 1) continue;
    const i = b * q.w + a, p = q.Z[0] * x + q.Z[1] * y + q.Z[2] * z, s = u - a, r = t - b, j = (r > 0.5 ? i + q.w : i) + (s > 0.5 ? 1 : 0); if (!q.sur[j] || Math.abs(q.z[j] - p) > tol / face) continue;
    let g = lisser(0.35, 0.8, face) * q.sur[j] / 255; g *= g; W += g; S += g * ((q.relief[i] * (1 - s) + q.relief[i + 1] * s) * (1 - r) + (q.relief[i + q.w] * (1 - s) + q.relief[i + q.w + 1] * s) * r) / 127;
  }
  o[0] = W ? S / W : 0; o[1] = lisser(0, 0.15, W); return o;
}

/* Déplace la surface de la pièce selon les motifs ; là où il y a un bord de motif, le maillage est d'abord découpé plus fin.
   v : points en mm ; listes : triangles (plusieurs listes qui partagent les mêmes points). Rend { v, listes }. */
function graver(pas, r, vues, v, listes, finesse) {
  const force = r.fig_motifs ?? 0.6, k = r.fig_taille, haut = force * Math.min(1.2, 0.009 * k), tol = 1.2 * pas / k + 0.004, plat = Math.max(0.01 * k, 2 * pas), o = [0, 0]; let sol = Infinity; for (let i = 1; i < v.length; i += 3) if (v[i] < sol) sol = v[i];
  const normer = (N, i) => { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; };
  v = v.slice(); let n = v.length / 3, N = new Float32Array(v.length); for (const f of listes) for (let t = 0; t < f.length; t += 3) { const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2], p = y * Z - z * Y, q = z * X - x * Z, s = x * Y - y * X; for (const e of [a, b, c]) { N[e] += p; N[e + 1] += q; N[e + 2] += s; } } for (let i = 0; i < v.length; i += 3) normer(N, i);
  const valeur = (v, N, i) => { reliefEn(vues, v[3 * i] / k, v[3 * i + 1] / k, v[3 * i + 2] / k, N[3 * i], N[3 * i + 1], N[3 * i + 2], tol, o); return o[0] * o[1] * lisser(0, plat, v[3 * i + 1] - sol - 0.3); };
  let R = new Float32Array(n); for (let i = 0; i < n; i++) R[i] = valeur(v, N, i);
  for (let cote = pas; cote > finesse; cote /= 2) {
    // un bord de motif passe-t-il entre ces deux points ? Chaque arête n'est regardée qu'une fois.
    const actif = new Uint8Array(n); for (const f of listes) for (let t = 0; t < f.length; t += 3) { const a = f[t], b = f[t + 1], c = f[t + 2], x = Math.min(R[a], R[b], R[c]), y = Math.max(R[a], R[b], R[c]); if (y - x > 0.06) actif[a] = actif[b] = actif[c] = 1; }
    let nt = 0; for (const f of listes) for (let t = 0; t < f.length; t += 3) if (actif[f[t]] || actif[f[t + 1]] || actif[f[t + 2]]) nt++; if (!nt) break;
    let taille = 1; while (taille < 4 * nt) taille *= 2; const table = new Int32Array(taille).fill(-1), A = new Int32Array(3 * nt), B = new Int32Array(3 * nt), m = new Int32Array(3 * nt).fill(-1); let na = 0, nn = 0;
    const arete = (a, b) => { if (!actif[a] && !actif[b]) return -1; if (a > b) { const t = a; a = b; b = t; } let q = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0 & taille - 1; while (table[q] >= 0) { const e = table[q]; if (A[e] === a && B[e] === b) return e; q = q + 1 & taille - 1; } A[na] = a; B[na] = b; table[q] = na; return na++; };
    for (const f of listes) for (let t = 0; t < f.length; t += 3) { arete(f[t], f[t + 1]); arete(f[t + 1], f[t + 2]); arete(f[t + 2], f[t]); }
    const P = new Float32Array(3), Q = new Float32Array(3), milieu = e => { const a = 3 * A[e], b = 3 * B[e]; for (let j = 0; j < 3; j++) { P[j] = (v[a + j] + v[b + j]) / 2; Q[j] = N[a + j] + N[b + j]; } normer(Q, 0); }, val = new Float32Array(na);
    for (let e = 0; e < na; e++) { milieu(e); val[e] = valeur(P, Q, 0); const x = R[A[e]], y = R[B[e]]; if (Math.max(x, y, val[e]) - Math.min(x, y, val[e]) > 0.15) m[e] = nn++; }
    if (!nn) break; const v2 = new Float32Array(v.length + 3 * nn), N2 = new Float32Array(v2.length), R2 = new Float32Array(n + nn); v2.set(v); N2.set(N); R2.set(R); for (let e = 0; e < na; e++) if (m[e] >= 0) { milieu(e); v2.set(P, 3 * (n + m[e])); N2.set(Q, 3 * (n + m[e])); R2[n + m[e]] = val[e]; }
    listes = listes.map(f => {
      let plus = 0; const g = (a, b) => { const e = arete(a, b); return e < 0 || m[e] < 0 ? -1 : n + m[e]; }; for (let t = 0; t < f.length; t += 3) plus += (g(f[t], f[t + 1]) >= 0) + (g(f[t + 1], f[t + 2]) >= 0) + (g(f[t + 2], f[t]) >= 0);
      const s = new Uint32Array(f.length + 3 * plus); let p = 0; const poser = (a, b, c) => { s[p++] = a; s[p++] = b; s[p++] = c; };
      for (let t = 0; t < f.length; t += 3) {
        let a = f[t], b = f[t + 1], c = f[t + 2], x = g(a, b), y = g(b, c), z = g(c, a); const k = (x >= 0) + (y >= 0) + (z >= 0);
        if (!k) poser(a, b, c); else if (k === 3) { poser(a, x, z); poser(x, b, y); poser(z, y, c); poser(x, y, z); }
        else if (k === 1) { while (x < 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; poser(a, x, c); poser(x, b, c); }
        else { while (z >= 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; poser(x, b, y); poser(a, x, y); poser(a, y, c); }
      }
      return s;
    }); v = v2; N = N2; R = R2; n += nn;
  }
  for (let i = 0; i < n; i++) if (R[i]) for (let j = 0; j < 3; j++) v[3 * i + j] += haut * R[i] * N[3 * i + j];
  return { v, listes };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { regarder, motifs, graver, REGARDS });
