# Les véhicules des habitants

Laboratoire : `labs.html?vehicles-lab`. Vue en ombre chinoise : `&outline=1`. Un seul véhicule : `&see=jug`, `oven`, `barge`, `stairs`, `pod` ou `grove`. À 100 m : `&see=away`.

## Les six

| Véhicule | Métier | L’idée | Triangles, de près / de loin |
|---|---|---|---|
| La Cruche (`jug`) | Porteuse d’eau | Une jarre bleue plus grosse que son camion, un robinet au bout | 23 570 / 8 640 |
| Le Fournil (`oven`) | Boulangère | Un triporteur dont le four allumé est l’avant | 21 395 / 5 977 |
| La Marée (`barge`) | Saunier de Port-à-Sec | Une barque à voile qui roule sur le sel, son ancre pour frein | 17 935 / 6 634 |
| Le Palier (`stairs`) | Passeur d’étages des Balcons | Un escalier qui se déplace, avec son palier ; Pete y monte | 21 093 / 6 760 |
| La Cosse (`pod`) | Autocar de la Compagnie | Une cosse de pois : un pois, une place, un hublot | 24 648 / 9 797 |
| Le Dernier Banc (`grove`) | Passeurs d’anciens | Une charrette sans moteur qui emmène un ancien devenu arbre | 22 502 / 7 451 |

Le modèle de près apparaît à moins de 30 m et s’en va au-delà de 36 m ; les deux ne sont jamais dessinés ensemble. Additionnés, tous sauf La Marée dépassent 25 000.

## Relecture artistique (28/12/2026)

| Véhicule | Avant | Après | Corrigé | Encore faible |
|---|---|---|---|---|
| La Cruche | 6,5 | 7,5 | Cabine et ailes sans écailles noires, filet de couleur entre crème et rouge, dessins de la jarre séparés des cordes, pétales vert-de-gris | La calandre reste simple ; les phares éteints ont un cœur gris |
| Le Fournil | 5,5 | 7 | Vrai feu (fond rouge, braises, flammes), arc de briques, ceinture à chevrons, enseigne au pain, suie fondue dans l’enduit | Son feu n’éclaire ni la planche ni la route la nuit ; de profil, on ne le voit pas |
| La Marée | 7 | 7,5 | Tableau arrière peint, safran et barre, lanterne tenue par la coque | Au môle, ses roues restent jusqu’à 5 cm au-dessus des planches |
| Le Palier | 6 | 7,5 | Rouge brique et indigo à la place du rose, jantes ivoire, capot moins cabossé | L’avant ressemble à celui de La Cruche |
| La Cosse | 7 | 7,5 | Rideaux à certains hublots, porte rouge, pare-brise en deux, pare-chocs et feux arrière rattachés | Personne derrière les vitres ; modèle lointain le plus lourd des six |
| Le Dernier Banc | 7,5 | 7,5 | Nappe et fleurs décollées du bac, plus de sangle devant le visage | Le feuillage lointain est anguleux vers 40 m |

Pour tous : une ombre douce sous la caisse (`src/wagons/shade.ts`, un seul carré par véhicule), une pose calculée sur le sol de chaque roue, et des roues rondes dans le modèle lointain.

Règles à garder pour la suite :

- La peinture `metal` s’écaille en noir : sur une petite carrosserie, on croit voir des trous. Prendre `enamel` (`parts.ts`).
- Un phare éteint fait un œil. Il lui faut un verre pâle et une grille.
- Regarder chaque véhicule aussi à 22 h, et de face.

## Où ils sont

- La Corolle : Le Fournil devant la boulangerie, La Cruche sur la place.
- Port-à-Sec : La Marée au pied du môle, une autre sur le sel, visible de la Grande Route.
- Les Balcons : Le Palier sur la corniche, contre la roche, après l’atelier du réparateur.
- Pneu-Crevé : une Cosse arrêtée. Les Trois-Gouttes : une autre, à côté de l’abri de l’omnibus.
- Arrose-Toi : La Cruche qui arrive, Le Dernier Banc qui repart.
- Une Cosse roule sur la Grande Route, entre Pneu-Crevé et Les Trois-Gouttes, à 27 km/h. Elle se serre à droite quand on arrive vite, s’arrête derrière le camion ou devant Pete à pied, et fait demi-tour seulement quand le joueur est à plus de 520 m.

Les emplacements sont dans `src/wagons/parked.ts`, la Cosse qui roule dans `src/wagons/coach.ts`. Après une retouche de la sculpture : `node tools/build-quarter.mjs 'wagons.*'`.

## Pour les conduire un jour

- Seule La Cosse a des roues séparées de la caisse. Les cinq autres sont d’un bloc : leurs roues restent à détacher, comme pour elle (`models.ts`).
- Les roues avant ne braquent pas, et rien n’a de suspension.
- Pas de réglages de conduite, de moteur sonore, de vue du conducteur ni de poussière.
- Seuls La Cruche et Le Palier ont un siège et un volant, et personne n’y est assis. Les places de Pete et des habitants sont à poser.
- La Marée devrait avancer au vent, et Le Dernier Banc être tiré : deux conduites à inventer.
- La Cosse qui roule ne voit que le joueur : ni les troupeaux, ni un autre véhicule.
