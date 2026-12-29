# Préproduction du mode Aventure

Commencée le 27/12/2026, d’après la consigne de la partie 13 de [`idees-monde-aventure.md`](../idees-monde-aventure.md). Branche de travail : `aventure`.

| Document | Contenu |
|---|---|
| [`plan.md`](plan.md) | Les lots, avec leurs cases |
| [`suivi.md`](suivi.md) | Ce qui est fait, ce qui est un essai, ce qui manque |
| [`decisions.md`](decisions.md) | Décisions techniques prises, propositions qui attendent un avis |
| [`v17/bilan-v18.md`](v17/bilan-v18.md) | Bilan critique de la version 18 : notes, réponses aux arbitrages, priorités proposées pour la V19 |
| [`v19/recommandations.md`](v19/recommandations.md) | Recommandations pour la V19 (géographie, urbanisme, level design), feuille de route V19 à V24 et prompt de mission |
| [`recherches.md`](recherches.md) | Sources, et ce que chacune a changé |
| [`../univers/`](../univers/) | La bible de l’univers |

## Où regarder

Tout s’ouvre depuis **Paramètres → Laboratoires**, ou depuis le portail : `?labs` à la suite de l’adresse du jeu.

## Contrat entre les ateliers

- **Une page** : `labs.html`. Un laboratoire est un dossier de `src/labs/` avec une fonction `open()`, déclaré dans `src/labs/list.ts` (son nom, ses liens) et `src/labs/catalogue.ts` (son chargement). Rien d’un laboratoire n’est chargé avant qu’on le choisisse, et rien par le mode Libre.
- **Une scène** : `Stage.open({ land, start, mode, hour, car })` (`src/labs/stage.ts`) donne le vrai véhicule, le vrai Pete, la vraie lumière, les commandes clavier, manette et tactiles, sur un terrain décrit par une fonction `height(x, z)`.
- **Un contrat** : `Arena` et `Part` (`src/labs/contract.ts`). Un outil, un lieu ou une activité écrits contre `Arena` tournent dans tous les laboratoires et dans la tranche jouable.
- **Une touche d’action** : `arena.actions.add({ at, reach, label, run, hold })`. E au clavier, X à la manette, un bouton qui apparaît au doigt.
- **Un panneau** : `Panel` (`src/labs/ui.ts`). Tout réglage vit dans l’adresse : un lien rend la même chose.
- **Unités** : mètres, secondes, y vers le haut. Un cap vaut `Math.atan2(x, z)`.
- **Ce qui sert à plusieurs** : `src/adventure/` (outils de Pete, activités), `src/realm/` (monde fini), `src/architecture/` (bâtiments).
- **Captures et contrôles** : `node tools/lab-shots.mjs <dossier> <script.mjs>`, sur la vraie carte graphique ; `window.__lab` expose au moins `stage`.
