# Suivi de la mission « Le Chiendent »

Mission : `docs/mission-nuit-chiendent.md` (consigne de Guillaume, fichier local laissé hors du dépôt) · lancée le 25/12/2026 à 22h23. Ce fichier suffit pour reprendre le
travail après une coupure.

> **Plus aucune échéance** (consigne de Guillaume du 25/12/2026 vers 23h35, recopiée dans
> `docs/mission-refonte-graphique.md`, fichier local lui aussi) : l'heure limite de 10h00 est supprimée, la qualité passe avant la
> vitesse, tout le périmètre reste dû (objectifs avancés, évolution génétique, passes artistiques, optimisations, tests). Quand le
> Chiendent est terminé, publié et vérifié en production, **enchaîner sans attendre sur la mission 2** (refonte graphique de
> l'environnement) : lire ce second document en entier, créer `docs/refonte-graphique-suivi.md` et `docs/refonte-graphique-reprise.md`.

## Prochaine action

Dans l'ordre (mis à jour le 26/12 à 4h20) :

1. ~~Première publication~~ : faite et vérifiée en production le 26/12 à 2h00 (`ab902e8`, preuves dans « État de la production »).
2. ~~Labo interactif (LOT 14)~~ : fait le 26/12 à 2h35, contrôlé par `tools/check-lab.mjs`.
3. ~~Accessoires (LOT 12)~~ : faits le 26/12 à 4h20, publiés (voir le lot et le journal).
4. Maintenant, dans cet ordre : passes artistiques avec planches et relectures indépendantes (LOT 18, le labo sert à ça),
   comportements par famille, outillage d'évolution (LOT 15), quatrième architecture (LOT 16), scénario de performance
   dédié (LOT 17), validation et déploiement final (LOT 19-20), rapport en 15 points.
5. Puis la mission 2, sans attendre : `docs/mission-refonte-graphique.md`.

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
- [ ] LOT 8 — revolver et Pete (code branché : capsule de visée orientée, 1/3/2 balles ; à vérifier avec `test-revolver` et un tir réel)
- [x] LOT 9 — effets végétaux : sèves par famille (sol, pneus, carrosserie), feuilles/pelures/écorces qui volent, voix synthétisées
  (`src/audio/vegetal.ts`, jamais écoutées : jugées sur mesures seulement)

### Phase D
- [ ] LOT 10 — première publication (réglage du menu fait, lien `?chiendent` fait, entrée `?creature-lab` faite)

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
- [ ] LOT 15 — évolution (MAP-Elites)
- [ ] LOT 16 — architectures supplémentaires
- [ ] LOT 17 — performances
- [ ] LOT 18 — contrôle artistique
- [ ] LOT 19 — validation
- [ ] LOT 20 — déploiement final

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

## Journal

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
