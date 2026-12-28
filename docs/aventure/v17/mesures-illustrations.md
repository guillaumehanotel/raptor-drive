# Ce que mesurent les illustrations

Onze images de `docs/villes-vegetales/`, relevées avec les scripts de `tools/art/`, et trois captures de la V16 pour l’écart. Les couleurs sont celles du pixel affiché, lumière comprise : ce ne sont pas des albédos à recopier dans un matériau.

- **L** : clarté perçue, de 0 (noir) à 1 (blanc). **C** : chroma, 0 = gris, 0,15 = très vif. **h** : teinte en degrés (30 rouge, 70 orangé, 90 jaune, 115 vert feuille, 180 cuivre oxydé, 255 bleu, 330 violet). Espace OKLCH.
- **Lumière gardée** : luminance linéaire de l’ombre divisée par celle de la même matière au soleil.
- **Pete mesure 1,39 m** des bottes au haut du chapeau (`pete-walking.glb`, `src/player/figure.ts`), et non 1,60 m. Toutes les tailles ci-dessous en découlent.

## 1. L’écart avec la V16, en six chiffres

| Mesure | Six vues de référence | V16 : Corolle, Balcons, Port | Ce que cela veut dire |
|---|---|---|---|
| Relief de la matière, tiers bas de l’image | 27 à 46 | 3, 8, 2 | Le sol de la V16 est vide : c’est l’écart le plus grand |
| Tuiles vides (carrés de 40 px sans détail) | 3 à 11 % | 33, 33, 58 % | Un tiers de l’écran ne raconte rien |
| Tons froids dans le tiers sombre | 3 à 14 % | 29, 43, 88 % | Nos ombres sont bleues, les leurs sont brunes |
| Lumière gardée dans l’ombre au sol | 0,18 à 0,35 | 0,07 (rue de La Corolle) | Nos ombres sont trois à cinq fois trop noires |
| Teinte et chroma de l’ombre sur les pavés | 318–332°, C 0,045 | 273°, C 0,064 | Violet-gris contre bleu marine |
| Objets par m² de façade | 1,2 à 2,3 | environ 0,3 | Boulangerie du kit contre boulangerie de la V16 |

Relief = écart de clarté × 1000 entre 5 et 11 px, image ramenée à 1 600 px de large, valeur de la tuile médiane. Les captures V16 sont mesurées sans le panneau de réglages ; recadrer les références de la même façon change leurs chiffres de 5 points au plus. Froid = teinte de 165 à 350°, violets compris.

## 2. Lumière et ombre par matière

| Matière (image) | Lumière sRGB | Linéaire | Ombre sRGB | Linéaire | Gardée | Teinte | Chroma |
|---|---|---|---|---|---|---|---|
| Enduit olive (boulangerie) | `#e6ca79` | .791 .591 .191 | `#85754d` | .235 .178 .074 | 0,30 | −2° | ×0,57 |
| Enduit ocre (kit) | `#fcb761` | .973 .474 .120 | `#c88954` | .578 .250 .089 | 0,56 | −10° | ×0,80 |
| Brique sous l’enduit | `#de7f54` | .730 .212 .089 | `#7d4a3c` | .205 .068 .045 | 0,31 | −8° | ×0,56 |
| Pierre du muret | `#fcd4ae` | .973 .658 .423 | `#8f6248` | .275 .122 .065 | 0,21 | −15° | ×1,04 |
| **Pavés, au premier plan** | `#f8c09c` | .939 .527 .332 | `#6f566b` | .159 .093 .147 | 0,18 | **−82°** | ×0,57 |
| **Pavés, plus loin** | `#e0b1a3` | .745 .440 .366 | `#7c6982` | .202 .141 .223 | 0,32 | **−79°** | ×0,76 |
| **Terre du faubourg** | `#f6b17e` | .922 .440 .209 | `#735658` | .171 .093 .098 | 0,21 | **−43°** | ×0,37 |
| **Sable (arrivée)** | `#fcb074` | .973 .434 .175 | `#745550` | .175 .091 .080 | 0,20 | **−29°** | ×0,36 |
| Roche rouge (arrivée) | `#f98f5c` | .947 .275 .107 | `#612b21` | .120 .024 .015 | 0,11 | −13° | ×0,56 |
| Bois du store | `#914e2f` | .283 .076 .028 | `#5b2b18` | .105 .024 .009 | 0,34 | −3° | ×0,76 |
| Cuivre oxydé (corolle) | `#72cebb` | .168 .617 .497 | `#5f7968` | .114 .191 .138 | 0,33 | −23° | ×0,43 |
| Tuyau bleu (kit) | `#425f98` | .054 .114 .314 | `#3e577d` | .048 .095 .205 | 0,80 | −4° | ×0,71 |
| Toile rouge (store) | `#be4d3d` | .515 .074 .047 | `#923630` | .287 .037 .030 | 0,54 | −4° | ×0,84 |
| Eau du bassin | `#4fc6c9` | .078 .565 .584 | `#3f8887` | .050 .246 .242 | 0,44 | −3° | ×0,69 |

