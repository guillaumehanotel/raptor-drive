# Une conduite propre à chaque véhicule

Plan de développement · 24 décembre 2026 · Rien n'est commencé · Idée d'origine : [idees-vehicules.md](idees-vehicules.md)

**Objectif —** Reconnaître un véhicule en dix secondes de conduite, sans le voir ni l'entendre. Tous restent agréables,
tous vont partout, tous gardent le boost et les figures.

## Ce que disent les mesures

Relevé du 24/12/2026 (commit `f4ff2bb`), sur une dalle plate posée au-dessus du point de départ, graine 42.

| Véhicule | 0-50 km/h (s) | 0-100 km/h (s) | Vitesse max | Avec boost | Freinage 100-0 | Rayon à 100 km/h | Angle de dérapage |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ranger Raptor | 1,2 | 2,6 | 218 | 296 | 22 m | 33 m | 44° |
| Peugeot 308 | 1,2 | 2,6 | 218 | 296 | 22 m | 38 m | 42° |
| Land Cruiser | 1,5 | 3,7 | 140 | 296 | 22 m | 38 m | 44° |
| Tuk-tuk | 2,6 | – | 81 | 296 | 22 m | 34 m | 41° |
| Vélo Verona | – | – | 45 | 297 | 22 m | 54 m | 38° |
| Combi VW | 1,8 | 4,6 | 132 | 296 | 22 m | 41 m | 43° |
| Podracer | 0,5 | 1,1 | 534 | 611 | 15 m | 38 m | 41° |
| Multipla | 1,9 | 4,7 | 137 | 296 | 22 m | 38 m | 42° |
| Batmobile | 0,8 | 1,7 | 299 | 323 | 22 m | 38 m | 43° |
| Impala | 1,2 | 2,6 | 218 | 296 | 22 m | 38 m | 44° |
| Sandshark | 1,0 | 2,2 | 229 | 296 | 24 m | 38 m | 38° |
| Dune Hopper | 1,2 | 2,6 | 218 | 296 | 22 m | 38 m | 42° |
| DeLorean | 1,4 | 3,0 | 187 | 296 | 22 m | 38 m | 43° |
| 2CV | 2,7 | 10,1 | 107 | 297 | 22 m | 38 m | 43° |
| SV650 | 1,1 | 2,3 | 226 | 296 | 22 m | 53 m | 32° |
| 205 GTI | 1,2 | 2,7 | 179 | 296 | 22 m | 38 m | 40° |
| Chariot | 2,4 | – | 82 | 297 | 28 m | 36 m | 40° |
| Nacelle | 2,8 | – | 68 | 297 | 22 m | 38 m | 41° |

Vitesses en km/h. Les différences s'arrêtent à la ligne droite : un vélo freine comme une nacelle, et sous boost seize
véhicules sur dix-huit finissent à la même vitesse.

### Ce qui change vraiment la conduite

| Essai | Résultat | Conclusion |
|---|---|---|
| Angles de dérapage de l'Impala proposés dans l'idée | 44° → 58° | Très efficace, sans risque |
| Virage plus serré (`cornering` 21, `cornerAssist` 13, `steerInRate` 8) | Rayon à 130 km/h : 57 → 40 m | Très efficace, sans risque |
| Dune Hopper moins plaqué au sol (`hugPull` 8, `leapPull` 3) | En l'air 31 → 46 % du temps à plus de 260 km/h, sauts de 13 → 26 m | Très efficace |
| Ranger passé en propulsion arrière | 0-100 identique, dérapage 45° au lieu de 44° | **Abandonné** : les assistances décident de tout |
| Ranger à 600 kg sans toucher aux forces | 0-100 en 1,1 s, freinage en 11 m | La masse ne se change jamais seule |
| Suspension deux fois plus souple | Caisse 15 cm trop basse, vitesse max 218 → 181 | La hauteur au repos doit suivre la raideur |

Les deux essais de dérapage et de virage ont été faits sur le Land Cruiser, les autres sur le véhicule nommé.

## Choix de départ

1. **Un seul fichier, `src/profiles.ts`.** `TUNING` y déménage et reste la conduite du Ranger. Chaque véhicule n'écrit que ce
   qui diffère :

   ```ts
   export type Tuning = typeof TUNING;
   const PROFILES: Partial<Record<Car, Partial<Tuning>>> = {
     impala: { driftAngle: 40 * DEG, driftAngleIn: 65 * DEG, driftAngleOut: 14 * DEG },
   };
   export const tuningOf = (car: Car): Tuning => ({ ...TUNING, ...PROFILES[car] });
   ```

   Pas de familles (« sport », « classique »…) ni de réglages imbriqués, contrairement à l'idée : dix-huit petites listes à plat
   se lisent et se comparent mieux.
2. **Calculé une fois**, dans le constructeur (`this.tuning`). Rien de plus à chaque image.
3. **Forces écrites pour 2 200 kg**, puis multipliées par `masse / 2200`. Changer la masse n'agit alors que sur les chocs, et le
   facteur vaut exactement 1 tant que la masse ne bouge pas.
