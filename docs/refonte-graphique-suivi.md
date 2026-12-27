# Refonte graphique de l'environnement : suivi

> État le plus récent : [refonte-graphique-etat.md](refonte-graphique-etat.md). Ce suivi s'arrête au matin du 27/12/2026.

Document de travail permanent de la mission « refonte graphique » (consignes du 25/12/2026, recopiées dans
`docs/mission-refonte-graphique.md`, fichier local non versé). Les idées de départ et les 74 lots viennent de
[idees-graphismes.md](idees-graphismes.md). Pour reprendre vite après une interruption : [refonte-graphique-reprise.md](refonte-graphique-reprise.md).

États : `[ ]` à faire · `[~]` en cours · `[x]` implémenté et vérifié · `[!]` à reprendre · `[-]` remplacé ou écarté (avec la raison).

Un lot n'est `[x]` que si : le code est écrit, le build passe, **les captures ont été regardées** et comparées à l'avant,
le coût a été mesuré à réglages comparables, et la décision de garder est notée ici.

**Mission arrêtée le 27/12/2026 et transmise à Codex** : voir [passation-refonte-codex.md](passation-refonte-codex.md).
Son inventaire (section D) reclasse les lots d'après le code et **fait foi pour leur état**, car plusieurs cases `[ ]`
ci-dessous ont été couvertes par un autre lot (13, 14, 20, 28, 29, 30, 43, 46, 48, 63). Règle changée le même jour par
Guillaume : un chantier codé peut être transmis sans que ses captures aient été regardées ; il est alors « à vérifier ».

## Galerie avant / après

[docs/galerie-refonte/README.md](galerie-refonte/README.md) : une douzaine de scènes de référence, avant (jeu publié)
et après (branche `wip/refonte`), réussies ou encore à reprendre, chacune avec son verdict. Elle se refait d'une
commande après chaque étape visible :

```sh
node tools/gallery.mjs bench-results/refonte/avant <dossier des photos « après »> --roads <dossier de --roads 30> --after "branche \`wip/refonte\` au commit \`<sha>\`"
```

