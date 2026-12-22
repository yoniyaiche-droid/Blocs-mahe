#!/bin/bash
# Plusieurs tests Chrome en même temps (3 au plus), sur la page compressée comme en ligne.
#   bash dev/browser/par.sh t_all.js t_home_look.js …     (serveur 8767 déjà en route)
#   PG=game_t.html : page non compressée · Q='?tuto=1&ez=1' : paramètres de la page · L=30 : lignes affichées par test
ICI="$(dirname "$(readlink -f "$0")")"; cp "$ICI"/{*.js,mk.py} /home/claude/browser/; ln -sfn "$ICI/../../img" /home/claude/browser/img; cd /home/claude/browser && python3 mk.py min >/dev/null || exit 1
one(){ local s=$(date +%s) o; o=$(timeout 200 node run.js "http://127.0.0.1:8767/${PG:-game_min.html}${Q:-}" x_$1.png $1 2>&1 | grep -v "404 (File" | tail -${L:-14}); echo "== $1 ($(( $(date +%s)-s )) s)"; echo "$o"; }
export -f one; export Q L PG
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'
