"""Tests du moteur : python -m pytest tests

Les fichiers exportés sont relus avec trimesh, indépendamment du code de l'application.
"""
import sys
from dataclasses import replace
from pathlib import Path

import numpy as np
import pytest
import trimesh
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import moteur as m  # noqa: E402

BOBINES = [(30, 85, 205), (40, 165, 70), (215, 35, 35), (20, 20, 22)]


def photo(l=320, h=240):
    """Image de synthèse : dégradés, disques colorés et bruit."""
    y, x = np.mgrid[0:h, 0:l].astype(np.float32)
    a = np.stack([x / l, y / h, (np.sin(x / 9) * np.cos(y / 11) + 1) / 2], -1) * 255
    a[(x - l * .3) ** 2 + (y - h * .4) ** 2 < (h * .2) ** 2] = (240, 30, 30)
    a[(x - l * .7) ** 2 + (y - h * .6) ** 2 < (h * .25) ** 2] = (20, 20, 25)
    a += np.random.default_rng(0).normal(0, 12, a.shape)
    return np.clip(a, 0, 255).astype(np.uint8)


@pytest.fixture(scope="module")
def src(tmp_path_factory):
    p = tmp_path_factory.mktemp("img") / "été photo.png"      # accent et espace
    Image.fromarray(photo()).save(p)
    return m.charger_image(p)


def relire(modele, dossier):
    """Exporte en STL et vérifie le fichier tel qu'un slicer le lira."""
    p = m.exporter_stl(modele, dossier / "pièce.stl")
    assert p.stat().st_size == 84 + 50 * len(modele.maillage.faces)
    assert not p.read_bytes()[:5] == b"solid"
    assert [f.name for f in dossier.glob("*.partiel")] == []
    t = trimesh.load_mesh(p)
    assert t.is_watertight and t.is_winding_consistent and t.is_volume
    assert t.body_count == 1
    assert t.volume / 1000 == pytest.approx(modele.volume_cm3, rel=2e-4)
    assert np.allclose(t.extents, modele.dimensions, atol=2e-3)
    assert abs(t.bounds[0][2]) < 1e-5 and np.allclose(t.bounds[0][:2], -t.bounds[1][:2], atol=1e-3)
    return t


PALIERS = m.Reglages(mode=m.PALIERS, pas=0.4)
CAS = {
    "relief": m.Reglages(pas=0.4),
    "gravure": m.Reglages(pas=0.4, type_relief=m.GRAVURE, base=3, relief=1.5),
    "litho_cadre": m.Reglages(mode=m.LITHO, pas=0.4, cadre=True),
    "litho_debout_anneau": m.Reglages(mode=m.LITHO, pas=0.4, debout=True, finition=m.ANNEAU),
    "relief_cadre_socle": m.Reglages(pas=0.4, cadre=True, finition=m.SOCLE),
    "relief_cadre_anneau": m.Reglages(pas=0.4, cadre=True, finition=m.ANNEAU, anneau_position=0),
    "paliers4": PALIERS,
    "paliers2_cadre_anneau": replace(PALIERS, couches=PALIERS.couches[:2], cadre=True, finition=m.ANNEAU),
    "paliers3_socle": replace(PALIERS, couches=PALIERS.couches[:3], finition=m.SOCLE),
    "porte_cles": replace(PALIERS, largeur=40, longueur=30, pas=0.15, finition=m.ANNEAU, anneau_position=1),
}


@pytest.mark.parametrize("nom", CAS)
def test_stl_etanche_et_cotes(nom, src, tmp_path):
    r = CAS[nom]
    modele = m.generer(src, r)
    assert modele.etanche
    relire(modele, tmp_path)
    x, y = r.largeur + 2 * r.marge, r.longueur + 2 * r.marge + r.saillie_anneau
    attendu = (x, y) if not r.debout else (x, None)
    assert modele.dimensions[0] == pytest.approx(attendu[0], abs=1e-3)
    assert modele.dimensions[2 if r.debout else 1] == pytest.approx(y, abs=2e-3)


def test_lithophanie_calibree(tmp_path):
    """Blanc = 0,8 mm et noir = 3,2 mm exactement, sans miroir."""
    a = np.full((60, 80), 255, np.uint8)
    a[:30, :40] = 0                                # noir en haut à gauche
    Image.fromarray(a).save(tmp_path / "a.png")
    r = m.Reglages(mode=m.LITHO, natif=True, flou_mm=0, niveaux_auto=False, largeur=80, longueur=60)
    v = m.generer(m.charger_image(tmp_path / "a.png"), r).maillage.sommets
    haut = v[v[:, 2] > 0]
    assert haut[:, 2].min() == pytest.approx(0.8, abs=1e-6) and haut[:, 2].max() == pytest.approx(3.2, abs=1e-6)
    noirs = haut[haut[:, 2] > 3]
    assert noirs[:, 0].max() < 41 and noirs[:, 1].min() > 29


