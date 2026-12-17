# Raptor Drive · 32 fiches de modélisation pour Blender

Ce document couvre tous les types de `SITE_NAMES` dans `src/atlas.ts` et leurs composants dans `src/sites.ts`. Il accompagne la création des modèles. Les recettes de placement, les collisions et les surfaces de conduite restent dans le jeu.

**Pour lancer une commande**, joins ce fichier à Claude et remplace `fuel` par l’identifiant choisi dans l’index. Avec accès au dépôt, Claude peut lire les fichiers cités. Sans accès, joins si possible les modèles de référence ou quelques captures du jeu. Demande-lui de suivre les cotes des fiches et de signaler les vérifications impossibles. Pour un travail par extraits, donne-lui le socle commun, la ligne de budget, les modules concernés, la fiche et la recette de contrôle.

> Dans Blender, réalise le site `fuel` de Raptor Drive en suivant BRIEFS-BLENDER.md. Lis sa fiche, la direction artistique, les modules partagés et sa ligne de budget. Reprends les cotes locales du prototype dans src/sites.ts. Crée les pièces réutilisables et une collection de démonstration qui reproduit la graine de référence. Livre la source éditable, les GLB optimisés et le bilan de contrôle. Si tu ne peux pas piloter Blender, écris un script Python bpy autonome qui construit, exporte et vérifie ces fichiers. Indique les contrôles réellement exécutés. Limite tes modifications aux ressources de ce site et de ses modules.

Pour fixer le style avant de produire toute la série, commence par **wreck**, **fuel**, **bridge**, **broken** et **oasis**. Ces cinq essais couvrent bâtiments, mécanique, chaussée praticable, signalétique, végétation et raccord avec l’eau.

## Index et budgets par site

Les colonnes **T / M actuels** et **Col.** décrivent **un exemple du jeu actuel**, obtenu avec `new World(seed).atlas.district(i,j).sites` puis `buildSite`. Les valeurs changent avec les variantes. `T / M` compte les triangles visuels indexés et les objets Mesh visibles de près, avant filtrage caméra, ombres et rétroviseurs. `Col.` compte les triangles de la collision existante. Les coordonnées mondiales X et Z sont arrondies au mètre. Utilise `?seed=1&hour=15` en remplaçant la valeur de la graine. Les exemples sont dans le district (0, 0), sauf `interchange` dans (0, 1).

Les colonnes **Proche / Moyen / Loin** sont des **plafonds de production proposés** en triangles visibles pour le site entier, avec toutes ses répétitions possibles. **Appels** fixe une cible maximale d’appels de dessin par vue pour ces trois niveaux, après regroupement. Compte l’eau, les deux faces des enseignes, les accessoires et les mobiles dans ces totaux. Ne compte chaque niveau qu’une fois, puisqu’un seul doit être visible. Les chiffres visent un PC moyen et restent à valider sur matériel réel.

