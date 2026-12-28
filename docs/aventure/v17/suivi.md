# V17, le premier canton : suivi

Chantier ouvert le 28/12/2026 à 10 h 14, sur la branche `v17-premier-canton` (dossier `~/Workspaces/raptor-drive-v17`).

« Implémenté » veut dire que le code existe. « Vérifié » veut dire mesuré ou joué dans le vrai navigateur. « Regardé » veut dire qu’une capture a été comparée aux illustrations. Rien de ce qui touche au plaisir de jeu, au tactile réel ou au son n’est validé ici.

## Pourquoi la V16 ne convainc pas

- Aucune surface n’a de relief : l’usure n’est qu’une couleur, la lumière n’accroche rien.
- Toutes les arêtes sont droites et du même arrondi : cela se lit comme du plastique moulé.
- Une façade est une grille de fenêtres identiques. Rien ne dit qui habite là.
- Le sol est un aplat, alors qu’il occupe la moitié de l’image au niveau du joueur.
- Pas de premier plan : sur les illustrations, un muret, un store ou une rampe cadre toujours la vue.

## Méthode retenue

1. **Volumes sculptés** (`src/architecture/clay/`) : murs, arches, ponts et rochers décrits par une distance, fondus les uns dans les autres, usés aux angles, puis transformés en maillage léger.
2. **Matières en relief** (`src/architecture/material.ts`, `public/textures/architecture/`) : textures libres de droits repeintes, avec couches qui s’écaillent.
3. **Compositions racontées** plutôt que tirage au sort des façades.
4. Capture, comparaison à l’illustration, correction, recommencer.

## Lots

État au 28/12, 22 h 45. Les notes de la colonne « État » sont celles de la première critique, avant correction ; les notes d’après sont plus bas.

| Lot | État | Où |
|---|---|---|
| A Bible artistique | livrée | `bible.md` |
| B Architecture | noyau sculpté, matières en relief, vingt maisons différentes : regardés, critiqués, corrigés | `src/architecture/clay`, `src/quarter/houses` |
| C Civilisation végétale | mobilier, étals, tuyaux, treuils, jarres et enseignes dans les trois villes ; pas de commerce où l’on entre | `src/quarter`, `src/cliff`, `src/harbour` |
| D Studio d’architecture | dix-huit types, trois plans chacun ; critique de 6,7 à 8,3/10, puis correction | `labs.html?architecture-lab` |
| E La Corolle | rue de l’Horloge parcourue à pied et en camion ; critique 7/10, puis correction. Le reste de la ville est un décor | `labs.html?quarter-lab` |
| F Les Balcons | parcourus ; critique 6,3/10, puis correction ; les deux portes reprises | `labs.html?cliff-lab` |
| F Port-à-Sec | parcouru ; critique 6,2/10, puis correction ; l’arrière des maisons repris | `labs.html?harbour-lab` |
| G Lumière | nuit, crépuscule, lampes, lune | `src/daylight.ts`, `src/look.ts` |
| H, I Canton | terrain, routes, villes et lieux posés ; parcouru en camion | `labs.html?canton-lab&free` |
| J, K À pied, santé, combat | implémentés, joués par un script | `labs.html?adventure-lab` |
| L Réhabilitation | relais des Trois-Gouttes en trois états ; barrage et moulin changent aussi le paysage | `labs.html?restoration-lab` |
| M Habitants | foule instanciée, scènes de groupe ; pas de vie selon l’heure | `src/folk/crowd.ts` |
| N Garage de Pete | trois états ; critique 6,8/10, puis correction | `labs.html?garage-lab` |
| O Véhicules | camion de Pete avec habitacle et cadrans ; six véhicules d’habitants, dont un autocar qui roule ; personne à leur bord | `public/models/oldtimer.glb`, `src/labs/dashboard.ts`, `vehicules.md` |
| P Situations | les six se jouent dans le canton, rejouées puis corrigées par un relecteur | `src/stories`, `situations/` |
| Q Histoire | livrée | `histoire.md`, `dialogues.md` |
| R Atlas, sauvegarde | implémentés, 23 contrôles | `src/atlas` |
| S Mode photo, galerie | livrés | `labs.html?gallery-lab` |

## Notes

Un relecteur qui n’a rien construit compare les captures aux illustrations.

| Vues | Première note | Après les ateliers |
|---|---|---|
| Villes (`critique-finale.json`) | 3,6 en V16 | 6,6 |
| Route, relais, garage | 4,1 en V16 | 5,9 |
| Les mêmes 45 vues, après une nouvelle passe (`critique-finale-2.json`) | 6,0 | 6,8 : 31 en hausse, 14 stables, aucune en baisse |

