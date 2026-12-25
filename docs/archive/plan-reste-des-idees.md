# Plan : tout le reste des idées

Commencé le 24/12/2026 à partir de `5789bd2`. Demande : planifier toutes les idées encore ouvertes, puis tout faire sans pause.
**Plan clos le 25/12/2026.** Les lots « hors demande » sont suivis dans `docs/idees.md`.

**Périmètre précisé le 25/12/2026** : la demande visait les idées de terrain de la `gen=4`. Se font donc A1 et A2 (déjà commencés), puis les lots
B tirés de `idees-gen4-curiosite.md` (B1 à B5, B7). A3 à A5, B6, C et D ne se font pas sans une nouvelle demande : leurs fiches restent des idées.

États : `à faire`, `en cours`, `fait`, `adapté` (même idée, autre forme), `écarté` (raison donnée), `bloqué` (ce qu'il faut pour débloquer).

## Règles de travail

- Un lot = une version qui marche : `npm run build`, les contrôles du lot, la fiche d'idée et le README à jour, commit, push.
- Lots A : rien ne change dans le relief ni dans les lieux. Lots B : seulement en `gen=4`. Un lien `gen=1`, `2` ou `3` doit donner
  exactement le même monde qu'avant (`test-maps`, `test-links`, `test-network`, empreintes prises avant le premier lot B).
- Budgets de la skill `performance`. Toute matière neuve passe par `src/warmup.ts`.
- Aucun achat, aucune génération payante, aucun fichier privé envoyé ailleurs. Sons et modèles : CC0, provenance notée.
- Une seule page de jeu à la fois sur la carte graphique.

## Lots

| Lot | Contenu | Fiche | État | Commit |
|---|---|---|---|---|
| A1 | Pluie : gouttes relatives à la vitesse, vrais enregistrements, plus de poussière sur sol mouillé, gerbes, impacts, pare-brise, lavage de la carrosserie | `idees-pluie.md` | fait | `bf4fa91` |
| A2 | Caisses de Gilbert : 15 installations, messages, compteur, raretés | `idees-caisses-gilbert.md` | fait | `6396fdc` |
| A3 | Conduite : braquage selon la vitesse, traînée en virage, départs et dosage du dérapage, air, moteur ; fourches et nacelle | `idees-physique-burnout3.md`, `plan-vehicules.md` | hors demande | |
| A4 | Objectifs : carnet du désert, score de style, chrono et fantôme, défi du jour, épaves et cassettes | `idees-objectifs.md` | hors demande | |
| A5 | Livraisons : cargaison fragile, carburant, argent, améliorations | `idees-objectifs.md` | hors demande | |
| B1 | `gen=4` et scénarios de départ | `idees-gen4-curiosite.md` | fait | `1fe1e2c` |
| B2 | Placement des lieux selon leur nature, variantes, un verbe par lieu | idem | fait | `1fe1e2c` |
| B3 | Rôle de chaque triangle, liens entre lieux | idem | fait | `064c729` |
| B4 | Nouvelles formations | idem | fait | `064c729` |
| B5 | Silhouettes lointaines des grands monuments | idem | fait | `d9f1d21` |
| B6 | Villes abandonnées | `idees-villes.md` | hors demande | |
| B7 | Virées facultatives et `tools/test-exploration.mjs`, puis `gen=4` par défaut | `idees-gen4-curiosite.md` | fait | `fbc98e9` |
| C1 | Histoire : moteur de tournée, bons de livraison, sous-titres | `idees-dernier-livreur.md` | hors demande | |
| C2 | Histoire : les cinq actes, missions à conduite particulière, bilan | idem | hors demande | |
| D1 | Arène : règles et physique partagées, sans réseau | `multijoueur-arene.md` | hors demande | |
| D2 | Arène : serveur, salons, prédiction, manche complète | idem | hors demande | |
| D3 | Arène : conteneur et mise en ligne | idem | hors demande | |

## Pourquoi cet ordre

A ne touche pas aux mondes existants : ça se voit tout de suite, dans tous les liens déjà partagés. B change le monde et doit
arriver dans une seule nouvelle version, sinon chaque lot casserait les liens du précédent : `gen=4` est donc restée **cachée**
jusqu'à la fin de B7, et c'est la version proposée par défaut depuis le 25/12/2026. C se joue dans le monde fini, D n'en
dépend pas.

## Contrôles de chaque lot

- **A1** : `check-drive` sous `?event=shower`, `desert-rain`, `hailstorm` ; capture à l'arrêt et à 200 km/h ; `npm run ride` avant/après.
- **A2** : `tools/test-gilbert.mjs` (tirage sans répétition, seuils des messages, probabilités sur 100 000 tirages) ; captures des 15 installations.
- **A3** : `test-physics`, `test-vehicles`, et les identités des 18 véhicules gardées.
- **A4, A5** : règles pures testées sans navigateur, puis un passage dans le jeu.
- **B** : `test-maps`, `test-links`, `test-network`, `test-roads`, `test-sites`, et `test-exploration` sur 40 graines.
- **C** : une tournée complète jouée par un pilote automatique, tous les textes relus.
- **D** : deux navigateurs dans la même manche, avec 120 ms de retard simulé.

## Ce que je ne peux pas faire seul

- Les voix ElevenLabs de l'histoire sont payantes : l'histoire se lit en sous-titres, avec Piper si besoin.
- Les mesures sur le portable (`suite-perf.md`) : il faut le portable.

## Décisions prises en route

- **B1** : huit scénarios de départ (`src/start-scenarios.ts`), tirés par graine. Une route sur la crête et une longue descente ne sont
  proposées que si le désert en offre une vraie : sur 900 endroits essayés, le Sahara n'en a parfois aucune, un autre scénario est alors tiré.
- **B2** : 28 emplacements par lieu notés d'un coup d'œil, puis les trois meilleurs regardés de près (relief, moment où on les voit depuis
  la route). 32 variantes (`src/place-variants.ts`), et trois tremplins fabriqués en code (`src/ramps.ts`). `tools/check-places.mjs` roule
  vraiment dans douze d'entre elles : les tracés qui coinçaient le véhicule ont été refaits.
- **B4** : dix formations (`src/formations.ts`), chacune avec une piste qui part d'une route et mène quelque part : au sommet, au fond, au
  bout du couloir. Chaque désert a les siennes (`formations` dans `src/biomes.ts`), les plus grandes sont les plus rares.
- **B3** : chaque zone entre trois carrefours a un rôle (`src/experience.ts`), jamais le même que sa voisine quand elle a le choix. Cinq
  nouveaux lieux : belvédère, terrain de cascades, bivouac au bout d'une histoire en trois scènes, traces le long du chemin, tremplins des
  raccourcis. Une zone trop accidentée pour une piste reste sauvage plutôt que d'être creusée.
- **B3, liens entre lieux** : dans un groupe de quartiers, les lieux se suivent dans l'ordre d'une histoire (`CHAINS` dans `src/themes.ts`) :
  puits, stockage, raffinerie, dépôt, gare. Un oléoduc longe la route qui va de l'un à l'autre.
