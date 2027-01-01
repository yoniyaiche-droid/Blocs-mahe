/* ---------- sculpture ----------  (à la suite de moteur.js, dans le même Worker)
   Un modèle 3D venu d'une IA ou d'un fichier (GLB, STL) devient une pièce imprimable : il est refait en volume sur une grille,
   donc sans trou ni paroi en double, posé à plat, avec ou sans socle, d'une à quatre couleurs. X = largeur, Y = hauteur, Z = vers l'avant. */
const CASES_APERCU = 1.6e6, CASES_MAXI = 15e6, PEAU = 1.2;      // PEAU : mm de couleur sous la surface

/* lecture */
async function lireModele(tampon) {
  const d = new DataView(tampon), n = tampon.byteLength; let m = null;
  if (n > 20 && d.getUint32(0, true) === 0x46546c67) m = await lireGLB(tampon);
  else if (n >= 84 && n === 84 + 50 * d.getUint32(80, true)) m = lireSTL(d);
  else if (/^\s*solid/.test(new TextDecoder().decode(new Uint8Array(tampon, 0, Math.min(n, 80))))) m = lireSTLtexte(new TextDecoder().decode(tampon));
  if (!m) throw new Error("Ce fichier n'est pas un modèle 3D lisible ici. Choisis un fichier GLB ou STL.");
  if (m.f.length < 12 || m.v.some(x => !Number.isFinite(x))) throw new Error('Ce modèle 3D est vide ou abîmé.');
  normaliser(m); if (d.getUint32(0, true) === 0x46546c67) m.glb = tampon; return m;
}
function normaliser(m) {
  const bas = [Infinity, Infinity, Infinity], haut = [-Infinity, -Infinity, -Infinity]; for (const i of m.f) for (let k = 0; k < 3; k++) { const x = m.v[3 * i + k]; if (x < bas[k]) bas[k] = x; if (x > haut[k]) haut[k] = x; }
  const t = Math.max(...haut.map((x, k) => x - bas[k])); if (!(t > 0)) throw new Error('Ce modèle 3D est vide ou abîmé.');
  for (let i = 0; i < m.v.length; i++) { const k = i % 3; m.v[i] = (m.v[i] - (k === 1 ? bas[1] : (bas[k] + haut[k]) / 2)) / t; }      // plus grand côté = 1, pieds à 0, centré
}
const deboutSTL = v => { for (let i = 0; i < v.length; i += 3) { const y = v[i + 1]; v[i + 1] = v[i + 2]; v[i + 2] = -y; } return v; };      // un STL a la hauteur en Z
function lireSTL(d) {
  const n = d.getUint32(80, true), v = new Float32Array(9 * n);
  for (let i = 0, p = 96; i < n; i++, p += 50) for (let k = 0; k < 9; k++) v[9 * i + k] = d.getFloat32(p + 4 * k, true);
  return { ...souder(deboutSTL(v), Uint32Array.from({ length: 3 * n }, (_, i) => i)), uv: null, c: null, groupes: null };
}
function lireSTLtexte(t) {
  const v = Float32Array.from([...t.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].flatMap(m => [+m[1], +m[2], +m[3]]));
  return { ...souder(deboutSTL(v), Uint32Array.from({ length: Math.floor(v.length / 9) * 3 }, (_, i) => i)), uv: null, c: null, groupes: null };
}
async function decoderImage(octets, type) {
  const b = await createImageBitmap(new Blob([octets], { type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), k = Math.min(1, 2048 / Math.max(b.width, b.height)), w = Math.round(b.width * k), h = Math.round(b.height * k);
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, w, h); b.close(); return { w, h, d: g.getImageData(0, 0, w, h).data };
}
async function lireGLB(tampon) {
  const d = new DataView(tampon); let j = null, bin = null;
  for (let p = 12; p + 8 <= tampon.byteLength;) { const l = d.getUint32(p, true), t = d.getUint32(p + 4, true); if (t === 0x4e4f534a) j = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, p + 8, l))); else if (t === 0x004e4942 && !bin) bin = new Uint8Array(tampon, p + 8, l); p += 8 + l; }
  const non = (j.extensionsRequired || []).filter(x => !['KHR_mesh_quantization', 'EXT_texture_webp', 'KHR_materials_unlit', 'KHR_texture_transform'].includes(x)); if (non.length) throw new Error(`Ce fichier GLB est compressé (${non.join(', ')}) : choisis un GLB simple.`);
  const source = i => { const s = j.buffers[i]; if (!s.uri) return bin; const t = atob(s.uri.slice(s.uri.indexOf(',') + 1)); return Uint8Array.from(t, c => c.charCodeAt(0)); };
  const lire = i => {                            // un « accessor » en nombres simples, normalisés s'il le faut
    const a = j.accessors[i], nb = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [T, lecture, maxi] = { 5120: [1, 'getInt8', 127], 5121: [1, 'getUint8', 255], 5122: [2, 'getInt16', 32767], 5123: [2, 'getUint16', 65535], 5125: [4, 'getUint32', 1], 5126: [4, 'getFloat32', 1] }[a.componentType];
    const o = a.componentType === 5125 ? new Uint32Array(a.count * nb) : new Float32Array(a.count * nb); if (a.bufferView === undefined) return { o, nb };
    const bv = j.bufferViews[a.bufferView], s = source(bv.buffer), pas = bv.byteStride || T * nb, w = new DataView(s.buffer, s.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0)), k = a.normalized ? 1 / maxi : 1;
    for (let e = 0; e < a.count; e++) for (let c = 0; c < nb; c++) { const x = w[lecture](e * pas + c * T, true); o[e * nb + c] = k === 1 ? x : Math.max(-1, x * k); }
    return { o, nb };
  };
  const images = new Map(), image = i => { if (!images.has(i)) { const s = j.images[i]; images.set(i, s.bufferView === undefined ? null : decoderImage(new Uint8Array(source(j.bufferViews[s.bufferView].buffer)).slice(j.bufferViews[s.bufferView].byteOffset || 0, (j.bufferViews[s.bufferView].byteOffset || 0) + j.bufferViews[s.bufferView].byteLength), s.mimeType)); } return images.get(i); };
  const fois = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) o[4 * c + l] += a[4 * k + l] * b[4 * c + k]; return o; };
  const place = n => {
    if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1];
  };
  const morceaux = [], voir = (i, parent) => {
    const n = j.nodes[i], m = fois(parent, place(n)); if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) if ((p.mode ?? 4) === 4) morceaux.push([p, m]); (n.children || []).forEach(k => voir(k, m));
  }, unite = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const scene = j.scenes && j.scenes[j.scene || 0]; if (scene) scene.nodes.forEach(i => voir(i, unite)); else (j.nodes || []).forEach((_, i) => voir(i, unite));
  const V = [], F = [], U = [], C = [], groupes = []; let nv = 0, nf = 0, avecUV = false, avecC = false;
  for (const [p, m] of morceaux) {
    const v = lire(p.attributes.POSITION).o, n = v.length / 3, f = p.indices === undefined ? Uint32Array.from({ length: n }, (_, i) => i) : Uint32Array.from(lire(p.indices).o), mat = j.materials && j.materials[p.material], pbr = (mat && mat.pbrMetallicRoughness) || {};
    for (let i = 0; i < v.length; i += 3) { const [x, y, z] = [v[i], v[i + 1], v[i + 2]]; for (let k = 0; k < 3; k++) v[i + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]; }
    const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]); for (let i = 0; i < f.length; i += 3) { if (det < 0) { const t = f[i]; f[i] = f[i + 1]; f[i + 1] = t; } f[i] += nv; f[i + 1] += nv; f[i + 2] += nv; }
    const t = pbr.baseColorTexture && j.textures[pbr.baseColorTexture.index], webp = t && t.extensions && t.extensions.EXT_texture_webp, uv = p.attributes[`TEXCOORD_${(pbr.baseColorTexture && pbr.baseColorTexture.texCoord) || 0}`], col = p.attributes.COLOR_0;
    const c = new Float32Array(3 * n).fill(1); if (col !== undefined) { const { o, nb } = lire(col), k = j.accessors[col].componentType !== 5126 && !j.accessors[col].normalized ? 1 / 255 : 1; for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) c[3 * i + q] = o[nb * i + q] * k; avecC = true; }
    const teinte = pbr.baseColorFactor || [1, 1, 1, 1]; if (pbr.baseColorFactor || mat) avecC = avecC || teinte.slice(0, 3).some(x => x < 0.999);
    for (let i = 0; i < c.length; i++) c[i] = Math.max(0, Math.min(1, c[i] * teinte[i % 3]));
    const img = t && uv !== undefined ? await image(webp ? webp.source : t.source) : null; if (img) avecUV = true;
    V.push(v); F.push(f); C.push(c); U.push(img ? lire(uv).o : new Float32Array(2 * n)); groupes.push({ debut: nf, nombre: f.length, image: img }); nv += n; nf += f.length;
  }
  const coller = (T, l) => { const o = new T(l.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
  // COLOR_0 et baseColorFactor sont en lumière linéaire : ramenés en couleurs d'écran, comme l'image de texture (trimesh, lui, écrit déjà des couleurs d'écran)
  const ecran = /trimesh/i.test((j.asset && j.asset.generator) || ''), c = avecC || avecUV ? coller(Float32Array, C).map(x => ecran ? x : x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) : null;
  return { v: coller(Float32Array, V), f: coller(Uint32Array, F), uv: avecUV ? coller(Float32Array, U) : null, c: avecC || avecUV ? c : null, groupes };
}

/* volume : d = distance signée à la surface, en cases (négative dedans) ; tri = triangle le plus proche, près de la surface */
function mettreEnVolume(M, r, cases) {
  const k = r.fig_taille, S = souder(M.v, M.f), src = S.v, F0 = S.f, n3 = src.length, nT = F0.length / 3; let vol = 0, aire2 = 0;
  for (let i = 0; i < F0.length; i += 3) { const a = 3 * F0[i], b = 3 * F0[i + 1], c = 3 * F0[i + 2]; { const x = src[b] - src[a], y = src[b + 1] - src[a + 1], z = src[b + 2] - src[a + 2], X = src[c] - src[a], Y = src[c + 1] - src[a + 1], Z = src[c + 2] - src[a + 2]; aire2 += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X); } vol += src[a] * (src[b + 1] * src[c + 2] - src[b + 2] * src[c + 1]) + src[a + 1] * (src[b + 2] * src[c] - src[b] * src[c + 2]) + src[a + 2] * (src[b] * src[c + 1] - src[b + 1] * src[c]); }
  const bas = [Infinity, 0, Infinity], haut = [-Infinity, 0, -Infinity], pied = [Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < n3; i += 3) haut[1] = Math.max(haut[1], src[i + 1] * k);
  for (let i = 0; i < n3; i += 3) { for (const q of [0, 2]) { const x = src[i + q] * k; if (x < bas[q]) bas[q] = x; if (x > haut[q]) haut[q] = x; } if (src[i + 1] * k < 0.08 * haut[1]) { pied[0] = Math.min(pied[0], src[i] * k); pied[1] = Math.max(pied[1], src[i] * k); pied[2] = Math.min(pied[2], src[i + 2] * k); pied[3] = Math.max(pied[3], src[i + 2] * k); } }
  const H = haut[1], coupe = 0.006 * H; let socle = null;
  if (r.fig_socle) {
    const mx = (pied[0] + pied[1]) / 2, mz = (pied[2] + pied[3]) / 2, prise = Math.max(1.2, 0.015 * H);
    socle = { x: mx, z: mz, a: Math.max((pied[1] - pied[0]) / 2 + 3, 0.17 * H), b: Math.max((pied[3] - pied[2]) / 2 + 3, 0.17 * H), y0: coupe + prise - 3, y1: coupe + prise };
    bas[0] = Math.min(bas[0], mx - socle.a); haut[0] = Math.max(haut[0], mx + socle.a); bas[2] = Math.min(bas[2], mz - socle.b); haut[2] = Math.max(haut[2], mz + socle.b); bas[1] = Math.min(0, socle.y0);
  }
  const fin = Math.max(r.natif ? 0.15 : r.pas, 0.1), compte = p => haut.reduce((s, x, q) => s * (Math.ceil((x - bas[q]) / p) + 6), 1); let pas = fin; while (compte(pas) > cases) pas *= 1.02;
  const nx = Math.ceil((haut[0] - bas[0]) / pas) + 6, ny = Math.ceil((haut[1] - bas[1]) / pas) + 6, nz = Math.ceil((haut[2] - bas[2]) / pas) + 6, L = nx, P = nx * ny, n = P * nz, o = bas.map(x => x - 2.53 * pas), B = 1.8;
  const V = new Float64Array(n3); for (let i = 0; i < n3; i++) V[i] = (src[i] * k - o[i % 3]) / pas; const f = F0; if (vol < 0) for (let i = 0; i < f.length; i += 3) { const t = f[i]; f[i] = f[i + 1]; f[i + 1] = t; }
  const d = new Float32Array(n).fill(B), tri = new Int32Array(n).fill(-1);
  const mesurer = garder => {                    // distance au triangle le plus proche (Ericson, « closest point on triangle »)
    for (let t = 0; t < nT; t++) { if (garder && !garder[t]) continue;
      const a = 3 * f[3 * t], b = 3 * f[3 * t + 1], c = 3 * f[3 * t + 2], ax = V[a], ay = V[a + 1], az = V[a + 2], ux = V[b] - ax, uy = V[b + 1] - ay, uz = V[b + 2] - az, wx = V[c] - ax, wy = V[c + 1] - ay, wz = V[c + 2] - az;
      const qx = uy * wz - uz * wy, qy = uz * wx - ux * wz, qz = ux * wy - uy * wx, ql = Math.hypot(qx, qy, qz) || 1, uu = ux * ux + uy * uy + uz * uz, uw = ux * wx + uy * wy + uz * wz, ww = wx * wx + wy * wy + wz * wz, D = uu * ww - uw * uw;
      const x0 = Math.ceil(ax + Math.min(0, ux, wx) - B), x1 = Math.floor(ax + Math.max(0, ux, wx) + B), y0 = Math.ceil(ay + Math.min(0, uy, wy) - B), y1 = Math.floor(ay + Math.max(0, uy, wy) + B), z0 = Math.ceil(az + Math.min(0, uz, wz) - B), z1 = Math.floor(az + Math.max(0, uz, wz) + B);
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0, i = z * P + y * L + x0; x <= x1; x++, i++) {
        const px = x - ax, py = y - ay, pz = z - az, h = (px * qx + py * qy + pz * qz) / ql; if (h > d[i] || -h > d[i]) continue;
        const e = ux * px + uy * py + uz * pz, g = wx * px + wy * py + wz * pz; let s = ww * e - uw * g, m = uu * g - uw * e;      // coordonnées dans le triangle, × D
        if (D > 1e-12 && s >= 0 && m >= 0 && s + m <= D) { s /= D; m /= D; } else {
          let mieux = Infinity; const essai = (S, T) => { const X = px - S * ux - T * wx, Y = py - S * uy - T * wy, Z = pz - S * uz - T * wz, l = X * X + Y * Y + Z * Z; if (l < mieux) { mieux = l; s = S; m = T; } };
          essai(uu > 0 ? Math.max(0, Math.min(1, e / uu)) : 0, 0); essai(0, ww > 0 ? Math.max(0, Math.min(1, g / ww)) : 0); const q = uu - 2 * uw + ww, r2 = q > 0 ? Math.max(0, Math.min(1, (g - e + uu - uw) / q)) : 0; essai(1 - r2, r2);
        }
        const l = Math.hypot(px - s * ux - m * wx, py - s * uy - m * wy, pz - s * uz - m * wz); if (l < d[i]) { d[i] = l; tri[i] = t; }
      }
    }
  };
  // Des rayons suivent les trois axes. Ils notent où une surface coupe le pas entre deux cases voisines (mur : 1, 2 ou 4 selon l'axe)
  // et comptent les surfaces passées ; une surface trouée fausse un axe, pas les trois.
  // Les cases sont prises un peu à côté de la grille, pareil pour les trois axes : aucune ne tombe pile sur une surface.
  const pour = new Int8Array(n), contre = new Int8Array(n), delta = new Int8Array(n), mur = new Uint8Array(n), ecart = [1.37e-4, 2.11e-4, 3.07e-4];
  for (let axe = 0; axe < 3; axe++) {
    const u = (axe + 1) % 3, w = (axe + 2) % 3, pu = [1, L, P][u], pw = [1, L, P][w], pa = [1, L, P][axe], na = [nx, ny, nz][axe], E = ecart[u], G = ecart[w], bit = 1 << axe; if (axe) delta.fill(0);
    for (let t = 0; t < nT; t++) {
      const a = 3 * f[3 * t], b = 3 * f[3 * t + 1], c = 3 * f[3 * t + 2], au = V[a + u] - E, aw = V[a + w] - G, bu = V[b + u] - E, bw = V[b + w] - G, cu = V[c + u] - E, cw = V[c + w] - G, aire = (bu - au) * (cw - aw) - (bw - aw) * (cu - au); if (!aire) continue;
      const sens = aire > 0 ? -1 : 1, j0 = Math.ceil(Math.min(aw, bw, cw)), j1 = Math.floor(Math.max(aw, bw, cw)), i0 = Math.ceil(Math.min(au, bu, cu)), i1 = Math.floor(Math.max(au, bu, cu));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const A = ((bu - i) * (cw - j) - (bw - j) * (cu - i)) / aire, Q = ((cu - i) * (aw - j) - (cw - j) * (au - i)) / aire, C = 1 - A - Q; if (A < 0 || Q < 0 || C < 0) continue;
        const x = Math.max(0, Math.min(na - 1, Math.ceil(A * V[a + axe] + Q * V[b + axe] + C * V[c + axe] - ecart[axe]))) * pa + i * pu + j * pw; delta[x] += sens; mur[x] |= bit;
      }
    }
    for (let i = pa; i < n; i++) if (axe === 2 || (axe === 1 ? i % P >= L : i % L)) delta[i] += delta[i - pa];      // nombre de surfaces passées depuis le bord
    for (let i = 0; i < n; i++) {
      const g = delta[i] !== 0, h = delta[i] !== delta[axe === 2 ? i % P + n - P : axe === 1 ? i - i % P + P - L + i % L : i - i % L + L - 1];      // vu d'un côté, vu de l'autre
      if (g) { if (h) pour[i]++; } else if (!h) contre[i]++;
    }
  }
  const dedans = delta; let pile = new Int32Array(1 << 18), np = 0; const empiler = i => { if (np === pile.length) { const t = new Int32Array(2 * np); t.set(pile); pile = t; } pile[np++] = i; };
  const border = vu => { for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { const a = z * P + y * L; if (!z || !y || z === nz - 1 || y === ny - 1) vu.fill(2, a, a + nx); else vu[a] = vu[a + nx - 1] = 2; } };
  const inonder = vu => {                        // vu : 1 = on ne passe pas ; rend 1 partout où l'on arrive depuis le bord de la grille
    np = 0; border(vu);
    for (let i = P; i < n - P; i++) if (!vu[i] && (vu[i - 1] === 2 || vu[i + 1] === 2 || vu[i - L] === 2 || vu[i + L] === 2 || vu[i - P] === 2 || vu[i + P] === 2)) {
      vu[i] = 2; empiler(i); while (np) { const q = pile[--np]; if (!vu[q - 1]) { vu[q - 1] = 2; empiler(q - 1); } if (!vu[q + 1]) { vu[q + 1] = 2; empiler(q + 1); } if (!vu[q - L]) { vu[q - L] = 2; empiler(q - L); } if (!vu[q + L]) { vu[q + L] = 2; empiler(q + L); } if (!vu[q - P]) { vu[q - P] = 2; empiler(q - P); } if (!vu[q + P]) { vu[q + P] = 2; empiler(q + P); } }
    }
    for (let i = 0; i < n; i++) vu[i] = vu[i] === 2 ? 1 : 0; return vu;
  };
  const avancer = (vu, q) => {                   // de la case q vers ses voisines, sans traverser de surface
    if (!vu[q - 1] && !(mur[q] & 1)) { vu[q - 1] = 2; empiler(q - 1); } if (!vu[q + 1] && !(mur[q + 1] & 1)) { vu[q + 1] = 2; empiler(q + 1); }
    if (!vu[q - L] && !(mur[q] & 2)) { vu[q - L] = 2; empiler(q - L); } if (!vu[q + L] && !(mur[q + L] & 2)) { vu[q + L] = 2; empiler(q + L); }
    if (!vu[q - P] && !(mur[q] & 4)) { vu[q - P] = 2; empiler(q - P); } if (!vu[q + P] && !(mur[q + P] & 4)) { vu[q + P] = 2; empiler(q + P); }
  };
  // Le dehors est ce qu'on atteint depuis le bord sans traverser de surface : juste même pour une peau creuse plus fine qu'une case (TRELLIS.2).
  const atteint = new Uint8Array(n); np = 0; border(atteint); atteint[P + L + 1] = 2; empiler(P + L + 1); while (np) avancer(atteint, pile[--np]);
  for (let i = 0; i < n; i++) dedans[i] = !atteint[i] || pour[i] > contre[i] ? 1 : 0;
  // Une peau trop mince pour être imprimée (moins de 0,6 mm), ouverte quelque part : tout ce qu'elle entoure sur 5 côtés sur 6 est à remplir.
  if (2 * (Math.abs(vol) / 6) / (aire2 / 2) * k < 0.6) {
    const abri = contre.fill(0); let plein = 0, creux = 0;
    for (const [pa, bit] of [[1, 1], [L, 2], [P, 4]]) {
      const ligne = pa === 1 ? nx : pa === L ? ny : nz, debut = i => pa === 1 ? i % L === 0 : pa === L ? i % P < L : i < P;
      for (let i = 0; i < n; i++) if (debut(i)) { let vu = 0; for (let q = 0, c = i; q < ligne; q++, c += pa) { if (mur[c] & bit) vu = 1; abri[c] += vu; } vu = 0; for (let q = ligne - 1, c = i + q * pa; q >= 0; q--, c -= pa) { abri[c] += vu; if (mur[c] & bit) vu = 1; } }
    }
    for (let i = 0; i < n; i++) if (dedans[i]) plein++; else if (abri[i] > 4) creux++;
    if (creux > 0.3 * plein) {
      // zone par zone, sans traverser de surface : le creux de la pièce est fermé de tous côtés presque partout, pas l'espace entre un bras et le ventre
      const zone = new Uint8Array(n); for (let i = 0; i < n; i++) zone[i] = dedans[i] || abri[i] < 5 ? 1 : 0; border(zone);
      for (let i = P; i < n - P; i++) if (!zone[i]) { const l = [i]; zone[i] = 2; let six = 0; for (let g = 0; g < l.length; g++) { if (abri[l[g]] > 5) six++; np = 0; avancer(zone, l[g]); while (np) l.push(pile[--np]); } if (six > 0.3 * l.length) for (const q of l) dedans[q] = 1; }
      for (let tour = 0; tour < 3; tour++) for (let i = P; i < n - P; i++) if (!dedans[i] && abri[i] > 2 && dedans[i - 1] + dedans[i + 1] + dedans[i - L] + dedans[i + L] + dedans[i - P] + dedans[i + P] > 3) dedans[i] = 1;
      for (let i = 0; i < n; i++) atteint[i] = dedans[i] ? 0 : 1;
    }
  }
  const matiere = Math.abs(vol) / 6 * (k / pas) ** 3, creuse = libre => { let q = 0; for (let i = 0; i < n; i++) if (!libre[i]) q++; return q > 500 && matiere < 0.5 * q; };      // peu de matière pour la place prise : une peau
  const paroi = libre => {                       // d'une peau double, ne garder que la paroi du dehors : devant elle, il y a des cases libres
    const g = new Uint8Array(nT); for (let t = 0; t < nT; t++) {
      const a = 3 * f[3 * t], b = 3 * f[3 * t + 1], c = 3 * f[3 * t + 2], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
      let qx = uy * wz - uz * wy, qy = uz * wx - ux * wz, qz = ux * wy - uy * wx; const l = Math.hypot(qx, qy, qz); if (!l) continue; qx /= l; qy /= l; qz /= l;
      const mx = (V[a] + V[b] + V[c]) / 3, my = (V[a + 1] + V[b + 1] + V[c + 1]) / 3, mz = (V[a + 2] + V[b + 2] + V[c + 2]) / 3;
      for (let s = 0.5; s < 1.2 && !g[t]; s += 0.6) { const x = Math.floor(mx + s * qx), y = Math.floor(my + s * qy), z = Math.floor(mz + s * qz); for (let q = 0; q < 8; q++) { const X = x + (q & 1), Y = y + (q >> 1 & 1), Z = z + (q >> 2); if (libre[Z * P + Y * L + X] && (X - mx) * qx + (Y - my) * qy + (Z - mz) * qz > 0.1) { g[t] = 1; break; } } }
    }
    return g;
  };
  let double = creuse(atteint); mesurer(double ? paroi(atteint) : null);
  // Les vides enfermés sont remplis. Si la pièce est une coque percée, les petits trous sont bouchés d'abord, sinon elle resterait creuse.
  const dehors = inonder(Uint8Array.from(dedans)), large = atteint; for (let i = 0; i < n; i++) large[i] = dedans[i] || tri[i] >= 0 ? 1 : 0; inonder(large); let plein = 0, creux = 0;
  for (let i = 0; i < n; i++) { if (!dehors[i]) plein++; else if (!large[i] && tri[i] < 0) creux++; }
  if (creux > 0.05 * plein) {                    // du bord large jusqu'à la surface, sans la traverser
    for (let i = 0; i < n; i++) if (large[i]) large[i] = 2; for (let tour = 0; tour < 5; tour++) { const bord = []; for (let i = P; i < n - P; i++) if (large[i] === 2 && (!large[i - 1] || !large[i + 1] || !large[i - L] || !large[i + L] || !large[i - P] || !large[i + P])) bord.push(i); np = 0; for (const i of bord) avancer(large, i); }
    for (let i = 0; i < n; i++) dehors[i] = large[i] ? 1 : 0; if (!double && creuse(dehors)) { double = true; d.fill(B); tri.fill(-1); mesurer(paroi(dehors)); }
  }
  for (let i = 0; i < n; i++) dedans[i] = dehors[i] ? 0 : 1;
  // Un seul morceau : ce qui flotte à côté est retiré.
  const six = [-1, 1, -L, L, -P, P], num = pour.fill(0); let groupe = 0, mieux = 0, taille = 0; const tailles = [0];
  for (let i = 0; i < n && groupe < 126; i++) if (dedans[i] && !num[i]) { let t = 0; num[i] = ++groupe; np = 0; empiler(i); while (np) { const q = pile[--np]; t++; for (let k = 0; k < 6; k++) { const g = q + six[k]; if (dedans[g] && !num[g]) { num[g] = groupe; empiler(g); } } } tailles.push(t); if (t > taille) { taille = t; mieux = groupe; } }
  if (!mieux) throw new Error('Ce modèle 3D est trop fin pour être imprimé à cette taille.');
  for (let i = 0; i < n; i++) { if (dedans[i] && num[i] !== mieux && tailles[num[i]] < 0.05 * taille) dedans[i] = 0; d[i] = dedans[i] ? -Math.max(0.02, d[i]) : Math.max(0.02, d[i]); }
  let y = ny; for (let i = 0; i < n; i++) if (dedans[i]) { const q = ((i / L) | 0) % ny; if (q < y) y = q; } const sol = Math.max(coupe - o[1], (y + 0.5) * pas) / pas;
  for (let z = 0; z < nz; z++) for (let q = 0; q < ny; q++) {
    const c = sol - q; if (c > -2.5) for (let x = 0, i = z * P + q * L; x < nx; x++, i++) if (c > d[i]) d[i] = Math.min(B, c) || 0.02;
    if (!socle) continue; const Y = o[1] + q * pas, e = Math.abs(Y - (socle.y0 + socle.y1) / 2) - (socle.y1 - socle.y0) / 2; if (e > B * pas) continue;
    const Z = (o[2] + z * pas - socle.z) / socle.b; for (let x = 0, i = z * P + q * L; x < nx; x++, i++) { const a = Math.max(e, (Math.hypot((o[0] + x * pas - socle.x) / socle.a, Z) - 1) * Math.min(socle.a, socle.b)) / pas; if (a < d[i]) { d[i] = a || -0.02; tri[i] = -1; } }
  }
  const plein1 = Uint8Array.from(d, x => x < 0 ? 1 : 0), avantPince = Uint8Array.from(plein1); deplier(plein1, L, P, n); for (let i = 0; i < n; i++) if (plein1[i] !== avantPince[i]) d[i] = -0.05;
  // petites bulles d'air enfermées dans la matière : bouchées (2 : air relié au dehors, 3 : en cours)
  for (let i = P; i < n - P; i++) if (!plein1[i] && plein1[i - 1] === 1) {
    const t = [i]; let dehors = false; plein1[i] = 3; for (let q = 0; q < t.length && !dehors; q++) for (const e of [1, -1, L, -L, P, -P]) { const j = t[q] + e; if (j < 0 || j >= n || plein1[j] === 2 || t.length > 3000) { dehors = true; break; } if (!plein1[j]) { plein1[j] = 3; t.push(j); } }
    for (const j of t) if (dehors) plein1[j] = 2; else { plein1[j] = 1; d[j] = -0.05; }
  }
  return { d, tri, pas, nx, ny, nz, o, V, f, n, L, P, socle, M, S };
}

