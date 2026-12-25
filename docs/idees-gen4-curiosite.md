# Idée : gen=4, la mise à jour de la curiosité

État : **fait, `gen=4` est le monde proposé par défaut depuis le 25/12/2026.** L'analyse ci-dessous date du 24/12/2026 et ses numéros
de ligne valent pour le commit `fffef36`. Détail par lot dans `plan-reste-des-idees.md`, description dans le README (« La curiosité »).

Repris en plus simple : pas de modes d'affichage ni de lieux secrets à part (section 6 et 7), trois virées au lieu de huit (section 8),
pas de carte de chaleur des déplacements (section 12). Laissées de côté : les villes, qui ont leur fiche (`idees-villes.md`) et
demanderaient une nouvelle version du générateur.

Mesuré par `tools/test-exploration.mjs` sur 40 mondes, 14 km de route chacun :

| Vu du conducteur | gen 3 | gen 4 |
|---|---:|---:|
| Débuts de partie différents | 1 | 8 |
| Lieux et formes différents rencontrés | 34 | 73 |
| Temps médian entre deux curiosités, à 90 km/h | 34 s | 32 s |
| Où il y a quelque chose à faire au volant | 4 % | 23 % |
| Découverts après avoir été cachés par le relief | 21 % | 25 % |
| Deux fois de suite la même chose | 1 % | 1 % |

En une phrase : le générateur sait très bien *où* poser les choses, il lui manque de décider *ce que le joueur voit, imagine,
découvre et fait* en arrivant.

## Relecture du code

Les constats principaux ont été vérifiés et sont exacts : la boussole montre 6 lieux jusqu'à 2 500 m alors qu'on voit à 1 200 m
par défaut ; une destination à 10–14 km est toujours tirée, avec `Math.random()` ; la première halte est toujours à 940 m du
premier carrefour, soit 428 m du départ ; un lieu « caché » (`hidden`) devient un lieu ordinaire une fois construit.

À garder en tête avant de commencer :

- **Masquer les lieux touche une demande récente.** La boussole a été refaite exprès pour montrer les vrais lieux « à la
  Skyrim ». Skyrim montre une icône sans nom tant que le lieu n'est pas découvert : un compromis possible.
- **Les quatre fichiers `idees-*` se recoupent** avec cette analyse : objectifs et Convoyage (`idees-objectifs.md`), villes
  (`idees-villes.md`), histoire (`idees-dernier-livreur.md`), installations de Gilbert (`idees-caisses-gilbert.md`).
- **Les liens partagés doivent garder leur monde** : tout ce qui change le terrain ou les lieux va dans `gen=4`. Le HUD, les
  missions et la mémoire des découvertes peuvent se faire avant, sans nouvelle version.
- **Performances** : lire les règles du projet (`.claude/skills/performance`) avant les monuments visibles de loin et les tests
  de visibilité.

Le texte d'origine suit, sans modification (titres descendus d'un niveau).

---

J'ai parcouru le code de ton dépôt GitHub, notamment `worldgen.ts`, `network.ts`, `network-atlas.ts`, `themes.ts`, `features.ts`, `places.ts`, `geography.ts`, `mission.ts` et les systèmes de navigation.

**Je revois assez fortement mon diagnostic précédent.** Ton générateur est beaucoup plus avancé que ce que tes captures pouvaient laisser penser. Plusieurs des systèmes que je te recommandais existent déjà, parfois sous une forme plus sophistiquée que celle que je proposais.

Je ne referais certainement pas l'architecture générale.

En revanche, je vois une évolution majeure possible pour JPL : intégrer une véritable couche de **level design procédural** au-dessus de ta génération géographique.

Mon analyse repose sur la lecture du code de la branche par défaut. Je n'ai pas exécuté le jeu ni mesuré les différentes seeds.

## 1. Ce que tu as déjà et que je conserverais

