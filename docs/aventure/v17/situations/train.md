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
3. **Donner à boire à la chaudière** : lasso sur le bras du château d’eau, puis la chaîne.
4. **Ouvrir la caisse** de la voiture cinq : ce sont les moules.
5. **Tirer le sifflet** : le nid s’envole, le train part. On peut encore siffler en route.

Le train roule 640 m le long de la voie. On reste à bord ou on roule à côté ; il s’arrête devant un camion ou devant Pete. Il se gare sous le viaduc, allumé, et la voie est libre. Le toit de la serre refleurit dès que l’eau coule.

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

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Comprend-on seul que la voiture cinq penche à cause des valises, et que l’anneau du toit se tire depuis la falaise ?
- Oublier de décrocher un rocher : il suit le camion jusqu’au train. Drôle ou pénible ?
- La caméra dans les voitures : posée entre deux plates-formes, elle regarde parfois à travers un montant.
- Les sons, qui n’ont pas été écoutés.

## Manque

- La caisse des moules n’est demandée par aucun objectif : on peut faire partir le train sans l’ouvrir.
- Manette et écran tactile : pas essayés, les actions passent par les commandes communes.
- Portable et téléphone : pas mesurés.
- Remise d’une lettre à Célestin : codée dans le socle commun, pas jouée ici.
