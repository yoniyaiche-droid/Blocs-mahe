"""Interface graphique (PySide6 + PyVista) d'Image3D AD5X.

Principe : tout réglage relance un aperçu léger dans un thread ; le modèle final et
les exports tournent aussi dans un thread. La fenêtre ne fait que de l'affichage.
"""
from __future__ import annotations

import os
import sys
import threading
import traceback
from dataclasses import replace
from pathlib import Path
from typing import Callable, Optional

os.environ["QT_API"] = "pyside6"          # lu par pyvistaqt (via qtpy)

import numpy as np
import pyvista as pv
from PySide6.QtCore import QObject, QPoint, QRect, QSettings, QSize, Qt, QTimer, QUrl, Signal
from PySide6.QtGui import QColor, QDesktopServices, QIcon, QImage, QPainter, QPalette, QPixmap
from PySide6.QtWidgets import (
    QApplication, QCheckBox, QColorDialog, QComboBox, QDoubleSpinBox, QFileDialog, QFormLayout, QFrame,
    QGridLayout, QHBoxLayout, QLabel, QMainWindow, QMessageBox, QProgressBar, QPushButton, QScrollArea,
    QSizePolicy, QSlider, QSplitter, QStackedWidget, QToolButton, QVBoxLayout, QWidget)
from pyvistaqt import QtInteractor

import moteur as m

ACCENT = "#ff8a3d"
ROUGE = "#ff5c5c"
VERT = "#5fd38d"
POINTS_APERCU = 420              # points sur le grand côté de l'aperçu 3D
TRIANGLES_AFFICHES = 3_000_000   # au-delà, la vue 3D garde l'aperçu léger (l'export reste complet)
BOBINES_DEFAUT = [(30, 85, 205), (40, 165, 70), (215, 35, 35), (20, 20, 22)]   # bleu, vert, rouge, noir
FINESSES = [("Rapide", 0.50), ("Normal", 0.30), ("Fin", 0.20), ("Très fin", 0.12), ("Ultra-fin", 0.08),
            ("Native : 1 pixel = 1 point", None), ("Personnalisé", None)]
NATIVE, PERSO = 5, 6

STYLE = f"""
QWidget {{ font-size: 10pt; }}
QMainWindow, QScrollArea, QScrollArea > QWidget > QWidget {{ background: #15171c; }}
QFrame#carte {{ background: #1e2128; border: 1px solid #2b2f39; border-radius: 10px; }}
QLabel#titre {{ font-weight: 600; font-size: 11pt; }}
QLabel#doux {{ color: #98a0b0; }}
QLabel#alerte {{ background: #4a1f24; color: #ffd5d5; border: 1px solid {ROUGE}; border-radius: 8px; padding: 7px 10px; }}
QPushButton {{ background: #2b2f39; border: 1px solid #3a404d; border-radius: 7px; padding: 7px 12px; }}
QPushButton:hover {{ background: #363b47; }}
QPushButton:disabled {{ color: #6a7180; background: #22252d; }}
QPushButton:checked, QPushButton#principal {{ background: {ACCENT}; color: #1b1206; border-color: {ACCENT}; font-weight: 600; }}
QPushButton#principal:hover {{ background: #ffa061; }}
QPushButton#principal:disabled {{ background: #5b3f2b; color: #a08c7c; border-color: #5b3f2b; }}
QPushButton:focus, QToolButton:focus {{ border-color: #ffffff; }}
QToolButton {{ background: #2b2f39; border: 1px solid #3a404d; border-radius: 5px; padding: 2px 5px; }}
QSlider::groove:horizontal {{ height: 4px; background: #363b47; border-radius: 2px; }}
QSlider::sub-page:horizontal {{ background: {ACCENT}; border-radius: 2px; }}
QSlider::handle:horizontal {{ background: #f2f3f5; width: 14px; margin: -6px 0; border-radius: 7px; }}
QProgressBar {{ background: #2b2f39; border: none; border-radius: 6px; height: 18px; text-align: center; }}
QProgressBar::chunk {{ background: {ACCENT}; border-radius: 6px; }}
QSplitter::handle {{ background: #15171c; }}
QScrollBar:vertical {{ background: transparent; width: 10px; margin: 0; }}
QScrollBar::handle:vertical {{ background: #3a404d; border-radius: 4px; min-height: 40px; margin: 0 1px; }}
QScrollBar::handle:vertical:hover {{ background: #566074; }}
QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {{ height: 0; }}
QScrollBar::add-page:vertical, QScrollBar::sub-page:vertical {{ background: transparent; }}
"""


def nombre(n: float, decimales: int = 0) -> str:
    """1234567.8 -> « 1 234 568 » (écriture française)."""
    return f"{n:,.{decimales}f}".replace(",", "\u202f").replace(".", ",")


def pastille(rvb, cote: int = 18) -> QPixmap:
    """Petit carré de couleur arrondi."""
    image = QPixmap(cote, cote)
    image.fill(Qt.GlobalColor.transparent)
    p = QPainter(image)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    p.setBrush(QColor(*(int(c) for c in rvb)))
    p.setPen(QColor("#8a91a0"))
    p.drawRoundedRect(1, 1, cote - 2, cote - 2, 4, 4)
    p.end()
    return image


def ouvrir_memoire() -> QSettings:
    """Réglages retenus d'une fois sur l'autre.

    Version portable : un fichier .ini à côté du programme, qui le suit sur une clé USB.
    Si ce dossier est protégé en écriture, ou sans version portable : réglages de la session.
    """
    if getattr(sys, "frozen", False):
        portable = QSettings(str(Path(sys.executable).with_suffix(".ini")), QSettings.Format.IniFormat)
        if portable.isWritable():
            return portable
    return QSettings("Image3D", "AD5X")


def vers_qimage(rvb: np.ndarray) -> QImage:
    rvb = np.ascontiguousarray(rvb, np.uint8)
    h, l = rvb.shape[:2]
    return QImage(rvb.data, l, h, 3 * l, QImage.Format.Format_RGB888).copy()


# --------------------------------------------------------------------------
# Petits composants (la molette fait défiler le panneau, elle ne change pas les valeurs)
# --------------------------------------------------------------------------
class Glissiere(QSlider):
    def wheelEvent(self, e):
        e.ignore()


class Liste(QComboBox):
    def wheelEvent(self, e):
        e.ignore()


class Nombre(QDoubleSpinBox):
    def __init__(self, mini, maxi, valeur, pas=0.1, decimales=2, unite=" mm"):
        super().__init__()
        self.setDecimals(decimales)
        self.setRange(mini, maxi)
        self.setSingleStep(pas)
        self.setSuffix(unite)
        self.setKeyboardTracking(False)
        self.setValue(valeur)

    def wheelEvent(self, e):
        e.ignore()


