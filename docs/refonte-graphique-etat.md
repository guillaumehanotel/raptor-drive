# Refonte graphique : état au 27/12/2026 (soir)

La page à lire en premier. Elle remplace le classement des lots de [passation-refonte-codex.md](passation-refonte-codex.md)
(section D), arrêté le matin du 27/12 : Codex puis Claude ont continué depuis. **Publiée le 27/12/2026 à la demande de Guillaume**, avec le style
`contrast` par défaut (`USUAL` dans `src/look.ts`). Le relief de la génération 5 est donc figé : le changer demande `gen=6`.

- **Implémenté** : le code est branché et tourne. **Testé** : tests, compilation, shaders sans erreur sur la vraie carte.
- **Vu** : une image a été regardée pour vérifier que le système marche. Ce n'est **pas** une validation artistique.
- **Mesuré** : chiffre pris sur le portable de référence (i7-8665U, Intel UHD 620). La campagne visuelle
  de [validation-visuelle-a-faire.md](validation-visuelle-a-faire.md) reste à faire, après publication.

## Ce qui a changé depuis la passation

| Lots | Quoi | Où | Implémenté | Testé | Vu | Mesuré |
|---|---|---|---|---|---|---|
| 33, 37, 38 | Un seul vent pour le sable, les plantes, les nuages et la poussière ; rafales, tourbillons, feuilles emportées | `src/wind.ts`, `src/plumes.ts` | oui | oui | en partie | 0,11 ms (panaches) |
| 22, 34, 43 | Crêtes, creux et exposition au vent calculés par point du sol | `src/surface-masks.ts` | oui | oui | en partie | compris dans le sol |
| 35 | Panaches sur les hautes crêtes | `src/plumes.ts` | oui | oui | en partie | 0,11 ms |
| 24, 25, 31, 39 | Grandes rides, quartz, fondus entre matières, air chaud | `src/ground.ts`, `src/ground-detail.ts` | oui | oui | en partie | compris dans le sol |
| 12, 14, 20, 21, 95 | Aube, couchant, voie lactée, météores | `src/atmosphere.ts`, `src/sky.ts`, `src/look.ts` | oui | oui | non | ciel entier : 0,3 à 0,4 ms |
| 15 | Épaisseur des nuages propre à chaque désert | `src/clouds.ts`, `src/look.ts` | oui | oui | de jour, six vues | 0,9 ms (cumulus) |
| 32 | Traces de pneus et de pas qui s'effacent selon le sol et la pluie | `src/tracks.ts` | oui | oui | non | 0,6 ms environ |
| 51 | Ombres d'objets plaquées sur la pente | `src/props.ts` | oui | oui | en partie | — |
| 61 | Lumière du lieu sur Pete et les Flétris | `src/character-light.ts` | oui | oui | non | — |
| 59, 60 | Poussière du lieu sur les bâtiments et les épaves | `src/dust.ts` | oui | oui | huit lieux | — |
| 45, 46, 62, 63, 88, 96 | Corniches, racines qui convergent, voûtes du Chiendent, sol contaminé | `src/monument-forms.ts`, `src/landmarks.ts` | oui | oui | en partie | 12 % du calcul de terrain |
| 89, 93 | Neuf paysages composés, un par idée (puits, aiguilles, balcon, delta, oasis morte, avenue des géants…) | `src/tableaux.ts` | oui | oui | oui | — |
| 90 | Routes qui visent un grand relief, terre-plein net | `src/routes.ts`, `src/atlas.ts` | oui | oui | en partie | — |
| 84 | Rives, salars et cratères peuplés | `src/scatter.ts`, `src/desert-relics.ts` | oui | oui | en partie | — |
| 52, 53, 54, 56 | Reconstruction dans le temps (`temporal`) et diffusion des lumières fortes (`glow`), coupées par défaut | `src/reconstruction.ts` | oui | oui | en partie | non |
| 57 | Sol léger de jour, au sec, loin de l'eau : même image | `src/ground.ts` (`LEAN_GROUND`) | oui | au pixel près | oui | −1 ms |
| 58 | « Auto » retire dans l'ordre : panaches, nuages, cailloux de près, puis la netteté | `src/landscape.ts`, `src/resolution.ts` | oui | oui | oui | −1,2 à −1,5 ms pour les cailloux |

