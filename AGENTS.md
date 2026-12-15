# AGENTS.md — les jeux d'Arthur

Hub de mini-jeux (PWA, Vite + TypeScript strict, sans framework) pour un enfant de 2 ans et
demi qui ne lit pas. Lire `ARCHITECTURE.md` (contrats, arborescence) avant tout lot.

## Commandes

| Quoi | Commande |
|---|---|
| Installer | `npm ci` (Playwright est préinstallé sur la machine : ne pas installer de navigateur ; `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`) |
| Construire | `npm run build` (tsc strict puis vite build, sortie `dist/`) |
| Tester | `npm test` = garde-fou de style + vitest + fumée Playwright (headless, lance Vite tout seul sur le port 5199) |
| Tests rapides | `npm run test:unit` (style + vitest, sans navigateur) |
| Captures | `node tools/captures.mjs docs/captures/<lot> [vues…]` (headless, une à la fois, 844×390 et 1180×820 ; détail plus bas) |
| Voir un jeu | `npx vite` puis `http://localhost:5173/?test&speed=1&game=<id>` — **jamais de fenêtre visible** sur la machine partagée : préférer les captures headless |

Paramètres d'URL utiles : `?test` (temps ×5, pas d'écran « Jouer », bonne réponse exposée
en `data-answer`), `&speed=1` (temps réel), `&seed=N`, `&game=<id>`, `&coins=N`, `&parent`,
`&played=N` (minutes déjà jouées dans la session), `&celebrate=<id>` (un numéro de fête seul ; `&loop` pour le répéter).

## Règles

1. **Un lot de jeu ne touche que `src/games/<son-id>/` + une ligne dans `src/core/registry.ts`.**
   Besoin du socle (`core/`, `ui/`, `content/`, `mascot/`) ? Le demander dans le rapport.
2. **Aucune couleur ni taille en px hors de `src/ui/theme.css`** : nommer une variable
   (`var(--coral)`, `var(--gap)`…). `tools/check-style.mjs` (lancé par `npm test`) refuse
   `#hex`, `rgb(`, `hsl(` et `12px`. Canvas : lire les couleurs avec `getComputedStyle`.
3. Le contenu (animaux, couleurs, objets, mots) vit dans `src/content/`, jamais dans un jeu.
4. Voix, sons, stockage : uniquement par `ctx.voice`, `ctx.sound` (ou `core/`). Les attentes
   passent par `wait()` / `dur()` de `core/time.ts` (le mode test les accélère).
5. Taps seulement (`onTap` de `ui/tap.ts`), cibles ≥ 76 px CSS, aucun son négatif, aucune
   pénalité. Animations par pièces (transform), jamais de suite d'images.
6. Ne jamais nommer un export `then` : le module devient « thenable » et `await import()` pend.
7. Vieilles tablettes : ne pas animer des dizaines d'éléments dans un grand SVG (tout est redessiné à
   chaque image) : les mettre dans un calque à part qui bouge d'un bloc (`games/foot/`). Un canvas
   plein écran passe par `core/pace.ts`. Mesurer avec `node tools/perf.mjs [lenteur] [jeux]`.

## Ajouter un jeu « choisis parmi N » (modèle : `src/games/eclate-chiffre/`)

1. Créer `src/games/<id>/game.ts` qui exporte par défaut un `ChooseGame` :
   `type: 'choose'`, `id`, `title`, `icon` (emoji), `kind: 'earn'`, `look: 'bubble' | 'card'`,
   `skill: { id, label, levels: [...] }` (un libellé par niveau) et `makeRound(level, rng, previous)`.
2. `makeRound` rend `{ prompt, choices: [{ id, name, visual }], answer, praise?, scene?, promptAnimal? }`.
   `visual` = `{ emoji }`, `{ text }`, `{ color: 'var(--c-rouge)' }` ou `{ render(el) }`.
   Utiliser `rng` (jamais `Math.random`) et éviter de reposer la même question (`previous`).
3. Le socle fait le reste : consigne dite, 5 manches, étoiles, tremblement, indice après
   2 erreurs, niveau qui monte/descend, fête du dragon, pièces dans la tirelire.
4. `game.test.ts` (vitest) : le générateur à chaque niveau (taille, réponse présente, plage).
5. `game.smoke.ts` (Playwright) : copier celui d'`eclate-chiffre` (lit `data-answer`, tape).
6. Ajouter une ligne d'import + une entrée dans `GAMES` de `src/core/registry.ts`.

Animer la scène quand la bonne réponse est touchée : `onWin(gagnant)` dans la manche (le
socle l'appelle ; voir `games/train/`). Jeu à cri : `promptAnimal`, rejoué aussi après une erreur.

Jeu sur mesure : `type: 'custom'` et `start(ctx)` (voir `games/memory/`, `games/billes/`).
Appeler `ctx.setStars(n)`, `ctx.roundWon()`, `ctx.success()/error()`, puis `ctx.finish()` une fois.
Consigne : `ctx.setPrompt(texte, rejouer?)` à chaque manche — le haut-parleur et le dragon du
socle la répètent (`rejouer` passe avant : un cri, un saut). Ne pas brancher le haut-parleur à la main.
Données gardées d'une partie à l'autre (galerie, album) : `ctx.store.read(défaut)` /
`ctx.store.write(valeur)` (JSON, rangé sous `gameData[<id>]`). La remise à zéro de la zone
parent les garde ; un bouton à part les efface.

## Ajouter un numéro de fête du dragon

Un fichier `src/mascot/celebrations/<id>.ts` + une ligne dans `CELEBRATIONS`
(`src/mascot/celebrations/index.ts`, mode d'emploi en tête de ce fichier). Le vérifier avec
`?test&speed=1&celebrate=<id>` en capture headless.

## Aides (ajoutées après les lots 02-04)

- `?level=N` dans l'URL force le niveau du jeu lancé (avec `?test`) : pour les captures et
  les tests, plus besoin d'écrire dans le localStorage.
- La fumée Playwright tourne sur un port propre à chaque checkout : des worktrees en
  parallèle ne se testent plus les uns les autres.
- Python : `py -3` (la commande `python` tombe sur l'alias du Microsoft Store).

## Captures (`tools/captures.mjs`)

Lance son propre serveur de dev (pas de build), photographie **une vue à la fois** après la
fin des animations d'entrée, puis s'arrête. Les captures ne se commitent pas
(`docs/captures/` est ignoré) : donner leurs chemins dans le rapport.

```
node tools/captures.mjs docs/captures/lot08                       # tous les jeux (niveau 1) + toutes les fêtes
node tools/captures.mjs docs/captures/x games --levels            # chaque jeu à chaque niveau
node tools/captures.mjs docs/captures/x game:train game:lettres:3:win fete:bisou@2500 --size tel
node tools/captures.mjs docs/captures/x accueil parent=?test&parent@600
```

Vues : `accueil`, `games`, `fetes`, `game:<id>[:<niveau>][:win]` (`win` touche la bonne
réponse et photographie l'effet), `fete:<id>[@ms]`, `<nom>=<requête>[@ms]`. Les listes de jeux
et de numéros sont lues dans le code : un ajout est capturé sans toucher l'outil.
- Vite refuse un deuxième serveur dans le même checkout : ne pas lancer les captures pendant `npm test`.
