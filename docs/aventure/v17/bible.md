# Bible de direction artistique, V17

À appliquer sans demander. Les tailles et les couleurs partent des mesures sur les illustrations ([mesures](mesures-illustrations.md)), les règles d’architecture des [recherches](recherches.md), les défauts à ne plus refaire de la [critique](critique-v16.md). **Rien n’est encore essayé dans le moteur** : une capture qui contredit une valeur gagne, et on corrige ici. Noms et métiers : propositions à valider par Guillaume.

## 1. L’idée
**Un pays où l’on vit les pieds dans l’eau, onze ans après la coupure.** Les habitants boivent par les racines, mangent ce qui est tombé, suivent le soleil. Toute façade répond à trois questions, et une façade qui n’en répond qu’une est à refaire : *où passait l’eau ? qui habite là ? que fait-on ici de son corps de plante ?* Le monde est sérieux, c’est la situation qui est absurde. Aucun bâtiment ne fait de clin d’œil.

## 2. Formes et proportions
Règle : Pete, **1,39 m** des bottes au chapeau. **Tout est petit et épais.**

| Élément | Mesure |
|---|---|
| Étage, hauteur | 2,2 à 2,4 m de sol à sol. Rez de boutique : 2,6 m ; une maison a 1 ou 2 niveaux, 3 une fois sur six, 4 une fois par rue |
| Porte, fenêtre | porte de 1,90 × 0,80 m, arrondie ou à linteau de bois ; fenêtres de trois tailles : meurtrière 0,25 × 0,45, courante 0,60 × 0,80, vitrine 1,4 à 2,2 de large. Carreau de 0,60 au plus |
| Mur, embrasure | mur de 45 cm au pied, 35 en haut, penché vers l’intérieur de 3° (rez) à 1° (étage) ; embrasure de 35 cm au rez, 25 à l’étage ; appui en saillie de 12 cm |
| Part d’ouvertures | 5 à 10 % (maison), 25 % (boutique), jamais plus de 40 %. Rien à moins de 0,90 m d’un angle, sauf arcade |
| Soubassement | 0,35 à 0,50 m, en saillie de 4 cm, bord supérieur ébréché |
| Couronnement, poutres | 25 à 30 cm, débord de 9 cm, dos rond, hauteur qui varie de ± 6 cm ; bouts de poutre de 20 cm, tous les 70 à 95 cm, débord 25 à 45 cm, un manquant ou scié par façade |
| Arcade de rue | 2,6 à 3,3 m d’ouverture, pile de 0,7 m, anneau de 30 cm |
| Store | bord bas à 2,0 m, avancée 1,2 à 1,6 m, tombant 34 cm, rayures de 30 cm, creux de 6 cm au milieu |
| Conduites | descente 18 cm, mur 36 cm, principale 60 cm ; bride 1,3 fois le tuyau tous les 2 à 3 m |
| Muret, marche | muret de 48 cm sur 33, couronné de blocs de 40 à 70 cm ; marche de 16 cm de haut, 32 de profondeur, usée de 2 cm au milieu |

- **Rien n’est droit, à trois échelles.** Le bâtiment entier penche de 0,5 à 2°. Le mur ondule de 1 à 3 cm sur 1,5 m. La poutre fléchit d’un centième de sa portée. Une seule déformation lente s’applique à toutes les pièces d’un bâtiment : porte et mur bougent ensemble, aucun joint ne s’ouvre.
- **L’arrondi suit la matière**, il n’est jamais le même partout : adobe 20 à 30 % de la petite dimension (20 cm à un angle de maison), pierre 6 à 8 cm, bois 1 à 2 cm avec des éclats, tôle un pli de 5 mm, brique 1 cm. L’arête exposée est plus claire que la face (L + 0,08 sur 6 cm).
- **Silhouette d’abord.** En noir sur blanc, à 50 m, on doit nommer le métier. Un bâtiment réunit au moins deux corps de hauteurs différentes, un vide (porche, passage, retrait) et **une seule** pièce qui dépasse le toit : cheminée, feuille, tour ou cuve, selon le métier.

