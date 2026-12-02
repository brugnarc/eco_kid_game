# CLAUDE.md

Tout est dans `AGENTS.md` (commandes, règles, ajouter un jeu ou un numéro de fête) et
`ARCHITECTURE.md` (contrats). Les lire avant de toucher au code.

Rappels qui comptent le plus :
- un lot de jeu ne modifie que `src/games/<id>/` + une ligne de `src/core/registry.ts` ;
- aucune couleur ni px hors de `src/ui/theme.css` (`npm test` le vérifie) ;
- machine partagée : tests et captures en headless uniquement, jamais de fenêtre visible.
