# P1 · La première livraison

Le téléphone sonne chez Pete. Un bocal de levain, Jean-Pierre, attend déjà sur le siège du camion. Il faut le ramener à Fernand, aux Trois-Gouttes, où tout s’est arrêté un lundi il y a onze ans.

Départ : `labs.html?canton-lab&first-delivery`, code `src/stories/first/`, script `tools/play/first.mjs`. Le relais lui-même est dans `src/relay/`.

## Plan

| Lieu | Ce qu’on y trouve |
|---|---|
| Garage de Pete | le téléphone, qu’on entend avant de le voir ; le camion qui tousse ; le bocal, qui regarde Pete |
| Cabine du Miroir | une cabine sur le sel, qui sonne pour qui s’arrête (facultatif) |
| Longue-vue | en la tournant, on trouve la grande fleur de La Corolle (facultatif) |
| Les Trois-Gouttes | citerne tombée, racines dans la pompe, vanne sur le toit, raccord rouge, canal, comptoir de Fernand |
| Port-à-Sec, Pneu-Crevé, garage | les trois pains de la tournée |

## Étapes

1. **Décrocher.** On peut marcher et partir pendant que Dédé parle. Qui part sans décrocher est appelé dans le camion.
2. **Suivre les poteaux.** Secoué, Jean-Pierre fait des bulles, déborde, puis sort par la fenêtre. On ne perd jamais rien.
3. **Rendre leur eau aux Trois-Gouttes**, dans n’importe quel ordre : citerne au treuil, trois racines, vanne au grappin, raccord des caisses. L’eau vient quand quelqu’un se tient dans le canal, et l’image la suit jusqu’à la fenêtre de Fernand, qui se réveille. Le jeu ne dit quoi faire qu’après 50 secondes sans progrès.
4. **Poser le bocal devant Fernand.** Il finit sa phrase d’il y a onze ans, puis tout le relais s’allume au crépuscule, vu de loin. Les plans se passent d’une touche.
5. **Prendre la fournée**, la charger, repartir.
6. **Trois pains**, dans l’ordre qu’on veut, sous un crépuscule qui attend la fin de la tournée : le Peseur, la main derrière le rideau de Pneu-Crevé, le poireau du garage.
7. **Le téléphone resonne**, l’atlas s’ouvre et les autres adresses sont proposées.

## Vérifié en jouant

Vraies touches et vraie souris, sur la tour, page rechargée entre deux parties, donc sauvegarde relue à chaque fois.

- Du téléphone à l’atlas, en onze parties de 40 à 260 secondes : `garage road rise relay roof water jar bread town curtain home`. Environ 20 minutes pour un script qui connaît la route : ce n’est pas une durée de joueur.
- `order` : bocal, raccord et vanne d’abord, page rechargée, racines, citerne, page rechargée juste avant l’eau, puis la fin.
- `stray` : quitter le relais en plein travail, le chemin du retour reste affiché ; camion mis sur le toit (seul accident forcé), il se redresse et le bocal est toujours là.
- `hands` : descendre loin de tout, prendre un pain dans la benne, remonter.

Vérifié en plaçant Pete directement : décrocher et longue-vue à la manette et au doigt (commandes simulées).

Mesuré sur la tour, relais réveillé : 7 ms par image en médiane, 19 au pire sur 300 images.

## Corrigé le 28 décembre au soir

- Une marche d’un mètre au bord de la route des Trois-Gouttes bloquait le camion : le sol rejoint maintenant la route en pente douce (`src/canton/land.ts`).
- Partir ou recharger juste avant l’arrivée de l’eau pouvait bloquer la suite pour toujours.
- Le tuyau de la pompe barrait le passage à hauteur de poitrine : il passe au-dessus.
- Descendu trop loin d’un destinataire, Pete arrivait les mains vides sans explication : un pain se reprend dans la benne.
- Un cactus cachait la grande fleur dans la longue-vue.
- Pete tourne la tête vers le bocal en s’asseyant, et tient le bocal et le pain entre ses mains.

## Relecture du 28 décembre, tard le soir

Jouée par quelqu’un qui n’avait pas écrit la situation. Du plus gênant au moins gênant :

- Les grands moments arrivaient hors de l’image : l’eau, le réveil de Fernand (dans le dos du joueur) et le relais qui s’allume. Ils sont montrés, commandes et compteurs cachés (`staging.ts`).
- Fernand disparaissait sous son comptoir au moment où son bocal arrivait. Il lève la tête, ouvre les yeux et reste.
- Un camion coincé dans le canal y restait. Après trois secondes de roues qui tournent pour rien, « Dégager le camion » le remet sur la route.
- Jean-Pierre débordait en permanence sur une route lisse. Il reste calme sur le goudron et sort par la fenêtre hors-piste, avec un visage qu’on voit de derrière.
- La tournée se faisait en pleine nuit : l’heure s’arrête à 19 h 18, et rattrape son retard si on est parti trop vite.
- La route était muette pendant quatre minutes : Véra puis Dédé y parlent.
- La longue-vue ne répondait que d’un côté.
- Le téléphone ne se trouvait qu’à l’oreille : un repère apparaît après 16 secondes.
- Le Peseur recevait son pain sans un mot : il le pèse.

Rejoué après ces corrections, page rechargée entre les parties : `garage relay bread town curtain home order stray hands`. En plus, avec les mêmes touches : raccord, eau et bocal d’une traite ; slalom hors-piste à pleine vitesse ; camion jeté dans le canal puis dégagé ; plan de l’eau passé d’une touche ; page rechargée pendant la fête. « Dégager le camion » n’est pas proposé quand une corde est attachée : lu dans le code, pas joué.

Note : 5,5 avant, 7 après. Ce qui manque pour 8 : de quoi regarder sur la longue route, et des gestes plus variés que « livrer un pain » dans la tournée.

## À juger par un humain

- La durée réelle, prévue entre 10 et 15 minutes : la route fait à elle seule plus de cinq minutes.
- Comprend-on le treuil et le grappin sans aide ? Les 50 secondes avant le premier conseil sont-elles trop longues ?
- Le réveil de Fernand est-il touchant ? Ses plans sont-ils trop longs (13 secondes, puis 17) ?
- Jean-Pierre est-il drôle ? Après un passage secoué, il met longtemps à rentrer.
- Les sons, qui n’ont pas été écoutés.

## Manque

- L’arrivée aux Trois-Gouttes reste discrète : le panneau aux trois gouttes se voit à partir de 200 mètres environ, le relais lui-même seulement vers 120.
- Le câble du treuil fait un coude visible (`src/adventure/tools`).
- La partie entière n’a pas été jouée à la manette ni au doigt, plans et « Dégager le camion » compris.
- Portable et téléphone : pas mesurés.
- Les cadrans du tableau de bord sont flous vus du siège.
- Le relais réveillé affiche 2,5 millions de triangles, au-dessus de l’objectif de 1,5 million.