def test_gravure_garde_un_fond(src):
    v = m.generer(src, m.Reglages(pas=0.5, type_relief=m.GRAVURE, base=1.0, relief=5)).maillage.sommets
    assert v[v[:, 2] > 0][:, 2].min() >= 0.4 - 1e-5 and v[:, 2].max() <= 1.0 + 1e-6


def test_paliers_cales_sur_les_couches(src):
    r = replace(PALIERS, premiere_couche=0.25, hauteur_couche=0.2,
                couches=(m.Couche(0, 3, .8), m.Couche(1, 0, .4), m.Couche(2, 2, .05)))
    hauts = m.hauteurs_paliers(r)
    assert hauts == [0.85, 1.25, 1.45]             # 0,05 mm devient une couche entière
    modele = m.generer(src, r)
    z = np.unique(np.round(modele.maillage.sommets[:, 2], 4))
    assert np.allclose(z, [0] + hauts, atol=1e-4)
    assert sum(modele.volumes_couleurs) == pytest.approx(modele.volume_cm3, rel=1e-6)
    plan = m.plan_couleurs(r)
    assert [(p["premiere"], p["derniere"], p["z_affiche"]) for p in plan] == [(1, 4, .25), (5, 6, 1.05), (7, 7, 1.45)]
    texte = m.texte_instructions(modele, BOBINES, "essai")
    assert "1) Z = 0.85 mm : passer à la bobine 1." in texte and "couche 5 (Z affiché : 1.05 mm)" in texte
    assert "2) Z = 1.25 mm : passer à la bobine 3." in texte and "Nombre de changements : 2" in texte


def test_meme_bobine_deux_fois(src):
    r = replace(PALIERS, couches=(m.Couche(0, 1, .8), m.Couche(1, 1, .6)))
    assert "rien à faire" in m.texte_instructions(m.generer(src, r), BOBINES, "x")


def test_couleurs_retrouvees(tmp_path):
    """Quatre aplats : K-Means retrouve les couleurs et les bonnes bobines."""
    a = np.zeros((80, 80, 3), np.uint8)
    a[:40, :40], a[:40, 40:], a[40:, :40], a[40:, 40:] = BOBINES
    Image.fromarray(a).save(tmp_path / "a.png")
    s, r = m.charger_image(tmp_path / "a.png"), replace(PALIERS, largeur=80, longueur=80, flou_mm=0)
    p = m.calculer_palette(s, r)
    bob = m.associer_bobines(p, BOBINES)
    assert sorted(bob) == [0, 1, 2, 3]
    assert all(np.abs(p.rvb[i].astype(int) - BOBINES[b]).max() <= 2 for i, b in enumerate(bob))
    r = replace(r, couches=tuple(m.Couche(i, b, .6) for i, b in enumerate(bob)))
    vue = m.image_apres(s, r, p, BOBINES)
    assert tuple(vue[5, 5]) == BOBINES[0] and tuple(vue[-5, -5]) == BOBINES[3]


def test_image_unie_et_moins_de_couleurs_que_demande(tmp_path):
    for nom, a in {"uni": np.full((50, 50, 3), 90, np.uint8),
                   "nb": np.where(np.arange(50)[:, None] < 25, 0, 255).astype(np.uint8) * np.ones((1, 50), np.uint8)}.items():
        Image.fromarray(a).save(tmp_path / f"{nom}.png")
        s = m.charger_image(tmp_path / f"{nom}.png")
        for r in (replace(PALIERS, largeur=50, longueur=50), m.Reglages(largeur=50, longueur=50)):
            assert m.generer(s, r).etanche


def test_obj_couleurs_paliers(src, tmp_path):
    r = CAS["paliers2_cadre_anneau"]
    modele = m.generer(src, r)
    obj, mtl = m.exporter_obj(modele, tmp_path / "a.obj", couleurs=True, bobines=BOBINES)
    t = trimesh.load(obj, force="mesh", process=True, skip_materials=True)
    t.merge_vertices(merge_tex=True, merge_norm=True)
    assert t.is_watertight and t.volume / 1000 == pytest.approx(modele.volume_cm3, rel=1e-4)
    assert mtl.read_text(encoding="utf-8").count("newmtl") == 2 and obj.read_text().count("usemtl") == 2
    hauts = m.hauteurs_paliers(r)
    coupe = m.decouper_z(modele.maillage, hauts[:-1])
    assert m.est_etanche(coupe)
    z = coupe.sommets[:, 2][coupe.faces]
    etage = m.etage_des_faces(coupe, hauts)
    assert z[etage == 0].max() <= hauts[0] + 1e-4 and z[etage == 1].min() >= hauts[0] - 1e-4


