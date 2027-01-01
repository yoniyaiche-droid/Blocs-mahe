# Image3D AD5X

Transforme une image (JPG, PNG, WebP, TIFF, BMP) en modèle 3D pour la Flashforge AD5X.

## Sur téléphone

Le dossier `telephone/` contient la même application en une seule page web : aucune installation, et la photo
ne quitte pas le téléphone. Pour la refabriquer :
```
npm i three@0.128.0 manifold-3d@4.0.0 @fontsource-variable/hanken-grotesk@5.2.8
python3 telephone/construire.py . image3d.html
```
Le moteur (`telephone/moteur.js`) suit `moteur.py` : un changement de calcul se fait dans les deux.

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
