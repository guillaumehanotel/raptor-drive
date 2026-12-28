# Port-à-Sec

Laboratoire : `labs.html?harbour-lab` (`&view=`, `&hour=`, `&mode=walk|drive|orbit`). Heure de référence : 19,15 h. Image de référence : `docs/villes-vegetales/port-a-sec-soir.png`.

Jouer un parcours au clavier : `PART=ship|market|vases|boats|root|drive|track|south node tools/lab-shots.mjs bench-results/harbour-play tools/art/harbour-play.mjs` (dit où Pete ou le camion se bloque, les hauteurs, la cadence).

Reconstruire : `node tools/build-quarter.mjs 'harbour.*'`. Photographier : `tools/art/harbour.sh <nom> [heure] [vues]`, planche dans `bench-results/harbour-<nom>/sheet.jpg`.

## Plan

Mètres, origine sur le quai du treuil. −z : la montée vers le cargo ; +x : la mer qui est partie ; y = 0 : le fond ; quai à 3 m ; ligne de sel à 2,1 m au-dessus du sol de chaque mur. La ville tient dans un rayon de 250 m.

| Vue | Lieu | Où |
|---|---|---|
| `quay` | Le treuil, le bureau de l’eau, la barque plantée | (0, 8), vers −z |
| `market`, `under` | Le marché sous la coque, deux rangées | (−5 à −13, −10 à −28) |
| `climb` | La chaussée, les cabines du flanc, la grue habitée (31, −55) | (5, −35) |
| `gate` | La porte du cargo, l’atelier dans la cale | (19, −56) |
| `root` | La racine qui a percé la coque, sa passerelle et son belvédère | (41, −83) |
| | La montée de sel vers le second navire | (60, −50) à (72, −77) |
| `school` | L’école de natation | (24, 30) |
| `vases` | La porte des Vases et neuf maisons du fond | (23, 62) |
| `boats` | Le cimetière des barques | (15 à 190, −60 à 150) |
| `back`, `flats`, `far` | Le second navire et son phare (97, −86), la longue jetée et ses éoliennes | de loin |

Les huit lieux de la bible existent.

## Où l’on va

Parcours joués au clavier, sans blocage : à pied, le quai, la chaussée et la cale ; l’allée du marché ; la ruelle des Vases ; les barques ; le second navire et le belvédère de la racine. Au volant, la chaussée jusqu’à la porte du cargo ; la piste du second navire ; la piste du sud jusqu’aux maisons du fond.

- L’allée du marché se prend par l’ouest du bureau ou par le nord ; entre le bureau et le premier étal, l’espace est trop étroit.
- Le plateau du second navire n’a qu’un accès : la montée de sel.
- Déplacer une chose près d’une piste (`TRACKS` dans `plan.ts`) demande de rejouer `track` et `south`.

## Pour les autres

`Harbour.open(mood, world, origin?)`, `light()` avant la première image, puis `watch(camera)`, `live(dt, œil)` et `crowd.update(…)`. `Harbour.freight()` rend le chargement à accrocher à `vehicle.body`. Le sol à poser dessous est `harbourLand(x, z)`, une fonction pure : un terrain calculé d’avance est à refaire quand `plan.ts` change.

## Ce qui est faible

- Les pavés brillent sous les lanternes proches, mais sans les longues traînées orange de l’image ; le soir reste plus violet qu’elle.
- Les personnages du marché sont plus petits que sur l’image, les étals aussi.
- La falaise de la chaussée est brune et sombre à contre-jour, là où l’image la montre blanche et rose.
- Le sel reste pauvre en plein jour, entre les barques.
- Les trois maisons isolées du fond n’ont pas d’habitants.
- On ne monte ni aux cabines, ni sur les ponts, ni dans la grue.
- La gardienne du phare manque : le peuple n’a pas de tournesol. Le panier de midi du grutier et le salut du peseur ne sont pas animés.