class Curseur(QWidget):
    """Nom + glissière + valeur modifiable au clavier."""
    change = Signal()

    def __init__(self, nom, mini, maxi, defaut, pas=0.01, decimales=2, unite=""):
        super().__init__()
        self.pas, self.defaut = pas, defaut
        self.glissiere = Glissiere(Qt.Orientation.Horizontal)
        self.glissiere.setRange(round(mini / pas), round(maxi / pas))
        self.glissiere.setAccessibleName(nom)
        self.case = Nombre(mini, maxi, defaut, pas * 5, decimales, unite)
        self.case.setFixedWidth(92)
        self.case.setAccessibleName(nom)
        g = QGridLayout(self)
        g.setContentsMargins(0, 0, 0, 0)
        g.setVerticalSpacing(1)
        g.addWidget(QLabel(nom), 0, 0)
        g.addWidget(self.case, 0, 1, 2, 1)
        g.addWidget(self.glissiere, 1, 0)
        self.glissiere.setValue(round(defaut / pas))
        self.glissiere.valueChanged.connect(self._depuis_glissiere)
        self.case.valueChanged.connect(self._depuis_case)

    def _depuis_glissiere(self, v):
        if round(self.case.value() / self.pas) != v:
            self.case.setValue(v * self.pas)

    def _depuis_case(self, v):
        self.glissiere.setValue(round(v / self.pas))
        self.change.emit()

    def valeur(self) -> float:
        return self.case.value()

    def remettre(self):
        self.case.setValue(self.defaut)


class Carte(QFrame):
    """Bloc titré du panneau de réglages."""

    def __init__(self, titre):
        super().__init__()
        self.setObjectName("carte")
        self.boite = QVBoxLayout(self)
        self.boite.setContentsMargins(12, 10, 12, 12)
        self.boite.setSpacing(8)
        t = QLabel(titre)
        t.setObjectName("titre")
        self.boite.addWidget(t)

    def ajouter(self, *elements):
        for e in elements:
            self.boite.addWidget(e)
        return elements[0]

    def formulaire(self, lignes) -> QWidget:
        w = formulaire(lignes)
        self.boite.addWidget(w)
        return w


def formulaire(lignes) -> QWidget:
    w = QWidget()
    f = QFormLayout(w)
    f.setContentsMargins(0, 0, 0, 0)
    f.setVerticalSpacing(6)
    for nom, champ in lignes:
        champ.setAccessibleName(nom)
        f.addRow(nom, champ)
    return w


def texte_doux(texte="") -> QLabel:
    l = QLabel(texte)
    l.setObjectName("doux")
    l.setWordWrap(True)
    return l


class VueImage(QWidget):
    """Image ajustée à la place disponible, avec son titre."""
    clic = Signal()

    def __init__(self, titre, attente=""):
        super().__init__()
        self.titre, self.attente, self.image = titre, attente, None
        self.setMinimumSize(160, 130)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)

    def montrer(self, rvb: Optional[np.ndarray]):
        self.image = None if rvb is None else QPixmap.fromImage(vers_qimage(rvb))
        self.update()

    def mousePressEvent(self, _e):
        self.clic.emit()

    def paintEvent(self, _e):
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
        p.fillRect(self.rect(), QColor("#1e2128"))
        p.setPen(QColor("#98a0b0"))
        p.drawText(10, 20, self.titre)
        zone = self.rect().adjusted(8, 28, -8, -8)
        if self.image is None:
            p.drawText(zone, Qt.AlignmentFlag.AlignCenter | Qt.TextFlag.TextWordWrap, self.attente)
        else:
            taille = self.image.size().scaled(zone.size(), Qt.AspectRatioMode.KeepAspectRatio)
            cible = QRect(QPoint(0, 0), taille)
            cible.moveCenter(zone.center())
            p.drawPixmap(cible, self.image)
        p.end()


class LigneEtage(QWidget):
    """Réglages d'un étage de couleur."""
    bobine_choisie = Signal(int, int)
    epaisseur_choisie = Signal(int, float)
    deplacer = Signal(int, int)

    def __init__(self, indice):
        super().__init__()
        self.indice = indice
        self.nom = QLabel()
        self.couleur = QLabel()
        self.couleur.setToolTip("Couleur trouvée dans l'image")
        self.bobine = Liste()
        self.bobine.setAccessibleName(f"Bobine de l'étage {indice + 1}")
        self.epaisseur = Nombre(0.04, 50, 0.6, 0.1, 2)
        self.epaisseur.setAccessibleName(f"Épaisseur de l'étage {indice + 1}")
        self.plage = texte_doux()
        self.monter, self.descendre = QToolButton(), QToolButton()
        self.monter.setText("▲")
        self.descendre.setText("▼")
        self.monter.setToolTip("Placer cette couleur plus haut")
        self.descendre.setToolTip("Placer cette couleur plus bas")
        g = QGridLayout(self)
        g.setContentsMargins(0, 2, 0, 4)
        g.setVerticalSpacing(3)
        g.addWidget(self.couleur, 0, 0)
        g.addWidget(self.nom, 0, 1)
        g.addWidget(self.plage, 0, 2)
        g.addWidget(self.monter, 0, 3)
        g.addWidget(self.bobine, 1, 0, 1, 2)
        g.addWidget(self.epaisseur, 1, 2)
        g.addWidget(self.descendre, 1, 3)
        g.setColumnStretch(1, 1)
        self.bobine.activated.connect(lambda b: self.bobine_choisie.emit(self.indice, b))
        self.epaisseur.valueChanged.connect(lambda v: self.epaisseur_choisie.emit(self.indice, v))
        self.monter.clicked.connect(lambda: self.deplacer.emit(self.indice, 1))
        self.descendre.clicked.connect(lambda: self.deplacer.emit(self.indice, -1))

    def montrer(self, couche: m.Couche, plan: dict, total: int, rvb, bobines):
        for w in (self.bobine, self.epaisseur):
            w.blockSignals(True)
        self.nom.setText(f"Étage {self.indice + 1}" + (" (fond)" if self.indice == 0 else ""))
        self.couleur.setPixmap(pastille(rvb))
        self.bobine.clear()
        for i, b in enumerate(bobines):
            self.bobine.addItem(QIcon(pastille(b)), f"{i + 1} {m.nom_couleur(b)}")
        self.bobine.setCurrentIndex(couche.bobine)
        self.epaisseur.setValue(couche.epaisseur)
        self.plage.setText(f"Z {nombre(plan['z_debut'], 2)} à {nombre(plan['z_fin'], 2)}")
        self.monter.setEnabled(self.indice < total - 1)
        self.descendre.setEnabled(self.indice > 0)
        for w in (self.bobine, self.epaisseur):
            w.blockSignals(False)


# --------------------------------------------------------------------------
# Vue 3D
# --------------------------------------------------------------------------
def preparer_affichage(modele: m.Modele, src: m.ImageSource, bobines) -> dict:
    """Calculs d'affichage, faits dans le thread de travail."""
    r = modele.reglages
    if r.mode == m.PALIERS:
        hauts = m.hauteurs_paliers(r)
        modele = replace(modele, maillage=m.decouper_z(modele.maillage, hauts[:-1]))
        table = np.array([bobines[c.bobine] for c in r.couches], np.uint8)
        couleurs, par_face = table[m.etage_des_faces(modele.maillage, hauts)], True
    else:
        z, par_face = modele.maillage.sommets[:, 2], False
        if r.mode == m.LITHO:             # simulation d'un éclairage par l'arrière
            lumiere = np.exp(-1.1 * np.clip(z - r.ep_min, 0, None))
            lumiere[z <= 0] = 0.15
            teinte = np.array([255, 236, 200], np.float32)
        else:                             # PLA clair, creux légèrement plus sombres
            lumiere = 0.62 + 0.38 * z / max(float(z.max()), 1e-6)
            teinte = np.array([222, 227, 235], np.float32)
        couleurs = (lumiere[:, None] * teinte).astype(np.uint8)
    return dict(points=modele.sommets_orientes(), faces=modele.maillage.faces, couleurs=couleurs,
                par_face=par_face, lumineux=r.mode == m.LITHO, depasse=bool(m.hors_gabarit(modele.dimensions)))


