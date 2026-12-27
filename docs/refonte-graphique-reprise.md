# Refonte graphique : où reprendre

> **Mission arrêtée le 27/12/2026 à la demande de Guillaume, et transmise à Codex.** Commencer par
> [passation-refonte-codex.md](passation-refonte-codex.md) : état du dépôt, carte du code, lots classés, backlog, dette,
> vérifications reportées. Cette fiche garde le fil des étapes et les pièges.
>
> - Dernier code : `85dafe6` sur `wip/refonte` (arbustes de `src/cover.ts`, **WIP**, ni entièrement vus ni mesurés).
> - **Priorité nouvelle** : programmer le moteur et les fonctions graphiques manquantes ; regrouper les vérifications
>   visuelles plus tard. Une capture non regardée ne bloque plus un chantier codé.
> - La documentation à jour est sur `wip/refonte` ; celle de `main` s'arrête à `9d5ee4d` (pousser `main` publie le site).

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (27/12/2026, 8 h 42)

- **Chiendent : terminé, en ligne et vérifié** (`4ccae52` pour le code, `43a58bc` pour le suivi ; quatre familles).
  Jalon 1 atteint. Plus rien à faire dessus, sauf un bug signalé.
- **Refonte graphique** : tout le code est dans la branche `wip/refonte` (poussée sur GitHub depuis le 26/12 ;
  `git worktree list` pour son dossier, `git log --oneline main..wip/refonte` pour ce qu'elle contient). Elle contient :
  valeurs artistiques centralisées (`src/look.ts`), étalonnage sans passe de plus, laboratoire `?environment-lab`,
  cumulus et leurs ombres, direction B (`contrast`) retenue, air de chaque désert, sable et strates retravaillés, sable
  qui rampe, falaises en roche massive, chaînes lointaines peintes, réglage « Détails du paysage », `tools/ab.mjs`.
- **Critique indépendante du 26/12** sur 30 scènes (`bench-results/refonte/milestone2-b/`) : « à moitié convaincant ».
  Couleur et atmosphère réussies ; formes du relief et premiers plans vides, non. Tableau dans le suivi.
- **Réponse aux deux défauts les plus graves, commitée** :
  - `00f080a` **génération 5 du relief** (`LATEST = 5`) : falaises sur talus en gradins, ligne de mur à alcôves et
    contreforts, sommets à deux niveaux, mesas régionales refaites. Générations 1 à 4 vérifiées identiques au bit près.
  - `f4bb645` **pierres et touffes en relief** autour de la caméra (`src/cover.ts`), ombres portées de près ;
    éclairage du décor sous la lune corrigé. Coût : 0,11 ms par image sur la puce intégrée de la tour.
- **Commité depuis dans `wip/refonte`** (tout a été vu à l'image, 0 erreur de shader) : dunes de la génération 5 à
  crête vive (`05ae9bb`), cactus procéduraux (`08f3ffc`), fissures irrégulières et versants de dune (`4a28fcf`), nuit
  qui perd son rouge (`a828234`, `e21b09c`), falaises lointaines (`744e4a5`), lieux `gen5` des scènes de référence
  (`7f0867d`), ombres du relief sans dents de scie (`1bf68f9`), pierres allégées (`2098a2a`). Build de mesure
  `bench-results/builds/refonte-l`.
- **Piège découvert : retoucher le relief de la génération 5 peut déplacer le point de départ d'un monde**, et
  toutes ses grandes formes avec lui (c'est arrivé au monde 177, puis au monde 42 avec les vallées). Parade en place :
  le départ est cherché sur le relief d'avant les vallées et le sol dur (drapeau `seeking` de `src/worldgen.ts`) ;
  tout ajout au relief brut doit être coupé pendant cette recherche. Après un tel ajout, vérifier que
  `world.offsetX` / `offsetZ` des mondes 42 et 177 n'ont pas bougé. Les routes, elles, se déplacent : les scènes de
  référence ont pour cela un lieu `gen5`. Détail dans « Problèmes rencontrés » du suivi.
- **Décision : pas de publication avant une seconde critique** sur les 30 scènes refaites en génération 5. Le style
  par défaut reste `legacy` tant que le jalon 2 n'est pas prêt.

## Recadrage de Guillaume (26/12/2026) : à relire avant tout

Texte complet à la fin de `docs/mission-refonte-graphique.md`. En résumé :

- **L'effort va à la transformation visible**, plus à la mesure : un surcoût graphique raisonnable est accepté, les
  micro-optimisations attendent la stabilisation. Seules les régressions importantes se surveillent.
- **Critère** : interface masquée, trois secondes de regard, on a changé de dimension graphique. Un avant / après doit
  se comprendre sans explication.
- **Exagérer** : formes, proportions, couleurs, géologie, végétation. Monde conçu pour Pete, formations impossibles
  permises si elles tiennent dans l'univers (réseau de racines géantes du Chiendent, civilisation végétale).
- **Trois paysages dignes d'une bande-annonce avant de généraliser** aux autres régions. Question à se poser :
  « quelqu'un qui ne connaît pas le projet aurait-il envie de découvrir ce jeu ? »
- **Pousser `wip/refonte` sur GitHub régulièrement**, sans la fusionner prématurément dans `main`.
- **Galerie avant / après** dans le dépôt (`docs/galerie-refonte/`, douze scènes en WebP, réussies et ratées) : la
  refaire avec `tools/gallery.mjs` après chaque étape visible.

## Critique de la galerie par Guillaume (26/12/2026) : elle fixe la priorité

Texte complet à la fin de `docs/mission-refonte-graphique.md`, tableau des notes dans le suivi. L'essentiel :

- Rendu global noté 5,5 sur 10 (3 avant). Couleur, ciel, falaises de l'Arizona : bonnes fondations.
- **Le problème n'est plus le shader, c'est la composition des paysages.** Il manque les échelles de 1 à 100 m :
  buissons, blocs, amas rocheux, ravines, collines, petites falaises. Les pierres sont « saupoudrées comme sur une
  pizza ». La vue de conduite (route droite, terrain plat, horizon vide) est la plus mal notée et la plus importante.
- Demandé : raisonner en level designer, bibliothèque de compositions paramétriques, routes qui révèlent des
  panoramas, formations végétales fantastiques du Chiendent, identité géométrique de chaque désert, oser les
  proportions impossibles.
- **Nouveau critère** : juger depuis la caméra de conduite, sur une trentaine de lieux tirés au hasard le long de
  plusieurs trajets, pas seulement les plus beaux endroits.
- Lots 79 à 97 (phase J du suivi).

## Fait depuis cette critique (26/12/2026, dans `wip/refonte`, poussée sur GitHub)

- `2d8f032` **rochers de 4 à 78 m en familles** (`src/outcrops.ts` : tours, tas de granit, dos de baleine, cônes),
  **portes** à cheval sur les routes, outil `tools/reference-scenes.mjs --roads 30` (trente lieux de route au hasard,
  caméra de conduite) et `--drive "x,z,cap"`.
- `aa930b6` **géants** : arche monumentale sous laquelle passe la route, **racines du Chiendent** à tête de chardon
  magenta (`giantIn()` de `src/worldgen.ts`, `src/roots.ts`) ; rides du sable par plaques et par désert.
- `864e63a` **bords de route composés** (`gather()` de `src/scatter.ts`) : blocs au pied des rochers, plantes à
  l'abri, bosquets par désert, groupes hauts le long des routes ; termitières et spinifex ; touffes peintes au loin.
- `418b0ad` **gradins** (`src/ledges.ts`) : petites falaises de 6 à 16 m dans les plaines, routes en tranchée.
- `88bede1` **Atacama** : lagunes turquoise, sel teinté, montagnes rayées de veines minérales, cônes de cendre.
- `16e240d` **volcans** noirs côtelés à calotte blanche, lagunes en chapelets de bassins, **nuit de cinéma** (parois
  sombres, cactus refroidis, phares qui portent à 60 m). Tout changement du relief d'une grande forme déplace les
  routes de la génération 5 autour d'elle : les lieux de `--roads 30` changent alors dans ce désert.
- `b8aec89` **crêtes** (`src/ridges.ts`) : lignes de reliefs de 40 à 130 m dans les plaines, posées après les routes
  (elles ne les déplacent pas), portes là où une route les croise, lits de rivière creusés (`wash()`), éboulis.
- `1010f84` crêtes dosées par région (`ridged()` de `src/biomes.ts`), `61fb90e` **pied des crêtes sans fossé ni
  dents de scie** (les gradins passent dessous, le pied s'évase), strates ondulées, granit ocre du Mojave, cinq lieux
  de génération 5 dans les scènes de référence (`outback-walls`, `arizona-barrier`, `mojave-heaps`,
  `atacama-painted`, `atacama-lagoon`).
- **Mesures 12 et 13** (suivi, section des mesures) : tout le chantier de composition coûte 10 % d'images et 28 % de
  calcul de terrain sur la puce intégrée de la tour ; les crêtes seules, 3 %. Attention : le build `refonte-l` date de
  18h34 (`e21b09c`), avant tout ce chantier. Une passe de performance est due avant le jalon 2.
- `5c7300f`, `3b86067` **bois** : arbres de Josué (Mojave) et saguaros (Arizona) par centaines sur 70 à 190 m de
  rayon, géants au cœur ; troisième niveau de détail au-delà de 200 m ; lacs secs du Mojave en argile ocre craquelée.
- `ac8dce3` **vallées** : chaque rivière à sec coule au fond d'une vallée de 200 à 350 m de large et de 7 à 41 m de
  profondeur, avec une paroi de roche par endroits ; les routes y descendent. **Arbres morts** à grande ramure sur
  les lacs secs et les cuvettes. Lieux de référence repris (`arizona-side`, `arizona-cirque`, `border-road`).
- `d5e77ce` **Outback** : nappes de terre rouge tassée et de gravier, cuvettes d'argile terre cuite, spinifex doré,
  rides du sable plus rares et plus basses hors des mers de dunes.
- `c202cd3` **Namib** : vleis (cuvettes d'argile blanche de 190 à 330 m fermées par les dunes, forêt d'arbres morts
  dessus), dunes rehaussées par endroits, plus de sel sur un sol relevé par une route ou une grande forme.
  Vleis du monde 177 : (317, 1447), (2270, 3815), (373, 3711), (4203, 7698), (2476, 5478).
- `cec37ba` **arbres pétrifiés géants** (`kind: 'tree'` de `src/landmarks.ts`), surtout dans le Mojave ; lieu de
  référence `namib-dunes` posé sur un vlei.
- `2ddab3a` **Atacama** : champs de concrétions de sel (tours crème, `tufa_*` de `src/cactus.ts`), croûte de sel
  jusque sur les routes des salars, lieu `atacama-volcano` au bord d'une lagune face à une montagne rayée.
- `73d2af8` **volcans de l'Atacama** : un triangle de routes resté vide retente sa chance pour un volcan (`shapeIn()`
  de `src/worldgen.ts`, génération 5 seulement). Monde 177 : sept volcans au lieu d'un, dont (-1909, -14025) et
  (797, -15033) au-dessus de lagunes. `804b195` : lieux de référence `atacama-root`, `atacama-towers`,
  `mojave-stonetree`. Galerie refaite à ce commit (images dans `bench-results/refonte/work/gal-7` et `gal-7r`).
- Piège rencontré : dans `Place`, `width` est non nul sur tout le talus d'une route (jusqu'à 118 m du bord), pas
  seulement sur la chaussée. Pour savoir si l'on est sur une route, lire `away` (mètres jusqu'au bord).

- `85dafe6` **arbustes en relief** (`src/cover.ts`, lot 98) : tapis par contrées et fourrés jusqu'à 240 m, deux niveaux de
  détail, hors des lieux construits. Travail interrompu : détail en section H de la passation.
- `tools/probes/` : les sondes utiles au générateur, versées pour la reprise.

## Prochaine action

**Remplacée le 27/12 par le backlog de la passation (section E).** Pour mémoire, l'ordre prévu avant l'arrêt :

Tous les déserts ont été repris une fois. Dans l'ordre : Mojave encore pâle entre ses bois (routes 27 à 29 du
tirage, scène `mojave-afternoon`), mur de dunes et sable soufflé du Namib, bibliothèque de compositions (lot 89 :
tableau « où en est chacune » dans le suivi), passe de performance (aucune mesure depuis `61fb90e`), jalon 2. Regarder chaque étape depuis
la caméra de conduite (`--roads 30`), refaire la galerie (`node tools/gallery.mjs bench-results/refonte/avant <après>
--roads <dossier> --places <après>`), pousser `wip/refonte`.

## Rappels qui évitent une erreur

- Aucune échéance : la qualité passe avant la vitesse.
- Regarder réellement chaque capture avant de conclure. Ne jamais donner une mesure prise en rendu logiciel pour
  représentative, ni inventer un chiffre.
- La machine de référence (i7-8665U, Intel UHD 620) n'est pas atteignable d'ici : les mesures se prennent sur la tour
  (`tools/gpu.mjs`, `INTEGRATED=1` pour sa puce intégrée) et sont étiquetées comme telles.
- Publier seulement des jalons stables, après tests et build, puis vérifier la production (`node tools/check-online.mjs
  https://guillaumehanotel.github.io/raptor-drive/`). Pas de `push --force`.
- Ce qui change les hauteurs, les routes ou les collisions du monde demande une nouvelle version de génération.
- Ne jamais commiter : `docs/mission-*.md`, `tools/_tmp-*.mjs`. Le dépôt est public : ni musique, ni fichier privé.
