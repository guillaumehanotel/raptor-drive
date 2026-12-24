# Idée : 18 véhicules, 18 façons de conduire

État : analyse du code notée le 24/12/2026, **réalisée le même jour** en suivant [plan-vehicules.md](plan-vehicules.md), qui corrige l'idée
sur quelques points après mesures. Restent les fourches et le bras pilotables. Les numéros de ligne cités valent pour le commit `5a78a34`.

En une phrase : les véhicules se distinguent à l'œil mais presque pas au volant ; chacun devrait se reconnaître en dix secondes
de conduite, les yeux fermés sur son modèle.

## Relecture du code

Les constats principaux ont été vérifiés et sont exacts : 2 200 kg pour tous sauf le Podracer (1 500 kg), donc aussi pour le
vélo ; suspension, freins, adhérence, dérapage et boost communs ; vitesse et moteur réglés par deux longues chaînes de ternaires ;
le chariot élévateur ne tourne des roues arrière qu'à l'image.

À garder en tête avant de commencer :

- **Le Ranger Raptor sert de référence** : son comportement ne doit pas bouger pendant l'extraction des profils.
  `tools/test-physics.mjs` rejoue déjà des sauts et des parcours : le comparer avant et après. Attention, il conduit le Land Cruiser
  tant qu'on ne lui impose pas un autre véhicule. Il peut servir de base au banc
  d'essai proposé.
- **Fiche du véhicule dans le garage** : garder les notes et la spécialité, pas les phrases d'accroche (« Le couteau suisse du
  désert »). Règle du projet : jamais de sous-titre décoratif dans l'interface.
- **Vitesses très élevées** (Podracer à 750 km/h) : le terrain doit se charger assez vite. Lire les règles du projet
  (`.claude/skills/performance`) et mesurer avant de fixer les plafonds.
- **Direction arrière du chariot, fourches et bras du Manitou** : des mécaniques nouvelles, pas des réglages. À garder pour la fin.

Le texte d'origine suit, sans modification (titres descendus d'un niveau).

---

Oui, et je pense même que **la différenciation des véhicules pourrait devenir l'une des évolutions les plus importantes de JPL**, au même titre que l'amélioration de la génération du monde.

J'ai lu [vehicle.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts), [handling.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/handling.ts), [body-lean.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/body-lean.ts) et [cars.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/cars.ts).

Tu as actuellement 18 véhicules extrêmement différents visuellement. C'est dommage que leur diversité mécanique soit aussi peu exploitée.

Je viserais une philosophie proche de **Wreckfest, MotorStorm et Forza Horizon, avec une bonne dose de folie supplémentaire**.

Chaque véhicule doit procurer une sensation différente dès les dix premières secondes de conduite.

## 1. Critique de ton implémentation actuelle

### 1.1. Presque tout repose sur un réglage universel

