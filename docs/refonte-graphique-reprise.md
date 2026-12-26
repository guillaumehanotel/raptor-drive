# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (26/12/2026, 16h45)

- **Chiendent : terminé, en ligne et vérifié** (`4ccae52` pour le code, `43a58bc` pour le suivi ; quatre familles).
  Jalon 1 atteint. Plus rien à faire dessus, sauf un bug signalé.
- **Refonte graphique** : tout le code est commité dans la branche locale `wip/refonte` (jamais poussée ;
  `git worktree list` pour son dossier, `git log --oneline main..wip/refonte` pour ce qu'elle contient). Derniers
  points de retour : `4c4eddc`, `8f21c26`, `44650e2`. Elle contient : valeurs artistiques centralisées (`src/look.ts`),
  étalonnage sans passe de plus, laboratoire `?environment-lab`, cumulus et leurs ombres, trois directions artistiques
  dont B (`contrast`) retenue, air de chaque désert, sable et strates retravaillés, sable qui rampe, falaises en roche
  massive, chaînes lointaines peintes sur l'horizon, cailloux du premier plan refaits, brume calculée aux sommets, un
  interrupteur par effet dans `?render=`, l'outil de mesure `tools/ab.mjs`.
- **Tout a été regardé à l'image** sur les 30 scènes de référence (`bench-results/refonte/milestone2-a/`, build
  `refonte-d`), puis les retouches une par une (`bench-results/refonte/work/`). Défauts connus qui restent : buttes en
  « gâteau » sans éboulis (génération 5), cailloux flous de très près, volcan lointain de l'Atacama tacheté.
- **Performance** (puce intégrée de la tour seulement) : le style contrasté coûte environ 12 % de temps de carte
  graphique de plus que le jeu publié, soit 102 images par seconde contre 112 à demi-résolution. Détail par effet et
  piège des deux régimes de la puce dans le suivi, section « Mesures de performance ».
- Le style par défaut reste `legacy`. **Attention : l'ancien style de la branche n'est plus l'image du jeu publié**
  (sable, strates, falaises, cailloux ont changé pour tous les styles) et il coûte déjà 7 % de plus.

## Prochaine action

1. Refaire les 30 scènes depuis le dernier build (`node tools/reference-scenes.mjs bench-results/refonte/milestone2-b
   --build bench-results/builds/<dernier> --query look=contrast`), les regarder, puis les donner à un sous-agent pour
   une critique indépendante (lui donner les images et le cap artistique, pas mes conclusions).
2. Profils graphiques (lot 06) : un réglage « Paysage » qui coupe cumulus, ombre des nuages, sable qui rampe et
   teintes du sable sur les machines lentes, le style restant le même. Vérifier que les shaders nouveaux sont compilés
   sous l'écran de chargement (`src/warmup.ts`).
3. Fusionner `wip/refonte` dans `main`, passer `contrast` par défaut (jalon 2) : tests, build, publication,
   vérification de la production. Pas de publication intermédiaire en ancien style : elle coûterait 7 % sans rien
   montrer.
4. Ensuite : pierres et plantes du premier plan en vrai relief, profil des mesas (falaise puis talus) et tout ce qui
   demande la génération 5, identité des six déserts, récit environnemental du Chiendent.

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
