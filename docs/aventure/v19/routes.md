# Les routes

**Le réseau est tracé (28 routes, 223 km) et une première grande liaison est travaillée dans les deux sens : la Grande Route de l’ouest, entre La Corolle et Port-à-Sec, où plus aucun calme ne dépasse 46 secondes.** Les autres liaisons sont mesurées par le même outil et montrent ce qu’il leur manque.

## Comment une route est jugée

`node tools/v19/road.mjs` suit une liaison comme son conducteur, tous les 20 m, dans un sens puis dans l’autre. Il note chaque **moment** : un lieu qui entre en vue devant soi, un lieu qu’on longe, une crête qu’on passe, un creux, un changement de route. Un lieu « en vue » dépasse d’un demi-degré ce qui le cache ; il se lit comme repère au-delà d’un degré (1,75 % de sa distance). L’outil en tire trois mesures :

- **le plus long calme** : le temps le plus long sans rien de neuf, à allure tranquille. La cible est 40 secondes, la limite une minute ;
- **l’arrivée** : d’où la ville se voit pour la première fois, combien de temps elle se cache, d’où elle est rendue ;
- **le profil** : altitudes et pente la plus forte.

## La Grande Route de l’ouest, dans les deux sens

![La Grande Route de l’ouest sur la carte](img/carte-grande-route-ouest.webp)
![Fiche de la Grande Route de l’ouest](img/route-grande-route-ouest.webp)

10,2 km, quatre minutes à allure tranquille. Avant le travail, le trajet avait un calme de 87 secondes à l’aller (toute la montée du Seuil) et de 95 secondes au retour (toute la descente). Cinq haltes ont été ajoutées, chacune avec sa raison dans l’histoire du pays :

| Halte | Où | Ce qu’elle apporte |
|---|---|---|
| **Les Norias** | Au gué, 1,3 km après la porte de l’Ouest | Trois roues de vingt mètres au-dessus du lit à sec : le premier repère en sortant de la capitale, le dernier en y rentrant |
| **Le Radiateur** | Au pied de la côte | Un relais : l’arrêt avant la montée |
| **La Citerne couchée** | Dans le dernier lacet | Une épave au bord de la route, à mi-pente |
| **La Tour des Signaux** | Sur la crête du Seuil | Le repère du col, visible des deux versants : on sait où l’on va dès le pied de la côte |
| **Les Gabares** | Dans le delta, 1 km avant le port | Sept péniches en file : l’annonce du port |

**Aller, de la capitale au port** : les Norias et le gué (33 s), le Radiateur et la tour qui paraît sur la crête (1 min 10), la Citerne (1 min 36), la tour et le col (2 min), puis d’un coup la mer morte et Port-à-Sec, à 4,3 km, qui ne quittent plus le pare-brise pendant la descente ; les Gabares (2 min 57), la porte de la Rigole (3 min 17).

**Retour, du port à la capitale** : les Gabares, la tour en vue dès la sortie du port (56 s), la montée, le col (1 min 41), et la Cuvette entière avec La Corolle au fond, à 6 km ; la Citerne, le Radiateur, les Norias (3 min 12), le gué, la porte de l’Ouest.

![La Grande Route de l’ouest au volant, aller puis retour](img/route-ouest-vues.webp)

**Ce que les vues montrent, et qui reste à corriger** : la route est juste, mais le bas-côté est nu. Au col, la capitale se voit mais ne se lit pas : le Grand Porte-Greffe fait 64 m, il en faudrait une centaine pour être un repère à 6 km (c’est une décision à prendre, voir le [rapport](rapport.md)). Le col lui-même passe dans une tranchée qui cache la vue un instant de trop.

## Toutes les liaisons mesurées

