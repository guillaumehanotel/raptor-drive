# Mode photo, captures reproductibles et galerie V16 / V17

Trois outils qui vont ensemble : on cherche un cadre dans un laboratoire, on le garde dans une liste, on refait la même liste après chaque changement du moteur.

| Outil | Où |
|---|---|
| Mode photo | groupe « Photo » du panneau : villes, bâtiments, garage, relais, habitants. Touche `P` |
| Prise de vue automatique | `tools/shoot-gallery.mjs`, liste dans `tools/gallery-shots.json` |
| Galerie | `labs.html?gallery-lab` |

## Le mode photo

`photoMode(panel, stage, place?)` (`src/labs/photo.ts`), à appeler après les autres groupes du panneau. `place` sépare les positions de plusieurs lieux d’un même laboratoire (une ville, par exemple).

- **Caméra** : ZQSD, A et E pour descendre et monter, Maj et Alt pour la vitesse, souris pour regarder, molette pour la focale. Manette : sticks, gâchettes pour la hauteur, LB pour aller vite, croix gauche et droite pour la focale. Au doigt : un doigt regarde, deux doigts déplacent.
- **Réglages** : focale de 18 à 200 mm, inclinaison, exposition, heure, grille des tiers, scène figée (d’office).
- **Capture** : PNG à la taille de l’écran, 4K ou 8K. L’image est dessinée par morceaux de la taille de l’écran, sans changer la résolution du jeu.
- **Positions** : gardées par laboratoire dans la mémoire du navigateur (`jpl-photo:…`). « Copier la liste » les donne au format de `gallery-shots.json`, « Coller une liste » les reprend, « Enchaîner » les montre, « Tout capturer » les enregistre une par une.
- **En sortant**, le mode de jeu, la caméra, l’heure, la vue libre et les commandes redeviennent ce qu’ils étaient. Choisir une autre vue dans le panneau quitte le mode photo ; changer l’état d’un lieu garde le cadre.

Le mode ne montre rien que le jeu ne montre pas : même brume, mêmes ombres (centrées 5 m devant l’œil, comme derrière Pete), mêmes détails. Ouvert depuis la vue libre d’un laboratoire, il garde la brume plus lointaine de cette vue, et la position le note (`above`).

**Exposition.** Plus sombre le jour et plus clair la nuit, c’est la vraie exposition du rendu. Plus clair le jour et plus sombre la nuit, l’image est éclaircie une fois dessinée : l’étalonnage lit la nuit dans l’exposition (`src/grade.ts`) et passerait les couleurs au clair de lune. Un blanc déjà brûlé ne retrouve donc pas de détail.

## La liste des plans

```json
{
  "places": { "corolla": "La Corolle" },
  "shots": [
    { "id": "corolla-street", "place": "corolla", "title": "Rue de l’Horloge", "lab": "city-lab&city=corolla&view=street&hour=16.25", "camera": "player", "art": "la-corolle-boulangerie" },
    { "id": "relay-ground", "place": "relay", "title": "Devant les pompes, à 1,60 m", "lab": "restoration-lab&state=3&mode=walk&hour=15", "camera": { "at": [-2.8, 1.6, -9.5], "to": [7, 2.2, 4], "focal": 24 } }
  ]
}
```

| Champ | Sens |
|---|---|
| `lab` | l’adresse, après `labs.html?` |
| `camera` | `"player"` : la caméra normale du joueur, refusée si le laboratoire est en vue libre. `"lab"` : la vue du laboratoire telle quelle. Un objet : `at` et `to` en mètres, `focal` en mm, `roll` en degrés, `above` pour la brume de la vue libre |
| `step` | pas à faire depuis la place où le laboratoire pose Pete : `ahead` et `aside` en mètres (à droite), `turn` en degrés. Suit une rue qui a bougé |
| `pete`, `vehicle` | place exacte : `[x, z, cap, y]`, `[x, z, cap]` |
| `along` | part de la route de la première livraison, de 0 (garage) à 1 (relais) |
| `inside` | depuis le siège du conducteur |
| `hour`, `wait` | heure imposée après l’ouverture ; ms d’attente avant la capture (1 800) |
| `art` | l’illustration correspondante de `docs/villes-vegetales/`, sans extension ; `relais:top` et `relais:bottom` n’en prennent qu’une moitié |
| `note`, `only` | phrase affichée sous le plan ; versions concernées |
| `versions` | ce qui change pour une version : `{ "v17": { "camera": … } }`. La galerie l’indique (« Recadré ») |

L’exposition n’est volontairement pas reprise : une comparaison se fait à la lumière du jeu.

## Refaire les captures

```sh
node tools/shoot-gallery.mjs v17                              # tout, avec les sources de ce dossier
node tools/shoot-gallery.mjs v17 corolla road-wheel           # un lieu, un plan
node tools/shoot-gallery.mjs v16 --from=902a7f4               # un commit, déballé dans /tmp
node tools/shoot-gallery.mjs v16 --from=../raptor-drive       # un autre dossier, seulement lu
node tools/shoot-gallery.mjs essai --draft=bench-results/photo corolla-street   # PNG entier, rien dans public/
node tools/shoot-gallery.mjs --art                            # copies des illustrations
node tools/shoot-gallery.mjs --list                           # après avoir changé un titre ou retiré une image
```

`BASE=http://127.0.0.1:5173/` utilise un serveur déjà lancé, `W` et `H` la taille de la fenêtre, `KB` le poids maximal d’une image (105 Ko). Compter une dizaine de secondes par plan. Chaque image est prise dans le vrai navigateur, sur la vraie carte graphique, sans interface et sans retouche.

`public/gallery/gallery.json` est écrit par l’outil d’après les images présentes : une capture V17 absente laisse la V16 seule, et la page le dit.

## Le jeu de référence V16

Pris le 28/12/2026 sur `902a7f4`. Les positions sont celles que les laboratoires proposaient déjà, plus des positions ordinaires : se retourner dans la rue, s’arrêter devant une boutique, rouler au milieu de la route. Les plans ratés de la V16 (place vide au pied du collecteur, marché dans le noir) y sont, sans choix d’heure flatteuse.

« Depuis le siège » appelle la vue du conducteur du jeu : les laboratoires de la V16 ne la branchaient pas, la touche V y laissait la caméra sur place.

## Limites

- Les nuages, le vent et les habitants ne sont pas au même instant d’une prise à l’autre.
- Un plan à position fixe (`at`, `to`) ne suit pas un lieu reconstruit ailleurs : lui donner un cadre dans `versions`.
- Pas de profondeur de champ.
- Les poussières et les étincelles sont dessinées en points : leur taille est juste en 4K, mais d’autres effets de points peuvent paraître plus fins qu’à l’écran.
