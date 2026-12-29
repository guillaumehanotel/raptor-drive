# Suivi du chantier V19

État au 29/12/2026. Branche `v19-monde`, intégrée à `main`.

## Fait

| Priorité | Livrable | État | Où |
|---|---|---|---|
| 1 | Diagnostic des villes de la V18 | fait | [diagnostic-v18.md](diagnostic-v18.md) |
| 1 | Recherches sourcées et décisions | fait | [recherches.md](recherches.md) |
| 1 | Histoire géographique | fait | [histoire-geographique.md](histoire-geographique.md) |
| 1 | Trois cartes comparées, une choisie | fait | [cartes.md](cartes.md) |
| 1 | Carte enregistrée et éditable | fait | `public/world/la-grande-rigole.json`, Atelier du monde |
| 1 | Plans d’urbanisme des trois villes | fait | [villes/](villes/) |
| 1 | Réseau de circulation cohérent des Balcons | fait, 0 faute | [villes/balcons.md](villes/balcons.md) |
| 1 | Prototype 3D jouable des Balcons | fait, 1 122 parcours sans arrêt | laboratoire « Plans des villes » |
| 1 | Atelier de visualisation du territoire | fait | laboratoire « Atelier du monde » |
| 2 | Blockout de La Corolle et de Port-à-Sec | fait, sondés | laboratoire « Plans des villes » |
| 2 | Blockout du territoire complet | fait : relief, routes, volumes gris sur les 35 lieux | Atelier du monde, visite |
| 2 | Réseau routier principal | fait : 28 routes, 223 km | [atlas.md](atlas.md) |
| 2 | Première grande liaison travaillée | fait : Grande Route de l’ouest, deux sens | [routes.md](routes.md) |
| 2 | Implantation des villages | fait : 12 lieux habités, 3 relais | [villages.md](villages.md) |
| 2 | Vérification des accès | fait | [validation.md](validation.md) |

## Pas fait

| Priorité | Livrable | Pourquoi | Premier pas |
|---|---|---|---|
| 2 | Intégration des bâtiments existants de la V18 | Les blockouts sont en gris ; habiller demande de choisir une ville d’abord | Les Balcons : remplacer les volumes d’une rue par les maisons de la V18 |
| 3 | Prototype de village | Temps passé sur les trois villes | Le Goulet, avec `tools/v19/draft-*.mjs` |
| 3 | Autres itinéraires détaillés | Une seule liaison travaillée | Route de l’Aqueduc, puis Grande Route de l’est |
| 3 | Périphéries des villes | Les villes s’arrêtent net | Remises et enclos derrière la Ville-Haute des Balcons |
| 3 | Réseau ferré en 3D | Tracé seulement | Rails et ouvrages le long de la voie du Fer |
| 3 | Infrastructures hydrauliques visibles hors des villes | L’aqueduc est un calque de la carte, pas un ouvrage du territoire | Les arches entre la Vigie et La Corolle |
| 3 | Ancien littoral explorable | Les quais étagés existent au port, pas le long de la côte | Gradins de rivage sur la piste du Littoral |

## Outils créés

| Commande | Rôle |
|---|---|
| `node tools/v19/draft-worlds.mjs` | Écrit les trois cartes |
| `node tools/v19/world.mjs check` / `map` | Contrôle les cartes, les dessine |
| `node tools/v19/draft-balcons.mjs`, `draft-corolle.mjs`, `draft-port.mjs` | Écrivent les plans des villes |
| `node tools/v19/city.mjs check` / `plan` / `section` | Contrôle les accès d’une ville, dessine son plan et ses coupes |
| `node tools/v19/road.mjs check` / `sheet` / `table` | Juge une liaison dans les deux sens |
| `node tools/v19/docs.mjs images` / `cities` / `atlas` | Régénère les fiches et les images de cette documentation |
| `tools/v19/shots-town.mjs`, `shots-visit.mjs`, `shots-workshop.mjs` | Tournées de captures, sonde à pied (`PROBE=1`) |

## Règles de travail adoptées

- Une ville se dessine dans un script (`draft-<ville>.mjs`), jamais à la main dans le JSON ; le contrôle doit rendre zéro faute avant tout commit.
- Aucun chiffre de cette documentation n’est tapé à la main s’il peut sortir d’un outil.
- Les blockouts ne remplacent rien dans le jeu : ils vivent dans deux laboratoires.