Les meilleures : le soir à Port-à-Sec et l’arrivée aux Balcons, 8. Les moins bonnes, à 6 ou moins : La Corolle vue de haut, l’aube, le relais vu de la route, trois vues de route. La troisième passe a été notée par un autre relecteur, plus sévère et qui n’avait pas lu les notes d’avant : **6,5 de moyenne** (`critique-finale-3.json`). Son verdict : un beau jeu dans les rues, à l’arrivée aux Balcons et au port le soir ; un prototype propre dès qu’on sort des villes, avec de grands sols vides et des compositions qui se répètent.

| Situation | Avant | Après |
|---|---|---|
| Première livraison | 5,5 | 7 |
| Moulin | 6,5 | 7,5 |
| Train | 6 | 7,5 |
| Poste | 6 | 7,5 |
| Bistrot | 6 | 7,5 |
| Barrage | 6 | 7,5 |

## Contrôles

- Trente contrôles sans navigateur passent, `npx tsc --noEmit` ne signale rien.
- Mode Libre : départ, conduite, changement de véhicule, montée et descente vérifiés sur le jeu construit ; aucun fichier du mode Aventure n’est demandé.
- Échecs communs à la V17 et à la version en ligne, donc antérieurs : `check-versions`, `check-touch`, `check-garage`, et les parties `walls` et `camera` de `check-foot` (le test ne sait pas lire un jeu construit). `check-travel` échoue des deux côtés quand la machine est chargée.
- Trente et une pages ouvertes sur le jeu construit (tous les laboratoires, dix lieux du canton de jour et de nuit) : aucune erreur dans la console.
- `check-online` échoue aussi sur la version en ligne d’avant : le script lit un champ que les Flétris n’ont pas.
- Jamais fait ici : écouter le son, jouer sur une vraie tablette, mesurer sur un PC ordinaire.

## Journal

- 28/12, 10 h 14 : état des lieux, captures de la V16 conservées pour l’avant/après.
- 11 h 55 : rue de l’Horloge assemblée, première critique indépendante.
- 12 h 42 à 13 h 50 : travail interrompu (limite d’utilisation), rien de perdu.
- 14 h : modèles reconstruits, les six lieux s’ouvrent à 164 images par seconde sur la tour, ateliers relancés.
- 17 h 10 à 19 h 08 : deuxième interruption. Reprise des six situations là où elles s’étaient arrêtées.
- 19 h 45 : menu des laboratoires complété, mode Libre contrôlé sur le jeu construit.
- 20 h : portes des Balcons (le goudron s’arrêtait net), arrière des maisons de Port-à-Sec, véhicules des habitants lancés.
- 21 h à 22 h 15 : critique des 45 vues, nouvelle passe, deuxième critique ; six véhicules d’habitants ; habitacle du camion refait.
- 22 h 30 : galerie de 45 vues V17 face à 26 vues V16, vignettes des laboratoires reprises.
- 22 h 40 : les contrôles du jeu construit trouvent une vraie panne, venue de la poste : Pete ne se dessinait plus dans une image intermédiaire, **mode Libre compris**. Corrigée, avec les trois autres matières qui avaient la même faiblesse. La chaussée devant La Corolle avait pris la matière du sable : corrigée aussi.
- 22 h 50 : le studio d’architecture restait bloqué au chargement une fois le jeu construit ; corrigé. Barrage relu, trois impasses supprimées.
- 22 h 55 : fluidité mesurée au calme sur la tour, en 1920 × 1080, en marchant ou en roulant dans six lieux : 6,1 ms par image en médiane (164 par seconde), 12 ms au pire centième, une pointe isolée de 42 à 49 ms par lieu. Jusqu’à 4 millions de triangles à La Corolle : un PC ordinaire ne suivra pas forcément, et il n’a pas été mesuré.
- 23 h 23 : première publication sur `main` (version 18), les six histoires rejouées avec succès sur le jeu construit.
- 23 h 30 à minuit : correction des défauts les plus visibles de la troisième critique (plaine verte autour de La Corolle, relais lisible de loin grâce à son château d’eau, brume des lointains, dalle de la gorge, couchant, barrage plus proche, camion posé au sol, bistrot). Galerie reprise. Ces corrections ont été regardées, **pas renotées**. La Corolle à l’arrivée passe à 4,8 millions de triangles, toujours 164 images par seconde sur la tour.
- `tools/play/first.mjs road --fresh` échoue par construction : il part du garage, à 151 m de la route. Sans `--fresh`, l’étape réussit.
