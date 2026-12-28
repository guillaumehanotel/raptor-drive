# Le garage de Pete

Un mas de chaux posé seul au bord d’une route des Confins. De la route, on voit un visage : le chapeau (une seule tresse de paille enroulée de la calotte au bord, trois pièces de tôle là où le vent l’a déchirée, calotte vitrée de pare-brise), deux yeux ronds avec un cactus en pot pour pupille, la moustache taillée dans un tronc au-dessus de la porte, les battants peints comme les deux moitiés du poncho.

## Ce qu’on y trouve

| Endroit | Contenu |
|---|---|
| L’atelier | sol dallé taché d’huile, établi et carburateur en pièces, panneau d’outils (une ombre n’a jamais eu son outil), carte peinte avec ses épingles, téléphone, calendrier, casiers à colis, moteur six cylindres au palan |
| La caravane | son flanc est scié et collé au mur, l’intérieur lambrissé : lit, poêle, table pour deux tasses, photos, étagère |
| L’appentis | un bateau sur quatre roues, bordé d’un côté, pas de l’autre |
| La cour | pompe, banquette d’auto, épave plantée, fil à linge, citerne nourrie par le bord du chapeau, enseigne sans un mot, traverses jusqu’à la porte, muret, massifs, boîte aux lettres |
| Derrière | râtelier à ferraille trié par longueur, banc face au couchant, carré de plantes arrosé par le trop-plein de la citerne |

## Trois états

| | Dehors | Dedans |
|---|---|---|
| 0, oublié | paupières closes, enseigne pendue à une chaîne, congères, pompe sous une bâche, arbre nu | draps sur l’établi, casiers vides, lumière faible |
| 1, les clients reviennent | paupières à demi, enseigne droite et allumée, linge, arbre en feuilles, Dédé et un client à la pompe | colis, bons de commande, cadeaux (le levain Jean-Pierre, une miche) |
| 2, connu de toute la région | yeux grands ouverts, guirlandes, bougainvillier, étal du Cousin, parasol, voiture de passage, neuf personnes | trophées, plaques, lettres sur des fils, casiers pleins, tapis |

## Préparer le camion

On va à l’objet, on le regarde et on tient E. L’objet quitte sa place et se retrouve sur le camion ; le même geste le rend.

| Objet | Où | Effet |
|---|---|---|
| Quatre pots de peinture | banc à gauche de la porte | bleu d’origine, rouge brique, crème, vert cactus |
| Galerie | panneau de gauche | 2 colis de plus |
| Rampe de phares | panneau de gauche | le faisceau des phares porte plus loin et plus large (×1,55 et ×1,3), sans lampe de plus à calculer |
| Ridelles | pendues à la poutre | 6 colis de plus |
| Treuil | étagère de gauche | `rig.winch` vaut vrai |
| Moteur révisé | palan | puissance ×1,18, +7 m/s en pointe, monte mieux |
| Pneus à sable | près de l’arche | traînée dans le sable ×0,45, −3 m/s en pointe |
| Lanterne, chaussette, cactus tricoté | patères à droite de la porte | pend dans la cabine |

Le camion doit être dans la cour (22 m). Tout est gardé sous `jpl-home-truck-v1`.

## Dans le code

`src/home/` : `plan.ts` (mesures, terrain), `house.ts`, `inside.ts`, `yard.ts`, `states.ts`, `kit.ts` (dessins), `home.ts` (le lieu), `rig.ts` (le camion). Repère de la maison : milieu de la porte au sol, la porte regarde vers +z.

```ts
const home = await Home.open(mood, world, { at, heading, ground, state: 1, rocks: false });
scene.add(home.group); ground.decks.push(home.deck); await home.light();
const rig = await Rig.open(home, vehicle); rig.actions((one) => actions.add(one), say);
// à chaque image
home.watch(camera); home.live(dt); rig.live(dt); home.crowd.update(dt, camera, hour, passer);
home.state = 2; // à tout moment
```

Après un changement de dessin : `node tools/build-quarter.mjs 'home.*'` (le nom est nécessaire, l’outil ne voit pas seul les changements de ce dossier). Images : `tools/art/home.sh essai 17 'road,hall@21,road#2'`. Parcours joué au clavier (à pied, au volant, les treize préparations) : `PART=walk|drive|rig node tools/lab-shots.mjs bench-results/home-play tools/art/home-play.mjs`.