## 3. Couleurs
Les codes sont des **peintures** (la couleur donnée au matériau), pas des pixels de capture. Quatre mesures par façade : mur 60 %, soubassement et structure 25 %, toit et métal 10 %, couleur vive 5 %. Couleurs voisines dans une rue : clarté différente de 0,06 au moins, ou teinte de 20°.
### Couleurs réservées (toutes les villes)
| Rôle | Code | Règle |
|---|---|---|
| **Se manœuvre à la main** : volant, levier, anneau de grappin, crochet de treuil | `#f0b81e` | Jaune franc, sur du métal, forme ronde. Interdit sur tout objet inerte |
| **Chemin de l’eau** : conduites | `#2f55a4` | Cobalt. On doit pouvoir le suivre des yeux de la source au robinet. Un tuyau qui ne mène nulle part est une faute |
| **Capte l’eau** : feuilles, coupelles, cuves | `#5fa893`, oxydé `#7a5a40` | Cuivre. Ni auvent de boutique ni porte dans cette teinte exacte |
| **Eau vivante** | `#3fb8bd` | Seule matière turquoise lumineuse |
| **Réparé par Pete** : collier, raccord | `#e0503a` | Rouge vif sur une conduite bleue. Rien d’autre |
| **Quelqu’un est là** : lampe, four, fenêtre | `#ffb45a` | De jour, seul le feu a cette couleur |
| **Chevron de l’ancienne tournée** : bannières, tapis, stores | `#d9a441` sur `#a83a2c` | Mat, jamais métallique : il ne se confond pas avec un volant |
| **Porte-Greffe** : sève, nervures, ce qu’il occupe | `#8e3fa8`, lueur `#d873e6` | Saturé, il bat (3 s). La sève cramoisie des fissures du mode Libre (`src/ground-detail.ts`) ne se reprend pas ici. Les ombres et les lointains sont violet-gris : ils restent sous C 0,06, lui au-dessus de 0,15 |
| **Endormi** | `#cdb383` | Paille, mat, immobile, un objet à la main. Aucun violet sur lui |
### La Corolle : la richesse est la distance à l’eau
Six zones, du centre au désert (elles remplacent Margelle, Premier Tour, Grand Tour et Trop-Pleins de `univers/villes.md`).

| Zone | Mur dominant | Secondaire | Pied et structure | Toit et métal | Ce qui la trahit en une seconde |
|---|---|---|---|---|---|
| **Le Pistil** | pierre pâle `#e8d3ab` | `#d9c29a` | terre cuite `#b4553c` | cuivre, laiton `#c9973f` | Tout est en rond, rien ne sèche aux fenêtres |
| **Les Pétales** | un enduit par maison : olive `#cdb765`, abricot `#e2a868`, rose `#dba184`, crème `#ead2a4` | portes `#3f8f83`, `#56697f` | terre cuite `#b4553c` | tuile, cuivre | Stores rouges et crème, fuchsia, enduit refait une année sur trois |
| **La Ceinture** | pierre dorée `#d9a66b` | joints `#a8734a` | piles tachées `#8a5a3e` | rigole en faïence `#2f7fb5` | L’ombre des arches, la mousse aux fuites |
| **Les Dessous** | planches grises `#8d7f72` | tôle `#a9a29b`, tôle rouge `#a5503f` | enduit de récupération `#cf9a78` | jarre `#3b4a9a`, toile rapiécée | Aucun mur d’une seule matière ; tout ce qui creuse recueille |
| **Les Jardinières** | chaux `#f2ead9` | bois vert `#5d7f5c` | terre `#b5794c` | tuile `#c9683f`, verre | Maisons basses et isolées, haies `#7d8f3a` |
| **Les Confins** | enduit de sable `#cf9a66` | aluminium `#b9b0ad` | bitume `#6f6058` | cuves `#9c3f30` et `#e8d6bd`, rouille `#7a4428` | Choses à roues devenues maisons |
### Les Balcons : la roche est la moitié du mur
| Zone | Dominant | Secondaire | Accents |
|---|---|---|---|
| **Rive du Soir** (paroi est, soleil l’après-midi) : la corniche | roche `#b5533a` + enduit pierreux `#e3c08c` | jaune citron passé `#c9b84e` aux parapets et aux pieds | cuivre `#5a9c86`, toile verte `#6f9b63` et crème, colliers orangés `#d98a2b` |
| **Rive du Matin** (paroi ouest) | chaux rosée `#efc9ae` | rouge pâle `#cc7a5c` | volets indigo `#46548c`, linge blanc |
| **Le Pont** | pierre d’or `#d99a48` | cabanes `#e0b054` | cuivre, fumées |
| **Le Fond** | roche mouillée `#7d3d30` | vert dense `#6f8a3a` | eau, lanternes en plein jour |

Interdits ici : la terre cuite en soubassement et la tuile. C’est la roche qui fait le pied.
### Port-à-Sec : rien n’a été fabriqué pour cet usage
| Zone | Dominant | Secondaire | Accents |
|---|---|---|---|
| **Les Quais** (ceux qui attendent la mer) | tôle lie-de-vin `#7c2b2c` | bande vert-de-gris `#6f9c90`, blanc de passerelle `#e6dccb` | grues `#b9782c`, cuivre poli |
| **Les Vases** (ceux qui ont percé une porte au sol) | brique de sel `#d3bfc2` | crépi jaune pâle `#e6cf8f` | portes neuves bleu clair `#7fa9b5`, acier rouillé `#7b4a2e` |
| **Le marché sous la coque** | ombre et bois goudronné `#4b3a33` | toile brique `#8f3026` | ampoules `#ffb45a`, sel `#e6dde0` |
| **Le cimetière de barques** | bleu passé `#7d9db5` | blanc écaillé `#ddd5c8` | minium `#b5533c` |

