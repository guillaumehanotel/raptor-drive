# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` si la mission Chiendent n'est pas close (elle passe avant).

## Où on en est (26/12/2026, 9h)

- **Chiendent, en ligne et vérifié** : `adc7993` (trois familles, manières, banque évoluée, plafond de foule), preuves
  dans `docs/suivi-chiendent.md`.
- **Chardon roulant (quatrième famille)** : un sous-agent le construit dans le dossier de travail principal, sans commit
  ni push. Après une interruption, commencer par `git status` et `git diff` : ce qu'il a laissé n'est ni vérifié ni
  commité. Ne rien publier sans `tsc`, `test-chiendent`, `check-chiendent` et planches regardées.
- **Retouches du Flétri** (paupières lourdes, nœuds aux coudes et aux épaules, cicatrices et pelures dans le dos,
  démarche chaloupée avec un bras tendu) : faites et testées (110 tests sur 110) dans la branche locale
  `wip/fletri-retouches` (un seul fichier, `src/chiendent/species/wilted.ts`), jamais poussée. Planches dans
  `bench-results/fletri/` (`v4-*`). Reste : fusionner après le Chardon, régénérer la banque
  (`node tools/chiendent/bank.mjs --count 36`), `check-chiendent`, publier.
- **Refonte graphique** : aucune ligne de code. L'audit du rendu, l'étude de Strada et celle du sable sont dans le suivi
  (rapports complets hors git dans `bench-results/refonte/`). L'étude lumière, ciel et roches est en cours.

## Prochaine action

1. Finir et publier le Chiendent (Chardon, Flétri, validation finale, rapport en 15 points).
2. Scènes de référence et captures « avant » sur le build publié (phase 0, lot 02), mesures de départ sur la tour.
3. Laboratoire `?environment-lab` (phase 1), puis la scène Mojave / Arizona (phase 2).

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
