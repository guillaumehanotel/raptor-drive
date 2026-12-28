# L’atlas, V17

La carte routière de la feuille 42, imprimée « édition du lundi » avant la coupure, pliée douze fois, puis annotée par Pete.

## Voir
- `npm run dev`, puis `labs.html?atlas-lab` : M (ou le bouton Affichage d’une manette) déplie la carte sur le vrai canton. Le panneau rejoue quatre moments d’une partie et pose n’importe quel état sur n’importe quel lieu.
- `labs.html?atlas-lab&table&moment=late&open` : la carte seule, sans la 3D. Moments : `first`, `day`, `half`, `late`.
- `node tools/check-atlas.mjs` : contrôles de la sauvegarde et des données.
- `node tools/build-atlas.mjs` : réimprime `public/atlas/canton.webp`. **À relancer quand le relief, les routes ou les lieux du canton changent.**

## Ce qui est imprimé, ce que Pete ajoute
| Imprimé (image, hors ligne) | Ajouté par Pete (dessiné à l’ouverture) |
|---|---|
| relief ombré, courbes et hachures calculés sur les hauteurs du canton ; routes, voie, fleuve, lacs encore pleins, bac, îlots de La Corolle, des Balcons et de l’ancien quai de Port-à-Sec | étiquettes du dépôt, dessins, notes, pistes roulées, conduite bleue, enveloppes, signes |

- **Rien de gris sur l’inconnu.** Seuls les volets utiles sont dépliés ; un volet neuf s’ouvre sous les yeux du joueur, par-dessous la carte déjà lue. Une mission proposée, ou un lieu dont on parle (`hearOf`), ouvre la feuille jusqu’à lui. Les pistes ne sont pas imprimées : elles se dessinent quand on y roule.
- **États d’un lieu** : inconnu (rien), vu de loin (point d’interrogation), découvert (cercle, étiquette, deux mots), exploré (petit dessin), accompli (tampon 42), réhabilité (dessin colorié, note barrée et corrigée en bleu, l’eau revient le long de la route).
- **Peu de signes à la fois** : points de vue, sauts et curiosités n’apparaissent qu’en approchant l’œil.
- **Aide tardive** : à partir de 80 % des lieux d’une région, un grand cercle au crayon entoure à peu près ce qui manque, et le carnet donne le compte.
- **Destination suivie** : une épine de cactus plantée dans le chapeau de Pete, sur le toit du camion quand il conduit ; elle penche vers le lieu et oscille comme une aiguille. En vue intérieure, un trait de craie au bord de l’image. Le trait seul a été essayé partout : plus lisible, mais il redevient une interface.

- **Placement** : `layout.ts` cherche une place libre pour chaque étiquette, note, tampon et enveloppe ; ce qui n’en trouve pas attend qu’on approche. Rien ne sort du cadre imprimé.
- **Carnet rempli en jouant** (`Scout`) : carte postale à chaque point de vue, menu là où Pete entre à pied, longueur des quatre sauts, vitesse sur le sel, temps du garage à La Corolle. Plaques et chansons attendent d’être posées dans le monde.

## Commandes
| | Clavier | Souris | Manette | Doigts |
|---|---|---|---|---|
| Ouvrir, fermer | M, Échap | croix | Affichage, B | croix |
| Se déplacer, zoomer | flèches, + et − | glisser, molette | sticks, gâchettes | glisser, pincer |
| Suivre | Entrée (deux fois sur une ligne du carnet) | clic puis Suivre | A | toucher puis Suivre |
| Marquer, gommer | X, Suppr | clic droit | X | appui long |
| Carnet | Tab | bouton carnet | Y | bouton carnet |

## Brancher
Importer depuis `src/atlas/index` (`src/atlas.ts` est un autre fichier, l’atlas des textures).

```ts
import { Atlas, Guide, hearOf, Scout, save } from '../atlas/index';
hearOf(save, 'moulin'); // on en parle : vu de loin, rien d’écrit encore
save.discover('moulin'); save.explore('moulin'); save.accomplish('moulin'); save.restore('moulin');
save.setJob('last-train', 'taken'); save.record('garage-corolle', 604, true); save.collect('menus', 'bistrot');
save.follow('train'); const off = save.on((change) => { /* change.kind */ });
const atlas = new Atlas({ pose: () => ({ x, z, heading }), onToggle: (open) => { stage.paused = open; }, sound: stage.sound });
void atlas.prepare(); atlas.toggle();
new Scout(stage, height, save, PLACES); // découvre en roulant et en marchant
new Guide(stage, save); // l’épine
```

`src/atlas/save.ts` ne dessine rien : une seule partie sous la clé `jpl-save`, versionnée, écrite toute seule, la précédente gardée à côté, `export()` et `import(texte)` en clair. Un état ne redescend jamais.

## À trancher
Les mots de Pete, les noms des missions et le contenu des collections (`src/atlas/data.ts`) sont des propositions.