/* Deux cases de même couleur qui ne se touchent que par une arête donneraient une pièce pincée : l'une de leurs voisines change de couleur.
   Chaque changement agrandit une couleur de plus petit numéro, donc cela finit toujours ; 1 ne gagne sur le dehors (0) que s'il est seul. */
function deplier(e, L, P, n) {
  const plans = [[1, L], [1, P], [L, P]], seul = !e.some(x => x > 1); let pile = [];
  const voir = (i, p, q) => {
    const a = e[i], b = e[i + p], c = e[i + q], g = e[i + p + q]; if (a === b || a === c || b === g || c === g) return; if (a !== g && b !== c) return;
    const poser = (j, v) => { e[j] = v; pile.push(j); };
    if (seul) { if (!a) poser(i, 1); else poser(i + p, 1); return; }
    const [k, x, y, jx, jy, jk] = a === g && a && (b !== c || !b || a < b) ? [a, b, c, i + p, i + q, i] : b === c && b ? [b, a, g, i, i + p + q, i + p] : [a, b, c, i + p, i + q, i]; if (!k) return;
    if (x > k) poser(jx, k); else if (y > k) poser(jy, k); else poser(jk, x && y ? Math.min(x, y) : x || y);
  };
  for (const [p, q] of plans) for (let i = 0; i < n - p - q; i++) { const a = e[i]; if (a !== e[i + p] && a !== e[i + q]) voir(i, p, q); }
  while (pile.length) { const t = pile; pile = []; for (const j of t) for (const [p, q] of plans) { voir(j, p, q); voir(j - p, p, q); voir(j - q, p, q); voir(j - p - q, p, q); } }
}

