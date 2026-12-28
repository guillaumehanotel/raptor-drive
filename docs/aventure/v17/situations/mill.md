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

## Vérifié en jouant

Touches et souris réelles, sur la tour, à 16 h.

- Chemin des épines et chemin du camion, du volant au sac puis retour après rechargement, d’une traite : 152 s et 158 s pour le script, qui connaît la route.
- Chemin du camion avec rechargement avant les étapes : l’avancement revient à chaque fois. Le script repose alors Pete au début de l’étape. Joué avant les derniers réglages (sacs plus réguliers, ailes arrêtées plus haut).
- Frein lâché avant la racine : les ailes partent dès que la racine cède.

Vérifié en plaçant directement Pete ou le camion :

- Camion posé dans le sillon, trois endroits : une aile le repousse, le moulin ralentit puis repart.
- Traversée du sillon, ailes à l’arrêt : 31 passages, aucun arrêt.
- Rebond sur la toile, saut maintenu : 5,7 m, le pied de l’escalier est à 3,2 m. L’arrivée sur l’escalier par ce chemin n’a pas été jouée.
- Images par seconde, sur la tour seulement : médiane de 6 ms par image, pointes isolées de 21 à 83 ms (la plus forte au grenier, juste après un déplacement forcé). Le moulin compte 116 000 triangles vu de la route et 374 000 au plus près.
- Captures regardées à 7 h, midi, 16 h, 18 h 30 et 22 h 30. Silhouette lisible à 300 et 500 m ; depuis le sud-est, une dune la cache.

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Comprend-on seul qu’il faut monter sur une planche ?
- Les sauts des sacs à l’escalier : les marches ont été rendues plus régulières, à confirmer à la main.
- La caméra dans le grenier et la cave, où un montant passe par moments devant Pete.
- Les sons, qui n’ont pas été écoutés.

## Manque

- Montée au grappin sur l’anneau d’une planche : codée, pas jouée.
- Manette et écran tactile : pas essayés, les actions passent par les commandes communes.
- Portable et téléphone : pas mesurés.
- Défaut du personnage commun (`src/player/character.ts`) : au contact du flanc d’une planche immobile, Pete peut rester figé, même en marchant. Au moulin, les ailes à l’arrêt ne laissent plus de planche à sa hauteur ; la cause reste à corriger, elle peut se montrer ailleurs.
