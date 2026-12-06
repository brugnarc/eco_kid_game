# Les jeux d'Arthur — brainstorm (2 déc. 2026)

Arthur, 2 ans et demi bientôt 3. Mini-jeux éducatifs qui rapportent des **dollarinos**,
dépensés dans des jeux « plaisir » (marble race…). Téléphone + tablette, page web.
Statut : brainstorm, rien de lancé. Gros lot prévu après le reset de 14 h.

## Contraintes d'un enfant de 2-3 ans (elles décident de tout)

- **Il ne lit pas** : toute consigne est dite à voix haute, rejouable en touchant un
  haut-parleur ou le personnage. Aucun texte nécessaire pour jouer.
- **Toucher simple** : des taps sur de grosses cibles (≥ 2 cm). Le glisser-déposer est
  difficile à cet âge — le réserver aux jeux « niveau 2 ». Pas d'appui long, pas de multitouch.
  Ignorer les touches parasites (paume posée sur l'écran).
- **Pas d'échec** : mauvaise réponse → l'objet tremble gentiment, aucune pénalité, aucun
  son négatif. Après 2 erreurs la bonne réponse brille (apprentissage sans erreur).
- **Parties courtes** : 5 manches ≈ 1-2 min, puis récompense. Fin visible (5 étoiles qui se
  remplissent).
- **Ne pas sortir par accident** : plein écran, bouton retour protégé ; zone parent derrière
  un appui de 3 s dans un coin (réglages, plafond du jour, progrès).
- Personnage et monnaie à nous (pas de personnages Bluey). NB : dans Bluey c'est
  « dollarbucks » — « dollarinos » est très bien, c'est le vôtre.

## La monnaie

- Une **tirelire** visible sur l'écran d'accueil ; les pièces tombent dedans avec un son.
- Proposition de taux : 1 jeu éducatif terminé (5 manches) = 2 dollarinos ; 1 course de
  billes = 1 dollarino. La partie plaisir a une fin naturelle (une course = une pièce).
- Payer = **compter les pièces** une à une à voix haute (« un, deux… ») : la dépense est
  elle-même un exercice de comptage.
- Plafond quotidien réglable côté parent (ex. 10 pièces / jour).

## Jeux éducatifs (par ordre de difficulté)

Chiffres et quantités
1. **Nourris l'animal** — « La girafe veut 3 pommes ! » Il touche les pommes une par une,
   chacune comptée à voix haute, la girafe mange. Correspondance terme à terme. *Le meilleur
   pour apprendre à compter.*
2. **Combien ?** — 1 à 3 objets puis 1 à 5, choisir entre 2 réponses (en points, puis en
   chiffres). Reconnaître une petite quantité d'un coup d'œil.
3. **Éclate le chiffre** — « Où est le 4 ? » des bulles avec des chiffres, toucher la bonne.
4. **Le plus grand tas** — quel panier a le plus de bonbons ?
5. Plus tard : relier chiffre et quantité, suite 1-2-3-? (le train des wagons).

Lettres et mots
6. **La lettre d'Arthur** — commencer par A, puis les lettres de son prénom. « Où est le A ? »
7. **Qui fait ce bruit ?** — cri d'animal → toucher l'animal (écoute, vocabulaire).
8. Plus tard : premier son d'un mot (« Ballon commence par B »), prénom à reconstituer.

Autour
9. **Range les couleurs** — l'objet rouge va dans la boîte rouge (tap sur la boîte).
10. **Suite de motifs** — rouge, bleu, rouge, … ? (pré-maths).
11. Puzzles de 2 à 4 pièces, grand / petit, formes.

Le **memory** peut être côté éducatif (mémoire) ou côté plaisir — à décider.

## Jeux plaisir (payants)

Marble race (existant), memory (existant ?), éclater des bulles / feu d'artifice, piano
d'animaux, construire son circuit de billes, lavage de voiture, la tirelire elle-même
(faire pleuvoir ses pièces).

## Difficulté adaptative + suivi parent

- Chaque compétence (chiffres 1-3, 1-5, reconnaissance de chaque chiffre, chaque lettre) a
  son niveau ; il monte après ~5 réussites d'affilée, redescend après des erreurs répétées.
  Arthur ne voit rien, il ne fait que jouer.
- Page parent : ce qu'il sait (ex. « reconnaît 1, 2, 3, 5 ; hésite sur 4 et 7 »).

## Technique

- **Un seul site statique**, installable sur l'écran d'accueil (PWA) : plein écran, hors
  ligne, sans application à publier. Hébergé sur GitHub Pages (HTTPS requis pour l'installation).
- Portefeuille et progrès en `localStorage` (par appareil ; synchro entre téléphone et
  tablette = plus tard, si besoin).
- Mise en page qui s'adapte : téléphone en paysage, tablette plus aérée.
- **Chaque jeu est un module** déclaré dans une liste (nom, icône, éducatif ou plaisir,
  prix/gain) : ajouter un jeu = ajouter un fichier, sans toucher au reste.
- Voix : pack de phrases enregistrées (chiffres 1-10, lettres, « Bravo Arthur ! ») —
  ElevenLabs, ou la voix d'un parent. La synthèse vocale du navigateur en secours.

## Décisions ouvertes

Tranché le 2 déc. :
- Hébergement : à mon choix → GitHub Pages en PWA, données en localStorage.
- Voix : celle du téléphone (speechSynthesis fr-FR).
- Cris d'animaux : ElevenLabs, un cri par consigne (script audio de Hameau réutilisé).
- Memory : « un jeu qui rapporte des pièces » → classé côté gain (à confirmer, la phrase
  était ambiguë).
- Premier lot : beaucoup plus ambitieux, plein de jeux. Propositions à valider une par une
  dans `propositions.html` (choix pré-réglés sur ma recommandation, export par copier-coller).

### Retour de Rudy sur `propositions.html` (2 déc.)

Tout selon mes recommandations (colonne « reco » de la page), sauf :
- **S5 mascotte : un dragon.**
- **E8 lettres** : en plus d'ARTHUR, les mots **PAPA** et **MAMAN**.
- **E12 émotions** : passe dans le premier lot.
- **E15 couleurs** : il en connaît beaucoup, toutes les exploiter (progressivement) :
  rouge, bleu, jaune, vert, marron, violet, rose, orange, noir, blanc.
- **P7 aquarium** : reste « plus tard », mais l'idée à garder : il **achète des poissons**
  avec ses pièces pour son aquarium, puis s'en occupe (nourrir…). Objectif à long terme.

### Animations de fête en fin de partie (demande du 2 déc.)

Arthur adore, dans un autre jeu, la petite animation rigolote de fin de partie (une taupe
qui joue de la guitare, lui fait un bisou…). « Ça compte beaucoup. »
- À chaque partie réussie (5 manches), **le dragon fait un petit numéro** de 3-5 s, tiré au
  hasard sans répéter le précédent : joue de la guitare, envoie un bisou, danse, jongle avec
  des pièces, éternue un feu d'artifice, fait une roulade, souffle des bulles en forme de
  cœur, tape du tambour, fait coucou caché derrière l'écran, s'envole en tournoyant.
- Animé **par pièces** (tête, ailes, bras, queue bougés par le code), pas d'images en suite.
- Une banque d'environ 10 numéros pour le premier lot ; en ajouter = ajouter une entrée.
- Petite réaction aussi à chaque bonne réponse (saut, clin d'œil), le grand numéro reste
  réservé à la fin de partie.

## Frictions

- Les deux jeux d'hier (memory, marble race) sont introuvables sous `C:\dev` : demander
  où ils sont (artefact claude.ai ? autre machine ?) avant de les intégrer au hub.
- (2 déc.) Projet déplacé de `C:\dev\projects\arthur` vers `C:\dev\eco_kid_game` (dossier
  créé par Rudy). Les deux jeux d'origine y sont, copiés sans espaces dans `references/`
  (un nom avec espace n'est pas un lien tapable).
- (lot 01) Un module qui exporte une fonction nommée `then` devient « thenable » : tout
  `await import()` de ce module pend sans erreur (vitest bloqué 90 s). Corrigé (`sayNext`),
  règle ajoutée dans `AGENTS.md`.
- (lot 01) `npm test` dure 12-14 s sur la machine partagée chargée, au-dessus de la cible
  de 10 s : les tests eux-mêmes font 1 à 5 s, le reste est le démarrage de Chromium et de
  Vite. Pas réglable dans le dépôt ; à remesurer machine calme.
- (lot 01) `npx` coûte 1 à 2 s par appel sur cette machine : les scripts appellent
  `node node_modules/...` directement.
- `python` dans Git Bash tombe sur l'alias du Microsoft Store : utiliser `py` ou
  `C:\Users\brugn\AppData\Local\Programs\Python\Python312\python.exe` (utile pour le
  script de sons ElevenLabs).

## Avancement

- 2 déc. : lot 01 (socle, dragon orange, accueil, tirelire, zone parent, eclate-chiffre,
  memory, billes) livré sur `main` (`ce35c03`), captures dans `docs/captures/lot01/`.
- 2 déc. : lots 02, 03, 04, 05, 07 lancés en parallèle (worktrees) ; lot 06 (piano,
  coloriage, lavage, autocollants) lancé dès qu'une place se libère. Ensuite : fusion,
  dépôt GitHub public + Pages.
- Décision : cible de 10 s de `npm test` gardée (12-14 s mesurés sur machine chargée).
- 2 déc. : lots 02, 03, 04, 05, 07 fusionnés sur `main` (25 jeux + 10 numéros du dragon).
  Reste : lot 06, puis un petit lot socle (`Round.onWin`, `ctx.setPrompt`, variables de
  thème ciel/feu, `tools/captures.mjs` générique et séquentiel), puis mise en ligne.
- Friction ouverte : les fumées Playwright échouent au hasard sous forte charge (une
  manche « ratée » alors que le toucher tombe sur la bonne cible ; 0 échec sur 35 à vide,
  plusieurs en pleine charge). Mesures prises : temps de test ×5 au lieu de ×20, attente
  10 s, 1 nouvel essai, 3 workers. Pas de cause trouvée dans le jeu : à rejouer sur PC
  calme avant de conclure.
- 2 déc. : lot 06 fusionné. **En ligne** : https://brugnarc.github.io/eco_kid_game/
  (dépôt public brugnarc/eco_kid_game). Publier = `bash tools/publish.sh "message"` :
  pousse un instantané de `main` sans l'historique local (qui contient 80 Mo de captures).
  24 jeux (17 pour gagner, 7 pour s'amuser), vérifiés chargés en ligne sans erreur.
  Lot 08 (crochets du socle + gameData) en cours, à fusionner puis republier.
- 2 déc. : lot 08 fusionné et publié (haut-parleur dans tous les jeux, `onWin`,
  `gameData`, galeries gardées à la remise à zéro). Tous les tests verts (105 + 36 fumées).
  Worktrees des agents supprimés (leurs captures avec : celles de main restent sous
  `docs/captures/`). Prochaine étape : retours de Rudy après essai avec Arthur.
- 2 déc. : **plus de limite de pièces par jour** (demande de Rudy) : réglage retiré de la
  zone parent, qui affiche seulement « Gagné aujourd'hui ». Verrou enfant ajouté
  (`src/core/lock.ts` : plein écran repris au toucher, zoom bloqué) ; le reste passe par
  Accès guidé (iOS) / Épinglage d'écran (Android).
- 2 déc. : retours d'essai. Boutons de l'accueil trop capricieux après la correction du
  défilement → on lance si l'étagère n'a pas défilé (tolérance 60 px). Fusée : chaque
  appui fait avancer le compte à rebours. Mises à jour PWA vérifiées au retour sur l'appli
  et appliquées à l'accueil (le téléphone gardait l'ancienne version avec la limite).
  Cadeau unique de 30 pièces par appareil (liste `GIFTS` dans `src/main.ts`).
- 3 déc. : **temps de jeu par session** (`src/core/playtime.ts`, `src/screens/pause.ts`) :
  30 min par défaut, réglable dans la zone parent (0 = sans limite), code 1234. Seul le temps
  à l'écran compte, il survit à un rechargement, et repart à zéro après 1 h sans jouer (sauf
  si le temps est écoulé : il faut le code). Un soleil avance vers la lune en bas de l'écran,
  rappels à 5 et 1 min, la partie en cours a 5 min pour finir. Raconté comme le dragon qui a
  sommeil et demande un bisou, jamais comme une punition (Rudy).
- 3 déc. : course de billes, consigne dite et montrée aux 2 premières courses seulement.

- 3 déc. : **prénom réglable** dans la zone parent (`src/core/child.ts`, défaut Arthur) : phrases, écran de démarrage et jeu des lettres le suivent. Le fond passe du turquoise au soir orange puis à la nuit violette selon le temps de jeu (`src/ui/sun-bar.ts`).
- 3 déc. : publier ce site (`tools/publish.sh`) est autorisé sans redemander (Rudy), même si les sauvegardes GitHub des autres projets sont suspendues.
- 3 déc. : deux jeux pour s'amuser demandés par Rudy, lancés en parallèle : food truck (`briefs/09-food-truck.md`) et voiture du dragon (`briefs/10-voiture.md`).
- 3 déc. : food truck (`games/food-truck/`) et voiture du dragon (`games/voiture/`) fusionnés, tous les tests verts (117 + 44). À vérifier sur le téléphone : fluidité de la voiture, voix, sons. Idée en attente : choisir sa voiture avant de partir.
- 4 déc. : voiture, Arthur attendait la flèche pour changer de voie (elle n'arrivait qu'après 5 s de blocage : il avait appris à l'attendre). Sur la route, plus de flèche : la voie libre d'à côté brille dès qu'il est coincé derrière un véhicule, et seulement là (brillance permanente essayée et refusée par Rudy) ; la main reste le secours après 5 s. Flèches gardées aux carrefours. À confirmer avec Arthur.
- 5 déc. : **tirs au but** (`games/foot/`, lot 11, agent Opus) : ours gardien, arrêt à 80 % sur l'ours et vers 5 % dans les coins (Rudy veut qu'il puisse perdre), 5 tirs, coupe dès 3 buts. Son `crowd` ajouté au socle. Question ouverte de Rudy : la règle « jamais d'échec » laisse gagner les pièces en tapant au hasard (vu au train) ; proposé : pièces selon les réponses justes du premier coup, choix figés et mélangés après une erreur, aide seulement sur inactivité, niveau 1 du train à revoir.
- 6 déc. : **lenteur sur la vieille tablette d'Arthur**. `tools/perf.mjs` mesure chaque écran avec le processeur ralenti (×6). Pires : voiture (le canvas redessine ~2,5 fois sa surface par image), billes, feu d'artifice, train. Corrigé : `src/core/pace.ts`, la finesse du canvas (voiture, billes) baisse par paliers jusqu'à 0,5 quand l'appareil ne suit pas ; voiture ×6 de 15 à 35 images/s ; sprites réduits à l'avance (sans gain mesuré). Feu d'artifice et train (DOM/CSS) pas traités : PC à 100 % pendant la session, mesures non concluantes.
- Friction : un `vite preview` resté ouvert (taskkill d'un script) bloque tout autre preview du dépôt ; `tools/perf.mjs` affiche maintenant l'erreur au lieu d'une URL « undefined ».
- 6 déc. : foot, le but ramait sur la tablette. Cause mesurée (processeur ×12, en coupant chaque élément) : les ~50 supporters animés un par un dans le même SVG faisaient redessiner la scène à chaque image. Le public est maintenant deux calques qui bougent d'un bloc (`crowdMarkup`) : environ 2 fois plus d'images pendant un but. Leçon pour les jeux en SVG : ne jamais animer des dizaines d'éléments à l'intérieur d'un grand SVG, faire un calque à part.
