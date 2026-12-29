# La Corolle V19.1 — document de reprise

Mission arrêtée à la demande de Guillaume le 29/12/2026, en cours de route. **Rien n’est publié** : le jeu en ligne et la branche `main` sont restés à la version 19. Tout le travail est sur la branche `v19-1-corolle`, poussée sur GitHub.

## L’essentiel

- **Fait** : le nouveau plan de La Corolle existe. Il est posé sur un relief dessiné avant la ville, il a dix-sept quartiers, ses monuments, son aqueduc, et un laboratoire dédié pour le lire en plan et le parcourir en 3D.
- **Commencé, pas vérifié** : les trois plans alternatifs (A, B, C) se construisent, mais personne ne les a encore regardés ni comparés.
- **Pas commencé** : les validations en marchant et en roulant, la documentation (histoire, quartiers, diagnostic, rapport final), la critique indépendante, la publication.
- **Premier geste à la reprise** : rouvrir le laboratoire et regarder les captures refaites (voir « À regarder en premier »), avant d’écrire quoi que ce soit de nouveau.

## Où est le travail

| Quoi | Où |
|---|---|
| Dossier de travail | `~/Workspaces/raptor-drive-v19` (un second exemplaire du dépôt, branché sur `v19-1-corolle`) |
| Branche | `v19-1-corolle`, à jour sur GitHub ; six commits d’avance sur `main` |
| Dépôt principal | `~/Workspaces/raptor-drive`, sur `main`, non touché par cette mission |
| Texte complet de la mission | `.reprise/mission-v19-1.md` dans le dossier de travail (hors dépôt) |
| Fichiers de travail gardés | `.reprise/` dans le dossier de travail (hors dépôt, voir la fin de ce document) |

## Ce qui est fait

**Le modèle de ville** (`src/world/city.ts`, commun aux trois villes, sans changer les deux autres) :
- une ville porte son site naturel (`plan.site`) : collines, ravins, gradins, dune ;
- les rues se posent sur ce relief puis s’adoucissent, les plus larges décidant pour les autres ;
- chaque maison aplanit sa parcelle à la hauteur de sa rue ;
- le validateur d’accès sait dire, pour chaque porte, qui l’atteint (voiture, à pied, Pete, personne).

Vérifié à chaque étape : `node tools/v19/city.mjs check` donne pour les trois villes de la V19 exactement les mêmes chiffres qu’avant (La Corolle V19 : 2 849 bâtiments ; Les Balcons : 848 ; Port-à-Sec : 1 012).

**La chaîne de fabrication** (`tools/v19-1/`) : on dessine à la main les voies qui comptent et on dit ce qu’est chaque quartier ; l’outil noue les voies, lit les îlots qu’elles laissent, les découpe comme ce quartier-là découpe, puis les bâtit comme il bâtit (autour d’une cour, derrière un mur, en rangées, sous une halle).

| Fichier | Rôle |
|---|---|
| `site.mjs` | Le terrain avant la ville, dessiné à la main |
| `net.mjs` | Les voies telles qu’on les dessine, tenues nouées entre elles |
| `grow.mjs` | Le découpage des îlots |
| `patterns.mjs` | La façon dont chaque quartier bâtit un îlot |
| `town.mjs` | L’assemblage : du dessin au plan que le jeu lit |
| `corolle.mjs` | **Le plan retenu** → `public/world/cities/corolle-191.json` |
| `alternatives.mjs` | Les trois plans comparés → `corolle-a.json`, `corolle-b.json`, `corolle-c.json` |
| `plan.mjs`, `map.mjs`, `draw.mjs` | Les cartes en image |

**Le plan retenu** (`corolle-191`) : 494 chemins, 3 821 bâtiments, 393 îlots. Dix-sept quartiers : Vieille Souche, Rive, Bourg, Halles, Arcades, Foirail, Bains, Pistil, Pétales, Boutures, Cuves, Ferraille, Dessous, Ensablés, Jardinières, Gare, Confins.

Ce qu’il contient de particulier :
- la Vieille Souche en médina sur son rocher, la Table en gradins au centre, la rue de l’Horloge bordée d’arcades ;
- le Grand Aqueduc et la Ceinture sur leurs arches, avec un canal à sec que Pete peut parcourir ;
- la Grande Dune, qui monte jusqu’au tablier de la Ceinture ;
- les Confins : un lotissement fantôme (« Les Tracés »), des fermes, la chapelle et le champ des Bornes, cinq éoliennes ;
- le Grand Porte-Greffe (la plante) distinct du Grand Collecteur (le monument bâti), collé à son fût, avec ses cinq racines qui sortent de terre au-delà des dernières maisons ;
- seize points d’intérêt et sept portes.

