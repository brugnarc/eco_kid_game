# Lot 08 — crochets du socle et outillage (demandés par les lots 02 à 07)

Dépôt `eco_kid_game`, ton worktree. Lis `AGENTS.md` et `ARCHITECTURE.md`. Ce lot **a le
droit** de modifier `src/core/`, `src/ui/`, `tools/` et les jeux cités ci-dessous.

1. **`Round.onWin`** (contrat « choisis parmi N ») : rappel appelé par le socle quand la
   bonne réponse est touchée, avec l'élément gagnant. Puis retirer les contournements par
   MutationObserver / surveillance de `is-win` dans `src/games/train/` et
   `src/games/lettres/scene.ts`, remplacés par `onWin`.
2. **`ctx.setPrompt(text, replay?)`** (jeux sur mesure) : le haut-parleur du socle répète
   la consigne courante (et `replay` optionnel, ex. rejouer un cri). Retirer les
   branchements faits à la main dans `src/games/nourris/` et `src/games/montre-moi/`. Pour
   `cris` (« choisis parmi N ») : après une erreur, le socle rejoue aussi le cri
   (`promptAnimal`) avant de redire la consigne.
3. **Variables de thème** pour le ciel de la fusée et le feu d'artifice dans
   `src/ui/theme.css` ; `fusee` et `feu-artifice` les utilisent au lieu des `--billes-*`.
   Ajouter `--skin` (main couleur peau, ton clair) sans changer `doigts` (il reste jaune).
4. **`tools/captures.mjs` générique et séquentiel** : prend une liste de vues en argument
   ou découvre tous les jeux du registre (`?test&game=<id>&level=N`) et les 10 numéros de
   fête (`?test&celebrate=<id>`), une capture à la fois, attend la fin des entrées
   d'animation. Documenter l'usage dans `AGENTS.md`.
5. Une fumée qui joue **tous** les numéros de fête (chacun s'ouvre et se ferme sans
   erreur de page).

Vérification : `npm run build`, `npm test` (la machine est chargée : un échec de fumée
isolé qui repasse seul n'est pas un défaut de ton lot, mais dis-le). Captures de contrôle
de train, lettres, nourris, montre-moi, cris après tes changements, regardées à l'œil.

Commits nommés, message en français + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
Rapport court : livré, vérifié, pas vérifié, gêne, branche.