Interdits ici : stores rayés rouges et crème, soubassement rouge, bougainvillier. Végétation : l’agave, et rien qui grimpe.
**Relais et campagne** : chaux sale `#e4d6bd`, une bande rouge `#a83a2c` à 1 m du sol, une feuille de cuivre. Trois signes lisibles à 200 km/h : auvent, enseigne, pompes.

## 4. Matières et couches
De l’intérieur vers l’extérieur. Une couche n’apparaît que là où celle du dessus est partie. **Trois échelles de variation dans chaque surface** : la maison (dégradé, plus sombre et plus rouge sur le premier mètre), la tache (0,5 à 2 m), le coup de pinceau (3 à 10 cm). Rien de plus fin, sauf à portée de main.

| Matière | Couches | Relief | Brillance |
|---|---|---|---|
| Adobe et enduit | brique 24 × 8 cm, enduit gris 2 cm, enduit coloré 1 cm, lait de chaux | coups de truelle en biais de 5 à 10 cm | jamais |
| Pierre | bloc, joint creusé de 1,5 cm | faces bombées, pas deux voisines de même clarté (± 0,04) | dessus des marches, faible |
| Bois | bois gris au soleil, brun à l’ombre, peinture en restes | fentes dans le fil, têtes de clou de 3 cm | rampes et comptoirs, polis |
| Cuivre | métal brun, oxyde turquoise, coulures claires | feuilles pliées, nervures, rivets tous les 15 cm | arêtes seulement |
| Tôle | acier, minium, peinture, rouille aux bords et aux rivets | plaques qui se chevauchent de 5 cm, ondes de 8 cm | faible |
| Toile | une épaisseur visible (2 cm à l’ourlet), pièces cousues | plis entre les attaches | jamais ; laisse passer 25 % de lumière chaude |
| Verre | vert d’eau, poussière dans les coins | légère vague | oui |
| Dalles | 0,40 à 1,20 m, joints de 1 à 3 cm jamais alignés, sable ou mousse dedans | bords usés, une dalle sur vingt affaissée de 2 cm | polies au milieu de la rue |
| Terre | croûte, ornières jumelles à 1,5 m l’une de l’autre, cailloux aux bords | 4 à 10 cm | seulement mouillée |
| Sel | croûte en polygones de 1 à 3 m, bourrelets de 6 cm | congères contre tout obstacle | faible, de face au soleil |

## 5. Usure : une cause, une place
| Cause | Où, et seulement là | Comment |
|---|---|---|
| Eau | sous un appui, une gargouille, une bride ; éclaboussure au pied, 0 à 50 cm | coulure de 5 à 15 cm de large, 30 à 80 cm de long, brune, qui s’éteint vers le bas ; pied creusé et plus sombre, ligne brisée |
| Choc | angles jusqu’à 1,20 m, bord de porche (véhicules à 0,90 m) | éclat à lèvre claire et trait d’ombre de 1 à 2 cm |
| Soleil | dessus des saillies et murs ouest | plus pâle, moins saturé ; l’ancienne couleur reste sous le store |
| Main | poignée, rampe, comptoir, volant | poli, plus sombre, une seule place usée |
| Sable | angles rentrants, côté du vent | talus de 20 à 60 cm |

**1 à 4 éclats d’enduit par façade**, de 15 à 45 cm, au pied, au couronnement et aux angles. Jamais au milieu d’un mur, jamais semés.
**Niveaux**, en part d’enduit parti : *entretenu* 2 % (Pistil, belles façades des Pétales) ; *vécu*, par défaut, 5 % (Pétales, Balcons, Jardinières) ; *fatigué* 12 à 18 % (pignons, cours, Ceinture) ; *rapiécé*, où la matière change à chaque pièce (Dessous, Vases, Confins).
**Trois états d’un lieu.** *À sec* : sable sur tout ce qui est plat, toiles pâlies et pendantes, cuivre terne, aucune lampe. *Raccordé* : traces humides sous les brides, eau dans la rigole, première pousse au bord, une fenêtre allumée. *Réhabilité* : linge, un mur sur trois repeint, un store recousu d’une autre couleur, des gens qui se plaignent.

