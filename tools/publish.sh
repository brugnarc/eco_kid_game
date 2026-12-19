#!/usr/bin/env bash
# Publie l'état de `main` sur GitHub (dépôt public, GitHub Pages) SANS l'historique local.
# Pourquoi : l'historique local contient ~80 Mo de captures d'écran (retirées du suivi
# depuis), trop lourdes pour la connexion. On pousse donc un instantané de l'arbre de
# `main` sur une branche `publie` dont chaque commit a pour parent la publication
# précédente. Le dépôt GitHub ne voit que ces instantanés.
# Usage : bash tools/publish.sh "message"
set -euo pipefail
cd "$(dirname "$0")/.."
msg="${1:-Publication $(date +%F\ %H:%M)}"
tree=$(git rev-parse 'main^{tree}')
git fetch -q origin main 2>/dev/null || true
if git rev-parse -q --verify refs/remotes/origin/main >/dev/null; then
  parent=$(git rev-parse refs/remotes/origin/main)
  if [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then echo "Rien de nouveau."; exit 0; fi
  commit=$(git commit-tree "$tree" -p "$parent" -m "$msg")
else
  commit=$(git commit-tree "$tree" -m "$msg")
fi
git branch -f publie "$commit"
pushed=0
for i in 1 2 3 4; do
  if git push origin "publie:main"; then
    pushed=1
    break
  fi
  sleep $((i * 5))
done
if [ "$pushed" -ne 1 ]; then
  echo "Échec du push après 4 essais." >&2
  exit 1
fi
echo "Publié : $commit"