**La règle à retenir : l’ombre change de teinte selon l’orientation de la surface.**

| Surface | Ce qui l’éclaire dans l’ombre | Lumière gardée | Couleur |
|---|---|---|---|
| Mur, voûte, dessous de toit | Le sol ensoleillé | 0,20 à 0,35 | Même teinte, tirée vers le rouge de 2 à 15°, chroma ×0,6 à 1,1 |
| Pavé, dalle | Le ciel | 0,18 à 0,32 | Violet-gris, C 0,044 à 0,046, jamais bleu franc |
| Terre, sable | Le ciel et la poussière | 0,20 | Brun rosé (h 14 à 29°), C divisé par trois |
| Creux profond, voûte d’entrée, intérieur | Presque rien | 0,07 à 0,18 | Brun chaud, L 0,33 à 0,46, jamais noir |

Piste à essayer : une lumière d’ambiance du dessous orangée, presque aussi forte que celle du dessus, et celle du dessus en mauve pâle. Un ciel bleu saturé branché tel quel en ambiance donne le bleu marine de la V16.

## 3. Ciels et lointains

| Heure (image) | Haut du ciel | Milieu | Horizon | Lointains |
|---|---|---|---|---|
| Jour (boulangerie) | `#5f9ef2` | `#6fb1fa` | `#9ac9f9` | mesa `#ce9fac` au soleil, `#c0a0b8` à l’ombre |
| Jour (arrivée) | `#5891dc` | `#6da3e5` | `#9fc0eb` | – |
| Soleil bas (Balcons) | `#a6b4e6` | `#b8bbe7` | `#f6dcd7` sous le soleil, `#bdbee4` ailleurs | canyon : `#825f6d`, `#896475`, `#9e88a8`, `#e1afc0` du proche au lointain |
| Soir (Port-à-Sec) | `#2a4184` | `#40539d` | `#f18f8a` | – |

- Le jour, la teinte ne bouge pas (249 à 256°) : seule la chroma tombe de 30 à 45 % vers l’horizon. À soleil bas, le ciel est plus pâle que les murs. Le soir, l’horizon est 6,8 fois plus lumineux que le zénith.
- Perspective : dans le canyon, L monte de 0,53 à 0,80. Sur la mesa, l’ombre garde 97 % de la lumière : **un lointain n’a plus d’ombres, seulement une teinte rose-violet**.
- Lampes du soir : ampoule `#f6a226`, hublot `#fbdc36`. Une dalle près des lampes est `#f08f57`, la même loin d’elles `#7c5962` : trois fois moins de lumière, 47° de teinte d’écart. Aucune lampe blanche.

## 4. Valeurs, saturation, familles

