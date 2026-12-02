# Commun à tous les lots de jeux (lots 02 à 07)

Tu travailles dans ton propre checkout (worktree) du dépôt `eco_kid_game`. D'autres agents
écrivent d'autres jeux en même temps, chacun dans le sien.

## À lire d'abord

1. `AGENTS.md` puis `ARCHITECTURE.md` : comment un jeu est construit, les règles.
2. Le jeu d'exemple `src/games/eclate-chiffre/` (« choisis parmi N ») et
   `src/games/memory/` (sur mesure). **Copie leur forme.**
3. `BRAINSTORM.md`, section « Contraintes d'un enfant de 2-3 ans ».
4. `references/memory-animaux.html` : le niveau de soin visuel attendu.

## Règles

- **Tu ne modifies que tes dossiers `src/games/<id>/`** (ou `src/mascot/celebrations/`
  pour le lot des fêtes) **plus une ligne par jeu dans `src/core/registry.ts`**.
  Besoin d'une donnée de `src/content/` qui manque ? Tu peux **ajouter** des entrées dans
  un fichier de `content/` (jamais en modifier ni en retirer). Besoin d'un changement du
  socle (`core/`, `ui/`, `mascot/` hors celebrations) ? Ne le fais pas : contourne-le
  proprement dans ton dossier et décris le besoin dans ton rapport.
- Aucune couleur ni taille en dur : variables de `src/ui/theme.css` (`npm test` le vérifie).
- Taps seulement, cibles ≥ 76 px CSS, tout dit à voix haute par `core/voice`, aucun son
  négatif, aucune pénalité. Consignes courtes et naturelles en français (« Où est le
  chat ? », « Bravo ! »).
- Images : emoji, ou SVG simple dessiné par le code. Animations par pièces (transform),
  jamais de suites d'images.
- Chaque jeu : un test vitest de son générateur de manche (toutes les manches de chaque
  niveau ont une bonne réponse unique et présente parmi les choix) et il apparaît dans le
  test de fumée existant s'il y en a un par jeu. Toute la suite reste < 10 s.

## Vérification

- `npm run build` et `npm test` passent dans ton checkout.
- **Regarde chaque jeu** : captures Playwright headless (jamais de fenêtre visible) à
  844×390 et 1180×820, deviceScaleFactor 2, dans `docs/captures/<lot>/`, noms sans
  espaces. Juge-les à l'œil contre l'exemple et corrige.
- `vite preview` en arrière-plan seulement, arrêté ensuite.

## Commit et rapport

Commits dans ton checkout, fichiers nommés (jamais `git add -A`), message en français,
terminé par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Ne pousse rien.

Rapport final, court : ce qui est livré, les vérifications réellement faites et leur
résultat, ce que tu n'as pas pu vérifier, ce qui t'a gêné, le nom de ta branche et les
chemins des captures.
