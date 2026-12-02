# Architecture — les jeux d'Arthur

Le guide que chaque agent lit avant de toucher au code. But : 30 jeux écrits par des
agents différents, qui se ressemblent et ne se marchent pas dessus.

## Principe en une phrase

**Un socle commun fait tout ce qui se répète (tirelire, voix, manches, étoiles, fête du
dragon, style) ; un jeu n'est qu'un dossier qui décrit ses manches.** Un agent qui écrit
un jeu ne touche que son dossier.

## Technique

- Vite + TypeScript, sans framework d'interface (DOM + CSS + un peu de canvas/SVG).
- PWA (installable, hors ligne) par `vite-plugin-pwa` ; déploiement GitHub Pages par une
  GitHub Action à chaque poussée sur `main`.
- Données sur l'appareil : `localStorage`, une seule clé versionnée, lue et écrite
  uniquement par `src/core/storage.ts`.
- Tests : `vitest` pour la logique pure (tirelire, niveaux, générateurs de manches) ; un
  test de fumée Playwright par jeu (il se charge, une manche se joue par taps scriptés).
  Toute la suite < 10 s.

## Arborescence

```
index.html
src/
  main.ts                  démarrage, navigation entre écrans
  core/                    LE SOCLE — propriétaire : l'orchestrateur
    types.ts               contrats (GameModule, Round, GameContext…)
    registry.ts            la liste des jeux (une ligne d'import par jeu)
    storage.ts             lecture/écriture localStorage, versionnée
    wallet.ts              solde, gagner, payer, plafond du jour
    progress.ts            niveau par compétence : +1 après 5 réussites, -1 après 3 erreurs
    voice.ts               say(), count(), file d'attente, voix fr-FR du téléphone
    sound.ts               play("coin"), play("animal/vache")…
    session.ts             moteur de partie : 5 manches, étoiles, erreur douce,
                           indice après 2 erreurs, fin → fête du dragon → pièces
    rng.ts                 hasard à graine (tests reproductibles)
    time.ts                wait()/dur() : le temps du jeu (le mode test l'accélère)
  ui/                      PIÈCES D'INTERFACE PARTAGÉES
    theme.css              LE SEUL endroit des couleurs, tailles, rayons, ombres, polices
    choices.ts             « choisis parmi N » : grosses cibles, tremblement, brillance
    ui.css                 styles des pièces partagées (variables de theme.css seulement)
    tap.ts                 onTap() : toucher dès le contact, un doigt, paume ignorée
    stars.ts, piggy.ts, back-button.ts
  mascot/                  LE DRAGON
    dragon.ts              dessin en pièces (tête, ailes, bras, queue, yeux) + poses
    reactions.ts           petites réactions (saut, clin d'œil)
    celebrations/          un fichier par numéro de fête : guitare.ts, bisou.ts…
      index.ts             la liste + tirage sans répéter le précédent (mode d'emploi en tête)
      fx.ts                effets partagés (notes, cœurs, confettis)
  screens/                 splash (« Jouer »), home (deux étagères), payment, parent, screens.css
  content/                 DONNÉES PARTAGÉES — pas de code de jeu
    colors.ts              les 10 couleurs (nom dit, teinte)
    animals.ts             emoji, nom, fichier de cri
    objects.ts             fruits, véhicules, vêtements… par thème
    words.ts               ARTHUR, PAPA, MAMAN ; lettres
    emotions.ts, shapes.ts
  games/                   UN DOSSIER PAR JEU
    <id>/game.ts           le module du jeu (seul fichier obligatoire)
    <id>/game.test.ts      ses tests vitest (générateur)
    <id>/game.smoke.ts     son test de fumée Playwright (une partie par taps scriptés)
    <id>/*.ts|.css         tout ce qui lui est propre
public/
  sounds/animals/*.mp3     un cri par fichier
tools/                     check-style.mjs (garde-fou), captures.mjs, make-icons.mjs, sons
```

## Le contrat d'un jeu

Deux sortes, déclarées dans `core/types.ts` :