## 6. Dix-huit typologies
| | Structure | Silhouette | L’idée de plante | Ce que la façade raconte |
|---|---|---|---|---|
| **Maison populaire** | un volume d’adobe de 6 × 6 m, toit plat | borne trapue, cheminée à trois trous | appuis moulés en niches à pots : les enfants y dorment | une niche de plus que de pots |
| **Maison bourgeoise** | deux corps en L, loggia à trois arches | toit-jardin et tour-citerne à bord découpé | une fontaine qui coule pour le bruit | la grille est neuve, côté pauvres |
| **Immeuble collectif** | quatre niveaux en retrait, balcons | escalier de géant, une feuille de cuivre par palier | on loge selon la lumière : champignons au soupirail, tournesols en haut | chacun a repeint jusqu’où va son bras |
| **Boulangerie** | rez semi-enterré de 60 cm, four pris dans le mur | cheminée conique plus large que la porte | trappe à tombée : feuilles contre pain | le comptoir est creusé à la place de la monnaie |
| **Garage** | halle de bois ouverte, pignon | grand toit bombé, palan qui dépasse | la fosse sert aux camions le matin, au rempotage l’après-midi | un châssis où une plante a poussé |
| **Station-service** | un tronc d’acier, un auvent, une cabane | feuille pliée en porte-à-faux de 7 m | la seconde pompe finit dans un bac à pieds | quarante taches d’huile, à la file |
| **Bureau de poste** | corps bas et tour carrée | tour à volets, gros tube rouge | le courrier léger part au vent sous des aigrettes, depuis la tour | des aigrettes prises dans le toit d’en face |
| **Hôtel** | trois galeries de bois superposées | étages qui rapetissent vers le haut | portes de trois tailles, lits de terre, arrosage à 22 h | un bac encore bordé d’une couverture |
| **Buvette** | salle basse, galerie de bois, faux fronton | fronton à gradins | bar à eaux : une rigole de zinc court sous les tabourets | les bottes alignées dehors |
| **Marché couvert** | poteaux, aucun mur, toiles à trois hauteurs | voiles de bateau immobile | on y loue l’ombre à l’heure, sur rail | la meilleure place est vide, personne ne l’a prise |
| **Château d’eau** | cuve sur quatre à six pieds | tambour rayé, chapeau de cuivre | un flotteur extérieur descend le long des bandes : le niveau se lit de la route | des dates peintes, de plus en plus bas |
| **Serre** | nef de verre sur mur bas | dos de chenille, trois arceaux ouverts | c’est l’école : bancs de semis | des mains sur la vitre, à deux hauteurs |
| **Atelier mécanique** | toit en dents de scie, cour à tuyaux | trois dents et une potence | on y fabrique vannes et tuteurs pour les vieux | silhouettes d’outils au mur, une sans outil |
| **Établissement municipal** | deux ailes inégales, perron | horloge d’eau au centre | l’heure est un niveau d’eau : colonne de verre de 4 m, flotteur rouge, douze anneaux de laiton | arrêtée à l’heure de la coupure |
| **Bain de racines** | rotonde, dôme de cuivre, gradins | dôme bas, tuyau en col de cygne | sièges percés au-dessus du courant | le banc n’est usé qu’à une place |
| **Moulin** | tour conique, meule à l’étage | ailes de palmes sèches | il moud la tombée et la roche | une aile vient d’un autre moulin |
| **Entrepôt** | nef de tôle sur quai haut | longue échine courbe | une racine géante morte sert de faîtage et de conduite | à l’intérieur, elle a fait une feuille |
| **Ferme isolée** | cour fermée, puits, auvent | éolienne et mur bas | on ne cueille pas, on tend des filets sous les arbres | filet neuf sous un arbre mort |

## 7. Une civilisation qui se voit sans personne
Au moins deux par rue, une par lieu isolé, à la place où elles servent. S’y ajoutent les inventions propres à chaque typologie (§ 6).

- **Rigole à pieds** : 40 cm de large, 25 de fond, margelle à 45 cm, sous tout banc public.
- **Corbeille et trappe à tombée** : volet de 40 cm au ras du sol à la boulangerie, corbeille devant chaque porte habitée.
- **Trait d’ombre** : fil de laiton dans le pavé, limite de l’ombre à midi moins le quart. On ne marche pas dans l’ombre de quelqu’un.
- **Filets à rosée** : toile fine sur cadre en V, sur les toits, au-dessus d’une jarre.
- **Tuteurs** : poteaux gainés de tissu aux coins de rue, à 1,1 m, pour s’appuyer. **Vieil arbre** : un ancien enraciné au carrefour, châle au tronc, banc circulaire, tasse posée à sa portée.
- **Chaussettes à cinq racines** au fil à linge, parmi les chemises.
- **Le motif commun** : l’éventail à cinq ou sept pétales (`FAN` dans `icons.ts`), peint au pochoir près des portes, percé dans les murets, moulé dans les fontaines. Un par façade au plus.

