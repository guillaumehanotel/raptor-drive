# Un seul monde, six déserts

Plan de développement · 23 décembre 2026 · Réalisé le même jour, voir [les résultats](#résultats)

**Objectif —** Partir dans les dunes du Sahara, apercevoir les premiers plateaux de l’Arizona,
les rejoindre en voiture puis retrouver les mêmes dunes en faisant demi-tour. Le tout
avec la même graine de monde (la *seed*), sans chargement de carte, téléportation ni perte de mission.

Comme dans Minecraft, c’est la position sur la carte qui détermine le paysage. Depuis le même
départ, deux joueurs qui partent dans des directions différentes peuvent découvrir des déserts
différents. S’ils se retrouvent, ils voient le même relief au même endroit.

## Ce que le joueur doit ressentir

- Chaque graine contient les six déserts actuels. Aucun ordre de visite imposé. On peut retrouver
  le même désert plus loin, avec de nouvelles routes et de nouveaux lieux.
- Un désert est assez vaste pour avoir son identité. À l’intérieur, on continue de traverser
  plusieurs régions de quelques kilomètres, comme aujourd’hui.
- La frontière se voit au loin. Les couleurs, les reliefs et la végétation se mélangent sur
  plusieurs centaines de mètres. Au sommet d’une dune, les deux paysages peuvent tenir à l’écran.
- La route traverse la frontière. Une destination prise dans le Sahara reste active jusqu’à
  l’arrivée, même si le dernier tronçon se trouve dans le Mojave. La touche `N` garde son rôle
  actuel de changement de monde.

### Les six identités à préserver

| Désert | Ce qu’on doit pouvoir reconnaître en roulant |
| --- | --- |
| Sahara | Sable clair, grands ergs, massifs isolés |
| Mojave | Vallées sèches, rochers, chaînes de montagnes |
| Outback | Plaines rouges, falaises, monolithes |
| Atacama | Lacs salés, hauts plateaux, volcans |
| Namib | Dunes orangées, îlots rocheux |
| Arizona | Buttes, plateaux découpés, arches |

Ces signatures guident la génération. Une arche reste une découverte rare, même en Arizona.

## 1. Partir de l’existant

Aujourd’hui, `biomeOf(seed)` dans `src/biomes.ts` choisit un seul des six déserts.
`World` dans `src/worldgen.ts` le conserve et `Atlas` dans `src/atlas.ts` refait le même calcul
pour le nom du climat. Même après mille kilomètres, ces deux choix restent inchangés.

Le jeu dispose déjà de trois échelles utiles. Ajouter la première ligne du tableau et conserver
les trois autres.

| Échelle | Taille indicative | Rôle |
| --- | ---: | --- |
| Grande zone de biome, à créer | 18 km entre cases avant décalage | Identité générale du désert |
| Région géographique | 3 km | Dunes, plaine, montagne, plateau ou autre relief local |
| Secteur routier | 3 072 m | Routes, raccordements et lieux |
| Tuile de terrain | 128 m | Portion de sol construite et chargée autour du véhicule |

Les régions et les secteurs routiers ont des grilles distinctes. Ne jamais arrondir une frontière
de biome au bord d’une tuile ou d’un secteur routier.

## 2. Dessiner la carte des biomes avant de toucher au rendu

### Garantir que les six existent

Créer `src/biome-map.ts`. Cette carte répond à une question simple pour n’importe quelle position,
même à 150 km de la voiture et sans charger le terrain. Quels déserts se rencontrent ici et dans
quelles proportions ?

1. Poser une grille invisible de cases de 18 km. Placer un centre par case, décalé dans les deux
   directions jusqu’à un quart de la largeur. Le décalage dépend de la graine et de l’adresse de
   la case. Utiliser un tirage indépendant de ceux des routes et des reliefs.
2. Grouper les cases par blocs de trois sur deux. Dans chaque bloc, mélanger les six noms à partir
   de la graine et des coordonnées du bloc, puis attribuer un nom différent à chaque centre.
   Chaque bloc de 54 × 36 km contient ainsi les six centres. Deux voisins de blocs distincts
   peuvent partager un nom et former un désert plus vaste.
3. Déformer doucement les coordonnées de recherche avec deux variations continues, une par axe,
   pour casser les lignes droites. Commencer avec un déplacement borné à 1,5 km par axe.
   Les frontières réelles suivent les distances aux centres, jamais les rectangles des blocs.
4. Loin des frontières, le centre le plus proche décide seul. Près d’une frontière, donner du poids
   aux autres centres selon leur écart de distance au premier. Tester un seuil de 1 500 m
   sur cet écart, à ajuster selon la largeur observée sur la carte. Faire décroître ce poids en douceur
   jusqu’à zéro, additionner les poids d’un même désert puis ramener le total à 100 %.
   Inclure tous les voisins concernés, y compris au croisement de trois ou quatre zones.
5. Pour la première version, examiner la case de la position déformée et ses 24 voisines
   sur une grille de cinq par cinq. Avec les bornes
   proposées, c’est suffisant pour couvrir les voisins proches. Comparer à une recherche plus large
   dans les tests, notamment si les dimensions changent. Utiliser l’arrondi vers le bas pour les
   coordonnées négatives et départager les égalités par l’adresse de la case.

La présence des six déserts vient du mélange sans remise. Pour vérifier qu’un centre représente
bien une zone visitable, tester aussi les positions autour de lui. Avec ces dimensions, les centres
sont distants d’au moins 9 km et la déformation maximale reste inférieure à 2,2 km en diagonale.
Garder un cœur où le biome est pur. Cette garantie porte sur la carte entière. Un trajet rectiligne
de 100 km peut très bien manquer un désert.

### Régler le rythme avant de produire le décor

Commencer avec des transitions d’environ 1 à 2 km en traversée directe. À 90 km/h, le joueur
voit le paysage évoluer pendant 40 à 80 secondes. Une frontière suivie de biais dure plus longtemps.
Ce sont des valeurs d’essai. Générer des cartes en couleurs avec les routes superposées, puis
comparer des espacements de 12, 18 et 24 km sur les mêmes graines.

Mesurer les kilomètres avant le premier changement et entre deux changements sur de vrais parcours
routiers. Viser une première découverte après une ou deux destinations actuelles de 10 à 14 km
sur la plupart des parcours. Si les frontières sont trop rares, réduire l’espacement. Si les déserts
ressemblent à un damier, revoir les décalages et la forme des frontières avant de modifier le rendu.

**Fin du lot** — Une carte de contrôle montre les six couleurs, les zones de mélange, le départ
et des itinéraires d’essai. La position et le sens de déplacement du joueur n’influencent jamais
la carte.

## 3. Faire suivre le relief et le départ

- Dans `src/worldgen.ts`, exposer une lecture locale du biome dominant et une lecture des proportions.
  Faire le calcul dans les coordonnées de la géographie. Le jeu décale déjà l’origine pour trouver
  un bon départ. Appliquer ce décalage une seule fois quand on passe des coordonnées de conduite
  à celles du générateur. Pendant `findStart`, interroger directement les coordonnées candidates.
- Dans `src/geography.ts`, choisir le type de relief de chaque région parmi les reliefs autorisés
  par le biome de son centre. Conserver les fréquences propres à chaque désert. Réutiliser le mélange
  actuel des recettes entre régions sur 420 m et les échantillons espacés de 96 m.
- Distinguer les deux transitions. Le relief passe progressivement d’une région à sa voisine. La
  couleur traverse une bande plus large. Sur les cartes d’essai, vérifier que les deux restent
  cohérents. Si une frontière donne une falaise artificielle, ajuster le mélange des hauteurs
  et des pentes avant de toucher aux routes.
- Pour chaque candidat au départ, évaluer la vue avec son biome local. Conserver le sol praticable,
  la place devant la voiture et les contrôles de pente actuels. Éviter de commencer exactement
  entre trois déserts. Garder un candidat de secours valide.
- Instancier la même carte dans le jeu et dans `src/worldgen.worker.ts`, qui calcule le terrain en
  arrière-plan. Même graine, mêmes paramètres, même résultat quel que soit l’ordre de chargement.

**Fin du lot** — À une frontière et à une jonction triple, les tuiles voisines partagent les mêmes
hauteurs sur leur bord commun. En roulant dans les deux sens, aucune marche sous les roues.

## 4. Conserver un seul réseau routier

Dans `src/atlas.ts`, remplacer le climat unique et les proportions de sites fixes par des requêtes
locales. Conserver le réseau continu et le calcul commun des raccordements entre secteurs.

- Pour chaque secteur, prendre les proportions locales des thèmes industriels, militaires et autres
  à un point de référence stable. Dans `src/themes.ts`, vérifier qu’un secteur consulté depuis
  un voisin reçoit bien ses propres paramètres.
- Pour les arches, volcans et monolithes, choisir la liste d’éléments possibles au point d’ancrage
  dans `World.feature`. Vérifier que le relief convient sur toute leur emprise. Un élément à cheval
  sur deux secteurs doit exister une seule fois, depuis les deux côtés.
- Garder le calcul du biome indépendant des routes et des sites. Le terrain peut guider le tracé,
  mais demander le biome ne doit jamais provoquer à son tour la construction d’une route.
- Vérifier les accès aux lieux voisins d’une frontière. La mission actuelle doit continuer de viser
  le même site lorsque le véhicule entre dans le désert suivant.

**Fin du lot** — Générer les mêmes secteurs dans l’ordre inverse donne les mêmes carrefours, sites
et monuments. Un parcours routier franchit trois biomes sans impasse créée par une frontière.

## 5. Afficher plusieurs déserts dans la même image

**Le principal piège est la couleur du sol.** Aujourd’hui, `src/terrain.ts` appelle `setPalette`
et `src/ground.ts` conserve une palette commune à toute la scène. Changer cette palette au passage
de la voiture recolorerait aussi les montagnes dans le rétroviseur.

- Charger les six palettes ensemble. Calculer les proportions de biomes sur une grille peu dense
  en coordonnées mondiales et les transmettre au rendu du terrain. Les interpoler entre les points.
  Commencer par tester une petite texture par tuile avec bord partagé. Mesurer son coût avant de
  retenir le format définitif.
- Mélanger les teintes de sable, gravier, roche et la visibilité des strates à l’endroit du sol
  dessiné. Utiliser les mêmes données pour la couleur moyenne calculée hors du rendu graphique.
  Vérifier la concordance entre terrain proche, lointain et rétroviseurs.
- Dans `src/scatter.ts`, appliquer la densité de végétation à la position de chaque groupe de plantes.
  Un demi-tour ne doit ni déplacer ni remplacer la végétation.
- Dans `src/main.ts`, calculer la visibilité à la caméra en mélangeant les paramètres locaux,
  puis appliquer la météo et la limite de terrain chargé. C’est un effet qui suit le regard du joueur.
- Réutiliser les matériaux entre biomes et préparer le rendu dès le chargement. Éviter un nouveau
  calcul complet des 25 voisins pour chaque sommet ou chaque image. Mettre les échantillons en
  cache avec une limite de mémoire et les libérer avec les zones éloignées.

**Fin du lot** — Depuis une crête, prendre une capture avec deux déserts en vue. Franchir la limite,
regarder derrière soi et revenir. Un rocher fixe garde sa teinte dans les mêmes conditions de lumière.
Aucune ligne de couleur n’apparaît quand le niveau de détail change.

## 6. Mettre les noms, la faune et les événements au bon endroit

| Élément | Règle |
| --- | --- |
| Nom sous la boussole, `src/regions.ts` | Afficher le désert dominant à la voiture, même près d’un site. Attendre que le nouveau biome l’emporte franchement avant de changer le nom pour éviter les clignotements. |
| Météo et événements, `src/events/land.ts` | Fournir le climat du lieu testé par le système d’événements. Une tempête déjà lancée poursuit sa course. |
| Animaux, `src/events/kinds/fauna.ts` | Choisir les espèces à leur point d’apparition. Un troupeau garde ses espèces quand le joueur change de désert. |
| Destinations, `src/mission.ts` | Conserver la cible en cours. Plus tard, permettre aux [tournées de Pete](../idees-dernier-livreur.md) de privilégier occasionnellement un entrepôt dans le biome voisin. |

Seul le nom affiché peut dépendre de la frontière qu’on vient de franchir. La géographie et le
décor doivent rester identiques en arrivant de l’autre côté.

## 7. Préserver les liens et mesurer le coût

**Décision proposée pour les anciennes graines.** Le même numéro produira une carte différente
après la refonte. Distinguer la version du générateur dans l’adresse partagée. Les nouveaux mondes
utilisent `?seed=483921&gen=2`. Pour les liens existants avec une graine sans version, conserver
le générateur d’origine si l’on veut retrouver exactement les anciens paysages. Isoler cette
compatibilité derrière la lecture de la carte et vérifier les anciennes vues avant de la promettre.
Si maintenir les deux versions coûte trop cher, annoncer la rupture avant publication.

- Relever les temps de génération, les saccades et la mémoire avant les changements. Rejouer les
  mêmes parcours après chaque lot avec les mêmes réglages et la même machine.
- Adapter `tools/map-deserts.mjs`, `tools/shoot-deserts.mjs` et les tests qui déduisent le désert
  du numéro de graine. Pour photographier le Namib, chercher un point dans le Namib.
- Compléter les tests de géographie par des cas à coordonnées négatives, aux angles de blocs,
  sur les raccords et loin de l’origine. Comparer le résultat à froid, après aller-retour et après
  rechargement du lien. Contrôler aussi les coordonnées réellement reçues par le calcul en arrière-plan.
- Rejouer les contrôles existants de terrain, routes, sites, événements, missions et végétation
  dans `tools/test-*.mjs`. Lancer `npm run build` et comparer les mesures de `npm run bench`
  et du journal F8. Distinguer la première frontière des suivantes pour repérer les chargements tardifs.

## Ordre de réalisation

- [x] Capturer les mesures de départ, choisir le traitement des anciens liens et préparer la version du générateur.
- [x] Produire la carte de contrôle sur plusieurs graines, valider la présence des six biomes et régler leur taille.
- [x] Brancher la géographie, le départ et les calculs en arrière-plan. Vérifier les bordures.
- [x] Adapter le réseau routier, les sites et les monuments.
- [x] Faire coexister plusieurs palettes, puis adapter la végétation et la visibilité.
- [x] Raccorder les noms, la faune, les événements et les outils de contrôle.
- [x] Faire la recette en conduite et documenter le nouveau fonctionnement dans le README.

**Essai final** — Partager un lien avec une graine et une version. Sur deux sessions, partir dans
des directions différentes, rejoindre la même frontière et comparer le paysage au même endroit.
Finir une mission commencée dans un autre biome, revenir au départ et recharger le lien. Vérifier
que le terrain se retrouve à l’identique, que le nom ne clignote pas et que la mémoire se stabilise
sur un long trajet. Les deux sessions peuvent être réalisées successivement.

## Résultats

![Un monde de 50 km de côté, avec ses routes](../multi-biomes-carte.png)

**Choix faits**

- Déserts espacés de 18 km. La zone de mélange est réglée sur 900 m d'écart au lieu de 1 500 : avec la valeur
  d'essai, la brume cachait un des deux côtés et on ne voyait jamais deux déserts ensemble.
- La grille est tournée par la graine et une rangée sur deux est décalée, sinon la carte ressemblait à un damier.
- Les proportions sont portées par les points du sol, pas par une texture par tuile : deux tuiles voisines ont les mêmes
  valeurs sur leur bord, à tous les niveaux de détail.
- Anciens liens (`?seed=42`) : inchangés, vérifiés par empreintes sur 12 graines (`tools/test-links.mjs`).
  Les nouveaux mondes portent `&gen=2`.

**Mesures**

| Mesure | Résultat |
| --- | --- |
| Premier changement de désert, sur 48 mondes | 7,4 km en médiane, 85 % dans les deux premières destinations |
| Entre deux changements | 10,3 km en médiane |
| Calcul de la carte des déserts | environ 0,1 % du temps de génération |
| Génération d'une tuile, ancien lien | 57,8 ms contre 57,3 avant |
| Image au cœur d'un désert (RTX 4070 Ti Super) | 4,2 ms, comme avant |
| Image dans une zone de mélange | +3,5 % |
| Pire image à la première frontière | 18 ms |
| Relief d'un désert et couleur d'un autre | 7,6 % du monde, près des frontières |

**Limites**

- Une tuile d'un nouveau monde a pris 73 ms à calculer contre 58 pour un ancien, sur les mêmes emplacements. Ce ne sont
  pas les mêmes paysages, et le profil n'attribue presque rien au mélange : l'écart viendrait du relief traversé,
  sans que ce soit démontré. L'objectif de +5 % n'est donc pas prouvé pour les nouveaux mondes.
- Les longs trajets accélérés (`tools/check-drive.mjs`) n'ont pas été rejoués jusqu'au bout sur cette version. La mémoire
  a seulement été suivie sur quatre traversées de la même frontière, où elle est stable.