/* couleurs */
function couleurEn(G, i, faces, rvb) {           // couleur du modèle au point de la surface le plus proche de la case i
  const { M, V, f, tri, L, P, ny } = G, t = tri[i], a = 3 * f[3 * t], b = 3 * f[3 * t + 1], c = 3 * f[3 * t + 2], x = i % L, y = ((i / L) | 0) % ny, z = (i / P) | 0;
  const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2], px = x - V[a], py = y - V[a + 1], pz = z - V[a + 2];
  const uu = ux * ux + uy * uy + uz * uz, uw = ux * wx + uy * wy + uz * wz, ww = wx * wx + wy * wy + wz * wz, e = ux * px + uy * py + uz * pz, g = wx * px + wy * py + wz * pz, D = uu * ww - uw * uw || 1;
  let s = Math.max(0, Math.min(1, (ww * e - uw * g) / D)), m = Math.max(0, Math.min(1, (uu * g - uw * e) / D)); if (s + m > 1) { const q = s + m; s /= q; m /= q; }
  const T = 3 * faces.de[t], [A, B, C] = faces.inverse ? [M.f[T + 1], M.f[T], M.f[T + 2]] : [M.f[T], M.f[T + 1], M.f[T + 2]], k = 1 - s - m; rvb[3] = 200; for (let q = 0; q < 3; q++) rvb[q] = 255 * (k * M.c[3 * A + q] + s * M.c[3 * B + q] + m * M.c[3 * C + q]);
  const image = faces.image[faces.groupe[t]]; if (!image) return; const u = k * M.uv[2 * A] + s * M.uv[2 * B] + m * M.uv[2 * C], v = k * M.uv[2 * A + 1] + s * M.uv[2 * B + 1] + m * M.uv[2 * C + 1];
  const p = 4 * (Math.min(image.h - 1, Math.floor((v - Math.floor(v)) * image.h)) * image.w + Math.min(image.w - 1, Math.floor((u - Math.floor(u)) * image.w))); for (let q = 0; q < 3; q++) rvb[q] *= image.d[p + q] / 255; rvb[3] = image.habillee ? 2 * Math.max(0, image.d[p + 3] - 128) : 128;
}
function surface(G) {                            // cases du dedans qui touchent le dehors, et leur couleur d'origine
  if (G.peau) return G.peau; const { d, tri, n, L, P, M, S } = G, liste = []; for (let i = P; i < n - P; i++) if (d[i] < 0 && (d[i - 1] > 0 || d[i + 1] > 0 || d[i - L] > 0 || d[i + L] > 0 || d[i - P] > 0 || d[i + P] > 0)) liste.push(i);
  const cases = Int32Array.from(liste), rvb = new Uint8Array(3 * cases.length), connu = new Uint8Array(cases.length), motif = new Uint8Array(cases.length); let avant = false;      // motif : confiance dans les motifs, pour le relief
  if (M.c) {
    // « souder » retire les triangles plats : on retrouve le numéro d'origine de chacun
    const de = new Uint32Array(S.f.length / 3), groupe = new Uint8Array(de.length), meme = (a, b) => M.v[3 * a] === M.v[3 * b] && M.v[3 * a + 1] === M.v[3 * b + 1] && M.v[3 * a + 2] === M.v[3 * b + 2]; let q = 0;
    M.groupes.forEach((g, k) => { for (let i = g.debut; i < g.debut + g.nombre; i += 3) { const [a, b, c] = [M.f[i], M.f[i + 1], M.f[i + 2]]; if (meme(a, b) || meme(b, c) || meme(c, a)) continue; de[q] = i / 3; groupe[q++] = k; } });
    const t0 = 3 * S.f[0], s0 = M.v[3 * M.f[3 * de[0]]] === S.v[t0] && M.v[3 * M.f[3 * de[0]] + 1] === S.v[t0 + 1] && M.v[3 * M.f[3 * de[0]] + 2] === S.v[t0 + 2];
    const faces = { de, groupe, image: M.groupes.map(g => g.image), inverse: !s0 }, c = [0, 0, 0, 0]; cases.forEach((i, j) => { if (tri[i] < 0) return; couleurEn(G, i, faces, c); for (let q = 0; q < 3; q++) rvb[3 * j + q] = c[q]; motif[j] = c[3]; connu[j] = 1; }); avant = true;
  }
  return G.peau = { cases, rvb, connu, motif, couleurs: avant };
}
function colorer(G, r, auto, bobines) {          // une étiquette par case : 0 dehors, 1, 2… les couleurs
  const { d, n, L, P, pas } = G, K = r.fig_couleurs, { cases, rvb, connu } = surface(G), e = new Uint8Array(n), m = cases.length, C = 96, d4 = new Uint8ClampedArray(4 * C * C), sus = []; for (let j = 0; j < m; j++) if (connu[j]) sus.push(j);
  for (let i = 0; i < C * C; i++) { const j = sus[Math.floor((i + 0.5) / (C * C) * sus.length)]; d4.set([rvb[3 * j], rvb[3 * j + 1], rvb[3 * j + 2], 255], 4 * i); }
  const palette = calculerPalette({ w: C, h: C, d: d4 }, { ...r, mode: 'paliers', luminosite: 0, contraste: 1, gamma: 1, flou_mm: 0, niveaux_auto: false, inverser: false, largeur: C, longueur: C });
  let couches = r.couches; if (couches.length < K || couches.some(c => c.rang >= K)) couches = Array.from({ length: K }, (_, i) => ({ rang: i, bobine: i, epaisseur: 0.6 })); if (auto) { const choix = associerBobines(palette, bobines); couches = couches.map(c => ({ ...c, bobine: choix[c.rang] })); }
  const niveau = []; couches.forEach((c, i) => { niveau[c.rang] = i + 1; }); const lab = [0, 0, 0], tot = new Float64Array(K + 1);
  for (let j = 0; j < m; j++) if (connu[j]) { versLab(rvb[3 * j] / 255, rvb[3 * j + 1] / 255, rvb[3 * j + 2] / 255, lab, 0); let g = 0, b = Infinity; palette.forEach((p, q) => { const x = ecart2(lab, 0, p.lab); if (x < b) { b = x; g = q; } }); e[cases[j]] = niveau[g]; tot[niveau[g]]++; }
  const fond = tot.indexOf(Math.max(...tot)) || 1; for (let j = 0; j < m; j++) if (!connu[j]) e[cases[j]] = fond;
  const voisins = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) voisins.push(z * P + y * L + x);
  for (let tour = Math.round(2 * r.nettoyage / pas); tour > 0; tour--) {      // la couleur la plus présente autour l'emporte : bords nets, pas de points isolés
    const neuf = new Uint8Array(m), c = new Uint8Array(K + 1); for (let j = 0; j < m; j++) { const i = cases[j]; c.fill(0); c[e[i]] = 3; for (const v of voisins) c[e[i + v]]++; let g = e[i]; for (let q = 1; q <= K; q++) if (c[q] > c[g]) g = q; neuf[j] = g; } for (let j = 0; j < m; j++) e[cases[j]] = neuf[j];
  }
  // Les taches plus petites que ce qu'une buse sait faire prennent la couleur d'à côté.
  const vu = new Uint8Array(n), mini = 5 * (r.nettoyage / pas) ** 2; for (const i of cases) vu[i] = 1;
  for (const i0 of cases) if (vu[i0] === 1) { const k = e[i0], t = [i0], c = new Uint32Array(K + 1); vu[i0] = 2; for (let a = 0; a < t.length; a++) for (const v of voisins) { const q = t[a] + v; if (!e[q]) continue; if (e[q] !== k) c[e[q]]++; else if (vu[q] === 1) { vu[q] = 2; t.push(q); } } const g = c.indexOf(Math.max(...c)); if (t.length < mini && c[g]) for (const i of t) e[i] = g; }
  let front = cases; for (let t = Math.ceil(PEAU / pas); t > 0 && front.length; t--) { const suite = []; for (const i of front) for (const q of [i - 1, i + 1, i - L, i + L, i - P, i + P]) if (d[q] < 0 && !e[q]) { e[q] = e[i]; suite.push(q); } front = suite; }
  for (let i = 0; i < n; i++) if (d[i] < 0) { if (!e[i]) e[i] = fond; } else e[i] = 0;
  deplier(e, L, P, n);
  return { e, couches, palette, fond };
}