## 8. Rue, relief, végétation
- **La ville suit une seule ligne** : l’eau (La Corolle), la pente (Les Balcons), la mer absente (Port-à-Sec). Portes, bancs et terrasses la regardent.
- **Largeur variable**, de façade à façade : 8 à 14 m, jamais constante sur plus de 25 m ; ruelle 2 à 3,5 m ; chaussée libre 5,5 m au moins. Hauteur sur largeur : 0,5 à 0,9 en rue, 1,2 et plus aux Balcons.
- **Rupture tous les deux bâtiments** : retrait de 1 à 4 m, passage couvert, tour, escalier extérieur. Une façade sur quatre est presque aveugle.
- **Cacher, puis montrer.** Un porche cache tout d’un coup, une courbe dévoile par morceaux ; les alterner. Stores, conduites et murets convergent vers le **pied** du monument.
- **Premier plan** : tous les 15 à 25 m, d’un seul côté, un objet sombre à moins de 4 m du trajet et hors du bras de caméra : muret ajouré, feuillage, tuyau à hauteur de hanche, bord de toit. 5 à 25 % de l’image. Deux bords fermés sur quatre, et un vide assumé : un grand mur nu ou un ciel. L’œil se pose sur une seule tache vive.
- **Relief** : un bâtiment n’est jamais sur une dalle plate. Sol qui monte de plus de 40 cm sur sa largeur : soubassement en gradins, porte au niveau de la rue haute, cave au niveau bas. Pied de mur noyé dans 5 à 20 cm de terre ou de sable, jamais une ligne nette.
- **Végétation** : 4 à 8 % de l’image en rue, 20 à 25 % vue du ciel. Par **masses** : une treille généreuse vaut mieux que vingt touffes. Elle part toujours d’une humidité (rigole, fuite, pot) et va vers la lumière. Feuilles jaunes au soleil (`#a8a03c`), olive à l’ombre. À sec : tiges nues, feuilles au sol. Fleurs : fuchsia tirant au rouge `#c9356f`, jamais au violet.

## 9. Lumière
Trajectoire réelle du jeu : soleil presque au zénith à midi (88°), 49° à 9 h et 15 h, 23° à 17 h, couché vers 18 h 45. Il reste sur l’axe est-ouest. **À midi, aucun mur ne reçoit de soleil : la façade ne vit que du retour orangé du sol.** Dans une rue nord-sud, la façade ouest d’un bâtiment brille l’après-midi, la façade est le matin.

| Heure | Soleil | Ciel (haut → horizon) | Ombre au sol | Ombre au mur | Lampes |
|---|---|---|---|---|---|
| 7 h | jaune pâle, ombres 2,4 fois la hauteur | `#7ea6e6` → `#f4dcc0` | violet-gris, garde 0,30 | même teinte, garde 0,30 | éteintes sauf le four |
| 9 h à 15 h | blanc chaud | `#5f9ef2` → `#9ac9f9` | pavé `#7c6982`, terre `#735658`, garde 0,18 à 0,32 | teinte tirée de 2 à 15° vers le rouge, garde 0,20 à 0,35 | éteintes ; creux bruns `#4a3024`, jamais noirs |
| 17 h à 18 h 30 | orangé | `#a6b4e6` → `#f6dcd7` | rosé, garde 0,20 | rouge sombre, garde 0,10 à 0,20 | allumées dès 18 h 30 |
| 19 h à 20 h 30 | aucun | `#2a4184` → `#f18f8a` | bleu-violet, C < 0,07 | mur clair encore lisible, L 0,45 | flaques de 3 m, dalle éclairée trois fois plus que loin d’elles |
| 23 h | lune | `#131c3f` → `#2c3a6b` | bleu sourd | L 0,20 à 0,30 | une fenêtre sur quatre ; liseré clair sur Pete |

La nuit n’a pas d’illustration : dernière ligne proposée, à juger à l’œil. Lointains : pas d’ombre propre, rose à violet, L au-dessus de 0,70, les noirs montent avant que les clairs ne baissent. **Le monument perd deux fois moins de contraste que le relief situé derrière lui.** Une ombre de contact sous toute saillie et tout objet posé, éteinte à 10 cm.

## 10. Ce qui doit se voir, selon la distance
Image de 1080 lignes, caméra à 60°.

| Distance | Un mètre = | On doit voir | On peut retirer |
|---|---|---|---|
| **5 m** | 187 px | coups de truelle, épaisseur de l’éclat, clous, plis, un objet qui raconte ; rien ne flotte | – |
| **50 m** | 19 px | métier, ouvertures avec leur ombre, store, enseigne (10 px), pente du mur, gens | relief de matière, clous, petits pots |
| **500 m** | 2 px | zones de couleur, lignes de toit cassées, arches, fumée, verdure le long de l’eau, 1 fenêtre allumée | tout accessoire, embrasures peintes |
| **3 km** | 0,3 px | le monument et **une** ligne : l’anneau, le pont ou la coque ; de nuit, son feu | les maisons, sauf un grain clair irrégulier |

- **Grand collecteur** : 140 m de haut, fût de 20 m au plus étroit, couronne de 220 m (coupelle haute de 110 m, cinq autres à trois hauteurs), pied en racines, Ceinture de 500 m de diamètre. Ces rapports viennent des vues d’arrivée. Il remplit 57 % de l’image depuis la boulangerie et une soixantaine de pixels depuis la crête, à 2,3 km. La V16 en fait 66 m. **Les Balcons** : l’aqueduc, soleil dans une arche. **Port-à-Sec** : la coque suspendue, la cheminée rayée, le phare.

