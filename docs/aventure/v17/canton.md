# Le premier canton, V17

Quatorze kilomètres de Grande Route, du garage de Pete à La Corolle. Quatre lieux finis y tiennent à la place des maquettes de la V16 : La Corolle, Les Balcons, Port-à-Sec et le garage, où l’on commence.

## Voir

`npm run dev`, puis `labs.html?canton-lab` : on part du garage. Options : `&hour=16.4`, `&mode=drive|walk|orbit`, `&x=…&z=…` pour partir d’ailleurs. Le panneau « Aller à » dépose devant chaque lieu, « Points de vue » aux belvédères.

| Lieu | Où (x, z) | On y entre par |
|---|---|---|
| Garage de Pete | (5 838, −5 432), à 66 m d’altitude, face à l’ouest | le chemin du garage |
| La Corolle | (0, 0) ; porte en (−4, −250) | la Grande Route, dont le goudron meurt dans le sable à 60 m de la porte |
| Les Balcons | (1 750, −3 900) | la route des Balcons à l’est (8,4 %), la route du Couchant à l’ouest (16,6 %) |
| Port-à-Sec | (5 400, −2 250) | la route du Port, sur le sel |

Repère : x vers l’est, z vers le sud, (0, 0) au pied du collecteur ; cap = atan2(x, z).

Vues utiles : le balcon de la Crête (960, −2 330) et le col du Saut (1 965, −432) pour le collecteur, à 2,5 et 2 km ; la corniche des Balcons (1 985, −3 959), où la ville se découvre d’un coup ; la descente vers le Miroir (5 330, −3 950) pour les cargos, à 1,7 km.

## Reconstruire

| Quand | Commande | Durée |
|---|---|---|
| Le relief, une route ou la terre d’un lieu change (`src/canton/plan.ts`, `relief.ts`, les `plan.ts` des villes) | `node tools/build-canton.mjs` | 90 s |
| Seul le tracé d’une route change | `node tools/build-canton.mjs roads` | 25 s |
| Une ville change d’allure de loin | `ONLY=corolle node tools/lab-shots.mjs bench-results/skylines tools/build-skylines.mjs` (`balcons`, `port-a-sec`, `garage`) | 1 à 2 min |
| Après l’un des deux premiers | `node tools/build-atlas.mjs`, puis `node tools/check-atlas.mjs` | 30 s |

## Contrôler

- `node tools/check-canton.mjs [adresse] [relay town balcons port] [--shots=dossier]` conduit au clavier et compte chutes, blocages et images longues. `relay` et `town` font le trajet du garage au pied de l’escalier de La Corolle, `balcons` traverse la gorge d’une porte à l’autre, `port` va du croisement à la chaussée du cargo.
- `ONLY=corolle,balcons,port node tools/lab-shots.mjs bench-results/canton/walk tools/walk-canton.mjs` fait entrer Pete à pied.
- Une image longue isolée ne prouve rien sur une machine chargée : la refaire deux fois au même endroit, et comparer à une route vide.

## Poser un lieu fini

1. **Sa terre** : une entrée dans `ESTATES` (`src/canton/estates.ts`). `land` et `soil` sont des fonctions pures, dans le repère du lieu ; `whole` et `gone` disent jusqu’où elles règnent. `over: true` si le lieu passe avant les routes.
2. **Sa place et ses distances** : `PLACES` dans `plan.ts`, puis `sites.ts`. `near` = quand on commence à bâtir, `show` = quand le vrai lieu remplace la silhouette.
3. **Son chargement** : une fonction dans `towns.ts` qui rend un `Settled`. Il branche le regard, les habitants, l’heure, les lampes, les sols bâtis (`stage.ground.decks`) et rend tout au départ.
4. **Sa silhouette** : `TOWNS` dans `tools/build-skylines.mjs`. `paint` fait compter les couleurs, pour un lieu de planches peintes.

Règles tirées des mesures :

- Rien de long dans une image : `paced(…)` et `rows(…)` (`src/architecture/pace.ts`) pour ce qui touche la scène, un fil à part pour le reste (`src/quarter/sculptor.ts` pour modèles et sols, `src/folk/carving.ts` pour les habitants).
- **Tout ce qui entre dans la scène en roulant passe par `warm()`** (`towns.ts`). Un seul programme de matière compilé au moment de dessiner bloque l’image plus d’une seconde.
- Un corps solide se crée par `stop`, `pave` ou `part` de `Ensemble`, jamais par `world.createCollider` : c’est ce qui permet de le rendre.
- Une foule prête mais pas encore animée ne se dessine pas ; la compter dans `renderer.info` avant de publier.

## Ce qui reste faible

- Les Balcons ne se voient d’aucun point du plateau : la ville est au fond de sa gorge, on la découvre sur la corniche. Le garage, une maison seule, ne se distingue pas non plus à 500 m : c’est sa table rocheuse qui le signale.
- La silhouette de Port-à-Sec garde des traînées dans ses bordés, visibles à la longue-vue jusqu’à 550 m de la coque.
- De nuit, le sol de sel du port reste plus bleu que celui du Miroir ; la limite se voit à la chaussée.
- Un programme de matière propre à un lieu ou à une histoire, ajouté sans `warm()`, retient encore l’image plus d’une seconde à sa première apparition.
