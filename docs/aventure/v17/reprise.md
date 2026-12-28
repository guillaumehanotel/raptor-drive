# V17, point de reprise (28/12/2026, 12 h 45)

Travail interrompu par la limite d’utilisation. Début : 10 h 14.

## Studio d’architecture (lot D)
- Moteur dans `src/typologies/` : `design.ts` (paramètres, palettes), `front.ts` (ouvertures), `grip.ts` (corruption), `forge.ts` et `sculpt.worker.ts` (sculpture en arrière-plan), `types/<id>.ts` (une typologie par fichier, trouvée toute seule).
- Fait : maison populaire, trois plans. Restent les dix-sept autres typologies de la bible, § 6.
- Page : `labs.html?architecture-lab`. Captures : `tools/art/studio.mjs`.
- Vu en capture : propositions, avant / après, planche comparative avec silhouettes. Jamais essayés : favoris, export, import, à pied, au volant, bouton des silhouettes, distances.
- Défaut connu : au-dessus du toit, les racines du Porte-Greffe plient à angle droit.

## Ateliers en cours au moment de l’arrêt
Leurs fichiers non committés sont restés dans le dossier de travail : relire `git status` avant tout. `docs/mission-v17.md` ne se committe jamais.
- Rue de l’Horloge, deuxième passe : pied de la tour, maisons faibles, habitants, arrière-plan.
- Les Balcons (construction), Port-à-Sec et garage de Pete (corrections après critique), atlas (relu et corrigé, dernière correction en cours).
- Canton, jeu à pied.
- Situations : moulin, train, poste commencées ; barrage et bistrot pas commencés. Socle commun dans `src/stories/`.

## Ensuite
1. Poser la rue, Les Balcons et Port-à-Sec dans le canton.
2. Nouvelle critique de la rue, parcours à pied et en camion à refaire.
3. Les typologies manquantes, la galerie V16 / V17, la planche de fonds d’écran.
4. `npx tsc --noEmit`, tests, mode Libre, version 18 du CHANGELOG, puis `main` et GitHub Pages.