## 11. Enseignes
**Aucun texte, nulle part.** Une image de l’objet qu’on vient chercher, pas du métier.
- Panneau de 0,75 × 0,50 m, bois ou tôle, sur potence ou au mur ; dessin en relief de 2 cm, clair sur sombre, qui remplit 70 % de la largeur. Lisible à 50 m, en noir et blanc aussi.
- Fond par famille : `#7a3a2a` nourriture, `#3f7f78` réparation, `#2b3a63` eau et repos, `#a83a2c` courrier, `#4f6b3a` plantes et terres.
- Une seule enseigne pendue par bâtiment, face au sens d’arrivée, décrochée de 1° au plus. Le second signe est l’objet réel : pains, roue, bottes. Sur la route : 5 × 3 m, deux poteaux, bords rouillés.
- Variante par ville : bois sculpté (La Corolle), peinture à même la roche (Les Balcons), tôle de coque découpée, encore marquée de sa ligne de flottaison (Port-à-Sec).

## 12. Recette d’une façade
1. **Écrire la phrase** : qui habite, de quoi il vit, ce qui lui est arrivé il y a onze ans, ce qu’il fait de son corps de plante. Sans phrase, pas de façade.
2. **Deux corps** aux hauteurs différentes, un vide, une pièce au-dessus du toit. Regarder en noir sur blanc.
3. **Pencher et bomber** : 3° au pied, angles de 20 cm, dos rond du couronnement.
4. **Une ouverture forte**, décentrée au tiers, avec 35 cm d’embrasure. Une petite, à une autre hauteur. Un grand mur nu à côté.
5. **Porter** : linteaux, bouts de poutre, consoles. Tout ce qui dépasse est tenu par quelque chose.
6. **Matière et couleur** de la zone (§ 3) : mur, soubassement ébréché, une seule porte de couleur.
7. **L’eau** : feuille, descente, cuve ou rigole, d’un seul trait continu.
8. **Le métier** : store, comptoir, intérieur éclairé profond de 2 m au moins, avec trois objets reconnaissables.
9. **L’usure** par ses causes (§ 5), 1 à 4 éclats.
10. **Les objets** : 1,5 par m² à portée de Pete, plus nombreux en haut du mur qu’au pied, par groupes de trois tailles. Chacun a un propriétaire. **Trois se lisent de la voiture, un quatrième, vu à pied, retourne l’histoire.**
11. **Contrôler** à 9 h, 15 h, 20 h, à 5 m et à 50 m, avec `tools/art/stats.mjs`, puis les yeux à côté de l’illustration.

## 13. La rue de l’Horloge
Les Pétales, de la Ceinture (s = 0, au nord) vers la tour (s = 227 m, au sud). **Vingt bâtiments sur les 122 premiers mètres**, puis *la Montée* : murs de soutènement, escaliers d’eau et trois jardins, sans maison, pour que la tour respire. À gauche (est), façades au soleil l’après-midi ; à droite (ouest), le matin. Le canal, 3,5 m, longe le côté droit et descend vers l’arche en quatre chutes de 60 cm. La rue entière monte de 7 m.
**Largeurs** : porche 7 m, puis 12 (garage), 8 (sous les toiles, canal couvert de tôles qui font *toc-toc*), 11 (boulangerie), 8, placette 36 × 30 m, 9, puis 14 à la Montée.
**Regard** : à s = 0 l’arche cache la tour ; à 22 les toiles la masquent ; à 32 elle sort d’un coup au-dessus de la serre, c’est l’illustration ; à 80 l’hôtel la coupe en deux ; à 122 elle est entière. La courbe actuelle (`STREET_WAY`) la garde à droite de l’axe jusqu’à 120 : **le côté droit reste sous 4,5 m avant la placette**, la hauteur est à gauche.

