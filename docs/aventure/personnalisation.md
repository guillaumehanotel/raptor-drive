# Personnaliser les véhicules : étude

Question posée : quelles pièces des véhicules existants pourraient changer, comment, et à quel prix ? **Rien ici n’est validé** : ce sont des propositions à trancher. Seul essai fait : la peinture du Land Cruiser, réversible, dans `?garage-lab`.

## Ce que permettent les fichiers actuels

Un modèle ne se démonte que si ses pièces ont été nommées et séparées dans le fichier 3D. C’est très inégal :

| Véhicule | État du fichier | Ce qu’on peut changer sans le retravailler |
|---|---|---|
| Land Cruiser | Le mieux rangé : carrosserie, équipement, pneus, jantes, phares et roues de secours séparés et nommés | Peinture, roues de secours, pneus, phares |
| Ranger Raptor | Matières nommées (carrosserie, chromes, jantes, pneus) | Peinture, jantes |
| GTI | Carrosserie, jantes, pneus, plaques nommés | Peinture, jantes, plaques |
| Peugeot | Plus de 60 matières aux noms obscurs | Rien de sûr avant un rangement dans Blender |

Côté conduite, chaque véhicule a déjà ses chiffres dans `src/profiles.ts` : masse, suspension, moteur, adhérence, freinage du sable. Une pièce peut donc agir sur la conduite sans nouveau moteur physique.

## Pièce par pièce

| Pièce | Ce qu’on voit ou entend | Règle possible | Comment | Coût |
|---|---|---|---|---|
| Peinture | Couleur de la carrosserie | Aucun effet sur la conduite | Changer la couleur d’une matière nommée | Faible. Essayé sur le Land Cruiser |
| Pneus | Largeur, crampons | Sable : freine moins mais tient moins la route. Route : l’inverse | `sandDrag`, `frictionSlip`, `sideGrip` | Moyen : un ou deux pneus à modeler |
| Suspension | Le véhicule est plus haut | Encaisse mieux, penche davantage | `suspensionRest`, `suspensionTravel`, `suspensionStiffness` | Moyen : visible par la hauteur, mais à régler véhicule par véhicule |
| Moteur | Le son, pas l’image | Monte mieux les pentes chargé, sans vitesse de pointe en plus | `engineForce`, `launch` | Moyen : risque de rendre les autres véhicules inutiles |
| Transmission | Régimes et passages de vitesse | Courte pour les pentes, longue pour la route | `launch`, `topSpeed` ; le son a sa propre boîte dans `src/audio/drivetrain.ts` | Élevé pour un effet peu lisible |
| Échappement | Timbre du moteur | Aucun | Les réglages existent (`Exhaust` dans `src/audio/motors.ts`) mais seul le labo audio y a accès | Faible à moyen |
| Treuil | Tambour au pare-chocs | Ouvre des lieux : tirer une citerne, se sortir d’un trou | Le treuil des outils de Pete accepte déjà une accroche au pare-chocs | Moyen : un modèle par pare-chocs |
| Éclairage | Barre de phares sur le toit | Voir plus loin la nuit | `src/lights.ts`, en renforçant les phares existants | Moyen : une lampe de plus coûte à chaque image, à ne pas ajouter |
| Accessoires | Galerie, caisses, bidons, fanion | Plus de colis transportés | Pièces accrochées à des points fixes | Moyen : placer 3 ou 4 points par véhicule |

## Trois propositions

**A. Le véhicule raconte le voyage (la plus légère).** Peinture, plaque, fanions et autocollants gagnés dans chaque désert. Aucun effet sur la conduite, donc rien à équilibrer. Le garage a déjà le mur et l’étagère pour les montrer. Ordre de coût : le plus faible des trois.

**B. Trois préparations réversibles.** Sable, route, chargement. On choisit au pont élévateur, tout change ensemble (pneus, hauteur, galerie), et on revient en arrière gratuitement. Le joueur choisit selon la tournée affichée au mur au lieu de comparer des pourcentages. Ordre de coût : moyen, surtout le réglage de la conduite.

**C. L’atelier complet.** Chaque pièce s’achète et se monte séparément. Beaucoup de contenu, mais aussi beaucoup de combinaisons à régler, des modèles à redécouper un par un, et un risque : une seule meilleure combinaison, que tout le monde prend.

**Mon avis : A d’abord, puis B sur un seul véhicule, le Land Cruiser.** C ne vaut le coup que si les joueurs réclament davantage après B.

## Règles proposées

- Toujours réversible, sans perte ni punition.
- Une pièce ouvre un lieu ou change une façon de rouler ; elle n’ajoute pas seulement 5 % de vitesse.
- Le mode libre ne change pas : les préparations n’existent que dans le mode Histoire.
- L’effet se voit sur le véhicule, sans ouvrir de menu.

## À décider

1. A seul, ou A puis B ?
2. Une préparation suit-elle le joueur d’un véhicule à l’autre ?
3. Les pièces se gagnent-elles par les livraisons, par l’exploration, ou les deux ?
