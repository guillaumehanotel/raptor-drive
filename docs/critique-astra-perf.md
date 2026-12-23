Ton prompt est déjà **très bon pour piloter un chantier de performance avec Claude Code**. Tu lui donnes des mesures, les contraintes métier, les fausses pistes déjà éliminées, une machine cible et une méthodologie expérimentale.

En revanche, je trouve qu'il oriente encore trop Claude vers l'optimisation du générateur existant, alors que les chiffres suggèrent qu'il faudrait surtout **repenser la manière dont le monde est produit, conservé et consommé**.

Je vais raisonner à partir des mesures de ton prompt, sans prétendre avoir audité le dépôt.

# 1. Ce que je reproche à ton prompt

## Tu lui donnes potentiellement le mauvais objectif technique

> Pourquoi une parcelle de 128 m coûte-t-elle 120 à 170 ms de calcul, et quelle organisation rendrait ce coût dix fois plus petit ?

C'est une excellente question, mais elle introduit un biais.

Claude pourrait passer des heures à optimiser le bruit procédural, vectoriser des opérations mathématiques, porter le générateur en Rust/WASM et obtenir une parcelle en 40 ms.

Alors qu'une architecture différente pourrait conserver une génération à 150 ms pour les parcelles proches, mais diviser par 20 le nombre de points qu'il faut réellement produire par seconde.

Je remplacerais cette question par :

> Quel est le coût total de maintien du monde par kilomètre parcouru, et comment le réduire d'un ordre de grandeur, que ce soit en accélérant les calculs, en supprimant des calculs, en réutilisant leurs résultats ou en changeant la représentation du monde ?

C'est beaucoup plus ouvert architecturalement.

## Tu considères certains gains comme acquis trop tôt

Tu demandes de commencer par :

- Passer à trois workers.
- Limiter le rattrapage physique.
- Modifier la file d'installation.

Les deux premiers méritent quelques précautions.

Trois workers constituent peut-être le meilleur compromis **avec le générateur actuel**. Après refonte, un seul worker pourrait suffire.

Quant au rattrapage physique, le plafonner peut améliorer artificiellement les FPS en faisant ralentir la simulation.

Je demanderais que ces modifications soient activables indépendamment, via des paramètres de benchmark, jusqu'à la validation de l'architecture définitive.

## Tu repousses trop tard l'analyse GPU

> Termine par le gel du menu et la passe `scene` du GPU s'ils limitent encore.

Je ne suis pas d'accord avec cet ordre.

Avec 21 ms pour la seule passe `scene`, tu as déjà consommé 63 % du budget d'une image à 30 FPS.

| Objectif | Budget par image | Passe `scene` actuelle | Budget GPU restant |
|---|---:|---:|---:|
| 30 FPS | 33,33 ms | 21 ms | 12,33 ms |
| 40 FPS | 25 ms | 21 ms | 4 ms |
| 50 FPS | 20 ms | 21 ms | −1 ms |
| 60 FPS | 16,67 ms | 21 ms | −4,33 ms |

Et encore, il reste potentiellement les autres passes GPU.

Le CPU et le GPU peuvent travailler en parallèle, donc leurs temps ne s'additionnent pas directement. Mais si tu veux choisir une architecture qui permette éventuellement d'atteindre 45 ou 60 FPS, il faut comprendre le coût GPU **avant de choisir cette architecture**.

## Tes critères de réussite restent trop permissifs

30 FPS de moyenne avec une image à 150 ms toutes les deux secondes, c'est toujours désagréable.

Je proposerais ces critères de validation, à ajuster après établissement de la référence.

| Indicateur | Objectif proposé |
|---|---:|
| FPS moyens | ≥ 30 |
| Frame time p95 | ≤ 35 ms |
| Frame time p99 | ≤ 50 ms |
| Images > 66 ms | < 0,1 % |
| Images > 100 ms | 0 hors événement externe identifié |
| Distance de terrain disponible | ≥ 1 200 m dans le champ visible |
| Temps de simulation / temps réel | 99–101 % |
| Croissance de la file de génération | Nulle en régime permanent |
| Durée du parcours | 120 secondes minimum |

J'ajouterais un test de 10 minutes pour vérifier la chauffe, le throttling, les fuites mémoire et l'accumulation éventuelle de travail.

# 2. Le calcul qui manque dans ton prompt

À mon avis, c'est le point le plus intéressant de toute ton analyse.

À 300 km/h, tu avances de **83,33 mètres par seconde**.

Une parcelle mesure 128 mètres.

