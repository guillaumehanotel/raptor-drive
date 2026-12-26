# Refonte graphique de l'environnement : suivi

Document de travail permanent de la mission « refonte graphique » (consignes du 25/12/2026, recopiées dans
`docs/mission-refonte-graphique.md`, fichier local non versé). Les idées de départ et les 74 lots viennent de
[idees-graphismes.md](idees-graphismes.md). Pour reprendre vite après une interruption : [refonte-graphique-reprise.md](refonte-graphique-reprise.md).

États : `[ ]` à faire · `[~]` en cours · `[x]` implémenté et vérifié · `[!]` à reprendre · `[-]` remplacé ou écarté (avec la raison).

Un lot n'est `[x]` que si : le code est écrit, le build passe, **les captures ont été regardées** et comparées à l'avant,
le coût a été mesuré à réglages comparables, et la décision de garder est notée ici.

## Cap artistique

« Un western stylisé avec un rendu de film d'animation haut de gamme. » Références : Rango (matières, poussière, chaleur),
Journey (dunes, lumière, sable en mouvement), Firewatch (plans colorés), Red Dead Redemption 2 (atmosphères), Clair Obscur
(monumental), Strada (qualité temps réel dans un navigateur). Références internes : **Pete et le Chiendent** ; le monde doit
sembler fait pour eux.

Refusé : rendu de démo three.js générique, low-poly paresseux, photoréalisme qui jure avec Pete, effets de caméra qui cachent
un décor pauvre.

Périmètre : terrain, sable, dunes, roches, falaises, montagnes, sols, végétation naturelle, ciel, soleil, nuages, lumière,
ombres, atmosphère, vent, poussière, météo, cycle jour/nuit, horizons, transitions entre déserts, colorimétrie, intégration
des personnages, optimisation du rendu. Véhicules et décors téléchargés : provisoires, on n'y touche que par la lumière, les
matériaux et les ombres.

## Règles qui ne se discutent pas

- **Regarder les images** : lancer le jeu, capturer, examiner, comparer à l'avant, corriger, recapturer, mesurer, décider.
- **Performances** : machine de référence i7-8665U / Intel UHD 620 / 32 Go / Chrome Linux / 1920×1080 ; fluide à 300 km/h
  avec 1 200 m de vue ; pas de WebGPU obligatoire ; chaque effet coûteux désactivable ou dégradable seul ; le mode faible
  doit rester beau. Ne jamais cacher une régression en baissant la résolution, la distance de vue ou le contenu.
- **Mesures** : jamais inventées ; un rendu logiciel n'est jamais présenté comme représentatif ; dire sur quelle carte
  chaque chiffre a été pris. La machine de référence n'est pas atteignable d'ici : ce qui doit y être vérifié est listé
  dans « À vérifier sur le portable ».
- **Compatibilité** : anciennes sauvegardes, liens de partage et anciennes générations de terrain intacts ; ce qui change les
  hauteurs, les routes ou les collisions passe par une nouvelle version de génération (`gen=`).
- **Publication** : jalons stables seulement (tests, build complet, contrôle des fonctions principales, puis vérification de
  la production). Jamais d'expérience cassée en ligne. Pas d'achat, pas de service payant, licences respectées.

## Jalons de publication

| Jalon | État | Commit | Vérifié en production |
|---|---|---|---|
| 1. Chiendent terminé et fonctionnel | en cours (quatrième famille en fabrication) | — | — |
| 2. Première refonte artistique convaincante | à faire | — | — |
| 3. Refonte complète des environnements | à faire | — | — |
| 4. Stabilisation et optimisations finales | à faire | — | — |

## Phases de la mission

| Phase | Contenu | État |
|---|---|---|
| 0 | Audit, captures et performances de référence, bibliothèque de scènes | `[~]` audit et étude des références lancés le 26/12 |
| 1 | Laboratoire `?environment-lab` | `[ ]` |
| 2 | Une première scène exceptionnelle (frontière Mojave / Arizona), trois directions comparées | `[ ]` |
| 3 | Feuille de route complète (les 74 lots) | `[ ]` |
| 4 | Une identité pour chacun des six déserts | `[ ]` |
| 5 | Le désert raconte le Chiendent (narration par le décor) | `[ ]` |

