# Lot 11 — les tirs au but du dragon (`src/games/foot/`)

Lire d'abord `briefs/commun-jeux.md`, `AGENTS.md`, puis la section « Rappels » en bas.
Demande de Rudy : Arthur (bientôt 3 ans) est fan de son ballon de foot. Jeu pour s'amuser
(`kind: 'fun'`), 1 pièce, jeu sur mesure, id `foot`, titre « Les tirs au but », icône ⚽.

## Le jeu

- Écran en paysage : **le but en haut** (large, il prend presque toute la largeur), **l'ours
  gardien** dedans, **le petit dragon en bas** avec un ballon de foot classique (blanc et noir)
  devant lui. Un peu de public et des fanions sur les côtés, sans encombrer.
- L'ours se balance doucement de gauche à droite dans son but, pour que l'endroit où il est
  compte.
- **Arthur touche un endroit du but.** Le dragon prend son élan, frappe, et le ballon part
  **exactement là où il a touché** (il rapetisse en vol, petite courbe, ombre au sol).
  Toucher ailleurs que dans le but : le dragon jongle une fois avec le ballon, rien d'autre.
- **L'ours plonge**, et la probabilité d'arrêt dépend de la distance entre le point visé et le
  centre de l'ours au moment du tir : **80 % s'il vise l'ours**, puis moins à mesure qu'il
  s'en éloigne, jusqu'à **environ 5 % dans les coins et contre les poteaux**. Une seule
  fonction pure `saveChance(distance)` (constantes nommées en tête de fichier, Rudy réglera en
  jouant), tirage par `ctx.rng`.
- **But** : le filet tremble, le public crie, confettis, le dragon fait une glissade à genoux
  et lève les bras. L'ours rate de façon drôle (il plonge trop tard, tombe sur les fesses).
  La voix : « But ! ».
- **Arrêt** : l'ours attrape le ballon et fait quelque chose de drôle (il le serre contre lui,
  bascule en arrière, le renvoie gentiment au dragon). Aucun son négatif. La voix, la première
  fois : « L'ours l'a attrapé ! Vise loin de l'ours ! », ensuite plus court (« Arrêté ! Encore ! »).
- **5 tirs.** En haut, 5 petits ballons : doré pour un but, gris pour un arrêt.
- **Fin** : 3 buts ou plus → une coupe arrive, le dragon la soulève sur un podium, le public
  chante. Moins de 3 → l'ours a gagné cette fois : l'ours et le dragon se tapent dans la main,
  la voix dit « Bien joué ! La prochaine fois, vise loin de l'ours ! ». Puis `ctx.finish()`.
  Rudy veut qu'il puisse ne pas gagner : c'est voulu, mais la défaite reste gentille.
- **Aide** : 5 s sans toucher → une main 👆 montre un coin du but, loin de l'ours, et la voix
  redit « Touche le but pour tirer ! ».

## Dessin

- L'ours : personnage neuf, SVG par pièces (tête, corps, bras, jambes, gants de gardien),
  rond et adorable, de la même famille que le dragon et que Monsieur Licorne
  (`src/games/voiture/licorne.ts` : regarde comment il est fait). Animé par pièces : se
  balance, plonge, attrape, tombe, tape dans la main.
- Le dragon : la classe `Dragon` (`src/mascot/dragon.ts`), animée par pièces. S'il lui manque
  une pose (élan, frappe, glissade), fais-la par transformations dans ton dossier, sans
  modifier `src/mascot/`.
- C'est ce qu'Arthur regardera : soigne le ballon, le but avec son filet, la frappe et les deux
  réactions de l'ours.

## Tests

Vitest : `saveChance` vaut 0,8 au centre de l'ours, décroît avec la distance, et reste vers
0,05 aux poteaux ; une simulation de 1000 tirs dans les coins donne au moins 85 % de buts, et
1000 tirs sur l'ours au plus 30 % de buts. Fumée : 5 touchers dans les coins du but, l'écran de
fin apparaît ; et une partie sans aucun toucher pendant 10 s montre la main d'aide.

## Rappels (changements depuis `commun-jeux.md`)

- **Ton worktree doit contenir le dernier `main` local** : vérifie que ce brief y est. Sinon
  `git reset --hard main` avant de commencer (worktree neuf, rien à perdre). Puis `npm ci`.
- `docs/captures/` n'est pas suivi par git : ne commite aucune capture.
- Le bas de l'écran (hauteur `--gap`, plus le soleil qui avance) est pris par la barre du temps :
  rien d'important dessous.
- Le prénom vient de `src/core/child.ts`, jamais « Arthur » en dur.
- Couleurs : variables de `theme.css`. Tu peux y **ajouter** un groupe `--foot-*`.
- Jeu sur mesure : modèle `src/games/voiture/game.ts` et `src/games/food-truck/`.
- Regarde tes captures (une suite d'images sur chaque moment : visée, frappe, but, arrêt, fin
  gagnée, fin perdue), au téléphone (844×390) d'abord.
- `?test` accélère le temps (×5) : `&speed=1` pour juger le rythme réel.
- La machine est très chargée par un autre projet : un test de fumée qui échoue une fois se
  relance avant de conclure.