Tu traverses donc une longueur de parcelle toutes les 1,536 seconde.

Avec une distance de vue de 1 200 mètres, en supposant une zone chargée circulaire autour du véhicule, tu dois renouveler approximativement :

\[
\frac{2 \times 1200 \times 83,33}{128^2}
= 12,2\ \text{parcelles/seconde}
\]

Ce qui donne :

| Mesure théorique | Valeur |
|---|---:|
| Parcelles présentes dans le disque | ~276 |
| Nouvelles parcelles par seconde | ~12,2 |
| Nouvelles parcelles par minute | ~732 |
| Temps de génération actuel | 120–170 ms |
| Travail cumulé des workers par seconde | 1 465–2 075 ms |

Sous réserve que les durées mesurées représentent essentiellement du calcul actif, tu mobilises donc l'équivalent de **1,5 à 2,1 cœurs CPU en permanence**, uniquement pour maintenir le terrain.

Sans compter le rendu, la physique, Chrome, Linux et les autres applications.

Et surtout, ce calcul exclut les parcelles générées inutilement.

| Coût moyen par nouvelle parcelle | Travail cumulé par seconde |
|---|---:|
| 150 ms | 1 831 ms |
| 100 ms | 1 221 ms |
| 50 ms | 610 ms |
| 25 ms | 305 ms |
| 15 ms | 183 ms |
| 5 ms | 61 ms |

**Voilà le budget que je donnerais à Claude.**

Viser moins de 300 ms de travail CPU de génération par seconde à 300 km/h, toutes opérations de raffinement comprises, puis essayer de descendre sous les 150 ms.

Ce sont des objectifs d'ingénierie proposés, pas des gains mesurés.

# 3. Les solutions techniques que j'explorerais

## Solution A — Générer directement au bon niveau de détail

**Priorité maximale.**

C'est probablement le plus gros gaspillage architectural décrit dans ton prompt.

Aujourd'hui, si j'ai bien compris :

1. Tu génères une parcelle en pleine résolution.
2. Tu calcules tous ses attributs.
3. Tu calcules son éclairage.
4. Tu transfères toutes ses données.
5. Tu affiches seulement une fraction de ses triangles selon la distance.

Tu économises du GPU sur les triangles, mais presque rien sur la production du monde.

Je partirais sur une génération réellement multirésolution.

| Distance indicative | Espacement | Grille utile | Points | Réduction brute |
|---|---:|---:|---:|---:|
| 0–192 m | 2 m | 65 × 65 | 4 225 | — |
| 192–384 m | 4 m | 33 × 33 | 1 089 | ×3,9 |
| 384–768 m | 8 m | 17 × 17 | 289 | ×14,6 |
| 768–1 200 m | 16 m | 9 × 9 | 81 | ×52,2 |

Les distances sont à déterminer expérimentalement en partant des LOD visuels actuels.

Une parcelle qui apparaît à l'horizon n'a potentiellement besoin que de 81 hauteurs utiles.

Pourquoi en calculer 4 225, voire 12 769 avec les marges ?

### Le raffinement progressif

Lorsque le véhicule approche, la parcelle est enrichie.

```mermaid
flowchart TD
    A["Entrée à 1 200 m<br/>81 points"] --> B["Approche à 768 m<br/>289 points"]
    B --> C["Approche à 384 m<br/>1 089 points"]
    C --> D["Approche à 192 m<br/>4 225 points"]
    D --> E["Zone physique<br/>Grille de référence"]
    B --> F["Le véhicule change de direction"]
    F --> G["Conserver ou évincer<br/>sans raffinement inutile"]
```

Avec des grilles imbriquées, les 81 premières hauteurs peuvent être réutilisées lors du raffinement, puis les 289 suivantes, etc., à condition que l'algorithme de génération le permette.

Les points doivent être ancrés sur des coordonnées mondiales communes.

### Quel gain théorique ?

Sur un disque de 1 200 mètres, avec les distances proposées, le nombre de sommets utiles résidents serait réduit d'environ **×15**.

Pour le renouvellement en ligne droite, en comptant les raffinements successifs, le gain théorique sur le nombre de nouvelles hauteurs utiles serait plutôt de l'ordre de **×4 à ×5**.

La différence est importante. Une parcelle initialement lointaine doit parfois être raffinée plusieurs fois.

Cela ne garantit évidemment pas une division équivalente du temps de génération.

### Difficultés

