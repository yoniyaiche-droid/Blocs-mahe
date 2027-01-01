"""Assemble la version téléphone : python3 construire.py DOSSIER_NPM DOSSIER_SORTIE

DOSSIER_NPM doit contenir node_modules, après cette commande :
    npm i three@0.128.0 manifold-3d@4.0.0 @fontsource-variable/hanken-grotesk@5.2.8 onnxruntime-web@1.30.0 esbuild@0.28.2
Les deux modèles de la figurine y sont téléchargés la première fois (32 Mo).
La sortie contient index.html et ia/ (fichiers .bin, compressés en gzip). index.html seul marche aussi, avec un détourage plus simple.
"""
import base64
import gzip
import hashlib
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

MODELES = {      # U²-Net p et Depth Anything V2 Small, licence Apache 2.0
    "sujet": ("https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx", "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8"),
    "volume": ("https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx", "fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d"),
}
ici, npm, sortie = Path(__file__).resolve().parent, Path(sys.argv[1]).resolve() / "node_modules", Path(sys.argv[2])
(sortie / "ia").mkdir(parents=True, exist_ok=True)

def compresser(fichier, nom):
    (sortie / f"ia/{nom}.bin").write_bytes(gzip.compress(fichier.read_bytes(), 9, mtime=0))


for nom, (adresse, empreinte) in MODELES.items():
    cache = npm.parent / f"{nom}.onnx"
    if not cache.exists() or hashlib.sha256(cache.read_bytes()).hexdigest() != empreinte:
        urllib.request.urlretrieve(adresse, cache)
        assert hashlib.sha256(cache.read_bytes()).hexdigest() == empreinte, f"{nom} : fichier inattendu"
    compresser(cache, nom)
compresser(npm / "onnxruntime-web/dist/ort-wasm-simd-threaded.wasm", "moteur")

solides = (npm / "manifold-3d/manifold.js").read_text(encoding="utf-8")
assert solides.count("export default Module;") == 1
# Les moteurs tournent dans des Workers classiques : on retire ce qui est propre aux modules.
# L'adresse est fictive et jamais appelée : les fichiers .wasm sont déjà fournis.
solides = solides.replace("export default Module;", "").replace("import.meta.url", '"https://moteur.invalid/manifold.js"')
ia = subprocess.run([npm / ".bin/esbuild", ici / "ia.js", "--bundle", "--format=iife", "--target=es2020", "--legal-comments=inline",
                     '--define:import.meta.url="https://moteur.invalid/ort.js"'],
                    env={**os.environ, "NODE_PATH": str(npm)}, check=True, capture_output=True, text=True).stdout
police = base64.b64encode((npm / "@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2").read_bytes()).decode()
police = ('/* Hanken Grotesk, licence OFL 1.1 */\n@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:swap;'
          'src:url(data:font/woff2;base64,' + police + ') format("woff2")}\n')
morceaux = {
    "STYLE": police + (ici / "style.css").read_text(encoding="utf-8"),
    "THREE": (npm / "three/build/three.min.js").read_text(encoding="utf-8"),
    "ORBIT": (npm / "three/examples/js/controls/OrbitControls.js").read_text(encoding="utf-8"),
    "MOTEUR": "/* manifold-3d 4.0.0, licence Apache 2.0, https://github.com/elalish/manifold */\n" + solides + "\n" + (ici / "moteur.js").read_text(encoding="utf-8") + "\n" + (ici / "sculpture.js").read_text(encoding="utf-8") + "\n" + (ici / "contours.js").read_text(encoding="utf-8") + "\n" + (ici / "details.js").read_text(encoding="utf-8") + "\n" + (ici / "motifs.js").read_text(encoding="utf-8"),
    "WASM": base64.b64encode((npm / "manifold-3d/manifold.wasm").read_bytes()).decode(),
    "IA": ia,
    "POIDS": str(round(sum(f.stat().st_size for f in (sortie / "ia").glob("*.bin")) / 1e6)),
    "OURSON": (ici / "ourson.txt").read_text(encoding="utf-8"),
    "ATELIER": (ici / "atelier.js").read_text(encoding="utf-8"),
    "APP": (ici / "app.js").read_text(encoding="utf-8"),
}
page = (ici / "page.html").read_text(encoding="utf-8")
for nom, contenu in morceaux.items():
    assert "</script" not in contenu.lower(), nom
    assert page.count(f"/*{nom}*/") == 1, nom
    page = page.replace(f"/*{nom}*/", contenu)
(sortie / "index.html").write_text(page, encoding="utf-8")
print(", ".join(f"{f.relative_to(sortie)} {f.stat().st_size / 1e6:.1f} Mo" for f in sorted(sortie.rglob("*")) if f.is_file()))
