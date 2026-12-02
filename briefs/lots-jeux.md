# Lots de jeux 02 à 07 — ce que fait chaque jeu

Lire d'abord `briefs/commun-jeux.md`. Chaque jeu pour gagner : 5 manches par partie, gain
par défaut 2 pièces, difficulté suivie par une compétence de `core/progress`. Chaque jeu
pour s'amuser : prix 1 pièce, une fin naturelle (durée ou objectif), puis retour accueil.
Les niveaux montent seuls (socle) ; tu définis ce que chaque niveau contient.

## Lot 02 — chiffres (tous en « choisis parmi N »)

- **combien** (E2) « Combien ? » : des objets (emoji) apparaissent, « Combien il y a de
  pommes ? » ; 2 réponses. Niveaux : 1-3 objets, réponses en points (dés) → 1-5 en
  points → 1-5 en chiffres → 3 réponses. Compétence `quantite`.
- **doigts** (E4) « Les doigts » : une main (SVG simple, doigts levés) montre N ; il
  touche le chiffre. Niveaux 1-3 → 1-5 → 6-10 avec deux mains. Compétence `doigts`.
- **plus-gros-tas** (E5) : deux paniers d'objets, « Lequel a le plus de bonbons ? ».
  Niveaux : écart évident (1 vs 5) → proche (3 vs 4) → « le moins » mêlé au « le plus ».
  Compétence `comparer`.
- **train** (E6) « Le train des chiffres » : wagons 1, 2, 3, ? — il touche le chiffre
  manquant parmi 2-3, le train part en sifflant. Niveaux : manque le dernier jusqu'à 5 →
  manque au milieu → jusqu'à 10. Compétence `suite-nombres`.

## Lot 03 — lettres et langage

- **lettres** (E8) « La lettre d'Arthur » : « Où est le A ? » parmi des lettres (grosses
  capitales). Niveaux : A contre une lettre très différente → 3 lettres → les lettres
  d'ARTHUR → celles de PAPA et MAMAN. Quand toutes les lettres d'un mot sont trouvées
  dans la partie, le mot s'écrit en grand et est dit (« ARTHUR ! »). Compétence
  `lettres`, avec le suivi par lettre visible dans la zone parent si le socle le permet.
- **cris** (E9) « Qui fait ce bruit ? » : le cri joue (`sound.animal(id)`), il touche le
  bon animal parmi 2 puis 3 ; bouton haut-parleur pour réécouter ; le nom est dit après la
  bonne réponse. Compétence `animaux`.
- **montre-moi** (E10) « Montre-moi la banane » parmi 3 images d'objets du quotidien.
  Thèmes : fruits, véhicules, vêtements, maison, corps (visage : nez, yeux, bouche,
  oreilles — un visage SVG dont on touche la partie). Compétence `vocabulaire`.
