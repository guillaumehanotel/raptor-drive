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
2. **Ouvrir la trappe** : le sable de la salle s’écoule comme dans un sablier, puis un sac bouche le trou. On le dégage, la salle se vide.
3. **Lever la porte** du tri et ramasser les lettres, huit en tout. Aucune n’est obligatoire, il en faut une pour finir.
4. **Lancer la Soufflante** à la cave : une colonne d’air traverse la maison.
5. **Sauter dans la colonne**, poncho ouvert : on sort par la lanterne au milieu du courrier, puis on plane jusqu’au sable.

Ensuite, l’air continue de soulever le dôme, un drapeau monte à l’horloge et des fleurs poussent devant la façade. Chaque lettre trouvée devient une course facultative du carnet. Léonie se réveille quand la racine du barrage a rendu l’eau.

## Vérifié en jouant

Touches et souris réelles, sur la tour, à 16 h, par le script. Il connaît la route.

- Lanterne : du volant à la fin, 126 s. Gaine : du volant à la fin, 111 s. Tabatière : jouée en deux morceaux, avant et après la descente à la cave.
- Tabatière avec la page rechargée avant les étapes, 285 s : l’avancement revient. Le script repose alors Pete au début de l’étape.
- Joueur pressé (`--way=hasty`) : Soufflante lancée le sac vide et la porte baissée. On ressort, l’histoire n’est pas finie ; Pete, reposé près de la tabatière, revient chercher une lettre et termine.
- Lettres de Rosa, Basile et Marthe remises à La Corolle, Pete posé près de chacun.

Vérifié en plaçant directement Pete ou le camion :

- Touches au hasard depuis neuf endroits de la maison : jamais bloqué, jamais passé sous le sol.
- Camion lancé sur les quatre côtés : il monte sur le sable et le toit, bute, et repart en marche arrière. Le creux devant la façade a été ouvert vers la route pour cela.
- Images par seconde, sur la tour seulement : médiane de 6 ms par image, pointes isolées de 12 à 79 ms. La poste compte 293 000 triangles au plus près ; l’image entière, pays compris, en dessine 1,5 million.
- Captures regardées : dehors à 7 h, midi, 16 h, 18 h 36 et 22 h ; dedans à 16 h et 22 h 30. Silhouette lisible à 150, 260 et 500 m, au zoom.
- Léonie endormie, puis réveillée, avec sa réplique.

## À juger par un humain

- La durée : l’objectif est de 6 à 12 minutes, aucun joueur ne l’a mesurée.
- Trouve-t-on seul la tabatière, à l’arrière du toit ? Le repère y mène, les deux autres entrées ne sont pas indiquées.
- En sortant de la colonne, le poncho se referme : il faut appuyer sur Espace pour planer. Sans cela, la chute a coûté un segment de vie.
- La caméra dans le grenier et la cave.
- Les sons, qui n’ont pas été écoutés.

## Manque

- Lettres de Philibert, Célestin, Fernand, Ambroise et André : la remise est codée, elle n’a pas été jouée depuis ici.
- Rosa, Basile et Marthe reçoivent leur lettre et répondent, sans autre conversation.
- Manette et écran tactile : pas essayés. Portable et téléphone : pas mesurés.
