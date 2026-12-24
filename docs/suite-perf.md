# Performances : ce qui reste à faire

État au 24/12/2026, après la refonte du terrain. Règles et méthode : `.claude/skills/performance/SKILL.md`.

## À vérifier en premier : le portable
Aucun gain n'a encore été mesuré sur l'i7-8665U / UHD 620. Dans un terminal de son bureau (pas en SSH), sur secteur :

```sh
git clone https://github.com/guillaumehanotel/raptor-drive raptor-perf
cd raptor-perf && npm ci && npm run measure
```

Environ 1 h pour les séries utiles, 3 h en tout ; Ctrl+C puis la même commande reprend. Rapporter
`bench-results/measure/raptor-<machine>.json.gz`. Critères sur trois passages : p95 ≤ 35 ms, p99 ≤ 52 ms, moins d'une
image sur 1 000 au-delà de 70 ms, aucune au-delà de 100 ms, temps simulé ≥ 99 %, vue complète ≥ 99 % du trajet.

## Pistes, par intérêt supposé
1. **Processeur par image** (sans doute la limite du portable) : environ 7 ms pour la page et 6 ms pour le pilote sur le PC
   banal imité. Regrouper les feuilles du sol en peu d'appels, figer les matrices des objets immobiles, rafraîchir
   minimap et compteurs moins souvent, alléger zombies (1,1 ms de JavaScript) et ombres (0,6 ms).
2. **Mémoire** : environ 1,1 Go pour la page et 1,8 Go pour le pilote. Trop pour un PC de 8 Go. Chercher ce que
   gardent les véhicules du garage et leurs textures.
3. **Gel d'environ 1 s dans le menu**, à la préparation du véhicule. Suspect non prouvé : la compilation de toutes les
   matières d'un coup dans `prepareVehicle` (`src/warmup.ts`). Le voir :
   `node tools/check-departure.mjs http://127.0.0.1:<port>/ --runs 1 --case early`.
4. **Lissage des bords** (MSAA) : 2,2 ms de carte graphique, à comparer à d'autres méthodes avec captures.
5. **Résolution automatique** : testée sur des machines imaginaires et un trajet, à observer sur un vrai PC lent.
6. Mesures finales à refaire : la série du dernier lot (routes, zombies, `sights` accéléré) a été interrompue, et les
   dix minutes sans dérive datent du lot précédent. `shoot-deserts` n'a jamais été relancé.
7. Commenter les issues 1 et 2 avec les résultats du portable, puis les fermer.

## Défauts vus en passant, antérieurs à ce chantier
- `check-zombies` : `separation` d'environ 9 m au lieu de moins de 1,4 pour le Land Cruiser.
- `check-uruks` : `rules` (épées et bouclier non regroupés) et `garage` (délai dépassé).
- `check-events` ne trouve pas `storm-walkers`.
