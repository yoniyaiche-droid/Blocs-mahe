"""Moteur de conversion image 2D -> modèle 3D imprimable (Flashforge AD5X).

Ce module ne dépend pas de l'interface : il peut être importé et testé seul.

Chaîne de calcul
    image -> retouches -> carte de hauteurs -> cadre / socle -> maillage fermé
          -> anneau porte-clés (union booléenne) -> contrôle d'étanchéité -> export

Repère : X = largeur, Y = longueur, Z = épaisseur, le tout en millimètres.
La carte de hauteurs est une grille dont les coordonnées X et Y ne sont pas
forcément régulières : le cadre n'ajoute ainsi que quelques lignes de points,
avec des parois droites et des cotes exactes.

Aucune boucle ne parcourt les pixels : les seules boucles portent sur des blocs
de lignes (mémoire maîtrisée, barre de progression) ou sur les 2 à 4 couleurs.
"""
from __future__ import annotations

import itertools
import math
import os
from dataclasses import dataclass, replace
from pathlib import Path
from typing import Callable, Optional, Sequence

import cv2
import numpy as np
from PIL import Image, ImageOps

# Aucune limite de taille d'image (Pillow en impose une par défaut).
Image.MAX_IMAGE_PIXELS = None

# --------------------------------------------------------------------------
# Constantes
# --------------------------------------------------------------------------
NOM_APPLI = "Image3D AD5X"
VOLUME_AD5X = (220.0, 220.0, 220.0)   # mm
DENSITE_PLA = 1.24                    # g/cm3
NB_BOBINES = 4                        # système IFS
RETRAIT = 0.01                        # mm : largeur des parois « verticales » du cadre
FOND_MINI_GRAVURE = 0.4               # mm de matière gardés sous une gravure
RECOUVREMENT_ANNEAU = 1.0             # mm d'anneau noyés dans la pièce
EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp")

RELIEF, LITHO, PALIERS = "relief", "lithophanie", "paliers"
BAS_RELIEF, GRAVURE = "bas_relief", "gravure"
SANS, SOCLE, ANNEAU = "sans", "socle", "anneau"

Progres = Callable[[float, str], None]


class Annulation(Exception):
    """Levée par la fonction de progression quand l'utilisateur annule."""


def _muet(_fraction: float, _texte: str) -> None:
    """Progression par défaut : ne fait rien."""


# --------------------------------------------------------------------------
# Réglages
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Couche:
    """Un étage de couleur du mode multi-couleurs, listé du bas vers le haut."""
    rang: int          # couleur de l'image (0 = la plus sombre)
    bobine: int        # emplacement IFS, de 0 à 3
    epaisseur: float   # mm demandés (calés ensuite sur la hauteur de couche)


@dataclass(frozen=True)
class Reglages:
    mode: str = RELIEF
    # Retouches
    luminosite: float = 0.0      # -1 à 1
    contraste: float = 1.0       # 0 à 3
    gamma: float = 1.0
    flou_mm: float = 0.2         # écart-type, en mm sur la pièce imprimée
    niveaux_auto: bool = True    # relief et lithophanie seulement
    inverser: bool = False
    # Taille de l'image imprimée et finesse
    largeur: float = 100.0
    longueur: float = 75.0
    pas: float = 0.2             # mm entre deux points du maillage
    natif: bool = False          # 1 pixel = 1 point
    debout: bool = False
    # Bas-relief / gravure
    type_relief: str = BAS_RELIEF
    base: float = 1.6
    relief: float = 2.4
    # Lithophanie
    ep_min: float = 0.8
    ep_max: float = 3.2
    # Multi-couleurs
    premiere_couche: float = 0.2
    hauteur_couche: float = 0.2
    nettoyage: float = 0.6       # mm : efface les îlots plus petits
    couches: tuple[Couche, ...] = (
        Couche(0, 0, 0.8), Couche(1, 1, 0.6), Couche(2, 2, 0.6), Couche(3, 3, 0.6))
    # Contour
    cadre: bool = False
    cadre_largeur: float = 3.0
    cadre_hauteur: float = 4.0
    finition: str = SANS
    socle_debord: float = 5.0
    socle_epaisseur: float = 1.2
    anneau_trou: float = 5.0
    anneau_paroi: float = 3.0
    anneau_epaisseur: float = 2.0
    anneau_position: float = 0.5  # 0 = gauche, 0.5 = centre, 1 = droite

    @property
    def marge(self) -> float:
        """Ce que le cadre et le socle ajoutent de chaque côté de l'image (mm)."""
        m = self.cadre_largeur if self.cadre else 0.0
        return m + (self.socle_debord if self.finition == SOCLE else 0.0)

    @property
    def saillie_anneau(self) -> float:
        """Ce que l'anneau ajoute au-delà du bord haut (mm)."""
        if self.finition != ANNEAU:
            return 0.0
        return self.anneau_trou + 1.0 + self.anneau_paroi


def caler(z: float, r: Reglages) -> float:
    """Cale une hauteur sur la fin d'une couche d'impression."""
    n = max(0, round((z - r.premiere_couche) / r.hauteur_couche))
    return round(r.premiere_couche + n * r.hauteur_couche, 4)


def hauteurs_paliers(r: Reglages) -> list[float]:
    """Z du dessus de chaque étage de couleur, calé sur les couches."""
    hauts, z = [], 0.0
    for c in r.couches:
        haut = caler(z + c.epaisseur, r)
        if haut <= z + 1e-6:          # au moins une couche par couleur
            haut = round(z + (r.hauteur_couche if z else r.premiere_couche), 4)
        hauts.append(haut)
        z = haut
    return hauts