- **emotions** (E12) « Qui est content ? » : visages (SVG simples et expressifs, pas
  d'emoji trop petits) content, triste, en colère, surpris, peur, fatigué. Niveaux :
  content/triste → + colère, surpris → tous. Compétence `emotions`.

## Lot 04 — logique et observation (tous en « choisis parmi N »)

- **couleurs** (E15) « Range les couleurs » : un objet d'une couleur apparaît, il touche
  la boîte de la même couleur ; la couleur est dite après. Les 10 couleurs de
  `content/colors`, introduites peu à peu : rouge/bleu/jaune → + vert, orange → + rose,
  violet, marron → + noir, blanc. Compétence `couleurs`.
- **formes** (E16) : une forme, il touche le trou où elle rentre. Rond, carré, triangle →
  + étoile, cœur, ovale. Compétence `formes`.
- **grand-petit** (E17) « Touche le plus grand éléphant » : 2 tailles très différentes →
  3 tailles → « le plus petit » mêlé. Compétence `tailles`.
- **motifs** (E18) « Qu'est-ce qui vient après ? » : AB → AAB → ABC, couleurs puis
  animaux. Compétence `motifs`.
- **intrus** (E19) « Lequel n'est pas pareil ? » : 3 pareils + 1 différent ; très
  différent (catégorie) → plus subtil (couleur, taille). Compétence `intrus`.
- **ombres** (E20) « Quelle ombre va avec ? » : un objet en couleur, 2 puis 3 silhouettes
  noires (l'emoji en filtre `brightness(0)`). Compétence `ombres`.

## Lot 05 — jeux sur mesure à manipuler

- **nourris** (E1, pour gagner) « Nourris l'animal » : « La girafe veut 3 pommes ! » ; il
  touche les pommes une par une, chacune vole dans la bouche et est comptée à voix haute
  (« une, deux, trois ! ») ; au bon nombre l'animal croque et se réjouit ; s'il en donne
  une de trop, « Oh ! J'en voulais 3 » et il en rend une (jamais d'échec). Décors en
  rotation : girafe/pommes, lapin/carottes, chat/poissons, gâteau/bougies. Niveaux
  jusqu'à 3 → 5 → 10. Compétence `compter`. **Le jeu le plus important du projet** pour
  apprendre à compter : soigne-le.
- **fusee** (P10, pour s'amuser) : une fusée sur sa rampe, compte à rebours dit
  lentement « 5, 4, 3, 2, 1… », les chiffres s'affichent en grand, puis il appuie sur un
  gros bouton rouge : décollage, fumée, la fusée traverse le ciel, étoiles. 3 lancements
  pour 1 pièce.
- **feu-artifice** (P2, pour s'amuser) : chaque toucher lance une fusée qui explose en
  couleurs à l'endroit touché (particules canvas, son WebAudio), pendant 60 s, puis un
  bouquet final.

## Lot 06 — jeux pour s'amuser

- **piano** (P3) « Le piano des animaux » : 6 à 8 grosses touches colorées, chacune un
  animal et son cri (`sound.animal`) ; un bouton bascule en notes de musique (WebAudio).
  Durée 2 min.
- **coloriage** (P4) « Coloriage magique » : 6 dessins SVG simples à grandes zones
  (dragon, voiture, maison, poisson, fleur, fusée) ; palette des 10 couleurs ; toucher une
  zone la remplit (petit effet). Fini quand toutes les zones sont coloriées (ou bouton
  « fini ») : le dessin rejoint une galerie gardée par le socle de stockage (clé du jeu).
  1 pièce par dessin.
- **lavage** (P5) « Lavage de voiture » : la voiture est couverte de boue (calque
  canvas) ; il frotte avec le doigt pour l'effacer (le seul jeu où l'on glisse le doigt :
  c'est du frottement libre, pas un glisser-déposer) ; à 90 % nettoyée elle brille et
  klaxonne. Variantes : le chien plein de boue, le trésor sous le sable. 1 pièce.
- **autocollants** (P6) « L'album d'autocollants » : 3 décors (ferme, espace, mer) ;
  1 pièce = 3 autocollants tirés au hasard (emoji) qui arrivent dans une pochette ; il
  touche un autocollant puis touche l'endroit du décor où le poser (pas de glisser). Les
  décors remplis sont gardés. Objectif long : remplir son album.

## Lot 07 — les 7 numéros de fête du dragon

Dans `src/mascot/celebrations/`, un fichier par numéro, selon le mode d'emploi en tête de
`celebrations/index.ts` et sur le modèle des 3 existants : **jongle avec des pièces,
éternue un feu d'artifice, fait une roulade, souffle des bulles en cœur, tape du tambour,
fait coucou caché derrière l'écran, s'envole en tournoyant.** 3 à 5 s chacun, drôles,
lisibles par un enfant de 2 ans, animés par pièces. Une capture au milieu de chaque
numéro. Tu peux ajouter dans le dessin du dragon les accessoires nécessaires (tambour…)
dans tes fichiers de numéro, sans modifier `dragon.ts` ; si une pose manque, décris-la
dans le rapport.
