# Image3D AD5X

Transforme une image (JPG, PNG, WebP, TIFF, BMP) en modèle 3D pour la Flashforge AD5X.

## Sur téléphone

Le dossier `telephone/` contient la même application en page web, avec en plus deux modes :

- **Sculpture IA** : une photo (et, en option, le dos et les côtés) devient un vrai modèle 3D complet. Le sujet est détouré
  sur le téléphone, puis envoyé à un serveur public et gratuit qui le sculpte : TRELLIS.2 à partir de la photo de face (le plus
  fin, en couleurs), en secours TRELLIS (licence MIT, en couleurs), puis TripoSG (sans couleurs). Le téléphone déforme ensuite
  doucement le modèle pour que ses contours soient ceux des photos (`telephone/contours.js`, pourcentage affiché : la face donne
  la largeur et la hauteur, le meilleur côté la profondeur), pose sur lui les couleurs des photos
  (`telephone/details.js`), regarde le résultat de neuf côtés et grave dans la pièce les motifs qu'il y voit
  (`telephone/motifs.js`, curseur « Relief des motifs » ; marche aussi pour un GLB ouvert, sans photo), puis en fait une pièce fermée, à la bonne taille, avec socle, en 1 à 4 couleurs
  (un STL par bobine). Les modèles d'IA sont des peaux creuses, souvent doubles et parfois trouées : seule la couche du dessus est gardée, et un
  trou de quelques millimètres est refermé en suivant la courbe autour (`telephone/sculpture.js`, `membrane`). Une ouverture plus large reste ouverte, comme
  celle d'un vase. Calcul gratuit par jour : 2 min sans compte, 5 min avec la clé d'un compte Hugging Face gratuit.
  La clé ne va que chez Hugging Face : les serveurs de sculpture ne reçoivent qu'un laissez-passer d'un jour.
  Les modèles restent dans « Modèles », sur le téléphone ; on peut aussi y ouvrir un fichier GLB ou STL.
  Trois vues : « Imprimé » (la pièce telle qu'elle sortira de l'imprimante, affichée en premier), « Couleurs » (couleurs de l'IA
  et des photos, pour comparer) et « Photo ». Chaque photo est recalée par ses contours et ses teintes avant d'être posée ;
  un creux étroit, comme l'entrejambe, n'entraîne plus les parties voisines (`glisser` dans `telephone/contours.js`).
  Sur un objet presque tout noir à petits motifs en couleur, le bleu compte comme clair et les reflets ne sont pas gravés (`regarder`).
  Un modèle rangé sans les détails de la photo propose « Ajouter ta photo de face » : forme, couleurs et motifs sont repris sans nouveau calcul en ligne.
- **Figurine simple** : le sujet de la photo est découpé, gonflé en volume et posé sur un socle. Tout est calculé sur le
  téléphone, la photo n'en sort pas.

Pour la refabriquer :
```
npm i three@0.128.0 manifold-3d@4.0.0 @fontsource-variable/hanken-grotesk@5.2.8 onnxruntime-web@1.30.0 esbuild@0.28.2
python3 telephone/construire.py DOSSIER_NPM DOSSIER_SORTIE
```
La sortie contient `index.html` et `ia/`. Ces trois fichiers (30 Mo) servent au détourage et au volume de la figurine :
U²-Net p (sujet) et Depth Anything V2 Small (profondeur), tous deux sous licence Apache 2.0. Sans eux, la page marche
quand même, avec un détourage par les couleurs (bon surtout sur un fond uni) et un volume plus simple.

Le moteur (`telephone/moteur.js`) suit `moteur.py` pour les tableaux, lithophanies et couleurs : un changement de
calcul se fait dans les deux. `telephone/sculpture.js` transforme un modèle de l'IA en pièce imprimable, `telephone/atelier.js`
parle aux serveurs. Les deux modes ci-dessus n'existent que dans la version téléphone ; le slicer doit ajouter les supports.

**Application Android (10 ou plus récent).** `telephone/android/` met cette page dans un `.apk`. Internet n'y sert
qu'à la sculpture par IA ; les seuls sites joignables sont la liste `SERVEURS` de `MainActivity.java`. `fabriquer.sh` le construit, `essayer.mjs` l'essaie sur un téléphone
branché ou virtuel (les commandes sont en tête de chaque fichier). Une mise à jour ne s'installe par-dessus
l'ancienne que si elle est signée avec la même clé ; cette clé ne va jamais dans le dépôt.

## Lancer sur ordinateur

**Windows, sans taper de commande**
1. Installe Python 3.13 (64 bits) depuis https://www.python.org/downloads/
2. Double-clique sur `Lancer.bat`. La première fois, il installe tout (quelques minutes).

**En ligne de commande**
```
python -m venv .venv
.venv\Scripts\activate          (Linux, macOS : source .venv/bin/activate)
python -m pip install -r requirements.txt
python main.py
```

## Faire un .exe

Double-clique sur `Construire_exe.bat`, ou :
```
python -m pip install "pyinstaller>=6.22,<7"
python -m PyInstaller --noconfirm --clean --onefile --windowed --name Image3D-AD5X --collect-data pyvista main.py
```
Le programme arrive dans `dist/Image3D-AD5X.exe`. Il est gros (moteur 3D compris) et met quelques
secondes à s'ouvrir. Remplace `--onefile` par `--onedir` pour un dossier qui s'ouvre plus vite.

## Utiliser

1. Glisse une image dans la fenêtre.
2. Choisis **Relief**, **Lithophanie** ou **Couleurs**.
3. Règle la taille et le contour : l'aperçu 3D suit tout seul.
4. **Exporter…** crée le STL, et si tu les coches l'OBJ et la fiche `.txt`.

En mode **Couleurs**, clique d'abord sur les 4 bobines pour indiquer les couleurs chargées dans l'IFS
(elles sont retenues). La fiche `.txt` donne la couche exacte de chaque changement de filament : elle
n'est juste que si le slicer utilise les mêmes hauteurs de couche que l'application.

## Fichiers

- `main.py` : lancement
- `interface.py` : fenêtre, vue 3D, threads
- `moteur.py` : image, hauteurs, maillage, exports (utilisable sans la fenêtre)
- `tests/` : `python -m pip install pytest scipy` puis `python -m pytest tests`
