# Suivi de la mission « Le Chiendent »

Mission : `docs/mission-nuit-chiendent.md` (consigne de Guillaume, fichier local laissé hors du dépôt) · lancée le 25/12/2026 à 22h23. Ce fichier suffit pour reprendre le
travail après une coupure.

> **Plus aucune échéance** (consigne de Guillaume du 25/12/2026 vers 23h35, recopiée dans
> `docs/mission-refonte-graphique.md`, fichier local lui aussi) : l'heure limite de 10h00 est supprimée, la qualité passe avant la
> vitesse, tout le périmètre reste dû (objectifs avancés, évolution génétique, passes artistiques, optimisations, tests). Quand le
> Chiendent est terminé, publié et vérifié en production, **enchaîner sans attendre sur la mission 2** (refonte graphique de
> l'environnement) : lire ce second document en entier, créer `docs/refonte-graphique-suivi.md` et `docs/refonte-graphique-reprise.md`.

## Prochaine action

Dans l'ordre (mis à jour le 26/12 à 12h10, heure lue sur la machine) :

1. ~~Première publication~~, ~~labo (LOT 14)~~, ~~accessoires (LOT 12)~~ : faits, publiés, vérifiés en production.
2. ~~Manières par famille, outillage d'évolution (LOT 15), passe artistique n° 2, corrections de performance et scénario
   de foule (LOT 17)~~ : publiés (`adc7993`) et vérifiés en production le 26/12 à 5h30. Détail juste dessous.
3. ~~Quatrième architecture (LOT 16, Chardon roulant), planches manquantes, marche du Flétri, validation (LOT 18-19)~~ :
   faits le 26/12 à 12h10, détail dans « État final du 26/12 à 12h10 ».
4. ~~Déploiement final (LOT 20)~~ : `4ccae52` en ligne et vérifié le 26/12 à 12h16. **La mission Chiendent est
   terminée** ; ce qui reste ouvert est dans « Ce qui reste » ci-dessous.
5. Suite : la mission 2, sans attendre (`docs/mission-refonte-graphique.md`, reprise dans
   `docs/refonte-graphique-reprise.md`).

### Ce qui reste (rien de bloquant)

- Jamais joué par un joueur : tout a été jugé par des programmes et sur captures. L'allure, les voix et le plaisir de
  jeu attendent l'avis de Guillaume.
- Jamais mesuré sur le portable de référence (Intel UHD 620) ni sur un téléphone : les mesures viennent de la tour
  (carte intégrée AMD Radeon, deux cœurs).
- Le Chardon n'a pas d'événement scénarisé à lui (meute qui traverse la route avec le vent) : il n'apparaît que dans la
  population ordinaire, les hordes de contrôle et le lien `?chiendent`.
- `check-zombies` et `check-uruks` (anciens modèles) échouent comme avant la mission sur deux critères (`separation`,
  `Batched`) : à reprendre à part, ce n'est pas le Chiendent.
- Mineur : pattes qui se croisent à l'œil en course (Betterave, Mygale).

### Dernier lot publié (`adc7993`, 26/12 à 5h28)

- **Manières** (`src/breeds.ts`, `src/chiendent/breed.ts`, `src/zombies.ts`) : la Betterave rugit selon son gène `temper`
  (`roars`), la Mygale arrive de côté selon `strafe` (`flank`, constantes `FLANK`), les Flétris qui errent se rejoignent
  selon `pack` (`flock`, constantes `FLOCK`). Contrôle « chaque famille a ses manières » dans `tools/check-chiendent.mjs` :
  Mygale écartée de 7,3 m puis à 2,9 m du véhicule, Betterave à 0,0 m de la ligne droite pendant sa charge, deux Flétris
  revenus à 0,6 m l'un de l'autre. La mesure de la Betterave s'arrête à 8 m du véhicule : une fois arrivée elle prend
  place autour de lui (jusqu'à 3,2 m de côté), ce qui n'est plus la charge.
- **Évolution** (`tools/chiendent/bank.mjs`, `tools/chiendent/trials.mjs`) : contrôle `terrain` (pentes de 14° et bosses),
  lignée de chaque génome, rapport `tools/chiendent/bank.report.json`, sélection manuelle `tools/chiendent/selection.json`
  (boutons « Écarter de la banque » / « Reprendre dans la banque » / « Copier la sélection » du labo), essais de choc
  simulés sur toute la banque. Nouveau : `deal` répartit à parts égales les visages des Betteraves et les collets des
  Mygales parmi les génomes gardés (la recherche étale les corps, pas les visages : 30 Betteraves sur 36 avaient le même).
- **Labo** : « Choc » et « Chute » relèvent d'abord la créature ; `desk.stand` exposé aux outils.
- **Passe artistique n° 2** : section du même nom plus bas.
- **Performances** : section « Relecture performances » plus bas, avec ce qui a été fait point par point et les mesures.

Rappels d'outillage : banque à régénérer **sans** `--allow` après chaque changement d'une espèce
(`node tools/chiendent/bank.mjs --count 36`, ~2 min, puis `--check --count 36`). Les tests du revolver demandent les anciens
modèles (`tools/range.mjs`, `hostiles=classic`) ; les balles sur le Chiendent sont dans `check-chiendent`.

Les tests longs tournent sur une copie figée du code (`scratchpad/snap`, Vite sur 5176, `scratchpad/snap.sh` la rafraîchit) pour ne
pas être perturbés par les modifications. Le dossier `radio/` y est un lien vers le vrai (jamais copié).

## État de la production

| Quoi | État |
|---|---|
| Commit en ligne au lancement | `cb9cd96` (workflow Pages réussi le 25/12 à 22h18) |
| En ligne le 26/12 à 1h30 | `acec53e` : une **autre session** a posé son commit de documentation par-dessus mon commit local `c9749dd` et a poussé les deux le 25/12 à 23h13 (workflow réussi). `c9749dd` n'ajoutait que du code que le jeu ne charge pas, et la page du labo n'était pas dans le build (`creature-lab.html` répond 404 en ligne) : le jeu publié est donc celui de `cb9cd96`, sans Chiendent |
| Dernier commit de la mission poussé | `ab902e8` le 26/12 à 1h55 : workflow « Publish on GitHub Pages » n° 51873947889 réussi en 52 s |
| Chiendent dans le jeu publié | **oui, vérifié sur le site réel le 26/12 à 2h00** |
| Labo interactif publié | `1bffcbf` le 26/12 à 2h40 : workflow n° 51878188034 réussi ; **vérifié sur le site réel** (`check-lab` et `check-online` « Tout est bon », build servi `index-otqqyi-V.js`) |

| Accessoires publiés | `bbb0db1` le 26/12 à 3h45 : workflow n° 51885691110 réussi ; **vérifié sur le site réel** (`check-online` et `check-lab` « Tout est bon », build servi `index-B78A5BKi.js`) |
| Manières, banque évoluée, passe artistique n° 2, plafond de foule | `adc7993` le 26/12 à 5h28 : workflow n° 51896708011 réussi ; **vérifié sur le site réel** (`check-online` et `check-lab` « Tout est bon », build servi `index-DiHx9otK.js`, le même que celui du commit reconstruit dans une copie propre) |
| **Version finale** : Chardon roulant, Flétri retouché, corps au sol stabilisés | `4ccae52` (avec `7c2a197`) le 26/12 à 12h11 : workflow n° 51939409438 réussi en 1 min 04 ; **vérifié sur le site réel à 12h16** : `check-online` « Tout est bon » (build servi `index-BpXreesG.js`, quatre familles devant le véhicule, 7 fauchées, labo ouvert), `check-lab` « Tout est bon » sur le site ; la graine 888733289, qui n'existe que dans la banque régénérée, est bien dans les fichiers servis. Captures : `bench-results/chiendent-final/online/` |

Preuves de la vérification en production (`node tools/check-online.mjs https://guillaumehanotel.github.io/raptor-drive/`, Chrome
sur la carte graphique de la tour, à l'heure de l'horloge) : « Tout est bon ».

- Build servi : `index-BJNQHYmN.js` (avant le push : `index-4Jb300K1.js`) ; `creature-lab.html` répond 200 (404 avant).
- Ouverture : réglage sur « Chiendent », peuple poussé sans téléchargement, aucun fichier manquant, aucune erreur.
- Partie : le désert se peuple (10 Flétris et 4 Betteraves au moment du relevé), voix synthétisées prêtes.
- Autre monde (touche N, tempête) : arrivée dans le désert n° 5, son peuple est prêt quand la tempête retombe, 8 troupeaux pour
  8 créatures poussées.
- Rencontre `?chiendent` : 3 Flétris, 3 Betteraves, 3 Mygales devant le véhicule ; 3 fauchées à 98 km/h, corps articulé de 14
  segments, sève sur la route, 186 débris. Vu : `bench-results/online-prod/encounter-hit.png` (créatures en l'air, taches magenta
  et ocre, feuilles, compteur à 3).
- Préférences : `off` reste sans créature, `classic` ramène zombies et Uruk-hai.
- Labo : `?creature-lab` ouvre `creature-lab.html`, quatre créatures de 3 400 à 3 600 triangles à côté de Pete.

Vérification du 26/12 à 2h45, après la publication du labo (`1bffcbf`) : `node tools/check-lab.mjs
https://guillaumehanotel.github.io/raptor-drive/` passe ses 15 contrôles sur le site réel (pupitre, gènes des trois familles,
essais de choc, chute et tir, génome relu, galerie, téléphone, planches) ; `check-online` rejoué sur le site : ouverture,
partie (14 Flétris et 6 Mygales au relevé), autre monde (désert n° 4, 16 troupeaux pour 16 créatures poussées), rencontre
(3 fauchées à 89 km/h, 11 segments, 158 débris), préférences, labo avec son pupitre. Le workflow de `b52ddcc` (documentation)
avait réussi lui aussi (n° 51874234711).

Vérification du 26/12 à 3h50, après la publication des accessoires (`bbb0db1`) : `check-online` sur le site réel, carte
graphique : ouverture sans fichier manquant, partie (10 Flétris et 4 Betteraves au relevé), autre monde (désert n° 2, 8
troupeaux pour 8 créatures poussées), rencontre (3 fauchées à 96 km/h, 14 segments, 185 débris), préférences, labo. `check-lab`
sur le site réel : 15 contrôles, dont les gènes des trois familles **avec leur chapitre « Accessoires »** (ce contrôle échoue
sur un build d'avant). Capture regardée : la rencontre dans l'Atacama, créatures devant le Land Cruiser.

Vérification du 26/12 à 5h30, après la publication de `adc7993` : le site sert `index-DiHx9otK.js`, nom obtenu aussi en
reconstruisant ce commit dans une copie de travail propre (le build du dossier de travail porte un autre nom : il n'est pas
la référence). `check-online` sur le site réel, carte graphique : ouverture sans fichier manquant, partie (12 Flétris et
11 Mygales au relevé), autre monde (désert n° 5, 8 troupeaux pour 8 créatures poussées, prêtes quand la tempête retombe),
rencontre (4 fauchées à 96 km/h, 14 segments, 384 débris), préférences, labo. `check-lab` sur le site réel : 16 contrôles.
Capture regardée : les trois familles devant le Land Cruiser dans l'Atacama, Mygales violettes et Betteraves à feuilles.

Retour arrière : `git revert` des seuls commits de la mission (jamais de `push --force`).

## Décisions techniques

1. **Tout est généré dans le navigateur à partir d'un génome**, sans fichier de modèle : géométrie, squelette, poids, couleurs, marche.
   Une graine et une version redonnent la même créature. Le code vit dans `src/chiendent/`.
2. **Le système existant est gardé** (`src/zombies.ts` : apparitions, poursuite, hordes, visée, compteur). Chaque génome du Chiendent
   est une `Breed` de plus (`src/chiendent/breed.ts`). Le marcheur est une classe abstraite `Walker` à deux variantes : `Puppet` (anciens
   modèles à animations enregistrées) et `Sprout` (créature générée, pose calculée à chaque image).
3. **Marche calculée, pas enregistrée** : la pose est une fonction de (allure, phase, vitesse). Le pied posé recule exactement à la
   vitesse du corps, donc il ne glisse pas. La même fonction est échantillonnée (16 poses × 5 allures) dans une texture pour les
   créatures lointaines et les hordes (`src/chiendent/herd.ts`, un seul appel de dessin par génome).
4. **Corps articulé générique** (`src/chiendent/carcass.ts`) construit depuis la description anatomique ; l'ancien `src/ragdoll.ts`
   reste tel quel pour zombies et Uruk-hai (aucun risque de régression). `anatomy(root)` rend les segments de l'un ou de l'autre.
5. **Peu de morphologies chargées à la fois** (quelques génomes par famille, tirés de la banque selon la graine du monde et le désert),
   variées ensuite par individu : taille, teinte, phase, cadence. C'est ce qui garde les lots de rendu.
6. **Aspect** : formes lisses, couleurs par sommet (palette, salissures, creux assombris) multipliées par une petite texture peinte
   générée (nervures, taches, fibres), comme les textures peintes de Pete. Une seule matière pour toutes les créatures.
7. **Réglage** « Créatures hostiles » : Chiendent (défaut) / Zombies et Uruk-hai / Aucune. Une seule clé, `raptor-drive:zombies` :
   `on` (ou rien) = Chiendent, `classic` = anciens modèles, `off` = aucune. Les joueurs qui avaient coupé les zombies restent sans créature.
   `?hostiles=classic|chiendent` force le choix le temps d'une visite (tests, mesures).
8. Adresses : `?creature-lab` (laboratoire, page à part), `?chiendent` (démonstration : les trois familles devant le véhicule,
   sans toucher aux préférences).
9. **Toute créature du jeu est un génome de la banque**, tel quel (seule la poussière change, c'est une couleur) : la banque passe
   les contrôles stricts de `tools/chiendent/bank.mjs` (pose, marche sans glissement, maillage, budget de triangles), qu'un tirage
   au hasard pendant le jeu ne peut pas garantir. La variété vient du choix dans la banque, pas de mutations en direct.
10. **Peuplement par désert** : les six déserts cohabitent dans un monde ; `Zombies` garde une population par désert (`tribes`),
    poussée à la demande en tranches de 1,5 ms (celle du départ sous l'écran de chargement), et la libère au changement de monde
    (`uproot`). Le désert autour du joueur est relu à chaque vague d'apparitions (toutes les 0,6 s), pas à chaque créature, et
    celui qui se trouve à 8 s devant le véhicule commence à pousser avant qu'il y arrive. **Un désert dont le peuple pousse encore
    reste vide** : jamais les créatures d'un autre à sa place. Après un changement de monde, le désert du point d'arrivée
    (`Vehicle.ARRIVAL`) pousse en premier, pendant la tempête.

## Ce que l'audit a trouvé (hypothèses humanoïdes à lever)

- `src/ragdoll.ts` : onze segments nommés d'après les os Mixamo (`Hips`, `Spine1`, `LeftArm`…), rotules et réflexes pensés pour un humain.
- `src/zombies.ts` : torse à 0,81 m et marge de choc (0,94 ; 1,52 ; 0,94) pour tous, capsule d'obstacle unique, hauteur de visée `breed.tall`,
  deux familles en dur (`zombie`, `uruk`) pour les sons et les quotas (60 marcheurs dont 24 Uruk-hai, 12 corps).
- `src/crowd.ts` : cuit les poses avec un `AnimationMixer` et des clips ; à ouvrir à une pose calculée.
- `src/events/band.ts`, `zombies.figure()` : `uruk >= 0` choisit l'espèce ; à traduire pour le Chiendent.
- `src/blood.ts` : sang rouge en dur (`Batch.color`). `src/audio/index.ts` : voix `groan`, `uruk-*`.
- Outils : `tools/stage.mjs` + `window.__game` + `tick()` pour rejouer le vrai jeu ; `tools/gpu.mjs` (`launchOnCard`) pour la vraie
  carte graphique ; les tests sans navigateur passent par `vite.ssrLoadModule`.

## Lots

### Phase A
- [x] LOT 0 — état initial : `main` propre, seul fichier non suivi `docs/mission-nuit-chiendent.md` (celui de la mission) ; Playwright 1.61,
  Chromium présent ; un autre serveur écoute sur 5174 (pas le mien, ne pas y toucher) ; Vite de la mission sur 5173.
- [x] LOT 1 — audit (ci-dessus)

### Phase B
- [x] LOT 2 — génome et anatomie commune (`src/chiendent/genome.ts`, `anatomy.ts`, `sculpt.ts`, `paint.ts`, `blueprint.ts`, `body.ts`)
- [x] LOT 3 — le Flétri (`species/wilted.ts`) : bipède, 18 os, ~3500 triangles de près
- [x] LOT 4 — la Betterave de combat (`species/beet.ts`) : quadrupède, 23 os, galop
- [x] LOT 5 — la Mygale racinaire (`species/spider.ts`) : six pattes, 24 os, marche en trépied

### Phase C
- [x] LOT 6 — corps articulés génériques (`src/chiendent/carcass.ts`, construit depuis `Design.parts`)
- [x] LOT 7 — collisions automobiles : vérifié à 80 km/h pour les trois familles ; reste 30/150/220/300 km/h et la séquence d'images
- [x] LOT 8 — revolver et Pete : capsule de visée orientée, 1 / 3 / 2 / 1 balles (Flétri, Betterave, Mygale, Chardon) ; `test-revolver`,
  `check-revolver first | second | third` et le volet « Balles » de `check-chiendent` passent sur l'état final (26/12 à 12h)
- [x] LOT 9 — effets végétaux : sèves par famille (sol, pneus, carrosserie), feuilles/pelures/écorces qui volent, voix synthétisées
  (`src/audio/vegetal.ts`, jamais écoutées : jugées sur mesures seulement)

### Phase D
- [x] LOT 10 — première publication (réglage du menu, lien `?chiendent`, entrée `?creature-lab`) : en ligne depuis le 26/12 à 1h30,
  vérifiée en production à chaque lot

### Phases E à H
- [x] LOT 11 — morphologies : banque de **108 génomes validés** (36 par famille, 6 par palette), `src/chiendent/bank.json`,
  refaite à l'identique par `node tools/chiendent/bank.mjs --count 36` ; tout ce qui marche dans le jeu en sort
- [x] LOT 12 — accessoires (`src/chiendent/gear.ts`, section `gear` du génome, 26/12 à 4h20). Quinze objets à taille réelle,
  modelés dans le maillage de la créature (zéro appel de dessin en plus), construits avant la patine pour être salis comme elle :
  casque de chantier, seau, pot de fleurs cassé, pneu, cône, lunettes rondes, lunettes de soudeur, gilet, sac de farine, carton,
  panneau, bidon, plaque de tôle, bottes dépareillées, fût. Emplacements par famille : Flétri tête / yeux / corps / main / pieds,
  Betterave tête / dos / corps, Mygale abdomen / avant-corps / pattes. Règles : au plus deux objets (trois pour 15 % des
  nouveau-nés, jamais plus), carton et bidon incompatibles, une paire de bottes n'est jamais assortie, sous un chapeau les
  feuilles sortent à plat du bord, une patte bottée n'a ni orteils ni griffe. Probabilités de naissance par emplacement
  (`HABITS`, 7 à 24 %), objets rares pondérés (pneu, cône, fût). **Perte au choc** : chapeau, pneu, panneau, carton ont leur os
  et un `LooseSpec` ; au-delà d'une vitesse de tenue (3,5 à 9 m/s) le corps articulé leur donne une pièce physique libre.
  **Compatibilité** : gènes `optional`, version du génome inchangée, un génome d'avant reste valable et donne la même créature
  nue (testé, maillages comparés sommet par sommet). **Budget garanti par le générateur** : une créature trop lourde une fois
  habillée est remodelée avec des formes rondes un peu moins fines (`thrift`, `blueprint.ts`), 0 nouveau-né hors budget sur
  400 par famille. **Par désert** (`habitats.ts`) : la banque est habillée selon le désert où chaque couleur est chez elle,
  82 % des objets croisés viennent du désert où on est, une créature sur deux reste nue.
- [x] LOT 13 — patrimoine régional : `roster(graine du monde, désert)` (`src/chiendent/roster.ts`) donne à chacun des six
  déserts ses 8 créatures (table `HABITATS` : famille dominante, couleur dominante propre à chaque désert, goûts de forme,
  un étranger par famille nombreuse), la poussière du lieu sur elles ; une horde garde les créatures du désert où elle est née ;
  le désert d'à côté pousse avant qu'on y arrive ; un autre monde fait repousser les siennes. La génération du terrain n'est pas touchée
- [x] LOT 14 — laboratoire : pupitre complet (`src/chiendent/lab/desk.ts`, `overlay.ts`, `trial.ts`), chargé à part du jeu.
  Chaque point de la liste de la mission y est : nouvelle créature, architecture, graine, reproduire une créature de la banque,
  régler chaque gène de forme et de démarche, squelette / colliders / articulations / appuis / pose de repos, marche, course,
  poursuite, chute, choc automobile à vitesse réglable, tir, ralenti, pause, Pete en référence, métriques de géométrie et de
  physique, export et import du génome JSON, galerie. `tools/check-lab.mjs` s'en sert pour ses propres validations
- [x] LOT 15 — évolution (MAP-Elites) : `tools/chiendent/bank.mjs` (grille de 6 × 6 par palette, lignée, contrôles de terrain) et
  `tools/chiendent/trials.mjs` (essais de choc simulés sur toute la banque), publiés dans `adc7993`
- [x] LOT 16 — architectures supplémentaires : quatrième famille, le Chardon roulant (voir la section du lot)
- [x] LOT 17 — performances : corrections publiées dans `adc7993`, mesure finale dans « État final du 26/12 à 12h10 »
- [x] LOT 18 — contrôle artistique : retouches du Flétri et planches manquantes (voir « État final du 26/12 à 12h10 »)
- [x] LOT 19 — validation (même section)
- [x] LOT 20 — déploiement final : `4ccae52` en ligne et vérifié le 26/12 à 12h16 (voir « État de la production »)

## LOT 16 — Chardon roulant (plan `thistle`) : terminé, relu, publié avec les retouches du Flétri

Journal tenu au fil de l'eau par le fork chargé du lot (reprise le 26/12 à 8h13 après une coupure à 5h50 : la première
tranche n'avait fait que lire le code, aucun fichier écrit).

**Décisions prises avant d'écrire**

- Corps : une cage de tiges (os `cage`, qui tourne autour de l'essieu) autour d'un cœur sombre (os `heart`, enfant de
  `body`, donc jamais entraîné par la cage) ; six os `sector` gonflent la cage pour la menace ; fleurs et objet pris dans
  les épines sur leurs propres os (ils se détachent au choc).
- Roulement sans glissement exact : l'angle de la cage vient de la distance par une table `distance ↔ angle` calculée sur
  la forme réelle de la cage (hauteur du centre selon l'angle), pas d'un rayon moyen. Une foulée = un tour complet, pour
  que les os reviennent à leur place en fin de cycle (contrôle de bouclage inchangé).
- Jeu : troisième bande féroce (`bands` passe de 2 à 3 entrées), meutes de 5 à 9, une balle, environ 8 kg, deux chardons
  par désert (un peuple reste à 10 créatures au plus : le contrôle de peuplement 7 à 10 n'a pas à changer).
- Choc : pièce centrale en boule (drapeau `rolls` sur la pièce), bonne restitution, cœur pendu à l'essieu par une rotule
  libre ; les autres familles ne passent par aucune ligne nouvelle.

**Avancement**

- [x] espèce `src/chiendent/species/thistle.ts` et enregistrements (genome, anatomy, blueprint, breeds, breed, habitats,
  roster) : `tsc` propre
- [x] jeu (`zombies.ts` : troisième bande, pente, taches), voix synthétisées (`rustle`, `rattle`, `crunch`), sève
  (paille), choc (`carcass.ts` : pièce `rolls`)
- [x] labo : famille « Chardon », fait « Roulement qui glisse » à la place de « Pieds qui glissent »
- [x] contrôles de rouleur dans `tools/chiendent/bank.mjs` (`rolls` : sol, glissement, rebonds, reliefs) ; première
  banque de 36 produite (à refaire après la dernière passe visuelle)
- [x] planches : deux passes critique → amélioration au labo, une en jeu sur la carte graphique, série finale refaite
  sur la banque définitive (labo, jeu à midi et au crépuscule)
- [x] `tools/test-chiendent.mjs`, `check-chiendent.mjs`, `check-lab.mjs`, `check-online.mjs` étendus à la famille
- [x] validations sur l'état final : toutes passent (détail dans « État final » plus bas)
- [x] README (table des familles, banque de 144, contrôles du rouleur, dix créatures par désert)
- [x] coût (`_tmp-crowd`, `npm run ride`) : mesuré seul de 9h38 à 9h47, chiffres dans « Coût » plus bas

**Journal**

- 26/12, 8h48. Espèce complète et enregistrée partout. Mesuré sur 400 nouveau-nés : 386 passent tous les contrôles
  (7 refusés par l'espèce pour cage trop bosselée, 4 pour le sol, 3 pour les bosses), glissement 0,0 à 0,2 % d'un pas de
  phase, triangles 3 094 à 4 500 / 1 151 à 1 800 / 448 à 700, 17 à 21 os. Première banque en 2 min 19 s : 36 chardons,
  six palettes × 6, note 0,82 à 0,91.
- Corrigé en route : sur une pente la cage s'enfonçait de 4 à 12 cm (elle se posait sur ce qu'il y a sous son milieu) ;
  elle suit maintenant le sol comme une roue (essieu incliné selon le dévers, appui sur la partie de la cage qui fait
  face à la pente) : 119 sur 120 passent les pentes de 14°, le dévers et les bosses.
- Passe visuelle 1 (labo) : fleurs qui ressemblaient à des masses d'armes refaites en capitule épineux + aigrette
  évasée ; yeux plus grands, pupilles larges ; bras de racine affinés ; palette « os » illisible sur le sable remplacée
  par « ronce » (tiges prune, fleur bleue) ; rameaux moins réguliers.
- Diamètre : la première banque montait à 1,33 m épines comprises ; rayon de boule ramené à 0,26–0,47 m, la banque
  tient maintenant 0,64 à 1,15 m (0,58 à 1,20 m dans toute la grille de recherche).
- Passe visuelle 2 (labo, à côté de Pete et des trois familles, puis en jeu sur la carte graphique) : aigrettes en
  mégaphone refaites avec une couronne de filaments ; tiges 30 % plus épaisses et fleurs 20 % plus grosses (la famille
  manquait de poids à côté des autres) ; casque et pot réservés aux boules d'au moins 0,72 m (un casque aussi gros que
  la boule la cachait) ; niveau lointain arrondi (6 à 8 points par tige au lieu de 5 quand le budget le permet : en
  horde les cages étaient des polyèdres) ; fleurs et objet toujours dans l'enveloppe de la boule (sur une petite boule
  ils pointent le long de l'essieu), ce qui ramène les nouveau-nés refusés pour cage bosselée de 12 % à 2 %.
- Deux défauts trouvés par les contrôles et corrigés : un NaN dans le maillage quand l'objet coiffe le moyeu d'une
  petite boule (graine 308) ; deux génomes sur 600 hors budget à l'économie maximale (les rameaux cèdent maintenant en
  dernier recours). Sur 1 500 nouveau-nés : 1 464 passent tous les contrôles, aucun hors budget, aucun maillage fautif.
- 26/12, 9h15. Banque finale (quatrième tirage, 2 min 30 s) : 36 chardons, six palettes × 6, diamètre 0,60 à 1,16 m,
  note 0,82 à 0,91, glissement 0,1 % au pire, rebonds de course jusqu'à 13,3 cm, cage à 4,1 cm du sol au pire sur les
  reliefs ; Flétris, Betteraves et Mygales : 36 sur 36 identiques chacun, ordre compris, à la banque d'avant.
  `node tools/test-chiendent.mjs` : 145 réussis, 0 en échec (110 avant ; les 5 contrôles de pieds restent pour les trois
  familles à pattes, 4 contrôles de roulement et 4 témoins s'ajoutent pour le Chardon). `node tools/check-chiendent.mjs`
  sur la copie figée : 41 ok, 0 échec. Chocs du Chardon : projeté à 9,9 m à 30 km/h (2,3 à 2,6 m pour les trois autres),
  30 m à 80, 73 m à 150, 99 m à 220, 139 m à 300 ; 7 pièces sur 7, 4 objets détachés sur 4, immobile à hauteur de boule,
  retiré. En jeu : 30,5 m roulés en 12,96 tours, écart rotation / distance 0,4 %, cœur penché de 0,18 rad au plus ;
  allure 9,84 m/s en descente, 8,21 à plat, 6,59 en montée (pente de 20 %), celle d'un Flétri inchangée.
- Un faux échec corrigé dans le contrôle lui-même (pas dans le jeu) : la caméra du contrôle de roulement ne voyait pas le
  chardon pendant une partie de la course ; une créature hors de l'image n'est pas posée, ses os ne disaient donc rien
  (16,8 % d'écart apparent). La caméra le suit maintenant ; le seuil de 5 % n'a pas bougé.
- Pousse d'un peuple (Node, 18 peuples) : 48 ms pour 8 créatures avant, 68 ms pour 10 après ; un chardon coûte 9,9 ms à
  faire pousser (Flétri 5,3, Betterave 7,1, Mygale 6,0) parce qu'il a beaucoup de tubes ; plus longue tranche entre deux
  pauses 1,06 ms (1,07 à 1,41 pour les autres), cuisson des poses 0,68 ms au plus : rien au-dessus de 2 ms.
- Voix : les huit prises existantes sont identiques à l'octet à celles d'avant (empreintes comparées), les trois
  nouvelles (`rustle`, `rattle`, `crunch`) sont finies, de 0,5 à 1,3 s, crête 0,7 à 0,85.
- 26/12, 9h30. Dernières retouches après la série de planches en jeu, puis tout revalidé :
  fleurs ramenées au violet et au magenta dans les six palettes (« ronce » avait une fleur bleue et « brûlé » une fleur
  orange, ce qui cassait l'accent de la famille demandé par la consigne) ; un Chardon est écarté sans être fauché sous
  6 km/h au lieu de 5 (le labo percute à 5 km/h pile et attend que la créature reste debout, comme les trois autres) ;
  deux oublis dans mes propres extensions de contrôles corrigés (`check-online` attendait encore deux bandes féroces,
  le contrôle de roulement de `check-chiendent` filmait à côté du chardon).

**État final (26/12, 9h30) : commandes lancées et résultats**

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | propre |
| `node tools/chiendent/bank.mjs --seeds 3000 --iterations 4000 --count 36 --bins 6 --keep 0.75 --seed 1` | 2 min 30 s ; Chardon : 2 934 graines valides sur 3 000, 36 gardés parmi 971 cases, six palettes × 6, six visages × 6, diamètre 0,60 à 1,16 m, épines 5 à 13 cm, note 0,823 à 0,911, 11 sur 36 portent un objet, glissement 0,1 % au pire, rebonds de course 13,3 cm au plus, cage à 4,1 cm du sol au pire sur pente de 14°, dévers et bosses |
| comparaison avec la banque d'avant le lot | Flétri 36/36, Betterave 36/36, Mygale 36/36 identiques, ordre compris |
| `node tools/chiendent/bank.mjs --check --count 36` | « Banque saine : chaque génome passe tous les contrôles » |
| `node tools/test-chiendent.mjs` | 145 réussis, 0 en échec (110 avant le lot) |
| `node tools/check-chiendent.mjs http://localhost:5176/` (copie figée) | 41 ok, 0 échec, aucune erreur console ; roulement en jeu : 40,5 m en 15,6 tours, écart 0,0 %, cœur penché de 0,24 rad au plus ; 9,47 m/s en descente, 7,91 à plat, 6,34 en montée |
| `npm run build` | réussi |
| `node tools/check-lab.mjs` (build local) | 18 ok, 0 échec ; cage du Chardon : 0,13 à 0,21 cm de glissement par mètre ; chocs : 7 pièces, 73,5 m à 80 km/h, 134 m à 150, 406 m à 300, chute immobile en 5,7 s, tir : 24,5 m |
| `node tools/chiendent/trials.mjs` (build local, 144 génomes × 4 essais) | « Chaque génome de la banque tient ses 4 essais » ; Chardon immobile au plus tard après 36,0 s (limite 40 s), projeté jusqu'à 456 m à 300 km/h |
| `node tools/check-online.mjs` (build local, carte graphique) | « Tout est bon » : ouverture, partie, autre monde, rencontre des quatre familles, préférences, labo |

Chocs en jeu (`check-chiendent`, premier passage) : 9,9 m à 30 km/h, 30 m à 80, 73 m à 150, 99 m à 220, 139 m à 300 ;
7 pièces sur 7, 4 objets détachés sur 4 à chaque vitesse ; à 4 km/h le véhicule l'écarte ; une balle l'abat ; il
poursuit et frappe Pete à pied.

**Coût** (carte intégrée AMD Radeon, deux cœurs, 1280 × 720 ; mesure du 26/12 de 9h38 à 9h47, rien d'autre sur la
carte graphique ; une première prise de 9h28 à 9h38, faite pendant des captures du pilote, est écartée et gardée à part
sous `*-disturbed*`)

`INTEGRATED=1 CORES=2 OUT=$S/perf node tools/_tmp-crowd.mjs thistle`, à comparer à la référence à trois familles
(`crowd-after2.json`) : image entière en ms, appels de dessin, triangles.

| Scène | Trois familles | Avec le Chardon |
|---|---|---|
| vide | 20,51 · 225 · 302 k | 20,34 · 224 · 301 k |
| 20 créatures autour du véhicule | 23,16 · 259 · 395 k | 23,20 · 260 · 406 k |
| 40 créatures | 23,99 · 288 · 433 k | 23,78 · 284 · 420 k |
| 60 créatures | 24,59 · 291 · 440 k | 24,49 · 292 · 443 k |
| horde de 400 | 21,94 · 250 · 510 k | 21,49 · 245 · 521 k |
| fauchées à 300 km/h | 22,08 (p95 26,8, max 32,2) · 201 · 353 k | 21,54 (p95 26,4, max 31,5) · 197 · 345 k |

Aucun appel de dessin en plus, 2 à 3 % de triangles en plus quand des chardons sont à l'image, temps d'image dans le
bruit (± 0,5 ms). La logique des créatures passe de 0,10–0,17 à 0,13–0,18 ms par image ; la physique au choc garde le
même pic (6,5 ms une image, 6,8 avant).

`INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2" VARIANTS="publie@bench-results/builds/chiendent-publie nouveau"
OUT=bench-results/chiendent-ride-3 npm run ride` (médiane de 3 passages alternés, publié → nouveau) : 104,0 → 106,1
images par seconde (non concluant), p95 15,7 → 15,7 ms, p99 22,3 → 22,5 ms, image la plus longue 53 → 52 ms, aucune
image de plus de 70 ms, JavaScript 4,5 → 4,6 ms par image, appels de dessin 229 → 228. Seuls écarts hors bruit :
processeur de la page 728 → 748 ms par seconde (+3 %), processeur du pilote graphique 575 → 587 (+2 %), mémoire du
pilote graphique 1 847 → 1 872 Mo (+1 %).

**Planches à regarder** (dossier `/tmp/claude-1000/s/572294470162/scratchpad/shots/thistle/`)

- `final/bank-36.png` : les 36 de la banque ; `final/close.png` : six de près ; `final/lod.png` : les trois niveaux de
  détail ; `final/families.png` : trois chardons à côté d'une Mygale, d'une Betterave, d'un Flétri et de Pete.
- `p4-motion.png` : marche, poursuite, menace, attaque, repos (prise avant le retour des fleurs au violet).
- `game/pack-front-12.png`, `game/pack-low-12.png`, `game/pack-front-19.5.png` : la meute derrière le véhicule, midi et
  crépuscule ; `game/blow-2-12.png`, `game/blow-4-12.png`, `game/blow-3-19.5.png` : le choc ;
  `game/tribe-wide-12.png` : les quatre familles ; `game/horde-thistles-12.png` : figurines de horde.

**Écarts et limites connues**

- La famille est petite et légère à l'écran : à côté des trois autres elle a moins de présence, par construction
  (0,6 à 1,2 m, en meute). De loin on lit une boule et des points roses, pas un visage.
- Un chardon met longtemps à s'arrêter : 36,0 s au pire dans les essais pour une limite de 40 s, et une balle le fait
  rouler 24,5 m au labo. C'est le comportement demandé (une balle qui roule loin), mais la marge est faible ; les
  constantes sont dans `ROLL` de `src/chiendent/carcass.ts`.
- 2 % des nouveau-nés sont refusés par l'espèce (cage trop bosselée pour rouler), contre moins de 0,1 % pour les autres ;
  la banque n'en contient aucun.
- Le pot de fleurs (objet 6) n'apparaît dans aucun des 36 de la banque : il est rare et réservé aux grosses boules.
- Les chardons n'entrent pas dans les événements scénarisés (`src/events/kinds/hordes.ts` alterne toujours deux
  familles féroces) : on les croise dans le peuplement ordinaire, par `?chiendent` et par les hordes des contrôles.
- Un peuple met 68 ms à pousser au lieu de 48 (dix créatures au lieu de huit, un chardon coûte 9,9 ms), toujours par
  tranches de moins de 1,1 ms.
- `src/chiendent/species/wilted.ts` n'a pas été touché. Champs communs ajoutés, tous facultatifs : `Design.roll`,
  `PartSpec.rolls`, `Breed.slope`, `Breed.bounce`.

**Relecture avant publication (26/12, vers 9h50)** : planches regardées une à une (banque, gros plans, trois niveaux de
détail, meute derrière le véhicule à midi et au crépuscule, choc, horde), changements du code partagé relus, `tsc`,
`test-chiendent` (145 sur 145) et `bank.mjs --check` relancés. Un défaut corrigé : au niveau lointain une fleur n'était
plus qu'un losange rose posé à côté de la cage ; c'est maintenant une seule pièce, de la tige à la touffe (budget de
700 triangles toujours tenu sur 400 nouveau-nés). Les contrôles en jeu sont refaits sur l'état final, après les
retouches du Flétri (voir LOT 18).

**Avis** : publiable. Les mêmes validations que les trois familles passent sans qu'un seuil ait été abaissé, les
corps des trois autres familles sont identiques, et les planches montrent une silhouette qu'on ne confond avec aucune
autre. Réserve honnête : c'est la famille la moins spectaculaire de près (une cage et un cœur, pas de membres), son
intérêt est dans le mouvement et le choc, donc à juger en jeu plus que sur les planches du labo.

## État final du 26/12 à 12h10 : Flétri retouché, corps au sol stabilisés, tout revalidé

### Retouches du Flétri (LOT 18, point 6 de la relecture artistique)

`src/chiendent/species/wilted.ts` : paupières, nœuds aux coudes, dos, et surtout la marche : la foulée est bornée par ce que
la jambe peut atteindre (plus de pied qui glisse ni de jambe tendue à fond). Banque régénérée ensuite sans `--allow`
(`node tools/chiendent/bank.mjs --count 36`) : Betteraves et Mygales identiques au génome près, 36 Flétris nouveaux, 34
Chardons sur 36 nouveaux (diamètre 0,65 à 1,14 m, note 0,81 à 0,91). Planches regardées : `bench-results/fletri/v4-*`.

Planches qui manquaient à la passe artistique, prises sur la carte graphique et regardées une à une
(`bench-results/chiendent-final/`) : Pete à pied poursuivi par les quatre familles à 16h30 et au crépuscule (`foot-*`),
le Ranger Raptor avec la tribu autour de lui et la meute à ses trousses (`raptor-*`). Verdict : les quatre familles
tiennent à côté de Pete et du pick-up, de jour comme à la tombée du jour ; rien à reprendre.

### Corps au sol : ce qui clochait et ce qui a été changé (`src/chiendent/carcass.ts`)

Point de départ : après la régénération de la banque, `check-lab` a échoué (un Chardon abattu d'une balle roulait 30,5 m,
limite 30), puis `tools/chiendent/trials.mjs` s'est montré **instable par nature** : le lancer d'un corps tire au hasard
(`Math.random()` : côté, hauteur, force), donc deux passages ne rejouent pas la même chose. Sur 8 passages avant toute
correction, 4 échouaient, chaque fois sur un génome différent (« ne s'immobilise pas en 40 s », « monte à 62 m »). Les
trois premières familles avaient donc ces défauts dans le code déjà en ligne, à raison d'un essai sur 500 à 1 000.
Aucun seuil des essais n'a été relâché ; ce sont les corps qui ont été corrigés.

| Défaut observé | Cause trouvée | Correction |
|---|---|---|
| Chardon abattu qui roule 30 m | épines trop peu freinées au sol, cœur qui se balance dans la cage arrêtée | `ROLL.ground` 1,6 → 2,6, `ROLL.slow` 1,6 → 2,2 ; ce qui pend dans une boule est freiné avec elle |
| Corps qui se balance sans fin | une articulation tenue hors de sa limite par le poids du corps est repoussée à 8 rad/s, ce qui soulève le corps, qui retombe | posé et lent depuis 1,2 s (`SETTLE`), le corps est freiné et ses articulations ne poussent plus qu'à 6 % |
| Pièce projetée à 60 ou 150 m de haut | coincée entre le pare-chocs et le sol, elle repart vers le haut bien plus vite que tout lancer | vitesse **vers le haut** bornée (`RISE` : 0,7 fois la vitesse du choc, 26 m/s au plus) ; vers l'avant le véhicule reste libre de pousser |
| Membre qui tournoie sans fin au sol | un rappel d'articulation l'enfonce dans le sol, qui le rejette à chaque pas | un membre au maximum de sa vitesse de rotation 45 pas de suite, au sol : les articulations du corps lâchent pour de bon (`slacken` : plus de limite de charnière, plus de rappel) |
| Corps qui tremble de moins d'un millimètre par pas | genou plié à sa limite sous le corps | posé depuis 3 s : `slacken` ; depuis 6 s : épinglé (gravité coupée, freinage × 90) jusqu'à ce que quelque chose le bouscule |
| Pièces envoyées n'importe où, parfois sous le sol | le véhicule rattrape le corps et l'emboutit : les articulations cèdent en un pas | une pièce à plus de 140 m/s (ou une vitesse qui n'est plus un nombre) : chaque pièce revient où elle était dessinée, et toutes repartent à l'allure du corps (`recall`) |

Deux pièges notés pour la suite :
- **Ne jamais endormir de force (`body.sleep()`) un corps articulé qui bouge encore.** Rapier laisse alors certaines pièces
  marquées « endormies » continuer de tomber sans collision : elles traversent le sol (relevé pas à pas : trois pièces
  endormies à −1,3 m et 5 m/s pendant que les sept autres restaient posées). Deux essais d'endormissement ont été
  retirés pour cette raison. Le gel des corps lointains et immobiles depuis 0,45 s, lui, existait déjà et reste.
- Le sol du labo était une plaque d'un mètre : le camion du labo (une boîte sans masse, que rien n'arrête) faisait
  traverser ce qu'il écrasait à 300 km/h. `src/chiendent/lab/trial.ts` : sol de 50 m d'épaisseur, et la boîte du camion
  quitte le sol une fois arrêté (elle écrasait pour toujours le corps sur lequel elle s'arrêtait, là où un vrai
  pick-up, qui a un poids, reposerait dessus). Ce sont deux défauts du banc d'essai, pas du jeu : le véhicule du jeu
  est un corps pesant.

Dans le jeu un corps est retiré après 20 s ou à 92 m du véhicule : ces défauts y étaient rares et brefs, mais visibles
quand ils tombaient près du joueur (corps qui s'agite sans fin, pièce qui part au ciel).

### Validations relancées sur le code final (26/12, 11h40 à 12h10)

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | propre |
| `node tools/test-chiendent.mjs` | 145 réussis, 0 en échec |
| `node tools/chiendent/bank.mjs --check --count 36` | « Banque saine » (144 génomes) |
| `npm run build` | passe |
| `node tools/check-chiendent.mjs http://localhost:5173/` | 41 vérifications, « Tout est bon » |
| `node tools/check-lab.mjs http://127.0.0.1:5177/` (version construite) | « Tout est bon » ; Chardon abattu : 22,4 m |
| `node tools/chiendent/trials.mjs` (144 génomes × 4 essais) | **13 passages sur 13 réussis** (7 488 essais) ; immobile au pire après 13,4 s (Flétri), 16,3 s (Betterave), 16,6 s (Mygale), 18,8 s (Chardon) ; projeté jusqu'à 448 m à 300 km/h |
| Chocs à grande vitesse martelés (150, 220 et 300 km/h, outil de travail) | 6 048 chocs, aucun corps perdu, aucun qui ne s'immobilise pas, hauteur maximale 28 m |
| `node tools/check-online.mjs http://127.0.0.1:5177/` (version construite, carte graphique) | « Tout est bon » |
| `node tools/test-revolver.mjs` | passe |
| `node tools/check-revolver.mjs first`, `second`, `third` | code 0 trois fois |
| `node tools/check-zombies.mjs`, `node tools/check-uruks.mjs` (anciens modèles) | échouent **comme avant la mission** : `separation` (9,3 m mesurés, 8,6 m sur `cb9cd96`) et `Batched`, relancés sur la copie d'avant la mission (`scratchpad/baseline`) pour comparer. Pas des régressions, non modifiés. `check-uruks missing` passe |

Le contrôle `check-chiendent` a été corrigé sur un point, sans relâcher ce qu'il exige : une créature fauchée par une
patte peut monter à 8 m, soit plus de 2 s de vol, et le contrôle n'attendait que 2 s avant d'exiger qu'elle soit
retombée (échec une fois sur trois passages, Mygale à 150 km/h, 7,7 m de haut). Il lui laisse maintenant le temps de
retomber, puis exige toujours l'atterrissage.

### Coût en roulant, version d'avant la mission contre version finale

`INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2" VARIANTS="avant@bench-results/builds/chiendent-avant final@bench-results/builds/chiendent-final" npm run ride`,
26/12 de 12h00 à 12h07, rien d'autre sur la machine. **Mesure faite sur la tour** (carte intégrée AMD Radeon, deux
cœurs) : ce n'est pas le portable de référence (Intel UHD 620), qui reste à mesurer.

| | avant la mission | version finale |
|---|---:|---:|
| Images par seconde | 95,8 (94,9 à 97,9) | 104,9 (101,8 à 107,9), **+9 %** |
| Image p95 (ms) | 15,9 | 15,6 (≈) |
| Image la plus longue (ms) | 56 | 54 (≈) |
| Images de plus de 70 ms | 0 | 0 |
| Appels de dessin | 230 | 228 (≈) |
| Triangles | 341 712 | 277 463, **−19 %** |
| JavaScript par image (ms) | 4,3 | 4,5 (≈) |
| Physique par image (ms) | 0,4 | 0,4 (≈) |
| Terrain : ms de calcul par seconde | 167 | 179, **+7 %** (déjà vu aux mesures précédentes : plus d'images, donc moins de processeur pour le worker sur deux cœurs) |
| Mémoire de la page (Mo) | 1 167 | 1 119, **−4 %** |

## Fichiers de la mission

Nouveaux : `src/chiendent/**`, `creature-lab.html`, `src/audio/vegetal.ts`, `tools/chiendent/`, `tools/test-chiendent.mjs`.
Modifiés : `src/zombies.ts` (Walker → Puppet / Sprout, `Cast`, `choose`, `grow`, `pick`, `figure`, `showcase`), `src/breeds.ts`
(champs `fierce`, `pack`, `torso`, `girth`, `long`, `sturdy`, `heavy`, `agile`, `blow`, `strike`, `sap`, `voices`, `blueprint`),
`src/ragdoll.ts` (`anatomy` délègue à `root.userData.limbs`), `src/blood.ts` (teintes par sève, morceaux qui volettent),
`src/dirt.ts` (teinte par tache), `src/audio/index.ts` + `samples.ts`, `src/events/band.ts` + `kinds/trains.ts` + `kinds/storms.ts`
(`who`, `pace`), `src/main.ts` (étape de chargement), `index.html` (réglage, redirection `?creature-lab`), `vite.config.mjs`,
`tools/stage.mjs` (`hostiles`), `tools/check-zombies.mjs`, `tools/check-uruks.mjs` (anciens modèles demandés explicitement).
Labo interactif : `src/chiendent/lab/desk.ts` (pupitre), `overlay.ts` (squelette, pièces, articulations, appuis), `trial.ts`
(choc, chute, tir dans un monde physique à part), `tools/check-lab.mjs`.
Outils provisoires, hors dépôt, à supprimer à la fin : `tools/_tmp-*.mjs`.

## Relecture indépendante du 26/12 (sous-agent, lecture seule) : ce qu'elle a trouvé, ce qui a été fait

Pas de plantage trouvé. Deux régressions sur les anciens modèles et des travaux trop longs en jeu, tous corrigés :

| Constat | Correction |
|---|---|
| Brume de sang trois fois plus vive pour zombies et Uruk-hai (`src/blood.ts`) | la tenue prolongée ne vaut plus que pour les sèves |
| Uruk-hai qui reculent à 3,5 m/s au lieu de 2,8 et touchent 6 cm plus loin (`src/zombies.ts`) | allure et portée propres réservées aux créatures générées |
| Réchauffage des matériaux relancé à chaque changement de monde (`onLoad`) | une seule fois par population (`met`) |
| Après un changement de monde, les premières créatures pouvaient être celles d'un autre désert (peuple de remplacement) | plus de remplacement : un désert reste vide tant que son peuple pousse, et celui du point d'arrivée (`Vehicle.ARRIVAL`) pousse en premier. Piège rencontré : `pick(…, cast = this.cast)` ramenait le peuple de départ dès que `cast` valait `undefined` (valeur par défaut d'un paramètre) |
| Repousse en jeu avec 4 ms par image | 1,5 ms (`IN_GAME`) |
| `roster()` : 4 ms d'un coup (tri de 108 génomes avec validation) | validation et notes mises en cache : 0,16 ms |
| Cuisson des poses lointaines : 1 ms par étape | une pause toutes les 8 poses : 0,6 ms |
| 24 voix synthétisées sur le fil du jeu au premier clic (32 ms en tout, 3 à 5 ms la prise) | dans un worker (`src/audio/vegetal.worker.ts`), repli sur le fil du jeu si le worker manque |
| Un désert dont la pousse échoue était retenté sans fin | retenu dans `barren`, oublié au changement de monde |
| Allocations à chaque pose (fermetures, noms d'os fabriqués) et dans le corps articulé | boucles simples, os nommés d'avance, vecteur réutilisé |
| `npm run ride` mesure désormais avec le Chiendent | `hostiles=classic` documenté dans le README pour comparer avec une version plus ancienne |

## Relecture artistique du 26/12 (sous-agent indépendant, sur les planches `scratchpad/shots/art2`)

Notes : **Flétri 7/10, Betterave 5/10, Mygale 3/10.** Verdict sur les dix questions : « partiellement » presque partout,
« pas en l'état » pour la bande-annonce. À traiter dans cet ordre :

1. **Mygale à refaire en plante** : aujourd'hui une tarentule en poutres (section à pans plats, coude sans nœud, bout en
   pieu, hanches en tubes au-dessus d'un corps minuscule), 36 génomes = une silhouette en six bruns, rien de végétal,
   visage invisible de trois quarts et de profil, ton sur ton avec le sable. Demandé : racines à section ronde
   irrégulière, nœud renflé à chaque articulation, radicelles, pointe fourchue ; hanches noyées dans un collet ; corps
   ~50 % plus gros, visage remonté ; touffe de feuilles ou fleur sur l'abdomen ; trois gabarits (trapue, haute sur
   pattes, asymétrique avec une patte cassée) ; une palette avec du vert ou du violet.
2. **Le choc à 80 km/h** : les corps restent en tas devant le pare-chocs (aucun ne passe sur le capot, aucun membre ne
   part), poussière en hexagones gris, flaques de sève en aplats pixelisés. Demandé : impulsion vers le haut, corps qui
   se séparent, bouffées rondes à bord flou, flaques lissées.
3. **Betterave** : un seul visage pour 36 (demandé : 4 à 5 expressions), pas de vraies défenses (deux défenses courbes
   aux commissures, dépassant du profil), pattes attachées en X au même point sous le ventre (épaules devant, hanches
   derrière, cuisses rondes), feuilles en plans pliés (larges, bord ondulé, nervure), version brune lue comme un tonneau,
   attaque sans anticipation.
4. **Ancrage et palette** : pas d'ombre de contact au crépuscule ni dans la horde ; palettes beige et gris-vert fondues
   dans le sable ; un accent saturé par famille ; reflet dans les yeux aux phares.
5. **Accessoires** : jerrycan flottant sans sangle, poteau de panneau à travers le corps, casque minuscule sur la
   Betterave, tôles plates non épousées, carton traversé, gilet sans épaisseur, primitives visibles (bidon octogonal,
   cône à huit pans). Demandé : sangles/ficelles, objets qui épousent, taille adaptée à la famille.
6. Ensuite : **marche du Flétri** illisible (pas trop courts, bulbe qui ne bascule pas, bras pendants), coudes/épaules
   sans nœud, yeux géants en boutons, dos pauvre.

**À ne pas casser** : Flétri — pelures en collerette, têtes en chapeau, pousse-antenne, moustaches, lunettes, écarts de
taille, course bras tendus, objets posés sur un appui naturel. Betterave — face de bouledogue, anneaux concentriques,
feuilles qui battent, panneau dans le dos. Mygale — crochets et yeux multiples, bottes, touffe de radicelles, silhouette
dans les phares. Ensemble — trois familles distinctes de loin, échelle face à Pete, gerbe de feuilles, casque qui vole,
plans de nuit. Non montré par les planches (à produire) : Pete à pied poursuivi, une chute après projection, le Raptor.

### Passe artistique n° 2 : ce qui a été fait (26/12 avant 5h), point par point

Planches regardées : `scratchpad/shots/art3/` (banque des trois familles, visages, chocs, crépuscule), `shots/gear2/`
(accessoires avant et après), `shots/lod/` (foule de 60).

1. **Mygale** : faite. Pattes à section ronde, nœud à chaque articulation, radicelles, pointe fourchue de près ; corps
   plus gros porté haut ou bas (gène `height` 0,36 à 0,80 m, troisième axe de la grille de la banque) ; cinq collets
   (rien, fanes, rosette, pousse, fleur sèche) répartis 8/7/7/7/7 ; palette navet violette. Deux défauts trouvés par
   les tests et corrigés dans `tend()` : crocs sous le sol chez les grosses têtes basses (7 sur 400), une patte qui
   manquait son appui de 11 cm chez les plus hautes (genoux écartés selon la hauteur). 400 nouveau-nés : 0 défaut.
2. **Choc** : fait. Les corps partent de côté et plus ou moins loin, ce qui est léger et pris bas passe par-dessus le
   capot (`carcass.ts`, `scooped`), bouffées de poussière en boules à bord fondu (`blood.ts`, matériau `haze`), flaques
   à bord lissé. Borne ajoutée après un échec de `check-chiendent` : une Mygale happée à 150 km/h montait à 17 m et ne
   retombait pas en 2 s ; l'envol d'un corps happé est limité à 7 m/s vers le haut (`SCOOP`), mesuré ensuite 1,9 m.
3. **Betterave** : faite. Cinq visages (gène facultatif `face` : renfrognée, sourcil levé, yeux exorbités, paupières
   lourdes, toutes dents dehors) répartis 8/7/7/7/7 ; défenses de sanglier aux commissures ; cuisses rondes aux quatre
   attaches ; feuilles larges à bord ondulé et nervure rouge ; palette noire devenue aubergine ; élan avant le coup.
4. **Ancrage et palette** : fait. Taches de contact sous chaque créature à moins de 75 m (`src/patches.ts`, un appel de
   dessin), reflet dans l'œil × 1,7, deux palettes du Flétri remplacées (vitelotte violette, chou-rave vert).
5. **Accessoires** : faits. Tôles pliées en deux et boulonnées de près (`gear.ts` `sheet`), bidons de la Betterave
   couchés contre le flanc sur une sangle large, casque de chantier × 1,35 sur la Betterave (pièce physique agrandie
   d'autant), liseré sombre et tissu plus épais au gilet, panneau du Flétri tenu penché hors du corps, bras écartés
   quand il porte un carton. Restent visibles de très près : bidon à huit pans, cône à huit pans (budget de triangles).
6. **Marche du Flétri, coudes, yeux, dos** : pas fait, prochain passage.

Planches encore à produire : Pete à pied poursuivi, le Raptor.

## Relecture performances du 26/12 (sous-agent indépendant, lecture seule : estimations, aucune mesure)

Par gravité estimée (fichier:ligne au moment de la relecture) :

1. **Aucun plafond de créatures détaillées** (`zombies.ts` ~1176, 385, 400) : à l'arrêt, jusqu'à 60 squelettes complets
   (objectif 8 à 12), chacun 2 appels de dessin avec l'ombre. → budget : K plus proches en « près » + ombre, les
   suivantes en « moyen » sans ombre posées une image sur 3, au-delà d'un second plafond elles restent dans le troupeau.
2. **Test de choc refait à chaque pas pour rien** autour d'un véhicule lent (`zombies.ts` ~1009) : `rig.strike` pose,
   alloue ~100 objets et lance des formes, puis le résultat est jeté par `if (w.act === 'attack' && speed < 0.5)`.
   → remonter ce test avant `rig.strike`.
3. **Hordes** : 300 à 500 figurines au maillage « loin » (430 à 540 triangles) sans test de champ → index plus grossier
   sur les mêmes sommets au-delà de ~120 m, test sphère/champ dans `figure()`.
4. **Rafale de corps articulés** à 300 km/h : aucun plafond par pas ; `MAX_BODIES = 12` compte des créatures (12 Mygales
   = ~190 corps pour un objectif de ~120) → plafonner en segments, 2 créations par pas au plus.
5. **Pousse en jeu** : le budget de 1,5 ms n'est pas par image (plusieurs tranches entre deux images), la pousse de
   l'ancien monde n'est pas annulée → avancer depuis la boucle du jeu, tester la graine entre deux génomes.
6. **Corps articulés** : `rotation()`, `linvel()`… sans cible (objet neuf à chaque appel), fermetures par segment.
7. **Niveaux de détail** : pose périmée pendant 1 à 3 images à la promotion (**défaut visible**, correction d'une ligne :
   `if (!this.fresh || distance < 24 || this.elapsed >= 0.05)`), aucune hystérésis à 19/25/26 m, pas de promotion
   anticipée sur la trajectoire à 300 km/h.
8. Créatures derrière la caméra posées et dessinées ; réserves de corps jamais réduites ; `samples()` laisse 2 corps.

### Ce qui a été fait, point par point, et ce que ça donne mesuré (LOT 17, 26/12 vers 5h)

1. **Plafond** : fait (`zombies.ts`, `FULL = 10`, `LIVE = 26`). Parmi les créatures que l'image montre de près, les 10
   plus proches ont tout (maillage fin, ombre, pieds sur la pente), les 16 suivantes leur squelette et le maillage moyen
   sans ombre, les autres sont dessinées en figurines parmi leurs semblables. Elles ne sont **pas** posées une image sur
   trois comme proposé : poser 60 squelettes coûte 0,5 ms, ce n'est pas là qu'est le coût (voir le tableau : ce sont les
   triangles et les appels de dessin). Vaut aussi pour les anciens modèles.
2. **Test de choc inutile** : fait, remonté avant `rig.strike`.
3. **Hordes** : test sphère/champ fait dans `figure()` (le jeu donne le champ avant les événements par `zombies.look`,
   et garde tout quand les rétroviseurs montrent l'arrière). **Pas** d'index plus grossier au-delà de 120 m : 400
   figurines coûtent +1,4 à +1,7 ms sur la puce intégrée, le gain ne justifie pas un second maillage par génome.
4. **Rafale de corps articulés** : plafond en pièces fait (`MAX_PIECES = 120`, en plus des 12 créatures). **Pas** de
   limite de créations par pas : mesuré, une meute de 36 fauchée à 300 km/h donne un pas de 2,0 à 2,9 ms au pire et
   0,4 ms en moyenne. Le pic de physique relevé (5,7 à 6,8 ms sur une image) tombe au **tout premier choc de la
   session**, avec 2 corps au sol, et ne se reproduit pas avec 10 corps et 118 pièces (1,3 ms au pire) : c'est la mise
   en route du moteur physique, pas le nombre de corps. Non corrigé (existait avant le Chiendent).
5. **Pousse en jeu** : la pousse d'un monde quitté est maintenant abandonnée entre deux génomes. Le découpage n'a pas
   changé : une tranche de 1,5 ms rend la main au navigateur, qui dessine l'image si elle est due ; avancer depuis la
   boucle du jeu rendrait la pousse 5 à 10 fois plus longue et un désert resterait vide plus longtemps.
6. **Corps articulés** : les lectures de position et de rotation remplissent un objet gardé (Rapier accepte une cible).
   Les deux fermetures par segment de la lecture des contacts restent.
7. **Niveaux de détail** : pose périmée corrigée (Chiendent et anciens modèles), seuils à deux bords (18/20 m pour le
   maillage fin, 24/26 m pour l'ombre, 25/27 m pour le squelette, 3 à 4 rangs pour les paliers du plafond), promotion
   anticipée sur la trajectoire au-delà de 29 km/h (couloir de 3,5 m, jusqu'à 12 m + 0,8 s de route : 78 m à 300 km/h).
8. **Derrière la caméra** : hors de l'image et à plus de 4 m de son bord (marge pour l'ombre portée), une créature
   n'est plus ni posée ni dessinée, sauf rétroviseurs. Réserves limitées à 12 créatures par génome. Les 2 corps de
   `samples()` restent (une fois par session).

**Foule, avant et après** (`tools/_tmp-crowd.mjs`, outil de travail non versé ; vrai jeu, horloge manuelle, une image
par pas, attente de la carte par `readPixels` ; **puce intégrée de la tour**, AMD Radeon du Ryzen 7 7700X, 2 cœurs,
1280×720, ombres activées : une vraie puce graphique, plus rapide que l'UHD 620 du portable de référence, à refaire
là-bas). Une passe avant, deux après ; l'image vide varie de ±0,8 ms d'une passe à l'autre, donc on lit le **surcoût
par rapport à l'image vide de la même passe**.

| Scène | Surcoût avant (ms) | Surcoût après (ms) | Appels avant → après | Triangles avant → après |
|---|---:|---:|---:|---:|
| 20 créatures autour du véhicule | +3,0 | +2,7 / +2,7 | 268 → 259 | 438 000 → 395 000 |
| 40 créatures | +4,7 | +3,7 / +3,5 | 321 → 288 | 598 000 → 433 000 |
| 60 créatures | +6,4 | +4,4 / +4,1 (**−31 à −36 %**) | 360 → 291 | 724 000 → 440 000 |
| Horde de 400 figurines, toutes dans l'image | +1,7 | +1,5 / +1,4 (≈) | 249 → 250 | 509 000 → 510 000 |
| Meute de 36 fauchée à 300 km/h | image 21,5 (pire 31) | 22,1 (pire 32) ≈ | — | pièces au sol 139 → 118 |

Image vide : 19,7 ms avant, 19,0 et 20,5 ms après, 220 à 225 appels, 300 000 triangles. JavaScript des créatures dans
la foule de 60 : pas de simulation 0,1 à 0,2 ms, pose et dessin 0,3 à 0,5 ms. À l'image (`scratchpad/shots/lod/`),
la foule de 60 se lit pareil avant et après : les figurines sont derrière les 26 premières.

**Parcours de 3 km à 300 km/h**, même protocole qu'à la première publication (`INTEGRATED=1 CORES=2 RUNS=3`, passages
alternés, rapport `bench-results/chiendent-ride-2/`) : version en ligne (`97fcc5c`, reconstruite dans une copie de
travail, même nom de fichier que la production) contre cette version.

| | en ligne | cette version |
|---|---:|---:|
| Images par seconde | 101,5 (100,9 à 103,0) | 107,0 (106,7 à 108,3) **+5 %** |
| Image p95 / p99 (ms) | 15,8 / 16,6 | 15,7 / 22,5 (16,4 à 22,7, ≈) |
| Image la plus longue (ms) | 62 (46 à 67) | 53 (53 à 54) ≈ |
| Images de plus de 70 ms | 0 | 0 |
| JavaScript par image (ms) | 4,4 | 4,6 (≈) |
| Carte graphique par image (ms) | 7,5 | 6,9 (**−8 %**) |
| Appels de dessin / triangles | 229 / 276 800 | 227 / 271 500 (≈) |
| Terrain : ms de calcul par seconde | 176 | 183 (**+4 %**, comme la première fois : plus d'images, moins de processeur pour le worker) |
| Mémoire de la page / du pilote graphique (Mo) | 1 107 / 1 833 | 1 099 / 1 872 (≈ / **+2 %**) |

Terrain complet à 1 200 m 100 % du temps dans les deux cas, aucune parcelle calculée en urgence.

**Mémoire** (`tools/_tmp-memory.mjs`, rendu logiciel : seuls des comptes et le tas après ramasse-miettes forcé sont lus) :

| Moment | Tas JS (Mo) | Géométries / textures sur la carte | Corps physiques / articulations | Troupeaux / peuples / en réserve |
|---|---:|---:|---:|---:|
| Départ | 192,5 | 918 / 387 | 35 / 0 | 8 / 1 / 0 |
| Après 277 fauchées, même désert | 193,2 | 960 / 403 | 35 / 0 | 8 / 1 / 16 |
| Six déserts poussés, 496 fauchées | 228,4 | 1 040 / 483 | 35 / 0 | 48 / 6 / 96 |
| Monde suivant n° 1, 538 fauchées | 173,5 | 830 / 395 | 35 / 0 | 8 / 1 / 16 |
| Monde suivant n° 2, 585 fauchées | 174,2 | 830 / 395 | 35 / 0 | 8 / 1 / 17 |
| Monde suivant n° 3, 632 fauchées | 174,0 | 829 / 395 | 35 / 0 | 8 / 1 / 16 |

Aucun corps physique ni articulation ne reste après les chocs ; un peuple de désert coûte environ 7 Mo tant que son monde
est là (six au plus) ; d'un monde au suivant tout revient au même niveau.

**Non mesuré** : le portable de référence (i7-8665U / UHD 620) et un téléphone, impossibles à atteindre d'ici. Les
triangles par créature dépassent par endroits la cible de la mission (près 3 100 à 4 500 pour une cible de 1 500 à
4 000 ; loin 430 à 630 pour 150 à 500) : choix assumé pour la lisibilité, coût mesuré ci-dessus.

## Journal

- 26/12 5h25 — **Passe artistique n° 2, manières, évolution, performances (LOT 15, 17, 18)**. Vérifié sur ce code :
  `tsc` propre ; `test-chiendent` **110 sur 110** ; banque régénérée (`bank.mjs --count 36`, code 0) puis `--check` :
  « Banque saine », visages des Betteraves 8/7/7/7/7, collets des Mygales 8/7/7/7/7, habillées 19 / 19 / 15 sur 36, pied
  en appui à 1,0 cm du sol au pire sur les pentes ; `trials.mjs` : les 108 génomes tiennent leurs 4 essais (immobiles en
  21,5 s au plus, projetés jusqu'à 389 m à 300 km/h) ; coût des accessoires : 0 hors contrôle sur 400 ; `check-chiendent`
  complet sur une copie figée : « Tout est bon », 32 contrôles (deux échecs trouvés et traités en route : envol de 17 m
  d'une Mygale happée à 150 km/h, borné ; mesure de la charge de la Betterave arrêtée à 8 m du véhicule) ; `check-lab` :
  « Tout est bon », 16 contrôles (le contrôle des curseurs compare maintenant à ce que le générateur corrige, `desk.tidy`,
  au lieu de supposer qu'aucun gène n'est corrigé : avec la nouvelle banque, la Betterave tirée ne pouvait pas être aussi
  longue que le maximum) ; `npm run build` passe, JavaScript 6 849 427 → 6 864 219 octets (+0,2 %) ; `check-online` sur le
  build local, carte graphique : « Tout est bon » (ouverture, partie, autre monde, rencontre, préférences, labo).
  Mesures de foule, parcours à 300 km/h et mémoire : section « Relecture performances ».
- 26/12 4h20 — **LOT 12, accessoires**. Vérifié : `tsc` propre ; `test-chiendent` **110 sur 110** (4 nouveaux : compatibilité
  des anciens génomes ×3, garde-robes par désert) ; banque régénérée, **corps identiques au chiffre près à la banque publiée**
  (36/36 ×3), habillées 19 / 19 / 15 sur 36, chaque objet présent au moins une fois, « Banque saine », reproduite à l'identique
  à la relance ; `check-lab` « Tout est bon » sur le serveur de développement et sur le build ; `check-chiendent` complet « Tout
  est bon » (31 contrôles, dont le Flétri casqué percuté à 30, 80, 150, 220 et 300 km/h : casque détaché à chaque fois, son os
  suit sa pièce physique au centimètre) ; `npm run build` ; `check-online` sur le build, carte graphique : « Tout est bon ».
  Captures regardées : planches par objet et par famille, gros plans des chapeaux, peuples des six déserts pour deux mondes,
  choc à 80 km/h dans le jeu (casque jaune en l'air au-dessus du Flétri projeté). Défauts trouvés et corrigés en route :
  feuilles qui traversaient le chapeau, sourcils qui traversaient le casque, lunettes rondes opaques, marque rouge du sac de
  farine qui ressemblait à du sang (passée en bleu), créature projetée invisible dans le labo (élagage hors champ), 4 Betteraves
  sur 400 au-dessus du budget une fois habillées, un carton de Mygale 8 cm sous le sol, mutation qui ne changeait jamais un
  accessoire, `check-chiendent` qui exigeait à tort qu'un chapeau arraché reste près du corps.

- 22h23 — lecture de la mission et des documents, audit du code.
- 22h45 — Pete photographié dans le labo du revolver pour la direction artistique : formes lisses, textures peintes (lignes sombres,
  taches, liserés clairs), gros volumes et petits membres, palette vert / terre cuite / bruns / crème.
- 22h58 — commit local `c9749dd` : les trois familles modelées et animées dans le labo (`creature-lab.html`).
- 23h05 — sous-agent lancé : banque de génomes (MAP-Elites) et tests unitaires, sans toucher aux fichiers existants.
- 23h40 — branchement dans le jeu : les 10 génomes poussent au chargement (aucun fichier à télécharger), marchent, se font percuter
  (ragdoll générique), laissent sève et feuilles. Vu dans le vrai désert : `shots/g2-row.png`, `g2-far.png`, `hit-*.png`.
- 25/12 23h40 — `tools/check-chiendent.mjs` (jeu réel, rendu logiciel) : tout passe (impacts à 30/80/150/220/300 km/h, balles,
  à pied, horde de 120, réglage du menu, lien `?chiendent`).
- 25/12 23h50 — le sous-agent rend la banque (72 génomes) et `tools/test-chiendent.mjs` : 83 réussis, 20 en échec.
- 26/12 0h10 — générateur corrigé (voir « Défauts du générateur ») : 103 réussis sur 103. Démarche de la Betterave vue image
  par image dans le labo (`shots/gait/beet-chase-*.png`, `beet-walk-3.png`) : galop par bonds lisible, sabots à plat.
- 26/12 0h50 — patrimoine régional branché. Banque portée à 108 génomes (« Banque saine »), `test-chiendent` : 106 réussis sur
  106 dont trois tests du peuplement. Vu : planche des six déserts dans le labo (`shots/tribes/world-1.png`) et quatre déserts
  dans le vrai jeu (`shots/regions/tribe-*.png`, graines 3, 2, 4, 1) : Outback rouille et rouge, Atacama blanchi, etc.
  `check-chiendent --regions` : désert voisin poussé à la demande, horde fidèle à son désert, autre monde repeuplé, rien ne fuit.

- 26/12 1h55 — relecture indépendante traitée (tableau ci-dessus). Contrôles rejoués après corrections : `tsc`, `test-chiendent`
  106 sur 106, « Banque saine », `check-chiendent` complet « Tout est bon » (31 contrôles, ~12 min), `test-events`, `check-worlds`
  (trois changements de monde par la tempête, Chiendent actif), `npm run build`. Nouveau `tools/check-online.mjs` : le jeu
  **construit**, sur la carte graphique (RTX 4070 Ti SUPER) et à l'heure de l'horloge : ouverture sans fichier manquant, partie
  qui se peuple, voix venues du worker, traversée vers un autre monde (le peuple du désert d'arrivée est prêt quand la tempête
  retombe, 8 troupeaux pour 8 créatures poussées : rien ne fuit), rencontre `?chiendent` (3 + 3 + 3 devant le véhicule, 3 fauchées
  à 87 km/h, corps de 11 segments, sève et 232 débris), préférences `off` et `classic` gardées, labo. Captures regardées :
  `bench-results/online/encounter-before.png`, `encounter-hit.png`, `other-world.png`, `lab.png`.
- 26/12 2h00 — **première livraison publiée et vérifiée** : commit `ab902e8`, workflow Pages réussi, `check-online` « Tout est
  bon » sur le site réel. Derniers contrôles avant le push : revolver (3 tiers), à pied, conseils, chargement, tactile à pied et
  revolver tactile, manette, conduite accélérée de 10 minutes dans trois mondes (« Drive OK »), mesure à 300 km/h refaite.
- 26/12 2h35 — **labo interactif (LOT 14)** : pupitre écrit (`desk.ts`, `overlay.ts`, `trial.ts`), `tools/check-lab.mjs`
  « Tout est bon » quatre fois de suite sur le serveur de développement puis sur le build ; captures regardées (dessous de la
  peau, peuple d'un désert, toute la banque, téléphone, corps à terre après un tir). Le jeu construit revérifié sur la carte
  graphique (`check-online` « Tout est bon », `check-loading` 3,6 s, `check-departure` aucune image au-dessus de 33 ms),
  `test-chiendent` 106 sur 106.

## Problèmes et solutions

- `tick()` de `tools/stage.mjs` ne fait pas suivre le terrain : au-delà de ~128 m du départ il n'y a plus de sol solide, un corps
  projeté à 300 km/h passait au travers. `check-chiendent` appelle `terrain.follow` (fonction `run`) : défaut du test, pas du jeu.
- Modifier `src/` pendant qu'un test tourne sur le serveur de développement recharge la page du test : tests longs sur la copie figée.
- « Tache rouge sur le capot quelle que soit la sève » : ce n'était pas une tache, c'est la **bande rouge de la peinture** du Land
  Cruiser (visible sur un véhicule propre). Les sèves sont bien distinctes : `g.dirt.tones` vaut olive, magenta, ambre selon la
  famille, vu sur le sol et le pare-chocs (`shots/sap/hood-*.png`, `flakes-beet.png`).
- Après un changement de monde dans un test à horloge manuelle, le terrain ne se régénère que si le jeu tourne
  (`terrain.follow`) : le test fait avancer le jeu pendant qu'il attend.
- La copie figée n'a pas la musique : sans `radio/stations.json`, le jeu journalise une erreur 404 qui fait échouer « aucune
  erreur dans la console ». `radio/` y est désormais un lien vers le vrai dossier.

- `check-worlds` appelait `zombies.setEnabled`, devenu `choose` : l'outil suit (`choose(null)`, `choose('chiendent')`).
- Dans le labo, un panneau latéral vide masquait Pete : il ne s'affiche plus tant qu'il est vide.
- `check-touch` échoue de la même façon sur la version en ligne `cb9cd96` (ligne 164 avec la radio, ligne 188 « tilt » sans) :
  défaut antérieur à la mission, non corrigé ici.

- Les créatures n'apparaissaient pas sur les captures : `tools/stage.mjs` arrête la boucle avant que le menu rende le groupe visible.
  Ce n'était pas un défaut du jeu ; l'outil de capture force `zombies.group.visible`.
- `check-zombies` et `check-uruks` cliquaient sur le bouton `on`, qui désigne maintenant le Chiendent : ils demandent `classic`
  (`stage(browser, { hostiles: 'classic' })`), pour continuer à vérifier les anciens modèles.
- Labo : « Multiple instances of Three.js » sur le serveur de développement resté ouvert pendant l'ajout d'`OrbitControls` (Vite
  servait deux générations de ses dépendances pré-assemblées). Pas un défaut du code : serveur relancé, une seule copie ; le
  build n'a jamais été concerné. `check-lab` échoue désormais si cet avertissement revient.
- Labo : changer de créature pendant qu'un corps était à terre laissait la caméra décalée de la distance de projection (trouvé
  par `check-lab`, le tir sur la Mygale manquait une fois sur deux). `place()` ramène la caméra avec la nouvelle créature.
- Labo : « Relever » pendant une pause laissait la créature couchée jusqu'à la reprise ; elle est reposée tout de suite.
- Labo : à 300 km/h un corps glisse 300 m (frottement seul, sol plat) et sortait du sol physique de 400 m : sol porté à 10 km,
  le sol visible, son quadrillage et la lumière suivent la vue par carreaux entiers.
- Le pupitre partage le moteur physique avec le jeu : le build range désormais ce qui leur est commun dans un fichier à part
  (`blueprint-*.js`, 4,7 Mo) à côté d'`index-*.js` (0,8 Mo) au lieu d'un seul fichier de 5,4 Mo. Même poids au total, deux
  téléchargements en parallèle ; chargement mesuré à 3,6 s (4,1 à 4,5 s avant), départ sans image longue.

## Défauts du générateur (rapport du sous-agent, 25/12 à 23h50) : tous corrigés le 26/12

`node tools/test-chiendent.mjs` : 83 réussis et 20 en échec au départ, **103 réussis sur 103** à 1h30.

- [x] Betterave : sabots enterrés. Chaque patte finit par un sabot à part, lié à l'os du pied (qui reste d'aplomb), semelle à 1 cm.
- [x] Betterave : pieds en appui qui décollent ou glissent. Le corps est désormais **porté par ses pattes** : `Poser.lack` dit de
      combien une hanche doit descendre (ou avancer) pour que le pied soit où il doit, épaules et croupe descendent chacune de ce
      qu'il faut, et le corps bascule autour de la ligne des hanches (sinon baisser l'avant reculait les hanches : plongeon).
      Une patte en l'air ne tire pas le corps (`HOLD`), sa cible est ramenée à portée (`Poser.within`).
- [x] Galop refait : par bonds (chaque pied au sol 22 % de la foulée, deux temps en l'air), haut sur pattes (`Design.rise`),
      3 à 4 foulées par seconde selon la longueur des pattes. Avant : jusqu'à 9 foulées par seconde pour les pattes courtes.
- [x] Cuisses de la Betterave : le bord ouvert du tube dépassait du corps en pointes (« ailes de chauve-souris ») pour les pattes
      épaisses. Elles naissent fermées et gonflent comme un muscle (`haunch` dans `limb`), épaisseur plafonnée à 2,1.
- [x] Attente (`idle`) qui ne bouclait pas : `wave(phase * 0.5 …)` → `wave(phase …)`.
- [x] `correlate` changeait les gènes à chaque appel : séparé en `tend` (tendances, une fois) et `correlate` (contraintes dures).
- [x] Flétri : jambe tendue à fond. Les hanches descendent de ce que les jambes demandent (`Poser.excess`).
- [x] Géométrie sous le sol : radicelles et doigts ne passent plus sous le sol (`floor` dans `tendril`), queue de la Betterave et
      crochets de la Mygale relevés quand ils y passeraient.
- [ ] Reste, mineur et non testé : pattes qui se croisent à l'œil en course (Betterave, Mygale), cuisses avant et arrière qui se
      touchent chez les Betteraves courtes aux pattes très épaisses (graine 17).

Banque (`src/chiendent/bank.json`, 72 génomes, 24 par famille, 6 palettes × 4) : régénérée en mode strict après ces corrections
(voir le journal). Pas encore lue par le jeu.

## Mesures

`tools/check-chiendent.mjs` (vrai jeu, horloge manuelle, rendu logiciel) : tout passe le 25/12 à 23h40. Pousse des 10 génomes sans
aucun téléchargement ; triangles près / moyen / loin entre 3154 / 1196 / 429 et 4047 / 1588 / 539 ; population 58 en 10 s ; impacts à
30, 80, 150, 220 et 300 km/h pour les trois familles (corps articulé de 10, 11 et 14 pièces, sève, débris, os qui suivent) ; à 4 km/h
le véhicule les écarte ; balles : 1 (Flétri), 3 (Betterave), 2 (Mygale) ; poursuite et coup sur Pete à pied ; près / moyen / loin /
horde de 120 figurines ; réglage à trois positions ; lien `?chiendent` (3 de chaque famille, préférences intactes).

`check-zombies` : échoue **déjà sur la version en ligne** (`cb9cd96`) à `separation < 1.4` (9,45 mesuré) et à deux cas de la fin
(`layers`, `batched`) ; mêmes résultats avant et après (journaux `scratchpad/cz-old.log`, `cz-new.log`). Pas une régression, non modifié.

`npm run build` : passe (23h41). `test-revolver` : passe.

**26/12 vers 1h, après le patrimoine régional et la banque de 108** (copie figée, rendu logiciel) :
- `node tools/test-chiendent.mjs` : 106 réussis, 0 en échec. `bank.mjs --check --count 36` : « Banque saine ».
- `node tools/check-chiendent.mjs` : « Tout est bon », y compris le nouveau volet (désert voisin, horde fidèle, autre monde).
  Poussés au chargement : 4 Flétris, 2 + 2 féroces ; triangles entre 3103 / 1191 / 429 et 3754 / 1417 / 539.
- `node tools/check-revolver.mjs first | second | third` sur les anciens modèles (`tools/range.mjs` les demande) : code 0 trois fois.
- `npm run build` : passe. JavaScript total 6 574 943 → 6 761 439 octets (+186 ko, +60 ko compressés, soit +2,5 %).

### Performances avant / après (26/12, 0h45 à 1h05)

`INTEGRATED=1 CORES=2 RUNS=3 QUERY="length=3000&still=2" npm run ride` : 3 km à 300 km/h, trois passages alternés par version, sur
la **puce graphique intégrée de la tour** (AMD Radeon du Ryzen 7 7700X, Direct3D 11, 960×540, 2 cœurs). C'est une vraie carte
graphique, pas un rendu logiciel, mais ce n'est **pas** le portable de référence (i7-8665U / UHD 620), plus lent : à refaire là-bas.
Rapport complet : `bench-results/chiendent-ride/` (hors dépôt). « avant » = `cb9cd96` (en ligne, zombies et Uruk-hai),
« après » = cette version avec le Chiendent, « anciens » = cette version avec `?hostiles=classic`.

| | avant | après (Chiendent) | anciens modèles, nouveau code |
|---|---:|---:|---:|
| Images par seconde | 96,0 | 104,2 (**+9 %**) | 95,0 (≈) |
| Image p95 / p99 (ms) | 15,8 / 22,3 | 15,7 / 18,2 (p99 **−18 %**) | 15,8 / 17,1 (≈) |
| Image la plus longue (ms) | 54 | 62 (≈, non concluant) | 53 (≈) |
| JavaScript par image (ms) | 4,3 | 4,4 (≈) | 4,4 (≈) |
| Carte graphique par image (ms) | 8,0 | 7,2 (**−10 %**) | 8,0 (≈) |
| Appels de dessin | 230 | 228 | 231 |
| Triangles | 337 222 | 276 191 (**−18 %**) | 344 264 (≈) |
| Terrain : ms de calcul par seconde | 167 | 176 (**+5 %**) | 170 (≈) |
| Mémoire de la page à l'arrivée (Mo) | 1 175 | 1 106 (**−6 %**) | 1 180 (≈) |

Lecture : les créatures générées coûtent moins à dessiner que les anciens modèles (moins de triangles), l'ancien chemin n'a pas
bougé. Le seul chiffre en hausse est le calcul du terrain (+5 % par parcelle) ; explication probable, **non prouvée** : la page
dessine 9 % d'images en plus sur deux cœurs et laisse moins de processeur au worker. Le terrain reste complet à 1 200 m 100 % du
temps, aucune parcelle calculée en urgence.

**Refait le 26/12 à 1h45 sur le code publié** (après les corrections de la relecture), même protocole, deux versions :

| | avant (`cb9cd96`) | après (Chiendent) |
|---|---:|---:|
| Images par seconde | 97,9 (97,6 à 101,2) | 102,9 (100,2 à 107,0) ≈ |
| Image p95 / p99 (ms) | 15,8 / 21,5 | 15,7 / 22,2 (≈) |
| Image la plus longue (ms) | 61 (53 à 61) | 63 (55 à 67) ≈ |
| Images de plus de 70 ms | 0 | 0 |
| JavaScript par image (ms) | 4,3 | 4,4 (≈) |
| Appels de dessin | 230 | 228 |
| Triangles | 329 140 | 278 322 (**−15 %**) |
| Terrain : ms de calcul par seconde | 170 | 176 (**+3 %**) |
| Mémoire de la page à l'arrivée (Mo) | 1 164 | 1 106 (**−5 %**) |

Les écarts d'images par seconde se recouvrent cette fois (≈) : le Chiendent ne coûte pas plus que les anciens modèles, et dessine
moins de triangles. Terrain complet à 1 200 m 100 % du temps dans les deux cas.

**Images au départ** (`tools/check-departure.mjs`, builds servis, **carte de la tour RTX 4070 Ti SUPER**, donc pas représentatif
d'un PC ordinaire : sert seulement à comparer) : entre « Mode Libre » et les premières secondes de conduite, aucune image au-delà
de 33 ms avant comme après (pire image 23,6 ms avant, 23,2 ms après ; médiane 7,6 ms) ; chargement 4,0 s avant, 3,8 s après (plus
de modèles à télécharger).

**Travaux ponctuels en jeu**, mesurés sur la tour (Node) : une étape de pousse ≤ 0,9 ms, une étape de cuisson des poses lointaines
0,6 ms, le peuplement d'un désert 0,16 ms, les 24 voix dans un worker (0 ms sur le fil du jeu).

**À faire encore** : mêmes mesures sur le portable de référence et sur téléphone (impossible d'ici) ; scénario dédié de 60
créatures actives et de centaines de silhouettes (LOT 17).

### Labo : ce que mesurent ses essais (26/12 à 2h35, `check-lab`, rendu logiciel, sol plat)

- Pieds qui glissent, créature marchant vraiment sur 6 s, en cm par mètre parcouru et par patte : Flétri 0,9 à 2,5 ;
  Betterave 0,2 à 0,5 ; Mygale 0,03 à 0,14 (graines 1 à 3, marche et poursuite). Seuil du contrôle : 5.
- Corps articulé : Flétri 10 pièces et 9 articulations, Betterave 11 et 10, Mygale 14 et 13.
- Choc de face à 80 km/h : projeté à 37 à 48 m, 1,1 à 2,4 m de haut, immobile en 4 à 5 s. De flanc à 150 km/h : 106 à 146 m.
  De dos à 300 km/h : 290 à 330 m, immobile en 9 à 12 s. Le sol du labo est plat et rien n'arrête le corps : ces distances
  sont celles d'un frottement seul, plus longues que dans le désert.
- Sous 10 km/h (Flétri), 22 km/h (Betterave), 9 km/h (Mygale), le pick-up ne fauche pas : le labo le dit au lieu de simuler.

## Captures

Dossier de travail hors dépôt : le dossier temporaire de la session (`scratchpad/shots/`) (rendu logiciel SwiftShader, pas la vraie carte).