## Les 74 lots

### Phase A — Mesure et fondations

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 00 | Audit complet du moteur graphique actuel | `[~]` | — | Audit par lecture du code lancé le 26/12 (rapport à intégrer ici) |
| 01 | Analyse des projets Three.js de référence | `[~]` | — | Strada étudié (voir « Références étudiées ») ; sable et dunes, lumière, ciel et roches : à intégrer ou relancer |
| 02 | Constitution de scènes fixes de référence | `[ ]` | 00 | |
| 03 | Benchmarks CPU/GPU et mémoire | `[ ]` | 02 | Outils existants : `npm run ride`, `tools/bench.mjs`, `tools/check-departure.mjs` |
| 04 | Création du laboratoire graphique | `[ ]` | 00 | `?environment-lab` |
| 05 | Centralisation des paramètres environnementaux | `[ ]` | 00 | |
| 06 | Mise en place de profils graphiques indépendants | `[ ]` | 00, 05 | |

### Phase B — Direction artistique et lumière

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 07 | Définition des palettes artistiques | `[ ]` | 02, 04 | |
| 08 | Refonte de la lumière solaire | `[ ]` | 07 | |
| 09 | Coloration des ombres | `[ ]` | 07 | |
| 10 | Lumière indirecte réfléchie par le terrain | `[ ]` | 08 | |
| 11 | Harmonisation du ciel et du sol | `[ ]` | 07, 08 | |
| 12 | Refonte du cycle jour/nuit | `[ ]` | 08, 09, 11 | |
| 13 | Colorimétrie finale et exposition | `[ ]` | 08 à 12 | |

### Phase C — Ciel et immensité

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 14 | Refonte du ciel procédural | `[ ]` | 07, 11 | |
| 15 | Plusieurs familles de nuages | `[ ]` | 14 | |
| 16 | Ombres nuageuses cohérentes | `[ ]` | 15 | |
| 17 | Perspective atmosphérique | `[ ]` | 07, 11 | |
| 18 | Voile de poussière au ras du sol | `[ ]` | 17 | |
| 19 | Amélioration du skyline et des transitions | `[ ]` | 17 | |
| 20 | Refonte de la nuit | `[ ]` | 12, 14 | |
| 21 | Couchers et levers de soleil | `[ ]` | 12, 14, 17 | |

### Phase D — Matières du désert

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 22 | Génération des masques géologiques | `[ ]` | 00 | |
| 23 | Refonte du matériau de sable | `[ ]` | 08, 09, 22 | |
| 24 | Rides éoliennes multi-échelles | `[ ]` | 22, 23 | |
| 25 | Scintillements minéraux | `[ ]` | 23 | |
| 26 | Faces d'avalanche et crêtes | `[ ]` | 22, 23 | |
| 27 | Gravier et surfaces pierreuses | `[ ]` | 22, 23 | |
| 28 | Argile sèche et fissures | `[ ]` | 22, 23 | |
| 29 | Sel et salars | `[ ]` | 22, 23 | |
| 30 | Basalte et roches volcaniques | `[ ]` | 22, 23 | |
| 31 | Transitions naturelles entre matériaux | `[ ]` | 23 à 30 | |
| 32 | Amélioration des traces | `[ ]` | 23 | |

### Phase E — Vent et vie environnementale

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 33 | Champ de vent unifié | `[ ]` | 05 | |
| 34 | Détection des crêtes | `[ ]` | 22 | |
| 35 | Panaches de sable | `[ ]` | 33, 34 | |
| 36 | Sable rampant au niveau du sol | `[ ]` | 33 | |
| 37 | Rafales localisées | `[ ]` | 33 | |
| 38 | Tourbillons et éléments emportés | `[ ]` | 33 | |
| 39 | Mirages thermiques | `[ ]` | 08 | |
| 40 | Cohérence météo, lumière et particules | `[ ]` | 33 à 39 | |

