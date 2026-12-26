# Refonte graphique : où reprendre

Fiche courte pour une session qui arrive sans mémoire. Le détail est dans [refonte-graphique-suivi.md](refonte-graphique-suivi.md).

## À lire d'abord, dans cet ordre

1. `docs/mission-refonte-graphique.md` (consignes complètes de Guillaume, fichier local non versé : ne jamais le commiter).
2. Cette fiche, puis `docs/refonte-graphique-suivi.md`.
3. `docs/idees-graphismes.md` (les 74 lots et les références).
4. `.claude/skills/performance/SKILL.md` avant de toucher à quoi que ce soit qui tourne à chaque image.
5. `docs/suivi-chiendent.md` si la mission Chiendent n'est pas close (elle passe avant).

## Où on en est (26/12/2026, 5h45)

- **Mission Chiendent** : pas encore close. En ligne et vérifié : `adc7993` (trois familles, manières, banque évoluée,
  plafond de foule). En cours : quatrième famille, le Chardon roulant. Restent ensuite : dernières retouches du Flétri,
  validation finale, documentation, rapport final.
- **Refonte graphique** : phase 0 commencée en parallèle, sans toucher au code du jeu. Lancés : un audit du rendu actuel
  par lecture du code et trois études de projets de référence (Strada ; sable et dunes ; lumière, ciel et roches).
  Aucune ligne de code de la refonte n'est écrite.

## Prochaine action

Intégrer l'audit et les études dans le suivi, puis établir les scènes de référence et les captures « avant ».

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