- Les routes doivent rester continues.
- Les objets ne doivent pas apparaître en flottant.
- Le passage d'un LOD à l'autre doit être imperceptible.
- Les normales et l'éclairage doivent rester cohérents.
- Les fonctions de génération ne doivent pas dépendre de l'ordre de parcours des points.
- Les détails fins du bruit procédural peuvent nécessiter un filtrage pour éviter le scintillement à distance.

Je conserverais la grille pleine résolution comme référence physique près du véhicule.

---

## Solution B — Supprimer les calculs redondants entre parcelles

**Priorité maximale également.**

Ce chiffre est assez violent :

> 113 × 113 pour 65 × 65 utiles.

Tu calcules :

- 12 769 points au total.
- 4 225 points utiles.
- 8 544 points supplémentaires.

Soit trois fois plus de points que la grille utile.

Une partie de cette marge est certainement nécessaire au fonctionnement du générateur. Mais rien n'oblige à la recalculer indépendamment pour chaque parcelle.

### Option 1 — Générer des régions plus grandes

En supposant que la marge reste de 24 points de chaque côté :

| Regroupement | Points calculés | Points utiles uniques | Part de marge |
|---|---:|---:|---:|
| 1 × 1 | 113² | 65² | 66,9 % |
| 2 × 2 | 177² | 129² | 46,9 % |
| 4 × 4 | 305² | 257² | 29,0 % |
| 8 × 8 | 561² | 513² | 16,4 % |

Le problème est que les grandes régions peuvent provoquer de gros pics de génération et produire des données inutiles.

Je testerais d'abord le 2 × 2.

### Option 2 — Un cache spatial de hauteurs

C'est celle que je préfère.

La hauteur devient une donnée du monde indépendante des parcelles de rendu.

```mermaid
flowchart TD
    A["Graine et coordonnées mondiales"] --> B["Cache spatial de hauteurs"]
    B --> C["Maillages du terrain"]
    B --> D["Éclairage et normales"]
    B --> E["Physique Rapier"]
    B --> F["Routes, objets et traces"]
    C --> G["Rendu Three.js"]
    D --> G
```

Je stockerais les hauteurs par petits blocs contigus dans des `Float32Array`, avec :

- Une indexation par coordonnées entières.
- Un cache borné en mémoire.
- Une politique d'éviction spatiale.
- Une réutilisation des bordures.
- Une déduplication des calculs en cours.
- Une séparation entre hauteur de base et éventuelles transformations locales.

J'éviterais absolument une `Map<string, number>` pour chaque point.

Pour les workers, je testerais deux architectures :

- Affectation de régions spatiales à des workers possédant leur propre cache.
- Cache partagé avec `SharedArrayBuffer` si les contraintes d'hébergement et d'isolation du site le permettent.

La première est probablement plus simple à maintenir.

Attention toutefois, si le bruit ne représente que 25 % du temps actuel, même sa suppression complète ne donnerait qu'un gain global maximal de ×1,33 à architecture inchangée.

Il faut donc déterminer précisément quelles étapes utilisent les marges.

---

## Solution C — Repenser entièrement `bakeLight`

**C'est la première fonction que je prototyperais isolément.**

44 % du temps de génération, c'est énorme.

Sur une parcelle à 150 ms, cela représente environ 66 ms.

La recherche d'horizon jusqu'à 260 mètres pour chaque sommet me paraît être une excellente candidate à un changement d'algorithme.

### C1. Décorréler la résolution lumineuse de la résolution géométrique

Tu peux avoir une géométrie à 2 mètres tout en calculant certaines composantes de l'éclairage sur une grille à 4 ou 8 mètres.

Puis interpoler les valeurs.

| Grille lumineuse | Évaluations | Réduction brute |
|---|---:|---:|
| 65 × 65 | 4 225 | — |
| 33 × 33 | 1 089 | ×3,9 |
| 17 × 17 | 289 | ×14,6 |
| 9 × 9 | 81 | ×52,2 |

Si `bakeLight` devenait 16 fois plus rapide, toutes choses égales par ailleurs, une parcelle de 150 ms passerait théoriquement à environ 88 ms.

C'est intéressant, mais l'impact visuel doit être vérifié, notamment au lever et au coucher du soleil.

### C2. Construire une pyramide de hauteurs maximales

C'est une piste que je trouve particulièrement intéressante pour ton jeu.

Au lieu de parcourir systématiquement les hauteurs sur 260 mètres, tu précalcules une structure hiérarchique.

| Niveau | Information stockée |
|---|---|
| 0 | Hauteur réelle |
| 1 | Maximum de blocs 2 × 2 |
| 2 | Maximum de blocs 4 × 4 |
| 3 | Maximum de blocs 8 × 8 |
| 4 | Maximum de blocs 16 × 16 |