# --------------------------------------------------------------------------
# Chargement de l'image
# --------------------------------------------------------------------------
@dataclass
class ImageSource:
    chemin: str
    pixels: np.ndarray    # H x L (gris) ou H x L x 3 (RVB) ; uint8, ou float32 de 0 à 1
    apercu: np.ndarray    # version réduite, float32 de 0 à 1
    transparente: bool

    @property
    def taille(self) -> tuple[int, int]:
        return self.pixels.shape[1], self.pixels.shape[0]


def charger_image(chemin: str | os.PathLike, fond_blanc: bool = True) -> ImageSource:
    """Lit une image (rotation EXIF, transparence, 16 bits et CMJN compris)."""
    chemin = str(chemin)
    transparente = False
    try:
        with Image.open(chemin) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode.startswith("I") or im.mode == "F":
                a = np.asarray(im).astype(np.float32)
                maxi = float(a.max()) if a.size else 1.0
                echelle = 65535.0 if im.mode != "F" and maxi > 255 else max(maxi, 1.0)
                pixels = np.clip(a / echelle, 0.0, 1.0)
            elif im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
                transparente = True
                im = im.convert("RGBA")
                fond = Image.new("RGBA", im.size, (255,) * 4 if fond_blanc else (0, 0, 0, 255))
                pixels = np.array(Image.alpha_composite(fond, im).convert("RGB"))
            elif im.mode in ("L", "1"):
                pixels = np.array(im.convert("L"))
            else:
                pixels = np.array(im.convert("RGB"))
    except (OSError, ValueError, SyntaxError) as err:
        # Certains TIFF 16 bits couleur ne sont pas lus par Pillow : OpenCV prend le relais.
        brut = None
        if os.path.isfile(chemin):
            brut = cv2.imdecode(np.fromfile(chemin, np.uint8), cv2.IMREAD_UNCHANGED)
        if brut is None:
            raise ValueError(f"Image illisible : {Path(chemin).name}") from err
        if np.issubdtype(brut.dtype, np.integer) and brut.dtype != np.uint8:
            brut = brut.astype(np.float32) / float(np.iinfo(brut.dtype).max)
        elif brut.dtype != np.uint8:
            brut = np.clip(brut.astype(np.float32), 0.0, 1.0)
        pixels = brut if brut.ndim == 2 else cv2.cvtColor(brut[..., :3], cv2.COLOR_BGR2RGB)
    if min(pixels.shape[:2]) < 2:
        raise ValueError("L'image doit faire au moins 2 × 2 pixels.")
    h, l = pixels.shape[:2]
    k = min(1.0, 1200.0 / max(h, l))
    reduite = cv2.resize(pixels, (max(2, round(l * k)), max(2, round(h * k))),
                         interpolation=cv2.INTER_AREA) if k < 1 else pixels
    return ImageSource(chemin, pixels, _flottant(reduite), transparente)


def _flottant(a: np.ndarray) -> np.ndarray:
    """Convertit en float32 de 0 à 1."""
    return a.astype(np.float32) / 255.0 if a.dtype == np.uint8 else a.astype(np.float32, copy=False)


def _gris(a: np.ndarray) -> np.ndarray:
    """Luminance float32 de 0 à 1, calculée par blocs de lignes."""
    if a.ndim == 2:
        return _flottant(a)
    sortie = np.empty(a.shape[:2], np.float32)
    for i in range(0, a.shape[0], 1024):
        sortie[i:i + 1024] = cv2.cvtColor(_flottant(a[i:i + 1024]), cv2.COLOR_RGB2GRAY)
    return sortie


# --------------------------------------------------------------------------
# Retouches
# --------------------------------------------------------------------------
def pretraiter(pixels: np.ndarray, r: Reglages, nx: int, ny: int) -> np.ndarray:
    """Redimensionne à nx × ny points puis applique les retouches.

    Renvoie du gris (relief, lithophanie) ou du RVB (multi-couleurs), de 0 à 1.
    """
    a = pixels if r.mode == PALIERS else _gris(pixels)
    if a.ndim == 2 and r.mode == PALIERS:
        a = np.repeat(a[..., None], 3, axis=2)
    a = _flottant(a)
    h, l = a.shape[:2]
    if (l, h) != (nx, ny):
        reduit = nx <= l and ny <= h
        a = cv2.resize(a, (nx, ny), interpolation=cv2.INTER_AREA if reduit else cv2.INTER_CUBIC)
    else:
        a = a.copy()
    if r.niveaux_auto and r.mode != PALIERS:
        pas = max(1, int(math.sqrt(a.size / 250_000)))
        bas, haut = np.percentile(a[::pas, ::pas], (1, 99))
        if haut - bas > 1e-3:
            a -= np.float32(bas)
            a /= np.float32(haut - bas)
    if r.contraste != 1.0 or r.luminosite != 0.0:
        a -= 0.5
        a *= np.float32(r.contraste)
        a += np.float32(0.5 + r.luminosite)
    np.clip(a, 0.0, 1.0, out=a)
    if r.gamma != 1.0:
        np.power(a, np.float32(1.0 / r.gamma), out=a)
    if r.inverser:
        np.subtract(1.0, a, out=a)
    sigma = r.flou_mm * (nx - 1) / r.largeur      # mm -> points
    if sigma > 0.15:
        a = cv2.GaussianBlur(a, (0, 0), sigma)
    return a


# --------------------------------------------------------------------------
# Multi-couleurs : K-Means
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Palette:
    lab: np.ndarray    # n x 3, de la plus sombre à la plus claire
    rvb: np.ndarray    # n x 3, uint8


