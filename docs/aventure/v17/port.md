# Port-à-Sec

Laboratoire : `labs.html?harbour-lab` (`&view=`, `&hour=`, `&mode=walk|drive|orbit`). Heure de référence : 19,15 h. Image de référence : `docs/villes-vegetales/port-a-sec-soir.png`.

Reconstruire : `node tools/build-quarter.mjs 'harbour.*'`. Photographier : `tools/art/harbour.sh <nom> [heure] [vues]`, planche dans `bench-results/harbour-<nom>/sheet.jpg`.

## Plan

Mètres, origine sur le quai du treuil. −z : la montée vers le cargo ; +x : la mer qui est partie ; y = 0 : le fond ; quai à 3 m ; ligne de sel à 2,1 m au-dessus du sol de chaque mur. La ville tient dans un rayon de 250 m.

| Vue | Lieu | Où |
|---|---|---|
| `quay` | Le treuil, le bureau de l’eau, la barque plantée | (0, 8), vers −z |
| `market`, `under` | Le marché sous la coque, deux rangées | (−5 à −13, −10 à −28) |
| `climb` | La chaussée, les cabines du flanc, la grue habitée (31, −55) | (5, −35) |
| `gate` | La porte du cargo, l’atelier dans la cale | (19, −56) |
| `root` | La racine qui a percé la coque, sa rampe | (45, −75) |
| `school` | L’école de natation | (24, 30) |
| `vases` | La porte des Vases et neuf maisons du fond | (23, 62) |
| `boats` | Le cimetière des barques | (15 à 190, −60 à 150) |
| `back`, `flats`, `far` | Le second navire et son phare (97, −86), la longue jetée et ses éoliennes | de loin |

Les huit lieux de la bible existent.

## Ce qui est faible

- Le sel reste pauvre en plein jour : il manque de relief près des barques et des Vases (mesuré entre 4 et 9 à 9 h, la bible demande 25).
- Les pavés ne brillent pas sous les lanternes comme sur l’image de référence.
- Les neuf maisons du fond sont trois modèles répétés, sans habitants ; de loin leurs fenêtres s’éteignent.
- On ne monte ni aux cabines, ni sur les ponts, ni dans la grue. La rampe de la racine arrête Pete après les premières marches (essayé) : trop raide, et ses marches du haut s’enfoncent dans le bois.
- La gardienne du phare manque : le peuple n’a pas de tournesol. Le panier de midi du grutier et le salut du peseur ne sont pas animés.
- La benne du camion est presque vide, elle est chargée sur l’image.
