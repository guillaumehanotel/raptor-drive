# Recherches de level design : ce qu’on en retient

Deux enquêtes ont été menées : comment les mondes ouverts de référence sont dimensionnés et rythmés, et quels lieux réels ressemblent à nos trois villes. Cette page ne garde que ce qui a changé une décision. Les chiffres sont des ordres de grandeur tirés des sources citées ; ce qui n’a pas pu être vérifié à la source est signalé en bas.

## Décisions tirées des jeux

| Constat | Source | Décision pour JPL |
|---|---|---|
| Les mondes de référence sont 10 à 17 fois plus petits que nos 1 296 km², et paraissent grands parce qu’ils sont denses. | Tailles publiées de GTA V, Forza Horizon 5, Witcher 3 ([Wikipedia GTA V](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V), [Jalopnik FH5](https://jalopnik.com/forza-horizon-5s-open-world-is-1-5x-larger-than-the-las-1847452337)) | Un monde en archipel : des pays denses reliés par des routes qui racontent quelque chose, et du vide voulu entre eux. Les 36 × 36 km restent, mais seuls 223 km de routes et 35 lieux sont à construire. |
| Du neuf toutes les 30 à 40 secondes de trajet. | Règle attribuée à CD Projekt pour Witcher 3 ([Kotaku](https://kotaku.com/how-the-witcher-3s-developers-ensured-their-open-world-1734855380), [Game Developer, content spacing](https://gamedeveloper.com/design/the-importance-of-content-spacing-and-level-design-in-free-roam-games-)) | En voiture, un moment tous les 1,5 km environ ; à pied, tous les 150 à 200 m. Aucun calme de plus d’une minute sans que ce soit voulu. L’outil `tools/v19/road.mjs` le mesure. |
| Un repère ne se lit que s’il occupe assez de champ. | Taxonomie des « weenies » de Ghost of Tsushima ([Game Developer](https://www.gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)), Disneyland ([craphound](https://craphound.com/disneylandleveldesign.txt)) | Un repère doit mesurer au moins 1,75 % de la distance d’où on veut le lire : 35 m à 2 km, 105 m à 6 km. C’est le seuil « trait épais » des fiches de route. |
| Le relief guide : on va vers ce qui dépasse, on descend volontiers. | Conférence CEDEC 2017 sur Breath of the Wild ([notes](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399), [GMTK](https://gmtk.substack.com/p/how-nintendo-solved-zeldas-open-world)) | Trois échelles de relief : la falaise qu’on voit de partout (le Rempart, 230 m), la table qui cache la suite (mesas, le Seuil), la bosse qui cache un détail. Chaque entrée de ville passe un col. |
| Une ville se montre de loin, se cache, puis se donne d’un coup. | Analyses d’Oxenfurt et de Novigrad ([Game Developer](https://www.gamedeveloper.com/design/level-design-analysis-oxenfurt-level-in-the-witcher-3-wild-hunt), [80.lv](https://80.lv/articles/world-building-of-witcher-3/)) | Montrer la ville à 5–8 km, la cacher 20 à 40 s, la rendre entre 0,8 et 1,5 km. Mesuré dans chaque sens. |
| Les villes crédibles ont des artères qui ne finissent jamais en impasse. | [80.lv, villes de mondes ouverts](https://80.lv/articles/hidden-design-decisions-behind-believable-open-world-cities), [Game Developer, realism and legibility](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design) | Artères en boucle, impasses de 30 à 50 m au plus, 100 % des bâtiments reliés. Chaque niveau haut a deux montées et une descente rapide. |
| Une route de rallye alterne : jamais deux fois le même effort. | [The rally case](https://gamedeveloper.com/design/racing-level-design-the-rally-case), [track design](https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design) | Lignes droites de 0,5 à 0,9 km au plus hors événement ; chaque liaison a une identité (col, corniche, lit de rivière, digue). |
| Les bords du monde se racontent. | Sable ([Game Developer](https://www.gamedeveloper.com/design/using-a-lemon-shaped-structure-to-create-the-sanguine-open-world-of-i-sable-i-)), Mad Max ([PC Gamer](https://pcgamer.com/returning-to-mad-max-one-of-the-most-atmospheric-open-worlds-on-pc)) | Cinq bords nommés, chacun avec sa raison : le Rempart, le Grand Rien, la Tempête immobile, la frontière du Sud, les racines noires. |
| Refaire une carte plutôt que la rapiécer. | Refonte de Madrestam ([JeuxOnLine, devblog Dofus](https://dofus.jeuxonline.info/actualite/30077/devblog-refontes-nouvelles-cartes-dofus)) | Les villes de la V18 ne sont pas agrandies : elles sont redessinées depuis leur site. |

## Tailles retenues

| Lieu | Largeur | Bâtiments | Réalisé |
|---|---|---|---|
| Capitale | 1,2 à 2 km | plusieurs milliers | La Corolle : disque de 1,25 km de rayon, 2 849 bâtiments |
| Ville de canyon | 600 à 900 m | plusieurs centaines | Les Balcons : 1 km de rayon avec ses plateaux, 848 bâtiments |
| Port | 0,8 à 1,2 km | un millier | Port-à-Sec : 1,15 km de rayon, 1 012 bâtiments |
| Bourg | 400 à 500 m | 60 à 150 | six bourgs placés, à dessiner |
| Village | 100 à 250 m | 8 à 25 | six villages placés, à dessiner |

## Lieux réels qui ont servi de modèle

| Pour | Lieu réel | Ce qu’on lui prend |
|---|---|---|
| Les Balcons | Ronda, Constantine ([Wikipedia](https://en.wikipedia.org/wiki/Constantine,_Algeria)), Setenil, Cuenca ([maisons suspendues](https://en.wikipedia.org/wiki/Hanging_Houses_of_Cuenca)) | Une ville coupée par une gorge, tenue par ses ponts ; des maisons sous le surplomb, mais desservies par une rue. |
| Les Balcons | Vardzia, Bandiagara ([Wikipedia](https://en.wikipedia.org/wiki/Bandiagara_Escarpment)), Acoma ([Wikipedia](https://en.wikipedia.org/wiki/Acoma_Pueblo)) | Des terrasses étagées dans la paroi, reliées par des escaliers taillés et des galeries. |
| Circulations verticales | Valparaíso ([funiculaires](https://en.wikipedia.org/wiki/Funicular_railways_of_Valpara%C3%ADso)), Gênes, Pfaffenthal ([ascenseur](https://en.wikipedia.org/wiki/Pfaffenthal_Panoramic_Elevator)), Bisbee ([Wikipedia](https://en.wikipedia.org/wiki/Bisbee,_Arizona)) | Ascenseurs publics, funiculaire, grands escaliers : une ville en pente a toujours une machine et un chemin à pied. |
| La Corolle | Ségovie ([aqueduc](https://en.wikipedia.org/wiki/Aqueduct_of_Segovia)), Évora ([Água de Prata](https://en.wikipedia.org/wiki/%C3%81gua_de_Prata_Aqueduct)), Querétaro, Nîmes | L’aqueduc entre en ville et la ville s’y accroche ; un château d’eau répartit vers les quartiers. |
| La Corolle | Qanats, foggaras, aflaj d’Oman ([Wikipedia](https://en.wikipedia.org/wiki/Aflaj_Irrigation_Systems_of_Oman)), acequias | L’eau distribuée à tour de rôle, mesurée par une horloge : c’est l’origine de l’Horloge et des tours d’eau. |
| Port-à-Sec | Moynaq et Aral ([Wikipedia](https://en.wikipedia.org/wiki/Moynaq)), Aigues-Mortes ([Wikipedia](https://en.wikipedia.org/wiki/Aigues-Mortes)), Bombay Beach | Un port que l’eau a quitté : coques posées, quais trop hauts, chenal dragué toujours plus loin. |
| Port-à-Sec | Darses et cales sèches ([Wikipedia](https://en.wikipedia.org/wiki/Dry_dock)), HafenCity | La forme d’un vrai port : bassins fermés, quais à niveaux, grues, entrepôts en rangées. |
| Le Grand Sel | Bonneville ([Wikipedia](https://en.wikipedia.org/wiki/Lake_Bonneville)), Chott el-Djérid ([Wikipedia](https://en.wikipedia.org/wiki/Chott_el_Djerid)), Uyuni | Les anciens rivages se lisent en gradins sur les pentes : les quais Second, Troisième et Dernier de Port-à-Sec. |

## Ce qui n’a pas pu être vérifié

- La « règle des 40 secondes » est rapportée par la presse, pas retrouvée dans une source primaire de CD Projekt.
- Les longueurs de routes annoncées par les studios (Forza, The Crew) viennent de communiqués, pas de mesures.
- Les fiches de l’UNESCO n’ont pas pu être ouvertes (accès refusé) : les lieux classés sont cités d’après Wikipedia.
