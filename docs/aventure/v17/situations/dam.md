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
2. **La galerie.** Ouvrir la citerne, tourner l’aiguille pour que l’eau aille à la racine et non à l’égout : elle ouvre le poing. Un quart de tour de volant, et le bassin du fond se remplit.
3. **Le fond.** Le camion descend par le déversoir, conduit ou sifflé. Trois tirées, elle se débat entre chaque ; la grande vanne tombe et l’eau part.
4. **Le partage.** Ambroise garde la moitié du seau.

## Ce qui change pour de bon

Le lac remonte derrière le mur. La rivière descend le canyon sur 430 m jusqu’à un étang ; roseaux, buissons et peupliers se lèvent derrière la vague. Trois bouches du mur recrachent de l’eau, les racines fleurissent. Tout cela se voit de la crête et reste après un nouveau chargement. L’action `dam-root` est enregistrée : c’est elle qui réveille Léonie à la poste.

## Vérifié en jouant

Tout est joué dans la vraie page avec les vraies touches et la souris ; le script ne touche à la partie que pour poser Pete au départ d’une étape demandée ou rechargée.

| Parcours | Résultat |
|---|---|
| D’une traite : eau de Pete, treuil, descente au volant, partage, nouveau chargement | réussi, 249 s |
| Seau et lasso sur la crête, puis nacelle, galerie et bassin | réussi |
| Du bassin à la fin, camion sifflé (touche G) : il descend seul le déversoir | réussi, 186 s |
| Page rechargée avant chaque étape, en deux lancements : la partie reprend où elle en était | réussi |

```
node tools/play/dam.mjs [--from=étape] [--to=étape] [--water=bucket] [--rope=lasso] [--down=whistle] [--reload]
étapes : arrive arm cage room fill slide tap share back
```

Regardé en images : 7 h, 16 h, 18 h 30 et la nuit ; la rivière depuis la crête, depuis sa rive et à l’étang ; le mur de près et de loin.

Mesuré sur la tour, machine partagée : 7 à 8 ms par image au barrage, 7 ms ailleurs dans le canton. 360 000 à 540 000 triangles pour le lieu, sur 700 000 permis.

## À juger par un humain

- La force des secousses au treuil : assez fortes pour se sentir, sans lasser à la troisième.
- Les sons : la vague, la racine qui boit, la galerie. Rien n’a été écouté, seulement déclenché.
- La descente du déversoir pied au plancher : le script lève le pied et passe vers 70 km/h.
- Si l’on comprend l’aiguille de la rigole sans lire la touche.

## Manque

- La caméra ne montre pas la vague d’elle-même : qui tourne le dos au mur la voit passer, pas partir.
- Jamais joué : la descente du mur au grappin, la grande racine au lasso, la manette, le téléphone.
- Les canaux du reste du canton ne se remplissent pas.
