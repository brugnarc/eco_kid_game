# Lot 01 — le socle, le style, le dragon, l'accueil

Dépôt : `C:\dev\eco_kid_game` (git, branche `main`). Tu es le seul agent dans ce dépôt
pendant ce lot : travaille directement dedans, commits sur `main`.

## À lire d'abord, en entier

1. `ARCHITECTURE.md` — l'arborescence et les contrats. **Tu la mets en œuvre telle quelle** ;
   si tu dois t'en écarter, mets le document à jour dans le même commit et dis pourquoi.
2. `BRAINSTORM.md` — les décisions (dont « Retour de Rudy » et « Animations de fête »).
3. `references/memory-animaux.html` et `references/billes-magiques.html` — deux jeux faits
   par Claude en mode chat qu'Arthur (2 ans et demi) adore. **Ce sont le modèle de qualité
   et de style** : palette, arrondis, ombres, typographie, retours tactiles, voix, sons
   WebAudio. Le reste du projet doit avoir l'air de la même famille.
4. Charge la compétence `artifact-design` (outil Skill) avant d'écrire le style : ses
   principes valent pour ces écrans.

## Le public

Un enfant de 2 ans et demi qui ne lit pas, sur téléphone en paysage et sur tablette. Gros
boutons (≥ 2 cm, soit ≥ 76 px CSS), taps seulement, tout est dit à voix haute, aucun son
négatif, aucune pénalité, rien qui fasse sortir par accident. Les touches parasites
(paume posée) ne doivent rien casser.

## À livrer

1. **Le projet** : Vite + TypeScript strict, `vite-plugin-pwa` (installable, hors ligne,
   plein écran paysage, icône), `base` relative pour GitHub Pages, workflow
   `.github/workflows/deploy.yml` (build + Pages). `npm test` = vitest + un test de fumée
   Playwright, le tout < 10 s. Playwright est préinstallé : n'installe pas de navigateur.
2. **`src/core/`** complet selon `ARCHITECTURE.md` : types (les deux sortes de jeux),
   registry, storage (une clé versionnée), wallet (gagner, payer, plafond du jour, défaut
   10 pièces/jour, gain 2, prix 1 — réglables), progress (niveau par compétence : +1 après
   5 réussites d'affilée, -1 après 3 erreurs dans une partie), voice (repris du memory :
   choix de la voix fr-FR, `cancel()` avant chaque phrase, file d'attente, `count(n)` qui
   compte avec un rythme lent), sound (WebAudio synthétisé comme les références : pièce,
   pop, bulle, bravo, petit tremblement doux ; plus `animal(id)` qui joue
   `public/sounds/animals/<id>.mp3`), session (5 manches, 5 étoiles, erreur = l'objet
   tremble, après 2 erreurs la bonne réponse brille, fin = fête du dragon puis pièces qui
   tombent une à une dans la tirelire en comptant), rng à graine.
3. **`src/ui/`** : `theme.css` (LE seul endroit des couleurs, tailles, rayons, ombres,
   polices — tiré des références), `choices.ts` (choisir parmi N : grosses cibles qui
   s'adaptent au nombre et à l'écran), étoiles, bouton retour (appui long 1 s pour quitter
   un jeu, pour éviter les sorties accidentelles), tirelire.