class Vue3D(QtInteractor):
    """Modèle posé sur le plateau de 220 × 220 mm de l'AD5X."""

    def __init__(self, parent):
        super().__init__(parent)
        self.set_background("#15171c", top="#252a34")
        dx, dy, lz = m.VOLUME_AD5X[0] / 2, m.VOLUME_AD5X[1] / 2, m.VOLUME_AD5X[2]
        self.add_mesh(pv.Plane(center=(0, 0, -0.3), i_size=2 * dx, j_size=2 * dy, i_resolution=1, j_resolution=1),
                      color="#2a2f3a", lighting=False, pickable=False)
        pas = np.arange(-dx, dx + 1, 10.0)
        zg = np.full_like(pas, -0.15)
        seg_x = np.stack([np.stack([pas, np.full_like(pas, -dy), zg], 1),
                          np.stack([pas, np.full_like(pas, dy), zg], 1)], 1)
        seg_y = seg_x[:, :, [1, 0, 2]]
        self.add_mesh(pv.line_segments_from_points(np.vstack([seg_x, seg_y]).reshape(-1, 3)),
                      color="#465063", line_width=1, lighting=False, pickable=False)
        self.boite = self.add_mesh(pv.Box((-dx, dx, -dy, dy, 0, lz)).outline(), color="#5d6880",
                                   line_width=1, lighting=False, pickable=False)
        self.add_axes(xlabel="X", ylabel="Y", zlabel="Z", color="white")
        self.acteur = None
        self.rayon_cadre = 0.0
        self.cadrer("biais")

    def afficher(self, d: dict):
        if self.acteur is not None:
            self.remove_actor(self.acteur, render=False)
        maille = pv.PolyData.from_regular_faces(d["points"], d["faces"])
        (maille.cell_data if d["par_face"] else maille.point_data)["couleurs"] = d["couleurs"]
        eclat = dict(ambient=0.75, diffuse=0.3) if d["lumineux"] else dict(ambient=0.18, diffuse=0.85, specular=0.1)
        self.acteur = self.add_mesh(maille, scalars="couleurs", rgb=True, show_scalar_bar=False,
                                    reset_camera=False, render=False, **eclat)
        self.boite.prop.color = ROUGE if d["depasse"] else "#5d6880"
        self.boite.prop.line_width = 3 if d["depasse"] else 1
        if self.rayon_cadre:              # recadre si la taille ou la position a beaucoup changé
            ecart = np.linalg.norm(np.subtract(self.acteur.center, self.camera.focal_point))
            if not 0.7 < self.rayon_modele() / self.rayon_cadre < 1.3 or ecart > 0.3 * self.rayon_cadre:
                self.cadrer()
        self.render()

    def rayon_modele(self) -> float:
        b = np.array(self.acteur.bounds).reshape(3, 2)
        return float(np.linalg.norm(np.ptp(b, axis=1))) / 2

    def cadrer(self, vue: str = ""):
        """Recentre la caméra ; sans nom de vue, l'angle choisi par l'utilisateur est gardé."""
        centre, rayon = np.zeros(3), 150.0
        if self.acteur is not None:
            centre = np.array(self.acteur.bounds).reshape(3, 2).mean(axis=1)
            rayon = self.rayon_cadre = max(20.0, self.rayon_modele())
        sens = {"biais": (-0.35, -0.95, 0.9), "dessus": (0, -0.001, 1), "face": (0, -1, 0.05)}.get(
            vue, np.subtract(self.camera.position, self.camera.focal_point))
        sens = np.array(sens) / np.linalg.norm(sens)
        self.camera_position = [tuple(centre + sens * rayon * 4.2), tuple(centre), (0, 0, 1)]
        self.reset_camera_clipping_range()
        self.render()


# --------------------------------------------------------------------------
# Travail en arrière-plan
# --------------------------------------------------------------------------
class Signaux(QObject):
    image = Signal(object)
    apercu = Signal(object)
    progres = Signal(float, str)
    fini = Signal(object)
    erreur = Signal(str, str)        # origine, message
    termine = Signal(str)            # origine


class Tache(threading.Thread):
    """Exécute une fonction hors de la fenêtre et rend compte par signaux Qt."""

    def __init__(self, origine: str, fonction: Callable, signaux: Signaux):
        super().__init__(daemon=True)
        self.origine, self.fonction, self.signaux = origine, fonction, signaux
        self.stop = threading.Event()

    def progres(self, fraction: float, texte: str):
        if self.stop.is_set():
            raise m.Annulation
        if self.origine == "final":
            self.signaux.progres.emit(fraction, texte)

    def run(self):
        try:
            try:
                self.fonction(self.progres)
            except m.Annulation:
                if self.origine == "final":
                    self.signaux.progres.emit(0.0, "Annulé")
            except MemoryError:
                self.signaux.erreur.emit(self.origine, "Mémoire insuffisante pour cette finesse. "
                                                       "Choisis un pas de maillage plus grand.")
            except Exception as err:
                traceback.print_exc()
                self.signaux.erreur.emit(self.origine, str(err) or type(err).__name__)
            self.signaux.termine.emit(self.origine)
        except RuntimeError:
            pass                     # fenêtre déjà fermée


def regler_couches(src, r: m.Reglages, auto: bool, bobines):
    """Palette de l'image et, en automatique, bobines les plus ressemblantes."""
    if r.mode != m.PALIERS:
        return r, None
    palette = m.calculer_palette(src, r)
    if auto:
        choix = m.associer_bobines(palette, bobines)
        r = replace(r, couches=tuple(replace(c, bobine=choix[c.rang]) for c in r.couches))
    return r, palette


