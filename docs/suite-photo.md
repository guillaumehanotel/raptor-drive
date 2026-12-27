# Mode photo : idées pour la suite

Le mode photo actuel (`src/photo.ts`) règle l'heure, le zoom et l'inclinaison. Écarté de la première version :

- **Flou d'arrière-plan** : une mise au point choisie en touchant un objet. Il faut lire la profondeur de l'image, que le rendu habituel ne garde pas.
  Le calcul peut être lent : il ne sert qu'à une image fixe.
- **Filtres** : quelques réglages de couleur (noir et blanc, pellicule délavée, contraste fort), appliqués à la même étape que ceux de `src/look.ts`.
- **Cadre** : bord blanc avec le lieu et l'heure, ou format carré et vertical.
- **Météo de la photo** : pluie, poussière ou ciel clair au choix, comme l'heure.
