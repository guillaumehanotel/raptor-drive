# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (26/12/2026, 14h)

- **Chiendent : terminé, en ligne et vérifié** (`4ccae52` pour le code, `43a58bc` pour le suivi ; quatre familles).
  Jalon 1 atteint. Plus rien à faire dessus, sauf un bug signalé.
- **Refonte graphique** : le code est dans la branche locale `wip/refonte` (jamais poussée ; `git worktree list` pour
  son dossier, `git log --oneline main..wip/refonte` pour ce qu'elle contient ; `main` y a été fusionné le 26/12,
  `b8be543`). Faits et commités : valeurs artistiques centralisées (`src/look.ts`), étalonnage sans passe de plus,
  laboratoire `?environment-lab`, cumulus et leurs ombres (sol, décor, lointains), trois directions artistiques dont
  B (`contrast`) retenue, air de chaque désert, sable et strates retravaillés, sable qui rampe au sol.
- **En cours, pas encore commité dans la branche** (commencer par `git status` et `git diff` dans son dossier) :
  1. allègements du style contrasté (pente des cumulus écrite dans leur carte, quatre tranches, ombre des nuages aux
     sommets du sol, sable rampant en une lecture, une division de moins dans l'étalonnage) et un interrupteur par
     effet dans `?render=` ;
  2. falaises en roche massive : joints verticaux, blocs tournés chacun à sa façon (`blocks()` dans `src/ground.ts`) ;
  3. chaînes lointaines peintes sur l'horizon du ciel, une silhouette par désert (`uRanges` dans `src/sky.ts`,
     `ranges` dans `src/look.ts`).
  Les points 2 et 3 n'ont pas encore été regardés à l'image : ne pas les croire sur parole.
- **Performance** : mesurée sur la puce intégrée de la tour seulement. L'ancien style de la branche coûte comme le jeu
  publié ; le style contrasté coûtait +13 % de temps de carte graphique avant allègement. Chiffres et commandes dans
  le suivi, section « Mesures de performance ».
- Le style par défaut reste `legacy` (image du jeu publié), mais le sable et les strates changent dès la fusion.

## Prochaine action

1. Regarder les falaises et les chaînes lointaines sur les scènes de référence (`node tools/reference-scenes.mjs
   <dossier> --url http://127.0.0.1:5180/ --looks contrast --only border-afternoon,arizona-side-afternoon,…`), corriger,
   recommencer. Puis midi, nuit, crépuscule, demi-résolution, à pied, en roulant.
2. Mesurer de nouveau (`npm run ride`, jeu publié contre refonte, sans puis avec créatures), viser un style contrasté
   au prix du jeu publié. Compiler les nouveaux shaders sous l'écran de chargement (`src/warmup.ts`).
3. Critique indépendante de la scène par un sous-agent (sans lui donner mes conclusions).
4. Fusionner `wip/refonte` dans `main` (style par défaut encore `legacy`), tests, build, publier, vérifier la
   production ; puis passer `contrast` par défaut (jalon 2), mêmes contrôles.
5. Ensuite : pierres et plantes du premier plan, profil des mesas (falaise puis talus), ce qui demande la génération 5.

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
