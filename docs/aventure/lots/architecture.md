# Le kit d'architecture

Lot E. Code : `src/architecture/`, page `?architecture-lab`.

Tout est dessiné par le code : aucun modèle à télécharger, 14 bâtiments et une trentaine de pièces réglables (largeur, étages, ouverture, teinte, graine). Un bâtiment entier est **un seul maillage** pour les murs et un pour les plantes, soit deux appels de dessin.

- `mesh.ts` : `Builder`, la boîte à formes. `parts.ts`, `buildings.ts`, `street.ts`, `garage-parts.ts` : les pièces.
- `material.ts` : `Mood`, les réglages partagés par tout un lieu (usure, sable, plantes, vie, courant). Faire revivre un lieu, c'est faire glisser ces nombres.
- `volume.ts` : l'ombre et les lampes sous les toits, calculées une fois sur un autre fil d'exécution. Aucune lampe réelle n'est ajoutée à la scène, d'où un coût constant quel que soit leur nombre. En contrepartie, elles n'éclairent ni Pete ni les véhicules.