### Phase F — Géologie et composition des paysages

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 41 | Refonte visuelle des falaises | `[ ]` | 08, 09, 22 | |
| 42 | Stratification géologique régionale | `[ ]` | 41 | |
| 43 | Érosion visuelle et fractures | `[ ]` | 41 | |
| 44 | Éboulis et accumulation naturelle | `[ ]` | 41 | |
| 45 | Formations rocheuses remarquables | `[ ]` | 41 | |
| 46 | Arches et surplombs | `[ ]` | 45 | |
| 47 | Canyons et grandes compositions naturelles | `[ ]` | 45 | Toute modification des hauteurs, des routes ou des collisions : nouvelle génération (`gen=5`), les mondes `gen=4` restent identiques |
| 48 | Différenciation artistique des six déserts | `[ ]` | 07 à 47 | |

### Phase G — Technologies de rendu inspirées de Strada

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 49 | Séparation des ombres statiques et dynamiques | `[ ]` | 00, 01 | |
| 50 | Mise en cache progressive des ombres | `[ ]` | 49 | |
| 51 | Ombres de contact | `[ ]` | 49 | Les créatures ont déjà leurs taches de contact (`src/patches.ts`) |
| 52 | Organisation des passes de rendu | `[ ]` | 00 | |
| 53 | Reconstruction temporelle expérimentale | `[ ]` | 52 | Un `src/reconstruction.ts` existe déjà : à auditer avant tout |
| 54 | Gestion des objets mobiles et du ghosting | `[ ]` | 53 | |
| 55 | Comparaison MSAA, FXAA, reconstruction et résolution native | `[ ]` | 53 | |
| 56 | Diffusion lumineuse sélective | `[ ]` | 52 | |
| 57 | Optimisation des matériaux et variantes de shaders | `[ ]` | 23, 41 | |
| 58 | Gestion adaptative du budget graphique | `[ ]` | 06 | |

### Phase H — Cohérence avec le futur univers

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 59 | Matériaux communs aux futurs assets | `[ ]` | 08 à 10 | |
| 60 | Gestion de la poussière sur les objets | `[ ]` | 59 | |
| 61 | Intégration de la lumière environnementale sur Pete | `[ ]` | 10 | Vaut aussi pour les créatures du Chiendent |
| 62 | Masques de contamination du Chiendent | `[ ]` | 22 | |
| 63 | Premières manifestations environnementales du parasite | `[ ]` | 62 | |
| 64 | Préparation des états de restauration écologique | `[ ]` | 62 | |

### Phase I — Validation finale

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 65 | Comparaison artistique des six biomes | `[ ]` | 48 | |
| 66 | Tests de toutes les heures de la journée | `[ ]` | 12, 20, 21 | |
| 67 | Tests météorologiques | `[ ]` | 40 | |
| 68 | Tests à pied, en vol et en conduite | `[ ]` | tout | |
| 69 | Benchmarks à 30, 100, 200 et 300 km/h | `[ ]` | tout | |
| 70 | Tests sur GPU intégré | `[ ]` | tout | D'ici : seulement la puce intégrée de la tour (AMD Radeon du Ryzen 7 7700X), plus rapide que l'UHD 620 |
| 71 | Tests smartphone | `[ ]` | tout | D'ici : seulement en émulation de taille d'écran, pas sur un vrai téléphone |
| 72 | Vérification de la stabilité mémoire | `[ ]` | tout | |
| 73 | Documentation et publication | `[ ]` | tout | |

### Lots ajoutés en cours de route

Aucun pour l'instant.

## Audit de l'existant (lot 00)

À remplir avec le rapport d'audit (pipeline, terrain, lumière, ciel, météo, géologie, palettes, profils de qualité, budgets,
outils, versionnage du monde).

