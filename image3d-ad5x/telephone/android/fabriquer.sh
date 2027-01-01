#!/bin/bash
# Fabrique l'application Android : ./fabriquer.sh DOSSIER ANDROID.jar SORTIE.apk [--essai]
#   DOSSIER      la page et ses modèles, assemblés par ../construire.py
#   ANDROID.jar  android.jar d'une plateforme 29 ou plus récente
#   --essai      version débogable, pour essayer.mjs
# Signature : variables CLE (fichier keystore) et MOT_DE_PASSE. La clé ne doit jamais aller dans le dépôt.
# Outils (Ubuntu) : apt-get install aapt apksigner zipalign dalvik-exchange
set -euo pipefail
pages=$(realpath "$1"); jar=$(realpath "$2"); sortie=$(realpath -m "$3"); essai=${4:+--debug-mode}
ici=$(dirname "$(realpath "$0")"); t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
mkdir -p "$t/assets/ia" "$t/classes"; cp "$pages/index.html" "$t/assets/"; cp "$pages"/ia/{moteur,sujet,volume}.bin "$t/assets/ia/"
javac --release 8 -Xlint:-options -encoding UTF-8 -cp "$jar" -d "$t/classes" $(find "$ici/src" -name '*.java')
dalvik-exchange --dex --min-sdk-version=29 --output="$t/classes.dex" "$t/classes"
if grep -aq LambdaMetafactory "$t/classes.dex"; then echo "Une lambda Java planterait sur Android : écrire une classe anonyme." >&2; exit 1; fi
aapt package -f -0 bin ${essai:-} -M "$ici/AndroidManifest.xml" -S "$ici/res" -A "$t/assets" -I "${RESSOURCES:-$jar}" \
  --min-sdk-version 29 --target-sdk-version 34 --version-code "${VERSION:-1}" --version-name "1.${VERSION:-1}" -F "$t/brut.apk"
(cd "$t" && aapt add brut.apk classes.dex >/dev/null)
zipalign -f 4 "$t/brut.apk" "$t/aligne.apk"
apksigner sign --ks "$CLE" --ks-pass env:MOT_DE_PASSE --v4-signing-enabled false --out "$sortie" "$t/aligne.apk"
apksigner verify --min-sdk-version 29 "$sortie"
ls -l "$sortie"
