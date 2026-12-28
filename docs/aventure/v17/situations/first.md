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
3. **Rendre leur eau aux Trois-Gouttes**, dans n’importe quel ordre : citerne au treuil, trois racines, vanne au grappin, raccord des caisses. L’eau vient quand quelqu’un se tient dans le canal. Le jeu ne dit quoi faire qu’après 50 secondes sans progrès.
4. **Poser le bocal devant Fernand.** Il finit sa phrase d’il y a onze ans, le relais reprend vie.
5. **Prendre la fournée**, la charger, repartir.
6. **Trois pains**, dans l’ordre qu’on veut : le Peseur, la main derrière le rideau de Pneu-Crevé, le poireau du garage.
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

## À juger par un humain

- La durée réelle, prévue entre 10 et 15 minutes : la route fait à elle seule plus de cinq minutes.
- Comprend-on le treuil et le grappin sans aide ? Les 50 secondes avant le premier conseil sont-elles trop longues ?
- Le réveil de Fernand est-il touchant ? Jean-Pierre est-il drôle, ou déborde-t-il trop facilement ?
- La tournée du pain se fait de nuit : assez lisible ?
- Les sons, qui n’ont pas été écoutés.

## Manque

- La partie entière n’a pas été jouée à la manette ni au doigt.
- Portable et téléphone : pas mesurés.
- Les cadrans du tableau de bord sont flous vus du siège.
- Le relais réveillé affiche 2,5 millions de triangles, au-dessus de l’objectif de 1,5 million.