| s (m) | Bâtiment, structure | Peinture | Qui, quoi | L’histoire, et ce qu’y fait une plante |
|---|---|---|---|---|
| **G1** 0–9 | Loge de l’arche, creusée dans la pile | pierre `#d9a66b` | Achille, ail, gardien | Lève la barrière d’une ville sans circulation. Fait mesurer son ombre aux visiteurs. |
| **G2** 9–22 | Garage, halle de bois et cour | crème, poutres sombres | Potiron, citrouille | Fosse à camions et à rempotage. Un châssis attend, fleuri. |
| 22–25 | *Passage couvert vers la cour des filets* | ombre | – | Filets à rosée tendus, douze jarres, une pleine. |
| **G3** 25–31 | Tour ocre, escalier extérieur en crémaillère, 3 niveaux | abricot, volée rouge | Ninon, tomate, couturière de stores | Répare ceux des autres ; le sien pend. Chaussettes à cinq racines sur le toit. |
| **G4** 31–42 | **Boulangerie**, rez enterré de 60 cm, étage en retrait, cheminée conique | olive `#cdb765`, soubassement rouge | Armand, champignon | Comptoir creusé par la monnaie. Trappe à tombée, une file de corbeilles. |
| **G5** 42–50 | Dépôt de tombée, silo rond et auvent | rose | Blanche, poire | Pèse les feuilles. La balance penche, elle le dit aux clients. |
| 50–54 | *Ruelle en escalier, 22 marches* | – | – | Un vieil arbre au tiers, châle et tasse. |
| **G6** 54–64 | Poste, corps bas et tour de 9 m | crème, tube rouge | Séraphin, carotte | Courrier au vent. Six fentes de boîte, à six hauteurs. |
| **G7** 64–71 | Le Quatre-Étages, étroit, penché de 2° | rose, chacun sa bande | Quatre familles | On échange de palier selon la saison. Lumière en haut, champignons au soupirail. |
| **G8** 71–83 | Buvette, galerie de bois, faux fronton | abricot | Rosa, betterave | Rigole de zinc sous le bar, eaux de quatre roches. Des bottes dehors, une paire prise dans le sable. |
| **G9** 83–101 | **Ancienne Compagnie des eaux**, deux ailes inégales, perron, en retrait de 4 m | pierre pâle, laiton | Personne ; un guichet ouvert | L’horloge d’eau, arrêtée à l’heure de la coupure. Elle repart quand l’eau revient : la rue y gagne son nom. |
| **G10** 101–110 | Atelier de la fontainière, toit à trois dents | olive passé | Marthe, aubergine | Tuteurs et vannes. Un outil manque au mur ; il est à la Compagnie, planté dans l’horloge. |
| **G11** 110–122 | Maison bourgeoise, loggia, tour-citerne | crème, fuchsia | Le notaire, pomme de terre | Sa fontaine coulait pour le bruit. Il a peint l’eau au fond du bassin. |
| **D1** 0–9 | **La maison-citerne**, cuve rouge sur pieds, dans le canal | `#9c3f30`, bande crème | Odette, oignon, ancienne jaugeuse | Fenêtres percées aux anciens niveaux ; elle dort à la cote de l’année de sa naissance. |
| **D2** 9–18 | Salon de taille, vitrine en saillie | rose, porte `#3f8f83` | Un coiffeur endormi, ciseaux en l’air | Les feuilles coupées vont en face, au dépôt. Cliente partie sans payer, chapeau resté. |
| **D3** 18–26 | Épicerie de terres, rez ouvert | terre `#b5794c` | Basile, pomme de terre | Terres en cônes de huit couleurs, louche commune. On goûte du bout du pied. |
| **D4** 26–42 | **Le Repos**, loggia basse à toit de tuile, marches dans l’eau, face à la boulangerie | crème | Oignon et betterave, les anciens | Commentent la rue, racines dans le courant. Deux places usées, trois coussins. |
| **D5** 42–56 | Serre-école, nef de verre sur mur bas | chaux, bois vert | Une poire et neuf semis | Bancs de semis à trois hauteurs. Mains sur la vitre. |
| **D6** 56–64 | Maison aux pots, un niveau | abricot | Famille de tomates | Six niches moulées, cinq pots, le sixième sur le mur du voisin. |
| **D7** 64–80 | **Grand bain de racines**, rotonde, dôme, au fond de la placette | pierre pâle, dôme de cuivre | Un maître de bain, poireau | Gradins percés. La place la plus chaude porte un oignon peint : réservée. |
| **D8** 80–100 | **Marché**, forêt de poteaux, toiles à trois hauteurs | toiles rouges, crème, ocre | Huit étals | Parasol à louer sur son rail. L’étal du milieu reste vide. |
| **D9** 100–112 | Hôtel des Trois Tailles, galeries superposées | rose, bois brun | Un ail et son arrosoir | Trois portes, trois lits de terre. Au balcon, un bac bordé, sans dormeur. |

**Premiers plans** : arche (0), toiles basses (22), **passerelle à muret ajouré en face de la boulangerie (32 à 38)**, tube rouge de la poste (54), rail du parasol (80), galerie de l’hôtel en surplomb (101), chute d’eau (122).
**Règle des couleurs** : jamais deux enduits identiques voisins ni face à face. **Trois scènes à plusieurs** : le pain contre la corbeille (36), les anciens et le postier débordé (60), Marthe et l’horloge (92).

## 14. Les Balcons, huit lieux
On entre par le haut, on sort par le bas : chaque maison a une porte sur chaque niveau, et son toit est la terrasse d’une autre.

