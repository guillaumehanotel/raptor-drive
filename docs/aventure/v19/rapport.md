# V19 — Rapport final

**Le mode Histoire a maintenant un pays : une carte dessinée à la main de 36 km de côté, trois villes redessinées depuis leur site, parcourables en entier, où chaque maison habitée a un chemin jusqu’à sa porte.** Tout est en volumes gris, dans deux laboratoires publiés ; rien n’a changé dans le jeu ni dans le mode Libre. Ce qui manque le plus : les bourgs et villages ne sont que placés, et une seule grande route est travaillée.

![La Grande Rigole](img/carte-la-grande-rigole.webp)

## 1. La carte définitive

**La Grande Rigole** : un pays en pente, du Rempart au nord-est jusqu’à l’ancienne mer à l’ouest, tenu par une seule rivière. Les Balcons sont en amont dans le canyon, La Corolle au milieu dans la cuvette, Port-à-Sec à l’embouchure. Six régions, 35 lieux, 28 routes. Fichier : `public/world/la-grande-rigole.json`. Détail : [atlas](atlas.md).

## 2. Les alternatives

**La Roue** (capitale au centre, cinq pays en pétales, rayons et rocade) et **Le Bassin** (la mer morte au centre, les villes sur ses rives). Elles sont conservées (`public/world/la-roue.json`, `le-bassin.json`) et s’ouvrent dans le même atelier. Comparaison : [cartes](cartes.md).

| La Roue | Le Bassin |
|---|---|
| ![La Roue](img/carte-la-roue.webp) | ![Le Bassin](img/carte-le-bassin.webp) |

## 3. Les raisons du choix

1. La géographie raconte l’histoire sans texte : l’eau descend, on la remonte.
2. Les trajets ont des longueurs différentes (de 3 à 12 minutes) : il y a des voisins et des bouts du monde. Dans La Roue tout est à 4 ou 5 minutes.
3. Chaque ville a une raison d’être là, donc une forme. Dans Le Bassin, le centre du monde est vide et les deux villes les plus proches sont à 31 km par la route.
4. Elle garde le meilleur des deux autres : la rocade et la Corniche de La Roue, la Traversée du Sel du Bassin.

## 4. Superficie et distances

- Feuille de 36 × 36 km (1 296 km²) ; les lieux tiennent dans 27 × 32 km, le triangle des trois villes dans 12 × 10 km.
- 223 km de routes : 33 km de grande route, 59 km de route, 110 km de piste, 21 km de voie ferrée.
- À vol d’oiseau : La Corolle – Les Balcons 10,5 km ; La Corolle – Port-à-Sec 10,2 km ; La Corolle – garage de Pete 12,5 km ; Les Balcons – Port-à-Sec 14,3 km.

## 5. Temps de trajet

Mesurés avec les vitesses réelles du Raptor (229 km/h sur grande route, 197 sur piste), virages et freinages comptés. « Tranquille » = 35 % plus lent.

| Trajet | Par la route | À fond | Tranquille |
|---|---:|---:|---:|
| La Corolle → Les Balcons | 13,7 km | 4 min 07 | 5 min 34 |
| La Corolle → Port-à-Sec | 11,4 km | 3 min 39 | 4 min 56 |
| La Corolle → garage de Pete | 15,9 km | 4 min 35 | 6 min 11 |
| Les Balcons → Port-à-Sec | 22,8 km | 6 min 35 | 8 min 53 |
| La Corolle → Midi-Moins-Cinq (le plus proche) | 6,9 km | 2 min 12 | 2 min 58 |
| La Corolle → La Souche (le plus loin) | 28,1 km | 8 min 59 | 12 min 07 |