## Références étudiées (lot 01)

### Strada (lu le 26/12/2026 ; licence MIT ; rapport complet hors git : `bench-results/refonte/ref-strada.md`)

Le dépôt existe (`github.com/Leonxlnx/Strada`), tout y est en WebGL2, sans WebGPU : 46 shaders écrits à la main, aucune
lumière ni ombre de three.js. Le code a été lu, rien n'a été exécuté ni mesuré : les coûts ci-dessous sont déduits.

À retenir, par ordre d'intérêt pour notre cible :

1. Sortie plafonnée et résolution interne pilotée : 0,53 à 1,17 million de points calculés, reconstruits puis étirés.
2. Reconstruction temporelle sans vecteurs de mouvement : décalage de 8 positions dans la projection, image d'avant
   retrouvée par la profondeur ; une passe, 7 à 8 lectures de texture.
3. Étiquette de mouvement dans l'alpha de chaque matériau (décor, mobile, véhicule du joueur) : à injecter partout.
4. Rejet d'historique en quatre garde-fous, avec un lissage de contour là où l'historique est rejeté.
5. Ombre fixe en cache : une carte calée au texel, refaite par moitiés quand on a assez avancé, fondue avec la précédente.
6. Ombre du véhicule calculée dans le shader du sol, sans carte d'ombre.
7. Lumière à trois couleurs (soleil chaud, ambiance froide qui colore les ombres) et étalonnage dans la dernière passe.
8. Brouillard dans le matériau, réchauffé vers le soleil, avec un second fondu qui cache le bord du terrain chargé.
9. Ciel dessiné en dernier, nuages précalculés rééclairés selon l'heure.
10. Sol à deux régimes : shader riche seulement près (détail éteint entre 27 et 72 m), jonction tramée.
11. Vues secondaires (reflets) au rabais et étalées sur plusieurs images.
12. Pilote de résolution sur temps mesuré, accumulation à l'arrêt.

À ne pas reprendre : ses constantes d'ombre (à 300 km/h la carte serait refaite 4 fois par seconde), le miroir de route
mouillée, les rayons de lumière par carte d'ombre, son shader de sol à une vingtaine de lectures, le calcul en valeurs
d'affichage tel quel (il ne se mélange pas à nos matériaux standard).

À trancher avant de coder la reconstruction : tout en shaders maison, ou matériaux standard avec des cibles 8 bits ; et le
sort des créatures et des roues, qui seraient reprojetées comme du décor.

### Sable et dunes ; lumière, ciel et roches

Études lancées le 26/12, pas encore intégrées.

## Scènes de référence (lot 02)

À remplir : nom de la scène, adresse complète qui la reproduit (graine, désert, position, cap, heure, météo), ce qu'elle
sert à juger, chemin des captures « avant ».

## Mesures de performance

À remplir. Chaque ligne dit : la scène ou le parcours, la carte graphique, la résolution, le profil de qualité, l'avant,
l'après, et la commande qui reproduit la mesure.

### À vérifier sur le portable de référence

À remplir au fil des lots : tout ce qui n'a pu être mesuré que sur la tour.

## Décisions artistiques et techniques

Journal daté, la plus récente en haut.

- 26/12/2026 — Le chantier commence par la lumière et la couleur sur la géométrie actuelle (phases B et C), avant les
  matières puis la géologie : c'est l'ordre du document d'idées, et celui qui profite à toutes les machines sans coût par
  image. À confirmer par l'audit.

## Expériences

À remplir : ce qui a été essayé, ce que l'image a montré, ce que ça coûtait, gardé ou non.

## Problèmes rencontrés

Rien pour l'instant.

## Prochaines actions

1. Finir la mission Chiendent (quatrième famille, dernières passes artistiques, validation finale, publication).
2. Intégrer ici le rapport d'audit et les trois études de références.
3. Scènes de référence, captures « avant » et mesures de départ (phase 0).
4. Laboratoire `?environment-lab` (phase 1).
