# Sculpture par IA (TripoSG) à partir d'une photo de face et d'une photo de dos

Scripts d'atelier, lancés à la main dans une session (ils ne font pas partie de l'application). Aucune photo ici.

1. Détourer les deux photos (RGBA), éclaircir si elles sont sombres.
2. `motifs.py` : repère les motifs clairs et colorés ; trier à la main les reflets, puis les effacer de la photo.
3. `sculpter.py NOM 30 2048 7 42` : TripoSG, environ 5 min sur 4 cœurs ; `decoder.py NOM_30_2048.pt NOM.stl 320`.
   Poids officiels `VAST-AI/TripoSG` (licence MIT, environ 7,5 Go) dans `poids/triposg`.
4. `caler.py NOM.stl PHOTO AZIMUT` : trouve la caméra qui superpose la sculpture à chaque photo (0 devant, 3.1416 dos).
5. `detail.py` puis `fin.py HAUTEUR MAILLE PREFIXE c` : motifs et détails en relief, pieds plats, pièces par couleur.
   Les hauteurs (col, poignets, visage) écrites dans `fin.py` sont celles d'UNE figurine : à remesurer pour une autre.

Appris en route : effacer les motifs AVANT la sculpture (sinon l'IA les prend pour des bosses), n'effacer que les vrais
motifs (un nettoyage trop large abîme les mains), 2048 jetons plutôt que 1024, et mélanger deux essais si besoin.