| | Boulangerie | Balcons | Port | Faubourg | Arrivée | Aérienne | V16 Corolle | V16 Balcons | V16 Port |
|---|---|---|---|---|---|---|---|---|---|
| L aux 5e / 50e / 95e centiles | .30 .57 .88 | .29 .56 .87 | .24 .48 .77 | .25 .56 .86 | .34 .62 .84 | .35 .65 .88 | .22 .74 .88 | .34 .57 .90 | .29 .53 .70 |
| Moyennes, L 0,35 à 0,70 | 59 % | 64 % | 69 % | 58 % | 61 % | 55 % | 29 % | 61 % | 64 % |
| Blanches, L > 0,92 | 2 % | 1 % | 0 % | 1 % | 1 % | 2 % | 2 % | 3 % | 0 % |
| C médian | .070 | .083 | .066 | .079 | .069 | .073 | .056 | .073 | .114 |
| Vifs, C > 0,14 | 5 % | 8 % | 3 % | 2 % | 3 % | 4 % | 5 % | 3 % | 39 % |
| Rouges, terres, jaunes | 63 % | 75 % | 64 % | 74 % | 62 % | 65 % | 64 % | 54 % | 9 % |
| Bleus et violets | 12 % | 13 % | 19 % | 10 % | 17 % | 10 % | 11 % | 17 % | 84 % |

- Ce sont des images de **demi-teintes** : six pixels sur dix entre 0,35 et 0,70, presque aucun noir, presque aucun blanc. La V16 de La Corolle est coupée en deux, clair ou noir.
- La couleur vive est rare (2 à 8 %) : toiles rouges et jaunes, conduites, fleurs, feu.
- Végétation, à l’œil : 4 à 6 % dans les rues, 7 à 8 % au faubourg, 20 à 25 % vue du ciel, presque rien à Port-à-Sec. Le tri automatique par teinte n’en trouve que la moitié : une feuille au soleil est jaune (h 70 à 90°), pas verte.

## 5. Proportions, avec Pete pour règle

Échelle tirée de la ligne d’horizon et du pied des objets : bonne à 15 % près. Le kit n’a pas de personnage ; sa porte est prise à 1,15 Pete (1,60 m), le garagiste de l’arrivée arrivant presque au linteau de la sienne.

| Élément | Mesure | En Pete | Conseil pour le jeu |
|---|---|---|---|
| Étage (faubourg, bas puis haut) | 2,1 puis 1,7 m | 1,5 puis 1,2 | 2,2 à 2,4 m, au lieu de 3,0 en V16 |
| Porte (kit, arrivée) | 1,5 à 1,6 m sur 0,6 | 1,05 à 1,15 | 1,8 à 1,9 m, pour que le chapeau passe |
| Porche des Balcons (habitants pour règle) | 1,85 habitant | – | assez haut pour le camion : 1,96 m |
| Arcade de rue, arche d’aqueduc | 3,3 m, 7,7 m | 2,4, 5,5 | anneau de l’arche : 0,8 m, pile : 1,4 m |
| Façade de la rue, largeur de la rue | 4,8 m, 9,7 m | 3,4, 7,0 | hauteur sur largeur : 0,5 ; ruelle des Balcons : 1,2 |
| Soubassement rouge (kit) | 0,30 porte, 0,48 m | 0,35 | bord supérieur ébréché, pas droit |
| Couronnement du mur (kit) | 0,17 porte, 0,27 m | 0,19 | débord de 9 cm |
| Comptoir, tablette | 0,81 m, 12 cm | 0,58 | |
| Muret : hauteur, épaisseur, couronnement | 0,48, 0,33, 0,14 m | 0,35, 0,24, 0,10 | jours de 16 cm |
| Embrasure de porte (kit, à l’œil) | 13 à 20 cm | 0,1 à 0,14 | 25 cm, l’ombre doit se voir à 20 m |
| Bout de poutre (kit), poteau du marché | 21, 26 cm de côté | 0,15, 0,19 | poteau rond du faubourg : 12 cm |
| Conduites : descente, mur, principale | 0,28, 0,36, 0,61 m | 0,20, 0,26, 0,44 | descente du kit : 18 cm ; bride 1,3 fois le tuyau |
| Store : bas, lambrequin, rayure | 2,0, 0,34, 0,30 m | 1,45, 0,25, 0,2 | feston en demi-cercle ; tombée 0,5 porte |
| Enseigne (boulangerie, kit) | 0,76 × 0,51 m | 0,55 × 0,37 | le dessin remplit 70 % de la largeur |
| Volant, lanterne, pot | 0,29 à 0,47, 0,45, 0,59 × 0,46 m | 0,21 à 0,42 | ampoules de 16 cm tous les 38 cm |
| Dalles : pont, quai, port | 0,43, 0,53, 0,65 m | 0,31 à 0,46 | joints de 1 à 3 cm, jamais alignés |