def test_obj_couleurs_image(src, tmp_path):
    modele = m.generer(src, m.Reglages(pas=1.0, cadre=True))
    obj, = m.exporter_obj(modele, tmp_path / "a.obj", couleurs=True, src=src)
    assert len(next(x for x in obj.read_text().splitlines() if x.startswith("v ")).split()) == 7
    assert trimesh.load_mesh(obj, process=False).is_watertight
    obj, = m.exporter_obj(modele, tmp_path / "b.obj")
    assert trimesh.load_mesh(obj, process=False).is_watertight


def test_compte_de_triangles(src):
    for r in (CAS["relief"], CAS["relief_cadre_socle"], replace(CAS["litho_cadre"], natif=True)):
        modele = m.generer(src, r)
        assert m.compter(*m.taille_grille(src.taille, r), r) == (len(modele.maillage.sommets), len(modele.maillage.faces))


@pytest.mark.parametrize("ext", ["jpg", "png", "webp", "tiff", "bmp"])
def test_formats(ext, tmp_path):
    Image.fromarray(photo(64, 48)).save(tmp_path / f"a.{ext}")
    s = m.charger_image(tmp_path / f"a.{ext}")
    assert s.taille == (64, 48) and s.pixels.shape == (48, 64, 3)


def test_images_speciales(tmp_path):
    import cv2
    rampe = np.tile(np.linspace(0, 65535, 300).astype(np.uint16), (20, 1))
    Image.fromarray(rampe).save(tmp_path / "g16.png")
    s = m.charger_image(tmp_path / "g16.png")
    assert s.pixels.dtype == np.float32 and len(np.unique(s.pixels)) == 300    # 16 bits conservés
    cv2.imwrite(str(tmp_path / "c16.tiff"), np.dstack([rampe * 0, rampe * 0, rampe]))
    s = m.charger_image(tmp_path / "c16.tiff")
    assert s.pixels[0, -1, 0] in (1.0, 255) and s.pixels[0, -1, 2] == 0
    Image.new("RGBA", (10, 10), (255, 0, 0, 0)).save(tmp_path / "t.png")
    assert m.charger_image(tmp_path / "t.png").pixels.min() == 255
    assert m.charger_image(tmp_path / "t.png", fond_blanc=False).pixels.max() == 0
    Image.new("CMYK", (10, 10)).save(tmp_path / "c.jpg")
    assert m.charger_image(tmp_path / "c.jpg").pixels.shape == (10, 10, 3)
    exif = Image.Exif()
    exif[0x0112] = 6
    Image.new("RGB", (30, 20)).save(tmp_path / "e.jpg", exif=exif)
    assert m.charger_image(tmp_path / "e.jpg").taille == (20, 30)
    (tmp_path / "faux.png").write_text("rien")
    for mauvais in ("faux.png", "absent.png"):
        with pytest.raises(ValueError):
            m.charger_image(tmp_path / mauvais)


def test_gabarit_ad5x():
    assert m.hors_gabarit((220, 220, 220)) == []
    assert len(m.hors_gabarit((220.1, 100, 230))) == 2
    for r in (m.Reglages(largeur=500, longueur=100, cadre=True, finition=m.SOCLE),
              m.Reglages(largeur=100, longueur=500, finition=m.ANNEAU)):
        l, h = m.ajuster_au_plateau(r)
        r2 = replace(r, largeur=l, longueur=h)
        assert max(l + 2 * r2.marge, h + 2 * r2.marge + r2.saillie_anneau) <= 220
        assert max(l + 2 * r2.marge, h + 2 * r2.marge + r2.saillie_anneau) > 219.8


def test_reparation():
    cube = trimesh.creation.box((10, 10, 10))
    ouvert = m.Maillage(np.float32(cube.vertices), np.int32(cube.faces[1:]))
    assert not m.est_etanche(ouvert)
    repare = m.reparer(ouvert)
    assert m.est_etanche(repare) and m.volume_sous(repare) == pytest.approx(1000, rel=1e-5)


def test_annulation_ne_laisse_pas_de_fichier(src, tmp_path):
    def stop(*_):
        raise m.Annulation
    modele = m.generer(src, m.Reglages(pas=1))
    with pytest.raises(m.Annulation):
        m.exporter_stl(modele, tmp_path / "a.stl", stop)
    assert list(tmp_path.iterdir()) == []


@pytest.mark.parametrize("r", [m.Reglages(largeur=0), m.Reglages(mode=m.LITHO, ep_min=3, ep_max=1),
                               m.Reglages(pas=0), replace(PALIERS, couches=PALIERS.couches[:1])])
def test_reglages_refuses(r, src):
    with pytest.raises(ValueError):
        m.generer(src, r)
