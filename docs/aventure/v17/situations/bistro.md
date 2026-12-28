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

1. **L’eau** : donner sa part à la racine, qui lâche la conduite, ou l’arracher au câble. Puis ouvrir la vanne du bistrot.
2. **La marmite**, qui sert de lanterne : la hisser au treuil, ou tirer sa corde avec le camion.
3. **Trois chaises** parmi six, à poser aux tables. Ces trois étapes se font dans n’importe quel ordre.
4. **Allumer** : la lumière court jusqu’à la route, le soir tombe, le Cousin arrive.
5. **Servir** la première soupe.

Ensuite on sert, on boit, on déplace les chaises, on s’assoit pour écouter, on attend le soir ou le matin. Philibert, Hector, Célestin, Ambroise, Léonie, Gilbert et Finger viennent une fois leur situation terminée.

## Trois secrets

| Lieu | Image | Trouvaille |
|---|---|---|
| Raccourci du Sel | un cactus de pneus qui regarde venir, une planche à clous reliée à la cloche du vendeur | la valve, dans la caisse |
| Fond du Canyon | un ponton et sa barque à six mètres du sol, un banc de poissons en tôle qui se tourne vers Pete | la louche, au bout de la ligne |
| Tunnel de la Crête | phares éteints, une rivière de poissons lumineux court sur la voûte | le poisson, accroché au mur |

Chaque trouvaille se montre à Zélie et reste pendue au comptoir. Avec la troisième, tout le bistrot se rallume.

## Vérifié en jouant

Touches et souris réelles, sur la tour. Les scripts sont joués par morceaux ; chaque morceau part d’un état préparé.

- À la main : les cinq étapes, puis s’asseoir, entendre deux répliques, se relever, revenir après rechargement.
- Au camion : arrivée, racine arrachée, marmite hissée. La suite est commune aux deux chemins.
- Marmite et chaises avec rechargement entre les deux : l’avancement revient.
- Les trois secrets, du volant à la trouvaille, puis les trois montrées à Zélie.

Vérifié autrement :

- Planche à clous franchie en camion : la cloche et le choc sont bien déclenchés. Le pneu, lui, n’est pas crevé.
- Captures regardées à 7 h, midi, 16 h, 18 h 30 et 21 h 30, et de nuit depuis la route.
- Terrasse pleine, la nuit : 4,6 ms par image et 229 000 triangles pour le lieu, sur la tour, caméra libre.

## À juger par un humain

- La durée, et si l’on comprend seul que la racine veut sa part d’eau.
- La valse du soir, la cloche et les bruits : déclenchés, jamais écoutés.
- Zélie est petite derrière son comptoir : assez visible ?
- Onze secondes de noir dans le tunnel, camion lancé : beau ou pénible ?
- Trouve-t-on les secrets avec les seules répliques des clients ?

## Manque

- L’arrivée des clients tardifs n’a pas été jouée : on les a seulement vus assis.
- Les indices des secrets n’ont pas été suivis d’une traite, de la chaise au lieu.
- Chaise de la racine décrochée d’une épine ou au lasso : codé, pas joué. Dans les scripts, elle tombe quand la marmite monte.
- Manette, écran tactile, portable et téléphone : pas essayés.
