# Critique artistique de la V16

Regard extérieur, 28/12/2026. État jugé : commit `902a7f4`, avant tout travail de la V17. 59 captures sur la vraie carte graphique (`bench-results/v16/` et `bench-results/critique-v16/`, hors dépôt), presque toutes à hauteur de joueur, de 8 h à 23 h, dont 9 depuis des positions ordinaires, sans cadrage préparé. Références : `docs/villes-vegetales/`. Échelle : 5-6 correct, 8 très réussi.

## Verdict

**Aucun lieu n’atteint 6 de moyenne.** Les idées sont bonnes (le grand collecteur, le tuyau bleu, le garage à moustache, les paquebots). L’exécution est celle d’une maquette propre : formes justes, surfaces vides.

Le défaut le plus grave n’est pas dans les bâtiments, **c’est le sol**. Il occupe 40 à 60 % de chaque image de jeu et ne contient rien. Mesure du détail fin (écart moyen de luminance avec l’image floutée de 6 px, sur 255) :

| Surface | Illustrations | V16 | Rapport |
|---|---|---|---|
| Sol | 9 à 19 | 0,2 à 0,8 | 12 à 90 fois moins |
| Mur | 12 à 16 | 0,4 (terrasse) à 5 (boulangerie écaillée) | 3 à 35 fois moins |
| Falaise | 14 | 5,8 (surtout des arêtes de blocs) | 2,4 fois moins |

Ce chiffre dit où il manque de la matière. Il ne doit pas devenir un objectif : un bruit uniforme le ferait monter et enlaidirait l’image.

## Notes

| Critère | Rue de l’Horloge | Place du collecteur | Corolle de loin | Balcons | Port-à-Sec | Relais | Garage de Pete | Boulangerie seule |
|---|---|---|---|---|---|---|---|---|
| Silhouette | 6 | 5 | 4 | 5 | 7 | 7 | 8 | 4 |
| Composition | 4 | 2 | 3 | 5 | 4 | 6 | 4 | 3 |
| Architecture | 4 | 3 | 2 | 3 | 4 | 5 | 6 | 4 |
| Matières | 3 | 2 | 2 | 2 | 4 | 4 | 4 | 4 |
| Lumière | 4 | 3 | 3 | 4 | 4 | 5 | 5 | 4 |
| Cohérence | 5 | 5 | 3 | 4 | 5 | 6 | 6 | 5 |
| Personnalité | 5 | 3 | 3 | 4 | 6 | 7 | 8 | 4 |
| Densité maîtrisée | 5 | 2 | 2 | 3 | 4 | 5 | 5 | 3 |
| Vie | 3 | 1 | 1 | 2 | 3 | 4 | 5 | 2 |
| Lisibilité | 6 | 5 | 3 | 6 | 6 | 7 | 7 | 7 |
| De près | 3 | 2 | – | 2 | 3 | 4 | 5 | 3 |
| De loin | 5 | 4 | 3 | 5 | 6 | 5 | 6 | 4 |
| Fidélité | 3 | 2 | 2 | 3 | 3 | 5 | – | 3 |
| **Moyenne** | **4,3** | **3,0** | **2,6** | **3,7** | **4,5** | **5,4** | **5,8** | **3,8** |

Le garage n’a pas d’illustration : je le juge sur l’ambition écrite.

## La Corolle, rue de l’Horloge (référence : `la-corolle-boulangerie.png`)