Tous les autres : [atlas](atlas.md#temps-de-trajet).

## 6. L’histoire géographique

La pluie tombe au nord du Rempart et ressort à son pied : c’est toute l’eau du pays. La Compagnie hydraulique a barré la rivière, bâti le Grand Aqueduc il y a deux cents ans, puis planté le Grand Porte-Greffe, dont les racines portaient l’eau jusqu’au bout des routes. La mer, privée de sa rivière, a reculé quatre fois. Une racine est descendue trop profond sous les Dunes Rouges : le mal est venu par là, a remonté le réseau, et l’eau s’est arrêtée. Récit complet et traces visibles : [histoire géographique](histoire-geographique.md).

## 7. Le plan de chaque ville

| | Les Balcons | La Corolle | Port-à-Sec |
|---|---|---|---|
| Site | Un canyon de 170 m, un pont | Une cuvette, un bassin, un anneau | Une ria fermée, quatre quais étagés |
| Emprise | 1 km de rayon | 1,25 km de rayon | 1,15 km de rayon |
| Bâtiments (habités) | 848 (249) | 2 849 (1 350) | 1 012 (415) |
| Fiche | [balcons](villes/balcons.md) | [corolle](villes/corolle.md) | [port](villes/port.md) |

![Les Balcons](img/balcons-plan.webp)
![La Corolle](img/corolle-plan.webp)
![Port-à-Sec](img/port-plan.webp)

## 8. Les quartiers

- **Les Balcons, dix quartiers** étagés de 213 à 383 m : Le Fond, Les Basses, Les Nids, Le Milieu, Le Pont, Les Creux, La Carrière, Les Hautes, La Ville-Haute, Les Remises.
- **La Corolle, six quartiers** en anneaux : Les Dessous, Le Pistil, Les Pétales, La Ceinture, Les Jardinières, Les Confins.
- **Port-à-Sec, sept quartiers** : Le Vieux Bassin, Les Darses, L’Arsenal, Les Échelles, La Haute, Les Armateurs, Les Quais Perdus.

Chaque quartier a son histoire, sa forme, ses habitants, ses activités, ses accès et ce qu’on y trouve : voir les fiches.

## 9. Les réseaux routiers

| | Les Balcons | La Corolle | Port-à-Sec |
|---|---:|---:|---:|
| Routes carrossables | 2,46 km | 17,33 km | 9,78 km |
| Rues | 8,34 km | 5,78 km | 2,97 km |
| Portes atteintes en voiture | 334 | 1 948 | 838 |
| Entrées de ville | 5 | 6 | 4 |

Le territoire : 28 routes, chacune avec son nom, son état et sa raison ; la Grande Route de l’ouest est travaillée dans les deux sens ([routes](routes.md)).

![La Grande Route de l’ouest](img/carte-grande-route-ouest.webp)
![Sa fiche, aller et retour](img/route-grande-route-ouest.webp)

## 10. Les réseaux piétons

| | Les Balcons | La Corolle | Port-à-Sec |
|---|---:|---:|---:|
| Ruelles et venelles | 1,61 km | 3,53 km | 4,45 km |
| Escaliers | 2,89 km | 404 m | 1,77 km |
| Passerelles | 715 m | 3,16 km | 840 m |
| Rampes | 1,87 km | — | 179 m |
| Portes atteintes à pied seulement | 510 | 901 | 160 |
| Boucles du réseau | 72 | 80 | 37 |

![Qui passe où aux Balcons](img/balcons-circulations.webp)

## 11. Les circulations verticales

- **Les Balcons** (170 m de dénivelé, 14 niveaux) : l’ascenseur du Pont, le Funiculaire des Terrasses, deux escaliers en vis dans les piles du pont, le monte-charge de la Carrière (réservé au service), le Grand Escalier et 2,9 km d’escaliers. Chaque niveau habité a au moins deux montées.
- **La Corolle** (niveaux 111, 120, 137 et 176 m) : l’ascenseur du Porte-Greffe, les passerelles de l’anneau.
- **Port-à-Sec** (sept niveaux de 18 à 109 m) : le Monte-Charge (plan incliné entre les quais et la Haute), l’ascenseur du Transbordeur, les Échelles (un quartier d’escaliers).

![Coupe des Balcons au Pont](img/balcons-coupe-pont.webp)
![Coupe de Port-à-Sec](img/port-coupe.webp)

## 12. Les prototypes

Sur le site publié, dans Paramètres → Laboratoires, ou directement :

| Prototype | Adresse |
|---|---|
| Tous les laboratoires | https://guillaumehanotel.github.io/raptor-drive/labs.html |
| Atelier du monde : la carte | https://guillaumehanotel.github.io/raptor-drive/labs.html?territory-lab&world=la-grande-rigole |
| Au volant sur la Grande Route de l’ouest | https://guillaumehanotel.github.io/raptor-drive/labs.html?territory-lab&world=la-grande-rigole&visit=-3000,-900&mode=drive |
| Les Balcons : le plan | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=balcons |
| Les Balcons : qui atteint chaque porte | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=balcons&view=access |
| Les Balcons debout | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=balcons&visit=3200,-9450&mode=orbit |
| La Corolle debout | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=corolle&visit=1000,800&mode=orbit |
| Port-à-Sec à pied, sur le quai du Vieux Bassin | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=port&visit=-8660,-1913&mode=walk |
| Port-à-Sec, sur le tablier du Transbordeur | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=port&visit=-8967,-1737,113&mode=walk |
| Port-à-Sec au volant, porte de la Rigole | https://guillaumehanotel.github.io/raptor-drive/labs.html?town-lab&city=port&visit=-7900,-1500&mode=drive |

Dans une ville debout : boutons « À pied », « Au volant », « Vue libre » ; « Aller à » pour sauter d’un quartier à l’autre ; « Accès » pour colorer les bâtiments selon qui les atteint ; « Parcours » pour relancer la sonde.

![Les Balcons à pied](img/balcons-a-pied-a.webp)
![Port-à-Sec à hauteur d’œil](img/port-vues-a.webp)

## 13. Les parcours réellement vérifiés

- **À pied, dans le moteur, avec le corps et les réglages de Pete** : chaque rue, escalier, rampe et passerelle des trois villes, dans les deux sens. 3 078 parcours, 136,6 km, zéro arrêt, zéro palier de machine perdu sur 29.
- **Sur plan** : zéro faute dans les trois villes ; zéro porte habitée sans chemin ordinaire sur 2 014.
- **Au volant** : la Grande Route de l’ouest, mesurée dans les deux sens et vue à onze endroits ; les entrées de ville essayées dans le laboratoire.
- **Sur le jeu construit** (`npm run build`) : treize laboratoires, les deux nouveaux et onze anciens dont la première livraison de la V18, ouverts sans aucune erreur ; le mode Libre démarre et roule.

Détail et méthode : [validation](validation.md).

## 14. Les incohérences restantes

| Où | Quoi |
|---|---|
| Bourgs, villages, relais | Placés et figurés par des volumes gris, pas dessinés : pas de rues, pas de contrôle des accès |
| Routes | Hors de la Grande Route de l’ouest, toutes les liaisons ont un calme de 70 à 160 s |
| Col du Seuil | La route passe dans une tranchée qui cache la vue un instant de trop |
| Capitale vue de loin | Le Grand Porte-Greffe (64 m) se voit à 6 km mais ne se lit pas comme repère |
| Villes | Cœurs d’îlot vides à La Corolle ; les villes s’arrêtent net, sans périphérie |
| Les Balcons | Les piles du Grand Pont sont trop fines pour ce qu’elles portent |
| Port-à-Sec | La racine de l’Ouest, sur la carte, finit à quelques dizaines de mètres de la fontaine du Vieux Bassin |
| Territoire | L’aqueduc et la voie ferrée sont tracés sur la carte mais pas construits en 3D ; hors de la feuille, le relief est du bruit |
| Jonctions | Le ruban des routes du monde et celui des rues de la ville se superposent aux portes |
| Véhicule | Aucune sonde ne roule chaque rue carrossable comme la capsule marche chaque chemin |
| Performances | Environ 130 images par seconde sur la tour ; rien de mesuré sur un PC ordinaire |
| Jeu | Les missions de la V18 se jouent toujours dans l’ancien canton de 12 km, pas sur la nouvelle carte |

## 15. Les décisions qui demandent ton avis

1. **La hauteur du Grand Porte-Greffe.** Pour qu’il soit le repère du pays depuis les cols, à 6 km, il lui faut environ 120 m au lieu de 64. Je recommande de le grandir : c’est l’objet le plus important de la carte.
2. **Le passage du mode Aventure sur la nouvelle carte.** Les lieux de la V18 (garage, Trois-Gouttes, les cinq histoires) ont tous leur place sur La Grande Rigole, mais les déplacer est un chantier à part. Je recommande de le faire après avoir habillé une première ville.
3. **Quelle ville habiller d’abord.** Je recommande Les Balcons : c’est la plus petite, la plus verticale, et celle dont le défaut était le plus visible en V18.
4. **Des Balcons au port.** Le plus rapide repasse par la capitale (8 min 53) ; la Corniche est plus longue. Soit on l’accepte (la Corniche est la route pour voir, pas pour arriver), soit on la raccourcit. Je recommande de l’accepter.
5. **La taille de la feuille.** 36 km de côté laissent beaucoup de vide au sud. Les trajets entre villes font 5 à 9 minutes : c’est dans la cible. Je recommande de garder la feuille et de laisser le sud aux bouts du monde.
6. **Les noms nouveaux.** Les quartiers des trois villes, les navires du port, et cinq haltes de la Grande Route (Les Norias, Le Radiateur, La Citerne couchée, La Tour des Signaux, Les Gabares) sont de moi : à valider ou à changer.
7. **Le premier village à dessiner.** Je recommande Le Goulet : une gorge, une écluse, la rivière, le rail et la piste superposés.

## 16. Commits et publication

Branche `v19-monde`, intégrée à `main` et poussée ; le site est republié à chaque push sur `main`. Version 19 dans `CHANGELOG.md`.

| Commit | Contenu |
|---|---|
| `99c3d82` | Le monde dessiné à la main : trois cartes en fichiers lisibles |
| `5023662` | Atelier du monde : calques, édition, trajets, visite à pied ou au volant |
| `1bfbdb2` | Les Balcons : plan, blockout, sonde à pied |
| `732a460` | La Corolle : plan, blockout, sonde |
| `8b385df` | Port-à-Sec : plan, blockout, sonde |
| `689ae5c` | Grande Route de l’ouest dans les deux sens, volumes gris sur chaque lieu |
| le suivant | Cette documentation, les vignettes des deux laboratoires, la version 19 |

Rien n’a été modifié dans le jeu : hors des deux laboratoires et du nouveau dossier `src/world/`, la branche ne touche que deux lignes de liste, une option facultative du sol des laboratoires et le serveur de développement.
