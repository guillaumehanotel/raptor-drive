# Les véhicules des habitants

Laboratoire : `labs.html?vehicles-lab`. Vue en ombre chinoise : `&outline=1`. Un seul véhicule : `&see=jug`, `oven`, `barge`, `stairs`, `pod` ou `grove`. À 100 m : `&see=away`.

## Les six

| Véhicule | Métier | L’idée | Triangles, de près / de loin |
|---|---|---|---|
| La Cruche (`jug`) | Porteuse d’eau | Une jarre bleue plus grosse que son camion, un robinet au bout | 22 854 / 7 592 |
| Le Fournil (`oven`) | Boulangère | Un triporteur dont le four allumé est l’avant | 17 609 / 4 715 |
| La Marée (`barge`) | Saunier de Port-à-Sec | Une barque à voile qui roule sur le sel, son ancre pour frein | 16 999 / 6 070 |
| Le Palier (`stairs`) | Passeur d’étages des Balcons | Un escalier qui se déplace, avec son palier ; Pete y monte | 21 403 / 5 778 |
| La Cosse (`pod`) | Autocar de la Compagnie | Une cosse de pois : un pois, une place, un hublot | 24 652 / 6 593 |
| Le Dernier Banc (`grove`) | Passeurs d’anciens | Une charrette sans moteur qui emmène un ancien devenu arbre | 22 374 / 7 067 |

Le modèle lointain remplace celui de près au-delà de 27 m ; les deux ne sont jamais dessinés ensemble. Additionnés, La Cruche, Le Palier, La Cosse et Le Dernier Banc dépassent 25 000.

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