Lors d'une recherche d'horizon, tu peux écarter des blocs entiers lorsque leur hauteur maximale ne peut pas modifier le résultat courant.

Tu descends dans la hiérarchie uniquement lorsque le bloc est potentiellement pertinent.

Sur un désert comportant de grandes zones plates, cela pourrait être très efficace.

L'intérêt est qu'avec des bornes géométriques conservatrices et les mêmes échantillons de référence, cette approche peut préserver le résultat du calcul actuel.

### C3. Calculer l'horizon par balayage directionnel

Si les directions recherchées sont communes aux sommets, il faut étudier un algorithme de balayage par lignes.

Au lieu que chaque sommet reparte de zéro pour examiner ses voisins, une ligne entière peut partager une structure représentant les obstacles déjà rencontrés.

Selon la définition exacte de `bakeLight`, cela peut prendre la forme d'une enveloppe convexe ou d'une structure de maximum glissant adaptée aux pentes et à la portée limitée.

C'est potentiellement beaucoup plus performant, mais il faut lire la fonction avant de choisir l'algorithme.

### C4. Mettre l'éclairage en cache indépendamment du terrain

Une modification du niveau de détail géométrique ne devrait pas nécessairement entraîner un recalcul complet de l'éclairage.

Je voudrais que Claude étudie séparément :

- La hauteur.
- Les normales.
- L'occlusion ambiante.
- L'horizon.
- La contribution directionnelle du soleil.
- La couleur du biome.

Ces données ont potentiellement des résolutions et des fréquences de mise à jour différentes.

# 4. La solution radicale que je demanderais explicitement d'étudier

## Geometry Clipmaps

C'est probablement l'architecture qui correspond le mieux à la nature de ton jeu.

