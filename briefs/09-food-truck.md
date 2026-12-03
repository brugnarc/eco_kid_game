# Lot 09 — le food truck (`src/games/food-truck/`)

Lire d'abord `briefs/commun-jeux.md`, `AGENTS.md`, puis la section « Rappels » en bas.
Demande de Rudy : Arthur (bientôt 3 ans) aime aider à cuisiner. Il sert des clients dans un
camion. Jeu pour s'amuser (`kind: 'fun'`), 1 pièce, jeu sur mesure.

## L'écran

- **À droite, un tiers** : l'ouverture du camion (auvent rayé, comptoir). Un client animal
  arrive, commande, attend, mange, s'en va content. Sa commande reste affichée en images dans
  une bulle ; chaque plat servi y est coché.
- **À gauche, deux tiers** : la cuisine. **Un seul poste à la fois, en grand**, celui du plat
  en cours. Pas de cuisine entière à l'écran : au téléphone les cibles seraient trop petites.

## Les plats (peu d'étapes, une cible attendue à la fois)

- **Burger** : toucher le steak (il va sur la plaque, ça grésille) → toucher le steak pour le
  retourner → le pain du bas → le steak cuit → le fromage ou la salade (selon la commande) →
  le pain du haut, qui se pose avec un rebond.
- **Frites** : toucher les pommes de terre (elles deviennent des frites) → toucher le panier
  (il plonge, ça bulle) → toucher le panier quand elles sont dorées → **ketchup ou mayo**,
  selon la commande.
- **Boisson** : toucher le gobelet → **jus d'orange ou sirop de fraise**, selon la commande
  (il se remplit) → la paille.

Les vrais choix de l'enfant sont la garniture, la sauce et la boisson : il regarde la bulle du
client. Tout le reste est guidé. Rien ne brûle, rien ne refroidit, le client ne s'impatiente jamais.

## L'accompagnement (le cœur du jeu)

- Chaque étape est dite en une phrase courte (« Retourne le steak ! ») et passe par
  `ctx.setPrompt`. Pour un choix, la voix cite la commande : « Le chat veut du ketchup ! ».
- Mauvaise cible : elle tremble gentiment, rien d'autre. Pas de son négatif.
- **Après 2 erreurs ou 5 s sans toucher** : la bonne cible brille et une main 👆 la montre.
  La main disparaît au toucher suivant et repart à zéro à l'étape suivante.
- Le toucher pendant une cuisson (1,5 s au plus) fait un petit effet amusant, jamais une erreur.

## Le déroulé

3 clients, de plus en plus gourmands : un plat, deux plats, puis un menu complet. Environ 3 min
en tout. Animaux et garnitures tirés au hasard (`ctx.rng`), jamais deux fois le même client.
À la fin de chaque commande : le client croque, dit merci, des cœurs montent. Pas de pièces
gagnées (le jeu se paie, il ne rapporte pas). Puis `ctx.finish()`.

## Tests

Vitest : pour 200 commandes tirées, chaque étape a exactement une cible attendue, présente à
l'écran, et les choix correspondent à la commande. Fumée : une partie complète par taps, avec
une erreur au début et l'indice qui apparaît.

## Rappels (changements depuis `commun-jeux.md`)

- **Ton worktree doit contenir le dernier `main` local** : vérifie que ce brief y est. Sinon
  `git reset --hard main` avant de commencer (worktree neuf, rien à perdre). Puis `npm ci`.
- `docs/captures/` n'est pas suivi par git : ne commite aucune capture.
- Le bas de l'écran (hauteur `--gap`, plus le soleil qui avance) est pris par la barre du temps :
  rien d'important dessous. Le fond de l'écran change de couleur avec l'heure, reste lisible.
- Le prénom vient de `src/core/child.ts`, jamais « Arthur » en dur.
- Regarde tes captures à chaque étape de chaque plat, au téléphone d'abord. Les aliments
  doivent être appétissants et se reconnaître d'un coup d'œil : SVG par pièces, soignés.
- `?test` accélère le temps (×5) : `&speed=1` pour juger le rythme réel.