def calculer_palette(src: ImageSource, r: Reglages) -> Palette:
    """K-Means dans l'espace Lab (proche de l'œil), sur une image réduite.

    Le calcul part toujours de la même image réduite : les couleurs trouvées ne
    dépendent donc pas de la finesse du maillage.
    """
    n = len(r.couches)
    h, l = src.apercu.shape[:2]
    k = min(1.0, 256.0 / max(h, l))
    rvb = pretraiter(src.apercu, r, max(2, round(l * k)), max(2, round(h * k)))
    lab = cv2.cvtColor(rvb, cv2.COLOR_RGB2Lab).reshape(-1, 3)
    cv2.setRNGSeed(1)
    criteres = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.05)
    _, _, centres = cv2.kmeans(lab, n, None, criteres, 4, cv2.KMEANS_PP_CENTERS)
    centres = centres[np.argsort(centres[:, 0], kind="stable")].astype(np.float32)
    couleurs = cv2.cvtColor(centres[None], cv2.COLOR_Lab2RGB)[0]
    return Palette(centres, np.rint(np.clip(couleurs, 0, 1) * 255).astype(np.uint8))


def associer_bobines(palette: Palette, bobines: Sequence[Sequence[int]]) -> list[int]:
    """Donne à chaque couleur de l'image la bobine la plus ressemblante, sans doublon."""
    b = np.asarray(bobines, np.float32)[None] / 255.0
    b = cv2.cvtColor(b, cv2.COLOR_RGB2Lab)[0]
    d = np.linalg.norm(palette.lab[:, None] - b[None], axis=2)
    n = len(d)
    essais = np.array(list(itertools.permutations(range(len(b)), n)))
    return essais[d[np.arange(n), essais].sum(axis=1).argmin()].tolist()


