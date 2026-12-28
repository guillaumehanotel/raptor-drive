# P4 · La poste engloutie

Une dune a avalé le bureau de poste. Il n’en dépasse que l’horloge, l’enseigne, le toit et une lanterne de verre. Le courrier est resté dedans, et Léonie, au guichet, s’est endormie tampon levé.

Lieu `poste-engloutie` du canton, code `src/stories/post/`, lettres dans `src/stories/letters.ts` et `src/stories/street.ts`, script `tools/play/post.mjs`.

## Plan

| Niveau | Hauteur | Ce qu’on y trouve |
|---|---|---|
| Toit | 6 à 11 m | tabatière cassée à l’arrière, carreau manquant de la lanterne, gaine du monte-charge |
| Grenier et galerie | 4 m | une lettre, le volant de la trappe |
| Salle et guichet | 0 m | pleine de sable à l’arrivée ; sac coincé, cabine, Léonie, porte du tri |
| Salle de tri | 0 m | casiers, monte-charge |
| Cave | −4,8 m | tas de sable, puits, Soufflante |

## Étapes

1. **Entrer**, au choix : la tabatière (grenier), la lanterne (salle), la gaine du monte-charge (droit à la cave).
2. **Ouvrir la trappe** : le sable de la salle s’écoule comme dans un sablier, vu un instant du fond de la salle, puis un sac bouche le trou. On le dégage, la salle se vide. Au comptoir, on peut sonner : Léonie tamponne sans ouvrir les yeux.
3. **Lever la porte** du tri et ramasser les lettres, huit en tout. Aucune n’est obligatoire, il en faut une pour finir.
4. **Lancer la Soufflante** à la cave : une colonne d’air traverse la maison.
5. **Sauter dans la colonne** : on sort par la lanterne poncho ouvert, au milieu du courrier. La maison se montre en entier pendant six secondes (une touche les abrège), puis on plane jusqu’au sable.

Ensuite, l’air continue de soulever le dôme, un drapeau monte à l’horloge et des fleurs poussent devant la façade. Chaque lettre trouvée devient une course facultative du carnet. Léonie se réveille quand la racine du barrage a rendu l’eau.

## Vérifié en jouant

Touches et souris réelles, sur la tour, à 16 h, par le script. Il connaît la route.

- Du volant à la fin d’une traite : lanterne en 162 s, gaine en 93 s, tabatière en 136 s.
- Tabatière avec la page rechargée avant les étapes, jouée en deux morceaux : l’avancement revient. Le script repose alors Pete au début de l’étape.
- Joueur pressé (`--way=hasty`) : Soufflante lancée le sac vide et la porte baissée. On ressort, l’histoire n’est pas finie ; Pete, reposé près de la tabatière, revient chercher une lettre, saute de la galerie dans la colonne et termine.
- Partir au milieu : escalier, galerie, grenier, sortie par la tabatière, puis retour dedans. L’objectif suit.
- Pete poussé contre Léonie : elle dort toujours. Sonnette du comptoir, trois fois.
- Camion lancé contre la façade : il se redresse, Pete descend.
- Lettres de Rosa, Basile et Marthe remises à La Corolle, Pete posé près de chacun.

Vérifié en plaçant directement Pete ou le camion :

- Touches au hasard depuis neuf endroits de la maison : jamais bloqué, jamais passé sous le sol.
- Camion lancé sur les quatre côtés : il monte sur le sable et le toit, bute, et repart en marche arrière. Le creux devant la façade a été ouvert vers la route pour cela.
- Images par seconde, sur la tour seulement : médiane de 6 ms par image, avec des pointes. Pendant l’écoulement du sable, même médiane ; les pointes (jusqu’à 0,5 s une fois) viennent aussi au repos, avec quatre navigateurs ouverts en même temps. À reprendre au calme. La poste compte 293 000 triangles au plus près ; l’image entière, pays compris, en dessine 1,5 million.
- Captures regardées : dehors à 7 h, midi, 16 h, 18 h 36 et 22 h ; dedans à 16 h et 22 h 30. Silhouette lisible à 150, 260 et 500 m, au zoom.
- Léonie endormie, puis réveillée, avec sa réplique.

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Trouve-t-on seul la tabatière, à l’arrière du toit ? Le repère y mène, les deux autres entrées ne sont pas indiquées.
- La caméra dans le grenier et la cave.
- Les sons, qui n’ont pas été écoutés.

## Manque

- Lettres de Philibert, Célestin, Fernand, Ambroise et André : la remise est codée, elle n’a pas été jouée depuis ici.
- Rosa, Basile et Marthe reçoivent leur lettre et répondent, sans autre conversation.
- Manette et écran tactile : pas essayés. Portable et téléphone : pas mesurés.
- Devant la façade, on s’accroche à la corniche sans pouvoir monter ; il faut contourner par la tour ou suivre le repère.
- Derrière la maison, la nappe de sable posée contre les murs a des rides plus grosses que celles du désert.

## Relecture

Joué puis corrigé par un relecteur, le 28/12/2026. Note avant : 6. Note après : 7,5.

| Défaut trouvé | Correction |
|---|---|
| Sortie de la colonne : poncho refermé, chute brutale, une vie perdue, vue finale sur le désert vide | Poncho ouvert, maison vue en entier, dôme, courrier, drapeau, horloge et fleurs dans le même plan |
| Sauter dans la colonne depuis la galerie faisait tomber à la cave | Le saut suffit |
| Trappe ouverte sans rien voir du sable qui descend | Plan du fond de la salle, sable qui glisse dans l’entonnoir |
| Objectif « Dégager le sac » avant que le sac existe, volant utilisable du mauvais côté de la rambarde | Corrigés |
| Un coup d’épaule réveillait et retournait Léonie, cachée derrière le chapeau de Pete | Elle dort pour de bon, sonnette avec vue par-dessus l’épaule, porte de la cabine rabattue |
| Pete presque noir dans la maison la nuit | Il reçoit la lueur des lampes |
| Faisceaux de lumière et nappe de sable à bords nets | Bords fondus |
