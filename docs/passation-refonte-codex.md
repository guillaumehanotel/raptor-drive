# Passation de la refonte graphique à Codex

Écrit le 27/12/2026, à l'arrêt de la mission demandé par Guillaume. Ce document suffit pour reprendre le
développement. Le détail (mesures, décisions, essais) est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

**En une phrase** : la branche `wip/refonte` contient un désert entièrement recomposé (génération 5) et un nouveau rendu
(`look=contrast`), qui compile et n'est pas en ligne ; il reste surtout à programmer le vent, les surplombs, cinq
compositions et la narration du Chiendent, puis à alléger, vérifier et publier.

**Priorité donnée par Guillaume pour la suite** : faire avancer fortement le moteur et les fonctions graphiques. Les
vérifications visuelles approfondies sont regroupées dans une phase ultérieure (section G) et **ne bloquent plus** un
chantier codé. Trois listes distinctes :

| Quoi | Où |
|---|---|
| Développement restant | section E, et colonne « Reste à développer » de la section D |
| Validation restante | section G, et colonne « Reste à voir » |
| Optimisation restante | section F, et colonne « Reste à mesurer » |

## A. État exact du dépôt

### Branches

- **Branche de travail** : `wip/refonte`, sur GitHub. Dernier commit de code : **`85dafe6`** (arbustes, WIP).
  `8bcaeda` y a ensuite amené la documentation et la galerie de `main`.
- **`main`** : `9d5ee4d`. Son **code** est celui du jeu publié (`4ccae52`) plus `tools/gallery.mjs` ; tout le reste de ce
  que la mission y a versé est de la documentation. **Chaque poussée sur `main` republie le site** (GitHub Pages).
- **Divergence** : `main` est entièrement contenue dans `wip/refonte`. La branche a en plus environ 50 commits : 41 fichiers
  de code et d'outils, près de 4 000 lignes. Depuis cette passation, suivi et reprise sont plus récents sur la branche
  que sur `main`, exprès : les y pousser aurait déclenché un déploiement.
- `perf` et `pete-a-pied` : branches de Guillaume, ne pas y toucher. `wip/fletri-retouches` (locale, non poussée) : deux
  brouillons sur une créature, sans rapport avec le paysage.

### Dossiers de travail sur la machine de Guillaume

| Dossier | Contenu | Consigne |
|---|---|---|
| `~/Workspaces/raptor-drive` | `main`, plus des fichiers locaux non versés | ne pas y développer la refonte |
| `~/Workspaces/raptor-drive-perf` | `perf` | à Guillaume, ne pas toucher |
| `<scratchpad>/refonte-tree` | **`wip/refonte`** | dans `/tmp` : peut disparaître au redémarrage ; rien n'y est non commité |
| `<scratchpad>/wilted` | `wip/fletri-retouches` | brouillon |
| `<scratchpad>/baseline`, `<scratchpad>/published` | anciens états (`cb9cd96`, `adc7993`) | comparaison seulement |

`git worktree list` donne les chemins. Git refuse qu'une branche soit ouverte dans deux dossiers : pour un emplacement
durable, `git worktree move <scratchpad>/refonte-tree ~/Workspaces/raptor-drive-refonte`, ou un clone neuf.

**Modifications locales restantes** : aucune sur la branche (seul `node_modules`, un lien, apparaît non suivi : ne jamais
l'ajouter). Dans le dossier principal, volontairement non versés :

- `docs/mission-refonte-graphique.md` et `docs/mission-nuit-chiendent.md` : les consignes brutes de Guillaume, à garder
  locales. Leur contenu utile est résumé en section B. Les lire si l'on travaille sur sa machine.
- `tools/_tmp-*.mjs` : sondes jetables, surtout du Chiendent. Les 22 utiles au paysage ont été versées dans
  [tools/probes](../tools/probes/README.md).
- `bench-results/` (ignoré par git) : builds de mesure, captures, études complètes. Chemins en sections F et G.

### Démarrer

```sh
git clone https://github.com/guillaumehanotel/raptor-drive && cd raptor-drive
git switch wip/refonte && npm ci
npx vite --port 5180 --strictPort --host 127.0.0.1    # les sondes attendent ce port
npm run build                                          # types puis build, dans dist/
```

Le port 5174 appartient à une autre session sur la machine de Guillaume : ne pas y toucher.

### Voir la nouvelle génération et le nouveau rendu

`http://127.0.0.1:5180/?seed=177&gen=5&look=contrast`

| Paramètre | Effet |
|---|---|
| `gen=5` | nouveau relief. **Une adresse avec `seed` et sans `gen` ouvre la génération 1.** Sans `seed` ni `gen`, la branche crée un monde neuf en génération 5 (`LATEST`, `src/biome-map.ts`) |
| `look=contrast` | nouveau rendu. Autres styles : `legacy` (celui par défaut, `USUAL` dans `src/look.ts`), `solar`, `painted` |
| `environment-lab` | laboratoire de réglage |
| `render=no-cover,no-cumulus…` | coupe un effet, liste dans `src/benchmark.ts` |
| `event=none` | aucun événement au hasard |

Mondes de travail : 177 (les six déserts) et 42 (frontière Arizona / Mojave).

### Compilation

`npm run build` réussit sur `8bcaeda` (27/12/2026) ; seul avertissement, la taille des paquets. Il n'y a pas de `npm test` :
les contrôles sont `tools/test-*.mjs` et `tools/check-*.mjs`. **Ils n'ont pas été relancés sur la branche** depuis le
chantier de composition.

## B. Vision artistique

« Un western stylisé avec un rendu de film d'animation haut de gamme. »

- **Western fantastique**, pas photoréaliste. Le monde doit sembler fait pour **Pete** (le cactus) et les créatures du
  **Chiendent**, qui sont les références artistiques internes : volumes francs, silhouettes lisibles, couleurs nettes.
- **Univers JPL** : une civilisation végétale, le Chiendent, travaille sous le sol. Le décor le raconte sans le dire :
  racines géantes, sols déformés, plantes étranges vues de loin. Ne pas inventer d'événement majeur du scénario.
- **Monde ouvert parcouru à 300 km/h**, 1 200 m de vue, liberté de rouler partout.
- **Se juger depuis la caméra de conduite.** C'est la vue la plus importante.
- **Oser** : proportions impossibles, formes monumentales, géologie fantastique, tant que cela tient dans l'univers.
- **Reconnaissable sur une capture**, sans interface, en trois secondes. Chaque désert doit se reconnaître en noir et blanc.
- Références : Rango, Journey, Firewatch, Red Dead Redemption 2, Clair Obscur, Strada.
- Refusé : démo three.js générique, low-poly paresseux, photoréalisme qui jure avec Pete, effets de caméra qui cachent
  un décor pauvre.

### Recadrages reçus, dans l'ordre

1. **25/12, lancement** : refonte complète, sans échéance, la qualité avant la vitesse. Regarder vraiment chaque image.
   Publier par jalons stables. Aucune dépense, licences respectées, pas de WebGPU obligatoire.
2. **26/12, priorité au visible** : accepter un surcoût raisonnable, réserver les micro-optimisations à la fin. Exagérer.
   Viser trois paysages dignes d'une bande-annonce. Galerie avant / après dans le dépôt. Pousser `wip/refonte` souvent.
3. **26/12, critique de la galerie** (5,5 sur 10, contre 3 avant) : **le problème n'est plus le shader, c'est la
   composition**. Il manque les échelles de 1 à 100 m ; les pierres sont « saupoudrées comme une pizza » ; la vue de
   conduite n'a pas de destination. Demandé : une bibliothèque de quinze compositions, des routes qui révèlent des
   panoramas, une identité géométrique par désert, et un jugement sur trente lieux de route tirés au hasard.
   Notes : Arizona 7 et 7,5 ; Namib 6 ; nuit 5,5 ; route 5 ; Outback 5 ; Mojave 4 ; Atacama 3.
4. **26/12, performances** : −14 % d'images par seconde jugé acceptable, à surveiller sans en refaire le sujet principal.
5. **27/12, passation** : développer d'abord, valider en bloc plus tard.

## C. Cartographie technique

### Le trajet d'une donnée

```
graine, génération
  → World (src/worldgen.ts)      un point du monde : hauteur, roche, sel, gravier, chaleur, lit, distance à la route
  → Survey (src/survey.ts)       dans UN worker : feuilles de sol, ombres du relief, objets de la parcelle, lointains
  → Terrain (src/terrain.ts)     fil principal : installe, choisit le niveau de détail, collisions, `probe()`
  → GroundMaterials, Props, Cover, Skyline, createSky      dessin
```

**Ordre des couches dans `World.place()`**, à respecter :
`raw()` (relief large, mesas, dunes, vallées, vleis, sol dur, grande forme) → mise à niveau du départ → `atlas.shape()`
(routes et lieux construits, remplit `away`) → `ridge()` → `terrace()` → effacement du sel sur sol relevé → `wash()` →
`lagoon()` → `stand()` (rochers). `relief()` refait la même suite sans les routes, pour les lointains : **une couche
ajoutée à l'un doit l'être à l'autre**, sinon un relief apparaît ou disparaît en approchant.

### Systèmes

**Génération du monde, génération 5** — `src/worldgen.ts` (`World` : `place`, `relief`, `raw`, `shapeIn`, `giantIn`,
`landmarkSpot`, `vlei`, `findStart`), `src/geography.ts`, `src/biome-map.ts`.
- Dépend de `noise.ts`, `biomes.ts`, `features.ts`, `atlas.ts`, `outcrops.ts`, `ridges.ts`, `ledges.ts`.
- Paramètres : `VALE` 34 m de profondeur, `WALL` part de paroi, `VLEI`, `CLEARING` 520 m dégagés autour d'une grande forme,
  `FLARE` évasement des pieds, `GIANT_CELL` 1 150 m, `BRINK` / `APRON` / `TALUS` profils des mesas.
- Extension : une nouvelle couche de relief est une méthode qui modifie `Place`, appelée dans `place()` **et** `relief()`,
  avec les refus bon marché en premier (elle tourne pour chaque point du sol).
- Pièges : tout est sous `this.gen > 4` ; les générations 1 à 4 doivent rester identiques au bit près. Un ajout dans
  `raw()` qui n'est pas coupé pendant `seeking` **déplace le point de départ** et avec lui toutes les grandes formes.
  `biomesAt()` et `geography.at()` rendent un objet réutilisé : le lire tout de suite. Dans `Place`, `width` est non nul sur
  tout le talus d'une route : pour savoir si l'on est près d'elle, lire `away`. `place()` coûte environ 29 µs sur la tour.

**Relief et géologie** — `src/features.ts` (`butte`, `shapeOf`, `vent` pour les volcans, `TALL` rehausse), `src/formations.ts`
(fente, cirque, rampe, lacets…), `src/ridges.ts` (`ridgeAt` : crêtes), `src/ledges.ts` (`stepAt` : gradins),
`src/outcrops.ts` (`Outcrops` : rochers de 4 à 78 m, familles, `gate()` portes).
- Fonctions pures d'un lieu : elles rendent une élévation, une part de roche et d'éboulis.
- Pièges : le sol est une **grille de hauteurs** de 2, 4 puis 8 m : ni surplomb, ni paroi posée à angle vif (dents de scie),
  d'où `FLARE`. Une forme se lit de loin seulement au-delà d'environ 25 m.

**Biomes et transitions** — `src/biomes.ts`. C'est **le** fichier pour changer le caractère d'un désert : `Recipe` par contrée
(dunes, mesas, `ridges`, `ledges`, `pavement`…), `palette` (en lumière linéaire : 0,7 de rouge paraît presque blanc au
soleil), `strata`, `ripples`, `minerals`, `cracks`, `growth`.
- Ordre fixe : Sahara, Mojave, Outback, Atacama, Namib, Arizona. Des constantes en dépendent dans `scatter.ts`,
  `worldgen.ts`, `cover.ts`, `look.ts`.
- Pièges : changer une valeur existante d'une recette change **aussi les anciens mondes** ; ajouter un champ (dans `Recipe`
  et `FIELDS`) lu en génération 5 seulement.