/* maillage : un point par cube traversé, une facette entre deux cases différentes (« surface nets ») ; les couleurs partagent les mêmes points */
function mailler3D(G, e, K) {
  const { d, L, P, n, nx, ny, nz, o, pas } = G, num = G.num || (G.num = new Int32Array(n)), nb = new Uint32Array(K + 1); num.fill(-1); let nv = 0;
  const C = [0, 1, L, L + 1, P, P + 1, P + L, P + L + 1], X = [0, 1, 0, 1, 0, 1, 0, 1], Y = [0, 0, 1, 1, 0, 0, 1, 1], Z = [0, 0, 0, 0, 1, 1, 1, 1], A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let i = 0; i < n - P - L - 1; i++) { const a = e[i]; if (e[i + 1] !== a || e[i + L] !== a || e[i + L + 1] !== a || e[i + P] !== a || e[i + P + 1] !== a || e[i + P + L] !== a || e[i + P + L + 1] !== a) num[i] = nv++; for (const q of [1, L, P]) if (e[i + q] !== a) { nb[a]++; nb[e[i + q]]++; } }
  const v = new Float32Array(3 * nv), D = new Float64Array(8);
  for (let i = 0; i < n; i++) {
    const s = num[i]; if (s < 0) continue; let bord = false, x = 0, y = 0, z = 0, m = 0; for (let q = 0; q < 8; q++) { D[q] = d[i + C[q]]; if (!e[i + C[q]]) bord = true; }
    for (const [a, b] of A) { if (bord ? D[a] < 0 === D[b] < 0 : e[i + C[a]] === e[i + C[b]]) continue; const t = bord ? D[a] / (D[a] - D[b]) : 0.5; x += X[a] + t * (X[b] - X[a]); y += Y[a] + t * (Y[b] - Y[a]); z += Z[a] + t * (Z[b] - Z[a]); m++; }
    x /= m; y /= m; z /= m;
    if (bord) {                                  // ramené sur la surface exacte
      const a = (1 - y) * (1 - z), b = y * (1 - z), c = (1 - y) * z, g = y * z, gx = a * (D[1] - D[0]) + b * (D[3] - D[2]) + c * (D[5] - D[4]) + g * (D[7] - D[6]), h0 = D[0] + x * (D[1] - D[0]), h1 = D[2] + x * (D[3] - D[2]), h2 = D[4] + x * (D[5] - D[4]), h3 = D[6] + x * (D[7] - D[6]);
      const gy = (1 - z) * (h1 - h0) + z * (h3 - h2), gz = (1 - y) * (h2 - h0) + y * (h3 - h1), w = a * h0 + b * h1 + c * h2 + g * h3, l = Math.max(0.25, gx * gx + gy * gy + gz * gz), serre = t => Math.max(0.05, Math.min(0.95, t)); x = serre(x - w * gx / l); y = serre(y - w * gy / l); z = serre(z - w * gz / l);
    }
    v[3 * s] = o[0] + (i % L + x) * pas; v[3 * s + 1] = o[1] + (((i / L) | 0) % ny + y) * pas; v[3 * s + 2] = o[2] + (((i / P) | 0) + z) * pas;
  }
  const F = Array.from(nb, (t, k) => new Uint32Array(k ? 6 * t : 0)), q = new Uint32Array(K + 1), dehors = F.map(x => new Uint8Array(x.length / 6));      // dehors : facettes visibles
  const carre = (k, a, b, c, g, vu) => { const f = F[k]; let p = q[k]; dehors[k][p / 6] = vu; f[p++] = a; f[p++] = b; f[p++] = c; f[p++] = a; f[p++] = c; f[p++] = g; q[k] = p; };
  for (let i = P; i < n - P; i++) { const a = e[i]; for (const [pa, u, w] of [[1, L, P], [L, P, 1], [P, 1, L]]) { const b = e[i + pa]; if (a === b) continue; const A0 = num[i - u - w], B0 = num[i - w], C0 = num[i], D0 = num[i - u]; if (a) carre(a, A0, B0, C0, D0, b ? 0 : 1); if (b) carre(b, D0, C0, B0, A0, a ? 0 : 1); } }
  return { v, F, dehors };
}
let dernierVolume = null;
function genererSculpture(M, r, cases, progres, auto, bobines) {
  if (!M) throw new Error("Ajoute d'abord une photo, puis lance la sculpture."); if (!(r.fig_taille > 0)) throw new Error('La taille doit être positive.');
  const cle = [r.fig_taille, r.fig_socle, r.natif, r.pas, cases].join(); let G = dernierVolume && dernierVolume.cle === cle && dernierVolume.M === M ? dernierVolume : null;
  if (!G) { dernierVolume = null; progres(0.05, 'Mise en volume…'); G = mettreEnVolume(M, r, cases); G.cle = cle; if (cases === CASES_APERCU) dernierVolume = G; }
  const couleurs = r.fig_couleurs > 1 && M.c; progres(0.45, couleurs ? 'Répartition des couleurs…' : 'Construction du maillage…');
  const q = { ...r, couches: r.couches.slice(0, r.fig_couleurs) }, col = couleurs ? colorer(G, q, auto, bobines) : null, e = col ? col.e : Uint8Array.from(G.d, x => x < 0 ? 1 : 0), motifs = M.c && (r.fig_motifs ?? 0.6) > 0; if (motifs) surface(G); if (!G.cle || cases !== CASES_APERCU) G.tri = null;
  progres(0.65, 'Construction du maillage…'); const K = col ? r.fig_couleurs : 1, { v, F, dehors } = mailler3D(G, e, K); if (motifs) graver(G, r, v, F);
  const visible = []; for (let k = 1; k <= K; k++) { const f = F[k], g = new Uint32Array(f.length); let p = 0; for (let i = 0; i < dehors[k].length; i++) if (dehors[k][i]) { g.set(f.subarray(6 * i, 6 * i + 6), p); p += 6; } visible.push(g.slice(0, p)); }
  const f = visible.length === 1 ? visible[0] : visible.reduce(joindre), m = K === 1 ? { v, f } : extraire(v, f);
  progres(0.75, "Contrôle de l'étanchéité…"); const mod = mesurer(m, { ...r, mode: 'figurine', debout: true, sculpture: true, couches: col ? col.couches : r.couches }, cases !== CASES_APERCU);
  if (col) { mod.parts = col.couches.map((c, k) => ({ couche: c, v, f: F[k + 1] })).filter(p => p.f.length); mod.volumes = col.couches.map((c, k) => volumeSous({ v, f: F[k + 1] }) / 1000); mod.palette = col.palette; mod.visible = visible; mod.v = v; if (cases !== CASES_APERCU) mod.etanche = mod.etanche && mod.parts.every(p => estEtanche({ v: p.v, f: p.f })); }
  return mod;
}
function vueSculpture(mod, bobines) {
  if (!mod.parts) return { v: orienter(mod, mod.m.v), c: uni(mod.m.v.length), f: mod.m.f, lumineux: false };
  const o = orienter(mod, mod.v), total = mod.visible.reduce((s, f) => s + f.length, 0), v = new Float32Array(3 * total), c = new Uint8Array(3 * total); let p = 0;
  mod.visible.forEach((f, k) => { const b = bobines[mod.r.couches[k].bobine]; for (const i of f) { for (let j = 0; j < 3; j++) { v[p] = o[3 * i + j]; c[p++] = b[j]; } } }); return { v, c, f: null, lumineux: false };
}
function fichiersSculpture(mod, bobines) {  // un STL par couleur, tous au même repère, avec le mode d'emploi
  const pieces = mod.parts.map((p, i) => ({ nom: `${i + 1}-bobine${p.couche.bobine + 1}-${nomCouleur(bobines[p.couche.bobine]).replace(/ /g, '-')}.stl`, d: ecrireSTL({ ...mod, m: extraire(p.v, p.f) }) }));
  const t = ['Dans Flash Studio, sélectionne tous ces fichiers STL EN MÊME TEMPS pour les ouvrir.', "S'il demande si c'est un seul objet en plusieurs pièces, réponds OUI.", 'Puis donne sa bobine à chaque pièce :', '', ...mod.parts.map((p, i) => `  ${pieces[i].nom} : bobine ${p.couche.bobine + 1} (${nomCouleur(bobines[p.couche.bobine])})`)];
  return [...pieces, { nom: 'LISEZ-MOI.txt', d: new TextEncoder().encode('\ufeff' + t.join('\r\n') + '\r\n') }];
}
if (typeof module !== 'undefined') Object.assign(module.exports, { lireModele, genererSculpture, vueSculpture, fichiersSculpture, mettreEnVolume, CASES_APERCU, CASES_MAXI });