def etages(rvb: np.ndarray, palette: Palette, r: Reglages) -> np.ndarray:
    """Étage (0 = le plus bas) de chaque point, d'après la couleur la plus proche."""
    lab = cv2.cvtColor(rvb, cv2.COLOR_RGB2Lab)
    etiquettes = np.zeros(lab.shape[:2], np.uint8)
    meilleure = np.full(lab.shape[:2], np.inf, np.float32)
    for i, centre in enumerate(palette.lab):
        ecart = lab - centre
        d = np.einsum("ijk,ijk->ij", ecart, ecart)
        mieux = d < meilleure
        etiquettes[mieux] = i
        np.minimum(meilleure, d, out=meilleure)
    table = np.zeros(len(palette.lab), np.uint8)
    for niveau, c in enumerate(r.couches):
        table[c.rang] = niveau
    resultat = table[etiquettes]
    noyau = 2 * int(round(r.nettoyage * (rvb.shape[1] - 1) / r.largeur / 2)) + 1
    noyau = min(noyau, 255, 2 * ((min(resultat.shape) - 1) // 2) + 1)
    if noyau >= 3:
        resultat = cv2.medianBlur(np.ascontiguousarray(resultat), noyau)
    return resultat


# --------------------------------------------------------------------------
# Carte de hauteurs
# --------------------------------------------------------------------------
@dataclass
class Champ:
    """Hauteurs z (ny × nx) aux coordonnées x et y croissantes, en mm."""
    x: np.ndarray
    y: np.ndarray
    z: np.ndarray


def taille_grille(taille_px: tuple[int, int], r: Reglages, pas: Optional[float] = None) -> tuple[int, int]:
    """Nombre de points de l'image en X et en Y (sans cadre ni socle)."""
    if pas is None:
        if r.natif:
            return taille_px
        pas = r.pas
    return max(2, round(r.largeur / pas) + 1), max(2, round(r.longueur / pas) + 1)


def compter(nx: int, ny: int, r: Reglages) -> tuple[int, int]:
    """Nombre de sommets et de triangles du maillage, avant allègement."""
    plus = 4 * (int(r.cadre) + int(r.finition == SOCLE))
    nx, ny = nx + plus, ny + plus
    tour = 2 * (nx + ny) - 4
    return nx * ny + tour + 1, 2 * (nx - 1) * (ny - 1) + 3 * tour


def hauteurs(a: np.ndarray, r: Reglages, palette: Optional[Palette]) -> np.ndarray:
    """Transforme l'image retouchée en épaisseurs (mm)."""
    if r.mode == LITHO:
        return r.ep_max - (r.ep_max - r.ep_min) * a
    if r.mode == PALIERS:
        return np.asarray(hauteurs_paliers(r), np.float32)[etages(a, palette, r)]
    if r.type_relief == GRAVURE:
        profondeur = min(r.relief, max(0.0, r.base - FOND_MINI_GRAVURE))
        return r.base - profondeur * (1.0 - a)
    return r.base + r.relief * a


def _entourer(c: Champ, largeur: float, hauteur: float) -> Champ:
    """Ajoute une bordure plate autour de la grille, avec une paroi droite."""
    def axe(v: np.ndarray) -> np.ndarray:
        return np.concatenate(([v[0] - largeur, v[0] - RETRAIT], v, [v[-1] + RETRAIT, v[-1] + largeur]))
    return Champ(axe(c.x), axe(c.y), np.pad(c.z, 2, constant_values=np.float32(hauteur)))


def construire_champ(pixels: np.ndarray, r: Reglages, palette: Optional[Palette],
                     nx: int, ny: int, progres: Progres = _muet) -> Champ:
    progres(0.02, "Préparation de l'image…")
    a = pretraiter(pixels, r, nx, ny)
    progres(0.18, "Calcul des hauteurs…")
    z = hauteurs(a, r, palette).astype(np.float32)
    # La première ligne de l'image est en haut : elle devient le plus grand Y.
    c = Champ(np.linspace(0.0, r.largeur, nx), np.linspace(0.0, r.longueur, ny), z[::-1])
    en_couches = r.mode == PALIERS
    if r.cadre:
        c = _entourer(c, r.cadre_largeur, caler(r.cadre_hauteur, r) if en_couches else r.cadre_hauteur)
    if r.finition == SOCLE:
        c = _entourer(c, r.socle_debord, caler(r.socle_epaisseur, r) if en_couches else r.socle_epaisseur)
    return c


# --------------------------------------------------------------------------
# Maillage
# --------------------------------------------------------------------------
@dataclass
class Maillage:
    sommets: np.ndarray   # n x 3, float32, mm
    faces: np.ndarray     # m x 3, int32, sens trigonométrique vu de l'extérieur


def mailler(c: Champ, progres: Progres = _muet) -> Maillage:
    """Ferme la carte de hauteurs en un solide étanche.

    Dessus : la grille. Côtés : un ruban vertical. Dessous : un éventail posé sur
    le tour, ce qui évite de doubler le nombre de triangles. Tous les sommets sont
    partagés : chaque arête appartient exactement à deux triangles.
    """
    ny, nx = c.z.shape
    n = nx * ny
    indices = np.arange(n, dtype=np.int64).reshape(ny, nx)
    tour = np.concatenate([indices[0, :-1], indices[:-1, -1], indices[-1, :0:-1], indices[:0:-1, 0]])
    nt = len(tour)
    entier = np.int32 if n + nt + 1 < 2 ** 31 else np.int64

    sommets = np.empty((n + nt + 1, 3), np.float32)
    sommets[:n, 0] = np.tile(c.x.astype(np.float32), ny)
    sommets[:n, 1] = np.repeat(c.y.astype(np.float32), nx)
    sommets[:n, 2] = c.z.ravel()
    sommets[n:n + nt, :2] = sommets[tour, :2]
    sommets[n:, 2] = 0.0
    sommets[-1, :2] = (c.x[0] + c.x[-1]) / 2, (c.y[0] + c.y[-1]) / 2

    nd = 2 * (nx - 1) * (ny - 1)
    faces = np.empty((nd + 3 * nt, 3), entier)
    bloc = max(1, 1_000_000 // nx)
    for j in range(0, ny - 1, bloc):
        fin = min(j + bloc, ny - 1)
        z = c.z[j:fin + 1]
        a = indices[j:fin, :-1].ravel()
        b, d = a + 1, a + nx
        e = d + 1                                   # coin opposé à a
        # Chaque case est coupée selon la diagonale la moins pentue : arêtes plus nettes.
        ae = (np.abs(z[:-1, :-1] - z[1:, 1:]) <= np.abs(z[:-1, 1:] - z[1:, :-1])).ravel()
        f = faces[2 * j * (nx - 1):2 * fin * (nx - 1)]
        f[0::2, 0], f[0::2, 1], f[0::2, 2] = a, b, np.where(ae, e, d)
        f[1::2, 0], f[1::2, 1], f[1::2, 2] = np.where(ae, a, b), e, d
        progres(0.25 + 0.3 * fin / (ny - 1), "Construction du maillage…")

    bas = np.arange(n, n + nt)
    bas_suivant, tour_suivant = np.roll(bas, -1), np.roll(tour, -1)
    cotes = faces[nd:]
    cotes[:nt] = np.stack([bas, bas_suivant, tour_suivant], 1)
    cotes[nt:2 * nt] = np.stack([bas, tour_suivant, tour], 1)
    cotes[2 * nt:] = np.stack([np.full(nt, n + nt), bas_suivant, bas], 1)
    return Maillage(sommets, faces)


def _vers_manifold(m: Maillage):
    import manifold3d
    solide = manifold3d.Manifold(manifold3d.Mesh(
        np.ascontiguousarray(m.sommets, np.float32), np.ascontiguousarray(m.faces, np.uint32)))
    if solide.status() != manifold3d.Error.NoError:
        raise RuntimeError(f"Maillage refusé par le moteur de solides : {solide.status()}")
    return solide


def _depuis_manifold(solide) -> Maillage:
    """Récupère le résultat et fusionne les sommets confondus en simple précision.

    Un STL ne contient que des positions : deux sommets de mêmes coordonnées y
    deviennent un seul point. On fait la fusion ici pour contrôler le vrai fichier.
    """
    brut = solide.to_mesh()
    v = np.array(brut.vert_properties[:, :3], np.float32) + 0.0   # -0.0 devient 0.0
    f = np.array(brut.tri_verts, np.int64)
    ordre = np.lexsort(v.T)
    nouveau = np.ones(len(v), bool)
    nouveau[1:] = (v[ordre[1:]] != v[ordre[:-1]]).any(axis=1)
    numero = np.empty(len(v), np.int64)
    numero[ordre] = np.cumsum(nouveau) - 1
    f = numero[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    return Maillage(v[ordre[nouveau]], f.astype(np.int32))


def _anneau(r: Reglages):
    """Patte arrondie et percée, placée sur le bord haut de la pièce."""
    import manifold3d
    rayon_trou = r.anneau_trou / 2
    rayon = rayon_trou + r.anneau_paroi
    bord, gauche, droite = r.longueur + r.marge, -r.marge, r.largeur + r.marge
    cx = (gauche + droite) / 2
    if droite - gauche > 2 * rayon:
        cx = gauche + rayon + r.anneau_position * (droite - gauche - 2 * rayon)
    cy = bord + rayon_trou + 1.0
    angles = np.linspace(0.0, math.pi, 65)
    arc = np.stack([cx + rayon * np.cos(angles), cy + rayon * np.sin(angles)], 1)
    pied = bord - RECOUVREMENT_ANNEAU
    contour = np.vstack([[cx + rayon, pied], arc, [cx - rayon, pied]])
    tour = np.linspace(0.0, -2 * math.pi, 96, endpoint=False)     # sens horaire = trou
    trou = np.stack([cx + rayon_trou * np.cos(tour), cy + rayon_trou * np.sin(tour)], 1)
    ep = caler(r.anneau_epaisseur, r) if r.mode == PALIERS else r.anneau_epaisseur
    return manifold3d.Manifold.extrude(manifold3d.CrossSection([contour, trou]), ep)


def est_etanche(m: Maillage) -> bool:
    """Vrai si chaque arête orientée existe une seule fois, avec son opposée."""
    n = np.int64(len(m.sommets))
    f = m.faces.astype(np.int64, copy=False)
    suivant = np.roll(f, -1, axis=1)
    aller = np.sort((f * n + suivant).ravel())
    if (aller[1:] == aller[:-1]).any():
        return False
    return bool(np.array_equal(aller, np.sort((suivant * n + f).ravel())))


def reparer(m: Maillage) -> Maillage:
    """Répare un maillage ouvert avec trimesh (filet de sécurité)."""
    import trimesh
    t = trimesh.Trimesh(m.sommets, m.faces, process=True)
    t.update_faces(t.nondegenerate_faces())
    t.update_faces(t.unique_faces())
    t.remove_unreferenced_vertices()
    trimesh.repair.fill_holes(t)
    trimesh.repair.fix_normals(t, multibody=True)
    return Maillage(np.asarray(t.vertices, np.float32), np.asarray(t.faces, np.int32))


def volume_sous(m: Maillage, plafond: float = math.inf) -> float:
    """Volume (mm3) de la matière située sous la hauteur « plafond ».

    C'est le flux de min(z, plafond) à travers la surface fermée ; le résultat est
    exact quand aucun triangle ne traverse le plafond.
    """
    total = 0.0
    for i in range(0, len(m.faces), 1_000_000):
        p = m.sommets[m.faces[i:i + 1_000_000]].astype(np.float64)
        u, v = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]
        aire = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
        total += float(np.dot(aire, np.minimum(p[:, :, 2], plafond).mean(axis=1))) / 2
    return total


def decouper_z(m: Maillage, niveaux: Sequence[float]) -> Maillage:
    """Coupe les triangles aux hauteurs données, sans ouvrir la surface.

    Sert à colorier proprement les parois : après la coupe, chaque triangle
    appartient à une seule plage de hauteur.
    """
    v, f = m.sommets, m.faces.astype(np.int64)
    for zc in niveaux:
        ecart = v[:, 2] - np.float32(zc)
        signe = np.where(np.abs(ecart) < 1e-4, 0, np.sign(ecart)).astype(np.int8)
        sf = signe[f]
        a_couper = (sf.min(axis=1) < 0) & (sf.max(axis=1) > 0)
        if not a_couper.any():
            continue
        fc, sc = f[a_couper], sf[a_couper]
        pose = (sc == 0).any(axis=1)                # un sommet déjà sur le plan
        cible = np.where(pose, 0, -sc.sum(axis=1))  # sinon : le sommet isolé
        k = (sc == cible[:, None]).argmax(axis=1)
        lignes = np.arange(len(fc))
        p, q, s = fc[lignes, k], fc[lignes, (k + 1) % 3], fc[lignes, (k + 2) % 3]
        # Arêtes coupées : (q,s) si un sommet est posé, sinon (p,q) et (p,s).
        aretes = np.concatenate([np.stack([q[pose], s[pose]], 1),
                                 np.stack([p[~pose], q[~pose]], 1),
                                 np.stack([p[~pose], s[~pose]], 1)])
        aretes.sort(axis=1)
        cles, inverse = np.unique(aretes[:, 0] * len(v) + aretes[:, 1], return_inverse=True)
        a, b = v[cles // len(v)].astype(np.float64), v[cles % len(v)].astype(np.float64)
        t = (zc - a[:, 2]) / (b[:, 2] - a[:, 2])
        points = a + t[:, None] * (b - a)
        points[:, 2] = zc
        milieu = len(v) + inverse.ravel()
        n1, n2 = int(pose.sum()), int((~pose).sum())
        m0, m1, m2 = milieu[:n1], milieu[n1:n1 + n2], milieu[n1 + n2:]
        p0, q0, s0 = p[pose], q[pose], s[pose]
        p1, q1, s1 = p[~pose], q[~pose], s[~pose]
        f = np.concatenate([f[~a_couper],
                            np.stack([p0, q0, m0], 1), np.stack([p0, m0, s0], 1),
                            np.stack([p1, m1, m2], 1), np.stack([m1, q1, s1], 1),
                            np.stack([m1, s1, m2], 1)])
        v = np.vstack([v, points.astype(np.float32)])
    return Maillage(v, f.astype(np.int32 if len(v) < 2 ** 31 else np.int64))


def etage_des_faces(m: Maillage, hauts: Sequence[float]) -> np.ndarray:
    """Étage de couleur de chaque triangle (maillage déjà découpé)."""
    z = m.sommets[:, 2][m.faces]
    milieu = (z.min(axis=1) + z.max(axis=1)) / 2
    return np.minimum(np.searchsorted(np.asarray(hauts), milieu - 1e-3), len(hauts) - 1)


# --------------------------------------------------------------------------
# Modèle complet
# --------------------------------------------------------------------------
@dataclass
class Modele:
    maillage: Maillage            # posé à plat ; l'image commence en (0, 0)
    reglages: Reglages
    dimensions: tuple[float, float, float]   # mm, pièce orientée
    volume_cm3: float
    etanche: bool
    volumes_couleurs: list[float]            # cm3 par étage (multi-couleurs)

    @property
    def poids_g(self) -> float:
        return self.volume_cm3 * DENSITE_PLA

    def sommets_orientes(self) -> np.ndarray:
        """Sommets prêts à imprimer : centrés sur le plateau, posés en Z = 0."""
        v = self.maillage.sommets
        if self.reglages.debout:             # rotation de 90° autour de X
            v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
        bas, haut = v.min(axis=0), v.max(axis=0)
        return v - np.array([(bas[0] + haut[0]) / 2, (bas[1] + haut[1]) / 2, bas[2]], np.float32)


def hors_gabarit(dimensions: Sequence[float]) -> list[str]:
    """Liste des axes qui dépassent le volume de l'AD5X."""
    noms = ("largeur (X)", "profondeur (Y)", "hauteur (Z)")
    return [f"{nom} : {d:.1f} mm" for nom, d, maxi in zip(noms, dimensions, VOLUME_AD5X) if d > maxi + 1e-3]


def ajuster_au_plateau(r: Reglages) -> tuple[float, float]:
    """Plus grandes dimensions d'image (mêmes proportions) qui tiennent dans l'AD5X."""
    dispo_x = VOLUME_AD5X[0] - 2 * r.marge
    dispo_y = VOLUME_AD5X[1] - 2 * r.marge - r.saillie_anneau
    k = min(dispo_x / r.largeur, dispo_y / r.longueur)
    if k <= 0:
        raise ValueError("Le cadre ou le socle est trop large pour le plateau de 220 mm.")
    return math.floor(r.largeur * k * 10 + 1e-6) / 10, math.floor(r.longueur * k * 10 + 1e-6) / 10


def verifier_reglages(r: Reglages) -> None:
    """Refuse les réglages qui ne donneraient pas un solide."""
    if min(r.largeur, r.longueur) <= 0 or (not r.natif and r.pas <= 0):
        raise ValueError("La largeur, la longueur et la finesse doivent être positives.")
    if r.mode == LITHO and not 0 < r.ep_min <= r.ep_max:
        raise ValueError("Lithophanie : l'épaisseur des blancs doit être inférieure à celle des noirs.")
    if r.mode == RELIEF and r.base <= 0:
        raise ValueError("L'épaisseur de la base doit être positive.")
    if r.mode == PALIERS:
        if not 2 <= len(r.couches) <= NB_BOBINES:
            raise ValueError("Le mode multi-couleurs utilise 2 à 4 couleurs.")
        if sorted(c.rang for c in r.couches) != list(range(len(r.couches))):
            raise ValueError("Chaque couleur de l'image doit apparaître une seule fois.")


def generer(src: ImageSource, r: Reglages, palette: Optional[Palette] = None,
            pas: Optional[float] = None, apercu: bool = False, progres: Progres = _muet) -> Modele:
    """Construit le modèle 3D. « pas » remplace la finesse réglée (aperçu rapide)."""
    verifier_reglages(r)
    if r.mode == PALIERS:
        r = replace(r, debout=False)        # les couleurs sont empilées en Z
        palette = palette or calculer_palette(src, r)
    nx, ny = taille_grille(src.taille, r, pas)
    champ = construire_champ(src.apercu if apercu else src.pixels, r, palette, nx, ny, progres)
    m = mailler(champ, progres)
    del champ
    if r.mode == PALIERS or r.finition == ANNEAU:
        solide = _vers_manifold(m)
        if r.mode == PALIERS:
            progres(0.58, "Allègement des zones plates…")
            solide = solide.simplify(0.002)
        if r.finition == ANNEAU:
            progres(0.68, "Ajout de l'anneau…")
            solide = solide + _anneau(r)
        m = _depuis_manifold(solide)
    progres(0.78, "Contrôle de l'étanchéité…")
    etanche = est_etanche(m)
    if not etanche:
        progres(0.84, "Réparation du maillage…")
        m = reparer(m)
        etanche = est_etanche(m)
    progres(0.9, "Mesures…")
    volumes: list[float] = []
    if r.mode == PALIERS:
        hauts = hauteurs_paliers(r)
        coupe = decouper_z(m, hauts[:-1])
        cumul = [0.0] + [volume_sous(coupe, z) for z in hauts[:-1]] + [volume_sous(coupe)]
        volumes = [(b - a) / 1000 for a, b in zip(cumul, cumul[1:])]
    etendue = np.ptp(m.sommets.astype(np.float64), axis=0)
    dims = (etendue[0], etendue[2], etendue[1]) if r.debout else tuple(etendue)
    progres(1.0, "Modèle prêt")
    return Modele(m, r, tuple(float(d) for d in dims), volume_sous(m) / 1000, etanche, volumes)


# --------------------------------------------------------------------------
# Couleurs (aperçu et OBJ)
# --------------------------------------------------------------------------
NOMS_COULEURS = {
    "noir": (20, 20, 22), "blanc": (245, 245, 245), "gris": (128, 128, 128), "gris clair": (200, 200, 200),
    "rouge": (215, 35, 35), "orange": (245, 130, 30), "jaune": (250, 215, 40), "vert": (40, 165, 70),
    "vert clair": (150, 215, 110), "bleu": (30, 85, 205), "bleu ciel": (110, 185, 240),
    "violet": (120, 60, 170), "rose": (245, 130, 175), "marron": (115, 70, 40), "beige": (225, 200, 165)}


def nom_couleur(rvb: Sequence[int]) -> str:
    """Nom français le plus proche."""
    table = np.array(list(NOMS_COULEURS.values()), np.float32)[None] / 255
    table = cv2.cvtColor(table, cv2.COLOR_RGB2Lab)[0]
    lab = cv2.cvtColor(np.array([[rvb]], np.float32) / 255, cv2.COLOR_RGB2Lab)[0, 0]
    return list(NOMS_COULEURS)[int(np.linalg.norm(table - lab, axis=1).argmin())]


def couleurs_image(src: ImageSource, modele: Modele) -> np.ndarray:
    """Couleur d'origine de l'image à chaque sommet ; gris clair hors de l'image."""
    r, v = modele.reglages, modele.maillage.sommets
    l, h = src.taille
    u, w = v[:, 0] / r.largeur, 1.0 - v[:, 1] / r.longueur
    dedans = (u > -1e-5) & (u < 1 + 1e-5) & (w > -1e-5) & (w < 1 + 1e-5)
    i = np.clip(np.rint(u * (l - 1)), 0, l - 1).astype(np.int64)
    j = np.clip(np.rint(w * (h - 1)), 0, h - 1).astype(np.int64)
    c = src.pixels[j, i]
    if c.dtype != np.uint8:
        c = np.rint(c * 255).astype(np.uint8)
    if c.ndim == 1:
        c = np.repeat(c[:, None], 3, axis=1)
    return np.where(dedans[:, None], c, np.uint8(205))


def image_apres(src: ImageSource, r: Reglages, palette: Optional[Palette],
                bobines: Sequence[Sequence[int]], cote: int = 900) -> np.ndarray:
    """Aperçu 2D après traitement (RVB uint8), aux proportions de la pièce."""
    k = min(cote, max(src.apercu.shape[:2])) / max(r.largeur, r.longueur)
    nx, ny = max(2, round(r.largeur * k)), max(2, round(r.longueur * k))
    a = pretraiter(src.apercu, r, nx, ny)
    if r.mode == PALIERS:
        table = np.array([bobines[c.bobine] for c in r.couches], np.uint8)
        return table[etages(a, palette, r)]
    return np.repeat(np.rint(np.clip(a, 0, 1) * 255).astype(np.uint8)[..., None], 3, axis=2)


# --------------------------------------------------------------------------
# Exports
# --------------------------------------------------------------------------
class _Ecriture:
    """Écrit dans un fichier temporaire, mis en place seulement si tout s'est bien passé."""

    def __init__(self, chemin: Path, mode: str = "wb"):
        self.final, self.temp = chemin, chemin.with_name(chemin.name + ".partiel")
        texte = "b" not in mode
        self.f = open(self.temp, mode, encoding="utf-8" if texte else None, newline="\n" if texte else None)

    def __enter__(self):
        return self.f

    def __exit__(self, genre, _valeur, _trace):
        self.f.close()
        if genre is None:
            os.replace(self.temp, self.final)
        else:
            self.temp.unlink(missing_ok=True)
        return False


def exporter_stl(modele: Modele, chemin: str | os.PathLike, progres: Progres = _muet) -> Path:
    """STL binaire, écrit par blocs (pas de copie complète en mémoire)."""
    chemin = Path(chemin)
    v, f = modele.sommets_orientes(), modele.maillage.faces
    type_face = np.dtype([("normale", "<f4", 3), ("points", "<f4", (3, 3)), ("attribut", "<u2")])
    with _Ecriture(chemin) as sortie:
        # L'en-tête ne doit pas commencer par « solid » (réservé au STL texte).
        sortie.write(f"{NOM_APPLI} - STL binaire - mm".encode("ascii").ljust(80, b" "))
        sortie.write(np.uint32(len(f)).tobytes())
        for i in range(0, len(f), 500_000):
            p = v[f[i:i + 500_000]]
            n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
            norme = np.linalg.norm(n, axis=1, keepdims=True)
            bloc = np.zeros(len(p), type_face)
            bloc["normale"] = np.divide(n, norme, out=np.zeros_like(n), where=norme > 0)
            bloc["points"] = p
            sortie.write(bloc.tobytes())
            progres(min(1.0, (i + len(p)) / len(f)), "Écriture du STL…")
    return chemin


def _lignes(sortie, modele_ligne: str, valeurs: np.ndarray, progres: Progres, debut: float, fin: float) -> None:
    """Écrit un tableau en texte, par gros blocs formatés d'un seul coup."""
    for i in range(0, len(valeurs), 100_000):
        bloc = valeurs[i:i + 100_000]
        sortie.write((modele_ligne * len(bloc)) % tuple(bloc.ravel().tolist()))
        progres(debut + (fin - debut) * (i + len(bloc)) / len(valeurs), "Écriture de l'OBJ…")


def exporter_obj(modele: Modele, chemin: str | os.PathLike, couleurs: bool = False,
                 src: Optional[ImageSource] = None, bobines: Sequence[Sequence[int]] = (),
                 progres: Progres = _muet) -> list[Path]:
    """OBJ, avec couleurs en option.

    Multi-couleurs : un matériau par bobine (fichier .mtl à côté).
    Relief et lithophanie : la couleur de l'image est portée par les sommets.
    """
    chemin = Path(chemin)
    r, fichiers = modele.reglages, [chemin]
    etage = teintes = None
    if couleurs and r.mode == PALIERS:
        hauts = hauteurs_paliers(r)
        coupe = decouper_z(modele.maillage, hauts[:-1])
        modele = replace(modele, maillage=coupe)
        etage = etage_des_faces(coupe, hauts)
    elif couleurs and src is not None:
        teintes = couleurs_image(src, modele) / 255.0
    v, f = modele.sommets_orientes().astype(np.float64), modele.maillage.faces + 1
    nom_mtl = chemin.with_suffix(".mtl")
    with _Ecriture(chemin, "w") as sortie:
        sortie.write(f"# {NOM_APPLI} - unites : mm\n")
        if etage is not None:
            sortie.write(f"mtllib {nom_mtl.name}\n")
        sortie.write("o modele\n")
        if teintes is None:
            _lignes(sortie, "v %.5f %.5f %.5f\n", v, progres, 0.0, 0.5)
        else:
            _lignes(sortie, "v %.5f %.5f %.5f %.3f %.3f %.3f\n", np.hstack([v, teintes]), progres, 0.0, 0.5)
        if etage is None:
            _lignes(sortie, "f %d %d %d\n", f, progres, 0.5, 1.0)
        else:
            n = len(r.couches)
            for k, c in enumerate(r.couches):
                sortie.write(f"usemtl etage{k + 1}_bobine{c.bobine + 1}\n")
                _lignes(sortie, "f %d %d %d\n", f[etage == k], progres, 0.5 + 0.5 * k / n, 0.5 + 0.5 * (k + 1) / n)
    if etage is not None:
        with _Ecriture(nom_mtl, "w") as sortie:
            for k, c in enumerate(r.couches):
                rvb = " ".join(f"{x / 255:.4f}" for x in bobines[c.bobine])
                sortie.write(f"newmtl etage{k + 1}_bobine{c.bobine + 1}\nKd {rvb}\nKa 0 0 0\nKs 0 0 0\nd 1\n\n")
        fichiers.append(nom_mtl)
    return fichiers


def plan_couleurs(r: Reglages) -> list[dict]:
    """Plages Z et numéros de couche de chaque étage, du bas vers le haut."""
    plan, z = [], 0.0
    for c, haut in zip(r.couches, hauteurs_paliers(r)):
        def numero(h: float) -> int:          # couche dont le dessus est à la hauteur h
            return round((h - r.premiere_couche) / r.hauteur_couche) + 1
        premiere = 1 if z == 0 else numero(z) + 1
        affiche = r.premiere_couche if z == 0 else z + r.hauteur_couche
        plan.append(dict(couche=c, z_debut=z, z_fin=haut, premiere=premiere,
                         derniere=numero(haut), z_affiche=round(affiche, 4)))
        z = haut
    return plan


def texte_instructions(modele: Modele, bobines: Sequence[Sequence[int]], nom: str) -> str:
    """Fiche d'impression, avec les hauteurs exactes des changements de filament."""
    r = modele.reglages
    titres = {RELIEF: "Gravure" if r.type_relief == GRAVURE else "Bas-relief",
              LITHO: "Lithophanie", PALIERS: "Multi-couleurs par paliers (IFS)"}
    x, y, z = modele.dimensions
    t = [f"{NOM_APPLI} - fiche d'impression", "=" * 60, "",
         f"Modèle        : {nom}", f"Mode          : {titres[r.mode]}",
         f"Dimensions    : {x:.2f} x {y:.2f} x {z:.2f} mm (X x Y x Z)",
         f"Volume        : {modele.volume_cm3:.2f} cm3",
         f"Poids de PLA  : {modele.poids_g:.1f} g si la pièce est pleine (remplissage 100 %, sans la purge)"]
    trop = hors_gabarit(modele.dimensions)
    if trop:
        t += ["", "!! ATTENTION : la pièce dépasse le volume de l'AD5X (220 x 220 x 220 mm) : " + ", ".join(trop)]
    t += ["", "Réglages conseillés dans Orca-Flashforge", "-" * 60]
    if r.mode == PALIERS:
        plan = plan_couleurs(r)
        t += [f"- Hauteur de la première couche : {r.premiere_couche:.2f} mm  (à respecter exactement)",
              f"- Hauteur de couche             : {r.hauteur_couche:.2f} mm  (à respecter exactement)",
              "- Hauteur de couche variable    : désactivée",
              "- Remplissage                   : 100 %",
              "- Poser la pièce à plat, sans support.",
              "", "Couleurs, du bas vers le haut", "-" * 60]
        for k, p in enumerate(plan):
            b = p["couche"].bobine
            rvb = tuple(int(c) for c in bobines[b])
            t.append(f"Étage {k + 1} : bobine {b + 1} ({nom_couleur(rvb)}, #{rvb[0]:02X}{rvb[1]:02X}{rvb[2]:02X})")
            t.append(f"          Z de {p['z_debut']:.2f} à {p['z_fin']:.2f} mm, couches {p['premiere']} à "
                     f"{p['derniere']}, environ {modele.volumes_couleurs[k] * DENSITE_PLA:.1f} g")
        t += ["", "Changements de filament", "-" * 60,
              f"Départ : bobine {plan[0]['couche'].bobine + 1} (à choisir comme filament de l'objet)."]
        nombre = 0
        for avant, p in zip(plan, plan[1:]):
            b = p["couche"].bobine + 1
            if b == avant["couche"].bobine + 1:
                t.append(f"Z = {p['z_debut']:.2f} mm : rien à faire, on reste sur la bobine {b}.")
                continue
            nombre += 1
            t.append(f"{nombre}) Z = {p['z_debut']:.2f} mm : passer à la bobine {b}.")
            t.append(f"   Dans l'aperçu, choisir la couche {p['premiere']} (Z affiché : {p['z_affiche']:.2f} mm).")
        t += ["", f"Nombre de changements : {nombre}", "", "Comment faire dans le slicer", "-" * 60,
              "1. Importer le STL et choisir la bobine de départ pour l'objet.",
              "2. Découper (« Trancher »), puis ouvrir l'aperçu.",
              "3. Amener le curseur vertical des couches sur la couche indiquée.",
              "4. Clic droit sur le « + » du curseur, « Changer de filament », choisir la bobine.",
              "5. Refaire pour chaque changement, puis découper à nouveau."]
    elif r.mode == LITHO:
        t += [f"- Épaisseur : {r.ep_min:.2f} mm pour les blancs, {r.ep_max:.2f} mm pour les noirs.",
              "- Filament blanc ou très clair, remplissage 100 %.",
              "- Hauteur de couche : 0.12 mm.",
              "- Pièce debout : ajouter une bordure (brim) de 5 mm." if r.debout else
              "- Plus de détails si la pièce est imprimée debout (case « Pièce debout »)."]
    else:
        t += ["- Hauteur de couche : 0.12 à 0.20 mm.", "- Remplissage : 15 à 20 %, 4 couches pleines dessus.",
              "- Pièce debout : ajouter une bordure (brim) de 5 mm." if r.debout else
              "- Poser la pièce à plat, sans support."]
    return "\n".join(t) + "\n"


def exporter_txt(modele: Modele, chemin: str | os.PathLike, bobines: Sequence[Sequence[int]]) -> Path:
    chemin = Path(chemin)
    # « utf-8-sig » : les accents s'affichent bien dans le Bloc-notes de Windows.
    chemin.write_text(texte_instructions(modele, bobines, chemin.stem), encoding="utf-8-sig")
    return chemin