1. **La chaussée est un aplat beige, rayé de quelques traits noirs.** Les fissures ressemblent à des coups de feutre et se répètent. → Dalles violettes irrégulières de 0,6 à 1,2 m, joints creusés, bords usés, teinte variée dalle par dalle.
2. **La rue est trop large et tout est loin.** 18,2 m de façade à façade (`STREET.front` = 9,1) : rien n’entre au premier plan. L’illustration cadre toujours par un muret, un store ou un arc. → Varier de 8 à 14 m, faire avancer étals, escaliers et arcades, placer un pont à parapet ajouré près de la caméra.
3. **Les creux sont des boîtes orange fluo en plein midi.** Murs ocre éclairés par une lampe orange (`LAMP` dans `material.ts`, allumée à 22 % le jour). L’œil y va avant tout le reste, et n’y trouve rien : pas de profondeur, pas de four. → De jour, pénombre brune et une seule source chaude ; réserver l’orange au feu.
4. **La façade de gauche est un ruban.** Mêmes étages, mêmes fenêtres noires au même pas, mêmes auvents bruns, un seul tuyau tout droit. → Rompre la ligne tous les deux bâtiments (tour, retrait, passage, escalier extérieur), trois tailles de fenêtres et une façade sur quatre presque aveugle.
5. **Un immeuble de la ville lointaine est planté dans la rue.** Il perce le fond d’une arcade d’un bandeau noir et ferme la rue d’un bloc ocre quand on se retourne. Vérifié par lancer de rayon : même immeuble, à 219-225 m du centre, dans la ville lointaine côté rue. → Dans `wedge` (`corolla.ts`), ne pas dessiner la rangée intérieure de l’anneau de 246 m dans le secteur de la rue. Au départ en voiture, un mur aveugle avale aussi un lampadaire : sans doute le même, à confirmer.
6. **Le canal est une rainure de 1,3 m au milieu de la route.** Turquoise opaque, parois noires, bords au cordeau. → Le porter à 3 ou 4 m sur un côté, avec des marches où l’on s’assoit, un fond de pierre visible et des reflets en réseau.
7. **La végétation est du papier découpé.** Lierre en triangles séparés, fleurs en billes roses. → Masses de feuilles qui se chevauchent, avec ombre propre ; un bougainvillier généreux vaut mieux que vingt touffes.
8. **De nuit, les façades sont brûlées et Pete est noir.** À 20 h 30, les murs virent au jaune saturé, tandis que Pete, au premier plan, tombe à environ 10 % de luminosité. → Moitié moins d’intensité, nappes de lumière sous chaque lampe, liseré clair sur Pete.

## La Corolle, placette et place du collecteur

1. **Au pied du monument, le joueur voit un poteau.** Un fût lisse, trois cerceaux ; les corolles sont hors champ et rien n’indique l’échelle. → Pied évasé en racines sur 25 m, contreforts, terrasses à arcades, cascades, et une première corolle basse visible à hauteur d’œil.
2. **La place est vide.** Ni marché, ni habitants ; un pot de fleurs au centre du plan. → Marché sous toiles tendues entre le joueur et le bassin, trois hauteurs de sol, bancs à racines autour de l’eau.
3. **Le ruisseau s’arrête net contre un trottoir**, juste avant le bassin qu’il devrait alimenter. → Le faire descendre du bassin par deux marches d’eau.
4. **À 23 h, les réverbères n’éclairent rien** alors que les fenêtres sont allumées. → Ajouter ces lampes au calcul des lumières de la place.
5. **La placette a les bons ingrédients, posés sans se toucher** : fontaine, bancs, toile, escalier vers le ciel. → Les resserrer d’un tiers, ombre de la toile sur les étals, plantes au pied des murs, une vraie terrasse en haut.

## La Corolle, l’arrivée et la vue aérienne (références : `la-corolle-arrivee.png`, `la-corolle-vue-aerienne.png`)

1. **Le grand collecteur fait une quarantaine de pixels à l’arrivée, délavé par la brume.** La silhouette qui doit donner envie de rouler est invisible. → Le grandir de 2 à 3 fois ou rapprocher le virage ; réduire la brume sur lui seul ; aligner la route dessus.
2. **La ville est un disque plat de barres d’immeubles.** Fenêtres en bandes noires continues : cela se lit « bureaux », pas « pueblo ». → Une colline en terrasses, l’aqueduc en anneau au premier rang, des petites maisons éparses autour, de vrais arbres.
3. **Le trajet n’a pas d’étapes.** Route neuve, glissières claires, désert nu. → Station au toit-feuille, canalisation bleue qui suit la route, châteaux d’eau rouge et blanc, panneau, cactus au premier plan.
4. **Les mesas sont des piles d’assiettes** aux strates régulières. → Éboulis au pied, failles verticales, deux ou trois profils franchement différents.