**Tout est petit et épais** : un étage dépasse de peu le chapeau, mais une conduite fait de 0,2 à 0,44 Pete de diamètre.

## 6. Arêtes, contacts, enduit

| Trait | Mesure |
|---|---|
| Arrondi du muret | 8 cm pour 33 cm d’épaisseur : **un quart de la petite dimension** |
| Arrondi du couronnement, du bout de poutre (kit) | 29 % de la hauteur, 20 % du côté |
| Arrondi d’un angle de maison (pueblo du kit) | environ 0,12 porte, 20 cm ; murs penchés de 3° |
| Lumière sur l’arête du couronnement | L 0,94 à 0,97 contre 0,87 sur la face, sur 6 cm |
| Ombre de contact sous le couronnement | L 0,54 au contact, 0,69 à 5 cm, 0,80 à 9 cm |
| D’une dalle à l’autre, même éclairage (port) | L 0,49 à 0,575, teinte ± 15° ; jamais deux voisines pareilles |
| Éclats d’enduit | 1 à 4 par façade, de 15 à 45 cm, surtout **en bas, au couronnement et aux angles** ; la V16 en sème des dizaines, petits, au milieu des murs |
| Surface d’enduit tombée | 5 à 6 % des murs touchés du kit ; 18 % en haut et 36 % au pied, au plus usé de la boulangerie |
| Bord de l’éclat, grain | lèvre claire en haut, trait d’ombre de 1 à 2 cm : on voit l’épaisseur de l’enduit ; coups de truelle en biais de 5 à 10 cm |

## 7. Densité des façades (comptée à l’œil, objets distincts par m²)

| Façade | Tiers bas | Tiers milieu | Tiers haut | Ensemble | Fenêtres |
|---|---|---|---|---|---|
| Boulangerie du kit, 13 m² | 1,2 | 2,7 | 3,1 | 2,3 | aucune |
| Poste du kit, 20 m² | 1,0 | 1,8 | 2,6 | 1,9 | 5 % de la surface, trois formats |
| Porche des Balcons, 19 m² | 1,1 | – | 1,3 | 1,2 | une grande et deux meurtrières |
| Boulangerie V16, 76 m² | 0,3 | 0,3 | 0,3 | 0,3 | 30 % par étage, toutes pareilles |

La densité **monte avec la hauteur** : le pied reste calme (deux ou trois gros objets), le haut accroche la lumière (poutres, store, enseigne, cheminée, feuille de cuivre).

## 8. Composition