**Routes et composition** — `src/network.ts` (tracé : le chemin le plus facile), `src/network-atlas.ts`, `src/atlas.ts` (`shape`,
`BANK` : bande nivelée de 57 à 118 m, `SITE_NAMES`, lieux).
- Les routes se tracent sur `raw(shapes = false)`, avant crêtes, gradins et rochers : ces trois couches ne les déplacent pas ;
  les vallées et les grandes formes, si.
- Pièges : une forme qui bouge déplace les routes du même secteur, donc les scènes de référence et le tirage `--roads 30`.

**Monuments naturels** — `src/landmarks.ts` : objets à champ de distance (champignon, arche, racine, arbre pétrifié), maillés
dans le worker, avec ombre portée et collision. `giantIn()` pose les géants, `landmarkSpot()` les autres.
- Extension : c'est la voie des **surplombs**. Ajouter un `kind`, sa distance dans `distanceTo`, sa forme dans `shapeOf`, sa
  couleur (`barkOf`, `stoneOf`), et sa matière (`src/roots.ts`) si elle diffère du sol.
- Pièges : un seul par parcelle de 128 m ; `LANDMARK_REACH` fixe jusqu'où une parcelle cherche les ombres.

**Végétation procédurale** — `src/cactus.ts` : tous les modèles fabriqués au chargement (`MODELS` : saguaros, tonneaux, arbres de
Josué, arbres morts `snag_*`, termitières, spinifex, tours de sel `tufa_*`), couleurs de sommet, aucune texture.
- Trois niveaux : proche (48 m), copie allégée, silhouette au-delà de 200 m (`src/props.ts`).
- Extension : une fonction `(shape, fine)` ajoutée à `MODELS`, puis semée par `scatter.ts`.

**Placement** — `src/scatter.ts` : `scatter()` (24 objets au plus par parcelle) puis `gather()` (64 de plus, génération 5 :
pied des rochers, bosquets, bois, bords de route, forêts mortes). `src/props.ts` dessine en instances, gère chocs et collisions.
`src/cover.ts` pose autour de la caméra ce qui n'a ni choc ni mémoire : pierres, touffes, **arbustes**.
- Règle de choix : ce qu'on percute ou qu'on voit de loin est un objet ; ce qui remplit le sol va dans `cover.ts`.
- Pièges : ajouter un tirage au milieu de `scatter()` décale tous les suivants, donc les anciens mondes.
  `CAPACITY` (220 proches, 1 600, 3 200) limite les instances.

**Shaders du sol** — `src/ground.ts` (`GroundMaterials`, `createGroundMaterial`) : sable, rides, cailloux peints, sel, argile,
strates, parois (`blocks`), veines, lagunes, sable rampant, touffes peintes, route, pluie.
- Le fichier le plus risqué : un seul gros shader, décliné par désert et par niveau. Une erreur rend **tout le sol noir** sans
  casser le build : lire la console (`Shader Error`).
- Pièges : `cast`, `sample`, `flat`, `half` sont des mots réservés ; `cond ? cher() : b` calcule les deux côtés sous Windows ;
  pas de `flat varying` ; un bruit doit fondre vers sa moyenne avant que son grain passe sous le pixel ; positions repliées
  sur `PATTERN` (1 024 m).

**Ciel et nuages** — `src/sky.ts` (dôme, brume `HORIZON_GLSL`, chaînes peintes, reflets), `src/clouds.ts` (cumulus en quatre
tranches lues dans une carte de 512² ; `CLOUD_SHADE_GLSL` pour leurs ombres), `src/skyline.ts` (relief réel lointain).
- `linkSky()` branche la brume sur une matière. Toute matière neuve doit y passer, sinon elle ne se fond pas à l'horizon.

**Éclairage** — `src/daylight.ts` (`Daylight` : soleil, lune, ambiance redessinée au plus toutes les 2 s), `dimSun()` et
`SUNLIT_GLSL` de `src/ground.ts` (soleil caché par le relief), `src/lights.ts` (phares).
- Piège : une plante ou une pierre éclairée comme un mur devient fluorescente au soleil rasant ou sous la lune. Ramener sa
  normale vers la verticale, comme dans `props.ts` et `cover.ts`.

**Ombres** — trois systèmes : carte d'ombre de 25 m autour du véhicule (`daylight.ts`) ; heures de lever et coucher du soleil
derrière le relief, calculées par point dans le worker (`Survey.light`) ; taches au sol des objets (`Props.patch`).

