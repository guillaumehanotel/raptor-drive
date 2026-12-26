# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` si la mission Chiendent n'est pas close (elle passe avant).

## Où on en est (26/12/2026, 05h50) : arrêt sur limite d'utilisation

La session s'est arrêtée parce que la limite d'utilisation du compte était atteinte, pas parce que le travail était fini.

- **Chiendent, en ligne et vérifié** : `adc7993` (trois familles, manières, banque évoluée, plafond de foule), preuves
  dans `docs/suivi-chiendent.md`.
- **Chardon roulant (quatrième famille)** : un sous-agent y travaillait dans le dossier de travail principal. Il a été
  arrêté en cours de route. **Ce qu'il a laissé n'est ni vérifié ni commité** : commencer par `git status` et `git diff`,
  puis soit reprendre son travail, soit le mettre de côté (`git stash -u`, sans toucher aux `tools/_tmp-*` ni aux
  `docs/mission-*.md`). Ne rien publier de cet état sans `tsc`, `test-chiendent`, `check-chiendent` et planches regardées.
- **Retouches du Flétri** (paupières en bourrelets, nœuds aux coudes et aux épaules, cicatrices et pelures dans le dos,
  démarche chaloupée avec un bras tendu) : brouillon dans la branche locale `wip/fletri-retouches` (un seul fichier,
  `src/chiendent/species/wilted.ts`), jamais poussée. Planches avant / v1 / v2 / v3 dans `bench-results/fletri/` : la v3
  n'a pas encore été regardée. Reste : juger la v3, `tsc`, `test-chiendent`, régénérer la banque
  (`node tools/chiendent/bank.mjs --count 36`), `check-chiendent`, puis fusionner après le Chardon.
- **Refonte graphique** : aucune ligne de code. Strada est étudié (résumé dans le suivi, rapport complet dans
  `bench-results/refonte/ref-strada.md`, dossier hors git). L'audit du rendu actuel et deux études (sable et dunes ;
  lumière, ciel et roches) tournaient encore : leurs rapports, s'ils ont abouti, sont dans le dossier temporaire de la
  session (`refonte/audit-rendu.md`, `ref-sable.md`, `ref-lumiere-ciel-roches.md`) ; sinon les relancer.

## Prochaine action

1. Trancher l'état du dossier de travail (Chardon), finir et publier le Chiendent (Chardon, Flétri, validation finale,
   rapport en 15 points).
2. Intégrer l'audit et les études dans le suivi, puis scènes de référence et captures « avant » (phase 0).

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
