# Bourgs, villages et relais

**Douze lieux habités et trois relais sont placés sur la carte, chacun avec une raison d’être là ; aucun n’a encore son plan de rues.** Dans la visite en 3D, chacun est figuré par des volumes gris de la taille prévue. Le prototype de village n’a pas été fait : c’est le premier travail de la suite.

![Les lieux en volumes gris](img/territoire-lieux.webp)

## Pourquoi quinze

Le pays utile fait 223 km de routes. Les recherches donnent un arrêt habité toutes les quatre à six minutes de conduite pour qu’un trajet ait une étape sans devenir un chapelet. Avec trois villes et le garage, quinze arrêts donnent un lieu habité tous les 12 km de route en moyenne : assez pour que chaque grande liaison ait une étape, assez peu pour que chacun ait un caractère. Six sont des bourgs (60 à 150 bâtiments, une fonction pour le pays), six des villages (8 à 25 bâtiments, une fonction pour leur voisin), trois des relais (deux ou trois bâtiments, un service au conducteur).

## Les bourgs

| Bourg | Où | Pourquoi là | Accès | Silhouette prévue |
|---|---|---|---|---|
| **Midi-Moins-Cinq** | Cuvette, 5,7 km à l’est de la capitale | Bourg-marché, première étape de la Grande Route vers l’est | Grande Route (est) | Une place carrée, un beffroi dont l’horloge est arrêtée |
| **Contre-Pente** | Sur la première Marche, au nord | Bourg des fontainiers, bâti du mauvais côté de l’aqueduc par erreur de plan | Route de l’Aqueduc | Des toits qui penchent à l’envers de la pente, l’aqueduc qui passe au-dessus sans s’arrêter |
| **Bis** | Mer Jaune, 18 km à l’est | Oasis de la nappe fossile, seule eau des dunes | Piste de Bis | Deux villages jumeaux : l’un debout, l’autre dont seuls les toits sortent du sable |
| **Tribord** | Grand Sel, à l’ouest du port | Un ferry couché là où la mer l’a laissé ; le village est à bord | Traversée du Sel, piste de la Digue | Une coque inclinée, des maisons sur le pont |
| **La Souche** | Dunes Rouges, au bout du monde | Le bout de la racine noire | Traversée du Sel | Un arbre mort immense, des maisons dans ses branches |
| **Poste 9** | Terres de Fer, 11 km au sud | Péage automatique de la route du Fer : tout le minerai passait là | Route du Fer, piste de la Frange | Un portique de péage, une rue unique, des wagons |

## Les villages

| Village | Où | Pourquoi là | Accès |
|---|---|---|---|
| **Les Trois-Gouttes** | Grande Route de l’est | Relais d’eau : une pompe, celle que Pete remet en route | Grande Route (est), piste des Sables |
| **Arrose-Toi** | Plaine du sud | Village maraîcher, au bout du canal des Jardins | Route du Fer |
| **Le village des Pommes** | Pied des Marches, à l’ouest | Un verger sous la seule source du pied des Marches | Piste des Pommes |
| **La Porte** | Sortie du canyon | Octroi et écluse : l’entrée basse des Hautes-Rigoles | Route du Fond |
| **Le Goulet** | Gorge entre la Cuvette et la mer | Éclusiers et aiguilleurs : la rivière, la voie ferrée et la piste y passent ensemble | Piste du Lit, voie du Fer |
| **Les Salines** | Ancien rivage, au sud du port | Récoltait le sel de la mer | Piste du Littoral |

## Les relais

| Relais | Où | Service |
|---|---|---|
| **Pneu-Crevé** | Grande Route de l’est, sous chez Pete | Mécanique |
| **Le Radiateur** | Pied de la montée du Seuil | Dernière eau avant la côte ; on y laissait refroidir les moteurs |
| **L’Ombre Payante** | Milieu de la Traversée du Sel | Un auvent ; l’ombre se paie à l’heure |

## Ce qui reste à faire

1. **Un prototype de village** dessiné comme les villes (sols, chemins, rangées, contrôle des accès, sonde à pied). Le Goulet est le meilleur candidat : une gorge, une écluse, trois circulations superposées (rivière, rail, piste), donc un vrai problème d’accès à petite échelle.
2. **Un plan par bourg**, à partir du même outil (`tools/v19/draft-*.mjs` puis `city.mjs check`).
3. **Vérifier chaque silhouette** depuis sa route d’arrivée avec `tools/v19/road.mjs` : un bourg doit se lire à 1,5 km, un village à 600 m.
