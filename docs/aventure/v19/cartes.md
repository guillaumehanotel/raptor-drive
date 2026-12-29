# Trois cartes comparées, une choisie

**La carte retenue est « La Grande Rigole »** : un pays en pente tenu par une seule rivière, avec Les Balcons en amont dans le canyon, La Corolle au milieu dans la cuvette et Port-à-Sec à l’embouchure. C’est la seule des trois où la géographie raconte l’histoire sans texte : l’eau descend, et tout ce qui est en aval a séché en premier ou en dernier selon sa place. Les deux autres sont conservées dans le dépôt et s’ouvrent dans le même atelier.

Les trois cartes font 36 × 36 km (1 296 km²), placent les mêmes villes et sont mesurées par le même outil (`node tools/v19/world.mjs check`), avec les vitesses réelles du Raptor. « Tranquille » veut dire 35 % plus lent que pied au plancher.

## A. La Grande Rigole (retenue)

![La Grande Rigole](img/carte-la-grande-rigole.webp)

Le pays descend du Rempart, au nord-est, jusqu’à l’ancienne mer, à l’ouest. La rivière fait la colonne ; l’aqueduc et la Grande Route la doublent.

- **Pour** : une seule cause explique tout (voir l’[histoire géographique](histoire-geographique.md)). Les trois villes sont trois rapports à l’eau différents : dans la gorge, autour du bassin, au bord de la mer partie. Chaque trajet passe un seuil qui cache puis révèle : les Marches et la Vigie vers le nord, le col du Seuil vers l’ouest. Le garage de Pete est au bout de la plus longue racine, là où l’eau s’est arrêtée d’abord : le jeu commence à l’endroit le plus sec et remonte vers la source.
- **Contre** : le sud (Terres de Fer, Dunes Rouges) est loin de tout ; aller des Balcons au port oblige à repasser par la capitale ou à prendre la Corniche, plus longue.

## B. La Roue

![La Roue](img/carte-la-roue.webp)

La Corolle au centre d’une grande cuvette, cinq pays autour comme des pétales, un rayon vers chacun et une rocade qui les relie.

- **Pour** : lisible en dix secondes, trajets courts, aucune région oubliée.
- **Contre** : tout est à la même distance du centre, donc tous les trajets se ressemblent et repassent par la capitale. La rivière n’explique plus rien : les villes sont là parce que le dessin est symétrique. C’est une carte de plateau de jeu, pas un pays.

## C. Le Bassin

![Le Bassin](img/carte-le-bassin.webp)

La mer morte occupe le centre. Les villes se tiennent sur ses anciennes rives et se regardent par-dessus le sel ; une corniche en fait le tour, des pistes la traversent tout droit.

- **Pour** : les plus belles vues : chaque ville voit les autres de l’autre côté du blanc. Le choix « faire le tour ou couper par le sel » est un vrai choix de conduite.
- **Contre** : le centre du monde est vide, la capitale est rejetée sur un bord, et les trajets les plus fréquents sont les plus longs : Les Balcons et Port-à-Sec sont à 5 km à vol d’oiseau et à 31 km par la route.

## Les chiffres

| | A. La Grande Rigole | B. La Roue | C. Le Bassin |
|---|---:|---:|---:|
| Réseau de routes | 223 km | 146 km | 119 km |
| dont grandes routes | 33 km | 45 km | 62 km |
| dont pistes | 110 km | 8 km | 39 km |
| La Corolle → Les Balcons | 13,7 km · 5 min 34 | 9,7 km · 4 min 05 | 17,0 km · 6 min 39 |
| La Corolle → Port-à-Sec | 11,4 km · 4 min 56 | 9,5 km · 4 min 03 | 18,6 km · 8 min 21 |
| La Corolle → garage de Pete | 15,9 km · 6 min 11 | 13,1 km · 5 min 18 | 8,9 km · 3 min 38 |
| Les Balcons → Port-à-Sec | 22,8 km · 8 min 53 | 16,5 km · 6 min 19 | 31,2 km · 12 min 29 |
| Trajet le plus long entre deux bourgs et la capitale | 28,1 km (La Souche) | 14,0 km (La Souche) | 24,8 km (La Souche) |

Les distances vont de centre à centre, bouts hors route compris ; les durées sont « tranquille ».

## Pourquoi A

1. **Elle se raconte toute seule.** Un joueur qui remonte la rivière comprend l’histoire du pays sans lire une ligne. B et C demandent un narrateur.
2. **Ses trajets ont des longueurs différentes.** De 3 minutes (Midi-Moins-Cinq) à 12 (La Souche) : il y a des voisins et des bouts du monde. Dans B, tout est à 4 ou 5 minutes.
3. **Ses villes ont une raison d’être là**, donc une forme : un pont sur une gorge, un anneau autour d’une source, des quais qui descendent derrière la mer.
4. **Elle garde le meilleur des deux autres.** De B, le Grand Tour autour de la capitale et la Corniche qui relie les villes sans passer par elle. De C, la Traversée du Sel : couper tout droit par le fond de la mer, avec Tribord et le Phare en repères.

## Superficie et distances de la carte retenue

- Feuille : 36 × 36 km. Les 35 lieux tiennent dans 27 × 32 km ; le triangle des trois villes dans 12 × 10 km.
- 28 routes, 223 km : 33 km de grande route, 59 km de route, 110 km de piste, 21 km de voie ferrée.
- Tous les temps de trajet, lieu par lieu, sont dans l’[atlas](atlas.md).

## Une carte enregistrée, stable et éditable

- **Un fichier** : `public/world/la-grande-rigole.json` (41 ko), versionné dans git. Le relief, les régions, l’eau, le réseau, les lieux et les routes y sont écrits en clair ; le terrain est recalculé à l’identique à chaque ouverture (graine 19).
- **Un atelier** pour la modifier sans toucher au code : `labs.html?territory-lab` (calques, déplacement des lieux et des points de route, mesure, trajets, export et import du fichier, passage en 3D à l’endroit cliqué).
- **Un contrôle** : `node tools/v19/world.mjs check` reconstruit les trois cartes et signale les routes trop raides ou les lieux hors réseau.
- Le mode Libre garde ses mondes tirés au sort : rien de son code n’a été touché.

![L’atelier du monde](img/atelier-carte.webp)
![Les pentes](img/atelier-pentes.webp)
![Un trajet mesuré](img/atelier-trajet.webp)
