# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` seulement pour un bug du Chiendent : cette mission-là est close.

## Où on en est (26/12/2026, 20h)

- **Chiendent : terminé, en ligne et vérifié** (`4ccae52` pour le code, `43a58bc` pour le suivi ; quatre familles).
  Jalon 1 atteint. Plus rien à faire dessus, sauf un bug signalé.
- **Refonte graphique** : tout le code est commité dans la branche locale `wip/refonte` (jamais poussée ;
  `git worktree list` pour son dossier, `git log --oneline main..wip/refonte` pour ce qu'elle contient). Dernier point
  de retour : `501879a`. Elle contient : valeurs artistiques centralisées (`src/look.ts`), étalonnage sans passe de
  plus, laboratoire `?environment-lab`, cumulus et leurs ombres, direction B (`contrast`) retenue, air de chaque
  désert, sable et strates retravaillés, sable qui rampe, falaises en roche massive, chaînes lointaines peintes,
  cailloux refaits, réglage « Détails du paysage » dans le menu, outil de mesure `tools/ab.mjs`.
- **Critique indépendante faite le 26/12** sur les 30 scènes (`bench-results/refonte/milestone2-b/`) : « à moitié
  convaincant ». Couleur et atmosphère réussies ; les formes du relief et les premiers plans vides ne le sont pas.
  Tableau complet et suites données dans le suivi, section « Critique indépendante ». Les reculs qu'elle signalait sont
  corrigés (midi terne, tempête affadie, ombres bleu vif sur la route, buisson fluo, taches sur les versants lointains).
- **Décision : pas de publication avant d'avoir refait les formes** (mesas en gâteaux, dunes sans crête) et meublé les
  premiers plans. Le style par défaut reste `legacy` tant que le jalon 2 n'est pas prêt.
- **Performance** (puce intégrée de la tour seulement) : le style contrasté coûte environ 12 % de temps de carte
  graphique de plus que le jeu publié, soit 102 images par seconde contre 112 à demi-résolution. Détail par effet et
  piège des deux régimes de la puce dans le suivi, section « Mesures de performance ». À remesurer après le relief.

## Prochaine action

1. Génération 5 du relief : profil des mesas (falaise puis talus d'éboulis), contours entamés, crêtes de dunes. Lire
   d'abord `src/biome-map.ts` (`Generation`, `LATEST`) et le code du relief ; les anciens liens gardent leur génération.
2. Pierres et plantes du premier plan en vrai relief, sans collision.
3. Refaire les 30 scènes (`node tools/reference-scenes.mjs bench-results/refonte/milestone2-c --build
   bench-results/builds/<dernier> --query look=contrast`), les regarder, nouvelle critique indépendante.
4. Jalon 2 : shaders compilés sous l'écran de chargement (`src/warmup.ts`), tests, build, fusion dans `main` avec
   `contrast` par défaut, publication, vérification de la production.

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