## Les Balcons (référence : `les-balcons-arrivee.png`)

1. **Les falaises sont des murs de briques géantes.** Blocs rectangulaires, teinte au hasard par bloc : le défaut le plus visible du lieu. → Roche sculptée continue : grandes masses arrondies, fissures, strates peintes qui traversent les masses, teinte liée à la hauteur.
2. **On ne sent pas le vide.** Corniche large et plate, parapet uniforme ; le gouffre ne se voit jamais à pied. → Route de 7 m qui ondule, parapet bas et cassé, passerelles, trous dans le sol, nacelle et cordes devant la caméra.
3. **La ville est posée contre la falaise, pas dedans.** Dans la paroi d’en face, cinq petits igloos blancs flottent. → Habitations creusées en grappes, reliées par des escaliers taillés, un moulin, du feuillage, des lumières la nuit.
4. **L’aqueduc et le pont habité sont dans le bon axe mais sans matière**, et la chute d’eau est un ruban bleu rigide. → Piles élancées qui s’affinent, pierres de voûte, maisons à toits de cuivre, cascade avec écume et brume.
5. **La teinte des ombres écrase tout en fin de journée** : la route devient un seul bleu nuit. → Ombres plus claires et plus variées, taches de soleil entre les bâtiments.
6. **Le jardin du bas est cassé.** La vue prévue place la caméra au ras de l’eau et Pete n’est pas visible ; les plantes sont des boules à facettes, les cultures des rectangles rayés. → Déplacer l’arrivée sur la rive et refaire ces trois éléments.

## Port-à-Sec (référence : `port-a-sec-soir.png`)

1. **Le navire repose sur des poteaux de béton qui semblent flotter.** Pas d’ombre de contact, pas d’enfoncement dans le sel. → Chevalets de bois et d’acier en croix, sel accumulé au pied, coque portée par des berceaux.
2. **La rue principale est celle de La Corolle avec un plancher.** Même tuyau, mêmes stores, mêmes maisons crépies. Sans les grues, on ne sait plus où l’on est. → Façades faites de tôles, cabines, morceaux de coque ; crépi seulement en appoint ; la grande coque visible au-dessus de la rue.
3. **Le sel est un aplat blanc à midi, violet le soir.** → Croûtes en polygones, bourrelets, congères contre les objets, petites barques échouées, lignes de l’ancienne mer.
4. **Le soir est monochrome violet.** L’illustration tient par l’opposition d’un ciel froid et de lampes chaudes. À 19 h 20, les arcades sont encore éteintes. → Allumer dès 18 h 30, sol qui renvoie un peu d’or, violet limité au ciel et aux ombres.
5. **Le marché sous la coque est désert et noir** : cageots vides, toiles sans lampes, un habitant. → Guirlandes, treuil manœuvré par un personnage, six étals garnis.
6. **La coque manque d’échelle.** → Tôles rivetées, ancre et chaîne, balcons habités accrochés au flanc, rampe qui y entre.

## Le relais (référence : `relais.png`)

C’est le lieu le plus proche de son illustration : le toit-feuille, l’épi et l’avant/après fonctionnent.

1. **Il est posé sur une plage vide** : horizon plat, route floue sans bord. → Butte ou rochers derrière, sol tassé et taché autour des pompes, ornières.
2. **La réhabilitation change des accessoires, pas l’ambiance.** De jour, le sol reste presque aussi sec. → Terre humide sombre, herbe en nappes le long du canal, trois habitants au travail.
3. **L’eau coule en rubans blancs et bleus, sans profondeur**, dans un canal en boudin lisse. → Margelle en pierres, fond visible, écume aux seuls obstacles.
4. **La ville à l’horizon est un tas de cubes.** → Une silhouette peinte à trois plans suffirait.

## Le garage de Pete

Le seul bâtiment dont on se souvient. À garder comme étalon de personnalité.

