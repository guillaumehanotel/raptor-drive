# Refonte graphique du désert : références et plan

Analyse extérieure du jeu, collée telle quelle le 25/12/2026 · Rien de ce qu’elle propose n’est encore codé ni décidé.
Va avec [l’univers végétal autour de Pete](idees-univers.md) et [les créatures générées](idees-creatures.md).

---

Je pense qu'il faut envisager cette refonte comme **la création du langage visuel de ton jeu**, avant même de retravailler les véhicules, les bâtiments et les personnages secondaires.

J'ai approfondi les recherches autour de plusieurs projets Three.js, dont certains publiés en 2026, et j'ai découvert des choses particulièrement intéressantes. Il existe notamment un projet publié le **9 décembre 2026**, spécialisé dans le rendu procédural des déserts, qui correspond presque exactement à une partie de tes besoins.

J'ai également repris tes fichiers `ground.ts`, `worldgen.ts`, `sky.ts`, `skyline.ts`, `daylight.ts`, `terrain.ts` et `survey.ts` pour distinguer ce qu'il faudrait réellement développer de ce que tu possèdes déjà.

Ma conclusion est que tu as déjà des fondations techniques beaucoup plus solides que je ne le pensais initialement. Il y a cependant un potentiel considérable dans la lumière, la composition des paysages, les matériaux et la manière dont le désert semble vivre.

Je partirais sur une refonte en plusieurs phases, avec un objectif artistique très précis.

> Chaque paysage doit pouvoir devenir une illustration du jeu simplement en mettant la partie en pause et en masquant le HUD.

---

# 1. Les nouvelles références techniques que j'ai trouvées

## 1.1. Directed Desert — La découverte la plus pertinente

**Publié le 9 décembre 2026.**

