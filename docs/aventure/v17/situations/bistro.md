# P6 · Le bistrot des Racines

Au carrefour, une maison sous deux arches de racines. Zélie a fermé : plus d’eau, plus de lumière, les chaises envolées. On rouvre en quelques gestes, puis ceux qu’on a aidés ailleurs viennent s’asseoir et parlent d’endroits absents de l’atlas.

Lieu `bistrot` du canton, code `src/stories/bistro/`, scripts `tools/play/bistro.mjs` et `tools/play/bistro-secrets.mjs`.

## Plan

| Où | Ce qu’on y trouve |
|---|---|
| Route du Barrage | l’enseigne au bol, sa louche, sept lanternes jusqu’à la terrasse |
| Terrasse | quatre tables, neuf places, la grande marmite tombée devant |
| À gauche | le treuil de la marmite, la chaise prise dans la racine |
| À droite | la conduite bleue serrée par la racine, deux vannes, la vasque |
| Façade | le comptoir de Zélie, l’interrupteur, la porte |

## Étapes

1. **L’eau** : donner sa part à la racine, qui lâche la conduite, ou l’arracher au câble. Puis ouvrir la vanne du bistrot. Vanne ouverte trop tôt : l’eau gicle entre les doigts de la racine, l’objectif dit « La racine serre le tuyau », et tout coule seul dès qu’elle lâche.
2. **La marmite**, qui sert de lanterne : la hisser au treuil, ou tirer sa corde avec le camion.
3. **Trois chaises** parmi six, à poser aux tables. Ces trois étapes se font dans n’importe quel ordre.
4. **Allumer** : la vue se tourne vers l’allée, la lumière court jusqu’à la route, le soir tombe, le Cousin arrive.
5. **Servir** la première soupe. Un-Doigt vient alors à pied, le même soir, et se met à chanter.

Ensuite on sert, on boit, on déplace les chaises, on s’assoit pour écouter, on attend le soir ou le matin. Philibert, Hector, Célestin, Ambroise, Léonie, Gilbert et Finger viennent une fois leur situation terminée.

## Trois secrets

| Lieu | Image | Trouvaille |
|---|---|---|
| Raccourci du Sel | un cactus de pneus qui regarde venir, une planche à clous reliée à la cloche du vendeur | la valve, dans la caisse |
| Fond du Canyon | un ponton et sa barque à six mètres du sol, un banc de poissons en tôle qui se tourne vers Pete | la louche, au bout de la ligne |
| Tunnel de la Crête | phares éteints, une rivière de poissons lumineux court sur la voûte | le poisson, accroché au mur |

Chaque trouvaille se montre à Zélie et reste pendue au comptoir. Avec la troisième, tout le bistrot se rallume.

## Relecture du 28/12/2026 au soir

Note avant : 6/10. Après : 7,5/10.

Corrigé, du plus gênant au moins gênant :

1. La soupe traversait le comptoir en une seconde et demie, puis revenait, sans fin : il fallait l’attraper au vol. Elle attend maintenant qu’on la prenne.
2. Page rechargée juste après avoir donné sa part à la racine : le bistrot ne pouvait plus rouvrir à la main.
3. Camion perché sur le tuyau bleu, roues en l’air, sans issue. Le tuyau de l’allée est à demi enterré, on roule dessus ; près de la maison, un camion perché dont le conducteur insiste est rejeté vers la cour.
4. Vanne du bistrot tournée en premier : rien n’expliquait l’échec (voir l’étape 1).
5. Les clients marchaient enfoncés dans la terrasse et traversaient le camion. Ils montent sur les dalles ; une carriole barrée sonne, s’arrête, et son conducteur finit à pied en faisant le tour. Les carrioles garées sont solides.
6. Première soirée trop courte : Un-Doigt vient dès la première soupe servie.
7. Assis, la vue se tourne vers la table puis vers celui qui parle ; un geste de la souris la rend au joueur.
8. La nuit, le sable du canton grésillait en noir et blanc sous la lune (`src/canton/ground.ts`, vaut partout).

## Vérifié en jouant

Touches et souris réelles, sur la tour. Les scripts sont joués par morceaux ; chaque morceau part d’un état préparé.

- À la main : de la route à l’eau, puis marmite et chaises, puis d’une traite de l’interrupteur à la chanson d’Un-Doigt, à l’écoute assise et au retour après rechargement.
- Au camion : arrivée, racine arrachée, marmite hissée, d’une traite. La suite est commune.
- Maladresses (`--clumsy`) : camion lancé sur la terrasse, camion sur le tuyau, vanne dans le mauvais ordre, marmite laissée à mi-hauteur, chaise jetée puis posée ailleurs, soupe renversée, camion en travers de l’allée, départ au loin avec une chaise dans les bras puis retour.
- Les huit clients arrivent l’un après l’autre et trouvent leur place.
- Les trois secrets, du volant à la trouvaille, puis les trois montrées à Zélie.
- Terrasse pleine, la nuit, à pied devant la cour : 6 à 7 ms par image en médiane, 513 000 triangles pour le lieu, sur la tour.

Vérifié autrement : la cloche de la planche à clous est bien déclenchée, le pneu n’est pas crevé ; captures regardées le jour, au couchant et la nuit.

## À juger par un humain

- La durée : l’essentiel tient en quatre à cinq minutes, sous les six minutes visées.
- La valse du soir, la cloche, l’eau qui fuit : déclenchées, jamais écoutées.
- La vue qui tourne seule à l’allumage et sur la chaise : agréable ou gênante ?
- Onze secondes de noir dans le tunnel, camion lancé : beau ou pénible ?
- Trouve-t-on les secrets avec les seules répliques des clients ?

## Manque

- Un indice suivi d’une traite, de la chaise au lieu secret.
- Chaise de la racine décrochée d’une épine ou au lasso : codé, pas joué. Dans les scripts, elle tombe quand la marmite monte.
- Un camion garé sur la terrasse même n’est pas évité par un client qui va s’asseoir derrière.
- Trouver trois chaises reste une simple cueillette.
- Manette, écran tactile, portable et téléphone : pas essayés.
