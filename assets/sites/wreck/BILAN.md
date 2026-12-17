# Bilan · module `wreck` (fiche 02, épave), partagé par fuel, motel, rest, checkpoint

## Source

Deux modèles Sketchfab de Rashad Ibrahimli, licence **CC BY 4.0** : le crédit est obligatoire et doit être affiché dans le jeu (voir `README.md` et `assets/sketchfab/CREDITS.md`).

- `rusty` : « Rusty Abandoned Truck with Interior ». Pick-up fermé, toutes portes en place.
- `crashed` : « Crashed Abandoned Truck ». Avant écrasé, porte arrachée, cabine ouverte. C'est la variante « porte manquante » demandée.

Les originaux sont dans `assets/sketchfab/`. On les retélécharge avec `node tools/sketchfab.mjs get <uid>`, qui lit la clé dans `.env`.

## Fichiers

| Quoi | Chemin |
|---|---|
| Script (import, recalage, allègement, cuisson, export ; ~10 s) | `build_wreck.py`, lancé par `../fuel/run.sh ../wreck/build_wreck.py` |
| Source Blender | `wreck.blend` |
| Exports, nœuds `wreck__{rusty,crashed}__<niveau>` | `export/wreck_near.glb`, `wreck_parking.glb`, `wreck_mid.glb`, `wreck_far.glb` |
| Manifeste et contrôle indépendant | `export/manifest.json`, `export/check_report.json` |
| Captures (réimportées depuis les GLB) | `render_wreck.py` → `shots/lineup.png`, `closeup_*.png` |

## Recalage

- **Échelle.** Facteur 0,2 : 2,53 m de large (carrosserie), 6,22 m de long, 2,4 m de haut. La fiche demande 2,5 × 6,4 m, toit vers 2,65 m.
- **Pivot.** Au centre de l'empreinte au sol, cabine vers +Z.
- **Assiette.** L'arrière s'affaisse de 0,03 rad et un côté penche de 0,018 rad. Les pneus s'enfoncent de 4 cm.
- **Écart d'essieux.** Avant à +2,1 m, arrière à −1,5 m, contre ±2 m dans le prototype. C'est la géométrie d'origine du pick-up : on la garde.

## Niveaux

| Niveau | Plafond (fiche 02) | rusty / crashed | Méthode | Textures |
|---|---:|---:|---|---|
| Proche | 4 500 | 4 123 / 4 111 | allègement direct du modèle, moteur sous le capot retiré | albédo + normales + ORM, 512² (matériau d'origine) |
| Parking (épaves secondaires) | 1 600 | 1 518 / 1 390 | enveloppe voxel + recuisson | albédo + normales recuits, 512² |
| Moyen | 1 200 | 1 114 / 988 | enveloppe voxel + recuisson | albédo 256² |
| Lointain | 200 | 174 / 120 | enveloppe voxel + recuisson | albédo 128² |

- **Pourquoi deux méthodes.** L'allègement direct (« collapse ») déchire cette carrosserie, faite de panneaux minces ouverts : on obtenait des toits arrachés et des pointes. Sous les 1 600 triangles, on reconstruit donc une enveloppe fermée, qu'on allège puis sur laquelle on recuit l'albédo (et les normales pour la version parking) du modèle complet.
- **Fichier parking séparé.** Un site qui n'utilise que l'épave proche ne charge ainsi que ses 3 textures (~4 Mio en mémoire).
- **Masque de poussière.** `_DUST` (par coin de face) est exporté comme pour la station.
- **Aucun masque de teinte.** La peinture olive et rouillée est cuite dans l'albédo : la couleur d'accent de la graine ne s'applique pas à l'épave.

## Écarts et limites

- **Géométrie plus lourde que la cible.** Le fichier proche pèse 736 Kio de géométrie pour les deux variantes, soit ~370 Kio chacune pour une cible de 250 Kio. La cause : beaucoup de sommets dédoublés par les coutures de texture de la source.
- **Lointain rudimentaire.** Ce n'est qu'une boîte sombre, sans roues lisibles. Elle n'est acceptable qu'au-delà de 250 m.
- **Version accidentée plus large.** Elle déborde jusqu'à X +2,4 m à cause de la porte ouverte et des débris. La collision du prototype (2,5 m de large) ne les couvre pas.
- **Style.** À côté de la station en aplats de couleur, le pick-up texturé tranche nettement (voir `../fuel/shots/ranger_scale.png`).
