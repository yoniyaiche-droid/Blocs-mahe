# Blocs Mahé : reprise du projet

Appli de mini-jeux 3D pour enfant (un seul fichier HTML, three.js r128), en ligne sur https://blocs-mahe.vercel.app (GitHub Pages + Vercel se mettent à jour à chaque push).

## À lire d'abord
- `dev/NOTES.md` : notes de passation complètes (sections du code, chaque jeu, réseau, tests, idées à faire).

## Règles
- Toujours répondre en français, simplement : l'utilisateur est sur téléphone.
- Tous les jeux et personnages sont ORIGINAUX (aucun personnage ou marque protégés).
- Le Monde de Blocs reste en cubes et toujours en premier sur l'accueil ; les autres jeux ont des formes arrondies (`ROUND`, `box()` arrondie, `boxS()` à angles vifs).

## Méthode
- Modifier `dev/index.master.html` (fichier de référence) et la copie dans `dev/parts/*.js|.css` correspondante.
- Nouveau morceau : `dev/parts/x.js` + `x.css`, intégré avant le repère « Lancement / sortie d'un jeu » (voir NOTES). Les morceaux 44 à 65 (de `power.js` à `mcpouv5.js`) se modifient dans `dev/parts` puis `python3 dev/integre.py` les recopie.
- Nouveau jeu : catégorie dans `HTAG` (`accueil.js`), vraie image avec `dev/browser/images.js`, étape dans `VOY` (`voyage.js`), et le nombre de jeux (20) dans `deploy.py`, `manifest.webmanifest`, `vitrine.js`.
- Grosse mise à jour : compléter `NEWS` et augmenter `NEWSV` (`fetes.js`) pour la fenêtre « Quoi de neuf ? ».
- Tester : Node (`dev/test`, `python3 mkapp.py` puis `SEED=1 node t_xxx.js`, `node harness.js`) et Chrome (`dev/browser`, `python3 mk.py`, serveur `python3 -m http.server 8767`, `node run.js …`, `node run2.js`, `node run3.js`, `RT=p2p node run3.js`).
- Publier : `python3 deploy.py dev/index.master.html "message"` (commit + push).

## Jeu en ligne
- Supabase Realtime (projet `blocs-mahe`, id `ibzuosfgmxwdvnekvikn`) pour mettre les téléphones en contact, puis WebRTC direct, avec un relais Supabase de secours (`dev/parts/rtnet.js`).

## Points ouverts
- Pas encore confirmé avec deux vrais téléphones que le jeu en ligne marche (ni la voix en direct 🎙️, section 35, ni le passager dans les véhicules, section 37).
- L'adresse blocs-mahe.vercel.app s'ouvre bien (vérifié dans Chrome le 22 déc. 2026) ; pas encore confirmé par l'utilisateur sur son téléphone.
