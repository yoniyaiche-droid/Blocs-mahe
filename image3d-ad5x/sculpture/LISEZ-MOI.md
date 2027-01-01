# Sculpture par IA (TripoSG) à partir de photos de face, de dos et de côté

Scripts d'atelier, lancés à la main dans une session (ils ne font pas partie de l'application). Aucune photo ici.

1. Détourer les deux photos (RGBA), éclaircir si elles sont sombres.
2. `motifs.py` : repère les motifs clairs et colorés ; trier à la main les reflets, puis les effacer de la photo.
3. `sculpter.py NOM 30 2048 7 42` : TripoSG, environ 5 min sur 4 cœurs ; `decoder.py NOM_30_2048.pt NOM.stl 320`.
   Poids officiels `VAST-AI/TripoSG` (licence MIT, environ 7,5 Go) dans `poids/triposg`.
4. `caler.py NOM.stl PHOTO AZIMUT` : trouve la caméra qui superpose la sculpture à chaque photo (0 devant, 3.1416 dos).
5. `detail.py` : relief fin (mailles, lacets, coutures) lu dans la lumière des photos.
6. `base.py HAUTEUR MAILLE x` : fusionne deux sculptures (tête de l'une, habits de l'autre).
7. `recaler.py` : déforme doucement la pièce pour suivre les contours des trois photos (face, dos, côté).
8. `dessiner.py` : motifs du côté posés par leurs quatre pointes, quand la photo est trop compressée.
9. `habiller.py PREFIXE 1` (2 : essai rapide) : motifs de chaque vue sans doublon, couleurs, pièces étanches.
   Les hauteurs, points et zones écrits dans `base.py`, `dessiner.py` et `habiller.py` sont ceux d'UNE figurine.

Appris en route : effacer les motifs AVANT la sculpture (sinon l'IA les prend pour des bosses), n'effacer que les vrais
motifs (un nettoyage trop large abîme les mains), 2048 jetons plutôt que 1024, et mélanger deux essais si besoin.
Une photo de côté change tout : profil de 90 % à 98 % de recouvrement, et plus de motifs étirés sur les flancs.