- [Démonstration interactive](https://directedgames.com/packages/directed-desert/)
- [Dépôt GitHub](https://github.com/directed-games/directed-desert)
- [Article technique du développeur](https://directedgames.com/blog/directed-desert/)

C'est probablement le projet que je demanderais à Claude d'étudier en premier avec Strada.

Il utilise Three.js et WebGPU pour générer une mer de dunes en simulant les phénomènes de transport du sable par le vent.

Il possède notamment :

- Une simulation physique de formation des dunes.
- Des dunes asymétriques.
- Des ombres de relief sur plusieurs kilomètres.
- Des rides de sable à plusieurs échelles.
- Des grains de sable scintillants.
- Du sable soufflé au sommet des dunes.
- Des empreintes de pas.
- Des rafales de sable au ras du sol.
- Des sols argileux craquelés.
- De la végétation procédurale.
- Une gestion atmosphérique et météorologique.

La simulation initiale des dunes est calculée puis mise en cache. L'auteur annonce une préparation d'environ 15 à 20 secondes, selon sa configuration. [Directed Games](https://directedgames.com/blog/directed-desert-webgpu-dunes-threejs-terrain/?utm_source=chatgpt.com)

### Ce que j'ai trouvé dans son code

J'ai examiné directement deux fichiers particulièrement intéressants :

- [dunes-three.js](https://github.com/directed-games/directed-desert/blob/main/three/dunes-three.js) — environ 89 Ko.
- [dune-wind.js](https://github.com/directed-games/directed-desert/blob/main/three/dune-wind.js) — environ 29 Ko.

L'auteur sépare plusieurs caractéristiques du terrain dans une texture de données RGBA.

| Canal | Information |
|---|---|
| R | Profondeur ou exposition du terrain sous-jacent |
| G | Intensité des détails secondaires |
| B | Présence d'une face d'avalanche |
| A | Présence de rides de sable |

Cela permet au shader de connaître immédiatement les caractéristiques locales du terrain sans recalculer toute sa géologie pour chaque pixel.

Il détecte également les véritables crêtes des dunes sur le CPU, par morceaux de terrain mis en cache, pour y placer les panaches de sable.

C'est particulièrement intelligent.

### Ce que je récupérerais pour Raptor Drive

- La détection des crêtes.
- Les masques de propriétés géologiques.
- Les panaches de sable.
- Les scintillements microscopiques.
- Les différentes faces des dunes.
- Les transitions sable/argile.
- Les effets de vent au sol.

Je conserverais ton générateur de monde actuel dans un premier temps.

Directed Desert nécessite WebGPU pour son rendu, ce qui pose problème sur ta configuration Intel UHD 620 sous Linux. Il faudra adapter ses principes à ton pipeline WebGL/GLSL.

---

## 1.2. The Desert Dunes — Comprendre la géométrie des dunes

**Publié le 19 juin 2026.**

[Article technique — Sculpting an endless dune sea with two half-cosines](https://www.threenames.dev/posts/desert-dunes)

Ce projet travaille également sur la génération d'un désert procédural sous WebGPU.

Son auteur part d'un constat simple : le bruit de Perlin produit facilement des collines, mais la silhouette d'une dune est particulière.

Une dune possède généralement :

- Une longue pente douce exposée au vent.
- Une crête identifiable.
- Une face beaucoup plus abrupte sous le vent.
- Des motifs secondaires dépendant du transport du sable.

Le projet utilise notamment des profils asymétriques et une simulation de formation des rides. [threenames](https://www.threenames.dev/posts/desert-dunes?utm_source=chatgpt.com)

### Point intéressant concernant ton projet

Tu as déjà une partie importante de cette logique.

Dans ton [worldgen.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/worldgen.ts), on retrouve :

```ts
export const WIND = { x: 0.414, z: 0.91 };
```

Ainsi qu'une fonction `duneProfile()` et plusieurs tailles de dunes superposées.

Tu utilises déjà :

- Un vent dominant.
- Des pentes asymétriques.
- Des dunes géantes.
- Des corridors entre les dunes.
- Des variations géographiques.

Je ne commencerais donc pas par refaire toute ta génération de relief.

**Je chercherais à rendre beaucoup plus visibles les caractéristiques que ton générateur calcule déjà.**

---

## 1.3. Bruno Simon — Portfolio 2025

- [Expérience interactive](https://bruno-simon.com/)
- [GitHub — folio-2025](https://github.com/brunosimon/folio-2025)
- [Système de cycle journalier](https://github.com/brunosimon/folio-2025/blob/main/sources/Game/Cycles/DayCycles.js)
- [Système de brouillard](https://github.com/brunosimon/folio-2025/blob/main/sources/Game/Fog.js)

C'est probablement l'une de mes références préférées pour ta nouvelle direction artistique.

Le projet possède un monde stylisé dans lequel on se déplace en voiture, avec des systèmes de météo, de lumière et de matériaux personnalisés.

Ce qui m'intéresse particulièrement est sa manière de piloter artistiquement l'éclairage.

Dans son code, chaque moment de la journée possède des paramètres explicites :

- Couleur de la lumière.
- Intensité lumineuse.
- Couleur des ombres.
- Deux couleurs de brouillard.
- Distance de début et de fin de brouillard.
- Paramètres d'effets complémentaires.

Les ombres peuvent devenir franchement violettes et le brouillard rose ou bleuté.

Il assume une interprétation artistique de la lumière.

C'est exactement ce que je voudrais développer pour ton désert, avec une palette plus poussiéreuse et plus mature.

---

## 1.4. Procedural Rock & Cliff Lab

- [Démonstration interactive](https://maxliebscher.github.io/threejs-procedural-rocks-cliffs/)
- [GitHub](https://github.com/maxliebscher/threejs-procedural-rocks-cliffs)

Un projet consacré à la génération de formations rocheuses dans Three.js.

Il permet de générer des masses rocheuses cohérentes avec le terrain à partir d'une empreinte, d'un champ géologique déterministe et d'un matériau triplanaire.

Il possède également des mécanismes de vérification de la géométrie produite. [GitHub](https://github.com/maxliebscher/threejs-procedural-rocks-cliffs?utm_source=chatgpt.com)

### Pourquoi cela t'intéresse

Les formations rocheuses constitueront une grande partie de l'identité de ton western.

Tu peux avoir le plus beau sable du monde, si tes falaises ressemblent à des montagnes de bruit procédural recouvertes d'une texture marron, le résultat restera générique.

Je m'inspirerais de ce projet pour produire :

- Des mesas.
- Des arches naturelles.
- Des aiguilles rocheuses.
- Des falaises fracturées.
- Des blocs détachés.
- Des canyons étroits.
- Des formations rocheuses monumentales.

Avec une approche plus stylisée que celle d'un simulateur géologique réaliste.

---

## 1.5. False Earth — La végétation et le mouvement

**Publié le 21 avril 2026.**

[Making of — False Earth sur Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)

Le développeur explique comment il a progressivement déplacé certains calculs vers le GPU.

Il utilise notamment :

- L'instanciation.
- Des animations précalculées dans des textures.
- Des variations déterministes de géométrie.
- Des données compressées.
- Des déformations de végétation suivant la hauteur.
- Plusieurs fréquences de mouvement pour simuler le vent.

Une tige conserve sa base relativement stable tandis que son extrémité réagit davantage au vent. [Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/?utm_source=chatgpt.com)

Cela pourra te servir pour l'herbe sèche, les buissons, les agaves et les ramifications du Chiendent.

Et tu disposes déjà d'une technologie similaire pour les animations de tes foules lointaines.

---

## 1.6. Susurrus — La direction artistique avant le réalisme

**Publié le 24 avril 2026.**

[Making of — Susurrus sur Codrops](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/)

Ce projet Three.js/WebGL cherche à donner l'impression d'évoluer dans une peinture à l'aquarelle.

Son identité visuelle repose notamment sur un traitement de type Kuwahara, développé très tôt dans la production, avant même que les modèles 3D soient terminés. [Codrops](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/?utm_source=chatgpt.com)

Je ne reprendrais pas directement ce filtre pour Raptor Drive. Il peut être coûteux et provoquer des problèmes de stabilité temporelle en conduite rapide.

En revanche, j'aime énormément sa philosophie.

**Définir l'image finale recherchée avant de fabriquer tous les éléments du monde.**

C'est exactement le bon moment pour toi de faire ce travail, puisque tu considères désormais tes véhicules et tes décors comme provisoires.

---

## 1.7. PMNDRS Sky — Atmosphère et profondeur

- [GitHub — pmndrs/sky](https://github.com/pmndrs/sky)
- [Exemples interactifs](https://sky.docs.pmnd.rs/examples/)

Cette bibliothèque propose une simulation atmosphérique pour Three.js inspirée des travaux de Sébastien Hillaire sur les systèmes de ciel d'Unreal Engine.

Elle dispose notamment de :

- Diffusion atmosphérique précalculée.
- Perspective aérienne.
- Brouillard dépendant de l'altitude.
- Rayons lumineux.
- Ciel nocturne.
- Étoiles.
- Profils artistiques de ciel.

Elle prévoit également une solution économique de brouillard exponentiel coloré par le ciel précalculé, avec une seule lecture de texture par pixel et sans recalcul permanent de la table atmosphérique. [GitHub](https://github.com/pmndrs/sky?utm_source=chatgpt.com)

C'est particulièrement pertinent pour les paysages gigantesques que tu souhaites créer.

Encore une fois, il s'agit d'une référence WebGPU dont je reprendrais les principes compatibles avec WebGL.

---

# 2. La synthèse des références que je conserverais

| Projet | Ce que je voudrais en retirer | Priorité |
|---|---|---|
| [Strada](https://github.com/Leonxlnx/Strada) | Architecture de rendu, reconstruction, ombres, colorimétrie | P0 |
| [Directed Desert](https://github.com/directed-games/directed-desert) | Sable, crêtes, vent, scintillements | P0 |
| [Bruno Simon](https://github.com/brunosimon/folio-2025) | Direction artistique, cycle jour/nuit, ombres colorées | P0 |
| [Desert Dunes](https://www.threenames.dev/posts/desert-dunes) | Morphologie des dunes et motifs éoliens | P1 |
| [Rock & Cliff Lab](https://github.com/maxliebscher/threejs-procedural-rocks-cliffs) | Géologie, rochers et falaises | P1 |
| [PMNDRS Sky](https://github.com/pmndrs/sky) | Perspective atmosphérique et ciel | P1 |
| [False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/) | Animation environnementale et instanciation | P1 |
| [Susurrus](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/) | Cohérence esthétique et rendu non photoréaliste | P2 |
| [Three Stylized](https://github.com/Steve245270533/three-stylized) | Végétation procédurale et éclairage stylisé | P2 |
| [Three Geospatial](https://github.com/takram-design-engineering/three-geospatial) | Diffusion atmosphérique avancée | Recherche |

Je prendrais cependant ces projets comme des références techniques indépendantes. Leurs performances ne sont pas directement comparables à celles d'un monde ouvert jouable à 300 km/h sur ton UHD 620.

---

# 3. Définir notre véritable direction artistique

## Un western post-apocalyptique solaire, poussiéreux et légèrement surréaliste

Je pense qu'il faut maintenant donner une identité très précise à ton environnement.

J'imagine un désert gigantesque, chaud, coloré, parfois accueillant, parfois profondément inquiétant.

Il doit être possible de ressentir simultanément :

- La chaleur.
- La solitude.
- La liberté.
- Le passage du temps.
- La disparition d'une civilisation.
- Une certaine beauté mélancolique.
- Une présence végétale qui reprend progressivement possession du monde.

### Mes références artistiques

| Référence | Ce que je retiendrais |
|---|---|
| **Rango** | Matières poussiéreuses, western absurde, imperfections |
| **Journey** | Immensité, dunes lumineuses, simplicité des silhouettes |
| **Firewatch** | Construction des paysages par plans colorés |
| **The Long Dark** | Simplification picturale des surfaces |
| **Zelda Breath of the Wild** | Atmosphère, lisibilité, mouvement du monde |
| **Sable** | Architecture désertique et silhouettes graphiques |
| **Red Dead Redemption 2** | Composition naturelle du paysage et lumière rasante |
| **Clair Obscur** | Moments d'émerveillement, gigantisme et étrangeté |
| **Mad Max** | Géographie post-apocalyptique et tempêtes monumentales |

Je ne veux ni un monde entièrement low-poly, ni des textures photoréalistes récupérées sur Internet qui jurent avec Pete.

Je viserais un rendu **semi-stylisé, organique et cinématographique**, avec des matériaux suffisamment riches pour rester intéressants lorsqu'on descend du véhicule.

## Les règles artistiques

### 1. Des formes simples à grande distance

Une montagne doit pouvoir être identifiée par sa silhouette.

Les grandes masses du paysage doivent rester lisibles même avec une résolution interne réduite.

### 2. Des détails riches à proximité

Quand Pete descend de son véhicule, le sol doit devenir intéressant à observer.

- Petites fissures.
- Rides de sable.
- Graviers.
- Racines.
- Écailles d'argile.
- Traces du vent.
- Empreintes.
- Débris végétaux.

### 3. Des couleurs volontairement choisies

Éviter de laisser les textures et le moteur physique d'éclairage déterminer seuls l'apparence finale.

### 4. Des imperfections maîtrisées

Pas de formes parfaitement régulières, mais pas de bruit procédural omniprésent non plus.

### 5. Une hiérarchie visuelle

Le joueur doit toujours comprendre ce qui constitue :

- Le premier plan.
- Le terrain praticable.
- Le paysage intermédiaire.
- Les grandes destinations.
- L'horizon.

---

# 4. Première refonte — La lumière et les couleurs

C'est par là que je commencerais.

Avant les textures. Avant les rochers. Avant les nouveaux modèles.

## Une palette directrice

Voici une première proposition de palette pour le désert emblématique du jeu, à tester dans le moteur.

| Élément | Couleur indicative | Code |
|---|---|---|
| Sable directement éclairé | Crème dorée | `#F4CF91` |
| Sable intermédiaire | Ocre chaud | `#DEA063` |
| Sable ombragé | Terre cuite désaturée | `#A96950` |
| Roche éclairée | Rouge canyon | `#BA6040` |
| Roche ombragée | Prune minérale | `#654552` |
| Ombre profonde | Indigo poussiéreux | `#393950` |
| Ciel au zénith | Bleu turquoise désaturé | `#42839A` |
| Ciel à l'horizon | Ivoire lumineux | `#F8DBAD` |
| Poussière | Pêche dorée | `#EAA66D` |
| Végétation sèche | Olive | `#898349` |
| Végétation vivante | Vert sauge | `#66955C` |
| Chiendent | Vert maladif | `#A2B94F` |

L'objectif est d'avoir un équilibre entre les teintes chaudes du sol et les couleurs froides du ciel et des ombres.

Cela permettra aussi à Pete de ressortir naturellement grâce à sa silhouette verte.

## Un éclairage à plusieurs composantes

Je voudrais distinguer dans tes shaders :

1. La lumière directe du soleil.
2. La lumière diffuse du ciel.
3. La lumière chaude réfléchie par le sable.
4. L'occlusion locale.
5. Les reflets spéculaires.
6. La diffusion atmosphérique.

```mermaid
flowchart TD
    A["Soleil"] --> D["Éclairage de la surface"]
    B["Ciel"] --> D
    C["Lumière réfléchie par le sol"] --> D
    E["Occlusion locale"] --> D
    D --> F["Atmosphère et distance"]
    F --> G["Colorimétrie artistique"]
    G --> H["Image finale"]
```

Tu possèdes déjà une partie de ces mécanismes dans `daylight.ts` et `sky.ts`, notamment les profils horaires et une intensité de lumière indirecte.

Je développerais davantage leur indépendance artistique.

### La lumière réfléchie par le sable

Dans un désert, le sol constitue un immense réflecteur.

Le dessous du Raptor, du chapeau de Pete ou d'une arche rocheuse devrait récupérer une partie de cette lumière chaude.

Une approximation économique peut utiliser :

- L'orientation des normales.
- La couleur du biome.
- La hauteur au-dessus du sol.
- La luminosité solaire.
- L'occlusion locale.

Cela pourrait améliorer considérablement l'intégration de tous tes futurs assets, sans nécessiter de véritable simulation de rebonds lumineux.

---

# 5. Deuxième refonte — Un ciel qui devient un personnage

Dans un désert, le ciel peut occuper la moitié de l'image.

Il mérite presque autant de travail que le terrain.

Je voudrais abandonner visuellement l'impression d'un simple dégradé atmosphérique avec des nuages procéduraux répartis uniformément.

## Plusieurs familles de nuages

| Famille | Rôle visuel |
|---|---|
| Cirrus | Longues traînées effilées très hautes |
| Cumulus | Grosses formes sculptées et lumineuses |
| Nuages de chaleur | Petites masses lointaines |
| Nuages d'orage | Structures monumentales sombres |
| Voile de poussière | Brouillage progressif de l'horizon |
| Mur de sable | Événement météorologique visible à très grande distance |

Je ne partirais pas sur un raymarching volumétrique complet à pleine résolution.

Je testerais une solution hybride :

- Formes principales précalculées.
- Plusieurs couches de textures.
- Transmission de lumière approximée.
- Éclairage des contours.
- Déformation lente.
- Nuages volumétriques localisés uniquement pour les événements exceptionnels.
- Ombres projetées sur le désert.

## Le détail que je veux absolument

**Les ombres des nuages doivent parcourir les dunes.**

Tu possèdes déjà un masque de nuages utilisé par ton éclairage. Je renforcerais cet effet en garantissant une correspondance visuelle entre la position du nuage et sa projection au sol.

Imagine une immense dune orange dont la moitié passe progressivement dans une ombre bleutée.

Puis le Raptor traverse cette zone.

Puis Pete entre dans la lumière.

Ce genre de mouvement donne énormément de vie au paysage sans nécessiter de nouveaux objets.

## Une nuit véritablement travaillée

La nuit doit devenir une raison d'explorer.

Je développerais :

- Une Voie lactée stylisée.
- Des étoiles de luminosités différentes.
- Un scintillement extrêmement discret.
- Une lune texturée et identifiable.
- Des nuages éclairés par la lune.
- Un horizon légèrement lumineux.
- Une faible luminescence du sable.
- Quelques étoiles filantes rares.
- Des manifestations lumineuses du Chiendent.

Je conserverais suffisamment de lumière ambiante pour que la conduite reste agréable.

---

# 6. Troisième refonte — La perspective atmosphérique

C'est probablement l'un des leviers les plus importants pour donner une impression d'immensité.

Tu possèdes déjà un système de `skyline` capable de présenter les grands reliefs jusqu'à six kilomètres.

Je veux l'exploiter davantage artistiquement.

## Un paysage construit en plusieurs plans

| Distance indicative | Traitement recherché |
|---|---|
| 0–20 m | Détails fins, matières, ombres de contact |
| 20–100 m | Contrastes importants, formes lisibles |
| 100–400 m | Détails progressivement simplifiés |
| 400–1 200 m | Réduction du contraste et de la saturation |
| 1 200–3 000 m | Grandes masses colorées |
| 3 000–6 000 m | Silhouettes teintées par l'atmosphère |
| Au-delà | Horizon et ciel |

Je voudrais éviter un brouillard qui donne l'impression que le monde est simplement effacé à partir d'une certaine distance.

Une montagne éloignée doit progressivement adopter la couleur de l'air qui nous sépare d'elle.

Cette couleur doit dépendre :

- De l'heure.
- De la position du soleil.
- De la direction de la caméra.
- De l'altitude.
- Du biome.
- De la météo.
- De la densité de poussière.

### Le brouillard au ras du sol

Le désert contient souvent une couche de poussière concentrée à faible altitude.

Les sommets des montagnes devraient donc rester visibles au-dessus d'un voile poussiéreux.

Tu as déjà commencé ce travail dans [skyline.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/skyline.ts), avec `LAYER_OF_HAZE` et la gestion du relief dépassant de la brume.

Je le pousserais plus loin avec plusieurs profils artistiques et une continuité rigoureuse entre le terrain proche et les silhouettes lointaines.

---

# 7. Quatrième refonte — Le sable

C'est la matière principale de ton jeu.

Il faudrait presque le considérer comme un personnage à part entière.

## Le sable doit être magnifique à toutes les distances

Je distinguerais cinq niveaux de lecture.

| Échelle | Détail |
|---|---|
| Microscopique | Grain et scintillement |
| Centimétrique | Petites irrégularités |
| Décimétrique | Rides formées par le vent |
| Métrique | Accumulations et variations de densité |
| Kilométrique | Grandes masses, dunes et orientation |

Dans ton shader actuel, tu as déjà des rides de vent, du grain, des variations de couleur et des effets de lumière au soleil couchant.

Le travail consiste maintenant à rendre ces éléments beaucoup plus cohérents entre eux.

## A. Les rides de sable

Je voudrais des rides :

- Orientées selon le vent dominant.
- Déformées par la pente.
- Plus présentes sur certaines faces.
- Presque absentes des faces d'avalanche.
- Interrompues par les passages de véhicules.
- Progressivement effacées lorsque leur taille devient inférieure à un pixel.

À courte distance, elles doivent former une véritable matière.

À grande vitesse, elles ne doivent surtout pas scintiller comme une grille numérique.

## B. Les scintillements façon Journey

Une petite partie des grains de sable doit réfléchir ponctuellement le soleil.

Le résultat doit évoquer une poussière minérale légèrement brillante.

Contraintes :

- Les grains sont ancrés dans les coordonnées du terrain.
- Ils réagissent à l'angle entre la caméra et le soleil.
- Ils disparaissent dans les ombres.
- Leur intensité dépend de la matière.
- Leur fréquence diminue avec la distance.
- Leur énergie reste contrôlée.

C'est l'un des effets que je trouve les plus intéressants dans Directed Desert.

## C. Les différences entre les faces d'une dune

| Face exposée au vent | Face protégée |
|---|---|
| Rides marquées | Surface plus lisse |
| Sable compact | Sable meuble |
| Variations minérales | Coulées verticales |
| Pente progressive | Pente abrupte |
| Grain apparent | Accumulation plus homogène |

Ces informations pourraient être dérivées des normales, de la courbure du terrain et de la direction du vent dans le worker.

## D. Les traces

Tu possèdes déjà un système de traces de pneus.

J'étendrais progressivement cette technologie pour permettre :

- Les empreintes de Pete.
- Les traces de racines du Chiendent.
- Les glissades.
- Les réceptions de saut.
- Les traces de freinage.
- Les passages d'animaux.
- Les traces d'anciens véhicules.
- Les traces effacées par les rafales.

Un détail narratif que j'aime beaucoup serait de pouvoir découvrir des traces récentes de pneus avant de croiser le moindre autre véhicule dans le mode histoire.

C'est une manière de raconter quelque chose avec le terrain.

---

# 8. Cinquième refonte — Le vent, la poussière et la chaleur

C'est sur ce point que je pense que tu pourrais obtenir l'un des plus gros gains d'ambiance.

Le désert doit sembler vivant, même lorsque le joueur ne touche absolument à rien.

## Un système de vent partagé

Je créerais une source commune d'information environnementale.

```ts
interface WindField {
  direction: THREE.Vector2;
  speed: number;
  gust: number;
  turbulence: number;
  dustDensity: number;
  temperature: number;
}
```

Avec des variations spatiales et temporelles suffisamment lentes.

Ce système alimenterait :

```mermaid
flowchart TD
    W["Champ de vent"] --> A["Sable des crêtes"]
    W --> B["Poussière au sol"]
    W --> C["Végétation"]
    W --> D["Nuages"]
    W --> E["Poncho de Pete"]
    W --> F["Traînées des véhicules"]
    W --> G["Effets sonores"]
```

Je distinguerais le vent géologique dominant, responsable de la formation des dunes, du vent météorologique instantané.

Les dunes ne doivent évidemment pas changer d'orientation dès qu'une rafale arrive.

## Les effets que je développerais

### 1. Les plumes de sable sur les crêtes

Quand le vent franchit une dune, une petite quantité de sable est emportée au-dessus de son sommet.

Les panaches peuvent être rendus avec des géométries très simples, orientées selon le terrain et le vent, avec des shaders animés.

Éclairage particulièrement visible à contre-jour.

### 2. Les serpents de sable

Des filets étroits de poussière qui traversent occasionnellement la route ou glissent entre les dunes.

Ils donnent une impression de mouvement permanent.

### 3. Les rafales localisées

Une petite zone de sable est soulevée puis se dissipe quelques secondes plus tard.

### 4. Les mirages thermiques

Tu possèdes déjà une simulation de mirage dans le shader du sol. Je testerais également une légère distorsion de l'image au-dessus des surfaces chaudes, limitée aux régions concernées.

Surtout pas une déformation permanente de toute l'image.

### 5. Les tourbillons

Petits tourbillons de poussière capables de déplacer :

- Des feuilles sèches.
- Des papiers.
- Des brindilles.
- Des chardons.

Ils pourraient occasionnellement transporter une petite créature roulante du Chiendent.

---

# 9. Sixième refonte — La géologie du western

Je voudrais que tes montagnes deviennent des éléments identifiables du monde.

## Travailler les silhouettes avant les textures

Les grandes structures géologiques doivent avoir des caractéristiques distinctives.

| Formation | Identité visuelle |
|---|---|
| Mesa | Plateau massif au sommet plat |
| Butte | Bloc isolé dominant la plaine |
| Hoodoo | Fine colonne coiffée d'un rocher |
| Arche | Pont rocheux naturel |
| Canyon | Passage encaissé entre deux masses |
| Escarpement | Falaise continue sur plusieurs kilomètres |
| Badlands | Succession de formes érodées |
| Monument basaltique | Volumes angulaires sombres |

Certaines formations existent déjà partiellement dans ton générateur.

Je les rendrais beaucoup plus reconnaissables en contrôlant mieux leurs silhouettes et leur fréquence.

## La stratification

Dans `ground.ts`, tu as déjà un mécanisme de strates géologiques.

Je le développerais avec une véritable logique régionale.

Une même couche géologique doit pouvoir se prolonger sur plusieurs falaises séparées.

On doit avoir l'impression que ces structures appartenaient autrefois à un même plateau qui a été rongé par l'érosion.

Je voudrais notamment :

- Des couches plus résistantes qui dépassent.
- Des couches tendres légèrement creusées.
- Des bandes colorées irrégulières.
- Des coulées verticales d'oxydation.
- Des fissures suivant les fractures naturelles.
- Des accumulations de gravier aux pieds des falaises.
- Des sommets plus clairs et érodés.

Les détails microscopiques peuvent être simulés par shader.

Les changements de silhouette importants nécessitent de la géométrie.

## Une limite technique à assumer

Ton terrain principal repose sur une représentation en hauteur.

Cela signifie qu'à une position horizontale donnée, le terrain possède essentiellement une altitude.

Cette structure ne peut pas produire à elle seule une véritable arche, une cavité ou un surplomb.

Je conserverais donc :

- Le terrain en hauteur pour la majorité du désert.
- Des formations volumétriques indépendantes pour les structures remarquables.
- Des raccords visuels entre ces deux systèmes.
- Des colliders simplifiés adaptés aux formations traversables.

Je ne convertirais surtout pas l'intégralité du monde en terrain voxel ou en SDF volumétrique.

---

# 10. Les six déserts doivent devenir six identités artistiques

J'ai consulté la [carte comparative de tes six déserts](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/deserts-comparaison.png).

Leur géographie est déjà relativement différenciée.

Je voudrais désormais que le joueur puisse reconnaître immédiatement chaque région à travers une capture d'écran, même sans interface.

## Sahara — La mer dorée

**Émotion recherchée : liberté et contemplation.**

- Grandes dunes blondes.
- Sable crémeux presque lumineux.
- Ombres légèrement lavande.
- Ciel immense.
- Rares massifs rocheux sombres.
- Très peu de végétation.
- Crêtes balayées par le vent.
- Scintillements minéraux.

Ce serait le désert le plus épuré du jeu, celui qui se rapproche le plus de Journey.

## Mojave — Le western poussiéreux

**Émotion recherchée : aventure et solitude.**

- Sol beige et gris chaud.
- Graviers.
- Grandes plaines ouvertes.
- Chaînes montagneuses bleutées.
- Buissons secs.
- Chardons emportés par le vent.
- Cactus irréguliers.
- Mirages au-dessus des routes.

C'est ici que je placerais le début du mode histoire.

## Outback — La terre rouge

**Émotion recherchée : rudesse et chaleur.**

- Terre rouge saturée.
- Plaques d'argile sèche.
- Poussière orange.
- Ciel particulièrement bleu.
- Herbes jaunes.
- Falaises basses.
- Rochers ferrugineux.
- Arbres isolés aux formes tourmentées.

Ce serait une région particulièrement spectaculaire lorsque la poussière est soulevée par les véhicules.

## Atacama — Le désert extraterrestre

**Émotion recherchée : étrangeté et mystère.**

- Salars blancs.
- Reflets turquoise.
- Polygones de sel.
- Roches volcaniques noires.
- Lointaines montagnes violettes.
- Ciel très profond.
- Rares formations cristallines.
- Nuits particulièrement étoilées.

Je réserverais cette région à certaines manifestations inquiétantes du Chiendent.

## Namib — Les géants de sable

**Émotion recherchée : vertige et gigantisme.**

- Dunes rouges gigantesques.
- Crêtes très nettes.
- Ombres profondes.
- Bassins d'argile blanche.
- Troncs morts.
- Contrastes extrêmement marqués.
- Longs panaches de sable au sommet des dunes.

Ce serait la région idéale pour l'éjection et le vol en poncho.

## Arizona — La cathédrale du western

**Émotion recherchée : majesté et aventure.**

- Mesas rouges.
- Arches naturelles.
- Canyons.
- Roches stratifiées.
- Aiguilles monumentales.
- Ombres violettes.
- Lumière chaude et rasante.
- Grandes formations visibles à plusieurs kilomètres.

C'est la région que je choisirais pour les premières images promotionnelles de cette nouvelle direction artistique.

---

# 11. Le désert doit raconter l'histoire du Chiendent

Je pense que ce serait une erreur de considérer la refonte de l'environnement et celle des créatures comme deux sujets totalement indépendants.

Le Chiendent est une plante parasite qui a provoqué une catastrophe écologique.

Il doit être possible de constater sa présence avant même de rencontrer ses créatures.

## Je créerais quatre états de contamination

| Niveau | Apparence du terrain |
|---|---|
| 0 — Sain | Désert naturel |
| 1 — Présence | Petites racines, fissures inhabituelles, touffes desséchées |
| 2 — Colonisation | Réseaux racinaires, bulbes, teintes végétales maladives |
| 3 — Infestation | Terrain déformé, racines monumentales, spores, atmosphère particulière |

Cela permet de raconter beaucoup de choses sans dialogue.

Le joueur peut observer :

- Des racines traversant une route.
- Une fissure qui semble respirer.
- Des formes circulaires dans le sable.
- Des cactus entièrement desséchés autour d'une zone.
- De petites fleurs qui s'orientent vers Pete.
- Un réseau racinaire qui disparaît sous un bâtiment.

Et progressivement, il apprend à reconnaître les signes d'une colonie.

## Une signature visuelle particulièrement forte

Quand une zone est contaminée, les motifs naturels du désert changent.

Les ondulations du sable cessent progressivement de suivre le vent dominant.

Elles semblent converger vers un point central.

Comme si quelque chose respirait sous le sol.

C'est subtil, inquiétant et particulièrement cohérent avec ton lore.

Je prévoirais dès maintenant la possibilité technique d'intégrer ce type de masque environnemental, même si sa progression narrative arrive ultérieurement.

---

# 12. L'architecture graphique que je construirais

Je conserverais Three.js, WebGL, Rapier et ton architecture procédurale existante.

Je créerais progressivement une couche commune de rendu environnemental.

```mermaid
flowchart TD
    A["Génération du monde"] --> B["Données géologiques"]
    B --> C["Masques du terrain"]
    D["Heure et météo"] --> E["État environnemental"]
    F["Biome et contamination"] --> E
    C --> G["Matériaux du terrain"]
    E --> G
    E --> H["Ciel et atmosphère"]
    E --> I["Vent et particules"]
    E --> J["Éclairage des objets"]
    G --> K["Rendu principal"]
    H --> K
    I --> K
    J --> K
    K --> L["Reconstruction et traitement final"]
```

## Les composants à développer

| Composant | Responsabilité |
|---|---|
| `EnvironmentState` | Centraliser les données de l'environnement |
| `ArtDirection` | Définir les palettes et les ambiances |
| `Atmosphere` | Gérer la perspective aérienne |
| `WindField` | Partager un vent cohérent |
| `GroundMasks` | Produire les données géologiques |
| `SandMaterial` | Gérer les différentes propriétés du sable |
| `RockMaterial` | Gérer la géologie et les strates |
| `CloudLayers` | Gérer les différentes couches nuageuses |
| `CrestPlumes` | Produire le sable soufflé sur les crêtes |
| `ShadowCache` | Mettre en cache les ombres statiques pertinentes |
| `TemporalResolve` | Reconstruire progressivement l'image |
| `ColorGrading` | Donner sa cohérence colorimétrique au rendu |
| `RenderBudget` | Arbitrer les dépenses graphiques |

Ce sont des responsabilités indicatives. Je ne demanderais pas de créer treize nouvelles classes systématiquement si certaines peuvent naturellement s'intégrer à tes fichiers actuels.

---

# 13. Le point essentiel pour les performances

Il faut impérativement distinguer **les détails réellement nécessaires en temps réel de ceux qui peuvent être préparés à l'avance**.

| Fonctionnalité | Moment du calcul privilégié |
|---|---|
| Hauteur du terrain | Worker, génération des morceaux |
| Orientation des pentes | Worker |
| Courbure approximative | Worker |
| Identification des crêtes | Worker |
| Masques sable/roche/sel | Worker ou données existantes |
| Distribution des pigments | Génération ou textures précalculées |
| Géométrie des grands rochers | Hors ligne ou génération anticipée |
| Forme principale des nuages | Précalculée |
| Mouvement du vent | Shader |
| Scintillement du sable | Shader localisé |
| Déformation des herbes | Vertex shader |
| Ombres des grands reliefs | Données précalculées |
| Colorimétrie | Shader final |
| Reconstruction temporelle | GPU, à chaque image si activée |

## Les techniques que je ne lancerais pas immédiatement

| Technique | Pourquoi |
|---|---|
| Ray tracing | Incompatible avec ton objectif matériel |
| Nuages volumétriques plein écran | Budget GPU important |
| Simulation physique permanente des dunes | Peu utile pendant la conduite |
| Global illumination temps réel complète | Trop coûteuse |
| Textures 4K partout | Pression mémoire et bande passante |
| Tessellation généralisée | Coût et compatibilité |
| WebGPU obligatoire | Trop restrictif pour tes machines cibles |
| Terrain intégralement voxel | Refonte disproportionnée |
| Plusieurs filtres plein écran empilés | Très coûteux sur la bande passante graphique |
| Végétation individuelle physiquement simulée | Coût CPU inutile |

## La règle de conception pour ton UHD 620

Je chercherais prioritairement les effets qui améliorent toute l'image avec très peu de géométrie supplémentaire.

- Ombres colorées.
- Meilleure lumière indirecte.
- Profondeur atmosphérique.
- Transitions de matériaux.
- Détails précalculés.
- Silhouettes travaillées.
- Couleurs de sommets.
- Mouvement procédural.
- Occlusion locale.
- Direction artistique cohérente.

C'est probablement là que se trouve le meilleur rapport qualité/performance.

---

# 14. Créer un véritable laboratoire graphique

Avant de commencer les gros changements, je ferais créer une page accessible par :

`?environment-lab`

C'est pour moi une fonctionnalité indispensable à cette refonte.

Je veux que Claude puisse réaliser des comparaisons reproductibles et que tu puisses toi-même piloter la direction artistique.

## Les fonctionnalités du laboratoire

### Comparaison

- Avant/après.
- Écran partagé avec curseur horizontal.
- Résolution fixe ou adaptative.
- Changement instantané de version.
- Possibilité de masquer les véhicules.
- Possibilité de masquer les bâtiments.
- Possibilité de masquer les créatures.
- Capture sans HUD.

### Environnement

- Sélection du biome.
- Sélection de la graine.
- Téléportation vers une scène de référence.
- Heure de la journée.
- Orientation du soleil.
- Intensité du vent.
- Météo.
- Densité de poussière.
- Humidité.
- Niveau de contamination.

### Contrôle artistique

- Température de couleur.
- Exposition.
- Saturation.
- Couleur des ombres.
- Intensité du rebond lumineux.
- Couleur du ciel.
- Couleur de l'horizon.
- Densité atmosphérique.
- Intensité des scintillements.
- Intensité des détails du sable.

### Diagnostic technique

- Images par seconde.
- Temps CPU.
- Temps GPU lorsqu'il est disponible.
- Nombre de triangles.
- Nombre d'appels de rendu.
- Résolution interne.
- Budget mémoire estimé.
- Temps de génération du terrain.
- Coût de chaque passe graphique.
- Visualisation des normales.
- Visualisation des masques du terrain.
- Visualisation des niveaux de détail.
- Visualisation des zones d'ombre.

### Export

- Capture d'écran.
- Export des paramètres JSON.
- Import d'un profil artistique.
- Galerie comparative automatique.
- Séquences reproductibles à différentes vitesses.

Cette interface pourrait devenir ton outil de direction artistique pour tout le reste du développement.

---

# 15. Plan de refonte graphique complet

Voici comment je découperais réellement le chantier.

## Phase A — Mesure et fondations

| Lot | Travail |
|---|---|
| 00 | Audit complet du moteur graphique actuel |
| 01 | Analyse des projets Three.js de référence |
| 02 | Constitution de scènes fixes de référence |
| 03 | Benchmarks CPU/GPU et mémoire |
| 04 | Création du laboratoire graphique |
| 05 | Centralisation des paramètres environnementaux |
| 06 | Mise en place de profils graphiques indépendants |

**Livrable :** un environnement mesurable, reproductible et comparable avant toute modification artistique.

## Phase B — Direction artistique et lumière

| Lot | Travail |
|---|---|
| 07 | Définition des palettes artistiques |
| 08 | Refonte de la lumière solaire |
| 09 | Coloration des ombres |
| 10 | Lumière indirecte réfléchie par le terrain |
| 11 | Harmonisation du ciel et du sol |
| 12 | Refonte du cycle jour/nuit |
| 13 | Colorimétrie finale et exposition |

**Livrable :** un premier désert immédiatement plus cinématographique, avec la géométrie actuelle.

## Phase C — Ciel et immensité

| Lot | Travail |
|---|---|
| 14 | Refonte du ciel procédural |
| 15 | Plusieurs familles de nuages |
| 16 | Ombres nuageuses cohérentes |
| 17 | Perspective atmosphérique |
| 18 | Voile de poussière au ras du sol |
| 19 | Amélioration du skyline et des transitions |
| 20 | Refonte de la nuit |
| 21 | Couchers et levers de soleil |

**Livrable :** un monde immense dont l'horizon donne envie d'être exploré.

## Phase D — Matières du désert

| Lot | Travail |
|---|---|
| 22 | Génération des masques géologiques |
| 23 | Refonte du matériau de sable |
| 24 | Rides éoliennes multi-échelles |
| 25 | Scintillements minéraux |
| 26 | Faces d'avalanche et crêtes |
| 27 | Gravier et surfaces pierreuses |
| 28 | Argile sèche et fissures |
| 29 | Sel et salars |
| 30 | Basalte et roches volcaniques |
| 31 | Transitions naturelles entre matériaux |
| 32 | Amélioration des traces |

**Livrable :** un terrain intéressant à observer aussi bien à pied qu'à 200 km/h.

## Phase E — Vent et vie environnementale

| Lot | Travail |
|---|---|
| 33 | Champ de vent unifié |
| 34 | Détection des crêtes |
| 35 | Panaches de sable |
| 36 | Sable rampant au niveau du sol |
| 37 | Rafales localisées |
| 38 | Tourbillons et éléments emportés |
| 39 | Mirages thermiques |
| 40 | Cohérence météo, lumière et particules |

**Livrable :** un désert qui continue de vivre lorsque Pete s'immobilise.

## Phase F — Géologie et composition des paysages

| Lot | Travail |
|---|---|
| 41 | Refonte visuelle des falaises |
| 42 | Stratification géologique régionale |
| 43 | Érosion visuelle et fractures |
| 44 | Éboulis et accumulation naturelle |
| 45 | Formations rocheuses remarquables |
| 46 | Arches et surplombs |
| 47 | Canyons et grandes compositions naturelles |
| 48 | Différenciation artistique des six déserts |

**Livrable :** six régions reconnaissables possédant chacune une identité forte.

Je réserverais les changements affectant effectivement les hauteurs, le réseau routier et les collisions à une nouvelle génération `gen=5`, afin de préserver les mondes `gen=4`.

## Phase G — Technologies de rendu inspirées de Strada

| Lot | Travail |
|---|---|
| 49 | Séparation des ombres statiques et dynamiques |
| 50 | Mise en cache progressive des ombres |
| 51 | Ombres de contact |
| 52 | Organisation des passes de rendu |
| 53 | Reconstruction temporelle expérimentale |
| 54 | Gestion des objets mobiles et du ghosting |
| 55 | Comparaison MSAA, FXAA, reconstruction et résolution native |
| 56 | Diffusion lumineuse sélective |
| 57 | Optimisation des matériaux et variantes de shaders |
| 58 | Gestion adaptative du budget graphique |

**Livrable :** une amélioration du rapport entre qualité de l'image et coût de calcul, validée par des mesures.

## Phase H — Cohérence avec le futur univers

| Lot | Travail |
|---|---|
| 59 | Matériaux communs aux futurs assets |
| 60 | Gestion de la poussière sur les objets |
| 61 | Intégration de la lumière environnementale sur Pete |
| 62 | Masques de contamination du Chiendent |
| 63 | Premières manifestations environnementales du parasite |
| 64 | Préparation des états de restauration écologique |

**Livrable :** un environnement prêt à accueillir les nouveaux décors, personnages, véhicules et missions.

## Phase I — Validation finale

| Lot | Travail |
|---|---|
| 65 | Comparaison artistique des six biomes |
| 66 | Tests de toutes les heures de la journée |
| 67 | Tests météorologiques |
| 68 | Tests à pied, en vol et en conduite |
| 69 | Benchmarks à 30, 100, 200 et 300 km/h |
| 70 | Tests sur GPU intégré |
| 71 | Tests smartphone |
| 72 | Vérification de la stabilité mémoire |
| 73 | Documentation et publication |

---

# 16. Par quel environnement commencer ?

Je ne lancerais pas Claude sur les 74 lots en une seule mission.

Je créerais d'abord ce que les studios appellent une **vertical slice graphique**.

Une petite portion du jeu qui représente le niveau de qualité artistique final recherché.

## La scène de référence

Je choisirais une frontière entre le Mojave et l'Arizona.

Avec :

- Une grande plaine de sable ocre.
- Une route traversant le paysage.
- Une imposante mesa rouge.
- Une chaîne de montagnes lointaines.
- Quelques cactus.
- Un rocher proche.
- Des nuages cumuliformes.
- Des rafales de sable.
- Un soleil de fin d'après-midi.
- Pete et le Raptor comme références d'échelle.

Sans bâtiment, sans ville, sans éléments de décor complexes.

Je demanderais ensuite à Claude de produire les mêmes cadrages dans plusieurs conditions.

| Capture | Ce qu'elle valide |
|---|---|
| Pete au premier plan | Détail du sol et intégration des personnages |
| Véhicule à l'arrêt | Éclairage et ombres |
| Route vers une mesa | Composition du paysage |
| Sommet d'une dune | Profondeur atmosphérique |
| Soleil face caméra | Diffusion lumineuse |
| Midi | Qualité en lumière difficile |
| Coucher de soleil | Direction artistique |
| Nuit | Lisibilité et ambiance |
| 200 km/h | Stabilité temporelle |
| Résolution interne 50 % | Qualité sur matériel modeste |

Il faut obtenir un résultat convaincant sur cette scène avant de généraliser la nouvelle DA aux six déserts.

---

# 17. Mes objectifs de performance

Je conserverais ton Intel UHD 620 comme matériel de référence minimum.

| Indicateur | Objectif initial |
|---|---:|
| Fréquence en conduite sur UHD 620 | 30 FPS stables |
| Temps d'image cible | 33,3 ms |
| Temps d'image P95 | ≤ 35 ms |
| Temps d'image P99 | ≤ 52 ms |
| Images supérieures à 70 ms | Moins de 0,1 % |
| Images supérieures à 100 ms | Aucune en conduite stabilisée |
| Distance de vue nominale | 1 200 m |
| Skyline | Jusqu'à 6 km |
| Vitesse de validation maximale | 300 km/h |
| Appels de rendu principaux | Autour du budget actuel de 230, à mesurer |

Ces objectifs reprennent en partie tes critères existants. Ils restent à valider sur ton véritable matériel.

Je voudrais aussi adopter une règle simple pour le développement.

**Chaque amélioration graphique doit pouvoir être désactivée indépendamment et comparée à sa version précédente, à budget de rendu comparable.**

Si un magnifique shader de sable coûte 8 ms de GPU supplémentaires sur ton portable, il faudra soit le simplifier, soit le réserver à un profil graphique supérieur.

---

# 18. Ce que je ne ferais surtout pas maintenant

- Refaire tous les modèles de véhicules.
- Chercher des centaines de nouveaux bâtiments.
- Ajouter davantage de villages procéduraux.
- Migrer intégralement vers WebGPU.
- Réécrire tout le moteur en C++ ou en Rust.
- Importer un énorme système de rendu atmosphérique sans benchmark.
- Acheter des packs de textures photoréalistes.
- Ajouter des dizaines d'effets de post-traitement.
- Modifier toute la génération du monde avant d'avoir validé la nouvelle lumière.

Tu as raison de considérer les véhicules et les décors actuels comme provisoires.

Il faut d'abord déterminer **dans quel monde les futurs artistes, générateurs procéduraux et modèles 3D vont devoir s'intégrer**.

---

# Mon verdict

Je pense que la combinaison technique la plus prometteuse pour Raptor Drive est la suivante.

| Domaine | Inspiration principale |
|---|---|
| Architecture graphique | Strada |
| Direction artistique | Rango |
| Immensité et sable | Journey |
| Technologie des dunes | Directed Desert |
| Colorimétrie | Bruno Simon |
| Composition des paysages | Firewatch |
| Géologie | Procedural Rock & Cliff Lab |
| Mouvement environnemental | False Earth |
| Atmosphère | PMNDRS Sky |
| Narration environnementale | Ton propre lore du Chiendent |

Et si je devais choisir **les dix fonctionnalités qui transformeront probablement le plus ton jeu visuellement**, je retiendrais, dans cet ordre :

1. Une lumière indirecte chaude provenant du sable.
2. Des ombres colorées et une véritable direction colorimétrique.
3. Une perspective atmosphérique construite en plusieurs plans.
4. Un ciel beaucoup plus travaillé.
5. Les ombres de nuages parcourant les dunes.
6. Le sable soufflé au sommet des crêtes.
7. Un matériau de sable à plusieurs échelles avec des scintillements contrôlés.
8. Des falaises et formations rocheuses aux silhouettes monumentales.
9. Des ombres de contact cohérentes.
10. Une reconstruction temporelle permettant de conserver une image propre à résolution interne réduite.

L'ambition que j'aurais pour ton jeu est qu'un joueur puisse prendre plaisir à se garer sur le sommet d'une dune, descendre du Raptor, s'enraciner avec Pete et simplement regarder le soleil se coucher pendant que le vent soulève le sable autour de lui.

**Si cette scène fonctionne sans mission, sans ennemi, sans bâtiment et sans interface, alors ta refonte environnementale sera réussie.**