Les *Geometry Clipmaps* sont une technique de rendu de terrains introduite en 2004 par Losasso et Hoppe, reposant sur des grilles régulières imbriquées autour de la caméra et mises à jour progressivement au déplacement. Une variante GPU a ensuite été documentée dans GPU Gems 2. [hhoppe.com](https://hhoppe.com/proj/geomclipmap/?utm_source=chatgpt.com)

Le principe consiste à conserver plusieurs grilles permanentes autour du joueur.

| Niveau | Résolution indicative | Couverture approximative |
|---|---:|---:|
| L0 | 2 m | ±128 m |
| L1 | 4 m | ±256 m |
| L2 | 8 m | ±512 m |
| L3 | 16 m | ±1 024 m |
| L4 | 32 m | ±2 048 m |

Chaque grille pourrait ici faire 129 × 129 points, les niveaux extérieurs étant rendus sous forme d'anneaux. Les espacements seraient à adapter à la qualité visuelle actuelle.

### Pourquoi c'est pertinent pour Raptor Drive

Quand ton véhicule avance de deux mètres, tu n'as pas besoin de reconstruire une parcelle complète.

Tu mets à jour une nouvelle bande de terrain dans la grille la plus fine.

Quand il avance de quatre mètres, tu mets également à jour une bande du niveau suivant.

Et ainsi de suite.

Les données sont stockées dans des buffers circulaires 2D.

Le déplacement du monde ne nécessite plus de décaler physiquement l'intégralité des tableaux en mémoire.

### Architecture proposée

```mermaid
flowchart TD
    A["Position et vitesse du véhicule"] --> B["Gestionnaire de clipmaps"]
    B --> C["Détection des bandes manquantes"]
    C --> D["Worker de génération incrémentale"]
    D --> E["Hauteurs et attributs CPU"]
    E --> F["Mise à jour partielle des textures GPU"]
    E --> G["Grille physique proche"]
    F --> H["Grilles géométriques permanentes"]
    H --> I["Vertex shader et rendu"]
    G --> J["Rapier, roues et traces"]
```

### Ce que cela permettrait

- Géométrie permanente.
- Nombre de sommets borné.
- Nombre de draw calls prévisible.
- Production incrémentale du terrain.
- Réutilisation des hauteurs.
- Réduction des allocations.
- Transferts partiels CPU → GPU.
- Moins de pics associés au franchissement d'une frontière de parcelle.

Et surtout, cette architecture est envisageable en **WebGL2**, sans migration complète vers WebGPU.

Le terrain pourrait être représenté par des `DataTexture` de hauteurs, consultées dans le vertex shader, avec une géométrie de grille statique.

### Ce que cela complique

- Les raccords et transitions entre anneaux.
- La synchronisation entre CPU et GPU.
- L'intégration des routes.
- Le placement des objets.
- Les traces de pneus.
- Le traitement des téléportations.
- La compatibilité avec les anciens générateurs.
- La gestion du chargement initial.

Il faut aussi éviter qu'une génération par bande ne recalcule une marge de 24 points pour chaque nouvelle ligne. Sans cache spatial, on pourrait recréer le problème actuel sous une autre forme.

**Je demanderais un prototype indépendant avant d'autoriser cette refonte.**

# 5. Repenser le streaming comme un système à échéances

Ton système actuel semble fonctionner comme une chaîne de production FIFO.

Or, à 300 km/h, toutes les parcelles n'ont absolument pas la même urgence.

## Priorisation par temps avant utilisation

À cette vitesse :

| Distance devant la voiture | Temps avant passage |
|---|---:|
| 50 m | 0,6 s |
| 100 m | 1,2 s |
| 200 m | 2,4 s |
| 400 m | 4,8 s |
| 800 m | 9,6 s |
| 1 200 m | 14,4 s |

Il faut distinguer deux échéances :

- Le moment où un terrain doit être visible.
- Le moment où il doit être suffisamment détaillé pour la physique.

Une parcelle à 800 mètres doit être visible immédiatement si elle entre dans le champ de vision. Sa version physique peut attendre plusieurs secondes.

### Je mettrais quatre files de priorité

| Priorité | Travail |
|---|---|
| P0 | Sol physique et sécurité immédiate |
| P1 | Terrain visible manquant |
| P2 | Raffinement du terrain selon la trajectoire |
| P3 | Préchargement spéculatif et données secondaires |

Avec une anticipation tenant compte de la vitesse, de la direction, de la caméra et de la capacité du véhicule à tourner.

La prédiction doit permettre de précharger au-delà des 1 200 mètres lorsque nécessaire, tout en conservant la couverture requise.

## Backpressure

C'est un point que ton prompt devrait rendre obligatoire.

Les workers doivent être pilotés par la capacité réelle du système à consommer leur travail.

Je demanderais :

- Une file bornée.
- Une déduplication des demandes.
- Une annulation des tâches devenues obsolètes.
- Une vérification de pertinence avant installation.
- Une interruption coopérative des calculs longs.
- Une limitation des données prêtes mais non consommées.
- Une mesure du temps CPU gaspillé.

Un worker qui produit une parcelle finalement jetée ralentit potentiellement aussi ton GPU intégré.

## Budget d'installation en millisecondes

Le système « une parcelle par image » est trop rigide.

À 30 FPS, sa capacité maximale est de 30 parcelles par seconde.

À 12 FPS, elle tombe à 12 parcelles par seconde, soit approximativement ton besoin théorique à 300 km/h, avant même les raffinements.

**Tu peux donc avoir une boucle d'auto-aggravation.**

```mermaid
flowchart TD
    A["Baisse des FPS"] --> B["Moins de parcelles installées"]
    B --> C["Accumulation de résultats"]
    C --> D["Travail obsolète et pression mémoire"]
    D --> E["Charge supplémentaire"]
    E --> A
```

Je remplacerais cette limite par un budget temporel, par exemple 1 à 2 ms par image pour commencer, avec plusieurs installations possibles si elles sont peu coûteuses.

En mesurant aussi les uploads GPU différés par Three.js, qui peuvent se produire au rendu suivant.

# 6. Le problème de physique mérite son propre chantier

Les chiffres de ton prompt présentent une incohérence que j'aimerais éclaircir.

Un pas coûte 3,5 ms.

Six pas devraient donc coûter environ 21 ms.

Cela n'explique pas entièrement les images à 55 ms, encore moins celle à 148 ms.

Il faut distinguer :

- Le nombre de pas exécutés.
- Le coût individuel de chaque pas.
- Le temps d'attente CPU.
- Les mises à jour des colliders.
- Les allocations et pauses GC.
- Les synchronisations éventuelles.
- Les traitements déclenchés par des événements particuliers.

Je demanderais un enregistrement circulaire capturant les deux secondes précédant et suivant chaque image supérieure à 66 ms.

## Attention au plafonnement du rattrapage

Un plafond de deux pas physiques par image peut sembler séduisant.

Mais si la simulation tourne à 60 Hz et que le rendu descend sous les 30 FPS, elle ne pourra plus suivre le temps réel.

Il faut mesurer explicitement :

```ts
simulationTime / elapsedRealTime
```

Et enregistrer le temps de simulation abandonné.

Sinon, Claude pourrait te livrer un jeu à 35 FPS dans lequel ta voiture affichée à 300 km/h parcourt réellement 240 km/h.

## Les zombies méritent une optimisation

1,4 ms sur 3,5 ms de physique, c'est **40 % du coût d'un pas**.

Je regarderais :

- IA distante à fréquence réduite.
- Répartition des mises à jour sur plusieurs images.
- Spatial hashing pour les recherches de proximité.
- Mise en sommeil des entités inactives.
- Séparation entre décisions d'IA et intégration physique.
- Interpolation visuelle des entités mises à jour moins fréquemment.
- Réactivation anticipée selon la vitesse du véhicule.

Sans diminuer la fréquence des collisions pertinentes pour le joueur.

# 7. Le GPU Intel UHD 620 reste un sujet majeur

Je ne partirais surtout pas du principe que déplacer des calculs sur le GPU sera avantageux.

Sur ta machine, les observations suggèrent une contention possible entre CPU et GPU. Il faut distinguer bande passante mémoire, limites thermiques, budget énergétique et contention CPU par des mesures.

## Faire un benchmark par suppression temporaire de fonctionnalités

Avec exactement la même caméra et la même scène.

| Expérience diagnostique | Ce qu'elle permet d'isoler |
|---|---|
| Terrain seul | Coût du monde |
| Terrain avec matériau uniforme | Complexité des shaders |
| Terrain avec textures constantes | Coût des échantillonnages |
| Sans ombres | Coût des shadow maps |
| Sans végétation | Géométrie et overdraw |
| Sans post-processing | Passes plein écran |
| Sans véhicule | Coût du modèle et de ses matériaux |
| Sans génération, parcours précalculé | Contention liée aux workers |
| Résolutions 25 %, 50 %, 75 %, 100 % | Sensibilité au nombre de pixels |
| Même scène, densité géométrique variable | Sensibilité aux sommets et triangles |

Ces désactivations servent uniquement au diagnostic.

La résolution peut exceptionnellement descendre sous 50 % pour identifier le goulot d'étranglement, sans en faire une solution destinée au joueur.

### Les optimisations GPU que je testerais

- Réduction des attributs de sommets transférés.
- Encodage compact des normales et couleurs.
- Réutilisation de géométries statiques.
- Mise à jour partielle des buffers.
- Réduction des variations de matériaux.
- Suppression des calculs redondants dans les shaders.
- Déplacement de calculs du fragment shader vers le vertex shader lorsque l'interpolation est fidèle.
- Tri des surfaces opaques d'avant en arrière pour limiter l'overdraw.
- Analyse des textures répétées et du nombre de lectures par fragment.

Pour les mesures GPU, j'imposerais des requêtes asynchrones via `EXT_disjoint_timer_query_webgl2`, lorsque disponible, avec rejet des mesures invalides et sans bloquer le pipeline pour récupérer les résultats. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query?utm_source=chatgpt.com)

# 8. WASM, WebGPU, Rust : dans quel ordre ?

Voilà comment je hiérarchiserais les pistes.

| Solution | Potentiel | Complexité | Priorité |
|---|---|---|---|
| Génération multirésolution | Très élevé | Moyenne à élevée | P0 |
| Optimisation algorithmique de `bakeLight` | Très élevé | Moyenne à élevée | P0 |
| Cache spatial des hauteurs | Élevé | Moyenne | P0 |
| Ordonnancement prédictif | Élevé | Moyenne | P0 |
| Backpressure et annulation | Élevé | Faible à moyenne | P0 |
| Optimisation des shaders | Élevé si GPU limitant | Moyenne | P1 |
| Geometry Clipmaps | Très élevé | Très élevée | Prototype P1 |
| Optimisation des zombies | Moyen | Moyenne | P1 |
| WASM SIMD pour les calculs résiduels | À mesurer | Moyenne | P2 |
| SharedArrayBuffer | Variable | Moyenne | P2 |
| Migration WebGPU | Incertain sur cette machine | Très élevée | P3 |
| Réécriture complète en Rust | Incertain | Très élevée | P3 |

WASM SIMD devient intéressant lorsque tu as identifié une boucle numérique dense, stable, vectorisable, avec peu d'échanges entre JavaScript et WASM.

Je ne porterais pas tout le générateur en Rust avant d'avoir réduit la quantité de travail algorithmique.

# 9. L'architecture que je recommanderais

Je privilégierais une architecture hybride, qui conserve les parcelles comme unité logique du monde et découple les données utilisées pour leur rendu.

```mermaid
flowchart TD
    A["Monde procédural déterministe"] --> B["Cache spatial multirésolution"]
    B --> C["Hauteurs"]
    B --> D["Éclairage et normales"]
    B --> E["Biomes, routes et lieux"]

    F["Ordonnanceur prédictif"] --> G["Pool de workers borné"]
    G --> B

    C --> H["Terrain proche haute résolution"]
    C --> I["Terrain lointain simplifié"]

    H --> J["Physique, roues et traces"]
    H --> K["Rendu WebGL2"]
    I --> K
    D --> K
    E --> K
```

Les parcelles continuent de gérer les lieux, les événements, les routes et les objets.

La représentation géométrique du terrain peut évoluer indépendamment.

Cette séparation permettrait même d'introduire des clipmaps plus tard, sans réécrire une seconde fois toute la logique du monde.

# 10. Les modifications que j'apporterais directement à ton prompt

Je conserverais ton prompt actuel et j'ajouterais le bloc suivant avant « Comment avancer ».

```markdown
## Principes d'architecture à respecter

Ne considère pas la parcelle actuelle comme une unité de calcul
obligatoire. Elle peut rester une unité logique du monde sans être
l'unité de génération, de stockage, de transfert ou de rendu.

L'objectif principal est de réduire le coût total de maintien du
monde par kilomètre parcouru, toutes étapes comprises.

À 300 km/h, le véhicule parcourt 83,33 m/s. Avec une couverture
circulaire de rayon 1 200 m et des parcelles de 128 m, le besoin
théorique est d'environ 12,2 nouvelles parcelles par seconde en ligne
droite. Vérifie ce modèle avec le comportement réel du moteur.

Quantifie avant et après :

- Les millisecondes CPU de génération par seconde de conduite.
- Les points de hauteur calculés par seconde.
- Les points uniques et les points recalculés.
- Les évaluations de bruit et de recherche d'horizon.
- Les octets produits, transférés et envoyés au GPU par seconde.
- Le taux de réutilisation des données.
- Le travail effectué puis jeté.
- Les tâches en attente, en cours et prêtes à installer.
- La mémoire résidente et son évolution.
- Le retard entre la demande et la disponibilité effective du terrain.
- La distance minimale de terrain continu disponible dans le champ
  de vision et sur la trajectoire.
- Le rapport entre temps simulé et temps réel.

Vise comme premier budget expérimental moins de 300 ms de travail
CPU de génération par seconde à 300 km/h, raffinements compris.
Détermine si ce budget est suffisant sur la machine cible.

## Expériences architecturales à considérer

Étudie au minimum les trois familles suivantes, sans obligation
de les retenir si les mesures les invalident.

### A. Génération réellement multirésolution

Générer directement les hauteurs et attributs nécessaires au LOD
demandé. Raffiner progressivement à l'approche du véhicule.

Étudier des grilles imbriquées qui permettent de réutiliser les
échantillons déjà calculés.

Les résolutions de la géométrie, des normales, de l'éclairage et
des données physiques peuvent être indépendantes.

### B. Génération incrémentale et mutualisée

Étudier un cache spatial de hauteurs indépendant des parcelles,
la réutilisation des marges et des frontières, les régions de
génération et la déduplication des calculs.

Identifier précisément les opérations qui nécessitent les marges
de 24 points et déterminer si chaque étape a réellement besoin
de la même étendue.

Pour bakeLight, comparer selon sa définition exacte :

- Le calcul sur une grille indépendante avec interpolation.
- Une pyramide de hauteurs maximales pour accélérer les recherches.
- Un balayage directionnel mutualisant les recherches d'horizon.
- La conservation et la réutilisation des résultats intermédiaires.

### C. Geometry Clipmaps

Étudier une architecture radicale de grilles régulières imbriquées
autour du véhicule, persistantes et mises à jour par bandes
incrémentales, avec buffers circulaires et mises à jour GPU partielles.

Évaluer sa faisabilité en WebGL2 avant d'envisager WebGPU.

Les parcelles peuvent subsister pour les routes, les lieux, les
objets et les événements indépendamment du rendu du relief.

## Streaming et ordonnancement

Distingue l'échéance de visibilité, l'échéance de raffinement
et l'échéance physique de chaque donnée.

Étudie un ordonnancement prédictif utilisant la vitesse,
la trajectoire, l'orientation de caméra et le temps estimé de
production.

Prévois des files bornées, une déduplication des demandes,
une annulation du travail obsolète et une limitation de la
production selon la capacité réelle de consommation.

Compare la limite actuelle d'une installation par image avec
un budget temporel d'installation.

Le nombre de workers doit être réévalué après chaque changement
architectural majeur.

## Diagnostic CPU et GPU

Avant le choix de l'architecture cible, mesure séparément :

1. Une conduite normale.
2. Le même parcours avec terrain précalculé et génération arrêtée.
3. Une génération active sans installation ni upload GPU.
4. Des installations depuis des données précalculées.
5. Le rendu seul avec une caméra suivant le parcours.
6. La simulation seule sans rendu.

Ces expériences doivent permettre de distinguer le coût du calcul,
de l'installation, des transferts, du GPU et de leur contention.

Effectue également des tests d'ablation temporaires sur les
principales composantes du rendu pour expliquer le coût de scene.

Les désactivations et diminutions de qualité sont autorisées
pour le diagnostic uniquement.

N'additionne pas naïvement les durées CPU et GPU qui peuvent
se chevaucher.

## Intégrité de la simulation

Une optimisation qui améliore les FPS en ralentissant le temps
du jeu est invalide.

Mesure le temps simulé, le temps réel, le temps de simulation
abandonné, la vitesse effective et la distance réellement parcourue.

Toute modification du rattrapage physique doit démontrer qu'elle
préserve le comportement de conduite et la vitesse de simulation.

Explique séparément le coût d'un pas individuel et le nombre de
pas exécutés. Le plafond de six pas à 3,5 ms ne suffit pas à lui
seul à expliquer un pic à 148 ms.

## Validation des performances

Effectue un parcours déterministe en temps réel comprenant :

- Une ligne droite stabilisée à 300 km/h.
- Des déplacements en diagonale par rapport aux parcelles.
- Des changements de direction et un demi-tour.
- Des transitions entre biomes.
- Une traversée de zones comportant routes, lieux et événements.

Distingue le chargement initial, le régime permanent et les
événements exceptionnels.

Sur chaque passage de 120 secondes minimum, vise :

- Moyenne supérieure ou égale à 30 FPS.
- Frame time p95 inférieur ou égal à 35 ms.
- Frame time p99 inférieur ou égal à 50 ms.
- Moins de 0,1 % des images au-dessus de 66 ms.
- Aucune image au-dessus de 100 ms hors cause externe identifiée.
- Temps simulé compris entre 99 et 101 % du temps réel.
- Couverture continue du terrain à 1 200 m.
- Aucune croissance durable des files de travail.

Ajoute un test prolongé de dix minutes sur la solution retenue.

Conserve les résultats bruts en JSON ou CSV avec le commit,
la configuration, la graine, le véhicule, la résolution interne,
la version du navigateur et les conditions du test.

Utilise une référence git immuable pour les comparaisons.
Les synchronisations avec main doivent entraîner une nouvelle
mesure de référence si elles affectent les performances.

## Sélection de l'architecture

Pour chaque prototype, distingue :

- La réduction théorique du nombre d'opérations.
- Le gain mesuré sur le calcul isolé.
- Le gain mesuré dans le jeu complet.
- L'amélioration des p95 et p99.
- L'impact sur la mémoire.
- L'impact sur la consommation CPU et GPU.
- La complexité de maintenance.
- Les risques de régression visuelle et physique.

Ne multiplie pas entre eux des gains théoriques portant sur des
calculs qui se recouvrent.

Ne privilégie aucune technologie pour sa réputation de performance.
À qualité équivalente, retiens l'architecture qui possède la
meilleure marge de performance démontrée sur le matériel cible.
```

# Mon pronostic

Au vu de tes mesures, je pense que **les 30 FPS sont un objectif crédible**, sous réserve de confirmer le coût GPU complet sur un parcours précalculé.

Le fait qu'un seul worker permette déjà d'atteindre 30 FPS, avec une couverture insuffisante, est encourageant. Cela suggère qu'une architecture capable d'alimenter les 1 200 mètres avec une charge équivalente ou inférieure pourrait résoudre une grande partie du problème.

Les 45 FPS méritent d'être étudiés sérieusement.

Les 60 FPS nécessiteront probablement un chantier GPU supplémentaire, puisque la seule passe `scene` dépasse déjà les 16,67 ms disponibles.

**Si c'était mon projet, ma première expérience serait de précalculer intégralement un parcours de 10 km et de le parcourir à 300 km/h avec les workers de génération arrêtés**, en contrôlant la mémoire et en conservant les installations et le rendu normaux.

En deux minutes de conduite, tu obtiendrais une estimation du potentiel réel du moteur une fois le coût de génération retiré. C'est cette mesure qui devrait conditionner l'ampleur de la refonte.