Les lots 00 à 11, 13, 16 à 19, 23, 26 à 30, 36, 41, 42, 44, 47, 48, 75 à 83, 85 à 87, 91, 92, 94, 97 et 98 gardent la fiche de la passation.

## Retours de Guillaume après la publication

- Nouvelles couleurs : validées.
- Ombre des dunes trop noire au lever, au coucher et la nuit : la lumière du ciel (`ambient` dans `src/look.ts`) y est doublée,
  avec une valeur `low` pour le soleil à l'horizon. Rien ne change quand le soleil est à plus de 14° (environ 6 h 20 à 17 h 40).
- Créatures presque noires au crépuscule et la nuit : les peaux sombres (aubergine, radis noir) reçoivent un peu de lumière du ciel (`uDuskFill`,
  `src/character-light.ts`), nulle au-dessus de 14° de soleil. Les peaux claires ne changent presque pas.
- Poncho enfoncé dans le dossier du Sandshark : Pete est assis 7 cm plus en avant (`SEATS`, `src/rider.ts`).

## Encore ouvert

| Lot | Ce qui manque | Pourquoi ce n'est pas fait |
|---|---|---|
| 49, 50 | Ombres fixes gardées d'une image à l'autre | À 300 km/h la carte se périme sans cesse ; les ombres ne coûtent que 0,5 ms |
| 40 | Lumière et particules réglées ensemble pendant la pluie et l'orage | Partiel : l'arrêt du sable sous la pluie y est, l'accord des couleurs demande un œil |
| 55 | Choix de l'anticrénelage | Se juge à l'écran, en roulant |
| 64 | Désert qui guérit | Dépend du scénario : rien à dessiner avant de savoir ce qui guérit |
| 19 | « Mesa fantôme » au loin | Défaut d'avant la refonte, cause non trouvée |
| 45 | Vieilles formes de `formations.ts` (rampe, lacets, fer à cheval) | Pas redessinées en génération 5 |
| 91 | Sol pâle du Mojave entre les bois | Les arbustes y répondent en partie |
| 65 à 71 | Campagne de validation | Reportée sur consigne |

## Performances sur le portable de référence

Trajet de 1,5 km à 300 km/h, monde 177, image calculée en 960×540, sans zombies, passages les plus calmes :

| | Images/s | Carte graphique | JavaScript | Calcul du terrain |
|---|---:|---:|---:|---:|
| Jeu publié avant la refonte (génération 4) | 57 | 11,1 ms | 10,3 ms | 270 ms/s |
| Branche, le matin (`5457310`) | 42 | 15,6 ms | 14,2 ms | 443 ms/s |
| Branche, tous les effets | 45,5 | 14,3 ms | 13,7 ms | 445 ms/s |
| Branche, réglage réduit par « Auto » | 47,4 | 13,2 ms | 14,7 ms | 490 ms/s |

- **La refonte reste 17 à 20 % plus lente que le jeu publié sur cette machine.** C'est le premier chantier à poursuivre.
- Une seule série, avec d'autres programmes en marche (7 à 17 % du processeur) : bon ordre de grandeur, à refaire au calme.
- Le dernier allègement du décor (un tiers plus vite) n'est pas dans ces chiffres.
- Trajet long (12 km, dernière version, tous les effets) : 48,4 images/s en moyenne, un seul passage. **Aucune fuite de mémoire** (lot 72) : 1 109 → 1 055
  géométries, 370 textures et 232 programmes constants, mémoire JavaScript 276 → 231 Mo.
- Première visite, cache du pilote vide : 49 s de chargement pour le jeu publié, 69 s pour la branche. Les visites suivantes : 14 à 18 s.
- Le surcoût vient du sol (environ 1,6 ms), réparti en petites parts, puis des sommets, du décor et du terrain.

## Pièges trouvés en mesurant

- three.js dessine les matières dans l'ordre où elles sont créées. Une matière de sol proche créée tard passe après le lointain
  qu'elle cache : 1 ms perdue. D'où l'ordre de création dans `GroundMaterials`.
- Le coût d'un shader de sol ne descend pas morceau par morceau : il tombe d'un coup quand assez de choses en sortent.
- `tools/frame-cost.mjs` (une image figée) voit 0,3 ms ; un trajet entier n'en voit pas 1.
