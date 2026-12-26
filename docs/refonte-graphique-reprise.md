# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (26/12/2026, soir)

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
- **En cours, pas encore commité dans `wip/refonte`** (dossier de travail de la branche) :
  - `src/cactus.ts` + `src/scatter.ts` : saguaros et cactus tonneaux procéduraux, semés en génération 5 seulement
    (Arizona, Mojave). Géométrie vérifiée hors écran, **jamais encore vue à l'image**.
  - `src/ground.ts` : fissures verticales des parois à largeurs inégales (`blocks()`), sable des replats teinté par la
    roche, `sand.relief` dans `src/look.ts` (la lumière distingue davantage les versants des dunes). **À juger à
    l'image**, shaders jamais encore compilés.
- **Décision : pas de publication avant une seconde critique** sur les 30 scènes refaites en génération 5. Le style
  par défaut reste `legacy` tant que le jalon 2 n'est pas prêt.

## Prochaine action

1. Regarder à l'image ce qui est en cours (cactus, fissures, dunes, replats de nuit) sur le serveur de développement
   de la branche, corriger, commiter.
2. Défauts restants de la critique : couture et « mesa fantôme » dans les lointains des scènes `border-*`
   (`src/skyline.ts`), crêtes de dunes, tronc mort lilas au crépuscule, panaches de sable.
3. Passer les scènes de référence en génération 5 (`--gen 5`, puis `gen` dans `tools/reference-scenes.json`),
   replacer celles que le nouveau relief a changées (`mojave-afternoon` au moins), refaire les 30, les regarder,
   seconde critique indépendante (sous-agent sans mes conclusions).
4. Jalon 2 : mesures (`npm run ride` avec `?gen=5` explicite : sans lui le trajet se fait en génération 3), shaders
   compilés sous l'écran de chargement, build, fusion dans `main` avec `contrast` par défaut, publication,
   vérification de la production.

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
