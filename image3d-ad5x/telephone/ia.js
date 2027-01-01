/* Un modèle d'analyse dans son Worker : app.js en ouvre deux à la fois (le sujet, la profondeur) et les ferme après chaque photo.
   Détourage : U²-Net p. Profondeur : Depth Anything V2 Small. Les deux en licence Apache 2.0, rien ne sort du téléphone. */
import * as ort from 'onnxruntime-web/wasm';

const MOYENNE = [0.485, 0.456, 0.406], ECART = [0.229, 0.224, 0.225];
let pret = null;

async function preparer({ wasm, modele }) {
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = await wasm.arrayBuffer();
  return ort.InferenceSession.create(new Uint8Array(await modele.arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}
function entree({ src, zone, w, h }) {           // zone (de 0 à 1) de la photo, moyennée en w × h, normalisée, en plans R, V, B
  const o = new Float32Array(3 * w * h), n1 = w * h, sx = zone.w * src.w / w, sy = zone.h * src.h / h, x00 = zone.x * src.w, y00 = zone.y * src.h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x00 + x * sx), x1 = Math.max(x0 + 1, Math.floor(x00 + (x + 1) * sx)), y0 = Math.floor(y00 + y * sy), y1 = Math.max(y0 + 1, Math.floor(y00 + (y + 1) * sy));
    let r = 0, v = 0, b = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const p = 4 * (Math.min(src.h - 1, j) * src.w + Math.min(src.w - 1, i)); r += src.d[p]; v += src.d[p + 1]; b += src.d[p + 2]; n++; }
    const i = y * w + x; n *= 255; o[i] = (r / n - MOYENNE[0]) / ECART[0]; o[n1 + i] = (v / n - MOYENNE[1]) / ECART[1]; o[2 * n1 + i] = (b / n - MOYENNE[2]) / ECART[2];
  }
  return new ort.Tensor('float32', o, [1, 3, h, w]);
}
onmessage = async ({ data: q }) => {
  try {
    if (q.modele) { pret = preparer(q); await pret; return; }
    const s = await pret, t = (await s.run({ [s.inputNames[0]]: entree(q) }))[s.outputNames[0]].data;
    let bas = Infinity, haut = -Infinity; for (const v of t) { if (v < bas) bas = v; if (v > haut) haut = v; }
    const k = 1 / (haut - bas || 1), carte = Float32Array.from(t, v => (v - bas) * k); postMessage({ carte }, [carte.buffer]);
  } catch (e) { postMessage({ erreur: String(e && e.message || e) }); }
};