**Le laboratoire dédié** (`src/labs/corolle/`, entrée « La Corolle, le plan d’une capitale » dans le portail) :
- en plan : choix du plan, calques, teintes (usage, état, accès, hauteur, époque, largeur des voies), curseur des sept époques, lecture d’un îlot, trajet avec temps à pied et au volant, coupe, passage à la visite ;
- en 3D : volumes par usage (et non des boîtes identiques), arches entre les piles, murs, conduites, cultures, hauteur du Collecteur au choix (64, 120 ou 160 m), points de vue gardés.

Le typage passe (`npx tsc --noEmit` sans erreur au dernier commit du laboratoire).

## À regarder en premier

Ces points ont été corrigés ou produits juste avant l’arrêt, **sans être revus à l’écran**. Les captures d’avant correction sont dans `.reprise/shots/`.

1. **Le canal de Pete sur la Table.** Pete arrivait face à un mur : le canal était plus haut que le sol de la Table à ses deux bouts. Les hauteurs ont été recalées (aqueduc à 135,6 m côté Table, Ceinture à 136,9 m à son départ). À revoir en visite.
2. **Les portes de la rue de l’Horloge.** Elles flottaient au bord de la rue, devant les piliers des arcades. Elles sont maintenant reculées de 2,9 m, au fond de l’arcade. À revoir.
3. **Les piles des arches** ne portent plus de nom (la vue d’en haut en était couverte) et le vert des cultures est adouci. À revoir.
4. **Les liens de visite du portail** : au moins un point d’arrivée est faux. « La médina, à pied » pose Pete sur une pente de sable au-dessus des toits, pas dans une ruelle. Tous les liens de `src/labs/list.ts` sont à essayer un par un.
5. **Jamais regardés** : l’outil en plan du laboratoire (il s’ouvre sans erreur, mais son rendu n’a pas été examiné), la vue d’en haut de la Table, les vues à pied de la Souche et de la Ceinture.
6. **Les trois alternatives** : construites, jamais affichées.

| Plan | Idée | Chemins | Bâtiments | Îlots | Fautes relevées |
|---|---|---|---|---|---|
| A · La Fleur | La Compagnie seule : anneaux et avenues en pétales | 707 | 5 131 | 600 | 80 |
| B · Les Paliers | Une ville sur ses pentes, une rue par niveau | 259 | 1 822 | 224 | 101 |
| C · Les Bourgs | Sept villages qui ont fini par se toucher | 174 | 1 328 | 137 | 73 |
| V19.1 retenu | Synthèse | 494 | 3 821 | 393 | 53 |

Les alternatives réutilisent les sept portes du plan retenu, dont trois n’ont pas de route chez elles : deux à trois fautes « porte » chacune viennent de là. Leurs tailles sont très inégales (A a quatre fois plus de bâtiments que C) : il faudra les ramener à une densité comparable, ou le dire, avant de les comparer.

## Ce qui reste, dans l’ordre

1. **Revoir à l’écran** les six points ci-dessus et corriger.
2. **Mesurer les quatre plans et la V19 avec les mêmes critères.** L’outil était en cours d’écriture (`tools/v19-1/measure.mjs`, pas encore créé). Critères prévus : longueur de voies par usage, nombre de boucles et d’impasses, carrefours à plus de quatre branches, taille des îlots, part des rues en cercle ou en rayon autour du centre (ce qui rend la V19 « mathématique »), dénivelé réellement habité, temps de traversée porte à porte à pied et au volant, détour moyen, part des rues d’où l’on voit le Collecteur à 64, 120 et 160 m.
3. **Comparer A, B, C** (cartes, mesures), écrire le choix. Synthèse pressentie : l’ossature de C (des bourgs), le geste concentrique de la Compagnie limité à la Table et à la Ceinture (A), les niveaux et la descente de l’eau (B).
4. **Valider en vrai** : la sonde qui marche chaque rue, puis des trajets continus porte à porte sans téléportation (six en voiture, cinq à pied, cinq de Pete), en mesurant les vraies vitesses du véhicule. Les allures au volant affichées dans le laboratoire sont pour l’instant des estimations.
5. **Corriger selon la sonde** : escaliers trop raides de la Vieille Souche, bosses aux quatre portes (la route du monde et la rue de la ville ne se rejoignent pas à la même hauteur).
6. **Études demandées** : trois tailles de ville, hauteur du Collecteur.
7. **Écrire** dans `docs/aventure/v19-1/` : diagnostic illustré de la V19, recherches (découverte → décision), site, histoire en sept époques avec une carte chacune, quartiers (seize attributs et une marque reconnaissable en noir et blanc — les champs descriptifs des quartiers sont encore vides dans `corolle.mjs`), monuments, trois réseaux, quinze situations de level design, arrivées, comparaison V19 / V19.1 en images.
8. **Critique sévère** par un relecteur indépendant, puis retouches.
9. **Rapport final** en seize points.
10. **Publier** : vignette du laboratoire (`public/labs/corolle-lab.webp`), entrée 20 du `CHANGELOG.md`, build, essai des laboratoires sur le jeu construit (dont l’ancien `town-lab`, dont un fichier commun a été ouvert à une variante), fusion dans `main`, vérification en ligne.

