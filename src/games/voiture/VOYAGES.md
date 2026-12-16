# Voyages du dragon

Une pièce donne accès à la ville, au garage, à l'album et au trajet complet.
Les trois destinations historiques sont en première page. Le dé privilégie
un lieu encore inconnu. Un véhicule de métier lance ses trois étapes à
chaque départ jusqu'au prochain changement de véhicule.

## Parcours de contrôle

1. **Décors** — 12 paysages. Vérifier la lisibilité des étoiles, des voies
   et des panneaux de jour, de nuit et sous la neige. Les deux premières
   sections partagent un paysage, le dernier correspond à la destination.
2. **Rencontres** — 20 véhicules spéciaux et 34 surprises. Toucher la voiture
   près du bus, de la vache ou de Monsieur Licorne pour obtenir une réponse.
3. **Conduite** — carrefours 1 et 3 guidés, carrefour 2 libre. Un arrêt parmi
   feu, train, plein, lavage, pont, bac, roue, chantier, pluie et parking.
   Les aides interviennent après deux essais ou cinq secondes. Le jeu agit
   seul après quinze secondes sur chaque choix.
4. **Arrivées** — 20 activités. Vérifier notamment coiffure, premier fruit,
   ballon, œufs, pizza en trois gestes et câlin familial.
5. **Garage** — 14 véhicules. Vérifier peinture, pneus, autocollants et
   klaxons. Toucher la voiture de course déclenche le turbo.
6. **Missions** — bus, pompiers, livraison, dépannage, tracteur, glaces,
   ambulance, police et pelleteuse. Les passagers montent successivement
   et descendent à destination.
7. **Album** — toucher une découverte pour l'entendre. Le carnet et le
   véhicule passent par le stockage du jeu. L'historique de tirage est
   limité à 19 identifiants.

## Reproduire un cas

En mode test uniquement, les paramètres facultatifs `visit`, `car`, `world`,
`event` et `stop` reprennent les clés du catalogue `src/content/voiture.ts`.
`visit` ouvre la bonne page de la ville. `stop` fixe aussi la bifurcation
forêt/plage pour qu'un choix de station ne remplace pas l'arrêt testé.

- `?test&game=voiture&seed=2&speed=1&visit=plage&car=bus&stop=lavage`
- `?test&game=voiture&seed=4&speed=1&world=nuit&event=vache&stop=train`

`npm test` vérifie la génération et les parcours tactiles. Pour la fluidité,
`node tools/perf.mjs 6 voiture` donne une première mesure. Comparer aussi
à taille de canvas identique et distinguer le chargement, la conduite et
les pauses. La boucle de conduite est suspendue pendant les interactions.
Le processeur ralenti ne reproduit ni la mémoire ni le GPU de la tablette.
