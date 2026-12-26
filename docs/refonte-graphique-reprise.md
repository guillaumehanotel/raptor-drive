# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (26/12/2026, fin de soirée)

- **Chiendent : terminé, en ligne et vérifié** (`4ccae52` pour le code, `43a58bc` pour le suivi ; quatre familles).
  Jalon 1 atteint. Plus rien à faire dessus, sauf un bug signalé.
- **Refonte graphique** : tout le code est dans la branche locale `wip/refonte` (jamais poussée ;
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
- **Piège découvert : le relief de la génération 5 est gelé.** Le retoucher peut déplacer le point de départ d'un
  monde, et toutes ses grandes formes avec lui (c'est arrivé au monde 177). Les scènes de référence ont pour cela un
  lieu `gen5`. Détail dans « Problèmes rencontrés » du suivi.
- **Décision : pas de publication avant une seconde critique** sur les 30 scènes refaites en génération 5. Le style
  par défaut reste `legacy` tant que le jalon 2 n'est pas prêt.

## Recadrage de Guillaume (26/12/2026 au soir) : à relire avant tout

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

## Critique de la galerie par Guillaume (26/12/2026, tard le soir) : elle fixe la priorité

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

## Prochaine action

Suivre « Prochaines actions » du suivi : formations intermédiaires en amas jusqu'au bord des routes (lots 81 à 83),
arches géantes et racines du Chiendent (87, 88), outil des trente lieux au hasard (97), puis ravines, gradins,
bosquets (84 à 86, 90), puis chaque désert (91 à 95). Regarder chaque étape depuis la caméra de conduite, refaire la
galerie, pousser `wip/refonte`.

## Rappels qui évitent une erreur

- Aucune échéance : la qualité passe avant la vitesse. Une compaction de contexte n'est pas une fin de mission.
- Regarder réellement chaque capture avant de conclure. Ne jamais donner une mesure prise en rendu logiciel pour
  représentative, ni inventer un chiffre.
- La machine de référence (i7-8665U, Intel UHD 620) n'est pas atteignable d'ici : les mesures se prennent sur la tour
  (`tools/gpu.mjs`, `INTEGRATED=1` pour sa puce intégrée) et sont étiquetées comme telles.
- Publier seulement des jalons stables, après tests et build, puis vérifier la production (`node tools/check-online.mjs
  https://guillaumehanotel.github.io/raptor-drive/`). Pas de `push --force`.
- Ce qui change les hauteurs, les routes ou les collisions du monde demande une nouvelle version de génération.
- Ne jamais commiter : `docs/mission-*.md`, `tools/_tmp-*.mjs`. Le dépôt est public : ni musique, ni fichier privé.
