"""Assemble la version téléphone en une seule page : python3 construire.py DOSSIER_NPM SORTIE.html

DOSSIER_NPM doit contenir node_modules/three (0.128.0) node_modules/manifold-3d (4.0.0)
et node_modules/@fontsource-variable/hanken-grotesk (5.2.8) :
    npm i three@0.128.0 manifold-3d@4.0.0 @fontsource-variable/hanken-grotesk@5.2.8
"""
import base64
import sys
from pathlib import Path

ici, npm, sortie = Path(__file__).parent, Path(sys.argv[1]) / "node_modules", Path(sys.argv[2])
solides = (npm / "manifold-3d/manifold.js").read_text(encoding="utf-8")
assert solides.count("export default Module;") == 1
# Le moteur tourne dans un Worker classique : on retire ce qui est propre aux modules.
# L'adresse est fictive et jamais appelée : le fichier .wasm est déjà dans la page.
solides = solides.replace("export default Module;", "").replace("import.meta.url", '"https://moteur.invalid/manifold.js"')
licence = "/* manifold-3d 4.0.0, licence Apache 2.0, https://github.com/elalish/manifold */\n"
police = base64.b64encode((npm / "@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2").read_bytes()).decode()
police = ('/* Hanken Grotesk, licence OFL 1.1 */\n@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:swap;'
          'src:url(data:font/woff2;base64,' + police + ') format("woff2")}\n')
morceaux = {
    "STYLE": police + (ici / "style.css").read_text(encoding="utf-8"),
    "THREE": (npm / "three/build/three.min.js").read_text(encoding="utf-8"),
    "ORBIT": (npm / "three/examples/js/controls/OrbitControls.js").read_text(encoding="utf-8"),
    "MOTEUR": licence + solides + "\n" + (ici / "moteur.js").read_text(encoding="utf-8"),
    "WASM": base64.b64encode((npm / "manifold-3d/manifold.wasm").read_bytes()).decode(),
    "APP": (ici / "app.js").read_text(encoding="utf-8"),
}
page = (ici / "page.html").read_text(encoding="utf-8")
for nom, contenu in morceaux.items():
    assert "</script" not in contenu.lower(), nom
    assert page.count(f"/*{nom}*/") == 1, nom
    page = page.replace(f"/*{nom}*/", contenu)
sortie.write_text(page, encoding="utf-8")
print(f"{sortie} : {sortie.stat().st_size / 1e6:.2f} Mo")
