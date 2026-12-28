# P3 · Le dernier train de midi

Sept voitures arrêtées depuis onze ans au fond du canyon : Célestin, le mécanicien, déjeune. Hector, le contrôleur, garde les horaires. La fumée de la cuisine monte au-dessus des falaises.

Lieu `train` du canton, code `src/stories/train/`, script `tools/play/train.mjs`.

## Plan

De l’avant vers l’arrière, le long de la voie du midi (mètres depuis son origine) :

| Où | Mètres | Ce qu’on y trouve |
|---|---|---|
| Éboulis | 2 536 à 2 546 | trois rochers et une poutre en travers des rails, terrain ouvert côté route |
| Locomotive | 2 461 | cuisine de Célestin, cordon du sifflet, nid dans la cheminée |
| Tender | 2 440 | trappe de la chaudière, château d’eau à côté, bras tourné du mauvais côté |
| Voitures 3 et 4 | 2 430 à 2 400 | serre et son cactus, restaurant |
| Voiture 5 | 2 395 | penchée, valises d’un seul côté, caisse des moules en forme de pieds |
| Voitures 6 et 7 | 2 385 à 2 368 | tapis rouge et Hector, puis la dame qui a tricoté tout son wagon |

## Étapes

Les trois premières se font dans l’ordre que l’on veut.

1. **Dégager la voie** : câble du camion sur chaque charge. Un gros rocher coincé derrière un petit ne vient pas : on commence par l’autre, ou on change d’angle.
2. **Redresser la voiture cinq**, au choix : tirer au treuil l’anneau du toit depuis le bon côté, ou changer les valises de côté, à pied. Elle se relève un peu à chaque valise ; quatre sur cinq suffisent.
3. **Donner à boire à la chaudière** : lasso sur le bras du château d’eau, puis la chaîne. Une vue de l’extérieur montre l’eau tomber dans la trappe et déborder. Bras mal tourné : elle tombe par terre. Pete dessous est trempé, et sa réserve se remplit.
4. **Ouvrir la caisse** de la voiture cinq, facultatif : proposé quand on passe à côté, une fois la voiture droite. Les moules en sortent et font la file vers la locomotive.
5. **Tirer le sifflet**, deux fois. La première est timide : le train sursaute et Célestin en réclame une autre. À la seconde, le nid s’envole et le train part, vu du sol pendant six secondes ; une touche rend la main. On peut encore siffler en route.

Le train roule 640 m le long de la voie. On reste à bord ou on roule à côté ; il s’arrête devant un camion ou devant Pete. Il se gare sous le viaduc, allumé, et la voie est libre. Le toit de la serre refleurit dès que l’eau coule. Là où le train a passé onze ans, des fleurs restent entre les rails.

On monte sur le tender depuis la locomotive comme depuis la voiture : une marche à chaque bout.

## Vérifié en jouant

Touches et souris réelles, sur la tour, à 16 h.

- Chemin du treuil, de la route au train garé puis après rechargement de la page, d’une traite : 238 s pour le script, qui connaît la route.
- Chemin des valises, à partir de la voiture cinq : 168 s. L’inclinaison baisse à chaque valise.
- Page rechargée avant chaque étape, à partir de la voiture cinq : l’avancement revient à chaque fois, 171 s. Le script repose alors Pete au début de l’étape.
- Trajet entier à bord : Pete reste dans la cabine jusqu’à l’arrêt.

Vérifié en plaçant directement Pete ou le camion :

- Camion posé en travers des rails : le train freine, s’arrête devant, repart quand la voie est libre.
- Route à côté du train, au volant : un camion trop près se fait pousser, on se dégage et on rattrape le train.
- Images par seconde, sur la tour seulement, en 1920 × 1080 : médiane de 6,1 ms par image, 12,3 ms au pire sur place, une pointe de 67 ms pendant le chargement du train. Le train compte 264 000 triangles au plus près.
- Captures regardées à 7 h, midi, 16 h et la nuit. La fumée se voit à 500 m des deux côtés du canyon.

Deux défauts trouvés en jouant et corrigés dans le code commun : Pete butait une fois sur deux sur une marche de quelques centimètres quand elle appartient à un objet mobile (`src/player/character.ts`, contrôle `tools/check-riser.mjs`), et une pression très courte sur E se perdait au treuil quand l’image était lente (`src/labs/actions.ts`).

## Relecture

Faite par quelqu’un d’autre, en jouant avec les vraies touches, puis exprès mal : sifflet avant tout le reste, câble du mauvais côté, eau d’abord et à pied, page rechargée.

**6 avant, 7,5 après.** Ce qui a été corrigé, du plus gênant au moins gênant :

| Défaut | Correction |
|---|---|
| On ne pouvait pas monter sur le tender depuis la locomotive, alors que le repère y mène | marche à l’avant, 8 montées sur 8 |
| L’eau ne se voyait pas couler | colonne d’eau, éclaboussures, débordement, vue de l’extérieur |
| Le départ se passait sans image ni réplique, caméra enfermée dans la cabine | deux coups de sifflet, vue du départ, répliques de Célestin et d’Hector |
| Célestin disparaissait de sa cuisine en route | il se tient plus à l’écart de la caméra |
| Les moules ne se voyaient pas | forme de pied, sortie de la caisse une par une |
| Un appui sur E pouvait se perdre entre deux valises, environ un sur sept | `src/labs/actions.ts` : un appui neuf compte toujours |
| Fumée en boules séparées, vichy qui bave | une seule colonne, carreaux nets |

Rejoué après correction : chemin du treuil d’une traite, de la route au train garé puis page rechargée, 311 s trajet à bord compris ; chemin des valises avec rechargement avant chaque étape, à partir de la voiture cinq, 154 s. La colonne d’eau a été retouchée après ces deux trajets, et rejouée de l’eau au départ.

Pour monter dans la locomotive, viser le milieu de l’ouverture : à cinquante centimètres vers l’avant, Pete bute contre la paroi (4 essais sur 12, tous à cet endroit).

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Comprend-on seul que la voiture cinq penche à cause des valises, et que l’anneau du toit se tire depuis la falaise ?
- Oublier de décrocher un rocher : il suit le camion jusqu’au train. Drôle ou pénible ?
- La caméra dans les voitures : posée entre deux plates-formes, elle regarde parfois à travers un montant.
- Les sons, qui n’ont pas été écoutés.

## Manque

- Manette et écran tactile : pas essayés, les actions passent par les commandes communes.
- Portable et téléphone : pas mesurés.
- Remise d’une lettre à Célestin : codée dans le socle commun, pas jouée ici.
