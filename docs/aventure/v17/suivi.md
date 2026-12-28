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

État au 28/12, 20 h 20.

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
| O Camion | nouveau camion ; véhicules des habitants en cours | `public/models/oldtimer.glb` |
| P Situations | les six se jouent dans le canton ; dernière relecture en cours | `src/stories`, `situations/` |
| Q Histoire | livrée | `histoire.md`, `dialogues.md` |
| R Atlas, sauvegarde | implémentés, 23 contrôles | `src/atlas` |
| S Mode photo, galerie | livrés | `labs.html?gallery-lab` |

Les notes sont celles d’un relecteur indépendant **avant** la correction. Aucune note n’a été redonnée après.

## Contrôles

- Trente contrôles sans navigateur passent, `npx tsc --noEmit` ne signale rien.
- Mode Libre : départ, conduite, changement de véhicule, montée et descente vérifiés sur le jeu construit ; aucun fichier du mode Aventure n’est demandé.
- Échecs communs à la V17 et à la version en ligne, donc antérieurs : `check-versions`, `check-touch`, `check-garage`, et les parties `walls` et `camera` de `check-foot` (le test ne sait pas lire un jeu construit). `check-travel` échoue des deux côtés quand la machine est chargée.
- Jamais fait ici : écouter le son, jouer sur une vraie tablette, mesurer sur un PC ordinaire.

## Journal

- 28/12, 10 h 14 : état des lieux, captures de la V16 conservées pour l’avant/après.
- 11 h 55 : rue de l’Horloge assemblée, première critique indépendante.
- 12 h 42 à 13 h 50 : travail interrompu (limite d’utilisation), rien de perdu.
- 14 h : modèles reconstruits, les six lieux s’ouvrent à 164 images par seconde sur la tour, ateliers relancés.
- 17 h 10 à 19 h 08 : deuxième interruption. Reprise des six situations là où elles s’étaient arrêtées.
- 19 h 45 : menu des laboratoires complété, mode Libre contrôlé sur le jeu construit.
- 20 h : portes des Balcons (le goudron s’arrêtait net), arrière des maisons de Port-à-Sec, véhicules des habitants lancés.
