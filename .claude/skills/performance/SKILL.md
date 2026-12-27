---
name: performance
description: Règles de performance de Raptor Drive, tirées de mesures. À lire AVANT d'ajouter ou de modifier quoi que ce soit qui tourne à chaque image ou en roulant (modèle, événement, zombie, lieu, effet, shader, interface, terrain, routes, worker), et avant d'enquêter sur une lenteur ou d'annoncer un gain.
---

# Performance

Cible : un PC banal (4 cœurs, puce graphique intégrée), 300 km/h, 1 200 m de vue, 30 images/s sans à-coup.
La tour de développement est 3 à 5 fois plus rapide : 3 ms chez elle, ce sont 10 à 15 ms là-bas. Une fluidité
constatée sur la tour ne prouve rien.

## Budgets d'une image

| Quoi | Limite sur la tour |
|---|---|
| Un travail ponctuel sur le fil principal (préparer un lieu, une route, un événement) | 2 ms, au-delà le découper |
| JavaScript de l'image entière | 4 ms aujourd'hui, ne pas le faire grossir |
| Appels de dessin | environ 230 ; chacun coûte au JavaScript et au pilote |
| Terrain | environ 160 ms de calcul par seconde de conduite, un seul worker |
| Son, sur son propre fil : un bloc dure 2,67 ms | pour 99 % des blocs, moteur simulé sous 0,2 ms et son complet sous 0,375 ms |

Un pic se voit plus qu'une moyenne : regarder le p99 et l'image la plus longue, pas seulement les images/s.

## Règles

**Fil principal**
- Rien de lourd à la demande. Ce que le jeu lira devant le véhicule se prépare avant, par petites étapes
  (générateur + `yield`, voir `NetworkAtlas.prepare`).
- Les événements demandent les lieux autour du véhicule dans la limite de `KNOWN` (`src/events/land.ts`). Plus loin,
  les secteurs ne sont pas prêts et se calculent au milieu d'une image. `tools/test-network.mjs` le vérifie.
- Pas de `new Vector3`, tableau ou fermeture par objet et par image : le ménage de la mémoire fait des à-coups.
- Interface : passer par `setText`, `setHidden`, `setAttribute` (`src/svg.ts`), qui n'écrivent que ce qui change.
- Hasards et bruits appelés en masse : les lire dans une table.