| Fiche | Objet | Graine | X, Z | T / M actuels | Col. | Proche | Moyen | Loin | Appels P/M/L |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [01 fuel](#01-fuel) | Station-service | 1 | 37, 132 | 916 / 4 | 204 | 12 000 | 3 500 | 600 | 4/2/1 |
| [02 wreck](#02-wreck) | Épave de camion | 0 | -12, 253 | 300 / 2 | 36 | 4 500 | 1 200 | 200 | 2/1/1 |
| [03 motel](#03-motel) | Motel de bord de route | 3 | 37, 218 | 1 576 / 4 | 216 | 15 000 | 4 200 | 700 | 4/2/1 |
| [04 checkpoint](#04-checkpoint) | Poste de contrôle | 0 | 37, 188 | 892 / 4 | 216 | 11 500 | 3 000 | 550 | 4/2/1 |
| [05 rest](#05-rest) | Aire de repos | 2 | 37, 152 | 1 072 / 4 | 192 | 12 500 | 3 300 | 550 | 4/2/1 |
| [06 sign](#06-sign) | Borne de limitation | 0 | -8, 120 | 52 / 4 | 24 | 320 | 100 | 36 | 1/1/1 |
| [07 billboard](#07-billboard) | Panneau publicitaire | 0 | 15, 328 | 52 / 4 | 24 | 1 500 | 420 | 80 | 2/1/1 |
| [08 power](#08-power) | Ligne électrique | 0 | -19, 374 | 120 / 2 | 48 | 1 900 | 520 | 100 | 2/1/1 |
| [09 barrier](#09-barrier) | Glissière en béton | 0 | 50, 1728 | 48 / 2 | 12 | 480 | 150 | 36 | 1/1/1 |
| [10 village](#10-village) | Village fantôme | 4 | -165, 560 | 3 312 / 2 | 504 | 16 000 | 4 800 | 900 | 3/2/1 |
| [11 base](#11-base) | Base militaire désertée | 5 | 1554, 928 | 3 336 / 2 | 600 | 22 000 | 5 600 | 1 000 | 3/2/1 |
| [12 mine](#12-mine) | Carrière à ciel ouvert | 31 | 202, 640 | 72 / 2 | 60 | 6 500 | 1 800 | 400 | 3/2/1 |
| [13 refinery](#13-refinery) | Raffinerie | 12 | 1449, 928 | 1 584 / 2 | 1 008 | 17 000 | 4 600 | 900 | 3/2/1 |
| [14 pump](#14-pump) | Champ pétrolier | 2 | -170, 560 | 768 / 2 | 672 | 15 500 | 3 900 | 750 | 3/2/1 |
| [15 solar](#15-solar) | Centrale solaire | 0 | 94, 656 | 3 168 / 2 | 576 | 10 800 | 3 000 | 650 | 2/1/1 |
| [16 wind](#16-wind) | Parc éolien | 18 | 202, 640 | 1 056 / 9 | 480 | 16 200 | 4 500 | 900 | 3/2/2 |
| [17 airfield](#17-airfield) | Aérodrome abandonné | 0 | 1569, 928 | 708 / 2 | 192 | 18 000 | 5 000 | 950 | 4/2/1 |
| [18 boneyard](#18-boneyard) | Cimetière d’avions | 9 | 1567, 928 | 1 368 / 2 | 432 | 21 600 | 5 400 | 1 050 | 3/2/1 |
| [19 dam](#19-dam) | Barrage à sec | 7 | -191, 624 | 216 / 2 | 204 | 12 500 | 3 600 | 650 | 3/2/1 |
| [20 observatory](#20-observatory) | Observatoire | 16 | 77, 688 | 420 / 2 | 264 | 8 500 | 2 400 | 450 | 3/2/1 |
| [21 port](#21-port) | Port échoué | 20 | 238, 560 | 384 / 2 | 360 | 18 000 | 4 800 | 900 | 3/2/1 |
| [22 oasis](#22-oasis) | Oasis et palmiers | 3 | 194, 608 | 5 052 / 2 | 912 | 19 000 | 5 000 | 1 000 | 3/3/2 |
| [23 race](#23-race) | Portique de l’anneau d’essai | 41 | 272, 704 | 288 / 2 | 84 | 5 500 | 1 600 | 300 | 2/2/1 |
| [24 jumps](#24-jumps) | Balises du terrain de motocross | 1 | -155, 560 | 48 / 1 | 48 | 1 500 | 400 | 80 | 1/1/1 |
| [25 canal](#25-canal) | Passerelles du canal de décharge | 15 | 102, 624 | 72 / 1 | 72 | 4 600 | 1 300 | 260 | 2/1/1 |
| [26 bridge](#26-bridge) | Viaduc intact | 1 | 80, 1344 | 312 / 2 | 120 | 9 000 | 2 600 | 500 | 3/2/1 |
| [27 broken](#27-broken) | Pont effondré et tremplins | 0 | -68, 1360 | 704 / 6 | 192 | 11 000 | 3 000 | 650 | 4/2/1 |
| [28 tunnel](#28-tunnel) | Tunnel routier | 16 | 0, 1280 | 660 / 2 | 36 | 10 500 | 3 000 | 600 | 3/2/1 |
| [29 pipe](#29-pipe) | Oléoduc aérien | 5 | 71, 1168 | 744 / 2 | 120 | 6 200 | 1 700 | 340 | 2/1/1 |
| [30 rail](#30-rail) | Passage à niveau et train de fret | 4 | 40, 1184 | 2 028 / 2 | 264 | 19 000 | 5 200 | 1 000 | 4/2/1 |
| [31 aqueduct](#31-aqueduct) | Aqueduc à sec | 6 | -15, 1264 | 108 / 1 | 108 | 7 600 | 2 000 | 400 | 2/1/1 |
| [32 interchange](#32-interchange) | Échangeur et rampes d’accès | 9 | -48, 2560 | 108 / 1 | 108 | 11 000 | 3 000 | 600 | 3/2/1 |

## Socle commun à donner à Claude

### Direction artistique

Construis un **désert contemporain abandonné depuis une ou deux décennies**. Le Ranger bleu détaillé reste le point focal. Les constructions doivent paraître crédibles au bord d’une route à 100 km/h et supporter un arrêt à quelques mètres. Travaille des masses lisibles de loin, des assemblages fonctionnels à mi-distance et des surfaces tactiles de près.

1. Ouvre `public/models/ranger.glb` pour l’échelle et `public/models/props.glb` pour comparer pneus, bidons, bois sec, pierres et feuillages Poly Haven. Garde ces références dans une collection exclue de l’export. Compare aussi la cabine à 1,475 m du sol, champ vertical de 60°, et la caméra extérieure derrière le pick-up.
2. Cherche les longues ombres portées d’un auvent, l’épaisseur d’une ouverture, le vide sous un châssis. Modélise ce qui se découpe sur le ciel ou fait comprendre le passage. Réserve les soudures, boulons, grilles fines, petits joints et fissures aux textures. Évite les cubes bruts, les arêtes uniformément arrondies et les contours de dessin animé.
3. Donne à chaque objet une cause d’usure précise. Le soleil décolore le dessus, le sable dépolit les faces exposées, la rouille part des fixations et suit la gravité. Accumule la poussière dans un pli, au pied d’un mur, sous une poignée. Laisse des surfaces calmes. Une pièce manquante ou réparée suffit souvent à raconter l’abandon.
4. Adapte la poussière aux six ambiances sans dupliquer les modèles. Poussière claire au Sahara, beige grisé au Mojave, oxyde rouge dans l’Outback, gris minéral et sel en Atacama, sable cuivré au Namib, terre rouge en Arizona. Fournis un masque de poussière par sommets ou dans un canal documenté. Prévois le choix de la teinte lors de l’intégration. Ne peins ni l’heure du jour ni la couleur du brouillard dans l’albédo.
5. Les enseignes ont des lettres industrielles simples, larges et lisibles dans les deux sens. Respecte les mots du jeu. Utilise des marques fictives, des pictogrammes sobres et des numéros de maintenance. Sur les grandes façades, limite les accents colorés à environ un cinquième de la surface. Réserve le contraste maximal aux bords de passage, aux signaux et aux ruptures de chaussée.

**Nuancier de départ**, dérivé des couleurs sRGB de `src/sites.ts`. Ajuste la valeur sous le rendu ACES du jeu. La rugosité indiquée est une cible visuelle.

| Matière | Teinte sRGB | Traitement |
|---|---|---|
| Béton / enduit | `#B6A595` / `#EAD8B2` | Rugosité 0,75–0,95. Granulat visible uniquement sur une cassure, traces de coffrage espacées. |
| Acier peint / rouille | `#493D37` / `#94472D` | Peinture et oxydation non métalliques. Métal à nu ponctuel, rugosité 0,4–0,65. |
| Bitume / vitrage | `#514F50` / `#29414A` | Bitume mat raccordé à la route. Vitrage opaque, plus sombre sous la casquette, reflet discret. |
| Repères | `#B94024` / `#E9A33A` | Rouge passé et jaune de sécurité. Peinture écaillée par plaques, graphisme toujours lisible. |
| Variations | `#437A80` / `#64684B` | Bleu pétrole et olive poussiéreux. Limiter les couleurs saturées qui concurrencent le pick-up. |

### Repères, fichiers et intégration

- Toutes les cotes sont en **mètres dans le repère du jeu**. X est transversal, Y vertical, +Z vers l’avant du camion au départ. Pour les dimensions à trois nombres, lis largeur X × hauteur Y × longueur Z. Les paires (X, Z) situent les pièces au sol, les triplets (X, Y, Z) incluent la hauteur. Dans les coordonnées entre parenthèses, la virgule sépare les axes et le point indique les décimales. Pour l’export glTF standard +Y haut, utilise dans Blender (X, −Z, Y) pour un point du jeu (X, Y, Z). Vérifie sur un repère asymétrique après réimport.
- Travaille à l’échelle 1. Origine du site sur le terrain local (0, 0, 0). Le jeu place déjà cette origine à `site.x, site.y, site.z`. Pour l’observatoire, il ajoute aussi 28 m. Garde les décalages négatifs de la carrière. Le rayon du site dans l’atlas sert au terrain et au chargement. Dimensionne chaque module avec ses propres cotes.
- Crée une source `assets/sites/<kind>/<kind>.blend` avec collections `SOURCE`, `REF`, `PREVIEW`, `EXPORT`. Conserve les modificateurs éditables dans SOURCE. Utilise des duplications liées pour les modules. Dans EXPORT, applique l’échelle et les transformations nécessaires sur des copies, préserve les pivots mobiles, supprime les faces internes invisibles et triangule avant le contrôle des normales.
- Fournis sous `assets/sites/<kind>/export/` les GLB de travail `<kind>_near.glb`, `<kind>_mid.glb`, `<kind>_far.glb`. Pour un site variable, exporte un exemplaire de chaque module et de chaque variante par niveau, nommé `<kind>__<module>__<variante>__<niveau>`. Place les modules à leur origine propre et fournis les transformations de la scène témoin dans un manifeste JSON. Pour un ouvrage fixe, exporte l’assemblage au pivot du site. Exclus les références, les lumières, les caméras, les guides et toute copie de démonstration.
- Préserve la variante issue de `site.seed`. Sépare les parties teintables, les emplacements facultatifs et les points d’attache par noms ou masques. Un changement de couleur ne justifie aucune copie de géométrie. Pour les animations, conserve un parent immobile et un enfant nommé avec son axe local, sans armature. Garde le même pivot entre les trois niveaux.
- **État du moteur.** Les sites sont actuellement assemblés par `buildSite` dans `src/sites.ts`, avec un lot principal, un lot de détails et des exceptions pour textes, eau et rotors. Le détail se cache à une distance de parcelle de `320 + site.radius`. Les GLB de sites, les trois niveaux proposés et le manifeste nécessiteront une intégration dans le jeu. `tools/build-props.mjs` traite les accessoires Poly Haven. Conserve intacts les modèles existants, les scripts de jeu et leurs répertoires de sortie.
- **Collision.** Superpose les volumes actuels de `block` et `tank` comme guides filaires dans REF. Les pièces `line` sont décoratives. En première intégration, conserve la collision Rapier générée par `solid`. Si une correction est indispensable, livre séparément `<kind>_col.glb`, sans matériau, avec surfaces simples et sans dépasser le nombre de triangles du prototype équivalent. Précise le motif et les coordonnées. Un volume convexe global boucherait les tunnels, viaducs et hangars.
- Laisse au terrain la route, les pistes, les dunes, les talus, les cratères, le lit des canaux et les bosses de motocross. Le maillage du terrain est échantillonné tous les 2 m. Enfonce de 10 à 30 cm les fondations non roulantes lorsque le sol varie. Sur les surfaces roulantes rapportées, vise un écart visuel au collider inférieur à 2 cm. Respecte les hauteurs de `Terrain.deck()`. Reproduis les irrégularités du bitume par la matière. Garde la trajectoire, les rampes et les ruptures d’origine.

### Optimisation du rendu

- Fais porter la qualité par la silhouette et les normales. Pour les arêtes exposées, teste un chanfrein de 5 à 20 mm sur la tôle épaisse, de 2 à 5 cm sur le béton, un segment sur le modèle de jeu. Réserve les subdivisions et les microdétails au modèle de cuisson. Vérifie les normales pondérées et les coutures UV sous lumière rasante.
- Vise **un matériau opaque partagé** par assemblage statique. Un second matériau se justifie pour feuillage découpé, eau ou graphisme particulier. Rassemble les pièces fixes d’un même matériau par zone. Réutilise les mêmes données de maillage pour les répétitions. Pour l’intégration, prévois `InstancedMesh` pour les séries et les rotors. Des duplications liées dans Blender ne garantissent pas le regroupement des appels dans Three.js.
- Utilise un atlas de 512² pour les petits accessoires, 1024² pour la plupart des familles. Réserve 2048² à une planche de matériaux partagée entre plusieurs grands ouvrages. Une texture RGBA8 de 1024² avec mipmaps occupe environ 5,3 Mio en mémoire, une 2048² environ 21,3 Mio. Vise au plus 16 Mio de textures propres à un site proche. Compte séparément les atlas mutualisés et vérifie qu’ils seront chargés une seule fois.
- Base Color en sRGB, normales tangentes et données en espace linéaire, rugosité et métal dans les canaux G et B, occlusion en R si elle est utilisée. Fais une cuisson légère de l’occlusion de contact. Réserve les cartes de normales aux détails visibles de près. Évite de coder la même salissure dans le matériau et dans le shader procédural actuel. Garde les coordonnées UV et documente les masques de teinte destinés au moteur.
- Les matériaux de sites actuels utilisent Lambert, des couleurs par sommet et `linkSky`. Pour la prévisualisation GLB, reste sur un Principled BSDF simple compatible glTF. Cuis les nœuds procéduraux. Fournis un rendu lointain lisible avec albédo seul. Utilise de préférence des surfaces opaques, une découpe alpha pour les palmes si nécessaire, sans empilement de transparences. Aucune lumière temps réel, sonde, réflexion planaire ou simulation supplémentaire par objet.
- Conserve le cœur des silhouettes et les ouvertures à chaque niveau. Comme point de départ pour les essais, affiche le niveau proche jusqu’à 60 m, moyen jusqu’à 250 m puis lointain jusqu’à la brume. Mesure la distance à la partie visible la plus proche. Découpe les très longs ouvrages en sections si le changement global est visible. Au loin, supprime câbles fins, reliefs de tôle et ombres des petites pièces. Les seuils restent à régler dans Three.js.
- Exporte en glTF 2.0 binaire avec UV, normales et couleurs utiles, sans compression exigeant un décodeur absent du projet. Cible 250 Kio de géométrie par petit objet et 2 Mio par grand site pour les trois niveaux réunis, textures exclues. Mesure les octets et les triangles après export. Une face quadrangulaire vaut généralement deux triangles.

### Modules partagés à fabriquer une fois

Les enveloppes ci-dessous sont incluses dans les budgets des fiches. Réduis le coût d’une variante répétée lorsque le total du site l’exige.

| Module | Consigne de fabrication | Cible proche par pièce |
|---|---|---:|
| `shed` | Fais une travée de façade de 3,6 m, porte haute de 2,5 m, baie de 1,72 × 1,36 m, encadrement creux, soubassement et retour de toiture. Prépare baie intacte, condamnée par une planche, et aveugle. Assemble les longueurs par travées, garde des angles droits. | 750 triangles par petit bâtiment répété |
| `tower` | Fût de 4 × 4 m, coursive à Y 14, cabine vitrée de 7 × 7 m entre Y 14,5 et 17,5, toit de 8,4 m de côté, antenne culminant vers 22,5 m. Fais des montants en retrait et une échelle plaquée. Garde fût, cabine et toit au loin. | 1 800 |
| `apron` | Dalle de stationnement 24 × 36 m, dessus à Y 0,035. Reproduis les places tous les 4 m en texture et le joint de reprise dans le béton. Garde le pourtour franchissable. | 120 |
| `canopy` | Auvent 15 × 23 m, sous-face à Y 5,36, sommet vers 6,29. Habille les trois poteaux de section 0,45 m. Modélise le bandeau, deux retours et les poutres visibles depuis le siège. | 1 400 |
| `sign` | Mât carré de 0,32 m, caisson profond de 0,38 m, hauteur de face égale à 31 % de la largeur. Prépare deux faces UV indépendantes, une bordure crème et une bande de texte remplaçable. Lettrage dans l’atlas ou emplacement pour le canevas existant, une seule méthode à l’écran. | 350 |
| `tank` | Sépare pied, virole et couvercle. Fais varier le nombre d’anneaux avec la hauteur. Réserve colliers, trappe, évent et traces de débordement à la zone visible. Utilise 12 à 24 côtés de près selon le diamètre, 6 à 10 au loin. | 450 |
| `pier` | Décline une pile à semelle, joint de coffrage et tête d’appui. Place les éclats sur les angles hors trajectoire. Adapte les sections à chaque pont en conservant les vides. | 180 |
| `wreck` | Réutilise la fiche 02. Pour les parkings à cinq véhicules, emploie la version simplifiée pour les épaves secondaires et varie portes, tôles et teintes. | 1 600 en série |

## Fiches à commander

### 01 fuel

**Station-service** · Graine 1 · 12 000 / 3 500 / 600 triangles · 4/2/1 appels

Construis une station de nationale des années 1970, reconnaissable à son grand toit blanc cassé à bande rouge ou bleu pétrole. Donne au bandeau un coin plié et laisse la trace claire d’une ancienne enseigne. Sous le toit, travaille la profondeur des poutres et les caissons de luminaires éteints.

- Place `apron` en (−8, 0), boutique `shed` de 10 × 23 m et haute de 4 m en (10, 0), `canopy` en (−9, 0). Place les poteaux à Z −8, 0 et 8. Devant chacun, à Z +1 relatif, dessine une pompe de 0,84 × 1 m et haute de 1,8 m, chiffres ternis, pistolet rangé, flexible avec une boucle qui retombe contre la pompe.
- Ajoute `GAS` sur un caisson large de 8 m centré en (−21, 8.5, −16) et l’épave en (0, −13). Conserve les deux passages de chaque côté des pompes.
- **Contrôle** — depuis la cabine, on distingue pompes et poteaux. À 250 m, toit et enseigne suffisent. Regroupe les trois pompes dans le même lot.

### 02 wreck

**Épave de camion** · Graine 0 · 4 500 / 1 200 / 200 triangles · 2/1/1 appels

Modélise un petit camion utilitaire abandonné, cabine avancée vers +Z, benne courte. Place le pivot au centre de son empreinte au sol. Respecte le châssis de 2,5 × 6,4 m, les essieux à Z ±2 et le toit vers Y 2,65. Donne-lui une légère assiette affaissée.

- Creuse les passages de roues. Fais des pneus de 1,1 m de diamètre à flanc écrasé, jantes à moyeu distinct, calandre ajourée suggérée en texture, un phare vide et une aile enfoncée. Prévois une variante avec porte manquante et intérieur sombre très simple.
- Distingue oxydation des tôles, caoutchouc mat et peinture qui subsiste sous les rebords. Garde le gabarit proche des trois volumes de collision existants.
- **Contrôle** — le véhicule se reconnaît de face et de profil sans logo. Livre aussi une version de parking à 1 600 triangles maximum. Au loin, réunis roues, caisse et cabine.

### 03 motel

**Motel de bord de route** · Graine 3 · 15 000 / 4 200 / 700 triangles · 4/2/1 appels

Compose une longue barre de chambres de plain-pied crème, répétitive, avec une seule rupture forte, par exemple une travée noircie par un ancien incendie. Travaille la galerie par le rythme des portes et de courtes casquettes. Utilise des numéros peints et des climatiseurs de fenêtre en bas-relief.

- Centre le bâtiment de 10 × 41 m et haut de 4,8 m en (10, 0). Oriente la façade principale vers −X. Dispose `apron` en (−8, 0), `MOTEL` de 8 m en (−21, 8.5, −16), cuve Ø 3,5 m de hauteur 11 m centrée à Y 5 en (19, 0).
- Une épave reste en (0, −13). Réserve les quatre places facultatives à X −11, Z −12, −4, 4, 12. Prévois des vitres opaques et des portes fermées contre les volumes solides.
- **Contrôle** — les occultations changent sans déplacer les baies. À moyenne distance, passe les climatiseurs et les numéros dans l’atlas.

### 04 checkpoint

**Poste de contrôle** · Graine 0 · 11 500 / 3 000 / 550 triangles · 4/2/1 appels

Transforme l’auvent de la station en poste de contrôle déserté. Utilise un bandeau de sécurité, des numéros de voie, un poste vitré dans la façade, des caméras hors service et des traces d’anciennes fixations sur les poteaux.

- Reprends `apron` (−8, 0), `canopy` (−9, 0) et ses trois poteaux à Z −8, 0, 8. Pose le bureau de 10 × 23 m et haut de 4 m en (10, 0), la tour en (3, 19), l’épave en (0, −13) et le panneau `STOP` de 8 m en (−21, 8.5, −16).
- Garde les voies libres, sans pompes ni barrière abaissée. Peins les zébras au sol dans la texture du parking.
- **Contrôle** — la tour sert de repère de loin, le passage reste évident depuis les deux approches.

### 05 rest

**Aire de repos** · Graine 2 · 12 500 / 3 300 / 550 triangles · 4/2/1 appels

Conçois une halte routière utilitaire. Donne au bâtiment un porche peu profond, des portes métalliques ventilées, des pictogrammes de sanitaires et un distributeur vide encastré. Concentre la poussière au pied des portes et sous la cuve.

- Réutilise les positions de parking, de cuve et d’épaves du motel. Limite le bâtiment à 10 × 23 m et 4 m de haut en (10, 0). Place `PARK` de 8 m en (−21, 8.5, −16). Laisse le ciel ouvert au-dessus du parking.
- **Contrôle** — utilise les cinq épaves de parking simplifiées pour tenir le budget maximal. Le parking reste lisible par ses bandes et sa silhouette, même vide.

### 06 sign

**Borne de limitation** · Graine 0 · 320 / 100 / 36 triangles · 1/1/1 appels

Réalise le petit panneau `80` avec le module `sign`. Sa face rouge mesure 2,1 m de large, centrée à Y 2,3. Donne un léger pli au bord supérieur, deux brides au dos et une base galvanisée blanchie par le sable.

- Intègre les chiffres crème dans les UV avec une marge de lisibilité, sans lettres modélisées. Vérifie le sens de lecture des deux côtés. Conserve le mât vertical à l’origine et l’encombrement de la face.
- **Contrôle** — le nombre reste lisible en mouvement à 25 m. Réduis le modèle lointain au poteau et au caisson.

### 07 billboard

**Panneau publicitaire** · Graine 0 · 1 500 / 420 / 80 triangles · 2/1/1 appels

Crée un grand caisson de 13 m de large, centre à Y 9, sur le mât central du prototype. Donne de la profondeur au dos par deux lisses et des raidisseurs. Abîme un angle de tôle et une bande de papier déchiré.

- Dessine deux affiches du même format, `MIRAGE` et `LAST GAS`. Pour la première, soleil délavé et horizon géométrique. Pour la seconde, flèche et pompe stylisée. Réserve une zone propre autour des mots.
- **Contrôle** — même géométrie pour les deux campagnes. Conserve les silhouettes de la face et du mât au loin. Les raidisseurs disparaissent avant de scintiller.

### 08 power

**Ligne électrique** · Graine 0 · 1 900 / 520 / 100 triangles · 2/1/1 appels

Modélise une paire de poteaux d’acier sur platines, traverses rouillées, trois isolateurs de porcelaine par tête. Place les pieds en (0, ±15), les sommets vers Y 10,5 et les traverses de 4 m à Y 10.

- Fais trois câbles de 30 m à X −1,6, 0 et 1,6. Donne une flèche d’environ 1,3 m au milieu. Utilise une courbe convertie en tube triangulaire avec peu de segments. Ancre chaque bout sur son isolateur.
- **Contrôle** — les fils restent au-dessus du véhicule et hors collision. Efface-les au loin et conserve le profil en T.

### 09 barrier

**Glissière en béton** · Graine 0 · 480 / 150 / 36 triangles · 1/1/1 appels

Fais une glissière transportable de 6 m suivant Z, largeur maximale 0,75 m, hauteur totale 1,15 m, centre à Y 0,39. Taille la section en trapèze avec un pied saillant, une gorge de coffrage et deux logements de levage.

- Peins trois repères jaunes obliques à Z −2, 0 et 2, ajoute une longue rayure de carrosserie et un éclat sur une extrémité. Prépare deux états d’usure avec le même contour.
- **Contrôle** — aucune ferraille saillante côté voie. Le contour suit le volume de contact et les extrémités se raccordent.

### 10 village

**Village fantôme** · Graine 4 · 16 000 / 4 800 / 900 triangles · 3/2/1 appels

Prépare trois variantes du module `shed` formant un village bas en enduit minéral, avec toit plat à acrotère, appentis en tôle ou façade commerciale murée. Fais lire l’abandon avec un morceau d’enduit disparu, une porte replâtrée et l’ombre d’une ancienne inscription.

- Prévois jusqu’à seize maisons. La grille est espacée de 26 m, X et Z aux indices −2, −1, 1, 2. Le jeu décale X de 0 à 6 m et omet des lots. Largeurs de 9 à 17 m, profondeur 15 m, hauteur de 4 à 7 m. Adapte les travées sans étirer les portes.
- Place l’épave en (13, 14). Préserve les deux rues centrales et les espaces entre bâtiments. Maintiens les rez-de-chaussée fermés.
- **Contrôle** — teste les seize maisons, lisibles comme une seule localité à 400 m. Fusionne les parties statiques par matériau pour la scène témoin.

### 11 base

**Base militaire désertée** · Graine 5 · 22 000 / 5 600 / 1 000 triangles · 3/2/1 appels

Décline la grille du village en casernements verts délavés. Donne une logique militaire aux façades avec portes de garage, lanterneaux courts, baies hautes et grands numéros au pochoir. Décline une baraque et un atelier de maintenance aux mêmes emprises que les maisons.

- Conserve les seize emplacements potentiels et l’épave en (13, 14). Pose deux tours en (±69, 0), quatre murs de 48 m suivant Z, épais de 1 m et hauts de 3 m, centrés en (±68, ±32).
- Marque les limites de l’accès de 16 m entre les murs. Garde les tours et les murs à leurs positions de collision. Habille les parties pleines par des joints et plaques préfabriquées.
- **Contrôle** — les entrées latérales et les rues restent utilisables. Les deux tours et les murs forment le niveau lointain avec les volumes de casernement.

### 12 mine

**Carrière à ciel ouvert** · Graine 31 · 6 500 / 1 800 / 400 triangles · 3/2/1 appels

Garde la spirale de la carrière générée dans le terrain. Fabrique les deux points d’intérêt qui donnent l’échelle de la fosse, une tour de surveillance sur la lèvre en (0, 130) et un concasseur jaune au fond.

- Loge le concasseur dans le bloc de 9 × 11 × 9 m centré en (0, −37, 0). Dessine une trémie trapézoïdale, un carter nervuré et un court convoyeur replié à l’intérieur de cette emprise. Pose des traînées de gravier aux points de chute.
- La profondeur atteint environ 40 m. Compare le modèle au fond réel et enterre le socle. Toute la descente doit rester disponible.
- **Contrôle** — depuis le bord on identifie la trémie, depuis le fond on voit la cabine de la tour. Aucun tapis ne traverse la piste.

### 13 refinery

**Raffinerie** · Graine 12 · 17 000 / 4 600 / 900 triangles · 3/2/1 appels

Construis une batterie de douze réservoirs cylindriques, quatre cheminées à couronne rouge et une conduite haute. Fais varier le vieillissement par bandes verticales sous les évents et par anneaux de tôles remplacés. Utilise quelques échelles à crinoline suggérées sur les faces tournées vers l’allée.

- Cuves Ø 16 m, hauteurs réglables de 7 à 29 m, X −48, −22, 22, 48 et Z −38, 0, 38. À chaque X, cheminée Ø 3 m en Z 18, sommet à Y 48. La conduite de Ø 2 m, longue de 104 m, suit X en (0, 9, 18).
- Réutilise le module `tank`. Sépare bas, fût et couronnement pour faire varier la hauteur. Garde les couloirs entre cuves et la hauteur libre de 8 m sous le tube.
- **Contrôle** — vérifie le passage depuis la cabine. Au loin, garde les cheminées bicolores, les grands cylindres et la conduite.

### 14 pump

**Champ pétrolier** · Graine 2 · 15 500 / 3 900 / 750 triangles · 3/2/1 appels

Crée un groupe de pompage à balancier reconnaissable à son chevalet, à sa tête courbe jaune et à sa bielle. Fais lire le mécanisme même à l’arrêt. Concentre la graisse noire autour des axes et la rouille sur les flancs du réservoir.

- Une cellule contient le support central de 2 × 2 m jusqu’à Y 7,5, le balancier de 13 m suivant X à Y 8, incliné de −0,29 rad autour de Z, la tête en (6, 6, 0), la tige et une cuve Ø 4,5 m haute de 7 m en (−8, 0).
- Prépare jusqu’à neuf cellules aux croisements de X −48, 0, 48 et Z −46, 0, 46. Garde le pivot du balancier dans la source, exporte la pose fixe actuelle.
- **Contrôle** — vise 1 700 triangles par cellule complète. Les jambes du chevalet ne doivent pas promettre un passage là où le support est solide.

### 15 solar

**Centrale solaire** · Graine 0 · 10 800 / 3 000 / 650 triangles · 2/1/1 appels

Dessine une table photovoltaïque à cadre d’aluminium mat, verre bleu ardoise et poussière plus dense au bord bas. Casse une cellule par une étoile discrète dans l’albédo. Une table doit se lire comme un panneau industriel continu à grande vitesse.

- Table de 32 × 8 m, épaisseur de référence 0,36 m, centre à Y 3, inclinaison de 0,44 rad autour de X. Mât central de section 1 × 1 m. Place les joints de modules tous les 4 m en texture.
- Trois tables espacées de 12 m suivant Z par cellule, jusqu’à neuf cellules sur la grille du champ pétrolier. Limite chaque table équipée à 400 triangles, support inclus. Partage cadre, support et atlas.
- **Contrôle** — vue rasante sans moiré. Le bord bas reste un obstacle. Vérifie que le côté haut et le côté bas coïncident avec la collision.

### 16 wind

**Parc éolien** · Graine 18 · 16 200 / 4 500 / 900 triangles · 3/2/2 appels

Construis une éolienne tubulaire blanc cassé. Effile légèrement le mât de diamètre nominal 2,3 m, creuse une porte technique au pied et dessine une nacelle de 3 × 3 × 7 m à Y 49. Les trois pales ont un profil aminci, des racines épaisses et des bouts rouges usés.

- Produis une seule unité réutilisable sur la grille de neuf du champ pétrolier. Place le pivot de `rotor` en (0, 49, 4) par rapport au pied. Axe +Z local du jeu, pales dans le plan XY à 120°, rayon 21 m. Tour et nacelle immobiles.
- Laisse le jeu choisir les rotors actifs et leur phase. Prévois deux séries d’instances, mâts et rotors. Conserve la rotation possible aux trois niveaux. Pas de disque transparent de flou.
- **Contrôle** — tourne le rotor de 360° et vérifie le dégagement devant le mât. Vise au maximum 1 800 triangles par machine complète et 100 au loin.

### 17 airfield

**Aérodrome abandonné** · Graine 0 · 18 000 / 5 000 / 950 triangles · 4/2/1 appels

Crée un aérodrome régional dont les trois hangars ouverts donnent envie de traverser le tarmac. Modélise une ossature de portiques, une couverture en bac acier, de grands joints de panneaux, des guides de portes coulissantes vides et une bande de peinture délavée marquant chaque numéro de hangar.

- Tour en (−49, 82). Centres des hangars à X 49, Z −124, −36, 52. Toit de 39 × 56 m à Y 15, murs latéraux à Z local ±27, mur du fond à X 68. Garde la façade côté −X ouverte sur toute la baie. Habille le dessous du toit, très visible au volant.
- Balises simples à X ±21, tous les 30 m de Z −300 à 300, soit 42 pièces. Réalise un seul modèle à capot jaune, sans source lumineuse. Le jeu dessine déjà la piste d’environ 40 × 664 m.
- **Contrôle** — un camion entre dans chaque hangar sans obstacle invisible. Vérifie les deux extrémités de piste et le passage au niveau lointain de la tour.

### 18 boneyard

**Cimetière d’avions** · Graine 9 · 21 600 / 5 400 / 1 050 triangles · 3/2/1 appels

Conçois un avion de transport civil générique désossé, fuselage blanchi, pare-brise sombre et dérive colorée. Un moteur retiré laisse un pylône coupé. Prépare deux états de tôles et de hublots avec la même enveloppe.

- Six carcasses en X −50, 0, 50 et Z ±29. Fuselage Ø 6 m, long de 36 m suivant Z, axe à Y 2, nez vers +Z. Dérive près de Z local −14, sommet vers Y 13. Aile de 39 m d’envergure et 6 m de corde, à Y 2, inclinée de 0,13 rad autour de Z avec un lacet de 0,08 rad.
- Laisse la partie inférieure ensablée. Suggère les ouvertures par des cavités peu profondes contre le volume solide. Hublots et lignes de rivets dans l’atlas.
- **Contrôle** — 3 600 triangles au plus par carcasse. Les couloirs entre bouts d’ailes restent dégagés. Au loin, conserve nez, ailes et dérive.

### 19 dam

**Barrage à sec** · Graine 7 · 12 500 / 3 600 / 650 triangles · 3/2/1 appels

Construis un ouvrage en béton massif avec une ancienne ligne d’eau décolorée, dépôts calcaires, joints verticaux et marques de ruissellement sous la crête. Fais du passage central une porte bien lisible dans la paroi.

- Deux corps de 56 × 36 × 15 m centrés en (±35, 17, 0), inclinés de 0,18 rad autour de X. Couronnement de 130 × 4 × 17 m en (0, 34, −3). Dix contreforts de 4 × 34 × 5 m à Z 6, Y 16, X ±12, ±24, ±36, ±48, ±60, inclinés de 0,2 rad autour de X.
- Place la tour en (28, −24). Utilise des parements répétables et un masque de vieillissement à grande échelle. Préserve l’ouverture centrale large de 14 m.
- **Contrôle** — inspecte les deux faces depuis le sol. La ligne d’eau est horizontale et le dispositif reste à sec. Garde le vide et la crête au loin.

### 20 observatory

**Observatoire** · Graine 16 · 8 500 / 2 400 / 450 triangles · 3/2/1 appels

Dessine une coupole scientifique à panneaux blancs légèrement dépareillés, assise sur un tambour de béton, avec une grande fente d’observation sombre inclinée. Fais lire l’échelle par une porte de service, un rail annulaire et deux évents.

- Tambour Ø 28 m, haut de 20 m centré à Y 9. Dôme de rayon 14 m centré à Y 19, sommet à Y 33. Aligne le capot de la fente sur le bloc de 4 × 5 × 24 m en (0, 25, 8), incliné de 0,6 rad autour de X. Annexe `shed` de 9 × 13 m en (30, 0).
- Le jeu place l’ensemble au sommet d’une butte de 28 m. Laisse la base locale à Y 0. Le dôme est fixe. Réserve les segments à la courbure vue sur le ciel.
- **Contrôle** — la fente reste visible à 500 m. Vérifie l’absence de facettes brillantes sur la calotte au lever du soleil.

### 21 port

**Port échoué** · Graine 20 · 18 000 / 4 800 / 900 triangles · 3/2/1 appels

Crée deux petits cargos échoués sur un ancien fond salé. Marque une ligne de flottaison brun rouge sur la coque et une ligne de sel plus récente au bas du bordé. Place timonerie, passerelles et cheminée vers l’arrière. Distingue les deux épaves par des panneaux de tôle arrachés et des fenêtres condamnées.

- Centres des coques en (±36, 2, 0), enveloppe de 14 × 9 × 47 m, assiette de −0,07 rad sur X et gîte de 0,26 rad sur Z. Pour chaque coque de centre X, timonerie en (X−2, 8, −11) et cheminée en (X−4, 13, −11). Garde la proue assez pleine pour suivre la collision rectangulaire.
- Deux pontons de 6 × 1 × 105 m en (±18, 4, 0), avec onze pieux chacun tous les 10 m de Z −50 à 50. Donne du poids aux poutres sous le platelage.
- **Contrôle** — le fond reste sec et les passages sous les pontons sont réels. Garde coque, timonerie et cheminée au loin.

### 22 oasis

**Oasis et palmiers** · Graine 3 · 19 000 / 5 000 / 1 000 triangles · 3/3/2 appels

Crée un palmier de milieu aride, avec tronc annelé, palmes centrales dressées, palmes latérales arquées et quelques frondes sèches tombantes. Garde un vert olive poussiéreux. Prépare deux couronnes asymétriques compatibles avec le même tronc et le même atlas.

- Prévois 19 arbres à 32–52 m du centre, avec troncs hauts de 5 à 11 m et Ø 0,57 m. Pivot au pied. Limite la courbure à proximité du cylindre de collision. Vise une couronne de 7 à 8 m d’envergure et environ neuf palmes principales.
- Utilise quelques rubans courbés bien découpés avec masque alpha si nécessaire. Au loin, simplifie la silhouette en bouquets opaques. Limite chaque arbre à 980 triangles proches. Fais varier la couronne avec les UV et la rotation d’un maillage commun pour rester à deux lots de végétation, tronc et palmes.
- **Contrôle** — le jeu garde le bassin de rayon 36 m à Y −0,42 et son shader de reflets. Place un disque témoin exclu de l’export. Vérifie les palmes sur ciel clair et leur coût en vue basse. Aucune collision sur les feuilles.

### 23 race

**Portique de l’anneau d’essai** · Graine 41 · 5 500 / 1 600 / 300 triangles · 2/2/1 appels

Dessine un portique de piste d’essai des années 1980. Utilise deux montants d’acier, une poutre-caisson rouge et un damier de seize cases crème et anthracite sur chaque face. Ajoute une ancienne platine de chronomètre démonté et des traces de câbles coupés.

- La piste de rayon 89 m et le dévers de 6 m sont sculptés par le jeu. Place la tour en (59, −14), les montants de 1 × 1 m à X 74 et 105, Z 0. Traverse de 32 × 2 × 1 m en (89, 14, 0). Le pied extérieur s’enfonce dans la partie relevée.
- **Contrôle** — garde les deux pieds hors ligne de course. Vérifie le damier dans les deux sens depuis une cabine inclinée par le virage. Conserve sa lecture en texture au loin.

### 24 jumps

**Balises du terrain de motocross** · Graine 1 · 1 500 / 400 / 80 triangles · 1/1/1 appels

Fabrique une balise de piste résistante, mât tubulaire rouge à peinture abrasée, bande de contraste crème, collier et sommet obturé. Marque la hauteur par des repères peints. Décline une version rayée par un choc.

- Quatre exemplaires aux positions (±40, ±35), centre Y 4, hauteur totale 9 m, largeur 0,44 m. Une section simplifiée suffit au loin. Conserve un seul matériau.
- **Contrôle** — les bosses et zones de réception appartiennent au terrain. Les quatre balises se lisent depuis le creux d’une bosse sans ajouter d’obstacle entre elles.

### 25 canal

**Passerelles du canal de décharge** · Graine 15 · 4 600 / 1 300 / 260 triangles · 2/1/1 appels

Construis une passerelle technique de béton précontraint. Montre les poutres du dessous, les joints de dalle, les coulures au droit des drains et un liseré de sécurité effacé. La caméra passe souvent sous l’ouvrage.

- Répète le module en Z −40 et +40. Dalle de 64 × 1,4 × 10 m en (0, 1, Z), sous-face à Y 0,3. Deux piles de 2 × 8 × 8 m en (±15, −3, Z). Le fond du canal descend à Y −6.
- **Contrôle** — parcours le couloir central sur toute sa longueur. Laisse 28 m entre les faces intérieures des piles. Le terrain garde le lit et les berges. Ne crée aucune rampe d’accès aux dalles.

### 26 bridge

**Viaduc intact** · Graine 1 · 9 000 / 2 600 / 500 triangles · 3/2/1 appels

Construis un viaduc de nationale à deux travées. Travaille les culées, les poutres en rive, la sous-face et les quatre appuis. Sur le dessus, garde un bitume mat, des reprises de goudron, deux lignes de rive et un axe jaune interrompu. Fais varier le vieillissement aux joints de dilatation.

- Tablier de 15 × 84 m suivant Z, entre Z −42 et +42. Dessus à Y 0,04, dessous à Y −1,24. Parapets de 0,48 × 1 m centrés à X ±7, Y 0,4. Lignes blanches à X ±5,9. Piles de 2 × 13 × 4 m en (±5, −6.5, ±22).
- Garde le pivot au centre du tablier à Y 0. Le terrain descend de 12 m sous l’ouvrage. Respecte les 13,52 m libres entre parapets. Les joints restent plats et les fissures sont peintes.
- **Contrôle** — il faut pouvoir rouler dessus et passer dessous. Inspecte les deux raccords à Z ±42 et l’absence de ressaut au centre. Réemploie les demi-travées pour `broken`.

### 27 broken

**Pont effondré et tremplins** · Graine 0 · 11 000 / 3 000 / 650 triangles · 4/2/1 appels

Pars du viaduc intact. Fais lire une rupture nette et ancienne, avec granulats grossiers, fers tordus sous la lèvre, béton cassé en quelques grands morceaux et jaune de danger sur le haut. Les deux lèvres doivent suggérer le saut dès l’approche.

- Garde les sections droites sur 19 ≤ |Z| ≤ 42, les piles et les parapets des sections fixes. Pour chaque côté de signe d = ±1, place la rampe de 15 × 1,2 × 14,2 m en (0, 0.44, d × 12), rotation X de d × 0,14 rad dans le repère du jeu. Vise la surface de conduite Y ≈ 0,05 + (19 − |Z|) × 0,141.
- Maintiens le vide d’environ 10 m centré sur Z 0 et le fond à environ −7 m. Laisse la zone de réception libre. Place les deux panneaux `JUMP` de 6 m en (9, 5, ±53). Les fers restent sous le plan roulant et hors de la trajectoire.
- **Contrôle** — superpose le profil de collision en coupe. Garde les lèvres aux mêmes coordonnées sur les trois niveaux. Depuis les deux sens, le pilote peut distinguer le vide et la pente.

### 28 tunnel

**Tunnel routier** · Graine 16 · 10 500 / 3 000 / 600 triangles · 3/2/1 appels

Réalise une galerie routière couverte à deux portails. Découpe le rythme des coffrages, des joints transversaux et des conduits en plafond. Utilise des coulures plus fortes autour des entrées. L’intérieur demeure lisible par des réflecteurs ambrés et des caissons de luminaires passifs.

- Toit de 33 × 6 × 121 m en (0, 10, 0), murs de 2 × 8 × 122 m en (±9, 3.5, 0). Ouverture structurelle de 16 m et sous-face à Y 7. Insère les réflecteurs en X ±7,9, Y 1 et les caissons en X ±6, Y 6,93 tous les 10 m entre Z −60 et 60.
- Modélise une travée de 10 m, ses deux raccords et les flancs extérieurs visibles depuis la colline. Laisse le sol au générateur. N’ajoute ni arche basse ni source lumineuse par travée.
- **Contrôle** — les deux sorties restent visibles de l’intérieur. Vérifie les normales de la sous-face et la brume à travers l’ouverture au niveau lointain.

### 29 pipe

**Oléoduc aérien** · Graine 5 · 6 200 / 1 700 / 340 triangles · 2/1/1 appels

Compose une conduite d’acier oxydée aérienne, avec joints circulaires plus sombres, colliers d’appui et quelques flèches de débit effacées. Montre des selles métalliques à la jonction du tube et des piles. Ferme les extrémités par des brides aveugles.

- Tube Ø 2,3 m, longueur 180 m sur X, axe à Y 8. Colliers Ø 2,54 m tous les 15 m entre X −90 et 90. Six piles de section 3 × 3 m en X ±17, ±46, ±75, centre Y 2,9 et hauteur 8 m.
- **Contrôle** — le tube reste à au moins 6,85 m du sol théorique, hors colliers. Garde la portée centrale libre. Réduis le tube à huit côtés et les colliers à des bandes peintes au loin.

### 30 rail

**Passage à niveau et train de fret** · Graine 4 · 19 000 / 5 200 / 1 000 triangles · 4/2/1 appels

Crée quatre modules, voie, bogie, locomotive diesel et wagon-citerne. Donne une face reconnaissable à la locomotive par des vitrages inclinés, un capot, des ouïes et une traverse de tamponnement. Réserve le contraste aux bandes de sécurité sales. Les quatre citernes varient entre peinture crème et rouille.

- La voie traverse la route sur 210 m suivant X. Rails aux positions Z ±1,1 et traverses espacées de 2 m. Garde la voie décorative au franchissement, sans collider ni marche. Les rails ne doivent pas flotter au-dessus du bitume.
- Centres des cinq véhicules à X 25, 42, 59, 76 et 93, Z 0. Châssis de 16 × 1,6 × 3 m centrés à Y 0,8. Bogies à X local ±5. Locomotive côté route, caisse de 15 × 3,4 × 3 m en Y 3, avant vers −X. Citernes de Ø 3,4 m et de longueur 14 m, axe à Y 3.
- **Contrôle** — garde l’extrémité du premier châssis à X 17. Aucun attelage ne déborde dans la voie routière. Alloue environ 5 000 triangles à la locomotive, 2 700 par wagon avec bogies et le reste à la voie. Supprime les traverses individuelles au loin.

### 31 aqueduct

**Aqueduc à sec** · Graine 6 · 7 600 / 2 000 / 400 triangles · 2/1/1 appels

Dessine un aqueduc rectiligne sur piles en béton brut, avec un canal en U. Ajoute un liseré blanc de calcite sur les parois intérieures, des traces de fuite sous deux joints et des marques de coffrage. Donne aux têtes de pile un appui mécanique crédible.

- Dalle de 178 × 2 × 9 m centrée à Y 17, axe X. Parois de 178 × 3 × 1 m en Z ±4, Y 19. Six appuis en X ±17, ±46, ±75, section de 3 × 8 m et centre Y 7,9 pour 18 m de hauteur.
- **Contrôle** — sous-face à Y 16, aucun obstacle supplémentaire dans la travée centrale. Le canal reste vide, visible d’en haut. Conserve la silhouette des deux rives au loin.

### 32 interchange

**Échangeur et rampes d’accès** · Graine 9 · 11 000 / 3 000 / 600 triangles · 3/2/1 appels

Construis une route surélevée traversant la nationale perpendiculairement. Utilise la famille béton du viaduc. Distingue cet ouvrage par son tablier fin, ses piles à chevêtre et la continuité des deux rampes. Applique une ligne de rive délavée et des joints d’asphalte affleurants.

- Tablier de 178 × 2 × 14 m en (0, 8, 0), axe X. Dessus à Y 9, dessous à Y 7. Six piles de 3 × 9 × 8 m en X ±17, ±46, ±75, centre Y 3,4. Pour d = ±1, rampe de 71 × 2 × 14 m centrée en (d × 124, 3.5, 0), rotation de −d × 0,128 rad autour de Z.
- Respecte le profil de `Terrain.deck()`, Y ≈ 9 − max(0, |X| − 89) × 0,129. Garde les bords de chaussée libres à Z ±7. Aucun parapet plein supplémentaire sans collision associée.
- **Contrôle** — vérifie la montée et la descente dans les deux sens, aux joints X ±89 et au raccord vers ±159. La nationale passe sous le tablier sans mur de fermeture.

## Recette de contrôle à remettre avec chaque modèle

**Dans Blender**

1. Construis une scène témoin à partir de la graine de l’index. Utilise les coordonnées mondiales pour retrouver le site dans le jeu, puis ramène le site à son origine locale dans Blender. Pour chaque famille répétée, fais aussi un essai à remplissage maximal. À titre d’exemple, les 19 palmiers à 980 triangles et les 36 triangles de l’eau totalisent 18 656 triangles sur les 19 000 disponibles. Garde ces deux scènes de validation hors des fichiers de jeu.
2. Place le Ranger à côté du modèle, puis simule le passage en vue cabine. Vérifie les deux sens de circulation, le rayon des virages, les ouvertures, les éventuels surplombs et le contact avec la collision filaire. Exporte une vue en coupe pour les ponts, le tunnel et les rampes.
3. Produis une vue de trois quarts à 10 m, une vue à hauteur de cabine à 50 m et une vue d’approche à 250 m. Mesure depuis la façade ou l’ouvrage visible. Compare les trois niveaux à caméra identique, à midi et en lumière rasante. Vérifie l’absence de scintillement, d’aplats noirs, de faces manquantes et de lettres inversées.
4. Réimporte chaque GLB dans une scène vide. Vérifie axes, échelle, origines, normales, UV, textures embarquées, hiérarchie et rotation des mobiles. Compte les triangles des primitives exportées avec leur multiplicité réelle. Relève aussi les sommets après séparation des UV, les matériaux, les primitives, les octets et les dimensions de toutes les textures.
5. Pour chaque fichier, consigne dans le manifeste le type du site, le niveau, la graine témoin, les modules, leur multiplicité maximale, leur pivot, leur transformation locale, leurs canaux de masque et leurs statistiques. Signale les éléments qui requièrent un regroupement, une animation, un texte ou une teinte côté moteur. Si un budget est dépassé, commence par supprimer les détails invisibles et les changements de matériau.

**Lors de l’intégration dans le jeu**

- Conserve le placement déterministe de `src/atlas.ts`, les animations et la disposition de `src/sites.ts`, le chargement par parcelles et les collisions de `src/terrain.ts`. Un site appartient à une parcelle même lorsqu’il en déborde. Partage les ressources chargées et libère seulement les instances du site sortant. Relie les matériaux à la brume du ciel via `linkSky`.
- Compare l’ancienne et la nouvelle version au même endroit, avec la même graine, la même heure et une résolution fixe. Observe la cabine, la caméra extérieure, les rétroviseurs et les ombres. Pour la station, commence avec `?seed=1&hour=15&perf`. Pour le pont cassé, utilise `?seed=0&hour=15&perf`. Les coordonnées de l’index sont des destinations, elles ne déplacent pas le véhicule.
- Contrôle dans `window.__perf` les appels de dessin et triangles de toutes les passes, les temps d’image p50/p95/p99 et le nombre de textures et géométries avant et après plusieurs changements de désert avec N. Les appels du tableau correspondent à une vue isolée. Les ombres et les miroirs peuvent dessiner plusieurs fois le même objet. Distingue dans le rapport ce qui est compté sur le GLB, estimé pour le rendu ou mesuré dans le jeu.
- Pour chaque modification du moteur, exécute `node tools/test-maps.mjs`, `node tools/test-render.mjs` et `npm run build`. Les tests couvrent la génération, les collisions procédurales et des règles de rendu. Ajoute une vérification visuelle et un trajet réel avec les GLB chargés pour déceler une collision décalée, une ouverture bouchée ou un changement de silhouette visible.

**Format du bilan attendu de Claude**

> Donne les chemins de la source, des exports, du manifeste et des captures. Pour chaque niveau, indique le budget et le résultat obtenu, les répétitions incluses, les primitives avant regroupement et les appels prévus après regroupement. Liste les écarts avec le prototype, les contrôles effectués et ceux qui nécessitent encore le moteur ou un PC de test. Termine par une capture de comparaison avec le Ranger pour juger de la cohérence artistique.