4. **`src/mascot/`** : le dragon, mascotte du projet — petit, rond, adorable, vert ou
   orange (à toi de juger avec la palette), dessiné en SVG **en pièces séparées** (corps,
   tête, yeux qui clignent, ailes, bras, queue, pattes) animées par le code (transform,
   Web Animations API). Jamais de suite d'images. Poses : repos (respire, cligne),
   écoute, réaction réussite (saut), réaction erreur douce (« hmm », penche la tête),
   indique (montre du bras). `celebrations/` : le mécanisme (liste + tirage sans répéter
   le précédent, 3 à 5 s, plein écran au-dessus du jeu) **et 3 numéros** : la guitare, le
   bisou (cœur qui vole vers l'écran), la danse. Les 7 autres seront faits par d'autres
   agents : rends l'ajout d'un numéro trivial (un fichier + une ligne) et documente-le
   en tête de `celebrations/index.ts`.
5. **`src/screens/`** : accueil (bouton « Jouer » plein écran au premier lancement, qui
   débloque la voix ; puis deux étagères « Jeux pour gagner » / « Jeux pour s'amuser »,
   la tirelire au milieu avec son solde en pièces dessinées ; un jeu trop cher est voilé
   et le dragon dit « Il te manque N pièces ! »), paiement (toucher la tirelire fait
   sauter les pièces une à une dans le jeu en comptant), **zone parent** (appui 3 s dans
   un coin : plafond du jour, gain et prix par jeu, jeux masqués, ajouter/retirer des
   pièces, progrès par compétence en phrases simples, remise à zéro).
6. **`src/content/`** : colors (les 10 : rouge, bleu, jaune, vert, marron, violet, rose,
   orange, noir, blanc), animals (emoji + nom dit + id de son ; les sons existent dans
   `tools/sons/animaux/gen/<id>/<id>.mp3` : vache, chat, chien, canard, mouton, cochon,
   coq, cheval, lion, elephant, singe, grenouille, chevre, oiseau, hibou, loup, poule,
   abeille — copie-les dans `public/sounds/animals/<id>.mp3`), objects par thème, words
   (ARTHUR, PAPA, MAMAN), shapes, emotions.
7. **Trois jeux qui prouvent les contrats** :
   - `games/eclate-chiffre/` (E3) en « choisis parmi N » : « Où est le 4 ? », des bulles
     numérotées ; niveaux 2 bulles parmi 1-3 → 3 parmi 1-5 → 4 parmi 1-9.
   - `games/memory/` : le memory de la référence, porté sur le contrat sur mesure,
     **jeu pour gagner** (2 paires → 3 → 4 → 6 selon le niveau). Garde ce qui fait son
     charme.
   - `games/billes/` : la course de billes de la référence, **jeu pour s'amuser**, 1
     pièce la course, fin naturelle à la fin de la course.
8. **`tools/check-style`** (script node lancé par `npm test`) : refuse toute couleur
   (`#…`, `rgb(`, `hsl(`) ou taille en `px` écrite hors de `src/ui/theme.css` et de
   `src/mascot/` (le dessin du dragon a le droit à ses couleurs, mais via des variables
   déclarées en tête de son fichier).
9. **`AGENTS.md` et `CLAUDE.md`** à la racine (courts) : comment construire, tester, la
   règle « un lot de jeu ne touche que son dossier + une ligne du registre », comment
   ajouter un jeu « choisis parmi N » pas à pas (avec `eclate-chiffre` comme exemple),
   comment ajouter un numéro de fête. Pense-les pour un agent qui écrira un jeu sans
   avoir lu ce brief.

## Vérification

- `npm run build` et `npm test` passent.
- **Regarde tes écrans** : captures Playwright en headless (jamais de fenêtre visible,
  quelqu'un utilise le PC) à 844×390 (téléphone paysage) et 1180×820 (tablette) : accueil,
  un jeu en cours, la fête du dragon (une image au milieu de chaque numéro), la zone
  parent. Ouvre-les et juge-les à l'œil contre les références ; corrige ce qui fait moins
  bien que les références. Laisse les captures finales dans `docs/captures/lot01/`
  (deviceScaleFactor 2), noms sans espaces.
- N'utilise pas `npm run dev` dans une fenêtre visible ; `vite preview` en arrière-plan
  pour les captures, et arrête-le ensuite.

## Commit et rapport

Commits sur `main`, fichiers nommés (jamais `git add -A`), message en français, terminé par
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Ne pousse rien (pas de remote).

Rapport final, court : ce qui est livré, ce que tu as vérifié (commandes et résultat),
ce que tu n'as pas pu vérifier, ce qui t'a gêné (et que tu n'as pas pu corriger
toi-même), et les chemins des captures.
