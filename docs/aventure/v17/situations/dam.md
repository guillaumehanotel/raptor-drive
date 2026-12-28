# P5 · Le barrage qui avait soif

Un mur de barrage en travers du canyon, vide, et une racine énorme qui passe au travers et boit tout. Ambroise, le gardien, a reçu l’eau de quelqu’un d’autre : il timbre des cailloux et ne sait plus pourquoi.

Une seule règle, apprise sur la crête puis variée deux fois : **une racine assoiffée se crispe ; on lui donne sa part, ensuite on tire.**

Lieu `barrage` du canton, code `src/stories/dam/`, script `tools/play/dam.mjs`.

## Plan

| Où | Hauteur | Ce qu’on y trouve |
|---|---|---|
| Crête | 0 m | la route, le bureau d’Ambroise, le tonneau et son seau, le bras de racine sur la vanne du déversoir |
| Galerie dans le mur | −22 m | la citerne, la rigole et son aiguille, la racine qui serre le volant |
| Déversoir | 0 à −62 m | cent mètres de glissière jusqu’au fond, la descente du camion |
| Lit du canyon | −60 m | la grande racine, la grande vanne, le bassin de pierre |

Une nacelle relie la crête, la galerie et le fond. Des anneaux de laiton sur le mur prennent le grappin.

## Étapes

1. **La crête.** Tirée à sec, la racine se débat et reprend tout. On verse son eau, ou celle du tonneau avec le seau, puis on tire au treuil du camion ou au lasso. La vanne du déversoir tombe et devient une rampe.
2. **La galerie.** Ouvrir la citerne, tourner l’aiguille (une grande flèche de laiton) pour que l’eau aille à la racine et non à l’égout ; la rigole fuit de partout, on voit où l’eau passe. La racine ouvre le poing. Un quart de tour de volant, et le bassin du fond se remplit.
3. **Le fond.** Le camion descend par le déversoir, conduit ou sifflé. Trois tirées, elle se débat entre chaque ; la grande vanne tombe et l’eau part : la vague couvre tout le pied du mur, atteint le camion, puis se retire dans son lit.
4. **Le partage.** Ambroise garde la moitié du seau. La vue se tourne doucement vers le mur et ses jets, et rend la main au premier geste du joueur. Il reste près du bassin tant qu’on ne s’éloigne pas, puis remonte à son bureau.

**Tombé du mur avant la fin ?** La nacelle s’appelle aussi de tout en bas et ramène à la crête ; l’objectif devient « Remonter par la nacelle ».

## Ce qui change pour de bon

Le lac remonte derrière le mur. Au pied, la vague laisse des flaques, des touffes et des fleurs, et une barque échouée qui se met à flotter. La rivière descend le canyon sur 430 m jusqu’à un étang ; roseaux, buissons et peupliers se lèvent derrière la vague. Trois bouches du mur recrachent de l’eau, les racines fleurissent. Tout cela se voit de la crête et reste après un nouveau chargement. L’action `dam-root` est enregistrée : c’est elle qui réveille Léonie à la poste.

## Vérifié en jouant

Tout est joué dans la vraie page avec les vraies touches et la souris ; le script ne touche à la partie que pour poser Pete au départ d’une étape demandée ou rechargée.

| Parcours | Résultat |
|---|---|
| D’une traite : eau de Pete, treuil, descente au volant, partage, nouveau chargement | réussi, 236 s |
| Seau et lasso sur la crête, puis nacelle, page rechargée à chaque étape | réussi |
| Galerie, bassin, camion sifflé (touche G) qui descend seul le déversoir, page rechargée à chaque étape | réussi |
| Tomber du mur avant d’avoir dégagé le déversoir, puis remonter par la nacelle | réussi (bloquait avant la relecture) |
| Camion descendu trop tôt, grande racine tirée à sec : elle tient ; retour à la galerie par la nacelle | réussi |
| Partir à 900 m en pleine vague, puis revenir ; recharger entre la vague et le partage | réussi |
| Camion garé contre la plate-forme de la nacelle : elle descend quand même, le camion recule | réussi |

```
node tools/play/dam.mjs [--from=étape] [--to=étape] [--water=bucket] [--rope=lasso] [--down=whistle] [--reload]
étapes : arrive arm cage room fill slide tap share back
```

Regardé en images : 7 h, 16 h, 18 h 30 et la nuit ; la rivière depuis la crête, depuis sa rive et à l’étang ; le mur de près et de loin.

Mesuré sur la tour, machine partagée : 6 à 7 ms par image pour la plupart, pendant la vague aussi ; aucune image de plus de 90 ms pendant la vague dans la partie d’une traite. 360 000 à 560 000 triangles pour le lieu, sur 700 000 permis.

## Relecture

Note avant : 6 sur 10. Note après : 7,5 sur 10.

Corrigé, du plus gênant au moins gênant :

- Tombé du mur avant la fin de la crête, on restait en bas sans rien pouvoir faire.
- La nacelle projetait Pete en l’air en montant depuis le fond, et il restait parfois coincé en haut, contre le seuil.
- La vague se résumait à quelques bouffées blanches : elle couvre maintenant le pied du mur.
- L’eau de la rigole ne se voyait pas, l’aiguille non plus.
- Pièces en l’air ou creuses : piliers de la vanne, abreuvoir (son eau restait sur le trottoir après un rechargement), bureau d’Ambroise, piles de cailloux, boîte aux lettres, étagère, lit, bouches du mur ; les belvédères n’avaient pas de sol, les bottes s’enfonçaient dans la galerie.
- Ambroise et son seau disparaissaient dès la fin du partage.
- Les bords du déversoir étaient hérissés d’éclats.

## À juger par un humain

- La force des secousses au treuil : assez fortes pour se sentir, sans lasser à la troisième.
- Les sons : la vague, la racine qui boit, la galerie. Rien n’a été écouté, seulement déclenché.
- La descente du déversoir pied au plancher : le script lève le pied et passe vers 70 km/h.
- Si l’on comprend l’aiguille de la rigole sans lire la touche, maintenant que la flèche est grande et que l’eau se voit.

## Manque

- La caméra ne montre pas la vague d’elle-même : qui tourne le dos au mur la voit passer, pas partir.
- Du balcon de la galerie, le bassin qui se remplit est petit et loin dans l’image.
- Dans la nacelle, un poteau passe parfois devant Pete.
- Page rechargée juste avant la grande racine : le premier dessin d’Ambroise fige l’image environ un quart de seconde quand la vanne tombe. D’une traite, cela n’arrive pas.
- Jamais joué : la descente du mur au grappin, la grande racine au lasso, la manette, le téléphone.
- Les canaux du reste du canton ne se remplissent pas.