| Système | Implémentation actuelle | Mon avis |
|---|---|---|
| Monde infini déterministe | Chunks de 128 m, seed, workers | Excellent |
| Diversité géographique | Six déserts dans le même monde | Excellent |
| Régions naturelles | Régions de 3 km, ensembles de 5 à 10 km | Excellent |
| Relief | Cinq cartes de bruit indépendantes et courbes de transfert | Excellent |
| Réseau routier | Delaunay, graphe de Gabriel, recherche de chemins | Très solide |
| Adaptation des routes au terrain | Pentes, viaducs, tunnels, déblais | Très solide |
| Cohérence des installations | Districts thématiques d'environ 8 km | Très bonne base |
| Placement des bâtiments | Candidats évalués selon le relief et l'accessibilité | Très bonne base |
| Monuments naturels | Volcans, monolithes, cirques, grandes formations | Déjà présent |
| Géométrie exceptionnelle | Arches et champignons rocheux en 3D | Déjà présent |
| Sites composés | Une vingtaine de types d'installations | Déjà présent |
| Découverte progressive | Partiellement prise en compte | À développer |
| Mise en scène des trajets | Peu explicite | Prioritaire |
| Surprise et mystère | Limités par les informations du HUD | Prioritaire |
| Validation du plaisir d'exploration | Tests principalement techniques | À développer |

Tu as déjà réalisé une grande partie du travail nécessaire.

Les fichiers particulièrement intéressants sont :

- [worldgen.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/worldgen.ts) — génération générale du relief.
- [network.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network.ts) — organisation topologique du réseau.
- [network-atlas.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network-atlas.ts) — construction et implantation des routes et lieux.
- [themes.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/themes.ts) — cohérence géographique et thématique.
- [features.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/features.ts) — grandes formations naturelles.

La question que je poserais désormais au générateur est la suivante.

> Qu'est-ce que le joueur va voir en arrivant ici, qu'est-ce qu'il va avoir envie de faire et qu'est-ce qu'il va découvrir en le faisant ?

Actuellement, ton code répond déjà très bien à la question de savoir si quelque chose peut physiquement être placé à un endroit.

## 2. Ton principal problème est probablement le départ

En lisant ton code, j'ai compris pourquoi tes captures de départ ont toujours un air de famille, même lorsque le paysage change complètement.

### 2.1. Tu cherches délibérément un terrain relativement plat

