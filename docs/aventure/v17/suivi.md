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

| Lot | État |
|---|---|
| A Bible artistique | en cours |
| B Architecture | en cours |
| G Lumière | en cours |
| H, I Canton | en cours |
| J, K À pied, santé, combat | en cours |
| C, D, E, F, L à S | à venir |

## Journal

- 28/12, 10 h 14 : état des lieux, captures de la V16 conservées pour l’avant/après.
