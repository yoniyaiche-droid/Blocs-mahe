#!/usr/bin/env python3
"""Recopie les morceaux récents (dev/parts) dans dev/index.master.html.
   python3 dev/integre.py          → met à jour le fichier de référence
   python3 dev/integre.py --verif  → dit seulement si tout est bien à jour
Les sections 44 et plus vivent dans dev/parts : on modifie le morceau, puis on lance ce script.
Un nouveau morceau s'ajoute dans JS / CSS (dans l'ordre)."""
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__)); REF=os.path.join(ICI,'index.master.html')
JS=['power.js','tower.js','foot.js','luge.js','zik.js','pizza.js','niveaux.js','niveaux2.js','niveaux3.js','niveaux4.js','niveaux5.js','duo.js','accueil.js','famille.js','voyage.js','joueurs.js','fetes.js','mcpouv.js','mcpouv2.js','mcpouv3.js','mcpouv4.js','mcpouv5.js','mcpouv6.js','mcpouv7.js','mcpouv8.js']
CSS=['tower.css','foot.css','luge.css','zik.css','pizza.css','duo.css','accueil.css','famille.css','voyage.css','joueurs.css','fetes.css','mcpouv.css','mcpouv2.css','mcpouv3.css','mcpouv4.css','mcpouv5.css','mcpouv6.css','mcpouv7.css','mcpouv8.css']
lire=lambda n:open(os.path.join(ICI,'parts',n),encoding='utf-8').read().strip()+'\n'
ok=lambda n:os.path.exists(os.path.join(ICI,'parts',n))
m=open(REF,encoding='utf-8').read(); avant=m
# JS : de la section 44 jusqu'au repère « Lancement / sortie d'un jeu »
i=m.rindex('/* ====',0,m.index("   44. Économie d'énergie")); j=m.rindex('/* ====',0,m.index("   Lancement / sortie d'un jeu"))
m=m[:i]+'\n'.join(lire(n) for n in JS if ok(n))+'\n'+m[j:]
# CSS : de la section 45 jusqu'à la fin du premier <style>
i=m.index('/* 45. Tour des Nuages'); j=m.index('</style>')
m=m[:i]+''.join(lire(n) for n in CSS if ok(n))+m[j:]
if '--verif' in sys.argv: print('à jour' if m==avant else 'PAS à jour : lancer python3 dev/integre.py'); sys.exit(0 if m==avant else 1)
open(REF,'w',encoding='utf-8').write(m); print('index.master.html mis à jour' if m!=avant else 'rien à changer',len(m))