1. **Il est seul dans un désert nu.** → Dix objets qui racontent Pete (carcasse, fil à linge, siège de voiture), traces de pneus, un arbre, une petite butte.
2. **L’intérieur est brun, orange et sombre à toute heure** ; la carte est illisible à midi et la caméra la coupe en deux. → Lumière du jour par la porte et la verrière, murs plus clairs, lampe sur la carte, caméra reculée.
3. **L’usure est une tache floue identique** sur le bois, le métal, le tapis et le carrelage. → Une usure par matière : fibres, éclats, trame.
4. **La nuit, un projecteur blanchit le sol et la façade.** → Trois sources faibles et chaudes : enseigne, porte, fenêtre.

À conserver : la lumière de la verrière au sol sous le pont élévateur, la plus belle du projet.

## La boulangerie (référence : `kit-boulangerie-etapes.png`)

1. **On voit un immeuble de trois étages avec un trou.** → Deux niveaux au plus, murs épais qui s’évasent vers le bas, cheminée-four qui dépasse, porte à côté du comptoir.
2. **Le crépi écaillé est une découpe à plat.** → Épaisseur de 2 à 4 cm au bord de l’éclat, briques dessous, surtout aux angles et au pied.
3. **Le four est un arc orange uni.** → Voûte de briques, braises, pains posés sur le comptoir, boulanger dedans et non devant.
4. **Les angles sont tous le même quart de rond.** → Arêtes irrégulières, corniche bosselée, linteaux de bois débordants.

## Défauts communs

- **Le véhicule casse l’univers.** Le pick-up bleu moderne, logo de marque réelle au centre de l’image, est le contraire du vieux camion cabossé des illustrations. Le relais en possède déjà une ébauche.
- **Pete est plus pauvre que sur les images** : vu de dos, donc presque toujours, son poncho n’a pas le chevron jaune, et son chapeau est orange clair au lieu de cuir brun.
- **Les habitants sont des clones immobiles.** Six modèles ; deux boulangers identiques dans le même plan à Port-à-Sec ; certains présentent leur pain à personne.
- **Les couleurs sont saturées par aplats** (orange, turquoise, bleu) au lieu de varier dans la matière.

## Les dix changements au meilleur rendement

Ordre : gain visible pour le joueur, rapporté au travail. L’effort est une estimation relative, pas une durée.

| # | Changement | Lieux gagnants | Effort |
|---|---|---|---|
| 1 | Sols en relief : dalles, pavés, planches, sel, terre, avec joints creux et teinte par élément | tous | moyen |
| 2 | Lampes réglées par heure : fin de l’orange de jour, façades de nuit moitié moins fortes, allumage dès 18 h 30, liseré sur Pete | tous | petit |
| 3 | Retirer l’immeuble parasite de la rue de l’Horloge et réparer l’arrivée au jardin des Balcons | Corolle, Balcons | petit |
| 4 | Crépi, bois et métal avec relief ; éclats épais montrant la brique, placés aux angles et aux pieds | tous | moyen |
| 5 | Vieux camion bleu cabossé à la place du pick-up de marque, chevron jaune au dos du poncho, chapeau brun | toutes les images de jeu | moyen |
| 6 | Premier plan systématique : muret ajouré, store, étal, branche ou corde tous les 15 m du parcours | Corolle, Balcons, Port | petit |
| 7 | Rapprocher les façades et casser leur ligne : largeur de 8 à 14 m, passages, escaliers, hauteurs variées | Corolle, Port | gros |
| 8 | Falaises et mesas sculptées à la place des blocs | Balcons, tous les horizons | gros |
| 9 | Collecteur agrandi, pied en racines et terrasses, ville en colline derrière son aqueduc | Corolle | gros |
| 10 | Scènes de deux ou trois habitants qui font quelque chose ensemble, à la place des figurants isolés | tous | moyen |

Les numéros 2, 3 et 6 devraient passer en premier : peu de travail, et ils changent chaque capture. Le numéro 1 est le seul qui, à lui seul, ferait sortir l’image de la démonstration technique. **Ne pas construire de nouvelles rues avant que cent mètres de la rue de l’Horloge tiennent la comparaison avec l’illustration**, de midi à la nuit, dans les deux sens de marche.