4. **Fichier sans three.js ni page web**, pour resservir au serveur du [multijoueur](multijoueur-arene.md), qui a besoin de la
   même fiche physique.
5. **Les modes « Default » et « Libre » restent indépendants** du véhicule. Chaque réglage se vérifie dans les deux.

## Lot 1 — Le banc d'essai

Nouveau `tools/test-vehicles.mjs`, sur le modèle de `tools/measure-steering.mjs` : la dalle plate, puis un bout de vrai relief.

- Mesures sur la dalle : celles du tableau, plus le temps de réaction de la direction et les oscillations après une chute de 2 m.
- Mesures sur le relief : part du temps en l'air, hauteur des sauts, vitesse gardée dans le sable, montée la plus raide franchie.
- Options : `CAR=citroen,gti` pour choisir, `TUNING='{…}'` pour essayer une valeur, une comparaison avec un relevé précédent.
- Un seul chargement du jeu pour tous les véhicules : en ouvrant une page par véhicule, seize ont pris plus de six minutes.
  Viser environ une minute pour les six véhicules témoins.

**Piège :** sans véhicule enregistré, le jeu prend le Land Cruiser. `tools/test-physics.mjs` et `tools/measure-steering.mjs`
testent donc le Land Cruiser, pas le Ranger. Ajouter `CAR` au premier et écrire le nom du véhicule dans les deux rapports.

**Terminé quand** deux passages donnent les mêmes chiffres (`test-physics` le fait déjà) et que le tableau ci-dessus est retrouvé.

## Lot 2 — Sortir les réglages, sans rien changer à la conduite

- Créer `src/profiles.ts` et y déplacer `TUNING`. Dans `vehicle.ts`, lire `this.tuning`.
- Y faire entrer ce qui est caché dans le code : les deux chaînes de `drive()` (vitesse, moteur), les plafonds de boost du
  Podracer dans `boost()`, sa masse de 1 500 kg, les effets de la boue et du bitume.
- Remplacer la constante `SAG` par une valeur propre au véhicule (constructeur, `swing()`, `catchLanding()`).
- Podracer : corriger moteur et freins de `2200 / 1500` pour que la règle des forces ne le ralentisse pas.
- Adapter `measure-steering` et `measure-bumps` : modifier `TUNING` après le chargement n'aura plus d'effet, il faudra modifier
  `vehicle.tuning`.

**Terminé quand** le banc rend exactement les mêmes chiffres qu'avant pour dix-sept véhicules, au millième près pour le Podracer,
et que `test-physics` est inchangé sur le Ranger et le Land Cruiser.

## Lot 3 — Six véhicules témoins, avec les réglages faciles

Direction, virage, freins, moteur, boost, dérapage, tenue au sol, roulis visuel. Ni masse ni suspension à ce stade.
Le roulis passe par trois multiplicateurs lus par `src/body-lean.ts` (`leanRoll`, `leanPitch`, `leanBounce`) et les figures par
un seul, `airSpin`, appliqué aux vitesses de rotation de `FREE`.

| Véhicule | Ce qu'on doit sentir | Valeurs de départ, à régler au banc |
|---|---|---|
| Ranger | La référence | Aucune |
| 2CV | Lente, penchée, jamais inquiétante | `topSpeed` 42, `boostPush` 11, `boostSpeed` 82, `leanRoll` 2,2, `leanPitch` 2 |
| 205 GTI | Un kart : elle tourne avant qu'on y pense | `engineForce` 7600, `topSpeed` 72, `brakeForce` 160, `cornering` 21, `cornerAssist` 13, `steerInRate` 8, `leanRoll` 0,6 |
| Impala | Longue à tourner, immense en glisse | `steerInRate` 3, `cornering` 12, dérapage 40° / 65° / 14°, `driftOut` 1,1, `driftEngine` 0,55, `leanRoll` 1,4 |
| Dune Hopper | Ne tient pas au sol | `topSpeed` 72, `hugPull` 8, `leapPull` 3, `airSpin` 1,5, `landingSlide` 0,25 |
| Nacelle | Lourde à lancer, à tourner, à arrêter | `topSpeed` 24, `brakeForce` 70, `cornering` 10, `steerInRate` 2,2, `boostPush` 8, `boostKick` 4, `boostSpeed` 63 |

**Attention au roulis de la 2CV :** les roues ne penchent pas avec la caisse. Regarder des captures de côté et la vue intérieure
avant d'approcher les 18° de l'idée.

**Terminé quand** deux témoins quelconques diffèrent d'au moins 25 % sur deux mesures du banc, sans retournement nouveau dans
`test-physics`, avec un Ranger inchangé.

## Lot 4 — Masse et suspension des six témoins

| Véhicule | Masse | Suspension |
|---|---:|---|
| 2CV | 800 kg | Raideur 13, débattement 0,55 m, amorti 1 / 1,2 : elle se balance après chaque bosse |
| 205 GTI | 1 000 kg | Raideur 34 : ferme |
| Impala | 2 000 kg | Raideur 18 : molle |
| Dune Hopper | 1 000 kg | Raideur 18, détente 1,4 : elle renvoie |
| Nacelle | 4 500 kg | Raideur 30 : elle ne bouge pas |