**Colorimétrie** — `src/look.ts` (les valeurs) et `src/grade.ts` (`installGrade` les glisse dans la courbe de tons de chaque
matière, sans passe plein écran). Hors laboratoire, ce sont des constantes figées à la compilation des shaders.

**Niveaux de détail** — sol : cellules de 2 m jusqu'à 280 m, 4 m jusqu'à 560 m, 8 m au-delà, avec fondu entre niveaux
(`LEVELS`). Objets : 48 et 200 m. Couverture : 56 m, arbustes à 70 puis 240 m. Lointains : carrés de 1 024 m jusqu'à 6 km.

**Chargement** — `survey.worker.ts` calcule, `Terrain.request` / `send` / `install` ordonnent, `src/warmup.ts` compile les shaders
sous l'écran de chargement. Toute matière neuve doit figurer dans un `samples()` appelé par `src/main.ts`.

**Laboratoire** — `src/environment-lab.ts`, chargé seulement avec `?environment-lab` : lieu, heure, météo, chaque valeur du
style, vues de diagnostic (couleur, normales, ombres, matières, brume).

**Outils** — `tools/reference-scenes.mjs` (captures), `tools/gallery.mjs`, `tools/ride.mjs` (la mesure qui tranche),
`tools/ab.mjs` (coût d'un effet), `tools/bench.mjs`, `tools/compare.mjs`, `tools/probes/`.

### Ce qui casse à distance

| On touche à | Cela peut casser |
|---|---|
| `raw()` ou une grande forme | point de départ, routes, lieux de référence, liens partagés |
| une recette ou un tirage existant | les mondes des générations 1 à 4 |
| une couche de `place()` seulement | raccord avec les lointains (`relief()`) |
| la liste ou l'ordre des biomes | palettes, air, couverture, semis, attributs du sol |
| une matière (nouvelle, ou variante) | gel en roulant si elle n'est pas dans `samples()` ; brume et étalonnage absents |
| les attributs d'une feuille (`Sheet`) | transfert du worker, `dress()`, `probe()`, shader du sol |
| le nombre de points calculés par parcelle | terrain en retard à 300 km/h |
| `look.ts` | créatures et personnage aussi, pas seulement le décor |

Vérifier après un changement de relief que les départs n'ont pas bougé (`tools/probes/eval.mjs`, `world.offsetX` / `offsetZ`) :
monde 177 (−1166,629 ; 3357,126), monde 42 (−5713,475 ; −670,049), monde 7 (2111,365 ; −1316,884).

## D. Inventaire des lots

> Dépassé depuis le soir du 27/12/2026 : voir [refonte-graphique-etat.md](refonte-graphique-etat.md) pour les lots repris et ceux qui restent.

Classement refait d'après **le code**, pas d'après les anciennes cases du suivi : plusieurs lots notés « à faire » y ont été
couverts par un autre (28, 29, 30, 43…). « À vérifier » veut dire codé ; la colonne « Reste à voir » dit ce que personne
n'a encore contrôlé. Les lots 65 à 72 sont des validations : non commencés, mais sans code à écrire.

| Classe | Nombre | Lots |
|---|---:|---|
| TERMINÉ | 9 | 00, 01, 02, 05, 06, 78, 81, 82, 97 |
| IMPLÉMENTÉ — À VÉRIFIER | 21 | 04, 09, 10, 17, 23, 26, 27, 28, 36, 41, 42, 44, 47, 75, 76, 77, 79, 80, 83, 86, 98 |
| IMPLÉMENTÉ — À OPTIMISER | 2 | 85, 87 |
| IMPLÉMENTATION PARTIELLE | 30 | 03, 07, 08, 11, 13, 14, 15, 16, 19, 20, 21, 24, 29, 30, 43, 45, 46, 48, 63, 73, 84, 88, 89, 90, 91, 92, 93, 94, 95, 96 |
| CONCEPTION UNIQUEMENT | 3 | 49, 50, 53 |
| NON COMMENCÉ | 33 | 12, 18, 22, 25, 31, 32, 33, 34, 35, 37, 38, 39, 40, 51, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 64, 65, 66, 67, 68, 69, 70, 71, 72 |
| ABANDONNÉ OU REMPLACÉ | 0 | — |

Total : 98 lots (numéros 00 à 73, puis 75 à 98 : le numéro 74 n’a jamais servi).

#### Phase A — Mesure et fondations

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 00 | Audit du moteur | TERMINÉ | Audit écrit (suivi, « Audit de l’existant ») | — | — | — | — | — | `docs/refonte-graphique-suivi.md` |
| 01 | Projets three.js de référence | TERMINÉ | Trois études (Strada ; sable ; lumière, ciel, roches) | — | — | — | Rapports complets locaux seulement, résumés dans le suivi | — | suivi, « Références étudiées » |
| 02 | Scènes fixes de référence | TERMINÉ | 40 scènes, outil de capture, lieux propres à la génération 5 | — | — | — | — | 00 | `tools/reference-scenes.*` |
| 03 | Bancs CPU / GPU / mémoire | IMPLÉMENTATION PARTIELLE | `ride`, `bench`, `ab`, puce intégrée simulée | Mesure de la mémoire sur un long trajet | — | Portable de référence : rien n’y a été mesuré | — | 02 | `tools/ride.mjs`, `bench.mjs`, `ab.mjs`, `measure.mjs` |
| 04 | Laboratoire graphique | IMPLÉMENTÉ — À VÉRIFIER | Panneau, réglages en direct, vues de diagnostic ; caméra libre, vues gardées, touche C et export écrits | — | Caméra libre, vues gardées, comparaison, export : jamais essayés | — | Mode d’emploi | 00 | `src/environment-lab.ts` |
| 05 | Paramètres centralisés | TERMINÉ | Un objet par style ; `legacy` rend l’image publiée | Passage de `USUAL` à `contrast` (jalon 2) | — | — | — | 00 | `src/look.ts` |
| 06 | Profils graphiques | TERMINÉ | Un interrupteur par effet, réglage « Détails du paysage » | Y ajouter la couverture du sol si le portable le demande | — | — | — | 00, 05 | `src/benchmark.ts`, `src/landscape.ts` |

#### Phase B — Direction artistique et lumière

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 07 | Palettes artistiques | IMPLÉMENTATION PARTIELLE | Trois directions, air propre à chaque désert | Humeurs de nuit et d’aube : les trois premières viennent encore de `legacy` | Trois directions sur les six déserts en génération 5 | — | — | 02, 04 | `src/look.ts` |
| 08 | Lumière solaire | IMPLÉMENTATION PARTIELLE | Soleil plus fort et plus chaud de jour | Crépuscules | Levers et couchers | — | — | 07 | `src/look.ts`, `src/daylight.ts` |
| 09 | Couleur des ombres | IMPLÉMENTÉ — À VÉRIFIER | Ambiance teintée, sans coût par image | — (l’ombre qui glisse vers une couleur, à la folio, reste une option) | À toute heure, six déserts | — | — | 07 | `src/look.ts`, `src/sky.ts` |
| 10 | Lumière renvoyée par le sol | IMPLÉMENTÉ — À VÉRIFIER | Sol de l’environnement à la couleur du lieu | — | Passage d’un désert à l’autre | À-coup du redessin (au plus toutes les 2 s) | — | 08 | `src/daylight.ts`, `src/sky.ts` |
| 11 | Harmonie ciel / sol | IMPLÉMENTATION PARTIELLE | De fait, par les lots 07, 10 et 17 | Aucun travail propre | Raccord à l’horizon, six déserts | — | — | 07, 08 | `src/look.ts`, `src/sky.ts` |
| 12 | Cycle jour / nuit | NON COMMENCÉ | Rythme inchangé | Humeurs continues sur 24 h, durées | — | — | — | 08, 09, 11 | `src/daylight.ts`, `src/look.ts` |
| 13 | Colorimétrie finale | IMPLÉMENTATION PARTIELLE | Étalonnage glissé dans la courbe de tons (contraste, saturation, teintes, nuit) | Réglage final, protection des couleurs claires | Créatures claires brûlées de loin | Part de l’étalonnage seule | — | 08 à 12 | `src/grade.ts`, `src/look.ts` |

#### Phase C — Ciel et immensité

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 14 | Ciel procédural | IMPLÉMENTATION PARTIELLE | Dégradé par désert, cumulus, chaînes peintes | Étoiles, halo, contre-jour | — | — | — | 07, 11 | `src/sky.ts` |
| 15 | Familles de nuages | IMPLÉMENTATION PARTIELLE | Cirrus et cumulus | Autres familles, contre-jour, nuages de nuit | Contre-jour, dérive | Connu : 0,18 ms | — | 14 | `src/clouds.ts`, `src/sky.ts` |
| 16 | Ombres des nuages | IMPLÉMENTATION PARTIELLE | Sol, décor, lointains, véhicule, personnage | Créatures du Chiendent | Soleil rasant | Connu : 0,08 ms | — | 15 | `src/clouds.ts`, `src/ground.ts`, `src/props.ts` |
| 17 | Perspective atmosphérique | IMPLÉMENTÉ — À VÉRIFIER | Brume à deux teintes, milieu dégagé, lointains bleus, calcul aux sommets | — | Six déserts, à 1 200 m | — | — | 07, 11 | `src/sky.ts` |
| 18 | Voile de poussière au ras du sol | NON COMMENCÉ | (Une nappe de brume basse existe depuis avant : `LAYER_OF_HAZE`) | Voile bas, animé, par désert | — | — | — | 17 | `src/sky.ts`, `src/daylight.ts` |
| 19 | Lointains et transitions | IMPLÉMENTATION PARTIELLE | Deux silhouettes peintes par désert | Vrais lointains ; « mesa fantôme » et couture verticale des scènes `border-*` | Jonction sol / lointain | — | — | 17 | `src/skyline.ts`, `src/sky.ts`, `src/survey.ts` |
| 20 | Refonte de la nuit | IMPLÉMENTATION PARTIELLE | Par les lots 77 et 95 | Voir 95 | Six déserts la nuit | — | — | 12, 14 | `src/look.ts`, `src/grade.ts` |
| 21 | Couchers et levers | IMPLÉMENTATION PARTIELLE | Humeurs à 3° et 12° réécrites dans `contrast` | Côté opposé au soleil, aube | Aube et couchant, six déserts | — | — | 12, 14, 17 | `src/look.ts`, `src/sky.ts` |

#### Phase D — Matières du désert

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 22 | Masques géologiques | NON COMMENCÉ | Aucun masque dédié ; `Place` (roche, sel, gravier, lit) en tient lieu | Exposition au vent, face d’avalanche, crête, cavité, par sommet | — | Poids des feuilles transférées | — | 00 | `src/survey.ts`, `src/terrain.ts` |
| 23 | Matériau de sable | IMPLÉMENTÉ — À VÉRIFIER | Plages de teinte, traînées du vent, versants | — | À 300 km/h | Connu : 0,07 ms | — | 08, 09, 22 | `src/ground.ts` |
| 24 | Rides multi-échelles | IMPLÉMENTATION PARTIELLE | Rides marquées en couleur, par plaques et par désert | Grandes rides de 4 m, profil dissymétrique, fondu selon la vitesse | Régularité au premier plan (Namib, Outback) | Oui, si une octave s’ajoute | — | 22, 23 | `src/ground.ts`, `ripples` de `src/biomes.ts` |
| 25 | Scintillements minéraux | NON COMMENCÉ | — | Tout | — | — | — | 23 | `src/ground.ts` |
| 26 | Faces d’avalanche et crêtes | IMPLÉMENTÉ — À VÉRIFIER | Arête dans le relief (gén. 5), pente constante, teinte du versant | Pâté rocheux au pied d’une face du Sahara | Sahara, Namib | — | — | 22, 23 | `slipFace`, `dunes()` de `src/worldgen.ts` |
| 27 | Gravier et pierres peintes | IMPLÉMENTÉ — À VÉRIFIER | Petits cailloux peints, gros remplacés par de vraies pierres | — | Crépuscule et nuit | — | — | 22, 23 | `src/ground.ts` |
| 28 | Argile et fissures | IMPLÉMENTÉ — À VÉRIFIER | Deux tailles de plaques, dosées par désert (fait par 91 et 94) | — | Bords des cuvettes | — | — | 22, 23 | `cracks` de `src/biomes.ts`, `src/ground.ts` |
| 29 | Sel et salars | IMPLÉMENTATION PARTIELLE | Polygones, teintes, lagunes, croûte, tours (fait par 92) | Eau trop lisse, bandes blanches à bord droit, chaussée sous le sel | Atacama à midi | — | — | 22, 23 | `src/ground.ts`, `lagoon()` |
| 30 | Basalte et volcans | IMPLÉMENTATION PARTIELLE | Lave noire, cônes côtelés (fait par 92) | Cône gris-olive à 1 km, champ de lave de près | Atacama de loin | — | — | 22, 23 | `vent()` de `src/features.ts`, `src/ground.ts` |
| 31 | Transitions entre matériaux | NON COMMENCÉ | Bords bruités d’avant la refonte | Fondus par hauteur, bandes blanches de `namib-start` | — | — | — | 23 à 30 | `src/ground.ts` |
| 32 | Traces | NON COMMENCÉ | Inchangées | Tout | — | — | — | 23 | `src/tracks.ts`, `src/ground.ts` |

#### Phase E — Vent et vie environnementale

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 33 | Champ de vent unifié | NON COMMENCÉ | Constante `WIND`, rafale globale `GUST` | Une source unique lue par sable, plantes, nuages, poussière | — | — | — | 05 | nouveau `src/wind.ts` |
| 34 | Détection des crêtes | NON COMMENCÉ | — | Une valeur « crête » par sommet, dans le worker | — | Coût worker | — | 22 | `src/survey.ts` |
| 35 | Panaches de sable | NON COMMENCÉ | (Événement `crest-dust`, d’avant) | Panaches permanents sur les hautes crêtes | — | Transparence | — | 33, 34 | nouveau module, `src/events/air.ts` |
| 36 | Sable rampant | IMPLÉMENTÉ — À VÉRIFIER | Filets au sol et sur la route, dosés par le vent | Liaison au lot 33 | Jamais vu en mouvement | Connu : 0,11 ms | — | 33 | `src/ground.ts` |
| 37 | Rafales localisées | NON COMMENCÉ | — | Tout | — | — | — | 33 | `src/props.ts`, `src/ground.ts` |
| 38 | Tourbillons, objets emportés | NON COMMENCÉ | (Événements `dust-devil`, `giant-whirl`, d’avant) | Version d’ambiance | — | — | — | 33 | `src/events/` |
| 39 | Mirages thermiques | NON COMMENCÉ | (Reflet au loin d’avant la refonte) | Ondulation de l’air | — | — | — | 08 | `src/ground.ts` |
| 40 | Cohérence météo / lumière / particules | NON COMMENCÉ | Mur de sable recoloré (`da449b8`) | Tout le reste | — | — | — | 33 à 39 | `src/events/`, `src/daylight.ts` |

#### Phase F — Géologie et composition

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 41 | Falaises | IMPLÉMENTÉ — À VÉRIFIER | Roche massive, colonnes et fissures irrégulières | — | Grain de près, lointains | — | — | 08, 09, 22 | `blocks()` de `src/ground.ts` |
| 42 | Strates régionales | IMPLÉMENTÉ — À VÉRIFIER | Formations de six lits, teintes par désert | — | Six déserts | — | — | 41 | `src/ground.ts` |
| 43 | Érosion et fractures | IMPLÉMENTATION PARTIELLE | Fissures verticales | Coulures, cavités sombres, arêtes éclaircies | — | — | — | 41 | `src/ground.ts` |
| 44 | Éboulis | IMPLÉMENTÉ — À VÉRIFIER | Talus en gradins, gravier, blocs au pied des murs | — | Pied des grandes falaises | — | — | 41 | `src/features.ts`, `gather()` |
| 45 | Formations remarquables | IMPLÉMENTATION PARTIELLE | Buttes et mesas refaites en génération 5 | Formes de `formations.ts` non reprises (rampe, lacets, fer à cheval…) | — | — | — | 41 | `src/features.ts`, `src/formations.ts` |
| 46 | Arches et surplombs | IMPLÉMENTATION PARTIELLE | Arches géantes à cheval sur une route (lot 87) | Surplombs : objets posés sur la grille de hauteurs | — | — | — | 45 | `src/landmarks.ts` |
| 47 | Canyons, grandes compositions | IMPLÉMENTÉ — À VÉRIFIER | Génération 5 ; générations 1 à 4 vérifiées identiques au 26/12 | — | — | — | Refaire le contrôle avant publication | 45 | `src/worldgen.ts` |
| 48 | Identité des six déserts | IMPLÉMENTATION PARTIELLE | Chaque désert repris au moins une fois | Voir 91 à 94 ; Sahara sans chantier propre | Six déserts côte à côte | — | — | 07 à 47 | `src/biomes.ts` |

#### Phase G — Technologies de rendu

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 49 | Ombres fixes / mobiles séparées | CONCEPTION UNIQUEMENT | Principe étudié chez Strada | Tout | — | Oui | — | 00, 01 | `src/daylight.ts` |
| 50 | Cache progressif des ombres | CONCEPTION UNIQUEMENT | Principe étudié ; attention à 300 km/h | Tout | — | Oui | — | 49 | `src/daylight.ts` |
| 51 | Ombres de contact | NON COMMENCÉ | Taches d’avant (`src/patches.ts`, `props.patch`) | Taches qui suivent la pente | — | — | — | 49 | `src/props.ts` |
| 52 | Organisation des passes | NON COMMENCÉ | — | Tout | — | — | — | 00 | `src/main.ts` |
| 53 | Reconstruction temporelle | CONCEPTION UNIQUEMENT | Étudiée chez Strada ; `src/reconstruction.ts` existant est spatial, non temporel | Tout | — | Oui | — | 52 | `src/reconstruction.ts` |
| 54 | Objets mobiles et traînées | NON COMMENCÉ | — | Tout | — | — | — | 53 | toutes les matières |
| 55 | Comparaison des anticrénelages | NON COMMENCÉ | — | Comparaison | — | Oui | — | 53 | — |
| 56 | Diffusion lumineuse sélective | NON COMMENCÉ | — | Tout | — | — | — | 52 | — |
| 57 | Variantes de shaders | NON COMMENCÉ | Variantes de sol d’avant (`Tier`) | Alléger le shader du sol | — | Oui | — | 23, 41 | `src/ground.ts` |
| 58 | Budget graphique adaptatif | NON COMMENCÉ | Résolution auto d’avant, réglage manuel du lot 06 | Dégrader les effets avant la netteté | — | Oui | — | 06 | `src/resolution.ts`, `src/landscape.ts` |

#### Phase H — Cohérence avec le futur univers

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 59 | Matériaux communs | NON COMMENCÉ | `ROOT_MATERIAL`, cactus sans texture | Bibliothèque commune | — | — | — | 08 à 10 | — |
| 60 | Poussière sur les objets | NON COMMENCÉ | (Saleté du véhicule, d’avant) | Tout | — | — | — | 59 | `src/dirt.ts` |
| 61 | Lumière du lieu sur Pete | NON COMMENCÉ | Ombre des nuages seulement | Rebond du sol, contre-jour ; idem créatures | — | — | — | 10 | `src/player/player.ts`, `src/chiendent/` |
| 62 | Masques de contamination | NON COMMENCÉ | — | Valeur « contamination » du monde | — | — | — | 22 | `src/worldgen.ts` |
| 63 | Premières manifestations du parasite | IMPLÉMENTATION PARTIELLE | Racines géantes par districts | Sols soulevés, racines vers l’eau, cratère | — | — | — | 62 | `src/roots.ts`, `src/landmarks.ts` |
| 64 | États de restauration écologique | NON COMMENCÉ | — | Tout | — | — | — | 62 | — |

#### Phase I — Validation finale

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 65 | Comparaison des six biomes | NON COMMENCÉ | — | — | Tout | — | — | 48 | section G |
| 66 | Toutes les heures | NON COMMENCÉ | — | — | Tout | — | — | 12, 20, 21 | section G |
| 67 | Tests météo | NON COMMENCÉ | — | — | Tout | — | — | 40 | section G |
| 68 | À pied, en vol, en conduite | NON COMMENCÉ | — | — | Tout | — | — | tout | section G |
| 69 | Bancs à 30, 100, 200, 300 km/h | NON COMMENCÉ | Outil prêt (`ride`, paramètre `speed`) | — | — | Tout ; seul 300 km/h a servi | — | tout | `tools/ride.mjs` |
| 70 | GPU intégré | NON COMMENCÉ | 13 mesures intermédiaires sur la tour | — | — | Version finale, puis UHD 620 | — | tout | section F |
| 71 | Smartphone | NON COMMENCÉ | — | — | Émulation, puis vrai téléphone | Oui | — | tout | section G |
| 72 | Stabilité mémoire | NON COMMENCÉ | — | — | — | Tout | — | tout | section F |
| 73 | Documentation et publication | IMPLÉMENTATION PARTIELLE | Suivi, reprise, passation, galerie | Rapport final, publication | — | — | README du jeu | tout | `docs/` |

#### Lots ajoutés en cours de route

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 75 | Pierres et touffes en relief | IMPLÉMENTÉ — À VÉRIFIER | Trois lots d’instances autour de la caméra | — | À 300 km/h | Connu : 0,11 ms avant les arbustes | — | 23, 27 | `src/cover.ts` |
| 76 | Cactus procéduraux | IMPLÉMENTÉ — À VÉRIFIER | Quatre saguaros, deux tonneaux, trois niveaux de détail | — | Vert peut-être trop vif | Coût dans les bois : voir 85 | — | 48 | `src/cactus.ts` |
| 77 | Nuit lisible | IMPLÉMENTÉ — À VÉRIFIER | Lune bleue, sombres désaturés | — | Premier plan rosé face à la lune | — | — | 08, 15 | `src/grade.ts`, `src/look.ts` |
| 78 | Ombres du relief sans dents de scie | TERMINÉ | Bord cherché par dichotomie | — | — | — | — | 12 | `light()` de `src/survey.ts` |

#### Phase J — Composition des paysages

| Lot | Intitulé | Classe | Dans le code | Reste à développer | Reste à voir | Reste à mesurer | À documenter | Dépend de | Fichiers |
|---|---|---|---|---|---|---|---|---|---|
| 79 | Arbres de Josué | IMPLÉMENTÉ — À VÉRIFIER | Cinq âges et un ancien | — | De nuit, de près | Avec 85 | — | 76 | `joshua()` de `src/cactus.ts` |
| 80 | Buttes monumentales | IMPLÉMENTÉ — À VÉRIFIER | Tours de 150 à 220 m, aiguilles | (Asymétrie, surplombs : lot 96) | Depuis la route | — | — | 41 | `TALL`, `butte()` de `src/features.ts` |
| 81 | Formations intermédiaires | TERMINÉ | Rochers de 4 à 78 m, quatre natures | — | — | — | — | 80 | `src/outcrops.ts` |
| 82 | Regroupements et portes | TERMINÉ | Familles, districts vides, portes sur la route | — | — | — | — | 81 | `src/outcrops.ts` |
| 83 | Blocs et éboulis | IMPLÉMENTÉ — À VÉRIFIER | Au pied des rochers et sur les talus des murs | — | Pied des grandes falaises | — | — | 81 | `gather()` de `src/scatter.ts` |
| 84 | Ravines et lits | IMPLÉMENTATION PARTIELLE | Chenal, gué, vallées | Arbres le long des berges, ravines au pied des reliefs | — | — | — | — | `wash()`, `VALE` |
| 85 | Végétation regroupée | IMPLÉMENTÉ — À OPTIMISER | Abris, bosquets, bords de route, bois, touffes peintes | — | Six déserts | Pose par parcelle : de 0,5 à 1 ms avant les bois ; rien de mesuré depuis | — | 76, 83 | `gather()`, `growth` |
| 86 | Gradins et crêtes | IMPLÉMENTÉ — À VÉRIFIER | Gradins de 6 à 16 m, crêtes de 40 à 130 m, trois familles | — | Depuis la route, six déserts | Connu : crêtes +3 % de calcul | — | — | `src/ledges.ts`, `src/ridges.ts` |
| 87 | Géants et arche sur la route | IMPLÉMENTÉ — À OPTIMISER | Un par case de 1 150 m, 85 % d’arches | Cheminées de fée géantes (extension) | — | Recherche des géants : 10 % du calcul de terrain | — | — | `giantIn()`, `src/landmarks.ts` |
| 88 | Formations végétales du Chiendent | IMPLÉMENTATION PARTIELLE | Racines à tête de chardon | Écorce de près, fleurs luisantes, racine à cheval sur une route, squelettes | — | — | — | 87 | `src/roots.ts`, `src/landmarks.ts` |
| 89 | Bibliothèque de compositions | IMPLÉMENTATION PARTIELLE | 10 sur 15 en tout ou partie | Oasis morte, vallée des géants, cratère contaminé, corridor du vent, falaise suspendue | Lieux « à relever » du tableau | — | — | 81 à 88 | `src/features.ts`, `src/formations.ts` |
| 90 | Routes et paysages | IMPLÉMENTATION PARTIELLE | Portes, tranchées, arches, vallées | Bande nivelée de 57 à 118 m, tracé qui vise un panorama | 30 routes | Bruits des vallées | — | 89 | `BANK` de `src/atlas.ts`, `src/network.ts` |
| 91 | Mojave | IMPLÉMENTATION PARTIELLE | Bois, granit, argile, arbres morts et pétrifiés | Vue d’ensemble terne, sol pâle entre les bois (98 y répond en partie) | `mojave-afternoon`, routes 26 à 30 | — | — | 79, 81, 98 | `src/biomes.ts`, `src/scatter.ts` |
| 92 | Atacama | IMPLÉMENTATION PARTIELLE | Lagunes, veines, volcans, tours de sel | Cônes plus noirs, eau animée, chaussée sous le sel | Midi, routes 16 à 20 | — | — | — | `src/worldgen.ts`, `src/ground.ts` |
| 93 | Namib | IMPLÉMENTATION PARTIELLE | Vleis, forêts mortes, dunes rehaussées | Mur de dunes derrière les vleis, panaches, dune cathédrale | Routes 1 à 5 | — | — | 26, 35 | `vlei()`, `raw()` |
| 94 | Outback | IMPLÉMENTATION PARTIELLE | Sol dur, cuvettes terre cuite, termitières, spinifex | Dos de baleine en roche sombre, premier plan de `outback-afternoon` | Routes 21 à 25 (la 24 a sa chaussée ensablée) | — | — | — | `pavement` de `src/biomes.ts` |
| 95 | Nuit de cinéma | IMPLÉMENTATION PARTIELLE | Parois sombres, lune, phares | Voie lactée, contre-jour de lune, fleurs luisantes, brume basse | Six déserts | — | — | 77 | `src/sky.ts`, `src/look.ts`, `src/lights.ts` |
| 96 | Strates ondulées, surplombs | IMPLÉMENTATION PARTIELLE | Lits qui ondulent (peinture) | Surplombs : objets posés | — | — | — | 41, 46 | `src/ground.ts`, `src/landmarks.ts` |
| 97 | Trente lieux de route au hasard | TERMINÉ | `--roads 30`, `--drive` | — | — | — | — | — | `tools/reference-scenes.mjs` |
| 98 | Arbustes en relief (nouveau) | IMPLÉMENTÉ — À VÉRIFIER | Deux lots d’instances jusqu’à 240 m, dosés par désert, hors des lieux construits (`85dafe6`) | — | Six déserts, nuit, relais à 70 m, à 300 km/h | Rien de mesuré en images par seconde | — | 75 | `src/cover.ts` |

### Compositions du lot 89

Dix sur quinze existent en tout ou partie ; le tableau avec les coordonnées est dans le suivi (« Bibliothèque de
compositions »). Manquent : oasis morte, vallée des géants, cratère contaminé, corridor du vent, falaise suspendue.

## E. Backlog de développement

Ordre conseillé, toutes catégories confondues : **E1, E6, E3, E7, E2, E8**, puis le reste. Les stratégies ci-dessous sont des
propositions, rien n'en est écrit.

### 1. Fondations techniques manquantes

**E1. Surplombs et grands rochers posés (lots 46, 96, « falaise suspendue »).**
- Résultat : corniches, encorbellements, rochers en équilibre, accrochés aux falaises et visibles de loin.
- Fichiers : `src/landmarks.ts`, `src/worldgen.ts` (`giantIn`, `landmarkSpot`), `src/survey.ts`.
- Dépendances : aucune. Risques : raccord avec la paroi, un seul monument par parcelle, temps de maillage dans le worker.
- Stratégie : un nouveau `kind` à champ de distance, ancré sur le bord d'une butte connue (`featureAt`) ; coloré par les strates
  du sol pour que la jonction ne se voie pas. Commencer par une dalle en porte-à-faux de 20 à 40 m.
- Parallèle : oui, tant que personne d'autre ne touche à `landmarks.ts`.

**E2. Masques par sommet : crête, face d'avalanche, exposition au vent, cavité (lots 22, 34).**
- Résultat : une donnée calculée une fois, qui nourrit panaches, rides, teintes sombres des creux et arêtes claires.
- Fichiers : `src/survey.ts` (`draft`), `src/terrain.ts` (`Sheet`, `dress`, `probe`), `src/ground.ts`.
- Risques : poids transféré, coût du worker, format de feuille partagé par tous.
- Stratégie : dériver des hauteurs déjà calculées (courbure à deux échelles), deux octets par point.
- Parallèle : non pour la partie `Sheet` ; à faire seul et tôt.

**E3. Champ de vent unifié (lot 33).**
- Résultat : sable, plantes, nuages et poussière poussés par la même rafale, qu'on voit traverser la plaine.
- Fichiers : nouveau `src/wind.ts`, puis `props.ts` (`GUST`), `cover.ts`, `ground.ts` (`uCreepWay`), `clouds.ts`, `events/`.
- Risques : `temps × vitesse` saute quand la vitesse change : accumuler la distance côté processeur.
- Stratégie : des uniformes partagés et une fonction GLSL courte, comme `CLOUD_SHADE_GLSL`.
- Parallèle : le module, oui ; son branchement dans `ground.ts`, à coordonner.

### 2. Fonctionnalités graphiques manquantes

**E4. Panaches de sable sur les crêtes (lot 35).** Résultat : voiles de sable arrachés aux hautes dunes. Fichiers : nouveau
module, `src/warmup.ts`, `src/main.ts`. Dépend de E2 et E3 (une version simple peut chercher les crêtes avec `terrain.probe`).
Risque : la transparence coûte cher sur puce intégrée. Stratégie : quelques dizaines de bandes instanciées, bornées en
surface d'écran. Parallèle : oui.

**E5. Nuit et crépuscules (lots 12, 20, 21, 95).** Résultat : voie lactée, halo et contre-jour de lune, brume basse, fleurs du
Chiendent luisantes, humeurs de nuit propres à `contrast` (`DARK` vient encore de `legacy`). Fichiers : `look.ts`, `sky.ts`,
`daylight.ts`, `roots.ts`. Risque : perdre la lisibilité en roulant. Parallèle : oui, hors `ground.ts`.

**E6. Eau, sel et volcans de l'Atacama (lots 29, 30, 92).** Résultat : eau à rides et reflets, cônes noirs à un kilomètre,
chaussée nette sous le sel. Fichiers : `ground.ts`, `features.ts` (`vent`), `skyline.ts`. Risque : shader déjà lourd.
Stratégie : corriger d'abord la teinte (la brume et le ciel éclaircissent le noir) avant toute géométrie. Parallèle : non avec
un autre chantier de `ground.ts`.

**E9. Ombres fixes en cache (lots 49, 50).** Résultat : de vraies ombres d'objets au-delà de 25 m. Fichiers : `daylight.ts`,
`props.ts`, `main.ts`. Risque : à 300 km/h, une carte en cache se périme plusieurs fois par seconde. À n'entreprendre qu'après
mesure sur le portable. Parallèle : oui.

### 3. Générateurs procéduraux manquants

**E7. Les cinq compositions absentes (lot 89), et le Chiendent (lots 62, 63, 88).**
- *Cratère contaminé* : partir de `meteor` / `cinder` de `features.ts`, racines (`landmarks.ts`) qui convergent, sol soulevé en
  bourrelets, teinte sombre. C'est la plus porteuse pour l'univers : la commencer par une valeur « contamination » de `World`.
- *Vallée des géants* : rangée de monuments le long d'une vallée ou d'une route. *Oasis morte* : variante du lieu `oasis` sans eau,
  argile et `snag_*`. *Corridor du vent* : deux crêtes parallèles, sable au milieu, dépend de E3. *Falaise suspendue* : E1.
- Fichiers : `features.ts`, `formations.ts`, `biomes.ts` (règles), `landmarks.ts`, `scatter.ts`.
- Risque : une forme de plus dans une liste existante décale les tirages et déplace des routes de la génération 5. Prévenir et
  refaire les lieux de référence. Tant que la génération 5 n'est pas publiée, c'est permis.
- Parallèle : une composition par agent si chacune vit dans son fichier, avec un seul agent pour les brancher.

**E8. Namib monumental (lot 93).** Mur de dunes derrière les vleis, dune cathédrale isolée. Fichiers : `worldgen.ts` (`raw`,
`vlei`). Risque : point de départ (couper pendant `seeking`). Parallèle : non avec un autre travail dans `raw()`.

**E10. Routes qui révèlent (lot 90).** Tracé qui vise un monument ou un col, bande nivelée plus étroite en pays spectaculaire.
Fichiers : `network.ts`, `atlas.ts` (`BANK`). Risque élevé : routes, lieux, ponts et conduite. Parallèle : non, chantier isolé.

### 4. Améliorations artistiques nécessitant du code

- **E11. Sol** : fondus par hauteur entre matières et fin des bandes blanches à bord droit (31), grandes rides et fondu selon
  la vitesse (24), coulures et cavités (43), scintillements (25). `ground.ts`, un seul agent.
- **E12. Berges et végétation** : arbres le long des lits (84), dos de baleine sombres (94), Mojave entre les bois (91).
  `scatter.ts`, `biomes.ts`.
- **E13. Pete et créatures dans la lumière** (61) : rebond du sol, contre-jour, protection des teintes claires. `player.ts`,
  `chiendent/`, `grade.ts`. Parallèle : oui.
- **E14. Poussière basse et mirages** (18, 39) : `sky.ts`, `ground.ts`.

### 5. Optimisations structurelles

- **E15. Géants** : trouver leur route sans relire chaque case. `giantIn()`. Gain visé : une bonne part des 10 % de calcul.
- **E16. Pose des objets** : `scatter()` et `gather()` demandent `world.place()` point par point (29 µs) ; relire les hauteurs déjà
  calculées de la feuille. C'est le levier le plus prometteur du worker.
- **E17. Bruits de `raw()`** : vallées et sol dur ajoutés sans mesure. Refuser plus tôt.
- **E18. Shader du sol en variantes** (57) et **budget adaptatif** (58) : dégrader des effets avant la netteté.
- **E19. Caches sans limite** de `World` et `Outcrops` : voir la section F.

### 6. Corrections de bugs connus

| Défaut | Piste |
|---|---|
| « Mesa fantôme » et couture verticale au loin (`border-*`) | `skyline.ts`, jonction avec le sol chargé ; antérieur à la refonte |
| Bandes d'argile blanche à bord droit près de `namib-start` | `raw()` / effacement du sel dans `place()` |
| Chaussée qui s'efface en plaques sales sous le sel (routes 16, 19, 20) | sel rendu à la route dans `place()`, mélange dans `ground.ts` |
| Vue de la route 18 presque noire | ombre du relief, exposition ; cause non cherchée |
| Taches d'ombre qui flottent sous les pierres en pente | `Props.patch` |
| Chaussée ensablée de la route 24 (Outback) | non cherchée |
| Créatures claires brûlées au loin sous `contrast` | `grade.ts`, matière `Chiendent en foule` |
| Grain de roche grossier de près, tronc d'arbre mort géant en bouteille, cercles de tufa peu lisibles | `ground.ts`, `cactus.ts` |

### 7. Stabilisation

Tests `tools/test-*.mjs` et `check-*.mjs`, préchauffage, compatibilité des générations 1 à 4, mesures, seconde critique
indépendante, puis `USUAL = 'contrast'`, fusion dans `main` et vérification en ligne. La génération 5 se fige à la
publication : ensuite, tout changement de relief demande `gen=6`.

### Ce qui peut se faire en même temps

| Agent | Chantiers | Fichiers réservés |
|---|---|---|
| A | E1, puis matière des racines | `landmarks.ts`, `roots.ts` |
| B | E6, E11 | `ground.ts` |
| C | E5 | `look.ts`, `sky.ts`, `daylight.ts` |
| D | E12, E16 | `scatter.ts`, `cactus.ts`, `cover.ts` |
| E | E8, E15, E17, puis branchement de E7 | `worldgen.ts`, `biomes.ts`, `features.ts` |
| F | E3 (module), E4 | nouveaux fichiers |

À ne jamais confier à deux agents à la fois : `ground.ts`, `worldgen.ts`, `biomes.ts`, `main.ts`. E2 et E10 se font seuls.

## F. Dette technique et performances

> Le portable cible a été mesuré depuis : chiffres dans [refonte-graphique-etat.md](refonte-graphique-etat.md).

**Matériel des mesures** : puce **intégrée** AMD de la tour (Ryzen 7 7700X), deux cœurs laissés au navigateur, Chrome sous
Windows. **Rien n'a été mesuré sur le portable cible** (i7-8665U, **Intel UHD 620**, 32 Go, Chrome Linux, 1920×1080), nettement
plus lent. Le but y reste : fluide à 300 km/h avec 1 200 m de vue ; 30 images par seconde sans à-coup ; pas de WebGPU
obligatoire ; ne jamais cacher une régression en baissant résolution, distance ou contenu.

### Dernière mesure complète (n° 13, 26/12, trajet de 3 km à 300 km/h, trois passages)

| | Jeu publié (`4ccae52`) | `refonte-l` = `e21b09c` | `refonte-o` = `61fb90e` |
|---|---:|---:|---:|
| Images par seconde | 111,2 | 93,8 (−16 %) | 83,9 (−25 %) |
| Image médiane | 7,7 ms | 8,0 ms | 14,5 ms |
| Carte graphique | 6,8 ms | 8,3 ms | 9,5 ms |
| JavaScript | 3,6 ms | 4,0 ms | 4,3 ms (budget : 4) |
| Terrain, par seconde de route | 151 ms | 149 ms | 192 ms (budget : environ 160) |
| Appels de dessin / triangles | 260 / 256 000 | 278 / 272 000 | 285 / 297 000 |
| Images de plus de 70 ms | 0 | 0 | 0 |

**Aucune mesure depuis `61fb90e`** : bois, vallées, sol dur, arbres morts et pétrifiés, vleis, tours de sel, volcans et arbustes
sont **non chiffrés**. Le build `refonte-p` (`ac8dce3`) existe, non mesuré.

- **Coûts GPU connus** : cumulus 0,18 ms ; pierres 0,11 ; sable rampant 0,11 ; ombre des nuages 0,08 ; teintes du sable 0,07.
- **Coûts CPU connus** : géants 10 % du calcul de terrain ; rochers, gradins, crêtes, lits et lagunes 5 % ; pose des objets, de
  0,5 à 1 ms par parcelle ; grandes feuilles de 512 m, +50 %.
- **Arbustes, comptés seulement** : jusqu'à 300 proches (156 triangles) et 966 lointains (26), soit environ 72 000 triangles au lieu
  le plus touffu (609 000 dans toute la vue) ; deux appels de dessin.
- **Principale régression** : l'image médiane passe la durée d'une image à 120 Hz ; environ 1,2 ms de carte graphique à regagner.
- **Reporté exprès**, sur consigne : les micro-optimisations. Sans gain déjà constaté : plus de workers, WASM, brume aux sommets.
- **Mémoire** : `World.landmarks`, `giants`, `features`, `shapes`, `reaches` et `Outcrops.families` sont des tables **sans
  éviction**, qui grossissent avec la distance parcourue. Lent, jamais mesuré, à borner (E19).
- **Saccades à grande vitesse** : worker unique proche de sa limite (95 % des feuilles en place en 71 ms, contre 50) ;
  pic JavaScript quand un lieu apparaît (`Cover.survey` relit alors ses cellules d'arbustes) ; matière oubliée au préchauffage.

**Pièges de mesure** : la puce a deux régimes (7 % d'écart pour un même build) : comparer les passages les plus rapides. Écrire
`gen=5` dans chaque variante, sinon le trajet roule en génération 3. Ne rien lancer à côté. Jamais via `/dev/dxg` (fait tomber WSL).

## G. Vérifications reportées

Aucune n'est à faire avant un ensemble cohérent de fonctions. Serveur de développement lancé sur 5180, depuis la branche.
`bench-results/` n'existe que sur la machine de Guillaume, dans `~/Workspaces/raptor-drive`.

| Vérification | Commande ou méthode | Résultats existants |
|---|---|---|
| Captures de référence (40 scènes) | `node tools/reference-scenes.mjs <sortie> --url http://127.0.0.1:5180/ --query "look=contrast" --gen 5` | `bench-results/refonte/avant` ; `refonte/work/gal-7` (`804b195`) |
| Avant / après | `node tools/gallery.mjs bench-results/refonte/avant <après> --roads <routes> --places <lieux> --after "<texte>"` | `docs/galerie-refonte/` (`804b195`, sans arbustes) |
| Conduite, 30 routes | même outil, `--roads 30` | `refonte/work/gal-7r` |
| Six déserts | `--roads 30 --only mojave` (ou un autre) | idem |
| Nuit | `--only arizona-night,border-night,border-road-night`, et `--roads 30 --hour 23` | `gal-7` |
| À pied | `--only border-on-foot`, `node tools/check-foot.mjs` | `gal-7` |
| Trois directions | `--looks legacy,solar,contrast,painted` | `refonte/essais/d1`, `d2` (avant la génération 5) |
| Arbustes | Sahara, Namib, Atacama ; nuit ; passage à 70 m ; 300 km/h | `work/shrub-2`, `shrub-2r` (ancienne forme), `shrub-4`, `shrub-5s` |
| Bancs | voir ci-dessous | `bench-results/ride-refonte-1` à `13b` |
| Coût d'un effet | `FLAGS=cover DIST=<build> QUERY="look=contrast&gen=5" INTEGRATED=1 CORES=2 node tools/ab.mjs` | suivi, mesures 8 et 9 |
| Stabilité | long trajet, mémoire du navigateur, changements de monde (`tools/check-travel.mjs`) | aucun pour la refonte |
| Anciens mondes | `node tools/probes/gen-same.mjs` (`main` sur 5173, branche sur 5180) ; `test-links`, `test-scatter`, `test-deserts` | identiques au 26/12 ; **à refaire** |
| Portable | `npm run measure`, puis relevé F8 | aucun |
| Production, après publication | `node tools/check-online.mjs https://guillaumehanotel.github.io/raptor-drive/`, puis regarder vraiment | — |

```sh
npm run build && cp -r dist bench-results/builds/<nom>
R=$PWD/bench-results/builds
INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2&event=none" OUT=bench-results/ride-refonte-14 VARIANTS="publie@$R/chiendent-final?render=no-zombies&gen=4 o@$R/refonte-o?look=contrast&render=no-zombies&gen=5 tete@$R/<nom>?look=contrast&render=no-zombies&gen=5" npm run ride
```

Une capture n'est valable que si son journal ne contient pas `Shader Error`. Ne modifier aucun fichier pendant une capture :
le serveur recharge la page.

## H. Travaux interrompus

**En cours : les arbustes (lot 98, `src/cover.ts`, commit `85dafe6`).** Le Mojave paraissait nu entre ses bois.

- **Écrit** : un tapis d'arbustes autour de la caméra, par contrées d'environ 330 m et fourrés de 50 m, dosé par désert
  (Mojave 1 ; Arizona 0,6 ; Outback 0,4 ; Sahara 0,14 ; Namib 0,1 ; Atacama 0). Deux lots posent **les mêmes** arbustes : feuillage
  complet et ombre de près (`shrubShape(true)`), silhouette jusqu'à 240 m. Le relais à 70 m se fait dans le shader. Aucun sur les
  routes, le sel, les fortes pentes, ni dans la cour d'un lieu construit (`survey()`, `yard()` ; ponts et tunnels exclus).
- **Fonctionne probablement** : types et build passent, 0 erreur de shader. Vu dans le Mojave et l'Arizona, et autour d'un relais
  routier où la cour restait dégagée.
- **Pas encore bon ou inconnu** : de près, la forme fait plutôt agave que buisson ; vert tirant sur le gris-bleu à l'ombre. Non vus :
  autres déserts avec la forme finale, nuit, relais à 70 m, vitesse. Coût non mesuré.
- **Capture coupée** : `bench-results/refonte/work/gal-8` contient 8 images sur 40, jamais regardées. Ne pas s'y fier.
- **Je comptais ensuite** : regarder les six déserts, adoucir la forme proche, mesurer avec `ab.mjs` (`FLAGS=cover`), refaire la
  galerie, puis passer au mur de dunes du Namib.
- **Pour annuler** : `git revert 85dafe6` ne touche que `src/cover.ts`. Pour couper à l'essai : `render=no-cover` (coupe aussi les pierres).
- **Fichiers expérimentaux** : rien à récupérer. Un premier essai, des buissons semés comme objets dans `gather()`, a été
  retiré : invisible depuis la route, 500 triangles par buisson lointain et trop d'appels à `world.place()`.

### Expériences abandonnées (détail et images dans le suivi)

Parois en « briques » ; buttes en « boîte à chapeau » ; cumulus en tranches nettes ; formule d'étalonnage sans puissance ; crêtes de
26 m, trop basses ; crêtes demandant leur désert à chaque point ; cailloux peints en dômes, qui se lisaient en cratères ; ciel
turquoise du style `painted`, criard à la longue ; chaîne de post-traitement, repoussée faute de mesure.

## I. Recommandations personnelles

**Cinq interventions au plus fort effet visuel** : 1) les surplombs (E1), seule vraie rupture de silhouette encore possible ;
2) le cratère contaminé et ses racines (E7), ce qui rendra le jeu reconnaissable ; 3) du sable qui vole sur les crêtes (E3, E4),
le désert est encore immobile ; 4) des routes qui visent un monument (E10) ; 5) le mur de dunes du Namib (E8).