# --------------------------------------------------------------------------
# Fenêtre principale
# --------------------------------------------------------------------------
class Fenetre(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle(m.NOM_APPLI)
        self.setAcceptDrops(True)
        self.resize(1480, 900)
        self.setMinimumSize(1080, 660)
        self.memoire = ouvrir_memoire()
        self.src: Optional[m.ImageSource] = None
        self.palette_image: Optional[m.Palette] = None
        self.bobines = self._lire_bobines()
        self.couches = list(m.Reglages().couches)
        self.bobines_auto = True
        self.mode = m.RELIEF
        self.revision = 0                 # augmente à chaque réglage modifié
        self.modele_final: Optional[m.Modele] = None
        self.revision_finale = -1
        self.taches: dict[str, Tache] = {}
        self.apercu_a_refaire = False
        self.recadrer = True
        self.dernier_dossier = str(self.memoire.value("dossier", str(Path.home())))

        self.signaux = Signaux()
        file = Qt.ConnectionType.QueuedConnection
        self.signaux.image.connect(self._image_recue, file)
        self.signaux.apercu.connect(self._apercu_recu, file)
        self.signaux.progres.connect(self._progres_recu, file)
        self.signaux.fini.connect(self._final_recu, file)
        self.signaux.erreur.connect(self._erreur_recue, file)
        self.signaux.termine.connect(self._tache_terminee, file)

        self.minuterie = QTimer(self, singleShot=True, interval=90)
        self.minuterie.timeout.connect(self._lancer_apercu)
        self._construire()
        self._choisir_mode(m.RELIEF)
        self._actualiser_boutons()

    # ---------------------------------------------------------------- construction
    def _construire(self):
        corps = QWidget()
        ligne = QHBoxLayout(corps)
        ligne.setContentsMargins(10, 10, 10, 10)
        ligne.setSpacing(10)
        ligne.addWidget(self._panneau_gauche())
        ligne.addWidget(self._panneau_centre(), 1)
        ligne.addWidget(self._panneau_droit())
        self.setCentralWidget(corps)

    def _panneau_gauche(self) -> QWidget:
        contenu = QWidget()
        pile = QVBoxLayout(contenu)
        pile.setContentsMargins(0, 0, 6, 0)
        pile.setSpacing(10)

        # --- Image
        c = Carte("1. Image")
        b = QPushButton("Ouvrir une image…")
        b.setObjectName("principal")
        b.clicked.connect(self.ouvrir)
        self.info_image = texte_doux("Ou glisse un fichier dans la fenêtre (JPG, PNG, WebP, TIFF, BMP).")
        self.fond_noir = QCheckBox("Remplacer la transparence par du noir")
        self.fond_noir.hide()
        self.fond_noir.toggled.connect(lambda: self.charger(self.src.chemin) if self.src else None)
        c.ajouter(b, self.info_image, self.fond_noir)
        pile.addWidget(c)

        # --- Mode
        c = Carte("2. Type de pièce")
        rangee = QHBoxLayout()
        rangee.setSpacing(6)
        self.boutons_mode = {}
        for cle, nom in ((m.RELIEF, "Relief"), (m.LITHO, "Lithophanie"), (m.PALIERS, "Couleurs")):
            b = QPushButton(nom, checkable=True)
            b.clicked.connect(lambda _=False, k=cle: self._choisir_mode(k))
            self.boutons_mode[cle] = b
            rangee.addWidget(b)
        c.boite.addLayout(rangee)
        self.pages = QStackedWidget()
        for page in (self._page_relief(), self._page_litho(), self._page_couleurs()):
            self.pages.addWidget(page)
        c.ajouter(self.pages)
        pile.addWidget(c)

        # --- Retouches
        c = Carte("3. Retouches")
        d = m.Reglages()
        self.niveaux = QCheckBox("Étirer les niveaux automatiquement")
        self.niveaux.setChecked(d.niveaux_auto)
        self.niveaux.setToolTip("Utilise toute la hauteur disponible, du plus sombre au plus clair.")
        self.luminosite = Curseur("Luminosité", -1, 1, 0)
        self.contraste = Curseur("Contraste", 0, 3, 1)
        self.gamma = Curseur("Gamma", 0.2, 4, 1)
        self.flou = Curseur("Flou gaussien (lissage)", 0, 5, d.flou_mm, unite=" mm")
        self.inverser = QCheckBox("Inverser (négatif)")
        raz = QPushButton("Remettre à zéro")
        raz.clicked.connect(self._raz_retouches)
        c.ajouter(self.niveaux, self.luminosite, self.contraste, self.gamma, self.flou, self.inverser, raz)
        pile.addWidget(c)

        # --- Taille
        c = Carte("4. Taille de l'image imprimée")
        self.largeur = Nombre(1, 5000, d.largeur, 1)
        self.longueur = Nombre(1, 5000, d.longueur, 1)
        self.proportions = QCheckBox("Garder les proportions")
        self.proportions.setChecked(True)
        self.debout = QCheckBox("Pièce debout (plus de détails)")
        ajuster = QPushButton("Remplir le plateau 220 × 220")
        ajuster.clicked.connect(self._ajuster)
        c.formulaire([("Largeur", self.largeur), ("Longueur", self.longueur)])
        c.ajouter(self.proportions, self.debout, ajuster)
        self.largeur.valueChanged.connect(lambda: self._taille_modifiee(True))
        self.longueur.valueChanged.connect(lambda: self._taille_modifiee(False))
        self.proportions.toggled.connect(lambda: self._taille_modifiee(True))
        pile.addWidget(c)

        # --- Finesse
        c = Carte("5. Finesse du maillage")
        self.finesse = Liste()
        for nom, pas in FINESSES:
            self.finesse.addItem(nom + (f" ({nombre(pas, 2)} mm)" if pas else ""))
        self.pas = Nombre(0.005, 20, d.pas, 0.01, 3)
        self.finesse.setCurrentIndex(2)
        self.finesse.activated.connect(self._finesse_choisie)
        self.pas.valueChanged.connect(self._pas_modifie)
        self.info_finesse = texte_doux()
        c.formulaire([("Qualité", self.finesse), ("Pas", self.pas)])
        c.ajouter(self.info_finesse)
        pile.addWidget(c)

        # --- Contour
        c = Carte("6. Contour")
        self.cadre = QCheckBox("Cadre de maintien")
        self.cadre_largeur = Nombre(0.4, 100, d.cadre_largeur, 0.5)
        self.cadre_hauteur = Nombre(0.2, 200, d.cadre_hauteur, 0.2)
        self.zone_cadre = formulaire([("Largeur", self.cadre_largeur), ("Hauteur", self.cadre_hauteur)])
        self.finition = Liste()
        self.finition.addItems(["Sans", "Socle plat qui dépasse", "Anneau porte-clés"])
        self.socle_debord = Nombre(0.4, 100, d.socle_debord, 0.5)
        self.socle_epaisseur = Nombre(0.2, 100, d.socle_epaisseur, 0.2)
        self.zone_socle = formulaire([("Débord", self.socle_debord), ("Épaisseur", self.socle_epaisseur)])
        self.anneau_trou = Nombre(1, 50, d.anneau_trou, 0.5)
        self.anneau_paroi = Nombre(0.8, 30, d.anneau_paroi, 0.5)
        self.anneau_epaisseur = Nombre(0.4, 50, d.anneau_epaisseur, 0.2)
        self.anneau_position = Liste()
        self.anneau_position.addItems(["À gauche", "Au centre", "À droite"])
        self.anneau_position.setCurrentIndex(1)
        self.zone_anneau = formulaire([("Trou", self.anneau_trou), ("Paroi", self.anneau_paroi),
                                       ("Épaisseur", self.anneau_epaisseur), ("Position", self.anneau_position)])
        c.ajouter(self.cadre, self.zone_cadre)
        c.formulaire([("Finition", self.finition)])
        c.ajouter(self.zone_socle, self.zone_anneau)
        pile.addWidget(c)
        pile.addStretch(1)

        # Tout changement relance l'aperçu.
        for w in (self.luminosite, self.contraste, self.gamma, self.flou, self.nettoyage):
            w.change.connect(self.modifie)
        for w in (self.niveaux, self.inverser, self.debout, self.cadre):
            w.toggled.connect(self.modifie)
        for w in (self.type_relief, self.finition, self.anneau_position):
            w.currentIndexChanged.connect(self.modifie)
        for w in (self.base, self.relief, self.ep_min, self.ep_max, self.premiere, self.hauteur,
                  self.cadre_largeur, self.cadre_hauteur, self.socle_debord, self.socle_epaisseur,
                  self.anneau_trou, self.anneau_paroi, self.anneau_epaisseur):
            w.valueChanged.connect(self.modifie)

        defilement = QScrollArea()
        defilement.setWidgetResizable(True)
        defilement.setFrameShape(QFrame.Shape.NoFrame)
        defilement.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        defilement.setFixedWidth(360)
        defilement.setWidget(contenu)
        return defilement

    def _page_relief(self) -> QWidget:
        d = m.Reglages()
        self.type_relief = Liste()
        self.type_relief.addItems(["Bas-relief : le clair ressort", "Gravure : le sombre est creusé"])
        self.base = Nombre(0.2, 200, d.base, 0.2)
        self.relief = Nombre(0, 200, d.relief, 0.2)
        page = formulaire([("Type", self.type_relief), ("Base", self.base), ("Relief", self.relief)])
        self.base.setToolTip("Bas-relief : épaisseur sous le relief. Gravure : épaisseur totale de la plaque.")
        self.relief.setToolTip("Bas-relief : hauteur ajoutée. Gravure : profondeur creusée (0,4 mm de fond gardés).")
        return page

    def _page_litho(self) -> QWidget:
        d = m.Reglages()
        self.ep_min = Nombre(0.2, 50, d.ep_min, 0.1)
        self.ep_max = Nombre(0.2, 50, d.ep_max, 0.1)
        return formulaire([("Blancs (mini)", self.ep_min), ("Noirs (maxi)", self.ep_max)])

    def _page_couleurs(self) -> QWidget:
        d = m.Reglages()
        page = QWidget()
        v = QVBoxLayout(page)
        v.setContentsMargins(0, 0, 0, 0)
        v.setSpacing(7)
        v.addWidget(texte_doux("Bobines chargées dans l'IFS (clique pour changer la couleur)"))
        rangee = QHBoxLayout()
        self.boutons_bobine = []
        for i in range(m.NB_BOBINES):
            b = QPushButton(str(i + 1))
            b.setStyleSheet("padding: 6px 4px;")
            b.clicked.connect(lambda _=False, k=i: self._changer_bobine(k))
            self.boutons_bobine.append(b)
            rangee.addWidget(b)
        v.addLayout(rangee)
        self.nb_couleurs = Liste()
        self.nb_couleurs.addItems(["2 couleurs", "3 couleurs", "4 couleurs"])
        self.nb_couleurs.setCurrentIndex(2)
        self.nb_couleurs.activated.connect(self._nombre_couleurs)
        self.premiere = Nombre(0.04, 1, d.premiere_couche, 0.01)
        self.hauteur = Nombre(0.04, 1, d.hauteur_couche, 0.01)
        v.addWidget(formulaire([("Nombre", self.nb_couleurs), ("Première couche", self.premiere),
                                ("Hauteur de couche", self.hauteur)]))
        self.nettoyage = Curseur("Effacer les petits îlots", 0, 5, d.nettoyage, unite=" mm")
        v.addWidget(self.nettoyage)
        v.addWidget(texte_doux("Étages, du dessus vers le fond"))
        self.lignes = [LigneEtage(i) for i in range(m.NB_BOBINES)]
        for l in reversed(self.lignes):
            l.bobine_choisie.connect(self._bobine_etage)
            l.epaisseur_choisie.connect(self._epaisseur_etage)
            l.deplacer.connect(self._deplacer_etage)
            v.addWidget(l)
        self.bouton_auto = QPushButton("Choisir les bobines automatiquement")
        self.bouton_auto.clicked.connect(self._bobines_automatiques)
        v.addWidget(self.bouton_auto)
        return page

    def _panneau_centre(self) -> QWidget:
        self.avant = VueImage("Avant", "Glisse une image ici\nou clique pour l'ouvrir")
        self.avant.clic.connect(lambda: self.ouvrir() if self.src is None else None)
        self.apres = VueImage("Après traitement")
        haut = QWidget()
        h = QHBoxLayout(haut)
        h.setContentsMargins(0, 0, 0, 0)
        h.addWidget(self.avant)
        h.addWidget(self.apres)

        bas = QWidget()
        v = QVBoxLayout(bas)
        v.setContentsMargins(0, 0, 0, 0)
        v.setSpacing(6)
        self.alerte = QLabel()
        self.alerte.setObjectName("alerte")
        self.alerte.setWordWrap(True)
        self.alerte.hide()
        barre = QHBoxLayout()
        barre.addWidget(texte_doux("Clic gauche : tourner. Molette : zoomer. Maj + clic : déplacer."), 1)
        self.vue = Vue3D(bas)
        for nom, cle in (("Biais", "biais"), ("Dessus", "dessus"), ("Face", "face")):
            b = QToolButton()
            b.setText(nom)
            b.clicked.connect(lambda _=False, k=cle: self.vue.cadrer(k))
            barre.addWidget(b)
        v.addWidget(self.alerte)
        v.addLayout(barre)
        v.addWidget(self.vue, 1)

        partage = QSplitter(Qt.Orientation.Vertical)
        partage.addWidget(haut)
        partage.addWidget(bas)
        partage.setSizes([270, 600])
        partage.setChildrenCollapsible(False)
        return partage

    def _panneau_droit(self) -> QWidget:
        w = QWidget()
        w.setFixedWidth(300)
        pile = QVBoxLayout(w)
        pile.setContentsMargins(0, 0, 0, 0)
        pile.setSpacing(10)

        c = Carte("Statistiques")
        self.etat = texte_doux("Ouvre une image pour commencer.")
        c.ajouter(self.etat)
        self.stats = {}
        lignes = []
        for cle, nom in (("x", "Largeur (X)"), ("y", "Profondeur (Y)"), ("z", "Hauteur (Z)"), ("sommets", "Sommets"),
                         ("triangles", "Triangles"), ("stl", "Taille du STL"), ("volume", "Volume"),
                         ("poids", "Poids de PLA")):
            l = QLabel("–")
            l.setAlignment(Qt.AlignmentFlag.AlignRight)
            self.stats[cle] = l
            lignes.append((nom, l))
        c.formulaire(lignes)
        self.detail_couleurs = QLabel()
        self.detail_couleurs.setWordWrap(True)
        c.ajouter(self.detail_couleurs, texte_doux("Poids d'une pièce pleine, sans la purge."))
        pile.addWidget(c)

        c = Carte("Créer les fichiers")
        self.bouton_final = QPushButton("Générer le modèle final")
        self.bouton_final.clicked.connect(lambda: self._lancer_final(None))
        self.veut_stl, self.veut_obj = QCheckBox("STL binaire"), QCheckBox("OBJ")
        self.veut_couleurs, self.veut_txt = QCheckBox("Couleurs dans l'OBJ"), QCheckBox("Fiche .txt (Z des couleurs)")
        self.veut_stl.setChecked(True)
        self.veut_couleurs.setChecked(True)
        self.veut_couleurs.setEnabled(False)
        self.veut_obj.toggled.connect(self.veut_couleurs.setEnabled)
        for w2 in (self.veut_stl, self.veut_obj, self.veut_txt):
            w2.toggled.connect(self._actualiser_boutons)
        self.bouton_export = QPushButton("Exporter…")
        self.bouton_export.setObjectName("principal")
        self.bouton_export.clicked.connect(self.exporter)
        self.barre = QProgressBar()
        self.barre.setRange(0, 1000)
        self.barre.setFormat("%p %")
        self.message = texte_doux()
        self.annuler = QPushButton("Annuler")
        self.annuler.clicked.connect(self._annuler)
        self.ouvrir_dossier = QPushButton("Ouvrir le dossier")
        self.ouvrir_dossier.clicked.connect(
            lambda: QDesktopServices.openUrl(QUrl.fromLocalFile(self.dernier_dossier)))
        self.ouvrir_dossier.hide()
        c.ajouter(self.bouton_final, self.veut_stl, self.veut_obj, self.veut_couleurs, self.veut_txt,
                  self.bouton_export, self.barre, self.message, self.annuler, self.ouvrir_dossier)
        pile.addWidget(c)
        pile.addStretch(1)
        return w

    # ---------------------------------------------------------------- image
    def ouvrir(self):
        filtre = "Images (" + " ".join("*" + e for e in m.EXTENSIONS) + ");;Tous les fichiers (*)"
        chemin, _ = QFileDialog.getOpenFileName(self, "Ouvrir une image", self.dernier_dossier, filtre)
        if chemin:
            self.charger(chemin)

    def charger(self, chemin: str):
        nouvelle = self.src is None or self.src.chemin != chemin
        QApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
        try:
            src = m.charger_image(chemin, fond_blanc=not self.fond_noir.isChecked())
        except (ValueError, MemoryError) as err:
            QMessageBox.warning(self, m.NOM_APPLI, str(err) or "Image trop grande pour la mémoire disponible.")
            return
        finally:
            QApplication.restoreOverrideCursor()
        self.src = src
        self.dernier_dossier = str(Path(chemin).parent)
        self.memoire.setValue("dossier", self.dernier_dossier)
        l, h = src.taille
        self.info_image.setText(f"{Path(chemin).name}\n{nombre(l)} × {nombre(h)} pixels")
        self.fond_noir.setVisible(src.transparente)
        vue = np.rint(src.apercu * 255).astype(np.uint8)
        self.avant.montrer(vue if vue.ndim == 3 else np.repeat(vue[..., None], 3, axis=2))
        if nouvelle:
            self.recadrer = True
            self.ouvrir_dossier.hide()
            self._taille_modifiee(True)
            if m.hors_gabarit((self.largeur.value(), self.longueur.value(), 0)):
                self._ajuster()
        self.modifie()

    def dragEnterEvent(self, e):
        if any(u.isLocalFile() for u in e.mimeData().urls()):
            e.acceptProposedAction()

    def dropEvent(self, e):
        fichiers = [u.toLocalFile() for u in e.mimeData().urls() if u.isLocalFile()]
        if fichiers:
            e.acceptProposedAction()
            self.charger(fichiers[0])

    # ---------------------------------------------------------------- réglages
    def reglages(self) -> m.Reglages:
        """Lit toute l'interface."""
        return m.Reglages(
            mode=self.mode, luminosite=self.luminosite.valeur(), contraste=self.contraste.valeur(),
            gamma=self.gamma.valeur(), flou_mm=self.flou.valeur(), niveaux_auto=self.niveaux.isChecked(),
            inverser=self.inverser.isChecked(), largeur=self.largeur.value(), longueur=self.longueur.value(),
            pas=self.pas.value(), natif=self.finesse.currentIndex() == NATIVE,
            debout=self.debout.isChecked() and self.mode != m.PALIERS,
            type_relief=(m.BAS_RELIEF, m.GRAVURE)[self.type_relief.currentIndex()],
            base=self.base.value(), relief=self.relief.value(), ep_min=self.ep_min.value(), ep_max=self.ep_max.value(),
            premiere_couche=self.premiere.value(), hauteur_couche=self.hauteur.value(),
            nettoyage=self.nettoyage.valeur(), couches=tuple(self.couches),
            cadre=self.cadre.isChecked(), cadre_largeur=self.cadre_largeur.value(),
            cadre_hauteur=self.cadre_hauteur.value(),
            finition=(m.SANS, m.SOCLE, m.ANNEAU)[self.finition.currentIndex()],
            socle_debord=self.socle_debord.value(), socle_epaisseur=self.socle_epaisseur.value(),
            anneau_trou=self.anneau_trou.value(), anneau_paroi=self.anneau_paroi.value(),
            anneau_epaisseur=self.anneau_epaisseur.value(),
            anneau_position=self.anneau_position.currentIndex() / 2)

    def modifie(self, *_):
        """Un réglage a changé : l'aperçu est relancé après une courte pause."""
        self.revision += 1
        self.zone_cadre.setVisible(self.cadre.isChecked())
        self.zone_socle.setVisible(self.finition.currentIndex() == 1)
        self.zone_anneau.setVisible(self.finition.currentIndex() == 2)
        self._montrer_etages()
        self._infos_finesse()
        self.minuterie.start()

    def _choisir_mode(self, mode: str):
        self.mode = mode
        for cle, b in self.boutons_mode.items():
            b.setChecked(cle == mode)
        self.pages.setCurrentIndex((m.RELIEF, m.LITHO, m.PALIERS).index(mode))
        # La page visible donne sa hauteur au bloc (les autres sont ignorées).
        for i in range(self.pages.count()):
            visible = i == self.pages.currentIndex()
            self.pages.widget(i).setSizePolicy(
                QSizePolicy.Policy.Preferred, QSizePolicy.Policy.Preferred if visible else QSizePolicy.Policy.Ignored)
        self.pages.adjustSize()
        self.debout.setEnabled(mode != m.PALIERS)
        self.niveaux.setEnabled(mode != m.PALIERS)
        self.veut_txt.setChecked(mode == m.PALIERS)
        self.modifie()

    def _raz_retouches(self):
        for c in (self.luminosite, self.contraste, self.gamma, self.flou):
            c.remettre()
        self.niveaux.setChecked(True)
        self.inverser.setChecked(False)

    def _taille_modifiee(self, depuis_largeur: bool):
        if self.src is not None and self.proportions.isChecked():
            l, h = self.src.taille
            cible, valeur = ((self.longueur, self.largeur.value() * h / l) if depuis_largeur
                             else (self.largeur, self.longueur.value() * l / h))
            cible.blockSignals(True)
            cible.setValue(valeur)
            cible.blockSignals(False)
        self.modifie()

    def _ajuster(self):
        try:
            l, h = m.ajuster_au_plateau(self.reglages())
        except ValueError as err:
            QMessageBox.warning(self, m.NOM_APPLI, str(err))
            return
        for champ, v in ((self.largeur, l), (self.longueur, h)):
            champ.blockSignals(True)
            champ.setValue(v)
            champ.blockSignals(False)
        self.recadrer = True
        self.modifie()

    def _finesse_choisie(self, i: int):
        if FINESSES[i][1]:
            self.pas.blockSignals(True)
            self.pas.setValue(FINESSES[i][1])
            self.pas.blockSignals(False)
        self.modifie()

    def _pas_modifie(self, _v):
        self.finesse.setCurrentIndex(PERSO)
        self.modifie()

    def _infos_finesse(self):
        self.pas.setEnabled(self.finesse.currentIndex() != NATIVE)
        if self.src is None:
            return
        r = self.reglages()
        nx, ny = m.taille_grille(self.src.taille, r)
        _, triangles = m.compter(nx, ny, r)
        texte = f"{nombre(nx)} × {nombre(ny)} points, soit un point tous les {nombre(r.largeur / (nx - 1), 3)} mm."
        if nx > self.src.taille[0] * 1.05:
            texte += "\nPlus fin que l'image : cela n'ajoute pas de détails."
        if triangles > 5_000_000 and self.mode != m.PALIERS:
            texte += "\nFichier lourd : le slicer risque d'être lent."
        self.info_finesse.setText(texte)

    # ---------------------------------------------------------------- couleurs
    def _lire_bobines(self) -> list[tuple[int, int, int]]:
        try:
            lues = [QColor(c) for c in str(self.memoire.value("bobines", "")).split(",")]
            if len(lues) == m.NB_BOBINES and all(c.isValid() for c in lues):
                return [(c.red(), c.green(), c.blue()) for c in lues]
        except (TypeError, ValueError):
            pass
        return list(BOBINES_DEFAUT)

    def _changer_bobine(self, i: int):
        c = QColorDialog.getColor(QColor(*self.bobines[i]), self, f"Couleur de la bobine {i + 1}")
        if c.isValid():
            self.bobines[i] = (c.red(), c.green(), c.blue())
            self.memoire.setValue("bobines", ",".join(QColor(*b).name() for b in self.bobines))
            self.modifie()

    def _nombre_couleurs(self, i: int):
        n = i + 2
        defaut = m.Reglages().couches
        self.couches = [replace(defaut[k], epaisseur=self.couches[k].epaisseur if k < len(self.couches)
                                else defaut[k].epaisseur) for k in range(n)]
        self.palette_image = None
        self.bobines_auto = True
        self.modifie()

    def _bobine_etage(self, i: int, bobine: int):
        self.bobines_auto = False
        self.couches[i] = replace(self.couches[i], bobine=bobine)
        self.modifie()

    def _epaisseur_etage(self, i: int, v: float):
        self.couches[i] = replace(self.couches[i], epaisseur=v)
        self.modifie()

    def _deplacer_etage(self, i: int, sens: int):
        """Échange deux couleurs ; les épaisseurs restent à leur étage."""
        j = i + sens
        a, b = self.couches[i], self.couches[j]
        self.couches[i], self.couches[j] = replace(b, epaisseur=a.epaisseur), replace(a, epaisseur=b.epaisseur)
        self.modifie()

    def _bobines_automatiques(self):
        self.bobines_auto = True
        self.modifie()

    def _montrer_etages(self):
        for b, rvb in zip(self.boutons_bobine, self.bobines):
            b.setIcon(QIcon(pastille(rvb)))
            b.setIconSize(QSize(18, 18))
        plan = m.plan_couleurs(self.reglages())
        n = len(self.couches)
        for i, ligne in enumerate(self.lignes):
            ligne.setVisible(i < n)
            if i < n:
                c = self.couches[i]
                p = self.palette_image
                rvb = p.rvb[c.rang] if p is not None and len(p.rvb) == n else (60, 64, 74)
                ligne.montrer(c, plan[i], n, rvb, self.bobines)
        self.bouton_auto.setEnabled(not self.bobines_auto)

    # ---------------------------------------------------------------- aperçu
    def _lancer_apercu(self):
        if self.src is None:
            return
        if "apercu" in self.taches:
            self.apercu_a_refaire = True
            return
        src, r, auto, bobines, rev = self.src, self.reglages(), self.bobines_auto, list(self.bobines), self.revision

        def travail(progres):
            r2, palette = regler_couches(src, r, auto, bobines)
            self.signaux.image.emit((rev, r2, palette, m.image_apres(src, r2, palette, bobines)))
            nx, _ = m.taille_grille(src.taille, r2)
            pas = max(r2.largeur / (nx - 1), max(r2.largeur, r2.longueur) / POINTS_APERCU)
            modele = m.generer(src, r2, palette, pas=pas, apercu=True, progres=progres)
            self.signaux.apercu.emit((rev, modele, preparer_affichage(modele, src, bobines)))

        self._demarrer("apercu", travail)

    def _image_recue(self, donnees):
        rev, r, palette, image = donnees
        self.apres.montrer(image)
        if palette is not None and rev == self.revision:
            self.palette_image, self.couches = palette, list(r.couches)
            self._montrer_etages()

    def _apercu_recu(self, donnees):
        rev, modele, affichage = donnees
        if self.revision_finale == rev:
            return                        # le modèle final est déjà affiché
        self.vue.afficher(affichage)
        if self.recadrer:
            self.recadrer = False
            self.vue.cadrer("biais")
        self._montrer_stats(modele, final=False)

    def _montrer_stats(self, modele: m.Modele, final: bool):
        r = modele.reglages
        if final:
            sommets, triangles = len(modele.maillage.sommets), len(modele.maillage.faces)
            self.etat.setText("Modèle final : étanche, prêt pour le slicer." if modele.etanche
                              else "Modèle final : des trous subsistent, le slicer devra réparer.")
            self.etat.setStyleSheet(f"color: {VERT if modele.etanche else ROUGE};")
            env = ""
        else:
            sommets, triangles = m.compter(*m.taille_grille(self.src.taille, r), r)
            self.etat.setText("Estimation en direct (avant allègement)." if r.mode == m.PALIERS
                              else "Estimation en direct.")
            self.etat.setStyleSheet("")
            env = "≈ "
        for cle, v, maxi in zip("xyz", modele.dimensions, m.VOLUME_AD5X):
            self.stats[cle].setText(f"{nombre(v, 2)} mm")
            self.stats[cle].setStyleSheet(f"color: {ROUGE}; font-weight: 600;" if v > maxi + 1e-3 else "")
        self.stats["sommets"].setText(env + nombre(sommets))
        self.stats["triangles"].setText(env + nombre(triangles))
        self.stats["stl"].setText(f"{env}{nombre((84 + 50 * triangles) / 1e6, 1)} Mo")
        self.stats["volume"].setText(f"{env}{nombre(modele.volume_cm3, 2)} cm³")
        self.stats["poids"].setText(f"{env}{nombre(modele.poids_g, 1)} g")
        self.detail_couleurs.setVisible(bool(modele.volumes_couleurs))
        self.detail_couleurs.setText("\n".join(
            f"Bobine {c.bobine + 1} ({m.nom_couleur(self.bobines[c.bobine])}) : {env}{nombre(v * m.DENSITE_PLA, 1)} g"
            for c, v in zip(r.couches, modele.volumes_couleurs)))
        trop = m.hors_gabarit(modele.dimensions)
        self.alerte.setVisible(bool(trop))
        self.alerte.setText("⚠ La pièce dépasse les 220 × 220 × 220 mm de l'AD5X : "
                            + ", ".join(trop).replace(".", ",")
                            + ".\nClique sur « Remplir le plateau 220 × 220 » pour la réduire.")

    # ---------------------------------------------------------------- modèle final et export
    def _lancer_final(self, chemin: Optional[Path]):
        """Construit le modèle complet et, si un chemin est donné, écrit les fichiers."""
        if self.src is None or "final" in self.taches:
            return
        src, r, auto, bobines, rev = self.src, self.reglages(), self.bobines_auto, list(self.bobines), self.revision
        pret = self.modele_final if self.revision_finale == rev else None
        veut = dict(stl=self.veut_stl.isChecked(), obj=self.veut_obj.isChecked(), txt=self.veut_txt.isChecked())
        couleurs = self.veut_couleurs.isChecked()

        def travail(progres):
            part = 1.0 if chemin is None else 0.6
            modele, affichage = pret, None
            if modele is None:
                r2, palette = regler_couches(src, r, auto, bobines)
                modele = m.generer(src, r2, palette, progres=lambda f, t: progres(f * part, t))
                if len(modele.maillage.faces) <= TRIANGLES_AFFICHES:
                    affichage = preparer_affichage(modele, src, bobines)
            fichiers = []
            if chemin is not None:
                if veut["stl"]:
                    fichiers.append(m.exporter_stl(modele, chemin.with_name(chemin.name + ".stl"),
                                                   lambda f, t: progres(0.6 + 0.2 * f, t)))
                if veut["obj"]:
                    fichiers += m.exporter_obj(modele, chemin.with_name(chemin.name + ".obj"), couleurs, src, bobines,
                                               lambda f, t: progres(0.8 + 0.19 * f, t))
                if veut["txt"]:
                    fichiers.append(m.exporter_txt(modele, chemin.with_name(chemin.name + ".txt"), bobines))
            self.signaux.fini.emit((rev, modele, affichage, fichiers))

        self.ouvrir_dossier.hide()
        self._demarrer("final", travail)

    def _final_recu(self, donnees):
        rev, modele, affichage, fichiers = donnees
        if rev == self.revision:
            self.modele_final, self.revision_finale = modele, rev
            if affichage is not None:
                self.vue.afficher(affichage)
            self._montrer_stats(modele, final=True)
        self.barre.setValue(0)
        if fichiers:
            self.message.setText("Fichiers créés :\n" + "\n".join(f.name for f in fichiers))
            self.ouvrir_dossier.show()
        else:
            self.message.setText("Modèle prêt à exporter.")

    def exporter(self):
        nom = Path(self.src.chemin).stem + {m.RELIEF: "_relief", m.LITHO: "_litho", m.PALIERS: "_couleurs"}[self.mode]
        choix, _ = QFileDialog.getSaveFileName(self, "Nom des fichiers à créer", str(Path(self.dernier_dossier) / nom),
                                               "Modèle 3D (*)", options=QFileDialog.Option.DontConfirmOverwrite)
        if not choix:
            return
        chemin = Path(choix)
        if chemin.suffix.lower() in (".stl", ".obj", ".txt"):
            chemin = chemin.with_suffix("")
        suffixes = [s for s, b in ((".stl", self.veut_stl), (".obj", self.veut_obj), (".txt", self.veut_txt))
                    if b.isChecked()]
        if ".obj" in suffixes and self.veut_couleurs.isChecked() and self.mode == m.PALIERS:
            suffixes.append(".mtl")
        existants = [chemin.name + s for s in suffixes if chemin.with_name(chemin.name + s).exists()]
        if existants and QMessageBox.question(
                self, m.NOM_APPLI, "Remplacer les fichiers existants ?\n" + "\n".join(existants)
        ) != QMessageBox.StandardButton.Yes:
            return
        self.dernier_dossier = str(chemin.parent)
        self.memoire.setValue("dossier", self.dernier_dossier)
        self._lancer_final(chemin)

    # ---------------------------------------------------------------- tâches
    def _demarrer(self, origine: str, fonction: Callable):
        tache = Tache(origine, fonction, self.signaux)
        self.taches[origine] = tache
        self._actualiser_boutons()
        tache.start()

    def _annuler(self):
        if "final" in self.taches:
            self.taches["final"].stop.set()
            self.message.setText("Annulation…")

    def _progres_recu(self, fraction: float, texte: str):
        self.barre.setValue(round(fraction * 1000))
        self.message.setText(texte)

    def _erreur_recue(self, origine: str, message: str):
        if origine == "final":
            self.barre.setValue(0)
            self.message.setText("Échec : " + message)
            QMessageBox.critical(self, m.NOM_APPLI, message)
        else:
            self.etat.setText(message)
            self.etat.setStyleSheet(f"color: {ROUGE};")

    def _tache_terminee(self, origine: str):
        self.taches.pop(origine, None)
        self._actualiser_boutons()
        if origine == "apercu" and self.apercu_a_refaire:
            self.apercu_a_refaire = False
            self._lancer_apercu()

    def _actualiser_boutons(self, *_):
        occupe = "final" in self.taches
        self.bouton_final.setEnabled(self.src is not None and not occupe)
        self.bouton_export.setEnabled(self.src is not None and not occupe and any(
            b.isChecked() for b in (self.veut_stl, self.veut_obj, self.veut_txt)))
        self.annuler.setVisible(occupe)
        self.barre.setVisible(occupe or self.barre.value() > 0)

    def closeEvent(self, e):
        for t in self.taches.values():
            t.stop.set()
        self.vue.close()
        super().closeEvent(e)


def theme_sombre(app: QApplication):
    app.setStyle("Fusion")
    app.styleHints().setColorScheme(Qt.ColorScheme.Dark)
    p = QPalette()
    R = QPalette.ColorRole
    for role, couleur in ((R.Window, "#15171c"), (R.WindowText, "#e8eaee"), (R.Base, "#262a33"),
                          (R.AlternateBase, "#1e2128"), (R.Text, "#e8eaee"), (R.Button, "#2b2f39"),
                          (R.ButtonText, "#e8eaee"), (R.ToolTipBase, "#2b2f39"), (R.ToolTipText, "#e8eaee"),
                          (R.Highlight, ACCENT), (R.HighlightedText, "#1b1206"), (R.PlaceholderText, "#98a0b0")):
        p.setColor(role, QColor(couleur))
    for role in (R.WindowText, R.Text, R.ButtonText):
        p.setColor(QPalette.ColorGroup.Disabled, role, QColor("#6a7180"))
    app.setPalette(p)
    app.setStyleSheet(STYLE)
