# Bilan · site `fuel` (station-service), graine 1

## Fichiers

| Quoi | Chemin |
|---|---|
| Script de construction (tout se régénère, ~5 s) | `build_fuel.py`, lancé par `./run.sh` |
| Source Blender (collections SOURCE / REF / PREVIEW / EXPORT) | `fuel.blend` |
| Exports | `export/fuel_near.glb`, `export/fuel_mid.glb`, `export/fuel_far.glb` |
| Manifeste (modules, transformations de la graine 1, règles de placement, masques) | `export/manifest.json` |
| Contrôle indépendant des GLB (Node, sans Blender) | `check_glb.mjs` → `export/check_report.json` |
| Captures | `render_fuel.py` → `shots/*.png` |

Chaque GLB de niveau est une bibliothèque de nœuds :

- `fuel__static__<niveau>` : la partie fixe au pivot du site (parking, boutique avec toutes les baies vitrées, auvent et poteaux, trois pompes, enseigne GAS) ;
- `fuel__plank__a__<niveau>` (planche de baie condamnée) et `fuel__roofunit__a__<niveau>` (climatiseur de toit) : les modules variables, à leur propre origine.

L'épave en (0, −13) est le module partagé de la fiche 02 : nœud `wreck__rusty__<niveau>` de `assets/sites/wreck/export/wreck_<niveau>.glb`. C'est un modèle Sketchfab sous CC BY, crédit obligatoire (voir `../wreck/BILAN.md`).

Le moteur les place avec les règles du manifeste, qui reprennent l'ordre des `roll()` de `src/sites.ts`. Pour la graine 1, il y a une planche, posée en (4.9, 1.9, 8.5), et pas de climatiseur.

## Budgets (triangles mesurés sur les GLB exportés)

| Niveau | Plafond | Obtenu : fixe + planche + épave | Appels prévus après regroupement | Atlas station |
|---|---:|---:|---:|---|
| Proche | 12 000 | 2 306 + 56 + 4 123 = **6 485** | 2 (lot fixe avec planche, épave) | 1024² |
| Moyen | 3 500 | 378 + 12 + 1 114 = **1 504** | 2 | 512² |
| Lointain | 600 | 116 + 174 = **290** | 2 (cible 1 : fusionner l'épave demanderait de l'ajouter à l'atlas) | 256² |

- **Géométrie.** 230 Kio en proche, 44 Kio en moyen, 12 Kio en lointain, soit 286 Kio pour les trois niveaux (cible 2 Mio).
- **Textures.** Environ 7,3 Mio en mémoire pour les trois niveaux (cible 16 Mio). Chaque fichier embarque son atlas : la taille réduite de moyen et lointain évite de charger trois fois l'atlas de 1024².
- **Matériau.** Un seul matériau opaque par fichier : Principled, albédo sRGB, carte ORM linéaire (G = rugosité, B = métal à 0).

## Masques destinés au moteur

- **Alpha de l'albédo = masque de teinte d'accent.** 1 marque les surfaces à repeindre avec `[red, blue, rust, ochre][seed % 4]`. L'aperçu est peint en bleu, la couleur de la graine 1. Le matériau reste OPAQUE.
- **Attribut `_DUST`.** Flottant par coin de face, de 0 à 1 : où la poussière se dépose (pied des murs, sol, faces tournées vers le haut au-dessus de 2 m). La teinte propre à chaque désert se mélange côté shader.
- **Enseigne.** `GAS` est peint dans l'atlas, sur les deux faces, lisible dans les deux sens. Le canevas de `lettering()` n'est plus utilisé pour ce site.

## Écarts avec le prototype

- **Auvent.** La sous-face visible remonte à 5,85 m. Les poutres descendent à 5,42 m et le bandeau à 5,36 m, comme la collision. Un coin du bandeau (côté −X, −Z) est plié vers le bas d'environ 0,55 m, en bord extérieur, hors des voies.
- **Boutique.** Les baies sont creusées de 14 cm et les vitrages d'extrémité de 16 cm, à l'intérieur du volume de collision. Le soubassement dépasse de 4 cm.
- **Pompes.** Le socle (0,98 × 1,14 m) dépasse de 7 cm l'emprise de collision (0,84 × 1).
- **Épave.** C'est désormais un vrai modèle (Sketchfab), un pick-up rouillé de 6,22 × 2,53 m. La collision reste celle du prototype (2,5 × 6,4 m). Le texturé de l'épave tranche avec les aplats de la station.
- **Collision.** Elle reste inchangée : on garde le collider Rapier généré par `block` (204 triangles). Aucun `fuel_col.glb` n'est livré.

## Contrôles effectués

- **Réimport hors Blender** (`check_glb.mjs`). Axes du jeu conservés : X de −25 à 15,35, Y jusqu'à 9,74 (haut de l'enseigne), Z ±18. Ont aussi été vérifiés : un matériau, l'alpha présent dans l'atlas, `_DUST`, les normales et les UV exportés.
- **Captures.** Vues à 10, 50 et 250 m pour chacun des trois niveaux, à caméra identique, plus la lumière rasante en proche. S'y ajoutent une vue cabine sous l'auvent, le Ranger à côté des pompes, la vue d'ensemble, l'arrière de la boutique et un gros plan du coin plié. Depuis la cabine, on distingue pompes et poteaux. À 250 m, le toit et l'enseigne suffisent, et le lointain garde la silhouette.

## Contrôles qui demandent encore le moteur ou un PC de test

- Intégration dans `buildSite` (chargement des GLB, `linkSky`, InstancedMesh, recoloration par l'alpha, mélange de `_DUST`).
- `?seed=1&hour=15&perf` et `window.__perf` : appels de dessin, ombres, rétroviseurs, p95 du temps d'image sur puce intégrée.
- Seuils de bascule entre niveaux et scintillement réel sous le rendu ACES du jeu.
- Trajet réel dans les deux sens sous l'auvent.

## Harmonisation et intégration (17/12/2026)

- **Niveau proche** : les grandes surfaces passent sur trois matières CC0 de Poly Haven répétées à leur vraie taille (`asphalt_02` 3 m, `brushed_concrete` 2,5 m, `green_metal_rust` 1 m, dans `assets/sites/_shared/polyhaven/`). Elles sont passées en gris, puis teintées par sommet (`COLOR_0`) avec la palette du prototype. Les petites pièces gardent l'atlas.
  - Conséquence : 4 appels de dessin au lieu de 1 pour la partie fixe, plus l'épave.
  - Poids : `fuel_near.glb` passe à 1,65 Mo (cartes de relief 1k en JPEG).
- **Niveaux moyen et lointain** : l'apparence du niveau proche est cuite dans une seule texture (512² / 256²), avec le masque d'accent dans l'alpha.
- **Dans le jeu** :
  - `src/site-models.ts` charge les GLB de `public/models/sites/` au démarrage. `buildSite` les utilise pour `fuel` (et l'épave accidentée pour `wreck`), avec des LOD three.js à 0 / 60 / 250 m.
  - La couleur d'accent est appliquée par graine, à travers l'alpha de l'atlas.
  - Le collisionneur reste celui des boîtes du prototype.
  - Si le chargement échoue, le prototype en boîtes revient.