**Cinq interventions au plus fort effet technique** : 1) mesurer sur le portable, tout le reste en dépend ; 2) la pose des objets sans
`world.place()` (E16) ; 3) la recherche des géants (E15) ; 4) des variantes du shader du sol (E18) ; 5) les masques par sommet (E2).

**À éviter absolument** : ajouter du relief sans contrôler les départs ; toucher aux générations 1 à 4 ; publier la génération 5 trop
tôt, puisqu'elle se fige ; conclure sur les plus beaux lieux ; croire qu'un build qui passe a des shaders valides ; pousser sur
`main` « juste de la documentation », ce qui redéploie ; forcer un push, car Guillaume pousse aussi sur `main`.

**Là où j'ai passé trop de temps** : les micro-mesures de la première journée (sept trajets pour des dixièmes de milliseconde) ; les
cailloux peints, repris trois fois avant d'être remplacés par de vraies pierres ; la couleur, alors que le problème était la forme ;
les légendes et reprises de la galerie ; et, à la fin, la forme d'un arbuste.

**Limites de l'architecture** : une grille de hauteurs interdit tout surplomb ; un seul worker plafonne la richesse du relief ; le
shader du sol fait tout ; relief, routes et point de départ dépendent les uns des autres, donc chaque ajout déplace autre chose ;
les lointains sont en partie une toile peinte ; `worldgen.ts` approche 900 lignes et ses couches se connaissent trop.

**Ce que je changerais** : une pile de couches de relief déclarées une seule fois et jouées à l'identique par `place()` et
`relief()` ; un départ et des routes figés sur un relief de base que les ajouts ne modifient plus ; des compositions décrites en
données (forme, objets, matière, lien à la route) plutôt qu'en code épars ; des lieux de référence retrouvés par leur nature
(« une arche sur une route ») et non par coordonnées.

**Avis franc** : l'image a changé de catégorie en Arizona et dans l'Outback, l'Atacama et le Namib ont trouvé leur idée, le Mojave reste le
plus faible. La qualité moyenne le long des routes est encore bien en dessous des meilleurs endroits, et le coût n'est pas
maîtrisé : au dernier relevé −25 %, sans doute davantage aujourd'hui. Il faudra choisir avant de publier.
