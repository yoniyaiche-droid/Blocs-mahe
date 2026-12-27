#!/bin/bash
# Suite Node complète, 3 tests à la fois (environ 1 min 20).  bash dev/test/tout.sh
# Une ligne par test ; le détail reste dans /home/claude/test/logs/. NB : t_royale dépend de la graine (place prise au hasard sur l'île) :
# en cas d'échec là seulement, relancer avec SEED=1 ou 4.
mkdir -p /home/claude/test/logs; cp "$(dirname "$(readlink -f "$0")")"/{*.js,mkapp.py} /home/claude/test/; cd /home/claude/test && python3 mkapp.py >/dev/null || exit 1
one(){ local s=$(date +%s) l=logs/$1$3.log; SEED=$2 timeout 280 node $1 $3 > $l 2>&1; local c=$?; echo "$1 $3 graine $2 : code $c, $(( $(date +%s)-s )) s, ✘ $(grep -c '✘' $l) | $(tail -1 $l | cut -c1-110)"; }
export -f one
printf '%s\n' "harness.js 4" "t_nouveaux.js 1" "t_mc2.js 11" "t_royale.js 4" "t_pir.js 3" "t_modern.js 5" "t_mc4.js 1" "t_race.js 1" "t_plat.js 3" "t_jungle.js 3" "t_temple.js 3" "t_beast.js 3" "t_mc5.js 1" "t_mcarm.js 1" "t_mcfree.js 1" "t_mcplanet.js 1" "t_mcfun.js 1" "t_drive.js 1" "t_voice.js 1" "t_ride_smooth.js 1" "t_mcabd.js 8" "t_mceat.js 1" "t_mcfarm.js 1" "t_mcpouv.js 1" "t_mcpouv2.js 1" "t_mcpouv3.js 1" "t_mcpouv4.js 1" "t_mcpouv5.js 1" "t_mcpouv6.js 1" "t_mcpouv7.js 1 duel" "t_mcpouv7.js 1 armes" "t_mcpouv7.js 1 farces" "t_mcpouv7.js 1 ami" "t_power.js 1" "t_tower.js 1" "t_niveaux.js 1" "t_niveaux2.js 1" "t_niveaux3.js 1" "t_niveaux4.js 1" "t_niveaux5.js 1 foot" "t_niveaux5.js 1 luge" "t_niveaux5.js 1 zik" "t_niveaux5.js 1 pizza" "t_niveaux5.js 1 tour" "t_voyage.js 1" "t_famille.js 1" "t_duo.js 1 regles" "t_duo.js 1 force1" "t_duo.js 1 force2" | xargs -P 3 -L 1 bash -c 'one $0 $1 $2'