## Reprendre : les commandes

Toujours depuis `~/Workspaces/raptor-drive-v19`.

```sh
node tools/v19-1/corolle.mjs                 # reconstruit le plan retenu (4 s)
node tools/v19-1/alternatives.mjs [a|b|c]    # reconstruit les alternatives
node tools/v19-1/plan.mjs corolle-191 out.png [--age 3] [--houses kind] [--streets who] [--layers …] [--box e0,s0,e1,s1]
npx tsc --noEmit                             # typage
node tools/v19/city.mjs check                # les trois villes V19 ne doivent pas bouger
node .reprise/diagnostics/faults.mjs [plan]  # fautes du plan, par type
node tools/lab-shots.mjs <dossier> <script.mjs>   # captures sur la vraie carte graphique
npm run dev                                  # puis labs.html?corolle-lab
```

Adresses du laboratoire :
- `labs.html?corolle-lab` : le plan ; `&plan=corolle-a` (ou `-b`, `-c`, `corolle` pour la V19) ;
- `&visit=x,z&mode=walk` (ou `drive`, `orbit`) : la visite ; `&heading=` pour l’orientation ; `&collector=64` pour la hauteur du Collecteur.

Les coordonnées de `visit` sont celles du monde : le centre de la ville est en (1000, 800), l’est vers les x croissants, le **sud** vers les z croissants.

## Décisions déjà prises

- **On ne touche pas à la carte du monde.** Ce que la ville demande à la carte (rocade retracée, trop-plein dans son ravin) est porté par le plan (`plan.asks`) et appliqué à la volée. Décider de l’inscrire pour de bon dans la carte reste à Guillaume.
- **Le canon est la V17** (`docs/aventure/v17/histoire.md`) : la Coupure, il y a onze ans ; le Porte-Greffe planté il y a soixante ans ; « le haut dort, le bas tient ». Le texte géographique de la V19 s’en écarte : on ne le suit pas et on ne le modifie pas.
- **Collecteur et Porte-Greffe sont deux choses** : un monument bâti, une plante qui s’y est accrochée. La V19 les confondait.
- **Le troisième réseau, celui de Pete** : « on monte par la Table, on redescend en planant ». Pete n’a ni escalade, ni échelle, ni grappin dans le jeu ; ce réseau ne repose donc que sur le plain-pied, des marches d’au plus 1,35 m et le poncho.
- **Le plan de la V19 est gardé** (`corolle.json`) et reste celui du mode Aventure tant que Guillaume n’a pas tranché.
- **Périmètre** : La Corolle seulement. Les Balcons et Port-à-Sec ne sont pas modifiés.

## Pièges rencontrés

- Une rue droite ne suivait le terrain qu’à ses deux bouts, comme une corde tendue : elle est maintenant échantillonnée tous les 5 m.
- Une maison de rive qui fixe elle-même sa hauteur se retrouve décalée de sa rue quand celle-ci est en remblai : c’est le modèle qui la pose.
- Refuser les ruelles de plus de 62 % supprimait 86 ruelles de la Vieille Souche : le seuil est à 130 %, à juger en marchant.
- Un porche ne se pose que si la cour est à moins de 1,4 m de la rue ; sinon il crée une venelle coupée du reste.
- Dans les scripts de diagnostic, `bump.mjs` numérote les voies autrement que le plan.

## Fautes connues du plan retenu

53 au dernier relevé, contre 179 au début du chantier :
- 10 maisons en travers d’une venelle ;
- 3 commerces trop loin d’une rue carrossable (deux serres, une auberge des Bains) ;
- 19 seuils décalés de leur rue (Vieille Souche, Boutures) ;
- 21 pentes trop fortes : de petits ressauts de 30 à 60 cm sur quelques rues, les bosses aux portes, et des escaliers à plus de 100 % sur les fronts de banc de l’Éperon.

Le validateur, devenu plus strict, signale aussi des fautes **hors périmètre**, laissées telles quelles : Les Balcons (1 porte, 7 livraisons, 33 seuils) et Port-à-Sec (28 livraisons, 16 seuils).

## Fichiers de travail hors dépôt

Dans `~/Workspaces/raptor-drive-v19/.reprise/` (ignoré par git, sur cette machine seulement) :
- `mission-v19-1.md` : le texte complet de la mission ;
- `research/` : trois rapports de recherche (villes de jeux, villes réelles, level design). **À relire avant de les mettre dans le dépôt, qui est public** ;
- `diagnostics/` : les scripts de contrôle (`faults`, `steep`, `blockf`, `stepf`, `wayid`…) et les deux scripts de captures ;
- `shots/` : les dernières captures et cartes.

Les six images de référence de Guillaume sont restées dans son dossier Téléchargements de Windows.
