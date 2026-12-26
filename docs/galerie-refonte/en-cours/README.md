# Étape en cours : les crêtes (26/12/2026, soir)

Images de travail de la branche `wip/refonte` au commit `b8aec89`, prises pendant la mise au point : ce n'est pas la
galerie avant / après (elle est [à côté](../README.md), au commit `16e240d`). Elles sont là pour qu'on puisse critiquer
l'étape sans lancer le jeu.

**Ce que fait l'étape.** La critique du 26/12 disait : « on passe de cailloux de 30 cm à des falaises de 100 m sans
formations intermédiaires ». Les plaines reçoivent maintenant des **lignes de reliefs de 40 à 130 m**, côte à côte sur
des kilomètres, qui retombent en cols et repartent. Chaque désert en fait autre chose :

| Désert | Forme |
|---|---|
| Arizona | barres rocheuses : une paroi sur son éboulis d'un côté, une rampe de dalles entaillée de ravines de l'autre |
| Outback | chapelets de dômes rayés, raides tout autour, avec une fente entre deux dômes |
| Mojave | dômes de granit plus bas et bosselés |
| Atacama | collines tendres aux couleurs minérales (jaune soufre, rouille, rose, gris) |
| Sahara | quelques barres de grès |
| Namib | aucune : les dunes géantes y tiennent déjà ce rôle |

Une route qui croise une ligne la traverse par une **porte** (parois à une quinzaine de mètres de la chaussée). Les
anciens lits de rivière, larges et presque plats, sont maintenant **creusés** : fond de gravier entre deux berges de
4 à 6 m. Des blocs tombés reposent sur les éboulis. Les routes ne bougent pas : ces formes sont posées après elles.

## Vues prises sur place

Chaque planche montre huit directions autour d'un même point (certaines vues ont la caméra contre une paroi : c'est
le hasard du tirage, pas un défaut du jeu).

**Outback, chapelet de dômes**
![Outback](outback-domes.webp)

**Outback, la plaine entre les dômes**
![Outback](outback-plaine.webp)

**Arizona, une barre rocheuse et son revers**
![Arizona](arizona-barre.webp)

**Arizona, un lit de rivière creusé entre les rochers**
![Arizona](arizona-lit-de-riviere.webp)

**Atacama, collines peintes au bord du salar**
![Atacama](atacama-collines-peintes.webp)

**Mojave, dômes de granit**
![Mojave](mojave-domes.webp)

## Les trente lieux de route tirés au hasard

Même tirage que dans la galerie (Namib 1 à 5, Arizona 6 à 10, Sahara et Namib 11 à 15, Atacama 16 à 20, Outback 21 à
25, Mojave 26 à 30), pris juste avant `b8aec89`.

![trente lieux](routes-cretes.webp)

## Ce qui ne va pas encore

- **L'Outback est transformé** (les cinq routes ont maintenant du relief) ; **le Mojave, le Sahara et le salar de
  l'Atacama presque pas** : les crêtes n'y sont pas au bord de ces routes-là. Le Mojave reste le désert le plus pâle.
- Une crête s'était levée devant la butte fendue de l'Arizona et masquait la scène étalon : `b8aec89` garde dégagés
  520 m autour de chaque grand monument. Vérification en cours.
- Les dômes se ressemblent encore trop d'un désert à l'autre (Outback et Mojave) ; leurs sommets sont lisses.
- Le revers des barres de l'Arizona est surtout du sable : pas assez de dalles nues.
- Coût : appels de dessin inchangés, triangles +3 à +20 % là où il y a des crêtes. Pas encore mesuré en roulant.
