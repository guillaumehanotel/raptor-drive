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

## Le son : dans son budget sur la tour, à mesurer ailleurs
Le moteur simulé (25/12/2026) se calcule sur le fil audio, qui a 2,67 ms par bloc. Sur la tour, pour 99 % des blocs : 58 µs (tuk-tuk)
à 160 µs (V8) pour le moteur, 136 à 273 µs pour tout le son. Budget : 200 et 375 µs, soit 0,8 et 1,5 ms sur un portable supposé
quatre fois plus lent. Avant l'allègement du cœur, les V8 prenaient 206 µs.

Sur le PC banal imité, avec le son et le véhicule le plus lourd (`SOUND=1`, `car=batmobile`, trois passages chacun) : 94,7 images/s
contre 90,9 avec l'ancien moteur, écart non concluant, donc rien de perdu ; page 12 % moins gourmande en processeur ; aucune coupure.

Reste à faire sur le portable et sur un téléphone : ouvrir `?audio-lab`, « Mesurer », puis « Copier ». Le jeu revient de lui-même à
l'ancien moteur si l'essai du chargement dépasse 1 ms par bloc, ou si le son prend plus de 65 % du temps pendant 3 s.

## Pistes, par intérêt supposé
1. **Processeur par image** (sans doute la limite du portable) : environ 7 ms pour la page et 6 ms pour le pilote sur le PC
   banal imité. Regrouper les feuilles du sol en peu d'appels, figer les matrices des objets immobiles, rafraîchir
   minimap et compteurs moins souvent, alléger zombies (1,1 ms de JavaScript) et ombres (0,6 ms).
2. **Mémoire** : environ 1,1 Go pour la page et 1,8 Go pour le pilote, avant l'allègement des véhicules. Trop pour un PC
   de 8 Go. À remesurer.
3. **Démarrage** : corrigé le 24/12/2026 (traces préparées au chargement, véhicules voisins seulement, une matière à la
   fois, fichiers allégés). Première visite sur le PC banal imité : 7,3 s de gels dans le menu → 1,5 s, le pire de 1,3 s
   → 0,25 s. Reste à voir :
   - une vraie première visite sur la tour a mis 45 s à charger, avec des gels de 0,7 à 4,6 s, jamais reproduits ;
   - une Verona a mis 9,7 s à se préparer chez Guillaume le 24/12/2026, contre 1 s dans tous les essais. Depuis, le véhicule
     s'affiche sans attendre (moins de 0,2 s après le clic, tour et PC banal imité), mais la cause reste inconnue : le
     journal F8 donne maintenant le nom et la durée de chaque matière (« matière prête ») ;
   - Peugeot 308 (494 000 triangles), Ranger (328 000) et Multipla (232 000) restent les plus lourds. Pour aller plus
     loin : retirer ce qu'aucune caméra ne voit.
4. **Lissage des bords** (MSAA) : 2,2 ms de carte graphique, à comparer à d'autres méthodes avec captures.
5. **Résolution automatique** : testée sur des machines imaginaires et un trajet, à observer sur un vrai PC lent.
6. Mesures finales à refaire : la série du dernier lot (routes, zombies, `sights` accéléré) a été interrompue, et les
   dix minutes sans dérive datent du lot précédent. `shoot-deserts` n'a jamais été relancé.
7. Commenter les issues 1 et 2 avec les résultats du portable, puis les fermer.

## Défauts vus en passant, antérieurs à ce chantier
- `check-zombies` : `separation` d'environ 9 m au lieu de moins de 1,4 pour les dix-huit véhicules (vérifié le 24/12/2026).
- `check-uruks` : `rules` (épées et bouclier non regroupés) et `garage` (délai dépassé).
- `check-events` ne trouve pas `storm-walkers`.
