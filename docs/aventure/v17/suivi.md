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

État au 28/12, 14 h.

| Lot | État | Où |
|---|---|---|
| A Bible artistique | livrée | `bible.md` |
| B Architecture | noyau sculpté, matières, vingt maisons de la rue : implémentés, regardés | `src/architecture/clay`, `src/quarter/houses` |
| D Studio d’architecture | implémenté, fonctions essayées une à une ; maison populaire faite, dix-sept typologies en cours | `labs.html?architecture-lab` |
| E La Corolle | rue de l’Horloge parcourue ; première critique indépendante 6 à 6,5/10, deuxième passe en cours | `labs.html?quarter-lab` |
| F Les Balcons | construits, critique en cours | `labs.html?cliff-lab` |
| F Port-à-Sec | construit, critique 6,2/10, corrections en cours | `labs.html?harbour-lab` |
| G Lumière | nuit, crépuscule, lampes et lune reprises | `src/daylight.ts`, `src/look.ts` |
| H, I Canton | terrain, routes et lieux implémentés ; pose des villes en cours | `labs.html?canton-lab` |
| J, K À pied, santé, combat | implémentés, parcours d’essai en cours | `src/adventure`, `src/player` |
| L Réhabilitation | socle en place ; Les Trois-Gouttes en cours de resculpture | `src/relay` |
| M Habitants | foule instanciée, scènes de groupe | `src/folk/crowd.ts` |
| N Garage de Pete | trois états, critique 6,8/10, corrections en cours | `labs.html?garage-lab` |
| O Camion | nouveau camion intégré aux laboratoires ; son et mode Libre à vérifier | `public/models/oldtimer.glb` |
| P1 Première livraison | reprise en cours dans le canton | `src/stories`, `src/relay` |
| P2 à P4 Moulin, train, poste | en cours | `src/stories` |
| P5, P6 Barrage, bistrot | à construire | – |
| Q Histoire | livrée | `histoire.md`, `dialogues.md` |
| R Atlas, sauvegarde | implémentés, corrections à venir | `src/atlas` |
| S Mode photo, galerie | livrés ; série V17 à prendre à la fin | `labs.html?gallery-lab` |

## Journal

- 28/12, 10 h 14 : état des lieux, captures de la V16 conservées pour l’avant/après.
- 11 h 55 : rue de l’Horloge assemblée, première critique indépendante.
- 12 h 42 à 13 h 50 : travail interrompu (limite d’utilisation), rien de perdu.
- 14 h : modèles reconstruits, les six lieux s’ouvrent à 164 images par seconde sur la tour, ateliers relancés.
