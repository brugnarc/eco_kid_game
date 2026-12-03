# Lot 10 — la voiture du dragon (`src/games/voiture/`)

Lire d'abord `briefs/commun-jeux.md`, `AGENTS.md`, puis la section « Rappels » en bas.
Demande de Rudy : Arthur (bientôt 3 ans) adore les voitures. Il emmène le petit dragon quelque
part. Jeu pour s'amuser (`kind: 'fun'`), 1 pièce, jeu sur mesure, en trois temps.

## 1. Choisir où aller

Une ville dessinée vue de haut, avec 3 grands lieux à toucher : **le coiffeur**, **les
courses**, **son copain Monsieur Licorne**. La voix demande : « Où veux-tu emmener petit
dragon ? ». Un toucher suffit : le lieu saute, son nom est dit, le dragon monte en voiture.

## 2. Conduire (environ 60 s de route, hors arrêts)

**Vue de derrière la voiture**, la route file vers l'horizon (perspective simple en canvas).
C'est choisi pour que gauche et droite à l'écran soient la gauche et la droite de l'enfant, et
pour tenir dans un téléphone en paysage. Le dragon se voit dans la voiture.

- La voiture avance toute seule. **Toucher à gauche ou à droite de la voiture la fait changer
  de voie.** Toucher la voiture : klaxon.
- **2×2 voies** par défaut (circulation à droite, voitures d'en face à gauche), avec un passage
  en **3×3 voies**. Il ne peut pas aller en face : la voiture se dandine et reste.
- **Un véhicule lent devant** (tracteur, camion-poubelle, bus) : la voiture ralentit toute seule
  derrière lui, sans choc possible. Il change de voie et le double. Toujours une voie libre.
- **3 virages** : la voiture s'arrête au carrefour, deux grosses flèches apparaissent, et un
  panneau montre la destination avec sa flèche. La voix dit « Tourne à gauche ! ». Mauvaise
  flèche : elle tremble, la voiture attend.
- **Des surprises** : étoiles à ramasser (comptées à voix haute), arc-en-ciel qui donne un
  turbo, une famille de canards qui traverse (la voiture s'arrête, coin-coin), un camion de
  pompiers qui double avec sa sirène. Chaque trajet en tire quelques-unes au hasard (`ctx.rng`).
- Un petit trajet en haut de l'écran montre le dragon qui approche de sa destination.
- **Aide** : après 2 erreurs ou 5 s bloqué (derrière un lent, à un carrefour), la bonne cible
  brille et une main 👆 la montre. Elle disparaît au toucher suivant.
- Rien ne peut être perdu : pas de choc, pas de hors-piste. S'il ne touche à rien, la main
  revient ; la voiture ne reste jamais bloquée pour de bon : après 15 s elle fait l'action seule.

## 3. L'arrivée : une petite scène de 8 à 10 s

Avec la classe `Dragon` (`src/mascot/dragon.ts`), animée par pièces, drôle et sans texte à lire :

- **coiffeur** : des cheveux poussent en pagaille, les ciseaux passent, et il ressort avec une
  coiffure rigolote (au moins 3, au hasard) devant un miroir ;
- **courses** : le caddie se remplit, trois articles comptés à voix haute, il repart avec un
  énorme sac ;
- **Monsieur Licorne** : un personnage à dessiner (SVG par pièces, rond et adorable, de la même
  famille que le dragon) ; ils se font un câlin puis jouent au ballon.

Puis `ctx.finish()`.

## Tests

Vitest sur le générateur de trajet (200 tirages par destination) : toujours une voie libre à
côté d'un véhicule lent, 3 virages, un passage en 3 voies, durée dans la cible. Fumée : choisir
un lieu, faire le trajet par taps (avec une mauvaise flèche), voir la scène, finir ; et un
trajet sans aucun toucher arrive quand même.

## Rappels (changements depuis `commun-jeux.md`)

- **Ton worktree doit contenir le dernier `main` local** : vérifie que ce brief y est. Sinon
  `git reset --hard main` avant de commencer (worktree neuf, rien à perdre). Puis `npm ci`.
- `docs/captures/` n'est pas suivi par git : ne commite aucune capture.
- Le bas de l'écran (hauteur `--gap`, plus le soleil qui avance) est pris par la barre du temps :
  rien d'important dessous.
- Le prénom vient de `src/core/child.ts`, jamais « Arthur » en dur.
- Couleurs du canvas : variables de `theme.css`. Tu peux y **ajouter** un groupe `--road-*`.
- Les véhicules sont vus de derrière (ou de face, en sens inverse) : pas d'emoji de profil,
  dessine-les. C'est ce qu'Arthur regardera le plus : soigne-les.
- 60 images/s sur un téléphone moyen : sprites préparés une fois, pas de SVG redessiné par image.
- Regarde tes captures (une suite d'images sur chaque moment), au téléphone d'abord.
- `?test` accélère le temps (×5) : `&speed=1` pour juger le rythme réel.