- **Jeu pour gagner, « choisis parmi N »** (la plupart : chiffres, lettres, couleurs,
  formes, ombres, intrus, émotions, cris…). Le jeu fournit seulement un **générateur de
  manche** : `makeRound(niveau, hasard) → { consigne dite, scène, choix[], bonne réponse }`.
  Le socle affiche, parle, gère erreurs, indice, étoiles, fête et pièces. Un tel jeu
  tient en 50 à 150 lignes.
- **Jeu sur mesure** (nourris l'animal, memory, tous les jeux pour s'amuser) : il reçoit
  une zone d'écran et un `GameContext` (voix, sons, dragon, `roundWon()`, `finish()`), et
  dessine lui-même. Il passe quand même par le socle pour finir (fête + pièces) ou, pour
  un jeu payant, pour sa durée et sa fin.

Chaque module déclare : `id`, `titre`, `icône`, `sorte` (gagner / s'amuser), `compétence`
suivie, `gain` ou `prix` par défaut (réglables dans la zone parent).

## Règles pour les agents

1. **Un lot de jeu ne modifie que `src/games/<son-id>/`** plus une ligne dans
   `core/registry.ts`. Besoin d'un changement du socle, d'`ui/` ou de `content/` ? Le
   demander dans le rapport, ne pas le faire.
2. **Aucune couleur, taille ou police écrite en dur** hors de `ui/theme.css` : on nomme
   une variable. Un garde-fou (`tools/check-style`) refuse les littéraux.
3. **Le contenu est une donnée** : un animal, une couleur, un mot s'ajoutent dans
   `content/`, jamais dans le code d'un jeu.
4. **Rien ne parle à `localStorage`, à la voix ou aux sons directement** : on passe par
   `core/`.
5. **Toucher, pas glisser**, sauf jeu marqué « niveau 2 ». Cibles ≥ 2 cm. Aucun son
   négatif, aucune pénalité.
6. **Animations par pièces** (transformations sur les parties du dragon ou de l'objet),
   jamais de suite d'images.
7. Un nouveau numéro de fête = un fichier dans `mascot/celebrations/` + une ligne dans
   son `index.ts`.

## Ordre de construction

1. Socle + `ui/` + dragon + accueil + tirelire (un seul agent, il fixe le style à partir
   des deux jeux d'origine fournis par Rudy).
2. Puis les jeux en parallèle, un agent par jeu ou par petit groupe, chacun dans son dossier.
3. Les numéros de fête du dragon en parallèle des jeux.

## Modèles de style : les deux jeux d'origine

`references/memory-animaux.html` et `references/billes-magiques.html`, faits par Claude en
mode chat et adorés d'Arthur. Le lot du socle en tire `ui/theme.css` (palette chaude et
vive, gros arrondis) et reprend :
- **la voix** du memory : choix d'une voix fr-FR au chargement (`voiceschanged`),
  `cancel()` avant chaque phrase → `core/voice.ts` ;
- **les sons d'interface synthétisés en WebAudio** (pas de fichiers) → `core/sound.ts` ;
  seuls les cris d'animaux sont des fichiers ElevenLabs.
Le memory et la course de billes deviennent `games/memory/` et `games/billes/`, adaptés au
contrat (fin de partie par le socle, pièces, dragon).

## Écarts décidés au lot 01 (socle)

- Les sons d'interface sont tous synthétisés (`core/sound.ts`) : pas de `public/sounds/ui/`.
- La fumée Playwright d'un jeu vit dans `game.smoke.ts` (et non dans `game.test.ts`) :
  vitest et Playwright ne lisent pas les mêmes fichiers.
- `core/time.ts` (temps accéléré en test) et `ui/tap.ts` (toucher d'enfant) s'ajoutent au socle.
- Le dragon (`mascot/`) a droit à ses couleurs, déclarées en tête de fichier au-dessus d'une
  ligne `FIN-PALETTE` ; `tools/check-style.mjs` le vérifie.
- Course de billes : 8 billes par course (3 partent seules), fin quand toutes ont passé
  l'arrivée. Fin d'un jeu pour s'amuser : petit saut du dragon, pas de grand numéro.