| Vue | Premier plan | Plan du joueur | Fond | Monument | Pete | Caméra |
|---|---|---|---|---|---|---|
| Boulangerie | 11 %, muret, pont, feuilles | 46 % | 19 %, L 0,72 | 54 % de la hauteur, à 67 % de la largeur | 47 % | 1,0 m |
| Balcons | 25 %, camion, parapet, conduite | 29 % | 34 %, L 0,60 | aqueduc et soleil, à 64 % | au volant | environ 2,7 m |
| Port-à-Sec | 4 %, barque | 31 % | 17 % | navire, tout le haut gauche | 24 % | 1,7 m |
| Faubourg | 8 %, rochers, herbes | 43 % | 21 %, L 0,76 | 20 % de la hauteur, dans l’arche | 36 % | 1,5 m |

- **Les lignes visent le pied du monument.** Dans la boulangerie, le store, la conduite et le comptoir se rejoignent entre (1107, 514) et (1132, 522) : l’axe de la corolle, sur l’horizon (523). C’est une règle d’urbanisme, à tenir en traçant la rue, pas en plaçant la caméra.
- Le fond est plus clair que le plan du joueur (+0,07 à +0,28) sauf le soir ; son écart entre clairs et sombres est plus faible.
- Deux bords sur quatre au moins sont fermés : feuillage, toit, arche, muret.
- La caméra est basse. À 1,0 m, sous le chapeau, le monument domine ; la caméra à pied du jeu gagnerait à descendre.

## 9. Les quinze traits à obtenir, par ordre d’effet

| | Trait | Seuil vérifiable |
|---|---|---|
| 1 | Un sol en relief : dalles, joints, ornières, sable | matière du tiers bas ≥ 25 (V16 : 2 à 8) |
| 2 | Des ombres claires et sans bleu marine | gardée 0,18 à 0,35 ; C ≤ 0,05 au sol |
| 3 | Des murs à l’ombre réchauffés par le sol | teinte −2 à −15°, froid ≤ 20 % du tiers sombre |
| 4 | Des lignes qui mènent au monument, et un premier plan | premier plan de 5 à 25 % de l’image |
| 5 | Des bâtiments à la taille de Pete | étage de 2,2 à 2,4 m |
| 6 | Des arêtes usées, inégales, éclairées | rayon 20 à 30 % de la petite dimension, L +0,08 |
| 7 | Une ombre de contact sous chaque saillie | L −0,25 au contact, éteinte à 10 cm |
| 8 | Des ouvertures rares, inégales et profondes | 5 à 10 % de la façade, 25 cm d’embrasure |
| 9 | Des objets utiles, plus nombreux en haut | ≥ 1,5 par m² à portée de Pete |
| 10 | Une image de demi-teintes | 55 à 70 % entre L 0,35 et 0,70 |
| 11 | Peu de couleurs vives, toujours les mêmes | ≤ 8 % au-dessus de C 0,14 ; 60 à 75 % de tons chauds |
| 12 | Peu d’éclats d’enduit, grands, épais, bien placés | 1 à 4 par façade, au pied et aux angles |
| 13 | Des lointains sans ombre, roses et violets | gardée > 0,9, L ≥ 0,70 |
| 14 | Le soir, des lampes orangées qui teintent le sol | dalle éclairée ×3, h 49° contre 0° |
| 15 | De la verdure qui pend et qui déborde | 4 à 8 % dans une rue, feuilles jaunes au soleil |

## 10. Refaire les mesures

- `node tools/art/stats.mjs <capture.png> la-corolle-boulangerie [--crop 0.2,0,1,1]` : le tableau du § 4 et le relief, côte à côte. C’est **le contrôle à passer sur chaque capture**.
- `node tools/art/patches.mjs [table.json] [--boxes <dossier>]` : couleurs du § 2. Une table à soi permet de mesurer une capture du jeu.
- `sizes.mjs` (§ 5), `layers.mjs` (§ 8), `blobs.mjs` (éclats, verdure), `crop.mjs` (agrandir sous une grille en pixels).
- Limites : ces chiffres disqualifient une image, ils n’en rendent pas une belle ; du bruit suffit à passer le n° 1. Les zones, les profondeurs et les comptages sont posés à la main.
