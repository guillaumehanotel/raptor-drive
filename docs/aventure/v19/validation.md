# Validation : ce qui a été vérifié, et comment

**Les trois villes n’ont aucune porte habitée sans chemin, et chaque rue, escalier et passerelle a été réellement parcouru dans le moteur avec le corps de Pete : 3 078 parcours, 136,6 km, zéro arrêt.** Les contrôles sont des outils qu’on relance en une commande ; aucun de ces chiffres n’est une estimation.

## Deux contrôles par ville

1. **Sur le plan** (`node tools/v19/city.mjs check <ville>`). Le plan est un graphe : les carrefours sont des nœuds, les tronçons des arêtes. L’outil part des entrées de la ville et propage quatre voyageurs : une voiture (pente de 17 % au plus), un piéton (30 %, escaliers jusqu’à 90 %), le personnel de service, et Pete avec son grappin. Chaque bâtiment reçoit le voyageur le plus ordinaire qui atteint sa porte. Il relève aussi les rues sans issue, les îlots coupés du reste, les pentes trop fortes, les portes dans un mur, les bâtiments posés sur une rue.
2. **Dans le moteur** (panneau « Parcours » du laboratoire, ou `PROBE=1` dans `tools/v19/shots-town.mjs`). Une capsule aux dimensions de Pete (27 cm de rayon, 1,34 m de haut), avec ses vrais réglages (marche de 34 cm, pente de 0,87), marche chaque chemin dans les deux sens sur le sol réellement construit. Un arrêt est marqué en rouge, avec ce qui le cause.

Le second contrôle a trouvé ce que le premier ne pouvait pas voir : quatorze arrêts au premier passage à Port-à-Sec (pied de passerelle posé sur un parement, garde-corps en travers d’une rue, dalle trop longue pour le moteur physique). Tous sont corrigés.

## Résultats

| | La Corolle | Les Balcons | Port-à-Sec |
|---|---:|---:|---:|
| Bâtiments | 2 849 | 848 | 1 012 |
| dont habités | 1 350 | 249 | 415 |
| Portes atteintes en voiture | 1 948 | 334 | 838 |
| Portes atteintes à pied seulement | 901 | 510 | 160 |
| Portes atteintes par Pete seul | 0 | 4 | 0 |
| Portes atteintes par personne | 0 | 0 | 14 |
| **Portes habitées sans chemin ordinaire** | **0** | **0** | **0** |
| Fautes du contrôle sur plan | 0 | 0 | 0 |
| Parcours marchés dans le moteur | 1 206 | 1 122 | 750 |
| Distance marchée | 60,47 km | 36,10 km | 40,04 km |
| Arrêts | 0 | 0 | 0 |
| Paliers de machine perdus | 0 sur 2 | 0 sur 22 | 0 sur 5 |

- **Les quatre portes « Pete seul » des Balcons** sont quatre maisons en ruine des Hautes : « le glissement de l’an 9 a emporté la rue, personne n’y est retourné ». Personne n’y habite ; c’est une cachette à atteindre au grappin.
- **Les quatorze portes « personne » de Port-à-Sec** ne sont pas des logements : la Promise (une coque nue sur sa cale, sans pont ni échelle), une jambe du Portique et les grues à l’arrêt, dont l’échelle de service est cadenassée. Chacun porte sa raison dans le plan.

Les cartes d’accès, bâtiment par bâtiment :

![Accès des Balcons](img/balcons-acces.webp)
![Accès de La Corolle](img/corolle-acces.webp)
![Accès de Port-à-Sec](img/port-acces.webp)

## Le territoire

- `node tools/v19/world.mjs check` : les trois cartes se construisent sans aucun avertissement ; chaque bourg, village et relais est sur une route ou une piste.
- `node tools/v19/road.mjs check` : chaque liaison est mesurée dans les deux sens ([routes](routes.md)).
- Au volant dans le laboratoire, la Grande Route de l’ouest a été parcourue en vues fixes à onze endroits, dans les deux sens.

## Validation visuelle

Les planches des fiches de ville ne sont pas des points de vue choisis : la tournée passe par une liste de points fixes, à hauteur d’œil, dans toutes les directions. Chaque fiche montre une planche des vues ingrates. Les pires constats :

| Ville | Pire vue | Cause |
|---|---|---|
| La Corolle | Les Confins et les cœurs d’îlot : de grands sols nus | Les rangées bordent les rues ; l’intérieur des îlots n’est pas encore rempli (cours, jardins, appentis). |
| Les Balcons | Le plateau derrière la Ville-Haute | La ville s’arrête net ; il manque une périphérie (remises, enclos, décharge). |
| Port-à-Sec | Les Quais Perdus vus du sel | De longs quais vides : voulu, mais il y manque les petits objets (bouées, ancres, wagonnets). |

## Ce qui n’a pas été vérifié

- **Le véhicule dans les villes** : les rues carrossables sont contrôlées sur plan (largeur, pente), et le pick-up a été posé et conduit à quelques entrées, mais aucune sonde ne roule chaque rue comme la capsule marche chaque chemin.
- **Les performances sur un PC ordinaire** : les blockouts tournent à environ 130 images par seconde sur la tour ; rien n’a été mesuré sur le portable.
- **Les bourgs et villages** : placés et figurés, pas encore dessinés, donc pas contrôlés.
- **Les liaisons autres que la Grande Route de l’ouest** : mesurées, pas encore corrigées.
