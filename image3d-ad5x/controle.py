"""Contrôle automatique du programme, y compris une fois transformé en .exe.

    python main.py --controle DOSSIER      (ou Image3D-AD5X.exe --controle DOSSIER)

Ouvre la vraie fenêtre, génère et exporte les trois types de pièce, puis écrit
« rapport.txt » et des captures dans DOSSIER. Code de sortie 0 si tout va bien.
"""
import struct
import time
import traceback
from pathlib import Path

import numpy as np
from PIL import Image
from PySide6.QtWidgets import QApplication, QMessageBox

import moteur as m


def _image_essai(chemin: Path) -> None:
    y, x = np.mgrid[0:600, 0:800].astype(np.float32)
    a = np.stack([x / 800, y / 600, (np.sin(x / 40) * np.cos(y / 50) + 1) / 2], -1) * 255
    a[(x - 260) ** 2 + (y - 240) ** 2 < 120 ** 2] = (235, 30, 30)
    a[(x - 560) ** 2 + (y - 360) ** 2 < 150 ** 2] = (20, 20, 24)
    Image.fromarray(a.astype(np.uint8)).save(chemin)


def controler(app: QApplication, fenetre, dossier: str) -> int:
    d = Path(dossier)
    d.mkdir(parents=True, exist_ok=True)
    lignes = [f"fenetre ouverte a {time.time():.1f}"]
    erreurs: list[str] = []
    # Pas de boîte de dialogue bloquante : les messages vont dans le rapport.
    for nom in ("critical", "warning"):
        setattr(QMessageBox, nom, staticmethod(lambda *a: erreurs.append(str(a[2]))))

    def attendre(maxi=90.0):
        debut = time.time()
        while fenetre.taches or fenetre.minuterie.isActive() or fenetre.apercu_a_refaire:
            app.processEvents()
            time.sleep(0.01)
            if time.time() - debut > maxi:
                raise TimeoutError("calcul trop long")
        fin = time.time() + 0.4
        while time.time() < fin:
            app.processEvents()
            time.sleep(0.01)

    try:
        image = d / "essai é.png"
        _image_essai(image)
        fenetre.charger(str(image))
        fenetre.veut_obj.setChecked(True)
        for mode, finition in ((m.RELIEF, 1), (m.LITHO, 0), (m.PALIERS, 2)):
            fenetre._choisir_mode(mode)
            fenetre.cadre.setChecked(mode == m.LITHO)
            fenetre.finition.setCurrentIndex(finition)
            fenetre.veut_txt.setChecked(True)
            attendre()
            debut = time.time()
            fenetre._lancer_final(d / mode)
            attendre()
            modele = fenetre.modele_final
            stl = (d / f"{mode}.stl").read_bytes()
            triangles = struct.unpack("<I", stl[80:84])[0]
            assert modele.etanche and len(stl) == 84 + 50 * triangles == 84 + 50 * len(modele.maillage.faces)
            assert (d / f"{mode}.obj").stat().st_size > 0 and (d / f"{mode}.txt").stat().st_size > 0
            app.primaryScreen().grabWindow(0).save(str(d / f"{mode}.png"))
            vue = fenetre.vue.screenshot(str(d / f"{mode}_3d.png"), return_img=True)
            assert vue.std() > 5, "vue 3D vide"
            lignes.append(f"{mode} : {triangles} triangles, etanche, exporte en {time.time() - debut:.1f} s")
        ouvert = m.Maillage(np.float32([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]),
                            np.int32([[0, 2, 1], [0, 1, 3], [0, 3, 2]]))
        assert m.est_etanche(m.reparer(ouvert)), "reparation"
        lignes.append("reparation : ok")
        fenetre.memoire.sync()
        lignes.append(f"reglages : {fenetre.memoire.fileName()}")
        assert not erreurs, erreurs
        lignes.append("TOUT EST BON")
        code = 0
    except Exception:
        lignes += ["ECHEC", traceback.format_exc(), *erreurs]
        code = 1
    (d / "rapport.txt").write_text("\n".join(lignes) + "\n", encoding="utf-8")
    fenetre.close()
    return code
