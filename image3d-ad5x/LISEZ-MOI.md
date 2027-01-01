# Image3D AD5X

Transforme une image (JPG, PNG, WebP, TIFF, BMP) en modèle 3D pour la Flashforge AD5X.

## Sur téléphone

Le dossier `telephone/` contient la même application en page web, avec en plus le mode **Figurine** : le sujet de
la photo est découpé, gonflé en volume et posé sur un socle. Tout est calculé sur le téléphone, la photo n'en sort pas.
Pour la refabriquer :
```
npm i three@0.128.0 manifold-3d@4.0.0 @fontsource-variable/hanken-grotesk@5.2.8 onnxruntime-web@1.30.0 esbuild@0.28.2
python3 telephone/construire.py DOSSIER_NPM DOSSIER_SORTIE
```
La sortie contient `index.html` et `ia/`. Ces trois fichiers (30 Mo) servent au détourage et au volume de la figurine :
U²-Net p (sujet) et Depth Anything V2 Small (profondeur), tous deux sous licence Apache 2.0. Sans eux, la page marche
quand même, avec un détourage par les couleurs (bon surtout sur un fond uni) et un volume plus simple.

Le moteur (`telephone/moteur.js`) suit `moteur.py` pour les tableaux, lithophanies et couleurs : un changement de
calcul se fait dans les deux. La figurine n'existe que dans la version téléphone. Son dos est inventé (une photo ne le
montre pas), et le slicer doit ajouter les supports.

**Application Android (10 ou plus récent).** `telephone/android/` met cette page dans un `.apk` qui marche sans
Internet et ne demande aucune permission. `fabriquer.sh` le construit, `essayer.mjs` l'essaie sur un téléphone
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