Dans [worldgen.ts — seekStart()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/worldgen.ts#L378-L408), tu testes jusqu'à 900 positions candidates.

C'est une excellente approche.

Tu évalues notamment :

- La composition du sol.
- Les différences de hauteur sur l'axe de la route.
- Les reliefs environnants.
- La présence des caractéristiques propres au désert.

Puis tu sélectionnes le meilleur candidat avec cette formule :

```ts
const score = sight * 0.5 - cut;
```

Tu cherches donc déjà une composition visuelle intéressante.

Cependant, tu pénalises les différences de hauteur devant le véhicule, avec des échantillons allant jusqu'à 1 000 mètres.

```ts
[0, 180]
[0, 330]
[0, 640]
[0, 1000]
```

Et tu privilégies les reliefs situés sur les côtés.

**Tu favorises mécaniquement une route dégagée devant le joueur, encadrée de reliefs latéraux.**

C'est exactement ce qu'on retrouve sur ta capture de l'Outback.

### 2.2. Le réseau impose ensuite une structure de départ très similaire

Dans [network.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network.ts#L191-L192), les deux premiers carrefours sont volontairement alignés.

Dans [network-atlas.ts — plan()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network-atlas.ts#L150-L156), tu imposes ensuite :

```ts
return {
  stop: wanted && { link, d: 940 },
  place: big && {
    link,
    d: 1200 + this.rollOf(n, 19) * 240
  }
};
```

Comme l'origine du premier carrefour est décalée de 512 mètres, cela donne approximativement :

| Élément | Position longitudinale depuis le départ |
|---|---:|
| Départ | 0 m |
| Première halte | 428 m |
| Accès au lieu principal | 688 à 928 m |
| Carrefours initiaux | Axe prédéfini |

La distance réelle au bâtiment dépend ensuite de son implantation latérale.

Dans ta capture, on voit justement un relais routier à **430 m**.

Ce n'est donc pas une coïncidence.

Ta seed change le contenu du départ, mais sa structure reste fortement contrainte.

### 2.3. Ce que je ferais à la place

Je conserverais absolument une zone de départ facile, stable et accessible pour les personnes âgées.

En revanche, j'introduirais plusieurs **configurations de départ**.

| Configuration | Probabilité proposée | Expérience |
|---|---:|---|
| Route de carte postale | 20 % | Ton départ actuel |
| Sommet d'une crête | 15 % | Immense panorama en contrebas |
| Sortie de canyon | 15 % | Ouverture spectaculaire sur une plaine |
| Route vers une arche | 10 % | Invitation naturelle à passer dessous |
| Descente de montagne | 10 % | Prise de vitesse immédiate |
| Bord d'une ville abandonnée | 10 % | Exploration et destruction |
| Route partiellement ensevelie | 10 % | Transition entre bitume et dunes |
| Départ insolite | 10 % | Situation exceptionnelle ou humoristique |

Toutes conserveraient les premiers mètres dégagés.

```ts
type StartScenario =
  | 'openRoad'
  | 'ridge'
  | 'canyonExit'
  | 'arch'
  | 'downhill'
  | 'ghostTown'
  | 'buriedRoad'
  | 'unusual';
```

Puis `seekStart()` utiliserait une fonction d'évaluation différente selon le scénario sélectionné.

```ts
const score =
  safetyScore
  + biomeIdentityScore
  + compositionScore
  + scenarioScore
  + discoveryScore;
```

Avec des contraintes de sécurité éliminatoires avant l'évaluation.

Le départ idéal pour une descente de montagne devrait récompenser une différence d'altitude progressive. Celui d'une sortie de canyon devrait récompenser un espace initialement fermé suivi d'une ouverture.

Je limiterais les changements au départ et à son premier tronçon, en conservant le fonctionnement général du réseau.

## 3. Le potentiel inexploité de tes triangles de Delaunay

C'est probablement ma découverte préférée dans ton code.

Tu disposes déjà d'une structure géométrique extrêmement intéressante pour appliquer certains principes de Nintendo.

Dans `network.ts`, tes carrefours forment une triangulation de Delaunay.

Dans [worldgen.ts — shapeIn()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/worldgen.ts#L152-L162), tu exploites déjà les espaces entre trois carrefours pour installer de grandes formations.

Dans [network-atlas.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network-atlas.ts), tu utilises également certains triangles pour créer des boucles et leurs lieux cachés.

Attention, les triangles de Nintendo désignent des formes de relief qui structurent la vision et le déplacement. Une triangulation de Delaunay répond à un autre problème géométrique.

Mais tes triangles constituent d'excellents espaces pour organiser intentionnellement ces expériences.

### Ce que j'ajouterais

Chaque triangle suffisamment grand pourrait recevoir une fonction de game design.

| Fonction | Contenu possible |
|---|---|
| `landmark` | Monument naturel dominant |
| `secret` | Installation dissimulée |
| `playground` | Terrain de cascades |
| `vista` | Panorama remarquable |
| `destruction` | Zone riche en objets physiques |
| `shortcut` | Raccourci hors-piste |
| `story` | Scène environnementale |
| `wilderness` | Zone volontairement sauvage |
| `empty` | Espace de respiration |

Aujourd'hui, tu as déjà une partie de cette logique avec les formations et les boucles.

J'en ferais une abstraction explicite.

```ts
interface TriangleExperience {
  role: ExperienceRole;

  attraction: number;
  mystery: number;

  primaryApproach: number;
  secondaryApproach?: number;

  feature?: FeatureKind;
  place?: Kind;

  reveal?: RevealRule;
}
```

Le terrain contenu entre trois routes devient une opportunité de gameplay.

#### Exemple

Entre trois carrefours, le générateur peut choisir de créer :

- Une mesa centrale.
- Une piste qui grimpe sur son flanc.
- Une installation radar au sommet.
- Une épave au pied de la falaise.
- Un chemin permettant d'atteindre le sommet depuis l'autre côté.

Le radar sert de destination visuelle.

La mesa fournit le défi.

La piste donne une solution accessible.

La falaise offre une possibilité de cascade.

L'ensemble raconte une expérience cohérente.

## 4. Tes thèmes sont une excellente idée, mais ils pourraient raconter beaucoup plus

Dans [themes.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/themes.ts), tu as déjà cinq thèmes.

| Thème | Contenu actuel |
|---|---|
| `industry` | Industrie, dépôts, usines, éoliennes |
| `dry` | Bateaux, oasis, fossiles, installations hydrauliques |
| `military` | Bases, silos, aérodromes, radars |
| `ghost` | Ruines, casses, camps |
| `open` | Épaves, éoliennes, grands espaces |

Tu as même écrit dans le commentaire initial l'intention de faire raconter une histoire aux districts voisins.

C'est exactement la bonne direction.

Cependant, dans `programmeOf()`, le thème fait principalement varier les probabilités de sélection.

```ts
const place =
  !origin && roll(2) < rule.empty
    ? null
    : draw(rule.places, roll(3));
```

Deux districts industriels voisins vont produire des installations compatibles, mais sans nécessairement établir une relation précise entre elles.

### Je passerais de la cohérence thématique à la cohérence fonctionnelle

#### Région industrielle

```mermaid
flowchart TD
    A["Champ pétrolier"]
    A --> B["Oléoduc"]
    B --> C["Raffinerie"]
    C --> D["Dépôt de carburant"]
    D --> E["Gare de fret"]
    D --> F["Station-service"]
    E --> G["Train accidenté"]
```

#### Région asséchée

```mermaid
flowchart TD
    A["Ancien barrage"]
    A --> B["Rivière asséchée"]
    B --> C["Ancien port"]
    C --> D["Bateaux échoués"]
    B --> E["Village abandonné"]
    E --> F["Ancien château d'eau"]
```

#### Région militaire

```mermaid
flowchart TD
    A["Poste de contrôle"]
    A --> B["Base militaire"]
    B --> C["Station radar"]
    B --> D["Aérodrome"]
    D --> E["Cimetière d'avions"]
    E --> F["Épave isolée"]
```

Tu possèdes déjà beaucoup des objets nécessaires dans `places.ts` et `kit.ts`.

L'idée serait de créer un plan à l'échelle de chaque groupe thématique existant, avec quelques relations facultatives.

```ts
interface ThemePlan {
  theme: Theme;

  anchor: PlannedSite;
  satellites: PlannedSite[];

  relations: {
    from: string;
    to: string;
    type:
      | 'road'
      | 'pipeline'
      | 'powerline'
      | 'trail'
      | 'riverbed'
      | 'sightline';
  }[];
}
```

Je ne chercherais pas à imposer toutes les relations. Une liaison impossible à réaliser proprement devrait pouvoir être abandonnée.

Le joueur pourrait instinctivement suivre un oléoduc en se demandant où il mène.

C'est une forme de quête environnementale qui ne nécessite aucun texte.

## 5. Ton placement des bâtiments est déjà prêt pour du vrai level design

Dans [network-atlas.ts — hub()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network-atlas.ts#L519-L571), tu testes jusqu'à 40 emplacements pour obtenir au maximum six candidats valides.

Tu vérifies notamment :

- La place disponible.
- Les routes voisines.
- Les lignes ferroviaires et autres infrastructures.
- Les formations rocheuses.
- Les accès.
- La pente.
- La différence d'altitude.

Puis tu évalues les candidats avec cette formule :

```ts
const score =
  rough * 0.55
  + Math.abs(ground - junction.y) * 0.38
  + roll(240 + k) * 11
  + (
    low
      ? ground * 0.5
      : big === 'radar'
        ? -ground * 0.66
        : 0
  );
```

Tu favorises déjà les points bas pour les oasis et les bateaux, ainsi que les points hauts pour les radars.

**C'est précisément ici que j'introduirais les principes de BOTW et Elden Ring.**

Je donnerais à chaque type de bâtiment sa propre stratégie de composition.

| Installation | Emplacement recherché | Visibilité recherchée |
|---|---|---|
| Radar | Sommet ou promontoire | Très longue |
| Usine | Plaine industrielle | Cheminées visibles avant le bâtiment |
| Oasis | Cuvette | Apparition tardive |
| Avion écrasé | Derrière une crête | Quelques débris visibles avant |
| Ruines | Bord d'une vallée | Silhouette dépassant du relief |
| Base militaire | Plateau isolé | Clôtures et radar visibles |
| Maraya | Vallée rocheuse | Révélation brutale |
| Bateaux échoués | Ancien bassin | Mâts visibles au loin |
| Silo | Terrain plat et isolé | Très faible |

#### Nouvelle fonction d'évaluation

Je conserverais les contraintes géométriques actuelles et j'ajouterais un second classement.

```ts
const placementCost =
  terrainCost
  + accessCost
  + visibilityCost
  + revealCost
  + framingCost
  + repetitionCost;
```

Avec par exemple :

```ts
interface CompositionRule {
  revealDistance: [number, number];

  preferredElevation:
    | 'high'
    | 'low'
    | 'neutral';

  visibility:
    | 'dominant'
    | 'partial'
    | 'hidden';

  preferredApproach:
    | 'frontal'
    | 'lateral'
    | 'behindRidge';

  minimumScreenAngle: number;
}
```

Le meilleur emplacement d'un silo et celui d'un radar répondent à des objectifs presque opposés.

#### Attention aux performances

Je ne lancerais pas des centaines de tests de visibilité complets pour chaque candidat.

Je procéderais en trois étapes :

1. Filtrage géométrique actuel.
2. Classement approximatif des six candidats.
3. Analyse visuelle plus précise des deux meilleurs, si le site le justifie.

Et surtout, depuis `hub()`, il faudrait éviter d'interroger un terrain final qui redemande lui-même à l'atlas de construire les installations. Tu risques une dépendance circulaire dans ton architecture.

Il faut travailler sur le relief naturel disponible avant les modifications locales, ou sur des données de terrain déjà calculées et indépendantes du site en cours de placement.

## 6. Tu as des lieux cachés qui ne sont pas réellement cachés

C'est un point très intéressant de ton architecture.

Dans [themes.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/themes.ts#L75-L104), tu disposes explicitement d'une propriété :

```ts
hidden: Kind;
```

Et dans [network-atlas.ts — drive()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/network-atlas.ts#L407-L412), tu places une installation à l'intérieur de certaines boucles.

Cependant, une fois créée, cette installation redevient un `Site` standard.

```ts
const site = {
  kind,
  x: p.x,
  y: p.y,
  z: p.z,
  radius,
  yaw,
  seed: Math.floor(roll(sites.length) * 1e7)
};
```

Elle ne conserve pas d'information indiquant qu'il s'agit d'une découverte secrète.

Elle peut donc rejoindre les systèmes génériques de navigation si son type est éligible.

Je modifierais cette structure.

```ts
interface Site {
  // Propriétés existantes

  discovery: {
    mode:
      | 'public'
      | 'landmark'
      | 'hinted'
      | 'hidden'
      | 'secret';

    revealRadius: number;
    discoveryRadius: number;
  };
}
```

| Mode | Comportement |
|---|---|
| `public` | Station, relais routier, visible normalement |
| `landmark` | Monument identifiable à distance |
| `hinted` | Présence suggérée sans révéler sa nature |
| `hidden` | Apparaît après une approche suffisante |
| `secret` | Apparaît uniquement après découverte effective |

Les propriétés de découverte seraient définies par installation et par contexte.

Une station-service peut être publique dans une région industrielle et secrète lorsqu'elle est ensevelie au fond d'un canyon.

## 7. Le HUD révèle actuellement le monde avant que le joueur puisse le voir

C'est pour moi le changement au meilleur rapport impact/temps de développement.

Dans [surroundings.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/surroundings.ts), tu as :

```ts
const REACH = 2500;
const MOST = 6;
const EVERY = 0.5;
```

Ton HUD peut donc indiquer six lieux situés jusqu'à 2,5 km.

Or la distance de vue par défaut de ton jeu est de 1 200 mètres.

| Système | Distance |
|---|---:|
| Distance de vue minimale | 600 m |
| Distance de vue par défaut | 1 200 m |
| Distance de vue maximale | 2 000 m |
| Détection de la boussole | 2 500 m |
| Destination automatique | 10 000 à 14 000 m |

**Le HUD peut révéler un bâtiment plus d'un kilomètre avant même que le moteur graphique puisse l'afficher.**

À 150 km/h, cela représente environ 31 secondes d'avance avec les réglages par défaut.

Et `hud.ts` transmet directement le type du bâtiment à la boussole.

Le joueur sait donc ce qu'il va découvrir avant d'avoir eu l'occasion de se demander ce qui se trouve là-bas.

### Ce que je proposerais

#### Mode Exploration — Par défaut

- Boussole avec les points cardinaux.
- Soleil.
- Point de départ.
- Destination volontairement sélectionnée.
- Lieux déjà découverts à proximité.
- Quelques installations publiques.
- Aucun marqueur sur les secrets.

#### Mode Guidé — Accessibilité

- Fonctionnement proche de ton système actuel.
- Icônes plus visibles.
- Distances.
- Aide à l'orientation.
- Destination automatique facultative.

#### Mode Immersion

- Aucun marqueur de lieu.
- Aucun objectif automatique.
- Carte accessible manuellement.
- Compteur de vitesse et aide uniquement.

Tu pourrais rendre ces trois configurations accessibles dans les paramètres existants.

## 8. Je remettrais également en question le système de mission

Dans [mission.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/mission.ts), tu imposes toujours une destination.

```ts
const NEAREST = 10_000;
const FARTHEST = 14_000;
const TRIES = 10;
```

La destination est tirée dans une direction aléatoire, puis choisie parmi les lieux compatibles avec cette distance.

Le principal critère est donc la distance à vol d'oiseau.

Cela ne tient pas compte :

- Du paysage traversé.
- De la diversité des routes.
- Des destinations précédentes.
- Du nombre de découvertes potentielles.
- Du caractère exceptionnel du lieu.
- Du véhicule actuellement utilisé.

Et contrairement à la géographie déterministe, le tirage utilise `Math.random()`.

### Je créerais des road trips facultatifs

Un joueur pourrait toujours conduire librement.

Mais lorsqu'il veut une destination, le jeu pourrait lui proposer un trajet ayant une intention.

| Road trip | Principe |
|---|---|
| La grande traversée | Relier deux déserts |
| La route des géants | Passer près de grandes formations |
| Hors des sentiers battus | Favoriser les pistes |
| Les vestiges | Explorer plusieurs installations abandonnées |
| Plein gaz | Favoriser les longues nationales |
| La route du vertige | Traverser montagnes et viaducs |
| Le dernier plein | Retrouver une station isolée |
| Destination inconnue | Guider vers une surprise sans la révéler |

Je commencerais simplement avec trois catégories.

- Balade.
- Vitesse.
- Exploration.

Le réseau routier existant fournit déjà une bonne partie des informations nécessaires.

Il faudrait cependant distinguer la distance routière du déplacement à vol d'oiseau et réaliser les recherches de trajets coûteuses dans un Worker.

## 9. Tes sites composés pourraient devenir de véritables terrains de jeu

J'ai également regardé [places.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/places.ts).

Tu as déjà un catalogue conséquent.

Prenons ton avion écrasé.

```ts
case 'crash': {
  put('wreck_wing', -22, -58, 2.3, ...);
  put('wreck_tail', 8, -30, 0.5, ...);
  put('wreck_middle', 4, 8, -0.35, ...);
  put('wreck_nose', 18, 42, 0.7, ...);
}
```

La disposition principale des morceaux est prédéfinie.

Je développerais une série de variantes fonctionnelles pour chaque lieu important.

#### Exemple de variantes pour `crash`

| Variante | Particularité |
|---|---|
| `impact` | Ton implantation existante |
| `ridge` | Fuselage cassé sur une crête |
| `jump` | Aile formant un tremplin |
| `buried` | Avion presque entièrement sous le sable |
| `road` | Épave traversant une ancienne chaussée |
| `cliff` | Nez de l'avion suspendu dans le vide |
| `trail` | Débris dispersés sur plusieurs centaines de mètres |
| `recovery` | Chantier improvisé de récupération |

Pour les variantes de cascade, il faudrait évidemment prévoir des surfaces de collision roulables indépendantes des modèles visuels.

Tu peux appliquer cette approche à ton catalogue entier.

#### Chaque lieu devrait offrir un verbe

| Lieu | Action naturelle du joueur |
|---|---|
| Casse automobile | Écraser |
| Aérodrome | Accélérer |
| Carrière | Descendre et remonter |
| Radar | Grimper |
| Ruines | Slalomer |
| Avion écrasé | Sauter |
| Barrage | Traverser |
| Lac de sel | Battre son record de vitesse |
| Parc éolien | Zigzaguer |
| Maraya | Observer son reflet et drifter |
| Dépôt | Détruire |
| Pipeline | Suivre |
| Canyon | Franchir |

C'est particulièrement important dans JPL, puisque ton gameplay fondamental repose sur le plaisir de conduire.

Un lieu intéressant visuellement devient beaucoup plus mémorable lorsqu'il permet de faire quelque chose d'amusant.

## 10. Exploiter davantage ta génération de grandes formations

Dans [features.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/features.ts), tu as actuellement :

```ts
export type FeatureKind =
  | 'monolith'
  | 'volcano'
  | 'cinder'
  | 'cirque'
  | 'gates';
```

Et dans `landmarks.ts`, tu crées également tes arches et champignons rocheux par fonction de densité 3D.

C'est déjà une excellente base.

Je compléterais principalement les formations qui changent la manière de conduire.

| Nouvelle formation | Intérêt |
|---|---|
| `meteorCrater` | Descente circulaire et remontée |
| `splitMesa` | Passage étroit entre deux falaises |
| `naturalRamp` | Saut naturel monumental |
| `serpentinePass` | Route de montagne en lacets |
| `dryWaterfall` | Rupture brutale de niveau |
| `horseshoeBend` | Canyon en fer à cheval |
| `saltBasin` | Grande cuvette de vitesse |
| `stoneForest` | Slalom naturel |
| `knifeRidge` | Conduite en équilibre sur une crête |
| `amphitheatre` | Arène naturelle pour cascades |

Je donnerais également une importance géographique aux formations.

```ts
type LandmarkScale =
  | 'local'
  | 'district'
  | 'regional'
  | 'iconic';
```

Les plus grandes seraient beaucoup plus rares.

#### Pour résoudre la limite des 1 200 mètres de vue

Je créerais une couche de rendu indépendante pour les silhouettes de très grands monuments.

| Distance | Représentation envisagée |
|---|---|
| 0–1,2 km | Terrain réel |
| 1,2–3 km | Mesh fortement simplifié |
| 3–6 km | Silhouette très basse résolution |
| Au-delà | Disparition atmosphérique progressive |

Avec une passe de rendu lointaine adaptée, un traitement cohérent du brouillard et une gestion des occultations pour éviter qu'un volcan apparaisse à travers une montagne.

Cela permettrait de retrouver une partie de l'effet Arbre-Monde d'Elden Ring sans multiplier la distance de génération de tous tes chunks.

## 11. L'architecture que je mettrais en place pour une gen=4

Tu as déjà eu la bonne idée de versionner tes générateurs.

- `gen=1` — ancien monde monodésert.
- `gen=2` — six déserts et routes en quadrillage.
- `gen=3` — réseau routier actuel.

Je conserverais ce fonctionnement.

### Nouvelle architecture

```mermaid
flowchart TD
    A["Seed et version"]
    A --> B["BiomeMap et Geography"]
    B --> C["Network existant"]
    B --> D["Relief naturel"]
    C --> E["Plan des expériences régionales"]
    D --> E
    E --> F["Themes et programmes enrichis"]
    E --> G["Rôles des triangles"]
    F --> H["NetworkAtlas"]
    G --> H
    H --> I["Évaluation des approches et de la visibilité"]
    I --> J["Sites et variantes"]
    J --> K["Chunks, collisions et rendu"]
    J --> L["Découvertes et navigation"]
```

Je conserverais les modules actuels et ajouterais quelques responsabilités limitées.

| Nouveau fichier proposé | Responsabilité |
|---|---|
| `src/experience.ts` | Rôle des zones et des triangles |
| `src/start-scenarios.ts` | Composition des départs |
| `src/composition.ts` | Évaluation visuelle des emplacements |
| `src/visibility.ts` | Tests simplifiés de lignes de vue |
| `src/discovery.ts` | État des découvertes du joueur |
| `src/place-variants.ts` | Variantes des installations |
| `src/journeys.ts` | Sélection facultative de road trips |
| `tools/test-exploration.mjs` | Mesure de la diversité générée |

Je ne créerais surtout pas un immense graphe global contenant tous les points d'intérêt du monde.

Ton monde est infini, et ton code repose actuellement sur une propriété précieuse : un district peut être interrogé indépendamment, dans n'importe quel ordre.

Les plans d'expérience doivent rester locaux, déterministes, calculables depuis leurs coordonnées et un voisinage borné.

## 12. Comment mesurer la qualité du game design

Tu disposes déjà d'une véritable infrastructure de tests.

- `test-network.mjs`
- `test-sites.mjs`
- `test-maps.mjs`
- `test-roads.mjs`
- `test-mission.mjs`
- `map-deserts.mjs`
- `ride.mjs`
- `measure.mjs`

Je compléterais cela par un outil qui analyse le monde du point de vue du conducteur.

### `tools/test-exploration.mjs`

Sur 100 seeds, avec plusieurs trajets par seed :

- Échantillonnage de la route tous les 50 mètres.
- Positionnement d'une caméra virtuelle.
- Calcul des points d'intérêt potentiellement visibles.
- Détection des apparitions et disparitions.
- Mesure des distances de découverte.
- Identification des séquences répétitives.
- Détection des longues portions sans variation significative.
- Mesure des opportunités de quitter la route.
- Comparaison entre les six déserts.

#### Exemple de rapport que j'aimerais obtenir

*Valeurs fictives servant à illustrer le format.*

| Indicateur | Gen 3 | Gen 4 |
|---|---:|---:|
| Diversité des structures de départ | 1 | 8 |
| Sites révélés par le HUD avant leur visibilité | 87 % | 15 % |
| Découvertes après occultation naturelle | 12 % | 46 % |
| Temps médian entre deux curiosités | 51 s | 29 s |
| Sites proposant une interaction de conduite | 28 % | 68 % |
| Répétitions consécutives du même lieu | 18 % | 5 % |
| Temps CPU de génération supplémentaire | — | +6 % |

Ces chiffres ne doivent pas devenir des objectifs aveugles. Ils servent à comparer les versions et à repérer les seeds problématiques.

Je compléterais cet outil par une carte de chaleur des véritables déplacements des joueurs, enregistrée localement.

## 13. Mes priorités de développement

Après avoir lu ton code, voici l'ordre dans lequel je travaillerais.

| Priorité | Chantier | Impact | Complexité | Risque de performance |
|---|---|---|---|---|
| P0 | Masquer les lieux non découverts | Très élevé | Faible | Très faible |
| P0 | Rendre la mission automatique facultative | Élevé | Faible | Très faible |
| P0 | Diversifier les scénarios de départ | Très élevé | Moyenne | Faible à modéré |
| P1 | Variantes ludiques des sites existants | Très élevé | Moyenne | Faible à modéré |
| P1 | Composition visuelle dans `hub()` | Très élevé | Moyenne | Modéré |
| P1 | Rôles de gameplay des triangles | Très élevé | Moyenne | Modéré |
| P1 | Tests de diversité et d'exploration | Élevé | Moyenne | Aucun en jeu |
| P2 | Relations fonctionnelles entre installations | Élevé | Élevée | Modéré |
| P2 | Monuments visibles à grande distance | Élevé | Élevée | À profiler |
| P2 | Road trips procéduraux | Élevé | Élevée | Faible avec Worker |

Les changements du HUD, des missions et de la mémorisation des découvertes peuvent être développés indépendamment d'une nouvelle version du générateur. Je réserverais `gen=4` aux changements qui modifient effectivement le monde produit par une seed.

---

## Mon verdict

Ton générateur actuel possède déjà les fondations d'un très bon monde ouvert procédural.

Ce qui me semble manquer aujourd'hui, c'est la maîtrise de quatre choses :

- **La composition** — ce que le joueur voit depuis une position donnée.
- **L'anticipation** — ce qu'il imagine trouver en apercevant quelque chose.
- **La révélation** — ce qu'il découvre réellement en s'approchant.
- **L'interaction** — ce qu'il peut faire une fois arrivé.

Et tu as un avantage considérable avec JPL par rapport à Zelda ou Elden Ring. Tu peux récompenser l'exploration sans inventaire, sans équipement, sans monnaie, sans arbre de compétences et sans système de progression.

Une route magnifique, un saut de 200 mètres, un bâtiment improbable, une vallée cachée ou une installation complètement absurde de Gilbert peuvent constituer des récompenses à part entière.

**Je ferais de la gen=4 la mise à jour de la curiosité.** Je privilégierais la transformation de tes installations et reliefs existants en expériences mémorables avant d'investir dans une nouvelle grosse fournée d'assets.