À traiter en même temps :

- **Bruit des chocs** : `src/audio/ears.ts` divise par 2 200 kg en dur, et le châssis ne signale un choc qu'à partir de 3 000 N.
  Les deux doivent suivre la masse, sinon la 2CV percute en silence.
- **Butées** : `bumpStop` part de la hauteur au repos. Vérifier les grosses réceptions, la caisse ne doit pas traverser le sol.
- **Changement en roulant** (`takeOver()`) : limiter la rotation reçue, et ralentir en douceur le véhicule qui hérite d'une vitesse
  au-dessus de la sienne. Passer du Podracer à 500 km/h à la 2CV doit rester possible.
- **Foules et décor** : contrôler les zombies, les caisses et les événements avec 800 et 4 500 kg. Les tornades et le vent
  tiennent déjà compte de la masse.

**Terminé quand** chaque véhicule est à la bonne hauteur à l'arrêt, à 1 cm près, et que `test-physics`, `check-zombies`,
`check-events` et `check-switch` ne montrent aucun défaut nouveau (défauts déjà connus : [suite-perf.md](suite-perf.md)).

## Essai à l'aveugle

Guillaume conduit les six témoins tirés au sort, modèle caché, son coupé, même caméra, dix secondes chacun. Une option de
développement dans l'adresse (`?blind`) suffit.

**On continue si** au moins cinq sur six sont reconnus et qu'aucun n'est pénible. Sinon, retour aux lots 3 et 4 : inutile de
décliner douze véhicules sur une base qui ne se sent pas.

## Lot 5 — Les douze autres

| Véhicule | Identité | Leviers principaux |
|---|---|---|
| Peugeot 308 | Précise et rassurante | Peu de roulis, freins, direction douce |
| Land Cruiser | Passe partout, sans se presser | Peu freiné par le sable et la boue, forte poussée à basse vitesse |
| Tuk-tuk | Nerveux, se dandine | Direction vive, virage court, roulis fort |
| Vélo Verona | Plume acrobate | Masse faible, `airSpin` élevé, boost progressif |
| Combi VW | Bateau sur roues | Direction lente, roulis lent, suspension molle |
| Podracer | Anticiper | Direction progressive, sol sans effet |
| Multipla | Bien meilleure qu'elle n'en a l'air | Freins, virage et boost au-dessus de la moyenne |
| Batmobile | Brutale et stable | Poussée, boost, presque pas de roulis |
| Sandshark | Avale les dunes | Forte tenue au sol, peu freiné par le sable, suspension absorbante |
| DeLorean | Monte tard, monte haut | Départ calme, boost long |
| SV650 | Vive, se couche | Direction vive, forte accélération |
| Chariot élévateur | Demi-tour sur place | Grand angle à basse vitesse, départ franc |

Deux paires à séparer en priorité : Sandshark et Dune Hopper, Peugeot 308 et Multipla.

**Vitesses.** Un boost normal plafonne aujourd'hui à 323 km/h (Batmobile) et le Podracer à 611. Les 450 et 750 km/h de l'idée
attendent une mesure du chargement du terrain (skill `performance`), sur PC banal imité. Sans preuve, garder les plafonds actuels.

**Son du moteur.** Les rapports de boîte de `src/audio/drivetrain.ts` sont réglés pour les vitesses d'aujourd'hui. Relancer
`check-engines` sur tout véhicule dont la vitesse maximale change.

**Terminé quand** le critère des 25 % tient pour les dix-huit et que Guillaume a conduit les douze.

## Lot 6 — Les notes dans le garage

Cinq barres sous le nom du véhicule : Vitesse, Accélération, Maniabilité, Tout-terrain, Cascades. Les notes viennent du banc,
écrites dans un fichier par l'outil, jamais à la main. Ni phrase d'accroche ni sous-titre.

**Terminé quand** `check-garage` et `check-carousel` passent et que le menu reste lisible sur un petit écran.

## Plus tard, chacun à part

- Direction arrière réelle du chariot (aujourd'hui dessinée seulement).
- Fourches qui soulèvent, bras de la nacelle pilotable.
- Règles de conduite tirées de [Burnout 3](idees-physique-burnout3.md) : elles changeraient tous les véhicules. À décider avant
  le lot 5 ou après le lot 6, jamais pendant, sinon il faut tout régler deux fois.

## Hors du plan

Transmission avant ou arrière, boîte de vitesses simulée, usure, carburant, véhicules à débloquer, réglages offerts au joueur.

## Ordre

Lots 1 et 2 ensemble, invisibles pour le joueur. Lot 3 publié seul : c'est le premier où la différence se sent. Puis lot 4, essai
à l'aveugle, lot 5, lot 6. Un commit par véhicule réglé à partir du lot 3, pour pouvoir en annuler un sans toucher aux autres.
