# P2 · Le moulin à l’envers

Philibert a tenu son plan tête en bas. Le moulin repose sur son toit, sa porte est au sommet, sa cave aussi, et ses ailes labourent le sable. Une racine est entrée par la porte et s’est nouée autour de l’axe.

Lieu `moulin` du canton, code `src/stories/mill/`, script `tools/play/mill.mjs`.

## Plan

| Niveau | Hauteur | Ce qu’on y trouve |
|---|---|---|
| Cour | 0 m | sillon des ailes, plan affiché, auge et potager à sec, linge pendu par terre |
| Grenier | 0,5 m | on marche sur la voûte ; lustre debout, escalier au plafond, fenêtre d’où pend la racine |
| Meules | 7,3 m | frein, fenêtre au-dessus des ailes, trou de la racine |
| Cave | 11,2 m | réserve d’eau et sa vanne, porte sur la galerie |
| Fondations | 15,7 m | le jardin, resté là-haut : portillon, clôture, arbre sec, boîte aux lettres |

## Étapes

1. **Dégager l’axe**, au choix : le câble du camion par la fenêtre, ou une épine dans chacun des trois nœuds, à pied.
2. **Relâcher le frein** : sacs, dessous de l’escalier, étage des meules. La toile tendue du grenier est un second chemin.
3. **Atteindre la cave** : les ailes sortent du sable et tournent. On monte debout sur une planche, puis on descend sur la galerie.
4. **Ouvrir l’eau** : elle descend par le tuyau bleu, la meule tourne.
5. **Voir la farine** : retour au grenier par le trou de la racine, le premier sac se remplit.

Ensuite, l’eau court dans la cour, le potager et la grimpante poussent, l’arbre du sommet reverdit, les sacs s’alignent dehors et les ailes tournent pour de bon.

Tirer la racine à la main ne suffit pas : les ailes tremblent, puis l’objectif devient « Tirer plus fort » et montre le treuil du camion. Une fois le câble pris, il montre la racine, puis de nouveau le camion.

## Vérifié en jouant

Touches et souris réelles, sur la tour, à 16 h, avec le code final sauf mention contraire.

- Du volant au sac puis retour après rechargement : camion, 158 s d’une traite ; épines, 230 s avec un rechargement avant les étapes. C’est un script qui connaît la route, pas une durée de joueur.
- Camion rangé au pire endroit, dans le sillon, le nez contre le moulin : on prend le câble, on contourne, on attache, on enroule, la racine cède. Une aile arrêtée bouche une portière, on remonte par l’autre côté.
- Le même camion laissé là, frein lâché : les ailes le poussent hors du chemin en une minute environ, sans se bloquer.
- Frein lâché avant la racine : les ailes partent dès que la racine cède.
- Toile du grenier : saut maintenu, arrivée sur l’escalier.
- Saut de la planche à mi-hauteur : Pete se relève en bas et remonte. Galerie manquée : la planche le repose de l’autre côté.
- Grappin sur l’anneau d’une planche qui tourne : Pete y est posé et y reste. Joué depuis un endroit ; depuis un autre, aucune planche n’était visée.
- Anneau de l’escalier du grenier : visé depuis quatre endroits sur quatre, contre un avant.
- Traversée du fossé au pas, à quatre endroits du passage.

Vérifié en déplaçant Pete ou le camion directement :

- Départ à 900 m puis retour sans recharger : l’avancement et les ailes sont conservés.
- Traversée du sillon, ailes à l’arrêt : 31 passages, aucun arrêt (avant les derniers réglages).
- Images par seconde, sur la tour seulement, avant les derniers réglages : médiane de 6 ms par image, pointes isolées de 21 à 83 ms.
- Captures regardées à 7 h, midi, 16 h, 18 h 30 et 22 h 30. Depuis le sud-est, une dune cache la silhouette.

## Corrigé à la relecture du 28 décembre

- Le camion s’arrêtait net devant le fossé en roulant lentement, près de l’enseigne : elle est maintenant hors du passage.
- Le grappin jetait Pete derrière la planche qu’il venait d’attraper (`belt.ts`, `grapple.ts`).
- Pete restait figé contre le flanc d’une planche immobile (`src/player/character.ts`) : 0 cas sur 1 500 tirages, contre 11 (`node --experimental-transform-types tools/check-flank.mjs`).
- Les sillons du champ ressemblaient à des planches sombres.

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Comprend-on seul qu’il faut monter sur une planche ?
- Les sauts des sacs à l’escalier.
- La caméra dans le grenier et la cave, où un montant passe par moments devant Pete, et sur la galerie, où elle est très près de lui.
- Les sons, qui n’ont pas été écoutés.

## Manque

- Manette et écran tactile : pas essayés, les actions passent par les commandes communes.
- Portable et téléphone : pas mesurés.