| Liaison | Longueur | Tranquille | Moments | Plus long calme | Arrivée |
|---|---:|---:|---:|---:|---|
| La Corolle → Les Balcons | 12,5 km | 4 min 42 | 8 | 77 s | en vue à 2,3 km |
| Les Balcons → La Corolle | 12,5 km | 4 min 42 | 10 | 109 s | en vue à 6,3 km |
| La Corolle → Port-à-Sec | 10,2 km | 3 min 59 | 19 | 45 s | en vue à 4,3 km |
| Port-à-Sec → La Corolle | 10,2 km | 4 min 00 | 22 | 46 s | en vue à 6,0 km, cachée 6 s, rendue à 1,3 km |
| La Corolle → Le garage de Pete | 14,7 km | 5 min 21 | 8 | 88 s | en vue à 840 m |
| Le garage de Pete → La Corolle | 14,7 km | 5 min 21 | 11 | 68 s | en vue à 8,5 km |
| La Corolle → Midi-Moins-Cinq | 5,7 km | 2 min 10 | 2 | 71 s | en vue à 1,5 km |
| Midi-Moins-Cinq → La Corolle | 5,7 km | 2 min 10 | 5 | 60 s | en vue à 5,7 km |
| La Corolle → Contre-Pente | 8,4 km | 3 min 27 | 2 | 146 s | en vue à 980 m |
| Contre-Pente → La Corolle | 8,4 km | 3 min 27 | 6 | 99 s | en vue à 6,0 km |
| La Corolle → Bis | 18,1 km | 7 min 11 | 10 | 104 s | en vue à 380 m, perdue avant l’entrée |
| Bis → La Corolle | 18,1 km | 7 min 11 | 13 | 73 s | en vue à 8,5 km |
| La Corolle → Tribord | 15,1 km | 5 min 58 | 22 | 46 s | en vue à 1,8 km |
| Tribord → La Corolle | 15,1 km | 5 min 59 | 25 | 91 s | en vue à 6,0 km, cachée 6 s, rendue à 1,3 km |
| La Corolle → La Souche | 26,8 km | 11 min 05 | 35 | 157 s | en vue à 1,5 km, cachée 11 s, rendue à 220 m |
| La Souche → La Corolle | 26,8 km | 11 min 06 | 37 | 124 s | en vue à 6,0 km, cachée 6 s, rendue à 1,3 km |
| La Corolle → Poste 9 | 11,1 km | 4 min 10 | 4 | 116 s | en vue à 1,8 km |
| Poste 9 → La Corolle | 11,1 km | 4 min 10 | 7 | 79 s | en vue à 7,5 km, cachée 3 s, rendue à 7,1 km |

Lecture : la Grande Route de l’ouest est la seule sous la minute dans les deux sens. Les autres ont un ou plusieurs calmes de 70 à 160 secondes : c’est la liste des tronçons à travailler, dans cet ordre.

| Priorité | Liaison | Ce qu’il lui manque |
|---|---|---|
| 1 | Route de l’Aqueduc (La Corolle ↔ Les Balcons) | Un calme de 109 s en descendant des Marches : il faut deux haltes entre la Vigie et la capitale. L’arrivée aux Balcons ne montre la ville qu’à 2,3 km : c’est voulu (une ville dans un canyon se découvre au bord), mais la Tour d’eau devrait l’annoncer de plus loin. |
| 2 | Grande Route de l’est (La Corolle ↔ garage de Pete) | 88 s de calme vers 9,5 km, entre les Trois-Gouttes et Pneu-Crevé. Le garage ne se voit qu’à 840 m. |
| 3 | Route du Fer (vers Poste 9) et piste de La Souche | Deux minutes et plus sans rien : ce sont les bouts du monde, une part de ce vide est voulue, mais pas tout. |

![Fiche de la route de l’Aqueduc](img/route-de-l-aqueduc.webp)
![Fiche de la Grande Route de l’est](img/route-grande-route-est.webp)

## L’identité de chaque route

Chaque route a un nom, un état (entretenue, usée, ensablée), une raison et, pour les sept principales, une suite de temps forts écrite dans la carte (champ `beats`). Le tableau complet est dans l’[atlas](atlas.md#routes). Les sept grandes :

| Route | Relie | Identité |
|---|---|---|
| Grande Route (ouest) | Port-à-Sec ↔ La Corolle | Un col : la mer d’un côté, la Cuvette de l’autre |
| Grande Route (est) | La Corolle ↔ garage de Pete | La route de la première livraison : bourg, pompe, relais, puis le Miroir |
| Route de l’Aqueduc | La Corolle ↔ Les Balcons | On suit les arches, on monte les Marches en lacets |
| Route du Fond | La Porte ↔ Les Balcons | L’arrivée par le bas : dans le lit de la Rigole, entre les parois |
| La Corniche | Les Balcons ↔ Port-à-Sec | Par le plateau et les falaises de la mer |
| Traversée du Sel | Port-à-Sec ↔ Dunes Rouges | Tout droit sur le fond de la mer, par Tribord et l’Ombre Payante |
| Route du Fer | La Corolle ↔ les mines ↔ la Douane | Terre rouge, wagons, péage de Poste 9 |

## Le réseau ferré historique

La voie du Fer (21 km) est tracée : de Mine 4 à Poste 9, au Dépôt de La Corolle, puis par le Goulet jusqu’à l’Arsenal de Port-à-Sec. Elle n’est pas encore construite en 3D (pas de rails, pas d’ouvrages) : seuls son tracé, sa gare de La Corolle, son triage au port et le cimetière des locomotives existent.
