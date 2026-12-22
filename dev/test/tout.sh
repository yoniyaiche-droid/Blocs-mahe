#!/bin/bash
# Suite Node complète, 3 tests à la fois (environ 1 min 20).  bash dev/test/tout.sh
# Une ligne par test ; le détail reste dans /home/claude/test/logs/. NB : t_royale dépend de la graine (place prise au hasard sur l'île) :
# en cas d'échec là seulement, relancer avec SEED=1 ou 4.
mkdir -p /home/claude/test/logs; cp "$(dirname "$(readlink -f "$0")")"/{*.js,mkapp.py} /home/claude/test/; cd /home/claude/test && python3 mkapp.py >/dev/null || exit 1
one(){ local s=$(date +%s); SEED=$2 timeout 280 node $1 > logs/$1.log 2>&1; local c=$?; echo "$1 graine $2 : code $c, $(( $(date +%s)-s )) s, ✘ $(grep -c '✘' logs/$1.log) | $(tail -1 logs/$1.log | cut -c1-110)"; }
export -f one
printf '%s\n' "harness.js 1" "t_nouveaux.js 1" "t_mc2.js 11" "t_royale.js 4" "t_pir.js 3" "t_modern.js 5" "t_mc4.js 1" "t_race.js 1" "t_plat.js 3" "t_jungle.js 3" "t_temple.js 3" "t_beast.js 3" "t_mc5.js 1" "t_mcarm.js 1" "t_mcfree.js 1" "t_mcplanet.js 1" "t_mcfun.js 1" "t_drive.js 1" "t_voice.js 1" "t_ride_smooth.js 1" "t_mcabd.js 1" "t_mceat.js 1" "t_mcfarm.js 1" "t_power.js 1" "t_tower.js 1" | xargs -P 3 -L 1 bash -c 'one $0 $1'