Depuis le 26/12 au soir (commit `16e240d`), elle a treize scènes (l'Atacama au crépuscule en plus) et une seconde
partie, **« Depuis la caméra de conduite »** : la planche des trente lieux de route tirés au hasard, plus neuf vues
commentées, bonnes et mauvaises (`docs/galerie-refonte/routes.json` les nomme ; à revoir quand les routes bougent, car
le tirage change avec elles). Verdict des trente lieux à `16e240d` : bons en Arizona (porte et arche, saguaros au
bord), dans les tranchées de l'Outback et devant le volcan de l'Atacama ; encore plats et vides dans les plaines de
l'Outback (21, 23, 25), sur le salar (16, 20) et dans le bassin du Mojave (28, 30). Un lieu du Namib (3) monte à
432 appels de dessin contre 190 à 270 ailleurs : à comprendre.

La branche `wip/refonte` est poussée sur GitHub après chaque étape (demande de Guillaume du 26/12), sans être
fusionnée dans `main` avant le jalon 2.

## Critique de la galerie par Guillaume (26/12/2026) : la priorité devient la composition

Texte complet à la fin de `docs/mission-refonte-graphique.md` (section « Critique de la galerie et nouvelle
priorité »). Verdict : progression réelle (rendu global passé de 3 à 5,5 sur 10), fondations bonnes (couleur, falaises
de l'Arizona, ombres colorées, cumulus, profondeur), mais **loin du film d'animation**. Le problème n'est plus le
shader : c'est **la composition des paysages**. « Le moteur commence à savoir faire de jolies images. Il lui reste à
apprendre à fabriquer de beaux endroits. »

| Scène | Note | Ce qui manque |
|---|---:|---|
| Arizona, butte de côté | 7 | Premier plan « saupoudré comme une pizza » ; aucune échelle entre le caillou de 30 cm et la falaise |
| Arizona, butte fendue | 7,5 | Strates trop horizontales et régulières ; oser plus haut, des surplombs, de la roche qui défie la gravité |
| Conduite sur la route | 5 | La plus importante. Route droite, terrain plat, horizon vide, aucune destination visuelle |
| Mojave | 4 | Vide et générique. Doit être reconnaissable en noir et blanc : Joshua exagérés, granit, bosquets, lits secs |
| Atacama | 3 | Sol blanc surexposé, volcan gris. Doit évoquer une autre planète : sel polygonal, lagunes turquoise, volcans noirs |
| Namib | 6 | Plus de monumentalité : dunes gigantesques, crêtes fines, panaches de sable, bassins blancs, arbres noirs |
| Outback | 5 | Rides du sable en « champ labouré » ; il faut terre rouge compacte, gravier, argile craquelée, herbes jaunes |
| Nuit | 5,5 | Falaise éclairée comme en plein jour, cactus phosphorescents ; pas de hiérarchie lumineuse |

Les deux échelles qui manquent : **1 à 5 m** (buissons, cactus, blocs) et surtout **5 à 100 m** (amas rocheux, grands
arbres, ravines, collines, éperons, petites falaises).

Ce que cela change dans la façon de travailler :

- **Raisonner en level designer** : une bibliothèque de compositions paramétriques (porte du désert, canyon sec,
  oasis morte, champ de granit, forêt de cactus, arche monumentale, ancienne rivière, cirque, dune cathédrale, mer de
  sel, vallée des géants, cratère contaminé, cimetière végétal, corridor du vent, falaise suspendue), et les routes
  qui révèlent ces paysages. La liberté de rouler partout reste.
- **Juger depuis la caméra de conduite** autant que depuis une caméra libre, et sur **une trentaine de lieux tirés au
  hasard le long de plusieurs trajets**, pas seulement sur les plus beaux endroits.
- **Oser** : exagérations, proportions impossibles, silhouettes expressives, paysages fantastiques.
- Performances : surveillées, sans redevenir le sujet. Les 74 lots continuent ; la galerie est refaite régulièrement.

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
| 1. Chiendent terminé et fonctionnel | **atteint le 26/12/2026** (quatre familles, 144 génomes) | `4ccae52` (code), `43a58bc` (suivi) | oui, le 26/12 à 12h16 : `check-online` et `check-lab` passent sur le site (preuves dans `docs/suivi-chiendent.md`) |
| 2. Première refonte artistique convaincante | à faire | — | — |
| 3. Refonte complète des environnements | à faire | — | — |
| 4. Stabilisation et optimisations finales | à faire | — | — |

## Phases de la mission

| Phase | Contenu | État |
|---|---|---|
| 0 | Audit, captures et performances de référence, bibliothèque de scènes | `[x]` audit, références, 24 scènes, première mesure de référence (section « Mesures de performance ») |
| 1 | Laboratoire `?environment-lab` | `[~]` ouvert et utilisé pour les captures ; caméra libre, vues gardées et export pas encore éprouvés |
| 2 | Une première scène exceptionnelle (frontière Mojave / Arizona), trois directions comparées | `[~]` direction B retenue ; restent les falaises, les lointains, le premier plan, puis midi, nuit, demi-résolution, vitesse, à pied |
| 3 | Feuille de route complète (les 74 lots) | `[ ]` |
| 4 | Une identité pour chacun des six déserts | `[ ]` |
| 5 | Le désert raconte le Chiendent (narration par le décor) | `[ ]` |

## Les 74 lots

### Phase A — Mesure et fondations

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 00 | Audit complet du moteur graphique actuel | `[x]` | — | Fait le 26/12 par lecture du code (section « Audit de l'existant ») ; les faiblesses visuelles restent à confirmer sur capture (lot 02) |
| 01 | Analyse des projets Three.js de référence | `[x]` | — | Fait le 26/12 : Strada, sable et dunes, lumière, ciel et roches (« Références étudiées »). Code lu, rien d'exécuté ni de mesuré |
| 02 | Constitution de scènes fixes de référence | `[x]` | 00 | Fait le 26/12 : 24 scènes (`tools/reference-scenes.json`), outil `tools/reference-scenes.mjs`, images « avant » regardées (section « Scènes de référence ») |
| 03 | Benchmarks CPU/GPU et mémoire | `[~]` | 02 | Sept mesures sur la puce intégrée de la tour (section « Mesures de performance »). `tools/bench.mjs` accepte `INTEGRATED=1` et `CORES=2`. Reste : mémoire sur un long trajet, et tout le portable |
| 04 | Création du laboratoire graphique | `[~]` | 00 | `?environment-lab`, dans la branche locale `wip/refonte` (`src/environment-lab.ts`). Vérifié sur image : panneau, changement de lieu, réglage en direct, cinq vues de diagnostic du sol, statistiques. Pas encore essayés : caméra libre, vues enregistrées, touche de comparaison, export des valeurs |
| 05 | Centralisation des paramètres environnementaux | `[~]` | 00 | `src/look.ts` dans `wip/refonte` : un « style » = ambiances du jour, air par désert, ambiance, brume, ciel, étalonnage. Le style `legacy` rend l'image du jeu publié (écart moyen ≤ 0,2 sur 255 là où le ciel ne bouge pas). À fusionner dans `main` |
| 06 | Mise en place de profils graphiques indépendants | `[x]` | 00, 05 | Un interrupteur par effet nouveau dans `?render=` (`no-cumulus`, `no-cloud-shade`, `no-creep`, `plain-sand`, `no-grade`, `no-ranges`), pour mesurer. Dans le menu, réglage « Détails du paysage » : « Tous » ou « Réduits », qui coupe les cumulus, leur ombre au sol et le sable qui rampe ; le style, les couleurs et les cirrus restent. Retenu d'une session à l'autre, ignoré par les mesures (`src/landscape.ts`, `3a68c41`). Vérifié en cliquant dans le menu (les trois effets passent à faux, le choix est mémorisé) et à l'image |

### Phase B — Direction artistique et lumière

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 07 | Définition des palettes artistiques | `[~]` | 02, 04 | Trois directions écrites et comparées (`solar`, `contrast`, `painted` dans `src/look.ts`), direction B retenue : voir « Décisions ». Air propre à chaque désert (teintes du ciel, de la brume, du soleil, part de cirrus et de cumulus). Reste la nuit et les crépuscules, encore ceux d'avant |
| 08 | Refonte de la lumière solaire | `[~]` | 07 | Soleil plus fort et plus chaud l'après-midi dans la direction retenue ; à revoir avec les crépuscules |
| 09 | Coloration des ombres | `[~]` | 07 | Ciel de l'environnement teinté (`ambient.tint`) : les ombres de toutes les matières prennent la teinte, sans coût par image. Premier réglage violet dans le style `contrast` |
| 10 | Lumière indirecte réfléchie par le terrain | `[~]` | 08 | Le sol de l'environnement prend la couleur du sable du lieu (`ambient.ground`), redessiné au plus toutes les 2 s quand on change de désert |
| 11 | Harmonisation du ciel et du sol | `[ ]` | 07, 08 | |
| 12 | Refonte du cycle jour/nuit | `[ ]` | 08, 09, 11 | |
| 13 | Colorimétrie finale et exposition | `[ ]` | 08 à 12 | |

### Phase C — Ciel et immensité

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 14 | Refonte du ciel procédural | `[ ]` | 07, 11 | |
| 15 | Plusieurs familles de nuages | `[~]` | 14 | Cumulus ajoutés aux cirrus (`src/clouds.ts`, `wip/refonte`) : voir « Expériences ». Reste : coût à mesurer, nuit, contre-jour, part de ciel couverte par désert |
| 16 | Ombres nuageuses cohérentes | `[~]` | 15 | L'ombre lit la même carte que le nuage du ciel, décalée vers le soleil : sol (aux sommets), objets du décor (un point par objet), relief lointain, véhicule et personnage. Reste : les créatures, et un contrôle au soleil rasant |
| 17 | Perspective atmosphérique | `[~]` | 07, 11 | Brume à deux teintes dans `wip/refonte` : poussière chaude près, bleu sur le relief lointain, milieu dégagé (`fog.clear`, `dust`, `blue`) |
| 18 | Voile de poussière au ras du sol | `[ ]` | 17 | |
| 19 | Amélioration du skyline et des transitions | `[~]` | 17 | Deux silhouettes de chaînes lointaines peintes dans le ciel, sous l'horizon du relief réel, réglées par désert (`ranges` dans `AIRS` de `src/look.ts`) : tables en Arizona et dans l'Outback, pics dans l'Atacama et le Mojave, presque rien au Sahara. Limite : accrochées aux points cardinaux, pas au terrain (voir « Décisions »). Interrupteur `no-ranges` |
| 20 | Refonte de la nuit | `[ ]` | 12, 14 | |
| 21 | Couchers et levers de soleil | `[ ]` | 12, 14, 17 | |

### Phase D — Matières du désert

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 22 | Génération des masques géologiques | `[ ]` | 00 | |
| 23 | Refonte du matériau de sable | `[~]` | 08, 09, 22 | Dans `wip/refonte` : grandes plages claires et sombres (une lecture de plus de la carte de bruit, très étirée), traînées dans le sens du vent (une lecture étirée 11 fois), teinte chaude qui varie. Coût à mesurer |
| 24 | Rides éoliennes multi-échelles | `[~]` | 22, 23 | Les rides marquent maintenant aussi la couleur (crêtes claires, creux sombres) : on les voit à midi. Elles suivent les traînées du vent. Reste une deuxième échelle (grandes rides de 4 m) |
| 25 | Scintillements minéraux | `[ ]` | 23 | |
| 26 | Faces d'avalanche et crêtes | `[~]` | 22, 23 | Versant sous le vent plus clair et sans rides, versant au vent un peu plus sombre, d'après la pente et la direction du vent. Pas encore d'arête nette **Génération 5 (`05ae9bb`)** : la crête est maintenant une arête dans le relief lui-même. Le versant sous le vent prend la longueur qu'il faut pour rester à l'angle de repos du sable (environ 23°) quelle que soit la hauteur de la dune ; les dunes géantes du Namib ont une crête qui passe d'un flanc à l'autre, des sommets et des cols. Le sol ne prend plus ce versant pour de la roche (`4a28fcf`). Vu sur Sahara et Namib (`bench-results/refonte/work/dunes-3`). Reste : un petit pâté rocheux au pied d'une face du Sahara |
| 27 | Gravier et surfaces pierreuses | `[~]` | 22, 23 | Cailloux du premier plan repris trois fois (voir « Expériences ») : plus clairs que leur sol, tournés vers l'œil, ombre portée. Depuis `f4bb645` les gros cailloux peints ont disparu de la carte cuite, remplacés par de vraies pierres (lot 75) ; les petits restent peints, adoucis |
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
| 36 | Sable rampant au niveau du sol | `[~]` | 33 | Des filets de sable clair courent au sol et en travers de la route quand le vent forcit, s'arrêtent sous la pluie et sur sol mouillé. Une lecture de texture. Reste : le voir en mouvement, et le lier au champ de vent unifié (lot 33) |
| 37 | Rafales localisées | `[ ]` | 33 | |
| 38 | Tourbillons et éléments emportés | `[ ]` | 33 | |
| 39 | Mirages thermiques | `[ ]` | 08 | |
| 40 | Cohérence météo, lumière et particules | `[ ]` | 33 à 39 | |

### Phase F — Géologie et composition des paysages

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 41 | Refonte visuelle des falaises | `[~]` | 08, 09, 22 | Les lits durs se dressent en parois de roche massive : colonnes légèrement bombées, fissures verticales, ligne sombre au pied. Tout dans le shader du sol, aucun triangle de plus. La silhouette, elle, change avec la génération 5 (`00f080a`, lots 44 et 45) Depuis `4a28fcf` les fissures ne sont plus à intervalle régulier : chaque joint est décalé au hasard, les colonnes ont des largeurs inégales. Les falaises lointaines sont éclairées comme des murs (`744e4a5`), ce qui rapproche leur teinte de celle du relief proche |
| 42 | Stratification géologique régionale | `[~]` | 41 | Les lits se regroupent en formations de six qui partagent une teinte : de larges bandes, des lignes fines dedans. Fini l'effet « gâteau rayé », sans toucher au relief |
| 43 | Érosion visuelle et fractures | `[ ]` | 41 | |
| 44 | Éboulis et accumulation naturelle | `[~]` | 41 | Génération 5 (`00f080a`) : au pied de chaque mur, un talus de couches tendres en gradins de 4,5 m, à 33° environ, plus haut par endroits ; gravier tout en bas ; les dunes s'arrêtent sur le talus. Reste : de vrais blocs éboulés au pied (pierres du lot 75 en plus gros) |
| 45 | Formations rocheuses remarquables | `[~]` | 41 | Génération 5 (`00f080a`) : la ligne du mur ne suit plus le pied (alcôves et caps de 140 m, contreforts de 37 m), le sommet a deux niveaux, des aiguilles se détachent. Vaut pour les portes, cirques, fentes et chutes sèches, et pour les mesas régionales (tablier, talus, corniche entaillée, second étage). Autres formes inchangées |
| 46 | Arches et surplombs | `[ ]` | 45 | |
| 47 | Canyons et grandes compositions naturelles | `[~]` | 45 | Toute modification des hauteurs, des routes ou des collisions : nouvelle génération (`gen=5`), les mondes `gen=4` restent identiques. **Vérifié le 26/12** : sol des générations 1 à 4 identique au bit près entre `main` et `wip/refonte` (3 graines × 4 générations × 6 000 points × 5 valeurs, 0 écart) |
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

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 75 | Couverture du sol en relief (pierres, touffes) | `[~]` | 23, 27 | `src/cover.ts` (`f4bb645`) : pierres à facettes et touffes sèches posées par grilles autour de la caméra (56 m), sans collision, fonction pure du lieu (rien à verser dans la génération du monde). Les pierres à moins de 27 m portent une ombre. Densité selon le gravier, la roche et le désert ; rien sur les routes, le sel, les pentes raides. Coût mesuré : 0,11 ± 0,02 ms par image sur la puce intégrée de la tour (1,5 %). `render=no-cover` la coupe. Reste : la voir à 300 km/h, blocs éboulés au pied des falaises, couper avec « Détails du paysage : Réduits » si le portable le demande **Allégé le 26/12 (`2098a2a`)** : les petits cailloux ont leur propre forme à 20 faces (80 pour les pierres) et leur propre lot, ne portent d'ombre qu'à moins de 13 m, et toutes les pierres partagent leurs sommets (éclairage à facettes calculé au pixel : 42 points par pierre au lieu de 240). Scène la plus chargée (Arizona, pied de butte) : 623 000 triangles avant, 476 000 après, même image |
| 76 | Cactus procéduraux (saguaros, cactus tonneaux) | `[~]` | 48 | `src/cactus.ts` (`08f3ffc`) : quatre saguaros et deux tonneaux fabriqués au chargement, de la famille de Pete (côtes, bras, pas de texture), deux niveaux de détail, percutables comme les arbres. Semés en génération 5 seulement, dans l'Arizona (en peuplements au pied des falaises et sur sol caillouteux) et, pour les tonneaux, le Mojave ; aucun sur le sable, le sel ou les lits de rivière. Vus dans `arizona-side-afternoon` : c'est l'image la plus « western » du lot. Reste : vert peut-être un peu vif, coût en triangles de près (982 à 1 286 par modèle) à surveiller |
| 77 | Nuit lisible | `[~]` | 08, 15 | `a828234` puis `e21b09c` : sous la lune la roche rouge restait rouge vif et le premier plan se couvrait de taches. La lune est plus bleue, les tons sombres et rouges perdent leur couleur (calcul glissé dans l'étalonnage, sans passe ni variable de plus), le relief exagéré du sable et des cailloux peints s'efface la nuit. Vu sur `border-night`, `border-road-night`, `arizona-night`. Reste : premier plan encore un peu rose face à la lune |
| 78 | Ombres précalculées du relief sans dents de scie | `[~]` | 12 | `1bf68f9`, `src/survey.ts` : l'horizon de chaque point est sondé à des distances espacées de 16 % ; le bord d'une falaise tombait entre deux sondes, vu un cran trop loin d'un point à son voisin, et son ombre finissait en créneaux. Le bord est maintenant cherché par dichotomie (3 pas) entre les deux sondes. Vu au pied du volcan de l'Atacama : les créneaux deviennent des stries douces. Coût dans les workers : mesuré avec le trajet (mesure 10) |

### Phase J — Composition des paysages (demandée le 26/12/2026)

| Lot | Intitulé | État | Dépend de | Notes |
|---|---|---|---|---|
| 79 | Arbres de Josué procéduraux | `[~]` | 76 | `2808e91` : cinq âges, coudes, rosettes. `864e63a` : plus de 10 m de haut pour les plus vieux, dans les bosquets et au bord des routes. |
| 80 | Buttes monumentales | `[~]` | 41 | `2c75aa0` : en génération 5, ce qui se regarde est rehaussé (tours de 150 à 220 m), rebord découpé en tours, aiguilles trois fois plus hautes. |
| 81 | Formations de taille intermédiaire (5 à 40 m) : chicots, tours, dômes de granit | `[x]` | 80 | `2d8f032`, `src/outcrops.ts` : rochers de 4 à 78 m posés sur le sol après les routes, quatre natures (tours et cheminées, tas de granit, dos de baleine, cônes), une par désert. |
| 82 | Regroupements naturels : amas autour d'un rocher parent, espaces vierges | `[x]` | 81 | `2d8f032` : familles (un grand rocher, ses petits alignés sur le grain du terrain), une famille au plus par case de 230 m, des districts entiers sans rien. **Portes** : une famille proche d'une route se pose à cheval dessus, un grand rocher de chaque côté. |
| 83 | Blocs de 1 à 5 m, à demi enterrés, éboulis au pied des falaises | `[~]` | 81 | `864e63a` : blocs de 1 à 5 m enfoncés de 40 % au pied de chaque rocher de taille intermédiaire (`gather()` de `src/scatter.ts`). Reste : le pied des grandes falaises. |
| 84 | Ravines et anciens lits de rivières | `[~]` | | `b8aec89`, `wash()` de `src/worldgen.ts` : les lits existants (larges et presque plats, illisibles) sont creusés d'un chenal à fond de gravier entre deux berges de 4 à 6 m, posé après les routes (une route le passe à gué). 3 à 4 % des plaines. Vu en Arizona : le lit serpente entre les rochers. Reste : arbres le long des berges, ravines au pied des reliefs. |
| 85 | Végétation regroupée selon la géologie, buissons de plusieurs mètres, densités très variables | `[~]` | 76, 83 | `864e63a` : plantes à l'abri des rochers, bosquets propres à chaque désert (un au plus par case de 176 m, par districts entiers, plus nombreux près des routes), un groupe haut tous les 130 à 770 m le long des routes goudronnées, touffes peintes dans le sol jusqu'à l'horizon (`growth` de `src/biomes.ts`). `5c7300f`, `3b86067` : de vrais **bois** (40 % des bosquets du Mojave et de l'Arizona deviennent des bois de 70 à 190 m de rayon : arbres de Josué ou saguaros par centaines, jeunes au bord, géants de 12 à 18 m au cœur). Vu sur `mojave-wood-afternoon` et `arizona-barrier-afternoon`. |
| 86 | Ruptures de terrain : gradins, petites falaises, collines | `[~]` | | `418b0ad`, `src/ledges.ts` : dans les plaines le sol monte d'un coup de 6 à 16 m le long d'une ligne sinueuse, reste plat derrière, remonte parfois une seconde fois ; pied en éboulis, rebord de roche nue. Par grandes contrées, dosé par désert (Outback et Arizona surtout, presque rien dans le Namib). Reste : collines douces. `b8aec89`, `src/ridges.ts` : **crêtes**, des lignes de reliefs de 40 à 130 m dans les plaines, posées après les routes comme les gradins. Trois familles que chaque désert dose : barres à paroi et dalles (Arizona, Sahara), collines (Atacama), chapelets de dômes (Outback, Mojave). Première version trop timide (26 m au plus, 3 % du terrain, invisible depuis la route) : refaite en grand. Les abords des monuments restent dégagés sur 520 m (une crête masquait la butte étalon). `61fb90e` : les gradins s'arrêtaient au pied des crêtes et y laissaient un fossé de 2 à 5 m que la grille du sol dessinait en dents de scie ; ils passent maintenant dessous, et le pied d'une crête s'évase dans la plaine sur une jupe d'éboulis. Dos des barres en gradins de couches, tas de granit pointus et ocre dans le Mojave. Images : section « Paysages nés avec la génération 5 » de `docs/galerie-refonte/`. Vallées et canyons : voir le lot 90. |
| 87 | Arches et rochers géants visibles de loin, route sous une arche | `[~]` | | `aa930b6` : un « géant » par case de 1 150 m (`giantIn()` de `src/worldgen.ts`), jusqu'à trois fois la taille ordinaire ; 85 % sont des arches posées à cheval sur une route goudronnée, qui passe dessous. Reste : cheminées de fée géantes. |
| 88 | Formations végétales du Chiendent : racines géantes, squelettes végétaux | `[~]` | 87 | `aa930b6` : racines géantes (arceaux noueux à épines, crosse haute à tête de chardon magenta), par districts, matière propre (`src/roots.ts`). Reste : écorce en relief de près, lueur des fleurs la nuit, racines à cheval sur une route. |
| 89 | Bibliothèque de compositions (porte, canyon sec, oasis morte, champ de granit, forêt de cactus, vallée des géants, cratère contaminé, cimetière végétal, falaise suspendue…) | `[~]` | 81 à 88 | Une partie existe déjà comme « grandes formes » (`src/features.ts`, `src/formations.ts`). Tableau des quinze compositions, de ce qui les produit et d'un lieu où voir chacune : section « Bibliothèque de compositions » sous ce tableau (27/12). Dix existent en tout ou partie ; restent oasis morte, vallée des géants, cratère contaminé, corridor du vent, falaise suspendue. |
| 90 | Routes et paysages : ce que la route révèle | `[~]` | 89 | `418b0ad` : la route garde son niveau, donc là où elle rencontre un gradin elle passe en tranchée entre deux parois de roche, à 12 à 26 m du bord. Avec les portes (`2d8f032`) et les arches à cheval (`aa930b6`), trois façons qu'a la route d'entrer dans un paysage. Reste : le terrain nivelé sur 57 à 118 m de chaque côté hors des gradins, les descentes dans une vallée. **Vallées** (26/12, nuit) : dans la génération 5, chaque rivière à sec coule désormais au fond d'une vallée de 200 à 350 m de large et de 7 à 41 m de profondeur (`VALE` dans `raw()` de `src/worldgen.ts`) ; aucune dans les mers de sable ni sur les lacs secs. En pays dur (dosé par `ledges` de la contrée), une partie de la descente se fait d'un coup : une paroi de roche nue de 3 à 20 m sous le rebord, échancrée, éboulis au pied, interrompue tous les quelques centaines de mètres pour qu'on puisse toujours entrer (`WALL`). Les routes, tracées sur ce relief, descendent dans les vallées et longent les versants. Vu sur les 30 lieux de route (`bench-results/refonte/work/vale-2r`) : route entre deux parois en Arizona (07), descente entre deux versants avec chaînes au loin dans le Mojave (29), arche à cheval en haut d'une côte (30). Le départ de chaque monde est cherché sur le relief d'avant les vallées (`seeking`), pour qu'il reste où il était. |
| 91 | Mojave : forêts de Joshua exagérés, granit, bosquets, arbres morts, lits secs, terre craquelée | `[~]` | 79, 81 | `5c7300f` : bois d'arbres de Josué avec des anciens à tronc de 2 m (modèle `joshua_f`, écorce sillonnée), lacs secs en **argile ocre craquelée** à deux tailles de plaques (réglage `cracks` par désert dans `src/biomes.ts`, lu par `src/ground.ts`), arbres morts dessus. Lieux de référence `mojave-wood`, `mojave-playa`. `ac8dce3` : **arbres morts à grande ramure** (quatre modèles `snag_*` de `src/cactus.ts`, fourches en deux ou trois, brindilles absentes de la copie lointaine) : de 4 à 13 m en groupes sur les lacs secs du Mojave, les cuvettes du Namib, au pied des rochers de l'Outback, avec de loin en loin un géant de 14 à 22 m. Vu sur `mojave-playa-afternoon`. Reste : arbre pétrifié géant comme point de repère (une nature de « géant » de plus), vue d'ensemble `mojave-afternoon` toujours terne. `cec37ba` : **arbres pétrifiés géants**, nouveau genre de point de repère (`kind: 'tree'` de `src/landmarks.ts` : tronc à contreforts, quatre à six grosses branches fourchues, cime éclatée, bois minéralisé sombre veiné d'ocre) : 60 % des géants du Mojave, 22 % de ceux de l'Outback, 45 % des points de repère ordinaires du Mojave. Vu en (9083, 16589) et (3306, 19448) du monde 177 : une silhouette d'arbre mort d'environ 80 m, lisible de très loin. Reste : le Mojave est encore pâle et monotone entre ses bois. |
| 92 | Atacama : sel polygonal marqué, lagunes turquoise, volcans noirs, reliefs multicolores, concrétions | `[~]` | | `88bede1` : lagunes turquoise de quelques centaines de mètres sur les salars (eau d'une main de profondeur, liseré de croûte blanche, reflet du ciel ; on y roule comme dans du sable), sel moins blanc et teinté de rose et de gris, polygones plus marqués, veines minérales dans la roche (soufre, rouille, vert-de-gris, cendre, violet : les chaînes deviennent des montagnes rayées), cônes de cendre à cratère à la place des pyramides, ombre sur le sel qui n'est plus bleu vif. `16e240d` : volcans refaits (lave noire dès le pied, côtes et ravines, cratère ébréché, épaule d'un ancien évent, sommet de roche brûlée aux couleurs minérales, calotte blanche sur les grands), lagunes en chapelets de bassins de 100 à 400 m (la première version noyait 800 m de salar), eau laiteuse qui garde son turquoise vue de côté, ciel d'altitude plus profond et brume bleutée, lave noire aussi dans les lointains. La scène `atacama-volcano` est déplacée sur la rive d'un bassin. Ce changement de relief a déplacé des routes de l'Atacama en génération 5 (une route passe maintenant devant le volcan). Reste : concrétions sur le sel, sel encore très clair à midi. `b8aec89` : collines peintes au bord des salars (les crêtes de l'Atacama sont des collines tendres dont la roche porte les veines minérales), jaune et prune un peu adoucis. `2ddab3a` : **champs de concrétions de sel** (tours crème noueuses de 1 à 12 m par dizaines sur les salars, un colosse de 11 à 23 m ici et là : modèles `tufa_a` à `tufa_d` de `src/cactus.ts`, semés par districts et près des routes dans `src/scatter.ts`), **croûte de sel jusque sur les routes des salars** (la route n'est plus bordée de sable rose : `place()` de `src/worldgen.ts` rend à la chaussée le sel que l'atlas lui retire), lieu de référence `atacama-volcano` déplacé au bord d'une lagune face à une montagne rayée (-1952, -14275). Constat du 27/12 : sur 50 triangles de routes de l'Atacama du monde 177, un seul porte un volcan et aucun salar n'en a (une forme sur cinq seulement peut se poser sur le sel) ; l'ancienne scène « volcan » montrait une colline. `73d2af8` : **volcans de l'Atacama** : en génération 5, un triangle de routes resté vide retente sa chance pour un volcan (3 chances sur 4 sur un salar, un peu moins d'une sur deux ailleurs ; jamais dans le triangle du départ ni dans un triangle traversé par le rail) : `shapeIn()` de `src/worldgen.ts`. Le monde 177 passe d'un volcan à sept, dont six sur le sel au-dessus des lagunes ; points de départ des mondes 42, 177 et 7 inchangés. Les champs de tours de sel évitent la calotte blanche des volcans (`src/scatter.ts`). Lieu `atacama-volcano` replacé devant l'un d'eux (-1195, -14740), trois lieux de référence ajoutés (`804b195`) : `atacama-root`, `atacama-towers`, `mojave-stonetree`. Reste : le cône se lit gris-olive plutôt que noir à un kilomètre, l'eau des lagunes est trop lisse, la chaussée s'efface par plaques sales sous le sel. |
| 93 | Namib : dunes gigantesques, crêtes fines, panaches de sable, bassins blancs, arbres noirs | `[~]` | 26 | `c202cd3` : **vleis** (cuvettes d'argile blanche fermées par les dunes : une ellipse de 190 à 330 m par case de 2 000 m dans les contrées à cuvettes, `vlei()` de `src/worldgen.ts` ; les dunes s'abaissent vers la rive, le fond descend de 3 m), **forêt d'arbres morts** sombres semée directement sur l'argile (`src/scatter.ts`), dunes rehaussées de 36 % par endroits le long de leur crête. Le sel est retiré de tout sol qu'une route ou une grande forme a relevé (l'argile blanche grimpait sur les talus). `cec37ba` : plus d'argile sur une colline de roche, lieu de référence `namib-dunes` posé sur un vlei (105, 1659 du monde 177). Vu : forêt noire sur argile craquelée blanche, dunes orange derrière ; c'est l'image du Namib. Reste : panaches de sable sur les crêtes, mur de dunes plus haut derrière les vleis ; aucun vlei n'apparaît dans les 30 routes tirées (les routes passent à côté). |
| 94 | Outback : fin du « champ labouré », terre rouge compacte, gravier, argile craquelée, herbes jaunes | `[~]` | | `aa930b6` : rides du sable par plaques et dosées par désert (`ripples` de `src/biomes.ts`). `864e63a` : termitières de 1 à 8 m, spinifex. `d5e77ce` : **sol dur** (réglage `pavement` par contrée dans `src/biomes.ts`, lu par `raw()` en génération 5) : un peu plus de la moitié des plaines de l'Outback devient une nappe de terre rouge tassée semée de gravier et de pierres, sans rides, et le cœur des plus larges nappes une **cuvette d'argile craquelée** couleur terre cuite (plus de sel blanc dans l'Outback) ; la moitié de cette dose en Arizona. Touffes dorées. Rides du sable deux fois plus basses et plus rares hors des mers de dunes. Vu en plein Outback (`bench-results/refonte/work/pave-5d`, `pave-6d`) et sur `outback-afternoon` : le « champ labouré » a disparu. `b9edcc4` : une cuvette ne grimpe plus sur le talus d'une butte (elle s'efface là où une grande forme a relevé le sol), touffes peintes estompées à moins de 70 m (de près, on voyait des disques plats). Reste : dos de baleine en roche sombre, premier plan vide de `outback-afternoon`. |
| 95 | Nuit de cinéma : falaises et cactus moins éclairés, lune stylisée, voie lactée, brume basse, lueurs | `[~]` | 77 | `16e240d` : moins de lumière du ciel (`ambient.night` 1,2 au lieu de 2,3), exposition de nuit 1,5 au lieu de 1,8, lune plus bleue ; tout ce qui est sombre et n'est pas bleu part vers un gris froid (`src/grade.ts` : avant, seul le rouge y partait, et les cactus restaient vert fluo) ; les parois raides sont assombries de nuit dans le shader du sol (une falaise face à la lune basse était l'objet le plus clair de l'image) ; phares posés plus haut et plus longs (le faisceau rasait le sol et mourait à 15 m, il porte à 60 m). Reste : voie lactée, contre-jour de lune, lueur des fleurs du Chiendent, brume basse. |
| 96 | Strates moins régulières, surplombs | `[~]` | 41 | `61fb90e`, `src/ground.ts` : les couches peintes sur la roche ne sont plus de niveau, elles ondulent et pendent d'un côté puis de l'autre (trois ondes de 500 m à 3 km, 7 à 11 m d'amplitude). Vu sur la butte étalon : les bandes se courbent sans se décoller des gradins de la paroi. Reste : surplombs (le sol est une grille de hauteurs, un surplomb demande un objet posé). |
| 97 | Trente lieux tirés au hasard le long de plusieurs trajets, caméra de conduite | `[x]` | | `2d8f032` : `tools/reference-scenes.mjs --roads 30` (cinq lieux de route goudronnée par désert du monde 177, tirage déterministe), `--drive "x,z,cap"` pour un lieu choisi. Mesure la qualité moyenne du monde, pas ses meilleurs endroits. |
| 98 | Arbustes en relief autour de la caméra (ajouté le 27/12) | `[~]` | 75 | `85dafe6`, **WIP** : `src/cover.ts`, deux lots d'instances des mêmes arbustes (feuillage à moins de 70 m, silhouette jusqu'à 240 m), par contrées et fourrés, dosés par désert, hors des lieux construits. Reste à vérifier : six déserts, nuit, relais à 70 m, vitesse ; coût non mesuré. |

### Bibliothèque de compositions (lot 89) : où en est chacune

Les quinze compositions demandées le 26/12, ce qui les produit dans le code et un endroit où la voir (monde 177,
génération 5, coordonnées en mètres depuis le départ ; `tools/reference-scenes.mjs --drive "177:x,z,cap"`).
« À relever » : la composition existe mais aucun lieu n'a encore été noté ; rien n'est inventé ici.

| Composition | État | Ce qui la produit | Où la voir |
|---|---|---|---|
| Porte du désert | faite | Familles de rochers posées à cheval sur une route (`gate()` de `src/outcrops.ts`), crêtes franchies par une brèche (`ridge()`), routes en tranchée dans les gradins | `outback-walls` (11399, 10199), `namib-start` (0, -420) |
| Canyon sec | en partie | Vallées de 200 à 350 m de large au fond desquelles coule un lit à sec (`VALE` de `raw()`), parois de roche par endroits | `border-road` (monde 42 : 5934, -789) |
| Oasis morte | à faire | Les points d'eau bordés d'arbres existent (`world.atlas.around`), pas leur version desséchée | |
| Champ de granit | faite | Tas de blocs en familles (`pile` de `src/outcrops.ts`), dômes en chapelets (`beads` de `src/ridges.ts`) | `mojave-heaps` (9664, 21300) |
| Forêt de cactus | faite | Bois de 70 à 190 m de rayon, géants au cœur (`gather()` de `src/scatter.ts`) | `mojave-wood` (10508, 21759) ; saguaros : à relever |
| Arche monumentale | faite | Un géant par case de 1 150 m, 85 % d'arches à cheval sur une route (`giantIn()`) | `arizona-side` (9200, -6344), `sahara-ridge` (-9916, 1920) |
| Ancienne rivière | faite | Chenal à fond de gravier entre deux berges (`wash()`), passé à gué par les routes | à relever (vu en Arizona) |
| Cirque rocheux | faite (ancienne) | Grande forme `cirque` (`src/features.ts`), rehaussée en génération 5 | `arizona-cirque` (12732, -15839) |
| Dune cathédrale | en partie | Dunes de la génération 5 à crête vive, rehaussées de 36 % par endroits ; pas encore de dune isolée hors d'échelle | `namib-dunes` (105, 1659) |
| Mer de sel | faite | Salars à polygones, lagunes turquoise (`lagoon()`), champs de concrétions (`tufa_*`), croûte jusque sur la route | `atacama-volcano` (-1952, -14275), `atacama-lagoon` (966, -13740) |
| Vallée des géants | à faire | | |
| Cratère contaminé | à faire | Les racines géantes du Chiendent existent (`src/roots.ts`), pas le cratère vers lequel elles convergent | racine géante près de (255, -13860) |
| Cimetière végétal | en partie | Forêt d'arbres morts sur les vleis du Namib, arbres morts sur les lacs secs, arbres pétrifiés géants | vlei (317, 1447), `mojave-playa` (5250, 18150), arbre pétrifié (9083, 16589) |
| Corridor du vent | à faire | | |
| Falaise suspendue | à faire | Le sol est une grille de hauteurs : un surplomb demande un objet posé (lot 96) | |

## Audit de l'existant (lot 00)

Audit fait le 26/12/2026 sur `8461f0f`, **par lecture du code seulement** : rien n'a été lancé, donc tout ce qui touche à
l'aspect de l'image est déduit et reste à confirmer sur capture. Rapport complet (660 lignes, numéros de ligne, palettes
exactes, commandes) hors git : `bench-results/refonte/audit-rendu.md`.

### Comment une image est faite aujourd'hui

- **Une seule passe, sans post-traitement.** `THREE.WebGLRenderer` dessine droit dans le canevas ; lumière, brume, tone
  mapping ACES et conversion sRGB sont calculés dans le shader de chaque matière (`src/main.ts:156-179`). Il n'existe ni
  bloom, ni étalonnage, ni occlusion ambiante, ni filtre temporel. Ajouter un effet « en post » veut dire créer une chaîne
  qui n'existe pas et perdre le lissage des bords du canevas (MSAA, 2,2 ms de carte graphique aujourd'hui).
- **Passes en plus** : la carte d'ombres (une seule, 2 048², 50 m de côté autour du véhicule), les traces de pneus, un
  rétroviseur par image en vue conducteur, un flou radial pendant le boost.
- **Résolution** : réglage auto / 100 / 75 / 50 %, le mode auto descend par paliers quand la carte graphique est la cause
  (`src/resolution.ts`). Une reconstruction avec accentuation existe (`?render=sharp`) mais n'est pas le chemin par défaut.
- **La brume est mélangée après le tone mapping**, dans l'espace d'affichage : le projet tone-mappe lui-même la couleur de
  brume avant le mélange (`src/sky.ts:62-78`). Ces retouches sont faites dans les morceaux de shader communs de three.js :
  y toucher change toutes les matières du jeu d'un coup.
- **Toute matière nouvelle doit entrer dans la mise en chauffe** (`src/warmup.ts`), pour l'écran et pour le rétroviseur,
  sinon sa première apparition gèle l'image de 50 à 350 ms.

### Terrain et sol

- Un worker calcule trois niveaux emboîtés (mailles de 2, 4 et 8 m ; portées 280 m, 560 m, distance de vue), avec érosion,
  ombres du relief et parts des déserts. Budget : environ 160 à 176 ms de calcul par seconde à 300 km/h.
- Une feuille de terrain = un appel de dessin. Le sol est **un seul shader procédural très chargé**, en trois paliers de
  distance (près jusqu'à 130 m, milieu jusqu'à 300 m, loin au-delà) et 6 programmes en tout. Presque toute la richesse de
  l'image, et presque tout son coût par pixel, sont là : chaque couche ajoutée au palier proche se paie sur la moitié
  basse de l'écran.
- Au-delà de 300 m, le sol n'a plus ni rides ni microrelief : seulement couleurs, strates, routes et ombres précalculées.
- Les parois sont des mailles étirées dont le détail vient de bruits calculés (jusqu'à une vingtaine par appel, deux
  appels par pixel de roche proche) : c'est déjà le poste le plus cher par pixel de roche.

### Lumière et ombres

- **Une seule lumière directionnelle** sert au soleil puis à la lune. Pas de lumière d'ambiance : l'indirect vient d'une
  carte d'environnement faite du ciel et d'un disque de sol de couleur fixe (`0xb98450`), la même dans les six déserts.
- **Ombres dynamiques sur 25 m seulement.** Au-delà, les ombres du relief sont précalculées par sommet dans le worker
  (l'heure où le soleil atteint le point et celle où il le quitte) : gratuites à l'affichage, mais portée de 260 m, finesse
  de la maille, rien sous la lune.
- **Les ombres de nuages n'existent que pendant certains événements**, et ne correspondent pas aux nuages dessinés.
- **L'ombre n'a pas de couleur à elle** : aucune teinte violette ou bleutée n'est pilotée.

### Ciel, brume, lointains

- Le ciel est un dégradé peint (pas de diffusion atmosphérique), avec une seule famille de nuages : des cirrus cuits au
  démarrage dans un masque de 2 048².
- **Une seule table de couleurs pour les six déserts** (`MOODS`, `src/daylight.ts:37`), indexée par la hauteur du soleil.
  La seule valeur d'atmosphère propre à un désert est sa visibilité.
- Brume linéaire, d'une couleur par direction (celle de l'horizon derrière) ; pas d'effet de hauteur pour le sol proche,
  pas de bleuissement des lointains.
- Silhouettes lointaines jusqu'à 6 km : un point tous les 64 m, une teinte par sommet, sans strates.

### Vent, météo, décor

- **Le vent n'a pas de source commune** : une douzaine de directions indépendantes (dunes, rides, nuages, ombres de
  nuages, plantes, tempête), dont la plupart écrites en dur. Quand un front fait tourner le vent, seules les traînées et la
  pluie suivent.
- Météo des événements : murs de sable, pluie, brume, tourbillons, cendres, éclairs, faits de cartes transparentes triées
  sur le processeur (1 400 au plus).
- **La même végétation dans les six déserts** : cinq arbres, deux buissons, cinq rochers, une branche, d'espèces d'Afrique
  australe. Aucun cactus. Seule la densité change.
- Deux sortes de repères rocheux en volume (arche, rocher-champignon). Tout le reste du relief est un champ de hauteurs :
  pas de surplomb.

### Ce qui casse les anciens liens

`tools/test-links.mjs` compare des empreintes des mondes existants. **Changer le relief, l'érosion, le calcul des ombres
précalculées, la répartition roche / sel / gravier, les repères rocheux ou le placement de la végétation les casse**, même
si l'intention est purement visuelle : il faut alors une génération 5, qui garde l'ancien chemin pour les générations 1 à 4.
**Shaders, palettes, ciel, brume et lumière ne touchent à rien de cela.** Le parcours de mesure est écrit pour la
génération 3 : une génération 5 ne serait mesurée qu'en le demandant.

### Les dix faiblesses, par ordre de rendement

1. Une seule atmosphère pour six déserts : des couleurs de ciel, de brume et de soleil par désert ne coûtent que des
   valeurs passées au shader.
2. Brume simple : une courbe exponentielle, une densité selon la hauteur et une teinte selon la distance s'ajoutent en un
   seul endroit.
3. Ombres courtes et sans couleur : une teinte d'ombre pilotée, puis des ombres de nuages permanentes liées au ciel.
4. Rebond de lumière de la même couleur partout : prendre la couleur du sol du lieu.
5. Sable sans réponse à la lumière : teinte selon la face au vent, lueur de crête, scintillement de près.
6. Roches décrites par un champ de hauteurs : travailler la silhouette et les strates plutôt que le microrelief.
7. Même végétation partout : un jeu de modèles par désert (le placement est dans les empreintes : génération 5, ou
   remplacement modèle pour modèle).
8. Une seule famille de nuages : d'autres canaux dans le masque déjà cuit.
9. Vent sans source commune : un seul bloc de valeurs lu par le sol, les plantes, le ciel et la tempête.
10. Lointains plats et pas d'étalonnage : strates dans les silhouettes, étalonnage glissé dans le tone mapping des
    matières plutôt qu'une passe en plus.

### Outils déjà là

`tools/shoot-deserts.mjs` (six déserts, deux vues, par heure), `tools/compare.mjs` (avant / après et image des écarts),
`tools/live.mjs` (le vrai jeu qui tourne), `tools/check-events.mjs` (météo forcée), `npm run ride`, `window.__game`. Deux
pièges : leurs mondes par défaut sont les générations 1 à 3 (passer `--gen 4`), et les deux premiers dessinent une image à
la main sans faire tourner la boucle du jeu (silhouettes lointaines, météo et brume peuvent manquer : à contrôler sur la
première planche). Les pages `creature-lab.html` et `audio-lab.html` donnent le modèle d'un `environment-lab.html`.

### Non lu ou non trouvé

`src/menu.ts`, `src/sites.ts` et les modèles de lieux n'ont pas été lus. Aucune mesure n'existe sur la machine de
référence, ni du coût isolé du ciel, de la brume, du sol par palier ou des particules : à mesurer avant de toucher à
chacun.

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

### Sable et dunes (lu le 26/12/2026 ; rapport complet hors git : `bench-results/refonte/ref-sable.md`)

Sources réellement lues : le dépôt Directed Desert (MIT, lu en entier pour le sable et le vent), l'article et la démo de
The Desert Dunes (**aucune licence** : idées seulement, aucune ligne ni palette à reprendre), les notes de l'orateur de la
conférence « Sand Rendering in Journey » (SIGGRAPH 2012), les tutoriels d'Alan Zucconi (libres avec crédit), le jour 19
du Codevember 2026 de mrdoob (MIT). Rien n'a été exécuté. Les deux projets de dunes sont en WebGPU, mais ce qui nous
intéresse n'en dépend pas : ce sont des calculs de pixel ordinaires.

Le sable complet de Directed Desert compte une quarantaine de bruits par pixel au premier plan : hors de portée d'une
puce intégrée. On en prend les idées une à une, chacune mesurée seule. Classement effet / coût :

1. Un masque « face d'avalanche » et une exposition au vent par sommet, calculés dans le worker : coût quasi nul à
   l'affichage, et il débloque la teinte, les stries et la coupure des rides. (Attribut en plus : pas dans les empreintes
   si l'on n'altère pas les champs existants, à vérifier.)
2. La diagonale des carreaux du maillage alignée sur les crêtes : supprime les dents de scie des arêtes, coût nul.
3. Ombres chaudes (rebond du sable) et ciel bleu d'en haut : une dizaine d'opérations.
4. Lueur de crête à contre-jour et reflet large : « la moitié de l'ambiance ».
5. Microrelief coupé dans l'ombre et sur les pentes raides : corrige des points parasites.
6. Diffus contrasté réglable (de Lambert vers celui de Journey).
7. Rides enrichies (second train, fourches, profil dissymétrique) : une ou deux octaves, pas trois.
8. Fondu des rides et du grain selon la vitesse : aucune source n'en parle, toutes sont pensées pour un marcheur. Nos
   rides de 42 cm clignotent dès 23 km/h en travers : indispensable chez nous.
9. Sable rampant dans le shader du sol : le meilleur effet de vent sans transparence.
10. Brume par canal de couleur ; panaches aux grandes crêtes en boîtes instanciées (à mesurer) ; argile craquelée par
    texture ; scintillements par empreinte de pixel (cher : de près, à basse vitesse, face au soleil).

Pièges relevés chez leurs auteurs : jamais de tramage par pixel sans filtre temporel ; un reflet étroit lu en un point
clignote ; toujours fondre un effet vers zéro avant de sauter son calcul ; loin de l'origine les bruits fins perdent leur
précision (replier la position avant de la multiplier : notre monde est infini) ; un hachage par sinus ne donne pas le
même nombre dans le shader et sur le processeur ; `temps × vitesse` saute quand la vitesse change (accumuler la distance
sur le processeur) ; mesurer en alternance, machine chaude.

### Lumière, ciel et roches (lu le 26/12/2026 ; rapport complet hors git : `bench-results/refonte/ref-lumiere-ciel-roches.md`)

Sources réellement lues, toutes sous licence MIT (le code, pas les ressources : aucune n'est reprise) : folio-2025 de Bruno
Simon (cycle du jour, brouillard, matériau, lumière), pmndrs/sky (brouillard de hauteur, paramètres d'atmosphère), le labo
de roches et de falaises de Max Liebscher (champ de distance, maillage, matériau), three-stylized et son amont
stylized-components (herbe, dôme de ciel). Rien n'a été exécuté ni mesuré.

Trois affirmations du document d'idées se sont révélées fausses à la lecture : le labo de roches n'a ni coulures, ni
arêtes éclaircies, ni occlusion de cavité, ni niveaux de détail ; three-stylized ne contient que de l'herbe et des fleurs
(ni rampes de tons, ni lumière de contour) ; le « brouillard bicolore » de folio est un dégradé collé à l'écran pour une
caméra fixe, inutilisable avec une caméra de poursuite. Et pmndrs/sky exige WebGPU : on n'en garde que des formules.

Classement effet / coût :

1. **Ombre teintée** (folio) : une surface à l'ombre n'est pas assombrie, elle glisse vers « sa couleur × une couleur
   d'ombre ». Un fondu et un mélange par pixel, aucune texture. Une lumière d'ambiance ne peut pas produire cet effet : il
   passe par le shader, et le point d'accroche existe déjà chez nous (`dimSun()` dans `src/ground.ts`). À faire en premier.
2. Brume à deux teintes selon la distance (proche, lointaine) : donne les plans colorés, coût nul.
3. Brouillard de hauteur en formule fermée : les sommets émergent, les pieds se voilent ; deux exponentielles par pixel.
   Un brouillard exponentiel n'atteint jamais 100 % : garder un rideau avant la limite du terrain chargé.
4. Strates en altitude sur les faces raides : identité western immédiate, quatre sinus ou une lecture d'une rampe peinte.
5. Ciel : zones côté soleil et côté opposé, étoiles en sprites, tramage après le tone mapping. Le ciel du jeu a déjà la
   bonne architecture.
6. Roches en champ de distance, cuites hors ligne ou au chargement puis instanciées : effet majeur sur les silhouettes
   (3 000 à 8 000 triangles et un appel de dessin par masse), mais environ 2,65 s de calcul par forme : jamais en roulant.
7. Occlusion de cavité et arêtes éclaircies cuites en couleurs de sommet : absent des sources, à concevoir ; coût nul à
   l'affichage.
8. Vent à deux sinus × hauteur² et translucidité à contre-jour sur les touffes.
9. Taux de brouillard par canal de couleur : les lointains changent de teinte.

Écartés : diffusion atmosphérique complète, volume de brume, matériau de roche à 9 lectures par pixel, étoiles et nuages
procéduraux par pixel, filtres de peinture plein écran, génération de roches pendant la conduite.

Valeurs lues, à prendre comme points de départ et non comme palette : dans le préréglage de jour de folio, lumière
`#ffd2c2` et ombre `#6d3fff` (l'ombre contient 1,5 fois plus de bleu que la lumière) ; l'ombre y vaut 12 % de la luminance
éclairée le jour et 35 % à l'aube. Constante de toutes les sources : la nuit n'est jamais noire, et l'ombre a une teinte
complémentaire de la lumière. Brouillard de hauteur calculé pour notre échelle : une densité d'environ 1,2 par kilomètre
et une hauteur d'échelle de 120 m voilent à 51 % le pied et à 34 % le sommet d'un relief de 150 m situé à 600 m.

Pièges : `smoothstep` à bornes inversées (résultat non défini) ; mots réservés du langage de shader (`sample`, `flat`,
`filter`, `half`…) ; mesurer la distance du brouillard le long du rayon, pas en profondeur de vue ; ne pas lire le ciel
exactement sur l'horizon ; base des roches toujours enfouie.

## Scènes de référence (lot 02)

**24 scènes, toujours les mêmes, photographiables depuis n'importe quel build** : `tools/reference-scenes.json` (les lieux
et les scènes) et `tools/reference-scenes.mjs` (l'outil). Le vrai jeu tourne sur la carte graphique de la tour, sans
interface, sans créatures, sans événement au hasard ; l'outil place le véhicule, attend que le terrain soit chargé, règle
l'heure et prend l'image en 1920 × 1080.

```sh
node tools/reference-scenes.mjs --list                                            # ce que contient la bibliothèque
node tools/reference-scenes.mjs bench-results/refonte/avant --build bench-results/builds/refonte-avant
npm run build && node tools/reference-scenes.mjs bench-results/refonte/apres       # le build courant (dist)
node tools/reference-scenes.mjs out --only arizona-afternoon,border-on-foot       # quelques scènes seulement
node tools/reference-scenes.mjs out --scout "177:14107,-3593" --away 520          # un lieu vu de huit côtés, pour choisir un cadrage
```

Chaque passage écrit une image par scène, une planche `sheet.jpg` et `scenes.json` (lieu, cap, heure, vue, appels de
dessin, triangles, portée de la brume : de quoi distinguer une vraie image d'une scène cassée).

| Besoin de la mission | Scènes |
|---|---|
| Midi | `namib-noon`, `arizona-noon`, `atacama-noon` |
| Fin d'après-midi | `arizona-afternoon` (contre-jour, **la scène de travail**), `arizona-side-afternoon` (éclairage de côté), `sahara-afternoon`, `outback-afternoon`, `mojave-afternoon`, `border-afternoon` |
| Coucher, crépuscule, matin | `arizona-sunset`, `atacama-dusk`, `sahara-morning`, `namib-dunes-evening` |
| Nuit | `arizona-night` |
| Tempête | `sahara-storm` (mur de sable forcé, l'image attend qu'il arrive) |
| Vue au sol | toutes les scènes `ground` (caméra à 1,7 m, devant le véhicule : le paysage seul) |
| Depuis le véhicule | `outback-cabin` (poste de conduite), scènes `chase` (caméra du jeu) |
| Vue aérienne | `arizona-air`, `namib-dunes-air` (70 m de haut) |
| Pete à pied | `border-on-foot` |
| Véhicule en mouvement | `namib-moving` (144 km/h après 9 s d'accélération) |
| Plusieurs déserts | les six, plus la frontière Arizona / Mojave (`border-*`, monde 42) |
| Résolution interne réduite | `border-half-resolution` (50 %) |

État « avant » : le build publié `adc7993`, recopié dans `bench-results/builds/refonte-avant` (hors git ; il se refait par
`git worktree add <dossier> adc7993 && npm run build`). Images dans `bench-results/refonte/avant/` (hors git).

### Ce que montrent les images « avant » (regardées le 26/12/2026)

Les faiblesses annoncées par l'audit se voient, et quelques-unes s'y ajoutent.

1. **De jour, tout est pâle.** Un voile de cirrus blancs couvre presque tout le ciel, la brume d'horizon est blanche, le
   sable et la roche sont délavés : l'image manque de contraste et de couleur entre 9 h et 17 h. Les scènes du soir
   (`arizona-sunset`, `atacama-dusk`) sont au contraire déjà fortes, presque trop violettes au crépuscule.
2. **Les ombres n'ont pas de couleur.** La face à l'ombre d'une butte est seulement plus brune ; aucune teinte bleue ou
   violette ne répond à la lumière chaude.
3. **Les buttes ressemblent à des gâteaux rayés.** Formes de tambour très régulières, strates horizontales parfaites, pied
   posé net sur le sable, sans éboulis ni cassure. Le monolithe de l'Outback, avec ses flancs cannelés, est la forme la
   plus convaincante.
4. **Le sable est une nappe de couleur unie.** Rides visibles seulement de près, pas de crête marquée, pas de différence
   entre face au soleil et face à l'ombre sur les dunes de jour.
5. **Le Mojave se confond avec le Sahara pâle** (beige-gris), et la plaine de la frontière Arizona / Mojave est vide : une
   route, des poteaux, rien d'autre.
6. **Ce qui marche déjà** : les lointains en couches de brume du Sahara, les cuvettes blanches du Namib, les
   rochers-champignons et les arches en premier plan, la nuit bleue.

## Critique indépendante du 26/12/2026 (avant le jalon 2)

Un sous-agent sans mes conclusions a reçu le cap artistique et les deux séries d'images (`bench-results/refonte/avant/`
et `milestone2-b/`, 30 scènes du build `refonte-j`). Son verdict : **« à moitié convaincant »**. La couleur et
l'atmosphère sont réellement refaites (ciels, ombres colorées, brume, crépuscule, nuit), mais le monde a les mêmes
formes qu'avant : « un bel étalonnage posé sur le même relief ». Publiable comme étape, aucune image cassée.

Ses défauts, du plus grave au moins grave, et ce que j'en fais :

| # | Défaut | Nature | Suite donnée |
|---|---|---|---|
| 1 | Silhouettes sans caractère : mesas en troncs de cône lisses, sans éboulis ; dunes sans arête | relief | **À faire, c'est le chantier suivant** (génération 5 : falaise puis talus, éboulis, crêtes de dunes) |
| 2 | Premiers plans vides : 45 à 55 % de l'image en sol nu, aucun plan intermédiaire | composition | **À faire** : pierres et plantes en vrai relief, ravines |
| 3 | Roche lue comme de la brique ou de la frange (rainures trop régulières, joints en « code-barres ») | matière | À faire avec le lot 41 / 42 |
| 4 | Midi raté : sable « vieux rose terne » | lumière | **Corrigé** (`c00a35b`) : c'était l'ombre d'un nuage, voir « Expériences » |
| 5 | Identités inégales : Mojave sans caractère, Atacama générique à midi | couleur, relief | À faire (phase 4) |
| 6 | Soleil bas et nuit : cheminées orange vif, buisson fluo, tronc mort lilas | lumière | **Corrigé en partie** : plantes (`ec9bc70`), rochers posés (`501879a`). Reste le tronc mort |
| 7 | Désert immobile ; tempête devenue un voile uniforme | vie | Tempête **corrigée** (`da449b8`) ; panaches et sable sur les crêtes à faire (phase E) |
| 8 | Vu du ciel ou de loin : sol flou, taches en gros pixels, ombres en dents de scie | matière | Taches **corrigées** (`5c54774`) ; le reste à faire |
| 9 | Cailloux en autocollants | matière | À faire avec le défaut 2 (vraies pierres) |
| 10 | Route : ombres bleu cobalt sur le bitume | couleur | **Corrigé** (`cf8bdd3`) |

Ce qu'il juge réussi : les ciels, la profondeur atmosphérique (mesas bleues étagées), la lumière rasante sur la roche,
Pete « chez lui » dans le paysage, les nuits lisibles. Plus belles scènes : `outback-afternoon`, `border-road-ground`,
`arizona-side-afternoon`. Plus faibles : `atacama-noon`, `mojave-afternoon`, `namib-dunes-air`.

Artefacts qu'il signale et qui existaient déjà avant la refonte : une « mesa fantôme » translucide et un plateau
coupé par une couture verticale dans les lointains des scènes `border-*` (jonction entre le sol réel et le relief
lointain) ; à reprendre avec le lot 19.

**Décision : pas de publication tout de suite.** Le jalon 2 s'appelle « première refonte artistique convaincante » et
la scène de la frontière doit être exceptionnelle : il faut d'abord répondre aux défauts 1 et 2.

## Mesures de performance

Toutes ces mesures sont prises sur **la puce intégrée de la tour** (AMD Radeon du Ryzen 7 7700X, Chrome sous Windows,
deux cœurs laissés au navigateur). **Ce n'est pas le portable de référence** (Intel UHD 620), qui est plus lent : elles
disent ce qu'un changement coûte en proportion, pas le nombre d'images par seconde que Guillaume verra.

La méthode qui tranche est le trajet (`npm run ride` : 3 km à 300 km/h, vue à 1 200 m, demi-résolution, le vrai jeu).
Le banc à l'arrêt (`tools/bench.mjs`, pleine résolution) varie de 5 à 10 % entre deux passages identiques : il ne
départage pas des écarts de cette taille.

**Piège découvert à la mesure 4 : la puce a deux régimes.** Le même build, mesuré plusieurs fois de suite, donne tantôt
un temps, tantôt un autre plus long de 0,4 ms (7 %) à demi-résolution, de 0,9 ms (6 %) en pleine résolution (mesure 6 :
le même build deux fois, 15,4 à 15,6 ms ou 16,4 ms). Dans un régime donné, deux passages se tiennent à 0,1 ms près.
Cause inconnue : ce ne sont ni les événements au hasard (mesure 5, sans eux : pareil), ni la passe de flou prise un
temps pour témoin (elle bascule aussi, mais pas en même temps). Conséquences :

- **comparer le passage le plus rapide de chaque variante** (ou régime contre régime), jamais des moyennes ;
- **cinq passages par variante**, pour être sûr d'en avoir au moins un dans le régime rapide ;
- un écart inférieur à 0,15 ms (2 %) ne se lit pas ;
- les lectures des mesures 1 et 2 ci-dessous sont en partie fausses pour cette raison : voir la mesure 7, qui les corrige.

**Mesure 1, 26/12 vers 12h45 (`bench-results/ride-refonte-1`) — avec les créatures, trois passages.**

| | jeu publié (`4ccae52`) | refonte, ancien style | refonte, style contrasté |
|---|---:|---:|---:|
| Images par seconde | 106,9 | 98,8 (−8 %) | 97,7 (−9 %) |
| Carte graphique, la scène (ms par image) | 6,3 | 6,9 | 7,2 |
| JavaScript par image (ms) | 4,4 | 4,8 | 4,7 |

L'écart de l'ancien style ne se retrouve pas sans les créatures (mesure 2) : il vient de ce que fait la horde d'un
passage à l'autre (corps au sol, donc physique et dessin), pas du décor. Compté à part sur les deux builds, quatre
trajets chacun : 20 à 38 corps éveillés en moyenne selon le passage, sans écart entre les builds. **À retenir : mesurer
le décor avec `render=no-zombies`, et ne comparer deux builds avec créatures que sur cinq passages ou plus.**

**Mesure 2, 26/12 de 13h05 à 13h35 (`bench-results/ride-refonte-2`) — sans créatures, un interrupteur par effet.**

| Variante | Scène (ms par image), les trois passages | Lecture |
|---|---|---|
| jeu publié | 6,58 · 6,58 · 6,65 | référence |
| refonte, ancien style | 6,46 · 6,50 · 6,63 | le sable retravaillé, les strates en formations et le sable qui rampe ne coûtent rien de mesurable |
| … sans les teintes du sable (`plain-sand`) | 6,31 · 6,38 · 6,75 | dans le bruit |
| … sans le sable qui rampe (`no-creep`) | 6,21 · 6,65 · 6,75 | dans le bruit |
| refonte, style contrasté | 7,41 · 7,46 · 7,46 | **+13 %** : c'est le style qui coûte, pas le sol |
| … sans les cumulus (`no-cumulus`) | 6,75 · 7,19 · 7,28 | environ un tiers du surcoût |
| … sans l'ombre des nuages (`no-cloud-shade`) | 6,83 · 6,84 · 7,31 | environ un tiers |
| … sans l'étalonnage (`no-grade`) | 6,76 · 6,82 · 7,30 | environ un tiers |

Commande :

```sh
R=bench-results/builds/refonte-b
INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2" VARIANTS="avant@bench-results/builds/chiendent-final?render=no-zombies contraste@$R?look=contrast&render=no-zombies sans-cumulus@$R?look=contrast&render=no-zombies,no-cumulus" npm run ride
```

**Correction (mesure 7) : la ligne « ancien style » de ce tableau est trompeuse.** Les trois passages du jeu publié
étaient dans le régime lent, ceux de la refonte dans le régime rapide. En réalité la branche coûte déjà 7 % dans
l'ancien style.

**Ce qui a été allégé ensuite.**

- Cumulus : la pente de la densité est écrite dans la carte (canaux vert et bleu), le ciel ne la relit plus ; quatre
  tranches au lieu de cinq (comparées de près, `bench-results/refonte/work/opt-2-layers.jpg` : pas de différence
  visible). Sept lectures de texture par point de ciel → cinq.
- Ombre des nuages : calculée aux sommets du sol et non plus à chaque point (une ombre de nuage fait des dizaines de
  mètres de flou, un sommet tous les quelques mètres suffit).
- Sable qui rampe : une lecture au lieu de deux (des filets qui courent dans les couloirs des traînées déjà lues).
- Étalonnage : une division de moins. Une formule sans puissance et à une seule division a été cherchée par
  ajustement numérique (`grade-fit`, hors dépôt) : elle s'écarte de 3 niveaux sur 255 en moyenne et jusqu'à 70 sur des
  couleurs vives, donc écartée ; la courbe par canal est gardée.

**Mesure 3, 26/12 vers 14h (`bench-results/ride-refonte-3`) — quatre passages, avant et après les allègements.**
Scène en ms par image, passage par passage. Jeu publié : 6,57 · 6,34 · 6,15 · 6,60. Style contrasté avant allègements
(`refonte-b`) : 6,95 · 7,03 · 7,42 · 7,30. Après (`refonte-c`) : 7,29 · 6,81 · 6,88 · 6,88. Au plus rapide : +13 % avant,
+11 % après. Avec les créatures : jeu publié 6,37 à 6,41, style contrasté 6,92 à 6,97 (+9 %), JavaScript 4,5 contre
4,6 ms, physique 0,4 ms des deux côtés : l'écart « avec créatures » de la mesure 1 ne se retrouve pas.

**Mesure 4, 26/12 de 14h28 à 14h49 (`ride-refonte-4`) — la brume calculée aux sommets.** Jeu publié : 6,57 · 6,13 ·
6,54 · 6,16. Ancien style sur la branche (`refonte-e`) : 7,00 · 6,54 · 6,57 · 6,52. Style contrasté avant la brume aux
sommets (`refonte-d`) : 7,36 · 6,81 · 7,32 · 6,90 ; après (`refonte-e`) : 6,89 · 7,34 · 6,94 · 6,89. **La brume aux
sommets ne rapporte rien de mesurable sur cette puce** (elle reste, l'image étant identique et le calcul plus léger).

**Mesure 5 (`ride-refonte-5`) — sans événements au hasard (`event=none`).** Jeu publié : 6,01 · 6,39 · 5,93 · 6,40.
Ancien style (`refonte-e`) : 6,72 · 6,60 · 6,79 · 6,37. Style contrasté : 6,95 · 7,11 · 6,67 · 6,61. Les deux régimes
sont toujours là : les événements n'y sont pour rien.

**Mesure 7, 26/12 de 15h25 à 16h02 (`ride-refonte-7`) — cinq passages, ce que coûte chaque ajout (build `refonte-f`,
sans créatures ni événements).**

| Variante | Scène (ms par image), les cinq passages | Au plus rapide | Images par seconde |
|---|---|---:|---:|
| jeu publié | 6,41 · 5,99 · 5,95 · 6,35 · 6,02 | 5,95 | 108 à 117 |
| refonte, ancien style | 7,02 · 6,49 · 6,40 · 6,95 · 6,92 | 6,40 (**+7,5 %**) | 101 à 108 |
| … sans les teintes du sable (`plain-sand`) | 6,74 · 6,79 · 6,33 · 6,44 · 6,80 | 6,33 | 103 à 107 |
| … sans les teintes ni le sable qui rampe (`plain-sand,no-creep`) | 6,58 · 6,56 · 6,58 · 6,11 · 6,21 | 6,11 | 103 à 110 |
| refonte, style contrasté | 7,36 · 6,78 · 6,78 · 7,23 · 7,27 | 6,78 (**+14 %**) | 100 à 104 |

(`no-grade` et `no-cloud-shade` ne changent rien dans l'ancien style, qui n'a ni étalonnage ni cumulus : la ligne
« ancien style sans étalonnage », 6,39 à 6,53, est une seconde mesure de l'ancien style.)

Lecture, au plus rapide, sur 0,83 ms de surcoût total :

- **le sable qui rampe : environ 0,2 ms (3 %)**. Il court dès que le vent dépasse un seuil, c'est-à-dire presque tout
  l'après-midi. C'est le plus mauvais rapport effet / coût de la branche : à réserver aux coups de vent, ou à refaire ;
- **les teintes du sable : environ 0,07 ms (1 %)** pour deux lectures de texture sur tout le sol ;
- **le reste de l'ancien style : environ 0,15 ms (2,5 %)** : strates en formations, parois massives, ombre des cailloux,
  rides qui marquent la couleur ;
- **le style contrasté lui-même : environ 0,4 ms (6 %)** : cumulus, ombre des nuages, étalonnage, chaînes lointaines.

Le reste ne bouge pas : 209 appels de dessin, 3,2 ms de JavaScript par image, pire image sur vingt à 15,5-15,8 ms,
aucune image de plus de 70 ms, terrain complet à 100 %.

Commande de la mesure 7 :

```sh
R=bench-results/builds
INTEGRATED=1 CORES=2 RUNS=5 QUERY="length=3000&still=2&event=none" OUT=bench-results/ride-refonte-7 VARIANTS="avant@$R/chiendent-final?render=no-zombies ancien-f@$R/refonte-f?render=no-zombies ancien-sable-uni@$R/refonte-f?render=no-zombies,plain-sand ancien-nu@$R/refonte-f?render=no-zombies,plain-sand,no-creep contraste-f@$R/refonte-f?look=contrast&render=no-zombies" npm run ride
```

**Mesure 8, 26/12 vers 16h30 — un effet allumé et éteint dans le même trajet (`tools/ab.mjs`).** Pour lire les petits
écarts malgré les deux régimes, l'outil bascule un interrupteur toutes les 30 images pendant un trajet : les deux états
voient la même route au même moment. Il donne le coût à 0,02-0,03 ms près, en 75 secondes par effet. Il ne mesure que
ce que le jeu relit à chaque image (`creep`, `cumulus`, `cloudShade`), pas ce qui est écrit une fois pour toutes dans
les shaders (teintes du sable, étalonnage).

| Effet (style contrasté, demi-résolution) | Coût sur la scène |
|---|---:|
| sable qui rampe, avant allègement (`refonte-g`) | 0,23 ± 0,03 ms (3,3 %) |
| sable qui rampe, après (`refonte-h`) : calculé seulement là où un voile peut se voir | **0,11 ± 0,02 ms (1,7 %)** |
| cumulus | 0,18 ± 0,02 ms (2,7 %) |
| ombre des nuages | 0,08 ± 0,03 ms (1,1 %) |

```sh
FLAGS=creep,cumulus,cloudShade DIST=bench-results/builds/refonte-h QUERY="look=contrast" INTEGRATED=1 CORES=2 node tools/ab.mjs
```

**Bilan au 26/12, 16h30.** Le style contrasté coûte environ 0,7 ms de plus par image que le jeu publié sur la puce
intégrée de la tour, à demi-résolution : 12 % du temps de la carte graphique, 7 à 9 % d'images par seconde en moins
(102 contre 112). Répartition connue : cumulus 0,18, sable qui rampe 0,11, ombre des nuages 0,08, teintes du sable
0,07 ; le reste (0,25) se partage entre l'étalonnage, les chaînes lointaines, les strates, les parois et les cailloux.
**Le jeu règle seul sa résolution quand la carte graphique dépasse 16,7 ms par image (réglage « auto », déjà en
place) : sur une machine à la limite, ce surcoût peut donc se traduire par une image un cran moins nette plutôt que par
des images en moins.** C'est à regarder sur le portable (point 4 ci-dessous), et c'est la raison d'être des profils
graphiques du lot 06.

**Mesure 9, 26/12 vers 17h30 — pierres et touffes en vrai relief (build `refonte-k`).** Deux lectures.

- Interrupteur dans le même trajet (`FLAGS=cover`, même commande que la mesure 8) : 7,20 ms par image avec, 7,07 ms
  sans, soit **0,11 ± 0,02 ms (1,5 %)** sur 115 blocs de 30 images.
- Trajet complet à 300 km/h (`npm run ride`, puce intégrée, 2 cœurs), arrêté après deux tours sur trois pour libérer
  la machine : `refonte-j` (sans les pierres) 88,3 puis 87,6 images par seconde ; `refonte-k` dans le même monde 86,0
  puis 86,6 ; 95 % des images en 16 à 16,1 ms dans les deux cas ; terrain 166 à 176 ms par seconde ; monde 100 % complet
  et 100 % fin partout. L'écart (1,5 à 2 %) est celui que l'interrupteur annonce.

**Piège : `npm run ride` roule en génération 3 tant que l'adresse ne dit pas `gen=`.** La variante nommée `k5` de ce
trajet était donc `refonte-k` en génération 3, pas en génération 5. Le coût du relief de la génération 5 (falaises sur
talus, dunes à crête) reste à mesurer avec `?gen=5` écrit dans `VARIANTS`.

**Mesure 10, 26/12 vers 20h — le jeu publié contre la branche, générations 4 et 5 (build `refonte-l`).** Trajet
complet à 300 km/h, puce intégrée de la tour, 2 cœurs, pleine résolution, trois tours. Médianes :

| | Jeu publié (gén. 4) | Refonte, gén. 4 | Refonte, gén. 5 |
|---|---:|---:|---:|
| Images par seconde | 108,5 | 92,0 (−15 %) | 93,3 (−14 %) |
| Carte graphique par image | 7,0 ms | 8,7 ms | 8,3 ms |
| JavaScript par image | 3,7 ms | 3,9 ms | 4,2 ms |
| Terrain, calcul par seconde de conduite | 152 ms | 143 ms | 149 ms |
| Appels de dessin | 260 | 264 | 277 |
| Triangles (trajet) | 256 000 | 260 000 | 271 000 |
| Images de plus de 100 ms | 0 | 0 | 0 (0 à 2) |

Lecture : la refonte coûte environ **1,5 ms de carte graphique par image** sur cette puce, soit 14 à 15 % d'images en
moins, sans à-coup de plus. **Le relief de la génération 5 et les ombres affinées ne coûtent rien de mesurable aux
calculs du terrain** (149 contre 152 ms par seconde) : le surcoût est entièrement dans le dessin (cumulus, ombres des
nuages, étalonnage, pierres, cactus). Le monde reste complet et fin à 100 % du trajet.

```sh
R=$PWD/bench-results/builds
INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2&event=none" OUT=bench-results/ride-refonte-10 VARIANTS="publie@$R/chiendent-final?render=no-zombies&gen=4 refonte-g4@$R/refonte-l?look=contrast&render=no-zombies&gen=4 refonte-g5@$R/refonte-l?look=contrast&render=no-zombies&gen=5" npm run ride
```

**Mesures 12 et 13, 26/12 au soir — tout le chantier de composition (builds `refonte-n` = `1010f84`, puis
`refonte-o` = `61fb90e`).** Même trajet, mêmes réglages, trois tours, les trois versions tour à tour. Médianes de
la mesure 13 (la 12 donne les mêmes chiffres à 1 % près) :

| | Jeu publié (gén. 4) | Refonte à 18h34 (`refonte-l`, commit `e21b09c`) | Refonte avec la composition (`refonte-o`) |
|---|---:|---:|---:|
| Images par seconde | 111,2 | 93,8 (−16 %) | 83,9 (−25 %) |
| Image médiane | 7,7 ms | 8,0 ms | 14,5 ms |
| Carte graphique par image | 6,8 ms | 8,3 ms | 9,5 ms |
| JavaScript par image | 3,6 ms | 4,0 ms | 4,3 ms |
| Terrain, calcul par seconde de conduite | 151 ms | 149 ms | 192 ms (+28 %) |
| Une parcelle, en moyenne | 6,7 ms | 6,7 ms | 8,6 ms |
| Demande → en place, 95 % des cas | 50 ms | 53 ms | 71 ms |
| Appels de dessin | 260 | 278 | 285 |
| Triangles (trajet) | 256 000 | 272 000 | 297 000 |
| Images de plus de 70 ms | 0 | 0 | 0 |
| Monde complet et fin à 300 km/h | 100 % | 100 % | 100 % |

**Ce que ces chiffres comparent vraiment.** `refonte-l` n'est pas « juste avant les crêtes » comme je l'avais
écrit : il date de 18h34 (`e21b09c`), avant les rochers intermédiaires, les géants, les bords de route composés,
les gradins, les lagunes, les volcans et les crêtes. L'écart mesuré est donc **le coût de tout le chantier de
composition** : 10 % d'images en moins et 28 % de calcul de terrain en plus, sur cette puce graphique.

- *L'image médiane passe de 8 à 14,5 ms* alors que la moyenne ne perd que 10 % : la carte graphique dépasse
  maintenant la durée d'une image à 120 Hz (8,3 ms), et une image en retard attend le rafraîchissement suivant.
  C'est un effet de seuil propre à cet écran et à cette puce ; ce qu'il faut regagner, c'est environ 1,2 ms de
  carte graphique par image (25 000 triangles et 7 appels de dessin de plus dans la vue).
- *Les crêtes elles-mêmes ne coûtent presque rien* : les 809 calculs de parcelles du trajet, rejoués un par un
  hors du jeu avec le code de chaque version (même ordre, même oubli des caches que le worker), prennent
  3 320 ms à 18h34, 4 160 à 4 290 ms juste avant les crêtes (`16e240d`) et 4 270 à 4 510 ms avec (+3 %).
- *D'où viennent les 28 %*, d'après le même rejeu : chercher les géants (les routes de chaque case de 1 150 m
  sont lues pour y poser une arche) pèse 10 % du total ; rochers, gradins, crêtes, lits et lagunes réunis 5 % ;
  le reste est dans les grandes parcelles de 512 m (+50 %) et dans la pose des objets (bosquets, blocs au pied
  des rochers : une parcelle d'objets passe de 0,5 à 1 ms).
- *Affichage coupé* (`render=no-ground,no-props,…`), l'écart de calcul reste le même (165 à 181 contre 219 à
  226 ms par seconde) : ce n'est pas la carte graphique qui ralentit le worker.
- Une première version des crêtes demandait « dans quel désert suis-je ? » pour chaque point du sol : mesure 11
  (build `refonte-m` = `b8aec89`, `bench-results/ride-refonte-11`), 84,2 images par seconde et 220 ms de terrain
  par seconde. Corrigé dans `1010f84` : le dosage est lu dans les recettes de région, déjà en cache.

**Deux erreurs de ma part, corrigées ici** : j'ai attribué ce surcoût aux crêtes, puis aux abords dégagés des
monuments (« les routes des districts voisins »). Aucune des deux explications ne tient devant le rejeu. Le
changement fait sur ces abords (`court()` de `src/worldgen.ts`) reste, parce qu'il est plus simple et sans marche
aux frontières de district (vérifié sur 32 000 points), pas parce qu'il rend le jeu plus rapide.

**À faire avant le jalon 2** (publication sur `main`) : une passe de performance sur ce chantier. Leviers repérés :
la recherche des géants, la pose des objets par parcelle, les triangles ajoutés (rochers, bosquets, géants).

```sh
R=$PWD/bench-results/builds
INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2&event=none" OUT=bench-results/ride-refonte-13 VARIANTS="publie@$R/chiendent-final?render=no-zombies&gen=4 refonte-l@$R/refonte-l?look=contrast&render=no-zombies&gen=5 cretes@$R/refonte-o?look=contrast&render=no-zombies&gen=5" npm run ride
```

(Le rejeu hors du jeu est une sonde temporaire : elle charge `src/survey.ts` et `src/worldgen.ts` dans une page du
serveur de développement de chaque version et appelle `survey.sheet()` et `survey.tile()` pour les 809 parcelles
relevées dans `bench-results/ride-refonte-13/results.json`.)

**Décision de Guillaume du 26/12** : ce surcoût est accepté pour l'instant. La priorité passe à la
transformation visible du paysage ; les performances restent surveillées (régressions importantes), les
micro-optimisations attendent la phase de stabilisation.

### À vérifier sur le portable de référence

Tout ce qui précède n'a été mesuré que sur la tour. À faire sur le portable (i7-8665U, UHD 620, Chrome Linux, 1920×1080) :

1. `npm run ride` du jeu publié contre la refonte (`?look=contrast`), pour le chiffre réel en images par seconde.
2. Le même avec `&render=no-cumulus`, puis `no-cloud-shade`, puis `no-grade` : sur une puce Intel le calcul pèse plus
   que les lectures de texture, la répartition du coût peut différer de celle de la tour.
3. Un relevé F8 en jouant vraiment (les mesures automatiques ne disent rien du ressenti).
4. Avec la résolution sur « auto » : à quel cran elle se stabilise avec le jeu publié, puis avec la refonte. Si elle
   descend d'un cran, le surcoût se paie en netteté : il faudra alors alléger encore, ou proposer le profil léger par
   défaut sur cette machine.

## Décisions artistiques et techniques

Journal daté, la plus récente en haut.

- 26/12/2026 — **Les rivières à sec coulent dans des vallées.** La critique demandait des ruptures de terrain et des
  routes qui descendent dans un paysage ; le relief n'avait rien entre la dune de 10 m et la mesa de 100 m. Plutôt
  qu'une forme de plus posée ici ou là, tout le pays est entaillé : là où passait un lit de rivière, le sol descend de
  7 à 41 m sur 100 à 170 m de chaque côté. Les routes n'ont pas changé de règle (le chemin le plus facile, une pente
  qu'un camion tient) : c'est le relief qui leur donne maintenant des descentes, des versants et des cols.
- 26/12/2026 — **Le départ d'un monde se choisit sur le relief d'avant les vallées.** Le point de départ est élu d'après
  le relief ; y ajouter les vallées déplaçait celui du monde 42 de 4 km, et avec lui tous les lieux repérés (les
  comparaisons avant / après ne montraient plus le même endroit). Le choix ignore donc les vallées, puis la hauteur du
  départ est relue sur le relief final. Les mondes déjà visités en génération 5 gardent leur départ.
- 27/12/2026 — **Le sol dur de l'Outback est une donnée du monde, pas un effet du shader.** La critique voyait un
  « champ labouré » : du sable ridé partout. Le shader savait déjà peindre le gravier et l'argile craquelée, mais le
  générateur ne lui en donnait presque jamais dans les plaines. Un réglage par contrée (`pavement`) dit maintenant
  quelle part du sol ouvert est dure ; le véhicule, les pierres et les touffes suivent d'eux-mêmes, puisqu'ils lisent
  la même donnée. Lu seulement en génération 5 : les mondes publiés gardent leur sol.
- 27/12/2026 — **Les cuvettes de l'Outback sont en terre cuite, pas en sel.** Les teintes du sol sont en lumière
  linéaire : un ocre qui paraît moyen sur le papier (0,72 de rouge) sort presque blanc en plein soleil. Teinte
  retenue : 0,44 à 0,60 de rouge. Cette teinte vaut aussi pour les lacs secs de l'Outback des anciennes générations
  (changement de couleur, pas de relief).
- 27/12/2026 — **Là où les rides du sable sont rares, elles sont aussi plus basses.** Même réglage `ripples` : un
  désert qui en a peu (Outback, Mojave, Atacama) les a moitié moins creusées qu'une mer de dunes. Sous un soleil bas,
  c'est leur creux, pas leur nombre, qui faisait le champ labouré.
- 26/12/2026 — **Un troisième niveau de détail au-delà de 200 m, pour pouvoir planter des bois.** Un bois, ce sont
  des centaines d'arbres dans la vue. Les arbres fabriqués ont une copie lointaine de quelques dizaines de triangles
  (tronc à trois ou quatre côtés, quatre lames par tête), et les rochers une copie fondue sur une grille de 3 × 3 × 3.
  Compté au même endroit du Mojave : 559 557 triangles avant, 441 731 après, avec deux fois plus d'arbres (991 puis
  2 133).
- 26/12/2026 — **Dunes : un seul angle pour le versant d'avalanche.** Le sable sec ne tient pas plus raide que 33° ;
  une dune dont le versant sous le vent dépasse cet angle se lit comme de la roche, et le sol la peignait d'ailleurs en
  roche. Plutôt que de fixer la part de la dune que prend ce versant (trop raide pour les grandes dunes, mou pour les
  petites), sa longueur est calculée d'après la hauteur de la dune : la crête est une arête nette partout, et le versant
  a partout la même pente. Côté sol, là où il n'y a que du sable loin de toute pierre, il faut un vrai mur pour passer
  en roche.
- 26/12/2026 — **Nuit : on retire le rouge plutôt qu'on n'assombrit.** La nuit du jeu est une « nuit américaine » de
  cinéma : claire, bleue, lisible en roulant. Ce qui la trahissait, c'était la roche restée rouge vif et le premier plan
  rose. La lune éclaire plus bleu, et l'étalonnage retire leur couleur aux tons sombres et rouges, de plus en plus à
  mesure que la nuit tombe. Aucune variable ni passe de plus : la part de nuit est déduite de l'exposition, qui
  l'accompagne déjà.
- 26/12/2026 — **Cactus fabriqués, pas téléchargés.** Les saguaros et les cactus tonneaux sont générés au chargement,
  dans le dessin de Pete (côtes marquées, volumes simples, aucune texture). Ils n'existent qu'en génération 5 : en
  ajouter au décor des anciens mondes aurait déplacé leurs obstacles.
- 26/12/2026 — **Un lieu de référence peut avoir une adresse par génération.** Les grandes formes (buttes fendues,
  volcans, monolithes) sont posées à partir du point de départ du monde. Dès qu'un changement de relief déplace ce
  point de départ, elles sont rebattues ailleurs. Les scènes de `tools/reference-scenes.json` portent donc, quand il le
  faut, un bloc `gen5` avec le lieu équivalent dans la génération 5.

- 26/12/2026 — **Cailloux : ce qu'on voit d'un caillou, c'est la face tournée vers soi.** Un caillou dessiné à plat sur
  le sol montre aussi le côté qu'un vrai caillou cacherait derrière lui. Dès que la lumière vient de derrière la caméra,
  ce côté sombre se retrouve en haut de la tache et l'œil lit un trou (c'est l'illusion du cratère : on suppose toujours
  la lumière venue d'en haut de l'image). Le caillou est donc éclairé comme une petite face tournée vers la caméra, il
  est toujours plus clair que son sol, et son ombre n'est dessinée que lorsqu'elle tombe vers soi ou sur le côté.
- 26/12/2026 — **Chaînes lointaines peintes dans le ciel.** Le relief réel s'arrête à 1 200 m : au-delà, l'horizon était
  vide. Deux silhouettes bleutées y sont dessinées par le shader du ciel, plus ou moins hautes et plus ou moins plates
  selon le désert. Elles ne coûtent presque rien et ne touchent pas au monde. **Limite assumée** : c'est une toile de
  fond, accrochée aux points cardinaux. On ne les atteint jamais, elles ne grossissent pas quand on roule vers elles, et
  elles n'ont aucun rapport avec le relief qui apparaîtra réellement. À remplacer par de vrais lointains le jour où le
  monde est connu au-delà de la distance de vue.
- 26/12/2026 — **Falaises : roche massive plutôt que lits fins.** Deux formations sur trois sont « dures » : elles se
  dressent en colonnes larges de 16 m, séparées par des fissures verticales, avec une ligne d'ombre au pied. Les autres
  restent des pentes finement litées. C'est ce contraste dur / tendre qui fait une falaise de l'Ouest américain ; il
  est obtenu sans un triangle de plus, donc sans toucher aux collisions ni aux anciens liens.
- 26/12/2026 — **Direction artistique retenue : B, « contrasté aux ombres violacées », réchauffée.** Un ciel bleu profond,
  une lumière chaude, des ombres bleu-violet, des lointains bleus, des cumulus. C'est celle qui donne le plus de relief
  aux buttes et aux dunes, qui tient à midi comme au crépuscule, et qui s'accorde avec les couleurs franches de Pete et
  du Chiendent. A est plus douce mais laisse le désert pâle ; C est trop artificielle. Le style par défaut ne change
  qu'au jalon 2, après mesure.
- 26/12/2026 — L'audit confirme l'ordre : atmosphère par désert, brume, couleur des ombres et rebond du sol ne coûtent
  que des valeurs passées aux shaders et ne cassent aucun ancien lien. Ils passent en premier. Tout ce qui touche au
  relief, aux ombres précalculées ou au placement du décor est regroupé dans une génération 5, plus tard.
- 26/12/2026 — Pas de chaîne de post-traitement tant qu'une mesure ne la justifie pas : l'étalonnage se glisse dans le
  tone mapping des matières. La reconstruction temporelle à la Strada reste une expérience de la phase G, à juger sur
  mesure.
- 26/12/2026 — Le chantier commence par la lumière et la couleur sur la géométrie actuelle (phases B et C), avant les
  matières puis la géologie : c'est l'ordre du document d'idées, et celui qui profite à toutes les machines sans coût par
  image.

## Où est le code (26/12/2026)

Tout le code de la refonte est dans la branche `wip/refonte` (poussée sur GitHub, jamais fusionnée), partie de `4139ee5` :
`git log --oneline main..wip/refonte`. Elle a son propre dossier de travail (`git worktree list`). Derniers points de
retour : `4c4eddc` (falaises massives, chaînes lointaines, style allégé), `8f21c26` (brume aux sommets, cailloux, voiles
de sable sur la route). Puis `44650e2` (sable qui rampe allégé, `tools/ab.mjs`), `3a68c41` (réglage « Détails du
paysage »), et les corrections d'après critique jusqu'à `501879a`. Chaque point de retour a son build pour mesure dans `bench-results/builds/refonte-b` à
`refonte-f` (hors git). Fichiers neufs : `src/look.ts` (toutes les valeurs artistiques, un objet par style),
`src/grade.ts` (étalonnage glissé dans la courbe de tons de chaque matière, donc sans passe de plus),
`src/clouds.ts` (cumulus et leurs ombres), `src/environment-lab.ts` (laboratoire, chargé seulement avec
`?environment-lab`). Fichiers touchés : `daylight.ts`, `sky.ts`, `skyline.ts`, `ground.ts`, `main.ts`, `bake.ts`,
`events/air.ts`, `player/player.ts`, `tools/reference-scenes.mjs` (options `--url`, `--query`, `--looks`).

Depuis la critique : `00f080a` (**génération 5 du relief**, `LATEST = 5` dans `src/biome-map.ts` ; profil `butte()` dans
`src/features.ts`, mesas régionales dans `World.raw()` de `src/worldgen.ts`, tout sous `this.gen > 4`), `f4bb645`
(**pierres et touffes en relief**, `src/cover.ts`, `Terrain.probe`, interrupteur `render=no-cover`). L'outil de scènes
accepte `--gen 5` pour photographier les mêmes lieux dans une autre génération. Build de mesure : `refonte-k`.

Depuis le relevé précédent, toujours dans `wip/refonte` : `05ae9bb` (dunes de la génération 5), `08f3ffc` (cactus,
`src/cactus.ts`, semés par `src/scatter.ts`), `4a28fcf` (fissures irrégulières, sable des replats, versant de dune),
`a828234` (relief du sable `sand.relief`, lune `ambient.moon`, désaturation de nuit `grade.dim` dans `src/grade.ts`),
`744e4a5` (falaises lointaines, remise à zéro des pierres), `7f0867d` (lieux `gen5` des scènes), `1bf68f9` (ombres sans
dents de scie, `src/survey.ts`), `2098a2a` (pierres allégées), `e21b09c` (cailloux peints la nuit). Build de mesure :
`refonte-l`. Générations 1 à 4 revérifiées identiques au bit près après ces commits (12 comparaisons de 30 000
valeurs, 0 écart).

Depuis la critique de la galerie (26/12), dans `wip/refonte`, qui est désormais **poussée sur GitHub**
après chaque étape visible : `2d8f032` (rochers de taille intermédiaire en familles, `src/outcrops.ts` ; portes à
cheval sur les routes ; outil `--roads`), `aa930b6` (géants : arche monumentale sur une route et racines du Chiendent,
`giantIn()` de `src/worldgen.ts`, `src/roots.ts` ; rides du sable par plaques ; ombre du sable pâle), `864e63a`
(bords de route composés, `gather()` de `src/scatter.ts` ; termitières et spinifex, `src/cactus.ts` ; touffes peintes
dans le sol), `418b0ad` (gradins, `src/ledges.ts`, routes en tranchée), `88bede1` et `16e240d` (Atacama, volcans, nuit), `b8aec89` (crêtes, `src/ridges.ts`, lits de rivière creusés), `1010f84` (crêtes dosées par région dans `src/biomes.ts`, lues en cache par `src/geography.ts`), `61fb90e` (pied des crêtes sans fossé, `court()` et `FLARE` de `src/worldgen.ts` ; strates ondulées ; cinq lieux de génération 5 dans `tools/reference-scenes.json`). Builds de mesure : `refonte-m`, `refonte-n`, `refonte-o`. Tout cela ne joue qu'en
génération 5 (non publiée), sauf ce qui est purement de l'image (rides, touffes peintes, sel, veines minérales), qui
vaut pour toutes les générations dans le style contrasté.

Le style par défaut est `USUAL = 'legacy'` dans `src/look.ts` : fusionner la branche ne change rien à l'écran, sauf
pendant les événements qui demandent des nuages (ils ont maintenant de vrais nuages au-dessus de leurs ombres). Un
style s'essaie avec `?look=contrast`, et se règle en direct avec `?environment-lab`.

Comparer deux styles sur les scènes de référence, serveur de développement lancé :

```
node tools/reference-scenes.mjs bench-results/refonte/essais/<nom> --url http://127.0.0.1:<port>/ --looks legacy,contrast --only arizona-side-afternoon,border-road-ground
```

## Expériences

- **Buttes : première version « boîte à chapeau » (écartée), seconde gardée (`00f080a`, images `work/gen5-1`,
  `work/gen5-2`, `work/scout5`).** Un talus puis un mur droit ne suffisent pas : avec un contour en ellipse lisse et un
  sommet plat, la butte reste un tambour posé sur un cône. Ce qui lui donne du caractère : une ligne de mur qui ne suit
  pas le pied (lobes de 30 m, bornés pour que le mur ne commence jamais à moins de 4 m du pied), un sommet à deux
  niveaux, et un talus en gradins rendu comme de la roche (les couches tendres), l'éboulis seulement tout en bas.
  Mesas régionales : l'entaille de la corniche doit surtout retirer de la matière, sinon elle sème des aiguilles d'un
  seul sommet de maillage.
- **Pierres et touffes en relief : trois essais (`f4bb645`, images `work/cover-1` à `cover-6`).** Premier essai :
  pierres rares, lisses et orange (« haricots »), touffes pâles et fantomatiques. Deuxième : pierres à facettes plates
  (80 triangles), plus sombres que leur sol, deux grilles (cailloux fins près de l'œil, pierres plus loin), touffes plus
  fournies. Troisième : les pierres les plus proches portent une ombre (triées par distance, les 27 premiers mètres
  seulement entrent dans la carte d'ombres), brins plus fins. Ce qui a compté : la facette plate et l'ombre portée ;
  sans elles une pierre se lit comme une tache.
- **Sous la lune, tout ce qui se dresse brillait (corrigé, `f4bb645`).** La lune est basse et sa lumière est réglée
  pour le sol : un flanc de pierre la prenait de face et devenait blanc dans une plaine sombre ; les cailloux peints,
  eux, gardaient une face éclairée et une ombre noire. Au crépuscule et de nuit, pierres, éléments posés et cailloux
  peints sont maintenant éclairés comme le sol qui les porte (normale ramenée vers la verticale à mesure que la nuit
  tombe). Même mécanisme que le « buisson fluo » de la critique.
- **Sable des replats : « neige » la nuit (en cours).** Le sable posé sur les replats de roche est bien plus clair que
  le mur dessous ; avec les gradins de la génération 5, le talus se lisait comme des terrasses enneigées sous la lune.
  Le sable des replats prend maintenant 40 % de la teinte de la roche (à juger sur image).

- **Le « midi raté » était une ombre de nuage (corrigé, `c00a35b`).** Le relecteur voyait un sable « vieux rose terne »
  à midi. Première piste, fausse : les grandes plages de teinte du sable. Leur amplitude divisée par deux, la couleur
  ne bougeait pas (187,125,110 → 191,129,112). Sans l'ombre des nuages (`render=no-cloud-shade`) : 241,183,137, un
  pêche lumineux. Un nuage prenait 80 % du soleil ; son ombre, large et douce, couvrait tout le premier plan sans bord
  visible, et le sol éclairé par le seul ciel virait au violet terne. Réglé à 55 %. Leçon : les cumulus dérivent, deux
  photos du même lieu ne sont pas sous le même nuage ; pour comparer des couleurs de sol, couper leur ombre.
- **Montagne tachetée de l'Atacama (corrigé, `5c54774`).** Trois essais jetables pour trouver la source : roche peinte
  d'une seule couleur (aucun effet : ce n'est pas de la roche mais du basalte), relief lointain éclairé sans ses pentes
  (aucun effet : la montagne est dans le sol réel), tout le sol d'une seule couleur (taches disparues : c'est la
  teinte). Cause : un bruit dont les grains passent sous la taille d'un pixel reste visible, en taches de la taille de
  ce que la carte moyenne. Les deux bruits du sol fondent maintenant vers leur moyenne avant.
- **Buisson fluo au crépuscule (corrigé, `ec9bc70`).** Défaut d'avant la refonte, dans tous les styles : les feuilles,
  verticales, prenaient la lumière rasante de plein fouet. Une plante est maintenant éclairée aux trois quarts comme
  le sol qui la porte. À midi elle n'est plus presque noire non plus.
- **Mur de sable (corrigé, `da449b8`).** Dans le nouveau style il se fondait dans une brume moutarde : sa couleur était
  remplacée par celle de l'horizon à mesure que la tempête réduisait la vue. Il garde sa couleur, assombrie.
- **Parois en briques (écarté), puis en colonnes (gardé ; images `bench-results/refonte/work/blocks-1` à `blocks-4`).**
  Premier essai : chaque bloc avait sa propre teinte (±10 %) et sa propre orientation tirée au hasard. Résultat : un mur
  de briques. Deuxième essai : des colonnes bombées, mais dont les fissures ondulaient avec la hauteur, ce qui donnait
  des nœuds de bois. Version gardée : fissures presque droites, bombé régulier, teinte à ±3 %.
- **Cailloux du premier plan (trois essais ; images `work/stones-5` à `stones-7`).** 1) Dômes éclairés par leur relief :
  des cratères bleus au soleil rasant. 2) Plus clairs, relief divisé par deux : encore des cratères au crépuscule et sous
  la lune. 3) Tournés vers l'œil, avec une ombre portée (une lecture de texture de plus, seulement à moins de 40 m et
  seulement quand l'ombre tombe vers soi) : ils se lisent enfin comme des pierres claires posées sur le sol, à toute
  heure. Voir « Décisions ».
- **Brume calculée aux sommets (gardé).** La couleur de la brume changeait très lentement d'un point à l'autre : elle est
  calculée aux sommets des triangles puis étirée entre eux, pour toutes les matières. Image identique à l'ancien style
  (`node tools/compare.mjs` entre `refonte-d` et `refonte-e` : 0 à 0,003 % d'écart, aucun point nettement différent).
  Gain non mesurable sur la tour (voir mesure 4).
- **Quatre tranches de cumulus au lieu de cinq (gardé).** Regardé de près (`work/opt-2-layers.jpg`) : aucune différence.
- **Voiles de sable sur le goudron (retouché ; `work/veils-1`).** À midi dans le Namib ils barbouillaient la route de
  larges taches orange : sur le goudron, seuls les filets les plus épais se voient maintenant, et à 45 % au plus.
- **Étalonnage sans passe de plus (gardé).** three.js laisse une fonction `CustomToneMapping` dans le shader de chaque
  matière : on y met la courbe de film, le contraste, la saturation et la teinte des ombres et des lumières. Aucune
  cible de rendu, aucun plein écran. En production les valeurs sont des constantes du shader ; dans le laboratoire, des
  valeurs modifiables en direct.
- **Cumulus en tranches (gardé après quatre essais, images dans `bench-results/refonte/essais/e2` à `e7`).** Une carte
  de densité 512² qui se répète tous les 9 km, calculée une fois au chargement. Le ciel la lit sur cinq tranches entre
  1 400 et 1 800 m : la plus basse cache les autres vue d'en dessous, les plus hautes dépassent vues de côté.
  1. Tranches nettes : des piles d'assiettes, puis des sapins (`e2`, `e3`). Rejeté.
  2. Tranches décalées dans la carte : moins régulier, toujours en marches (`e4`). Rejeté.
  3. Chaque tranche floutée d'autant qu'elle est décalée de sa voisine (niveau de mipmap choisi d'après l'écart) : le
     flanc devient continu (`e5`). Mais le flou abaisse les bosses, et les nuages bas sur l'horizon disparaissaient :
     le seuil est maintenant recalculé par niveau de flou pour garder la même part de ciel couverte (`e6`).
  4. Carte refaite : des champs de nuages séparés par du ciel clair, des dômes plutôt que des cônes, et de petites
     bosses ajoutées une seule fois par pixel (donc sans marche) (`e7`). C'est l'état gardé : des cumulus de dessin
     animé, base plate bleutée, sommets clairs.
  Coût par pixel de ciel : sept lectures de texture. Le ciel est dessiné après le sol, donc seulement là où on le voit.
  **Pas encore mesuré.**
- **Ombres des nuages (gardé).** Le sol lit la même carte, décalée de la hauteur des nuages vers le soleil : une
  lecture de texture à la place de l'ancien bruit calculé. Sous un soleil bas l'ombre ne part pas à des kilomètres :
  elle s'arrête à un écart maximal et s'efface avec la lumière.
- **Trois directions comparées (planches `bench-results/refonte/essais/d1`, `d2`).** Six scènes sous l'ancien rendu et
  les trois directions, puis la retenue sur dix scènes (midi, nuit, deux crépuscules, cinq déserts).
  - A « solaire » (`?look=solar`) : lumineux, doré, agréable, mais encore pâle ; à midi le sol reste plat.
  - B « contrasté » (`?look=contrast`) : ciel profond, sable riche, ombres violettes. Premier jet trop rose et ombres
    trop mauves ; corrigé (lumière moins orange, ombres plus bleues que rouges).
  - C « pictural » (`?look=painted`) : ciel turquoise, horizon pêche, lointains lavande. Frappant sur une image, criard
    sur la durée : le turquoise jure avec le sable orange.
  Les trois restent dans le fichier pour que Guillaume puisse en juger lui-même.
- **Nuit trop claire et rose avec les cumulus (corrigé).** Les nuages gardaient la couleur du soleil couché, et comme
  ils sont dessinés dans la carte d'ambiance ils éclairaient tout le sol. Ils ne prennent plus la couleur du soleil
  quand il est sous l'horizon.
- **Sable (gardé, images `essais/s1`).** Avant : une seule teinte, plate à midi. Après : de grandes plages plus claires
  ou plus sombres, des traînées dans le sens du vent, les deux versants des dunes différents, des rides visibles sans
  ombre. Deux lectures de texture de plus par pixel de sol, un bruit calculé de moins. **Coût pas encore mesuré.**
- **Strates en formations (gardé, images `essais/r1`).** Voir lot 42.
- **Premier style « contrasté » (en cours).** Ciel plus profond, ambiance teintée violet, brume à deux teintes,
  contraste 1,12, saturation 1,12. Sur les six scènes d'essai, l'image passe de « délavée » à « film d'animation ».
  Défauts vus : sable de l'Arizona très orange et uniforme, graviers qui viraient au bleu (corrigé en tirant la teinte
  des ombres vers le violet), buttes toujours en gâteau rayé (c'est de la géologie, génération 5).

## Problèmes rencontrés

- **Retoucher le relief de la génération 5 a déplacé le départ du monde 177, et toutes ses grandes formes avec lui.**
  Le jeu choisit le point de départ en notant des lieux candidats d'après leur relief ; les grandes formes sont ensuite
  posées par rapport à ce départ. En redessinant les dunes, le départ du monde 177 est passé de (−2699, 4125) à
  (−1167, 3357) : la butte de `arizona-afternoon` avait disparu de la photo, remplacée par une plaine. Le monde 42 n'a
  pas bougé. Deux conséquences : les scènes ont maintenant un lieu propre à la génération 5 (voir « Décisions »), et
  **le relief de la génération 5 ne doit plus bouger d'ici la publication**, sauf à refaire ce repérage. Après la
  publication, tout changement de relief demandera une génération 6. Outils de repérage (temporaires, hors git) :
  liste des régions par désert et liste des grandes formes d'un monde, à travers le navigateur.
- **Les vallées ont déplacé le départ du monde 42** (de (−5713, −670) à (−2615, −3022)) : même piège que ci-dessus.
  Réglé à la source cette fois : le départ est cherché sans les vallées (voir « Décisions »). Vérifié : le monde 42
  retrouve son départ au mètre près, le monde 177 n'avait pas bougé. Les vallées déplacent en revanche
  les routes et recouvrent quelques points de vue : lieux `gen5` repris pour `arizona-side` (la butte étalon, vue de
  l'autre côté), `arizona-cirque` et `border-road` (la route de la frontière passe 700 m plus loin ; la scène en
  mouvement a son propre lieu, `border-straight`, sur une ligne droite) dans `ac8dce3`.
- **Node ne sait pas exécuter directement les sources du jeu ici** (propriétés déclarées dans les constructeurs,
  imports sans extension) : pour interroger le générateur du monde, passer par une page du serveur de développement
  (`window.__game.terrain.generator`), pas par un script Node.

- **La première scène d'une série `--looks` sortait sans cumulus et avec un air neutre.** L'outil change de style avec
  le jeu à l'arrêt ; or tant que l'ancien style était actif, le jeu ne retenait pas dans quel désert on se trouvait, et
  le nouveau style repartait de parts de déserts périmées. Corrigé dans `Daylight.place()` (`8f21c26`). Les comparaisons
  faites avant ce correctif sur une première scène de série ne valent rien ; celles faites depuis un build avec
  `--query look=contrast` n'étaient pas touchées.
- **`cast` est un mot réservé du langage des shaders** (GLSL ES 3) : une variable de ce nom fait échouer la compilation
  du sol, qui devient noir. Le message n'apparaît que dans la console du navigateur ; l'outil de scènes la recopie dans
  son journal, à lire après chaque changement de shader.
- **Comparer deux images du même lieu.** L'heure avance pendant l'attente (corrigé : l'outil la repose juste avant la
  photo) et les cirrus dérivent avec le temps écoulé depuis le chargement, qui varie d'un passage à l'autre. Là où le
  ciel est fixe l'écart moyen entre le jeu publié et le style `legacy` est de 0,03 à 0,2 sur 255 ; avec des cirrus dans
  le champ il monte à 1 à 5, entièrement dans le ciel et son reflet sur le sol. Pour une comparaison stricte, préférer
  `namib-noon` et `arizona-night`.
- **Quelques matières hors du circuit commun** (`kit-sheet.ts`, le laboratoire des créatures) gardaient l'ancienne
  courbe de tons : branchées sur `installGrade` (`44650e2`), vérifié à l'image dans le laboratoire avec `?look=contrast`.

## Arrêt du 27/12/2026

- Consigne de Guillaume : tout arrêter, sauvegarder, transmettre à Codex, puis privilégier le développement du moteur et
  des fonctions graphiques, avec des vérifications visuelles regroupées plus tard.
- La campagne de captures des arbustes (`bench-results/refonte/work/gal-8`) a été coupée à 8 images sur 40, non regardées.
- Essai abandonné : buissons semés comme objets dans `gather()`, invisibles depuis la route et trop chers (environ 500
  triangles chacun, appels à `world.place()`). Remplacé par la couverture instanciée. Première forme en boules à facettes
  abandonnée aussi : elle se lisait comme des choux low-poly.
- `npm run build` réussit sur `8bcaeda`. Aucune mesure de performance depuis `61fb90e`.

## Prochaines actions

**Remplacées par la section E de la passation.** Gardées pour mémoire :

Ordre retenu après la critique du 26/12 (composition d'abord, la vue de conduite comme juge) :

Fait depuis : lots 81, 82, 97 ; en bonne partie 83 à 88, 90 à 92, 94 (voir la phase J). Reste, dans l'ordre :

1. Namib (lot 93) : les cuvettes blanches et leurs arbres morts sont faites, les dunes sont un tiers plus hautes.
   Reste le grand mur de sable à crête fine derrière les cuvettes et le sable soufflé sur les crêtes.
2. Mojave : l'arbre pétrifié géant est fait ; reste la vue d'ensemble `mojave-afternoon` et le sol pâle entre les
   bois (routes 27 à 29 du tirage). Atacama : volcans, tours de sel et routes de sel faits ; reste le noir des cônes,
   l'eau des lagunes et la chaussée sous le sel.
3. Bibliothèque de compositions (lot 89) : cratère contaminé, cirque, vallée des géants, oasis morte, falaise
   suspendue. Versants des vallées encore nus là où le pays est sableux : bandes de roche, arbres le long des lits
   (lot 84).
4. Surplombs (lot 96), écorce des racines de près, cheminées de fée géantes, nuit (lot 95).
5. **Passe de performance avant le jalon 2** : le chantier de composition coûtait 10 % d'images et 28 % de calcul de
   terrain aux mesures 12 et 13, prises avant les bois, les vallées et le sol dur. Build `refonte-p` (`ac8dce3`) prêt
   à mesurer. Leviers : recherche des géants, pose des objets par parcelle, bruits des vallées et du sol dur.
6. Refaire la galerie (`tools/gallery.mjs`, options `--roads` et `--places`) et pousser `wip/refonte` après chaque
   étape visible. Dernière galerie : commit `804b195` (27/12/2026), images de travail dans
   `bench-results/refonte/work/gal-7` et `gal-7r`.
7. Jalon 2 seulement ensuite : seconde critique indépendante, shaders compilés sous l'écran de chargement, tests,
   build, fusion dans `main` avec le style contrasté et la génération 5 par défaut, publication, vérification.
   À contrôler à ce moment-là : les créatures claires du Chiendent sous le style contrasté. La betterave sucrière
   (ivoire) vue de loin, en foule, est brûlée presque au blanc : c'est la « toupie blanche » de la scène
   `outback-afternoon`, pas un défaut de rendu du décor (une harde d'une quarantaine de créatures passe dans la scène
   même sans événement).