| Lieu | Structure | Peinture | L’histoire et la plante |
|---|---|---|---|
| **Le Porche** | maison à cheval sur la route, voûte de 4,2 m | enduit pierreux, clé rouge | Le balcon annonce les camions au cornet. Bord mordu à 0,90 m, une date par choc. Deux chaises sur rail suivent le soleil. |
| **Le primeur de la corniche** | trois grottes, auvent de cuivre | jaune citron passé | Vend ce qui tombe des terrasses du dessus. Filets tendus, clients casqués. |
| **La nacelle** | potence de bois, treuil, quai de 3 × 4 m | bois, anneaux jaunes | Le passeur monte l’eau, descend la lumière : une caisse de miroirs pour les caves. |
| **La maison à deux adresses** | chambre en haut, cave en bas, 88 marches entre les deux | chaux rosée, volets indigo | Une famille, deux boîtes aux lettres. Le même tapis, coupé en deux. |
| **Le Niveau** | buvette au milieu du pont, bar en travers des deux rives | pierre d’or | Un niveau à bulle de 2 m au comptoir. Quatre centimètres d’écart, onze ans de débat. La rigole du bar tranche : on a les pieds mouillés côté Matin. |
| **La roue à seaux** | roue de 9 m contre la paroi | roche mouillée, bois | À l’arrêt, des seaux servent de nichoirs et de jardinières. Repartie, elle les arrose. |
| **La serre du plateau** | verrière accrochée sous le bord | verre, cuivre | Ceux du fond y viennent prendre le soleil, une heure, sur ticket. |
| **La poste à palan** | cabine de 2 × 2 m en porte-à-faux, 40 m de corde | rouge, tôle | Le postier ne descend jamais : il a pris racine. Les réponses remontent avec un biscuit. |

## 15. Port-à-Sec, huit lieux
Tout regarde la mer absente. Une **ligne de sel à 2,1 m** traverse tous les murs du bas, au même niveau partout.

| Lieu | Structure | Peinture | L’histoire et la plante |
|---|---|---|---|
| **Le grand cargo** | coque de 120 m sur berceaux d’acier en croix, porte découpée de 9 m | lie-de-vin, bande vert-de-gris | Atelier dans la cale. Une racine a percé la coque ; on y a cloué une rampe. |
| **Le marché sous la coque** | étals entre les étais, toiles basses, guirlandes | toile brique, ampoules | Seul endroit frais. On y vend le sel par âge, comme du vin. |
| **Le treuil** | socle de pierre, tambour de 1,2 m, potence | acier, manivelle jaune | Le peseur hisse des jarres d’eau douce. Il salue les bateaux, un pied dans la jarre fendue. |
| **Les cabines du flanc** | quatre pièces crépies collées à la coque, escaliers | blanc, bois | La plus haute a un hublot et un arrosoir de pont. |
| **La grue habitée** | cabine à 18 m, balcon sur la flèche | `#b9782c` rouillé | Le grutier dort au soleil levant. Il descend un panier à midi pile. |
| **Le phare de proue** | phare sur l’étrave du second navire | rouge et blanc | Allumé chaque soir. La gardienne, tournesol, tourne avec la lampe. |
| **L’école de natation** | bassin vide, plongeoir, gradins de tôle | bleu passé | Brevets théoriques. Dix flotteurs au mur, de dix formes de corps. |
| **La porte des Vases** | maison en briques de sel, porte neuve au sol | sel, porte `#7fa9b5` | Mariage mixte : l’échelle est restée. Un seuil de 10 cm, au cas où. |

## 16. Interdits
- Un bâtiment en forme de fruit, de légume ou de chapeau (exception unique : le garage de Pete).
- Une grille de fenêtres, deux baies identiques côte à côte plus de trois fois, deux façades voisines de même rythme.
- Une arête parfaitement droite de plus de 2 m, un arrondi identique sur deux matières, une surface propre et unie de plus de 1,5 m, un bruit uniforme pour la cacher.
- Un tuyau, un volant ou un câble qui ne mène à rien. Un objet sans propriétaire ou qui flotte. Deux habitants jumeaux dans le même plan.
- L’orange lumineux en plein jour, une ombre bleu marine, un noir pur, un sol sans relief.
- Le turquoise lumineux, le jaune franc sur du métal et le violet saturé hors de leur rôle (§ 3).
- La terre cuite et les stores rayés de La Corolle dans les deux autres villes.
- Du texte, une marque, un véhicule moderne, un jeu de mots sur les légumes, un panneau qui explique.

**Contrôle final.** Refus immédiat si une réponse est non, depuis la caméra normale du joueur, à 9 h et à 15 h : **(1)** Sans personnage ni véhicule, sait-on que c’est ce monde, quelle ville, quelle zone ? **(2)** Peut-on dire qui habite là, et ce qui manque ? **(3)** Le premier plan existe-t-il, et mène-t-il l’œil quelque part ? **(4)** Le sol tient-il l’image si l’on cache les façades ? **(5)** Avec `stats.mjs` : relief du tiers bas ≥ 25, tons froids ≤ 20 % du tiers sombre, 55 à 70 % de demi-teintes ?