Dans [vehicle.ts — TUNING](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts#L43-L131), tu as une grosse configuration commune.

```ts
export const TUNING = {
  mass: 2200,

  suspensionRest: 0.42,
  suspensionTravel: 0.4,
  suspensionStiffness: 24,
  suspensionCompression: 2.2,
  suspensionRelaxation: 3.0,

  engineForce: 6600,
  brakeForce: 120,

  maxSteer: 0.6,
  cornering: 15,
  steerInRate: 4.5,
  steerOutRate: 9,

  frictionSlip: 1.6,
  sideGrip: 0.16,
  sideGripFirm: 0.32,
  // ...
};
```

Cela donne notamment les caractéristiques suivantes.

| Propriété | Comportement actuel |
|---|---|
| Masse | 2 200 kg pour tous sauf le Podracer |
| Suspension | Identique |
| Amortissement | Identique |
| Débattement | Identique |
| Puissance moteur | Multiplicateur individuel pour certains |
| Vitesse moteur | Limite individuelle pour certains |
| Puissance de freinage | Identique |
| Adhérence sur le sable | Identique |
| Adhérence sur le bitume | Identique |
| Assistance en virage | Identique |
| Angle de drift | Identique |
| Vitesse de mise en drift | Identique |
| Résistance au sable | Identique |
| Plaquage au sol | Réglages largement communs |
| Boost | Identique sauf exceptions du Podracer |
| Transmission | Quatre roues physiques motrices |

Tu as tout de même des différences naturelles liées à la géométrie des véhicules, à leurs colliders, à leur empattement, à leur inertie et à quelques traitements spécifiques.

Mais **ton vélo de ville, ta 2CV et ton chariot élévateur font effectivement 2,2 tonnes chacun**.

C'est assez représentatif du problème.

### 1.2. La différenciation actuelle est difficile à maintenir

Dans [vehicle.ts — drive()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts#L894-L936), tu as deux longues chaînes de ternaires.

```ts
const maxSpeed =
  this.car === 'teemto' ? 185 :
  this.car === 'verona' ? 15 :
  this.car === 'tuktuk' ? 28 :
  this.car === 'vw' ? 43 :
  // ...
  TUNING.topSpeed;
```

Puis :

```ts
engine *=
  this.car === 'teemto' ? 1.8 :
  this.car === 'verona' ? 0.32 :
  this.car === 'tuktuk' ? 0.55 :
  // ...
  1;
```

Voici les différences actuellement codées, en convertissant les limites moteur en km/h.

| Véhicule | Limite moteur théorique | Multiplicateur moteur |
|---|---:|---:|
| Ford Ranger Raptor | 288 km/h | 1 |
| Peugeot 308 | 288 km/h | 1 |
| Land Cruiser | 162 km/h | 0,85 |
| Tuk-tuk | 101 km/h | 0,55 |
| Vélo | 54 km/h | 0,32 |
| Combi VW | 155 km/h | 0,72 |
| Podracer | 666 km/h | 1,80 |
| Multipla | 166 km/h | 0,68 |
| Batmobile | 378 km/h | 1,50 |
| Impala | 288 km/h | 1 |
| Sandshark | 288 km/h | 1,20 |
| Dune Hopper | 288 km/h | 1 |
| DeLorean | 245 km/h | 0,90 |
| 2CV | 130 km/h | 0,50 |
| Suzuki SV650 | 288 km/h | 1,15 |
| 205 GTI | 223 km/h | 1 |
| Chariot élévateur | 94 km/h | 0,60 |
| Nacelle Manitou | 79 km/h | 0,55 |

Ces vitesses représentent les seuils auxquels le moteur cesse de pousser. Les vitesses réellement atteintes dépendent des résistances et de la physique.

Tu as donc déjà initié la différenciation. Mais elle concerne essentiellement les lignes droites.

### 1.3. Le boost gomme une grande partie de ces différences

C'est probablement le problème le plus important actuellement.

Dans [vehicle.ts — boost()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts#L609-L630), tu appliques directement une augmentation de vélocité.

```ts
boostSpeed: 93,
boostPush: 17,
boostKick: 9,

megaBoostSpeed: 146,
megaBoostPush: 40,
megaBoostTime: 15,
```

À l'exception du Podracer, tous les véhicules utilisent les mêmes paramètres de boost.

Cela signifie que le vélo, la 2CV, la Batmobile et le Manitou disposent de la même poussée supplémentaire et du même seuil d'extinction du boost.

C'est drôle de pouvoir atteindre 300 km/h avec une 2CV, et je conserverais absolument cette possibilité.

Mais je différencierais **la manière dont chaque véhicule atteint et maîtrise cette vitesse**.

### 1.4. Tes assistances uniformisent volontairement la conduite

Autre point important, dans [updateSteering()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts#L881-L892) :

```ts
const lock = Math.min(
  TUNING.maxSteer,
  Math.atan(
    (this.wheelbase * TUNING.cornering)
    / Math.max(planar * planar, 1)
  )
);
```

Tu compenses l'empattement pour demander une accélération latérale similaire à vitesse égale.

C'est une excellente technique pour rendre la conduite accessible.

Cependant, elle atténue naturellement les différences entre un véhicule très court et un véhicule très long.

Tu as aussi `assistCorner()`, qui modifie directement la trajectoire et l'orientation, ainsi que `holdSlide()`, qui pilote l'angle de drift.

Ces systèmes sont justement les meilleurs leviers pour donner une personnalité aux véhicules.

**Changer uniquement les masses et les puissances ne suffira pas.**

---

## 2. La philosophie de conduite que je recommande

Je viserais une répartition approximative de ce type :

- **60 % de physique crédible** — poids, inertie, suspension, adhérence.
- **30 % d'assistances arcade** — stabilité, contrôle aérien, drift accessible.
- **10 % d'exagération assumée** — boost, cascades, particularités absurdes.

Je conserverais ces principes fondamentaux :

- Tous les véhicules peuvent explorer tous les déserts.
- Tous peuvent utiliser le boost.
- Tous peuvent effectuer des figures.
- Aucun véhicule ne doit être pénible à conduire.
- Aucun véhicule ne doit être systématiquement supérieur aux autres.
- Les différences doivent être compréhensibles sans lire une fiche technique.

Le joueur doit changer de véhicule parce qu'il a envie de s'amuser autrement.

## 3. L'identité que je donnerais à tes 18 véhicules

Voici comment je concevrais ton garage actuel. Les valeurs sont des objectifs de gameplay à tester, volontairement exagérés.

| Véhicule | Vitesse cible sans boost | Avec boost | Identité |
|---|---:|---:|---|
| Ford Ranger Raptor | 220 | 320 | Polyvalent, référence du jeu |
| Peugeot 308 | 215 | 300 | Routière précise et rassurante |
| Land Cruiser | 165 | 260 | Franchissement et force tranquille |
| Tuk-tuk | 115 | 245 | Instable, nerveux et imprévisible |
| Vélo Verona | 55 | 220 | Ultra-léger et acrobatique |
| Combi VW | 145 | 250 | Bateau sur roues |
| Podracer | 550 | 750 | Vitesse extrême et anticipation |
| Multipla | 175 | 290 | Étonnamment efficace |
| Batmobile | 340 | 450 | Accélération brutale et stabilité |
| Impala | 235 | 330 | Reine du drift |
| Sandshark | 250 | 350 | Monstre des dunes |
| Dune Hopper | 195 | 310 | Spécialiste des sauts |
| DeLorean | 225 | 365 | Accélération progressive et futuriste |
| Citroën 2CV | 125 | 260 | Suspension complètement folle |
| Suzuki SV650 | 245 | 340 | Agilité et accélération |
| Peugeot 205 GTI | 210 | 305 | Petite bombe de rallye |
| Chariot élévateur | 95 | 220 | Maniabilité et destruction |
| Nacelle Manitou | 80 | 200 | Bulldozer incontrôlable |

Vitesses en km/h. Je conserverais également ton méga-boost après une figure comme récompense exceptionnelle, avec des plafonds propres à chaque véhicule.

Les vitesses extrêmes devront être validées avec ton système de streaming actuel, notamment sur l'UHD 620.

---

## 4. Les véhicules sur lesquels je pousserais vraiment le délire

### Ford Ranger Raptor — La référence

Je conserverais quasiment ton comportement actuel.

- Bonne accélération.
- Très bon sur le sable.
- Bonne absorption des bosses.
- Drift accessible.
- Atterrissages stables.
- Comportement prévisible.

C'est le véhicule idéal pour découvrir JPL et apprendre à jouer.

Toutes les autres voitures seraient équilibrées relativement à lui.

### Citroën 2CV — La suspension vivante

C'est probablement celle sur laquelle tu peux créer le plus de personnalité avec peu de modifications.

- Suspensions très souples.
- Débattement gigantesque.
- Amortissement faible.
- Roulis visuel démesuré.
- Arrière qui s'écrase à l'accélération.
- Avant qui plonge au freinage.
- Plusieurs oscillations après un saut.

En virage, elle pourrait donner l'impression qu'elle va se retourner à chaque instant, tout en restant relativement facile à maîtriser grâce aux assistances.

**La 2CV doit être drôle à regarder même à 40 km/h.**

### Peugeot 205 GTI — Le kart de rallye

- Très légère.
- Direction directe.
- Accélération forte à basse vitesse.
- Suspensions fermes.
- Excellent grip sur les pistes.
- Freinage puissant.
- Arrière mobile au lever de pied.
- Très peu de roulis.

Elle devrait être particulièrement satisfaisante sur tes routes sinueuses et tes pistes de rallye.

Une voiture que tu peux jeter dans les virages.

### Chevrolet Impala — La machine à drift

- Direction relativement lente.
- Forte inertie.
- Suspension américaine souple.
- Propulsion.
- Arrière qui décroche facilement.
- Très bonne conservation de vitesse en glisse.
- Angle de drift spectaculaire.
- Contre-braquage assisté généreux.

Actuellement ton angle nominal de drift est de 28° avec un maximum demandé de 50°.

Je testerais pour l'Impala :

```ts
driftAngle: 40 * DEG,
driftAngleIn: 65 * DEG,
driftAngleOut: 14 * DEG,
```

Le joueur devrait pouvoir maintenir une immense glissade sur le lac de sel.

### Dune Hopper — Le véhicule qui refuse de rester au sol

- Masse faible.
- Suspension très rebondissante.
- Faible plaquage au sol.
- Forte autorité de rotation en l'air.
- Atterrissages tolérants.
- Excellente capacité à enchaîner les figures.

Ton système possède déjà :

```ts
hugPull: 35,
leapPull: 16,
```

Ces valeurs permettent de retenir le véhicule près du sol à haute vitesse et de donner davantage de poids aux sauts.

Pour le Hopper, je réduirais fortement ces deux paramètres.

Le moindre relief doit devenir une occasion de décoller.

### Sandshark — Le prédateur du désert

Il faut absolument le différencier du Dune Hopper.

| | Sandshark | Dune Hopper |
|---|---|---|
| Objectif | Traverser les dunes rapidement | Décoller sur les dunes |
| Suspension | Absorbante | Rebondissante |
| Plaquage au sol | Fort | Faible |
| Adhérence sur sable | Excellente | Bonne |
| Rotation aérienne | Standard | Très forte |
| Vitesse | Très élevée | Moyenne |
| Atterrissage | Stable | Acrobatie |

Le Sandshark avale les bosses. Le Hopper les exploite.

### Land Cruiser — Le franchisseur

Je lui donnerais une véritable spécialité de conduite hors-piste.

- Couple important à très faible vitesse.
- Faible perte de vitesse dans le sable.
- Bonne capacité de montée.
- Excellente motricité dans la boue.
- Suspension longue et maîtrisée.
- Faible vitesse de pointe.
- Résistance au retournement.

C'est aussi un véhicule qui pourrait donner envie d'explorer davantage tes formations rocheuses.

### Fiat Multipla — Le sleeper

Je jouerais sur les attentes du joueur.

Tout le monde s'attend à une voiture ridicule et relativement mauvaise.

Elle aurait en réalité :

- Une excellente tenue de route.
- Une stabilité remarquable.
- Une accélération surprenante.
- Un freinage exceptionnel.
- Une direction très facile à prendre en main.
- Un boost beaucoup trop puissant pour son apparence.

La blague fonctionne encore mieux si le jeu ne l'explique jamais.

### Chariot élévateur — Le roi des demi-tours

J'ai remarqué ce commentaire dans ton code :

```ts
const REAR_STEER: Car = 'forklift';
// drawn only: it still drives like the others
```

Tu as déjà simulé visuellement les roues arrière directrices, mais la physique continue de diriger les roues avant.

Je lui donnerais réellement une direction arrière.

- Rayon de braquage extrêmement court.
- Arrière qui chasse en tournant.
- Accélération forte au démarrage.
- Très mauvaise stabilité à haute vitesse, compensée par une réduction progressive du braquage.
- Grande efficacité pour déplacer des objets.

Et surtout, je rendrais les fourches fonctionnelles à terme.

Pouvoir soulever des caisses, retourner des épaves ou projeter des objets apporterait une nouvelle manière de jouer.

### Manitou — L'arme de destruction massive

- Masse considérable.
- Très forte poussée à faible vitesse.
- Direction lente.
- Grande inertie.
- Freinage qui demande de l'anticipation.
- Faible perte de vitesse en traversant des installations destructibles.

À terme, tu pourrais même rendre le bras télescopique contrôlable.

Je vois très bien le joueur traverser un village abandonné avec sa nacelle déployée horizontalement.

### Combi VW — Les vacances

- Accélération paresseuse.
- Direction douce.
- Roulis important.
- Suspensions confortables.
- Bonne capacité à conserver son élan.
- Carrosserie qui oscille dans les changements de direction.

Le véhicule parfait pour se balader tranquillement en écoutant la radio.

### Podracer — La vitesse pure

Ton Podracer possède déjà plusieurs exceptions spécifiques.

Je pousserais son comportement vers :

- Quasiment aucune différence d'adhérence entre les surfaces.
- Faible résistance au sable.
- Forte accélération à haute vitesse.
- Direction progressive.
- Grande inertie latérale.
- Léger flottement permanent.
- Inclinaison dans les virages.

Il devrait demander d'anticiper ses trajectoires beaucoup plus tôt que les autres véhicules.

---

## 5. Les 10 paramètres qui différencieront vraiment la conduite

Je ne commencerais pas par simuler des boîtes de vitesses, des différentiels ou des courbes moteur réalistes.

Voici les leviers les plus importants dans ton architecture actuelle.

| Paramètre | Sensation produite | Importance |
|---|---|---|
| Accélération à basse vitesse | Nervosité | Très élevée |
| Réactivité de direction | Agilité | Très élevée |
| Accélération latérale maximale | Capacité à tourner | Très élevée |
| Adhérence selon la surface | Spécialisation | Très élevée |
| Suspension et amortissement | Sensation de terrain | Très élevée |
| Propension au drift | Caractère sportif | Très élevée |
| Plaquage au sol | Comportement sur les bosses | Très élevée |
| Masse et inertie | Sensation de poids et collisions | Élevée |
| Freinage | Anticipation | Élevée |
| Vitesse maximale | Sensation de puissance | Élevée |

La vitesse maximale est probablement le paramètre le plus évident à modifier, mais pas celui qui donnera le plus de personnalité.

Une 205 GTI à 100 km/h et un Combi VW à 100 km/h doivent déjà procurer deux expériences complètement différentes.

## 6. Architecture technique que je recommande

Je sortirais tous les paramètres spécifiques des véhicules de `vehicle.ts`.

Ce fichier représente déjà plus de 1 200 lignes et concentre énormément de responsabilités.

Je créerais cette organisation progressivement.

| Fichier | Responsabilité |
|---|---|
| `vehicle.ts` | Construction et orchestration physique |
| `vehicle-tuning.ts` | Configuration de référence |
| `vehicle-profiles.ts` | Caractéristiques individuelles |
| `vehicle-presets.ts` | Familles de comportements |
| `handling.ts` | Modes Libre et Assisté existants |
| `body-lean.ts` | Mouvements visuels de carrosserie |
| `cars.ts` | Noms et informations de présentation |

Je conserverais initialement les méthodes `drive()`, `boost()`, `hug()` et `holdSlide()` dans `Vehicle` pour limiter les risques de régression.

### 6.1. Un profil de conduite par véhicule

Je structurerais les propriétés ainsi.

```ts
interface VehicleProfile {
  mass: number;

  engine: {
    acceleration: number;
    topSpeed: number;
    powerCurve: number;
    reverse: number;
    brake: number;
  };

  drivetrain: {
    frontShare: number;
    rearSteering: boolean;
  };

  steering: {
    maxAngle: number;
    responsiveness: number;
    centering: number;
    cornering: number;
    assist: number;
  };

  suspension: {
    rest: number;
    travel: number;
    stiffness: number;
    compression: number;
    relaxation: number;
  };

  grip: {
    asphalt: number;
    sand: number;
    mud: number;
    rear: number;
    sandDrag: number;
  };

  drift: {
    angle: number;
    maxAngle: number;
    entry: number;
    recovery: number;
    assist: number;
  };

  air: {
    groundHug: number;
    leapPull: number;
    rotation: number;
    landingRecovery: number;
  };

  boost: {
    push: number;
    kick: number;
    topSpeed: number;
    megaSpeed: number;
  };

  visuals: {
    roll: number;
    pitch: number;
    bounce: number;
  };
}
```

### 6.2. Des familles de comportement

Je créerais environ huit archétypes.

| Famille | Véhicules |
|---|---|
| `allrounder` | Raptor |
| `offroad` | Land Cruiser, Sandshark |
| `road` | 308, Multipla, DeLorean |
| `sport` | 205 GTI, SV650, Batmobile |
| `classic` | Impala, 2CV, Combi VW |
| `stunt` | Dune Hopper, Tuk-tuk, vélo |
| `heavy` | Chariot élévateur, Manitou |
| `hover` | Podracer |

Chaque véhicule hériterait d'un archétype puis définirait ses spécificités.

```ts
export const PROFILES = {
  ranger: createProfile(ALLROUNDER),

  citroen: createProfile(CLASSIC, {
    mass: 950,

    suspension: {
      stiffness: 15,
      travel: 0.55,
      compression: 1.6,
      relaxation: 2.1,
    },

    visuals: {
      roll: 1.8,
      pitch: 1.7,
      bounce: 1.5,
    },
  }),

  impala: createProfile(CLASSIC, {
    mass: 1900,

    drivetrain: {
      frontShare: 0.1,
    },

    drift: {
      angle: 40 * DEG,
      maxAngle: 65 * DEG,
    },
  }),
  // ...
} satisfies Record<Car, VehicleProfile>;
```

`createProfile()` effectuerait une fusion typée des propriétés imbriquées.

Le profil final serait résolu une seule fois à la création du véhicule.

```ts
this.profile = PROFILES[car];
```

Aucun calcul supplémentaire de configuration à chaque image.

---

## 7. Attention aux pièges physiques de ton code actuel

Il y a plusieurs détails importants à prendre en compte avant de commencer.

### 7.1. Ne pas modifier naïvement la masse

Avec ton système actuel, tu appliques une force moteur par roue.

```ts
engineForce: 6600
```

Avec quatre roues et une masse de 2 200 kg, cela correspond théoriquement à :

\[
a = \frac{4 \times 6600}{2200} = 12\ m/s^2
\]

Si tu passes la 2CV à 600 kg en conservant la même force de référence, tu obtiens théoriquement :

\[
a = \frac{4 \times 6600}{600} = 44\ m/s^2
\]

Avant même d'appliquer les multiplicateurs, les limites d'adhérence et les résistances.

Je recommande de définir une accélération cible dans chaque profil et d'en déduire la force moteur.

```ts
const totalForce =
  profile.mass * profile.engine.acceleration;
```

Puis de la répartir entre les roues.

```ts
const share = FRONT[i]
  ? profile.drivetrain.frontShare
  : 1 - profile.drivetrain.frontShare;

const force = totalForce * share / 2;
```

Cela permet de régler indépendamment :

- La violence des collisions liée à la masse.
- L'accélération.
- La transmission.

Pour les deux-roues et le tuk-tuk, il faudra tenir compte de tes roues physiques virtuelles et vérifier la répartition des contacts.

Je contrôlerais également les impulsions de freinage, les collisions avec les débris et la stabilité des suspensions après modification des masses.

### 7.2. Ton calcul de suspension est actuellement global

Tu as cette constante dans `vehicle.ts` :

```ts
const SAG =
  GRAVITY / (4 * TUNING.suspensionStiffness);
```

Elle correspond à l'affaissement de la suspension au repos selon ton modèle actuel.

Si tu individualises la rigidité des suspensions, il faudra recalculer cette valeur pour chaque véhicule et vérifier l'ensemble des usages de `SAG`.

Sinon certains véhicules risquent de flotter visuellement ou de s'enfoncer au repos.

### 7.3. Séparer le comportement visuel du comportement physique

Tu as déjà un fichier [body-lean.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/body-lean.ts), ce qui est une très bonne chose.

Actuellement il utilise notamment un roulis maximal commun de 6,5°.

Je personnaliserais fortement ces mouvements.

| Véhicule | Roulis visuel maximal proposé |
|---|---:|
| Batmobile | 2° |
| 205 GTI | 4° |
| Peugeot 308 | 5° |
| Raptor | 6,5° |
| Land Cruiser | 8° |
| Impala | 9° |
| Multipla | 10° |
| Combi VW | 12° |
| Tuk-tuk | 15° |
| 2CV | 18° |

Ce sont des amplitudes visuelles à tester.

Tu peux ainsi donner à la 2CV une allure complètement improbable sans nécessairement relever son centre de masse physique au point de la rendre injouable.

C'est une technique particulièrement adaptée à ta philosophie arcade.

### 7.4. Conserver tes deux modes de conduite

Tu disposes déjà de :

```ts
type Handling = 'default' | 'free';
```

Je conserverais cette distinction indépendamment des caractéristiques individuelles.

```mermaid
flowchart TD
    A["Réglages physiques de référence"]
    A --> B["Archétype du véhicule"]
    B --> C["Caractéristiques individuelles"]
    C --> D{"Mode de conduite"}
    D --> E["Assisté"]
    D --> F["Libre"]
    E --> G["Comportement final"]
    F --> G
```

Une Impala reste une spécialiste du drift en mode assisté.

Une 2CV reste rebondissante.

Le mode assisté intervient principalement sur la capacité à se retourner, à partir en tête-à-queue et à récupérer le contrôle.

C'est important pour ton public moins habitué aux jeux vidéo.

### 7.5. Attention au changement de véhicule à la volée

Dans [takeOver()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/vehicle.ts#L1118-L1134), tu conserves les vélocités linéaires et angulaires du précédent véhicule ainsi que son état de boost.

C'est excellent pour la continuité du jeu.

Je conserverais même la possibilité de passer d'un Podracer lancé à 500 km/h à une 2CV.

En revanche, je prévoirais :

- Une décélération progressive vers la vitesse normale du nouveau véhicule.
- Une limite temporaire des rotations angulaires excessives.
- Une adaptation à la hauteur du nouveau châssis.
- Une vérification des intersections avec le terrain et les objets.
- Une courte stabilisation si le véhicule est au sol.

Le changement lui-même peut devenir une source de situations hilarantes.

## 8. Je créerais un véritable banc d'essai physique

Tu as déjà `tools/ride.mjs`, mais dans [ride.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/ride.ts#L174-L188), le benchmark impose notamment la vélocité du châssis pour tester le streaming.

Il ne convient donc pas pour comparer réellement les performances mécaniques des véhicules.

Je créerais un outil distinct.

```bash
node tools/test-vehicles.mjs
```

Avec une carte de test fixe et des commandes reproductibles.

| Test | Indicateur |
|---|---|
| Départ arrêté | Temps au 50 et 100 km/h |
| Ligne droite | Vitesse stabilisée |
| Boost | Vitesse et temps d'accélération |
| Freinage | Distance de 100 à 0 km/h |
| Virage constant | Rayon à 50 et 100 km/h |
| Slalom | Réactivité et stabilité |
| Piste ensablée | Perte de vitesse |
| Montée | Capacité de franchissement |
| Tremplin | Distance et durée du saut |
| Réception | Temps de stabilisation |
| Drift | Angle moyen et vitesse conservée |
| Collision | Capacité à déplacer une pile de caisses |
| Retournement | Temps de récupération |

Pour les engins lents, le test retournerait simplement les seuils effectivement atteints.

Tu pourrais générer automatiquement une capture comparative de chaque véhicule sur le même parcours.

C'est également une excellente manière de vérifier que tes réglages créent de vraies différences perceptibles et que deux profils ne finissent pas accidentellement par se ressembler.

## 9. Faire ressentir ces différences dès le menu

Tu as déjà ton carrousel de véhicules avec tes 18 modèles.

J'ajouterais une petite fiche dynamique inspirée des jeux de course arcade, avec cinq caractéristiques maximum.

#### FORD RANGER RAPTOR

*Le couteau suisse du désert.*

| Caractéristique | Note indicative |
|---|---:|
| Vitesse | 7/10 |
| Accélération | 7/10 |
| Maniabilité | 7/10 |
| Tout-terrain | 9/10 |
| Cascades | 6/10 |

**Spécialité** · Polyvalence

#### CITROËN 2CV CHARLESTON

*Quatre roues, un moteur et aucune certitude.*

| Caractéristique | Note indicative |
|---|---:|
| Vitesse | 3/10 |
| Accélération | 4/10 |
| Maniabilité | 6/10 |
| Tout-terrain | 7/10 |
| Cascades | 9/10 |

**Spécialité** · Suspension expérimentale

#### FIAT MULTIPLA

*Elle a d'autres qualités.*

| Caractéristique | Note indicative |
|---|---:|
| Vitesse | 6/10 |
| Accélération | 8/10 |
| Maniabilité | 9/10 |
| Tout-terrain | 5/10 |
| Cascades | 6/10 |

**Spécialité** · Contre toute attente

Je calculerais autant que possible les notes à partir des résultats de ton banc d'essai.

---

## 10. Les choses que je ne développerais pas

Pour JPL, je laisserais de côté :

- Une simulation complète des boîtes de vitesses.
- Les températures moteur.
- L'usure des pneus.
- La consommation de carburant obligatoire.
- Une simulation approfondie de différentiel.
- Les courbes de pneumatiques Pacejka.
- Les réglages de suspension accessibles au joueur.
- Les pénalités mécaniques après un accident.
- Les véhicules à débloquer progressivement.

Cela risquerait de détourner ton temps de développement du plaisir immédiat de conduite.

## 11. Mon ordre de développement recommandé

| Priorité | Chantier | Impact |
|---|---|---|
| P0 | Extraire les profils individuels sans changer le comportement actuel | Architecture |
| P0 | Créer le banc d'essai physique | Validation |
| P1 | Individualiser accélération, direction et freinage | Très élevé |
| P1 | Individualiser les boosts | Très élevé |
| P1 | Individualiser les suspensions et le roulis visuel | Très élevé |
| P1 | Individualiser adhérence et résistance au sable | Très élevé |
| P2 | Masses et transmissions individuelles | Élevé |
| P2 | Drift et contrôle aérien personnalisés | Élevé |
| P2 | Présenter les caractéristiques dans le garage | Élevé |
| P3 | Capacités mécaniques spéciales | Très élevé, plus complexe |

Je commencerais avec seulement **six véhicules témoins** :

- Le Raptor pour conserver une référence.
- La 2CV pour les suspensions.
- La 205 GTI pour l'agilité.
- L'Impala pour le drift.
- Le Dune Hopper pour les sauts.
- Le Manitou pour la masse et la destruction.

Une fois ces six comportements réellement distincts et amusants, je déclinerais les autres profils.

---

**Mon critère pour juger la réussite de cette refonte serait un test à l'aveugle.**

Tu masques le modèle du véhicule, tu coupes le son et tu utilises la même caméra pour tous.

Après dix secondes de conduite, un joueur habitué à JPL devrait pouvoir reconnaître s'il conduit la 2CV, le Raptor, l'Impala ou le Dune Hopper simplement à la manière dont le véhicule réagit.

À ce moment-là, tu auras véritablement 18 véhicules dans ton jeu.
