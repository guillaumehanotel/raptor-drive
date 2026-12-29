# Diagnostic des villes de la V18

Les trois villes de la V18 sont des décors de carte postale : chacune tient sous un cadrage, et se vide dès qu’on s’en écarte de trente mètres. Aucune n’a de quartiers, de réseau de rues ni d’accès pensé pour ses habitants. Les planches ci-dessous ont été prises dans le jeu, en tournant autour de chaque ville et en s’en éloignant, pas depuis les points de vue prévus (`tools/v19/audit-canton.mjs`).

## Les Balcons

![Les Balcons en V18, vues rapprochées](img/v18-balcons-a.webp)
![Les Balcons en V18, vues éloignées](img/v18-balcons-b.webp)

- **Ce qu’il y a** : un pont, quelques maisons posées dessus, un petit groupe sur une rive.
- **Ce qui manque** : tout le reste. Le plateau est vide des deux côtés, l’est du canyon n’a rien.
- **Le défaut le plus grave** : des maisons pendues à la falaise sans chemin, sans escalier, sans ascenseur. Un habitant ne peut pas rentrer chez lui. C’est ce défaut qui a donné la règle de la V19 : toute porte habitée a un chemin.
- **Le pont** est l’unique sol praticable : la ville n’a ni fond de canyon, ni terrasses, ni rive en face.

## La Corolle

![La Corolle en V18](img/v18-corolle.webp)

- **Ce qu’il y a** : un cœur rond d’environ 350 m autour de l’anneau, quelques parcelles éparses.
- **Ce qui manque** : une capitale. Passé le cœur, c’est le désert ; l’intérieur de l’anneau est du sable nu ; pas de faubourg, pas de gare, pas d’entrée de ville.
- **Échelle** : 350 m de large pour une capitale qui doit se voir de 6 km et se traverser en plusieurs minutes. Les références de ville de jeu donnent 1,2 à 2 km.

## Port-à-Sec

![Port-à-Sec en V18](img/v18-port.webp)

- **Ce qu’il y a** : un cargo, un second navire et un phare posés sur un disque de sel, quelques cabanes.
- **Ce qui manque** : un port. Ni quais, ni darses, ni bassin, ni ville derrière. Rien ne dit où était l’eau, donc rien ne dit qu’elle est partie.

## Ce que la V19 en tire

| Défaut constaté | Règle adoptée |
|---|---|
| Maisons sans accès | Toute porte habitée a un chemin qu’un habitant ordinaire peut suivre ; le grappin et le poncho de Pete ne donnent que des raccourcis. Un outil le vérifie (`tools/v19/city.mjs check`). |
| Ville qui tient sous un seul cadrage | Une ville se dessine du territoire vers la porte : site, niveaux, quartiers, rues, puis bâtiments. Les planches montrent aussi les pires vues. |
| Échelle de village pour une capitale | Tailles fixées par les recherches : capitale 1,2 à 2 km, ville de canyon 600 à 900 m, port 0,8 à 1,2 km. |
| Lieux sans raison d’être là | Le monde est conçu avant la catastrophe : chaque ville est là pour l’eau, le commerce ou une ressource ([histoire géographique](histoire-geographique.md)). |
| Villes posées sur un monde tiré au sort | Une carte canonique dessinée à la main pour le mode Histoire ([cartes](cartes.md)). |
