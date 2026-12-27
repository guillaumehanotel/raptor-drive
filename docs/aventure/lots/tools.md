# Les outils de Pete, et sa réserve d’eau

`labs.html?adventure-lab`, avec `&at=course|winch|range|water`, `&bare` sans panneau. Chaque outil se coupe dans le panneau. Comment les reprendre ailleurs, y compris déclarer une citerne à treuiller : en tête de `src/adventure/tools/index.ts`.

## Fait

- **Grappin** : vers un crochet, un toit ou une grue qui tourne. On se balance, on s’enroule, on lâche en gardant sa vitesse, et le poncho s’ouvre derrière. Visée assistée.
- **Lasso et treuil** : le même geste à pied, avec une force d’homme, ou depuis le véhicule, avec une force de treuil. Jauge de tension, rupture si la corde n’en peut plus.
- **Porter, lancer, pousser**, **vanne**, **levier**, **inspecter**, **escalade des rebords** : par la seule touche d’action, sauf le lancer (touche de tir).
- **Lance-épines à ricochets** : cibles, cloche, mannequins de paille, interrupteur à toucher par ricochet, tourniquet à bloquer d’une épine. Maintenir montre la trajectoire, rebonds compris ; elle verdit si elle touche.
- **Réserve d’eau** : un cactus à six compartiments (5 à 8). Un coup en vide un, puis un court répit. Pete se flétrit, tombe à sec et revient. Il boit en s’enracinant au bassin, ou à une source. Le temps qui passe ne coûte rien.
- **Parcours** fléché avec chrono et record : murs, toit, gorge, grue, tour, trois cerceaux sous le poncho, disque.

## Vérifié

`node tools/check-adventure.mjs`, au clavier simulé puis au doigt simulé (1180 × 820).

| Mesure | Résultat |
|---|---|
| Lâcher du grappin | 16,87 m/s avant, 16,87 au pas suivant |
| Corde dépassée | 0 cm sur un crochet fixe, 20 cm sur la grue |
| Épave de 900 kg au treuil | 4,6 m, le véhicule à l’arrêt glisse de 4 cm |
| Caisse de 160 kg au lasso | 3,5 m |
| Porte de tôle | résiste au lasso, cède au treuil |
| Caméra contre sept obstacles | aucune image coupée par un mur sur 3 132 |

- **Corde** : l’articulation `rope` de Rapier et un ressort amorti maison sont stables tous les deux. Le ressort est gardé pour le treuil et le lasso, car l’articulation ne dit pas sa force en JavaScript : sans elle, ni tension ni rupture. Il s’étire un peu plus (0,2 à 0,7 m dans le pire essai, contre 0 à 0,5).
- **Défaut de déplacement corrigé** (`src/player/character.ts`) : sur un plancher bien plat, Pete perdait jusqu’à un pas sur trois, ou restait bloqué. Il ne se bloque plus. La correction vaut aussi en mode Libre.
- **Caméra** : aucun défaut trouvé près des murs, donc rien de changé là.
- Mode Libre à pied : `check-foot` et `check-foot-touch` passent en entier.

## Limites

- Le parcours a été vérifié en deux morceaux (départ → repère 3, tour → disque), et le passage de la grue à la tour une fois à part. **Jamais d’une traite.** Le record affiché ne tient pas compte des réglages changés dans le panneau.
- Au volant, le véhicule ne se freine pas tout seul quand on enroule : tenir le frein à main. À l’arrêt, il est freiné.
- Après un grand lâcher, Pete finit souvent en boule.
- Clavier QWERTY : s’enraciner se fait avec Q, pas Ctrl (Ctrl+W fermerait l’onglet ; règle déjà présente dans le jeu).
- Ni manette réelle, ni vraie tablette, ni jugement à l’oreille.

## À trancher par Guillaume

- La réserve d’eau remplace-t-elle une barre de vie dans l’Aventure ? Six compartiments, est-ce le bon compte ?
- Les épines : outil de décor seulement, ou aussi contre des créatures ?
- Escalade automatique des rebords : la garder, ou demander un appui ?
