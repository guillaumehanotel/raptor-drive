# Recherches V17 : l’image et la rue

28/12/2026. Suite de [../recherches.md](../recherches.md), qui traitait la carte, les distances et les missions. Ici : pourquoi une façade paraît riche, et pourquoi une rue donne envie d’avancer. Douze leçons, par ordre d’effet attendu. Chacune : le fait, ce qu’on en fait, comment.

**[lu]** : page, code ou document ouvert. **[extrait]** : seul un résumé de recherche a pu être lu, à ne pas citer comme une preuve. Les mesures sur nos illustrations sont faites à la main sur quelques zones ; `tools/art/` en donne le relevé complet. Aucune de ces leçons n’est encore vérifiée dans le jeu.

## La matière

### 1. Le relief d’un mur vient d’une seule texture, et s’éteint avant 90 m
- **Fait.** Strada dessine ses villages avec un seul matériau et une seule planche de 8 × 8 matières. Le relief n’a même pas sa texture : il est tiré de la luminosité de l’image, borné, et s’efface entre 33 et 89 m ([`villages.js`](https://github.com/Leonxlnx/Strada/blob/49c6e860c5370dbeac152e8b1a59f57cb88c219a/src/villages.js), licence MIT) **[lu]**.
- **JPL.** Toute matière à portée de main a un relief qui accroche le soleil rasant. C’est le premier défaut de la V16.
- **three.js.** Notre shader choisit déjà un axe dominant (`flatAt`). Les tangentes sont donc les axes du monde : aucun attribut à ajouter, une seule lecture par point.
  ```glsl
  // slope: the two derivatives of the height, stored in RG. T and B: the world axes of flatAt.
  facing = normalize(facing - strength * fade * (slope.x * T + slope.y * B)); // fade = 1 - smoothstep(33., 89., away)
  ```
  Poser ensuite `normal` à `normal_fragment_maps`, comme l’eau le fait déjà. L’axe dominant se voit aux angles ronds des volumes sculptés : là seulement, mélanger deux projections. La version complète [triple les lectures](https://catlikecoding.com/unity/tutorials/advanced-rendering/triplanar-mapping/) **[lu]**.
- **Matières en couches.** Une `DataArrayTexture` (une couche par matière) se répète sans bavure et garde un seul appel de dessin. Strada, avec sa planche, doit laisser des marges et forcer les dérivées pour que les voisins ne débordent pas. 12 couches de 512² en RGBA pèsent 17 Mo avec leurs réductions.

### 2. Les arêtes se peignent, elles ne se modélisent pas toutes
- **Fait.** Pour la ville de Sunset Overdrive, Insomniac a normalisé une planche de bandes et ses reliefs, avec un outil de dépliage et un shader de variation ([GDC 2015](https://gdcvault.com/play/1022323/The-Ultimate-Trim-Texturing-Techniques)) **[lu : présentation seule]**. Une [reprise détaillée](https://80.lv/articles/001agt-ultimate-trim-animated-forcefield-material-study) donne la recette : bandes horizontales, biseaux à 45° dans la carte de relief, chaque bande environ deux fois plus haute que la précédente, gris recoloré dans le shader **[lu]**. Une [ville de western](https://80.lv/articles/mastering-modular-procedural-techniques-for-old-west-town-in-ue5) tient en trois jeux de textures : tout le bois sur une planche, le métal sur une autre **[lu]**.
- **JPL.** Une planche « tranches » de six bandes : poutre fendue, planche, rive de tuiles, couronnement de pierre, bord de tôle, ourlet de toile. Elle remplace le petit biseau identique partout, cause de l’effet plastique moulé.
- **three.js.** `u` court le long de la pièce en mètres (se répète), `v` choisit la bande. Le `Builder` sait déjà où sont les arêtes : il n’a qu’à écrire ces deux nombres. Garder un vrai biseau pour ce qui se découpe sur le ciel.

### 3. L’usure a une cause et une hauteur
- **Fait.** L’adobe est mangé par l’eau : la pluie arrondit les angles et les parapets, l’éclaboussure creuse le mur juste au-dessus du sol (*coving*) ; les toits plats se vident par des gargouilles qui percent le parapet ([National Park Service, note 5](https://www.nps.gov/orgs/1739/upload/preservation-brief-05-adobe.pdf)) **[lu]**. Dans Strada, la crasse du soubassement suit une ligne d’eau brisée par le bruit **[lu]**. Un [décor de Barcelone stylisé](https://80.lv/articles/creating-a-stylized-barcelona-environment-using-a-modular-architecture-kit/) pose ses taches sous les fenêtres et les balcons, où la poussière s’accumule **[lu]**.
- **JPL.** Quatre causes, quatre endroits : coulure sous chaque gargouille et chaque appui, éclaboussure au pied, enduit tombé aux angles et sous le parapet, décoloration côté soleil. Un mur sans cause reste propre.
- **three.js.** Le mélange par la hauteur donne un bord net au lieu d’un fondu : `ma = max(h1 + a1, h2 + a2) - 0.2`, puis chaque couche pèse `max(h + a - ma, 0)` ([Game Developer](https://www.gamedeveloper.com/programming/advanced-terrain-texture-splatting)) **[lu]**. L’enduit écaillé devient une couche en relief sur la brique, avec un liseré sombre. La cause s’écrit par sommet : un canal « eau reçue », rempli par la pièce qui coule.

### 4. Trois tailles de variation, et pas de détail fin partout
- **Fait.** Valve montre les fonds peints du Voyage de Chihiro pour expliquer ses textures : la largeur du coup de pinceau y suit la perspective ([Team Fortress 2, GDC 2008, p. 68-69](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_StylizationWithAPurpose_TF2.pdf)) **[lu]**. Clair Obscur cherche un rendu de peinture à l’huile et mise surtout sur des brillances très contrastées ([Adobe](https://blog.adobe.com/en/publish/2025/10/16/how-substance-3d-powered-art-clair-obscur-expedition-33)) **[lu]**.
- **JPL.** Trois échelles, jamais une seule : la maison (dégradé du pied au faîte), la tache (0,5 à 2 m), le coup de pinceau (3 à 10 cm). Rien de plus fin qu’à portée de main. Bois ciré, fer poli par les mains et carreaux brillent ; l’enduit jamais.
- **three.js.** Repeindre les textures libres hors ligne (filtre qui garde les bords, puis moins de couleurs), sinon elles jurent avec Pete. Casser la répétition avec la méthode à [deux lectures et une carte de variation](https://iquilezles.org/articles/texturerepetition/) **[lu]**, réservée au sol et aux grands murs.

## La lumière

### 5. L’ombre a deux couleurs : violette au sol, chaude sur les murs
- **Fait.** Règle de l’illustrateur Leyendecker reprise par Valve : l’ombre va vers le froid, pas vers le noir ; la limite de l’ombre se sature et rougit (même document, p. 10) **[lu]**. Bruno Simon multiplie la couleur par une teinte d’ombre, `#6d3fff` en plein jour, et renvoie la couleur du sol sur les faces tournées vers le bas, jusqu’à 1,5 m de haut ([`MeshDefaultMaterial.js`](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Materials/MeshDefaultMaterial.js)) **[lu]**.
- **Mesuré sur la boulangerie**, ombre ÷ lumière, valeurs linéaires :

  | Surface | Rouge | Vert | Bleu |
  |---|---:|---:|---:|
  | Enduit vertical | 0,28 | 0,29 | 0,30 |
  | Pavage | 0,20 | 0,18 | 0,44 |
  | Dessus du muret | 0,17 | 0,21 | 0,46 |

  Le relevé indépendant de `tools/art/patches.mjs` va dans le même sens : l’ombre tourne de 2° sur l’enduit, de 80° vers le violet sur les pavés.

- **JPL.** Une teinte d’ombre unique serait fausse. Ce qui regarde le ciel bleuit deux fois plus ; un mur garde sa couleur, à moins d’un tiers de sa lumière.
- **three.js.** Teinter le seul éclairage indirect selon la normale : `indirectDiffuse *= mix(vec3(1.0), vec3(0.88, 0.92, 2.1), smoothstep(0.2, 0.8, facing.y))`, à luminosité égale. À appliquer aussi au sol, sinon mur et rue se séparent. Ces nombres sont un départ : l’étalonnage et la réflexion du ciel agissent déjà. Réussite : le même rapport, mesuré sur une capture. En plein jour seulement : au couchant des Balcons, les murs à l’ombre ne gardent que 10 à 20 % de la lumière et rougissent un peu.

### 6. Trois lumières, et le creux n’éteint pas le soleil
- **Fait.** Recette d’Inigo Quilez : un soleil chaud, un ciel bleuté venu du haut, un retour chaud à l’opposé du soleil ; l’occlusion agit sur les deux dernières, jamais sur le soleil ; la pénombre se teinte par `pow(vec3(ombre), vec3(1.0, 1.2, 1.5))` ([éclairage extérieur](https://iquilezles.org/articles/outdoorslighting/)) **[lu]**. Strada triche : son occlusion retire aussi jusqu’à la moitié du soleil **[lu]**.
- **JPL.** Suivre Quilez. Le retour chaud sous les arches et les stores est ce qui rend la boulangerie accueillante ; le liseré orangé de l’ombre, ce qui la rend peinte.
- **three.js.** `wallMaterial` a déjà un retour (`uSand * 0.16`) limité aux faces tournées vers le bas : l’étendre aux murs face à un sol au soleil. Pour la pénombre, remplacer dans `lights_fragment_begin` la multiplication par `getShadow` de la lampe directionnelle par la version à trois composantes.

### 7. Le creux se cuit à deux tailles
- **Fait.** Strada cuit l’occlusion des façades dans une texture à part, puis y tamponne l’ombre de contact de chaque lampadaire, banc et maison sur le pavé, à 8 points par mètre. L’éclairage ambiant tombe à 12 % au fond **[lu]**. Les Jak cuisaient le décor dans des palettes de couleurs, huit par groupe, mélangées selon l’heure ([OpenGOAL](https://opengoal.dev/docs/porting-info/drawable_and_tfrag/porting_tfrag), rétro-ingénierie) **[lu]**.
- **JPL.** Notre volume a des cases de 16 cm au garage et de 30 cm ou plus en rue : il assombrit une ruelle, mais ne voit pas une embrasure de 15 cm. C’est la petite taille qui manque.
- **three.js.** Le canal `cavity` par sommet pour les creux, le volume pour les rues, et une ombre de contact sous tout objet posé. Rien à recalculer à chaque image : l’heure ne change que les poids.

## La rue

### 8. Peu de trous, profonds, loin des angles
- **Fait.** Le règlement du centre de Santa Fe : 40 % d’ouvertures au plus par façade, aucune à moins de 91 cm d’un angle, aucun carreau de plus de 76 cm, portes et fenêtres en retrait, angles arrondis, une seule couleur par bâtiment sauf sous la galerie, étages en recul ([guide 2021, p. 50-52](https://santafenm.gov/media/files/land_use/1b_-_Historic_Districts_Handbook_2021_%281%29.pdf)) **[lu]**. Les poutres rondes qui dépassent sont espacées de 60 à 90 cm (note 5 du NPS).
- **JPL.** Le contraire de nos grilles de fenêtres. Un grand mur nu, une ouverture forte, une petite décalée : le vide met la boutique en valeur. La couleur vive se réserve au dessous de la galerie et au soubassement. Les arcades, elles, viennent du Mexique et de la Méditerranée : Santa Fe les évite. Les garder pour l’eau et le marché.
- **three.js.** Quatre contrôles dans l’atelier : part d’ouvertures, distance à l’angle, profondeur d’embrasure (25 cm au moins), pas deux façades voisines de même rythme. Un mur nu coûte moins qu’une grille, et paie les volumes sculptés.

### 9. Rien n’est droit, et les pièces jointes penchent ensemble
- **Fait.** « La symétrie n’est pas notre amie », devise de l’équipe de Rango ([Syfy](https://www.syfy.com/syfy-wire/rango-animated-movie-anniversary-how-it-got-made)) **[lu]**. Leur obstacle principal : l’ordinateur aime ce qui est propre et mathématiquement parfait ; le but, un monde voulu, tactile, étrange sans être outré ([Hal Hickel](https://www.straight.com/node/48521)) **[lu]**. La ville est faite d’objets récupérés, le saloon est un bidon d’essence **[extrait]**.
- **JPL.** Trois degrés : le mur ondule (1 à 3 cm), la poutre fléchit, le bâtiment entier penche d’un ou deux degrés. Une habitation sur cinq est d’abord un objet récupéré : caravane, citerne, étrave.
- **three.js.** Une seule déformation lente, fonction de la position dans le bâtiment, appliquée à toutes ses pièces : porte et mur bougent ensemble et aucun joint ne s’ouvre. Les tirages au sort par pièce viennent après, petits. Vérifier la silhouette en noir sur blanc avant de peindre.

### 10. Le premier plan est un outil, pas un hasard
- **Fait.** Un plan proche encadre, le sujet domine, le fond se calme pour laisser lire la silhouette ([composition en jeu](https://www.gamedeveloper.com/design/composition-in-level-design)) **[lu]**. Dans Zelda BOTW, le triangle cache en partie et dévoile peu à peu ; le rectangle cache tout d’un coup ([CEDEC 2017](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399), traduction) **[lu]**. Et les lieux importants n’y sont pas sur les sommets ([analyse](https://www.gamedeveloper.com/design/breath-of-the-wild-open-world-analysis-gravity-to-go-forward), d’un tiers) **[lu]**.
- **JPL.** En ville, notre rectangle est le porche : on ne voit rien, puis tout. Notre triangle est la rue courbe ou la rampe : la tour apparaît par morceaux. Alterner les deux. La Corolle se découvre d’en haut, au bord de sa cuvette.
- **Chiffres**, pour nos caméras à 60° : un muret de 1 m à 3 m du joueur occupe 29 % de la hauteur de l’image. Un monument de hauteur H en occupe un tiers à 2,6 H, un huitième à 7 H, un vingtième à 17 H.
- **three.js.** Tous les 15 à 25 m de rue, un objet proche et sombre d’un côté : muret, store, feuillage, rampe. Le poser hors du trajet du bras de caméra, et ignorer les objets minces. L’atelier vérifie en tirant des captures le long du chemin, depuis la vraie caméra.

### 11. Le lointain perd ses noirs avant ses lumières
- **Fait.** Mesuré sur l’arrivée aux Balcons, du mur proche à la mesa du fond : les noirs montent de `#77331f` à `#69474f`, `#916c7b`, puis `#c19cb8` ; la saturation tombe de 0,71 à 0,18 ; les clairs bougent peu. Firewatch superpose des brumes de couleurs différentes au lieu d’un voile gris ([récit d’un artiste](https://80.lv/articles/tips-on-stylized-environment-building)) **[lu]**. Une extinction différente par couleur fait la même chose dans un shader ([Quilez](https://iquilezles.org/articles/fog/)) **[lu]**. Pour RDR2, le directeur de la lumière regardait Turner, Rembrandt et Bierstadt ([PlayStation LifeStyle citant Polygon](https://www.playstationlifestyle.net/?p=711927)) **[lu, seconde main]**.
- **JPL.** Trois plans : proche sombre et saturé, sujet au soleil, fond violet clair. Garder une tache de soleil sur le sujet et un nuage sur le premier plan ; c’est notre lecture de Bierstadt, pas une recette de Rockstar.
- **three.js.** `src/sky.ts` prend déjà la couleur du ciel. Ajouter, pour les villes et les reliefs seulement, trois coefficients d’extinction, le bleu rejoignant la brume le premier (c’est ce que montrent les noirs mesurés). `CLOUDS` sait déjà ombrer : choisir sa position à l’arrivée d’une ville.

### 12. La ville obéit à une seule ligne : l’eau, la pente ou la mer absente
- **Fait.** *Acequias* : un canal maître nivelé avec soin, des rigoles vers chaque parcelle, des arbres le long pour tenir les berges, une place au village ([université d’État du Nouveau-Mexique](https://pubs.nmsu.edu/acequias/index.html)) **[lu]**. Bisbee, ville minière : un lycée de quatre étages dont chaque niveau a son entrée au ras du sol ([Wikipédia](https://en.wikipedia.org/wiki/Bisbee,_Arizona)) **[lu]**. Moynaq, seul port d’Ouzbékistan, est à 150 km de l’eau ([Wikipédia](https://en.wikipedia.org/wiki/Moynaq)) **[lu]**. Les stations d’avant-guerre se réduisaient à trois signes : pompes, enseigne, auvent ; d’autres prenaient la forme d’une pomme ou d’une théière ([NPS, note 46](https://www.nps.gov/orgs/1739/upload/preservation-brief-46-gas-stations.pdf)) **[lu]**.
- **JPL.** *La Corolle* : du vert contre le canal, de la poussière à deux rues ; la richesse se lit à la distance de l’eau. *Les Balcons* : toute maison a une porte en haut et une en bas, la toiture de l’une est la terrasse de l’autre. *Port-à-Sec* : bittes, rampes et façades regardent une mer partie, avec sa ligne de sel sur les murs. *Relais* : trois signes lisibles à 200 km/h, auvent en feuille, enseigne, pompes.
- **three.js.** Un champ « distance à l’eau » par ville, lu par le semis de plantes, la poussière (`uSandy`) et l’usure. Une seule donnée, trois effets cohérents.

## Ce que cela coûte

- **Lointain.** Strada passe au modèle simple à 109 m, ne revient en arrière qu’à 206 m pour éviter l’hésitation, et prépare un seul pâté de maisons à la fois, par tranches de 0,46 ms **[lu]**. Kena, sur Switch 2, fond les maillages lointains en un seul et multiplie les images planes ([80.lv](https://80.lv/articles/visual-identity-development-of-kena-bridge-of-spirits)) **[lu]**.
- **Par point.** Visé : quatre à six lectures de texture de près, deux au-delà de 90 m. Mettre les lectures proches sous un vrai `if`, avec des dérivées explicites (`textureGrad`), car un `? :` calcule les deux côtés. À mesurer sur la puce intégrée avec `tools/frame-cost.mjs` avant d’étendre à la ville.
- **Décalcomanies.** `DecalGeometry` [se déforme aux angles](https://threejs.org/docs/pages/DecalGeometry.html) **[lu]** : la réserver aux murs plats, la fusionner par rue, et préférer une teinte par sommet pour les taches.

## Écarté

- **Contours dessinés de Sable** : Shedworks s’en sert pour la profondeur ([Game Developer](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability)) **[lu]**. Nos illustrations n’en ont aucun. On garde son autre leçon : une ombre portée en permanence, même sous la lune, pour situer Pete au sol.
- **Ombre violette unique** du folio : belle pour un jouet vu de haut, fausse pour nos murs (leçon 5).
- **Éclairer les personnages comme le décor** : dans Dragon Quest XI, ils s’y noyaient ; l’équipe a ajouté une lumière qui suit la caméra ([Automaton, en japonais](https://automaton-media.com/articles/interviewsjp/20171111-57381/)) **[lu]**. `src/character-light.ts` va déjà dans ce sens : vérifier que les habitants des villes en profitent.

## Pas trouvé

- Dofus et Wakfu : aucun texte d’Ankama sur l’architecture. Rien n’est affirmé ici.
- Red Dead Redemption 2 et Zelda TOTK : aucune conférence technique ouverte sur les décors. Clair Obscur : rien sur la composition des plans.
- Cars : [KSL](https://www.ksl.com/article/51616942/animators-from-pixars-cars-reveal-utahs-inspiration-for-the-movie) **[lu]** confirme les strates colorées et des formes de voiture dans la roche. Idée à reprendre avec nos plantes : une mesa en agave, une aiguille en gousse.
- Ghibli : hors le document de Valve, rien de première main. Villages troglodytes, villages mexicains et architecture méditerranéenne : pas cherchés.
- Refus d’accès : Epic (Kena, Dragon Quest XI, Season), CGW (Rango), Jim Hill (Cars), Atlas Obscura (Bisbee).

## Par quoi commencer

1. Relief et mélange par la hauteur sur l’enduit et le pavé (1, 3).
2. Les deux couleurs d’ombre, au mur et au sol en même temps (5).
3. Creux par sommet et ombre de contact (7).
4. Une seule façade refaite selon la leçon 8, penchée selon la 9, jugée contre la boulangerie avant toute généralisation.
5. Le premier plan, tous les 15 à 25 m de rue (10).
