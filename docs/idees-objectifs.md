# Idées pour donner un objectif au jeu

Note du 18/12/2026.

**Déjà dans le jeu au 25/12/2026** :

- une destination facultative, choisie sur la carte (`src/mission.ts`) ;
- la moitié du carnet d'exploration : les lieux vus sont retenus désert par désert (`src/discovery.ts`), mais aucun compteur ne
  s'affiche ;
- des virées de deux à cinq lieux, Balade, Vitesse ou Exploration (`src/journeys.ts`), sans paie ni chrono.

Le reste de cette note n'est pas codé : ni argent, ni améliorations, ni carburant, ni cargaison, ni score.

## Piste retenue : le Convoyage

Des livraisons d'un lieu à un autre, avec une jauge de carburant.

- **Principe** : à une station-service ou un motel, on accepte une course, par exemple « caisse de pièces pour le parc
  éolien, 14 km ». Un marqueur apparaît sur la boussole et la mini-carte, et on est payé à l'arrivée.
- **Pourquoi ça colle au jeu** : les routes, les pistes, les sites nommés et la boussole avec ses distances existent déjà.
  Il manque seulement une raison d'aller d'un point à un autre.
- **Le choix intéressant** : suivre la route (long mais sûr) ou couper par les dunes (court mais risqué).
- **Carburant** : les stations deviennent des étapes vitales au lieu de décors. Tomber en panne au milieu d'un erg devient
  le vrai danger.
- **Cargaison fragile** : les gros chocs et les tonneaux abîment le chargement et réduisent la paie. La conduite propre
  prend un sens.
- **Argent** : plus gros réservoir, meilleurs pneus sable, phares longue portée pour la nuit.

## Pistes plus légères

| Idée | Ce que ça donne | Effort |
|---|---|---|
| Carnet d'exploration | Chaque lieu visité est coché, avec un compteur par désert (« 7/23 lieux, 3 arches »). Objectif calme, pour qui aime juste rouler. | Petit |
| Score de style | Points pour les dérapages tenus, les sauts longs, les figures en physique « Libre », avec un multiplicateur qui tombe au premier choc. | Petit |
| Contre-la-montre | Chrono entre deux lieux, ou sur les boucles de terre déjà générées, avec un fantôme de son meilleur temps. | Moyen |
| Défi du jour | Une graine imposée par jour, la même pour tout le monde, avec un objectif unique. | Moyen |
| Épaves à fouiller | Les épaves et les camps abandonnés cachent des pièces ou des cassettes qui débloquent des stations de radio. | Moyen |

## Ordre proposé

1. **Carnet d'exploration** : le plus petit, et il pose la brique dont tout le reste a besoin (savoir qu'on est « arrivé »
   à un lieu, et le mémoriser).
2. **Convoyage sans carburant** : une course, un marqueur, une paie.
3. **Carburant et dégâts de cargaison**, puis les améliorations.

Le score de style est indépendant et peut s'ajouter à n'importe quel moment.

## À trancher avant de coder

Le monde est infini et change avec la touche `N`. Soit la progression (argent, améliorations) suit le joueur d'un désert à
l'autre, soit chaque désert est une partie à part. Préférence actuelle : la progression suit le joueur, et le carnet
d'exploration est tenu par désert.