**Workers**
- Plus de workers ralentit : sur 4 cœurs, ils prennent la place de la page et du pilote graphique (6 workers : −17 %
  d'images/s sur la tour, vue complète mais 10 images/s sur le portable). Calculer moins, ne pas paralléliser plus.
- Tableaux typés transférés, jamais copiés. Ne pas calculer deux fois le même point du monde.
- Une boucle chaude sur une donnée constante ou répétée se saute ; deux boucles simples battent une boucle « maligne ».

**Three.js**
- `geometry.dispose()` libère aussi les buffers partagés : les détacher avant (`release()` dans `src/terrain.ts`).
- `setIndex(nouveau)` ne libère pas l'ancien index : garder un index de taille fixe, `addUpdateRange` + `setDrawRange`.
- Un `SkinnedMesh` sans `boundingSphere` la calcule à sa première image avec tous ses os (2 à 4 ms) : la donner.
- Une géométrie sans `normal` ou une lampe de plus change de programme : une matière neuve se compile sous l'écran
  de chargement (`src/warmup.ts`), jamais en roulant. Nouvelle famille d'objets = l'ajouter à ses échantillons.
- Objets répétés : `InstancedMesh`, filtrés par caméra. Ce qui est éteint, caché ou hors de vue ne se dessine pas.
- Véhicule neuf : `node --experimental-strip-types tools/pack-cars.mjs` retire du fichier les triangles invisibles (1 mm).
  Compter ce qui reste : au-delà de 150 000, chercher la pièce fautive (un tube chromé en avait 344 000). `src/lighten.ts`
  allège ensuite selon la distance. Ne jamais simplifier une vitre : elle traverse la pièce collée derrière.
- Le pilote traite ses commandes à la file : dix matières lancées d'un coup bloquent la suivante, même en roulant. En lancer
  une, attendre, puis la suivante (`src/dressing.ts`). Tout shader de `ShaderMaterial` se dessine une fois au chargement.

- Un véhicule s'affiche tout de suite dans des matières provisoires (`StandIns`, trois shaders prêts au chargement), et les
  siennes reviennent une à une. Ce qui lit les matières d'un véhicule le fait avant `wear()` : après, il lirait les fausses.
- Une matière dessinée ailleurs qu'à l'écran (rétroviseur) demande un second shader. Ne le préparer que s'il sert : cabine
  avec rétroviseurs, ou vitre à `transmission` (three.js redessine alors toute la scène à part, faces arrière comprises).
  L'oublier sur une vitre à `transmission` coûte un gel de 0,6 s.

**Shaders** (Windows passe par Direct3D, qui a ses pièges)
- `condition ? couteux() : b` calcule les deux côtés. Écrire un `if`.
- Pas de `flat varying` dans le sol : son coût double sur une puce intégrée.
- Pas de `return` anticipé dans un `if` : avertissement X4000, passer par une variable.
- Le coût suit le nombre de points dessinés : vérifier à `scale=1`, pas seulement à 0,5.

**Terrain**
- Roues, physique, traces et rendu lisent la même grille de hauteurs. À moins de 32 m, chaque triangle roulé est dessiné.
- Un niveau de détail se choisit selon l'erreur vue à l'écran (un demi-point), pas selon une distance ronde.
- Changer le relief d'un monde existant demande une nouvelle valeur de `gen` (`src/biome-map.ts`).

**Son** (`src/audio/synth.worklet.ts`, `native/engine/`)
- Un bloc rendu en retard s'entend : c'est un claquement. Seul le moteur du joueur est simulé, et rien ne se calcule moteur arrêté.
- Rien d'alloué dans `process`. Un texte arrivé par message se compare lentement : comparé à chaque échantillon, il coûtait trois
  fois tout le son (d'où `NAMES` dans `synth.ts`).
- `core.hpp` fait 96 000 pas par seconde : une division par cylindre s'y voit. Les cylindres se calculent deux par deux, ce qui
  n'arrive qu'une fois par cycle est dans `happen`, les réglages lents ne passent que tous les 8 pas.
- Après toute retouche du cœur : `node tools/build-engine.mjs --reference` (même son que l'original), puis `node tools/bench-audio.mjs`.
- `SOUND=1 npm run ride` mesure les images/s avec le son, et ce que le son a perdu en route.

## Mesurer

1. Avant de corriger, prouver la cause. Couper une famille avec `render=no-…` donne son coût en une minute.
2. `npm run build`, copier `dist` dans `bench-results/builds/<nom>`, puis comparer en alternance :
   ```sh
   INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2" \
   VARIANTS="avant@bench-results/builds/avant apres@bench-results/builds/apres" npm run ride
   ```
   `INTEGRATED=1` prend la puce intégrée du Ryzen : la moins mauvaise imitation d'un PC banal. Sans elle, ajouter
   `CARD=1` pour les autres outils depuis WSL ; ne jamais passer par `/dev/dxg`, qui fait tomber WSL.
3. Au moins trois passages chacun. `≈` dans le rapport veut dire non concluant : ne pas l'annoncer comme un gain.
4. Ne rien lancer à côté. Une autre session Claude qui fait tourner un navigateur suffit à tout fausser : lire la
   ligne « autres programmes » (au-delà de 25 %, le passage est refait d'office).
   Et l'inverse : une mesure sur la carte graphique fait saccader la partie de quelqu'un qui joue sur la machine.
5. Même résolution des deux côtés, même temps simulé : un jeu au ralenti paraît fluide.
6. Vérifier l'image : `node tools/compare.mjs <build avant> <build après>` (lever, midi, coucher).
7. Une étape à la fois, chacune mesurée seule. Un gain sur la tour n'est pas un gain sur le portable : le dire.

Les mesures repassent sur des shaders déjà connus du pilote. Une première visite, ou la première après un changement
de shader, est plus lente : la vérifier à part, du chargement aux premières secondes de conduite.

Pour attribuer un coût à une famille ou essayer un shader : `node tools/frame-cost.mjs` fige une image et compare en alternance, à
0,3 ms près, en une minute. `node tools/check-lean-ground.mjs` prouve que le sol léger dessine la même image que le complet.
three.js dessine les matières dans leur ordre de création : créer les proches avant les lointaines (1 ms sur l'UHD 620).

Beaucoup d'images longues sont l'attente d'un processeur, pas du travail : `TRACE=1` sépare les deux.

## Déjà essayé, sans gain
Plus de workers, réécrire le bruit en Rust/WASM (4 %), hauteur analytique sous les roues, WebGPU (absent des vieilles
puces Intel sous Linux), cuire l'aspect du sol dans des textures, un niveau de détail par quart de feuille. Pour le moteur simulé :
`-ffast-math` et l'inclusion forcée des fonctions (0 à 3 %, au prix d'un son qu'on ne peut plus comparer à l'original).

La suite prévue est dans `docs/suite-perf.md`.
