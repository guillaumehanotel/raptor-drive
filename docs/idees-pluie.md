# Idée : une pluie qui ressemble à de la pluie

État : **fait le 25/12/2026** (lot A1 de `plan-reste-des-idees.md`). Ce qui suit est l'analyse d'origine ; les numéros de ligne cités valent
pour le commit `4e461b9`. Où regarder maintenant : `src/events/rain.ts` (gouttes, impacts, adhérence), `src/audio/rain.ts` (mélange par cabine),
`src/ground.ts` (`PUDDLE`), `src/dirt.ts` (lavage, eau sur les vitres). L'averse `desert-rain` est devenue une cellule de 760 m qui traverse la
route avec le vent : on la voit venir, on y entre, on en sort. Aucun écart mesurable sur `npm run ride` (3 passages de chaque côté).

En une phrase : garder la météo et le sol mouillé, refaire les gouttes et le son, et faire réagir le véhicule à l'eau.

## Relecture du code

Les constats principaux ont été vérifiés et sont exacts : 240 traits identiques de 55 cm, opaques à 42 %, replacés autour de la
caméra à chaque image, donc inclinés par le vent seul et jamais par la vitesse ; particules triées par le processeur avec toutes
les autres (1 400 au plus) ; son = une boucle de 4 s de bruit filtré ; les roues soulèvent la même poussière sur sol sec ou
trempé ; l'averse `desert-rain` rejoint le véhicule en une minute et le suit.

À garder en tête avant de commencer :

- **Nettoyer la carrosserie par la pluie** est à moitié prêt : `dirt.wash()` existe, mais efface tout d'un coup (touche R). Il
  faudrait un lavage progressif, et lui faire laver le sang aussi.
- **Sons** : préférer CC0, garder provenance et crédits. Les enregistrements de 20 à 35 s alourdissent le premier chargement
  s'ils partent avec lui : les demander après l'accueil.
- **Performances** : lire les règles du projet (`.claude/skills/performance`). La nouvelle matière des gouttes se dessine une
  fois au chargement (`src/warmup.ts`), sinon la première averse gèle l'image. Les transparences se mesurent à `scale=1`.
- **Averse indépendante** : si elle ne suit plus le joueur, il peut la manquer. Prévoir qu'elle naisse sur sa route.

Le texte d'origine suit, sans modification (titres descendus d'un niveau).

---

J'ai regardé ton implémentation de la pluie sur GitHub, aussi bien le rendu graphique que la génération sonore.

Et je comprends pourquoi tu n'es pas satisfait. **Il y a plusieurs problèmes de conception qui peuvent donner une impression de pluie artificielle, indépendamment de la puissance graphique disponible.**

En revanche, tu as déjà des fondations intéressantes que je conserverais, notamment la gestion de l'humidité du sol, les flaques, la météo locale et les transitions météorologiques.

Je précise que mon diagnostic repose sur le code. Je n'ai pas pu observer une séquence de pluie en mouvement ni écouter directement le résultat sonore.

## 1. Critique de ta pluie actuelle

### 1.1. Le rendu des gouttes

Dans [events/air.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/air.ts#L40-L47), tu génères actuellement jusqu'à 240 gouttes autour de la caméra.

```ts
const DROPS = 240;
```

Chaque goutte est représentée par un segment avec ces caractéristiques :

| Paramètre | Valeur actuelle |
|---|---:|
| Nombre maximal | 240 |
| Distance à la caméra avant décalage | 1,6 à 20,6 m |
| Hauteur du volume | 13 m |
| Longueur verticale | 55 cm |
| Largeur | Environ 1 à 3 cm |
| Opacité | 42 % |
| Couleur | Gris bleuté |
| Vitesse verticale | 17,55 m/s |

Les gouttes sont essentiellement des traits gris bleuté semi-transparents qui tombent autour du joueur.

Plusieurs choses me gênent.

#### Toutes les gouttes ont la même longueur

Une pluie convaincante présente des variations de luminosité, de longueur apparente, de proximité et de netteté.

Actuellement, la longueur verticale est systématiquement de 55 cm.

Cette uniformité risque de donner un aspect « pluie de bâtonnets ».

#### Elles sont probablement trop visibles

```ts
alpha: 0.42
```

C'est une opacité importante pour des gouttes aussi longues et épaisses.

Dans une pluie réaliste, beaucoup de gouttes sont quasiment invisibles. Elles deviennent particulièrement perceptibles lorsqu'elles passent devant un fond sombre ou traversent les phares.

Je préférerais davantage de gouttes fines et discrètes, avec quelques gouttes exceptionnelles très visibles.

#### Elles suivent artificiellement le véhicule

C'est probablement le problème visuel le plus important.

```ts
const x =
  eye.x + truck.vx * 0.12 + Math.sin(a) * r;

const z =
  eye.z + truck.vz * 0.12 + Math.cos(a) * r;
```

La pluie est repositionnée relativement à la caméra à chaque image.

Une goutte conserve donc sa position horizontale relative au joueur lorsque celui-ci roule à vitesse constante, indépendamment de la translation de la caméra.

Or, à 200 km/h, tu traverses la pluie.

| Vitesse du véhicule | Vitesse horizontale relative approximative sans vent |
|---|---:|
| Arrêt | 0 m/s |
| 50 km/h | 13,9 m/s |
| 100 km/h | 27,8 m/s |
| 200 km/h | 55,6 m/s |
| 300 km/h | 83,3 m/s |

La sensation visuelle doit radicalement évoluer avec la vitesse.

Actuellement, l'inclinaison des gouttes dépend essentiellement du vent, alors que le déplacement du véhicule devrait devenir prépondérant.

---

### 1.2. La pluie utilise ton système générique de particules

Dans [events/puffs.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/puffs.ts), tu utilises le même système pour :

- Les fumées.
- Les flammes.
- Les poussières.
- Les halos.
- Les faisceaux lumineux.
- Les gouttes de pluie.

C'est intelligent pour mutualiser les draw calls.

Cependant, chaque image nécessite notamment :

- De recalculer les positions des gouttes côté CPU.
- De construire des objets JavaScript temporaires.
- De remplir les buffers.
- De trier les particules par profondeur.
- De recopier les données triées.
- De transférer les données vers le GPU.

Tu limites également l'ensemble du système à 1 400 particules.

Passer simplement de 240 à 3 000 gouttes dans cette architecture serait une mauvaise idée.

La pluie est un excellent candidat à une simulation entièrement réalisée dans le vertex shader.

---

## 2. Le son actuel explique probablement une grande partie du problème

Dans [audio/world-synth.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/audio/world-synth.ts#L34), ton son de pluie est généré procéduralement.

Tu utilises :

- Du bruit blanc.
- Un filtre à 1 500 Hz.
- Un filtre passe-bande à 2 600 Hz.
- Des impulsions aléatoires censées représenter les impacts.
- Une boucle de quatre secondes.

Dans [audio/world.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/audio/world.ts#L147-L154), cette boucle est générée en mono à 22 050 Hz.

Et dans `air.ts`, tu la joues ainsi :

```ts
sound.loop(
  'rain',
  'rain',
  null,
  0.4 * Math.min(1, rain),
  1
);
```

Autrement dit, ton ambiance de pluie consiste principalement en une courte boucle de bruit filtré dont le volume varie avec l'intensité.

Je m'attendrais à quelque chose qui ressemble à :

- Une télévision qui capte mal.
- De l'huile qui frit.
- Un souffle numérique.
- Un robinet de douche.

C'est une limite courante de cette approche sonore.

#### Ce qui manque

Lorsque tu conduis sous la pluie, tu entends plusieurs phénomènes différents.

- La pluie dans l'environnement.
- Les impacts sur la carrosserie.
- Les gouttes contre le pare-brise.
- L'eau projetée par les pneus.
- Le passage dans les flaques.
- Le vent.
- Les variations d'intensité de l'averse.

Ton système audio applique déjà un filtrage lorsque le joueur passe dans l'habitacle, mais il manque une ambiance spécifique à l'intérieur du véhicule.

**Je remplacerais complètement la synthèse procédurale de la pluie par de véritables enregistrements.**

Tu as déjà l'infrastructure nécessaire avec les sons enregistrés du train, des hélicoptères et des avions.

---

## 3. Comment créer une pluie convaincante visuellement

Je décomposerais la pluie en cinq couches indépendantes.

| Couche | Fonction | Coût estimé |
|---|---|---|
| Atmosphère | Donner l'impression qu'il pleut partout | Très faible |
| Gouttes proches | Matérialiser la pluie autour du véhicule | Faible |
| Impacts au sol | Donner une interaction physique visible | Faible |
| Surfaces mouillées | Transformer l'apparence du monde | Faible à modéré |
| Projections du véhicule | Donner une sensation de vitesse | Faible à modéré |

Le principe est que les gouttes visibles dans l'air ne constituent qu'une partie de l'illusion.

### 3.1. Première couche — L'atmosphère

Tu as déjà dans [events/weather.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/weather.ts) :

- L'intensité de pluie.
- L'assombrissement.
- La réduction de visibilité.
- L'humidité persistante.
- Le vent.

Très bonne base.

Je renforcerais cependant la transformation du paysage pendant les intempéries.

| Paramètre | Temps sec | Forte pluie |
|---|---|---|
| Saturation | Normale | −15 à −25 % |
| Lumière directe | Normale | −60 à −85 % |
| Lumière diffuse | Normale | Plus dominante |
| Contraste des ombres | Marqué | Très faible |
| Horizon | Chaud | Gris légèrement froid |
| Visibilité | 1 200 m | 400–700 m |
| Poussière | Normale | Presque absente sur sol détrempé |

Je conserverais les teintes ocres du désert. Une tempête sur une terre rouge ne doit pas transformer systématiquement tout le paysage en filtre bleu gris.

La perte de visibilité est aussi une opportunité d'optimisation, à condition d'adapter réellement le culling et les LOD à la météo. Modifier uniquement le brouillard ne réduit pas nécessairement la géométrie dessinée.

---

### 3.2. Deuxième couche — Des gouttes entièrement sur le GPU

C'est la principale modification graphique que je ferais.

Je créerais un fichier `src/weather/rain.ts` avec une implémentation dédiée :

- `THREE.InstancedBufferGeometry`.
- Un quad de deux triangles par goutte.
- `THREE.ShaderMaterial`.
- Une position initiale pseudo-aléatoire par instance.
- Une taille, une vitesse et une luminosité par instance.
- Une animation réalisée dans le vertex shader.

#### Architecture

```mermaid
flowchart TD
    A["Initialisation de la pluie"] --> B["Buffer statique des gouttes"]
    B --> C["GPU"]
    D["Temps et intensité"] --> C
    E["Position et vitesse caméra"] --> C
    F["Vent et éclairage"] --> C
    C --> G["Position et orientation des gouttes"]
    G --> H["Un draw call"]
```

Le CPU se contente de mettre à jour quelques uniforms.

```ts
uniforms: {
  uTime,
  uRain,
  uWind,
  uCameraPosition,
  uCameraVelocity,
  uSunlight,
  uHeadlightStrength,
}
```

#### Le principe mathématique

Les gouttes évoluent dans un volume périodique ancré dans le monde autour de la caméra.

```glsl
vec3 relativePosition =
    initialPosition
    + rainVelocity * uTime
    - uCameraPosition;

vec3 localPosition =
    mod(relativePosition + volume * 0.5, volume)
    - volume * 0.5;
```

Le volume accompagne la caméra, mais les gouttes conservent un mouvement cohérent dans le monde entre leurs recyclages.

Pour allonger les gouttes selon la vitesse :

```glsl
vec3 relativeVelocity =
    rainVelocity - uCameraVelocity;

vec3 streak =
    relativeVelocity * exposureTime;
```

Il faudra limiter la longueur maximale, projeter correctement le segment dans l'espace caméra et éviter les singularités lorsque la goutte se déplace directement vers l'objectif.

Je partirais sur une durée d'exposition artistique de 6 à 16 ms, indépendante du framerate.

#### Paramètres de départ proposés

| Paramètre | Valeur |
|---|---:|
| Rayon du volume | 12 à 18 m |
| Hauteur | 14 à 20 m |
| Vitesse verticale | 7 à 13 m/s |
| Longueur à l'arrêt | 5 à 20 cm |
| Longueur maximale à haute vitesse | 70 cm |
| Opacité habituelle | 0,04 à 0,16 |
| Opacité exceptionnelle | 0,25 à 0,35 |
| Variation de vitesse | ±20 % |

En conservant une épaisseur minimale lisible en pixels, surtout lorsque ta résolution interne descend à 50 %.

#### Budget de particules que je testerais

| Qualité | Gouttes | Triangles |
|---|---:|---:|
| Économique | 384 | 768 |
| Standard | 768 | 1 536 |
| Élevée | 1 536 | 3 072 |
| Ultra | 3 072 | 6 144 |

Je commencerais à 768 gouttes sur ton UHD 620.

Ces géométries sont légères. Le principal risque GPU sera le remplissage des pixels transparents et le mélange des fragments, surtout à haute vitesse.

Je prévoirais :

```ts
transparent: true,
depthWrite: false,
depthTest: true,
```

Avec un mélange alpha classique, sans tri individuel des gouttes, en acceptant une approximation visuelle sur ces particules peu opaques.

Aucun moteur physique, aucun raycast par goutte, aucun nouveau buffer créé pendant la conduite.

---

### 3.3. Troisième couche — Les impacts au sol

C'est probablement **l'effet visuel qui manque le plus à ta pluie**.

Lorsque tu regardes une route pendant une averse, tu vois énormément de micro-impacts à sa surface.

Je créerais trois types d'impacts.

| Surface | Effet |
|---|---|
| Bitume | Petites éclaboussures blanchâtres |
| Sable | Impacts très discrets et zones foncées |
| Flaques | Ondes circulaires |

#### Sur les flaques

Je privilégierais une petite texture animée de normales représentant plusieurs impacts circulaires, répétée dans le shader du sol.

- Texture de 128² ou 256².
- Animation cyclique.
- Deux échelles ou orientations différentes si le budget le permet.
- Intensité proportionnelle à la pluie.
- Disparition progressive avec la distance.

Il vaut mieux éviter de calculer des dizaines de cercles procéduraux pour chaque fragment du terrain.

#### Sur le bitume

Je générerais entre 32 et 80 petits sprites d'impacts simultanés dans les 10 à 20 mètres proches de la caméra.

Leur durée de vie serait très courte, avec des emplacements renouvelés progressivement.

Pour récupérer la hauteur, tu peux utiliser les données de terrain déjà disponibles localement et étaler les échantillonnages sur plusieurs images.

---

## 4. Améliorer ton shader de sol mouillé

C'est une autre bonne surprise dans ton code.

Dans [ground.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/ground.ts#L552-L580), tu gères déjà l'assombrissement du sol et le reflet du ciel dans des flaques procédurales.

```glsl
ground *= 1.0 - damp * (0.5 - 0.2 * rock);
```

Et tu génères actuellement des flaques à partir d'une combinaison de sinus.

Tu prends aussi en compte la pente et l'angle de vue.

C'est une approche pertinente pour ton matériel.

#### Ce que j'améliorerais

##### Différencier les matériaux

| Matériau | Comportement mouillé |
|---|---|
| Sable | S'assombrit fortement, peu réfléchissant |
| Terre | Sombre, légèrement brillante |
| Bitume | Sombre, reflets rasants importants |
| Roche | Contraste plus marqué |
| Sel | Reflets diffus |
| Boue | Aspect épais et irrégulier |
| Flaque | Reflet du ciel et petites ondulations |

Actuellement, ta variation repose surtout sur la quantité de roche et la pente.

Je donnerais particulièrement de l'importance au bitume.

##### Rendre le mouillage progressif

Je distinguerais trois états.

| État | Intensité | Apparence |
|---|---:|---|
| Humide | 0–30 % | Assombrissement |
| Mouillé | 30–70 % | Apparition de brillance |
| Détrempé | 70–100 % | Flaques et eau stagnante |

Tu disposes déjà de `weather.wet`. Je le conserverais comme variable principale.

Attention cependant, `weather.wet` est global autour du joueur et alimente `uAir.x` sur tout le sol visible. Lorsque tu quittes une averse locale, tu peux donc emporter artificiellement l'humidité vers une zone qui n'a jamais reçu de pluie.

À terme, je stockerais l'humidité régionale sur une grille très basse résolution, avec séchage progressif, pour conserver des transitions crédibles.

##### Éviter les véritables réflexions dynamiques

Pour ton matériel, je déconseille :

- Les SSR sur toute la scène.
- Une caméra miroir pour chaque flaque.
- Les cubemaps dynamiques.
- La réfraction en temps réel du sol entier.

Ton système actuel de réflexion approximative du ciel est adapté.

J'ajouterais éventuellement une approximation analytique du reflet des phares et du soleil sur les routes mouillées.

La nuit, ça pourrait considérablement améliorer le rendu.

---

## 5. Ton véhicule doit réagir visuellement à la pluie

Aujourd'hui, dans [main.ts — touchSand()](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/main.ts#L508-L529), tes roues continuent à calculer leurs projections de poussière en fonction de la surface.

Je ne vois pas de prise en compte directe de `weather.wet` dans cette logique.

C'est un problème de cohérence.

Une voiture qui soulève un énorme nuage de poussière sèche sous une pluie torrentielle détruit immédiatement l'illusion.

### Je réutiliserais ton système `spray.ts`

| Humidité | Projection des roues |
|---:|---|
| 0 % | Poussière actuelle |
| 25 % | Poussière plus sombre et plus lourde |
| 50 % | Mélange de poussière et de terre humide |
| 75 % | Projections boueuses |
| 100 % | Brume d'eau et éclaboussures |

Sur une route mouillée, je créerais deux petits panaches d'eau derrière les roues arrière.

- Très proches du sol.
- Étendus vers l'arrière.
- Gris clair semi-transparent.
- Intensité croissante avec la vitesse.
- Disparition rapide.

Je réutiliserais autant que possible ton budget actuel de particules en remplaçant la poussière supprimée par ces projections.

#### Un petit détail qui apporterait beaucoup

La pluie pourrait progressivement nettoyer la carrosserie.

Tu as déjà un système d'accumulation de saleté dans `dirt.ts`.

Imagine rentrer dans une tempête avec un Raptor complètement recouvert de sable et en ressortir avec une carrosserie propre, brillante et encore mouillée.

C'est une interaction particulièrement satisfaisante pour un jeu de balade.

## 6. Le pare-brise en vue première personne

C'est un chantier à part, mais il peut être spectaculaire.

Je ne reproduirais pas les simulations complexes de gouttes de Driveclub.

Je créerais une approximation spécifique au pare-brise.

#### Trois couches

- De minuscules gouttes presque immobiles.
- Des gouttes moyennes qui grossissent.
- Quelques grosses gouttes qui glissent.

À l'arrêt, les gouttes descendent sous l'effet de la gravité.

À haute vitesse, elles remontent progressivement sous l'effet du vent relatif.

#### Technique économique

- Une texture de gouttes avec normales.
- Une seconde texture pour les traînées.
- Un masque correspondant à la surface du pare-brise.
- Un défilement UV dépendant de la vitesse.
- Quelques reflets spéculaires.

En qualité standard, je me passerais même de la réfraction de la scène derrière les gouttes, car elle peut nécessiter un accès supplémentaire à la couleur déjà rendue.

Et surtout, l'effet serait entièrement désactivé en vue extérieure, à moto, à vélo ou sur un véhicule sans pare-brise.

## 7. La refonte sonore que je recommande

C'est le chantier sur lequel tu peux probablement gagner le plus en immersion pour très peu de coût graphique.

### 7.1. Utiliser de véritables enregistrements

Je constituerais une petite bibliothèque de sons environnementaux enregistrés.

| Fichier proposé | Durée indicative |
|---|---:|
| `rain-light.ogg` | 30 s |
| `rain-heavy.ogg` | 35 s |
| `rain-car-roof.ogg` | 25 s |
| `rain-windshield.ogg` | 20 s |
| `rain-wet-tires.ogg` | 20 s |
| `rain-puddle-01.ogg` | 1 s |
| `rain-puddle-02.ogg` | 1 s |
| `rain-puddle-03.ogg` | 1 s |
| `thunder-distant-01.ogg` | 10 s |
| `thunder-distant-02.ogg` | 15 s |
| `thunder-close.ogg` | 8 s |

Ou en MP3 pour conserver ton pipeline actuel.

Je privilégierais des enregistrements propres, sans musique, sans oiseaux, sans circulation parasite, avec des boucles soigneusement raccordées.

Une ambiance de qualité moyenne mais naturelle sera probablement bien plus convaincante que ton bruit synthétique actuel.

### 7.2. Mixer les sons en plusieurs couches

Je créerais un petit mixeur dédié.

```mermaid
flowchart TD
    A["Intensité de pluie"] --> B["Pluie extérieure"]
    A --> C["Impacts sur le toit"]
    A --> D["Impacts sur le pare-brise"]
    E["Vitesse et sol mouillé"] --> F["Roulement sur l'eau"]
    G["Caméra intérieure ou extérieure"] --> H["Mixage dynamique"]
    B --> H
    C --> H
    D --> H
    F --> H
    H --> I["Bus audio environnement"]
```

#### Vue extérieure

| Couche | Niveau relatif proposé |
|---|---:|
| Pluie ambiante | 100 % |
| Pluie sur le toit | 15 % |
| Pare-brise | 0 % |
| Pneus sur route mouillée | 70 % |
| Vent | Selon vitesse |

#### Vue intérieure

| Couche | Niveau relatif proposé |
|---|---:|
| Pluie ambiante | 20 % |
| Pluie sur le toit | 85 % |
| Pare-brise | 65 % |
| Pneus sur route mouillée | 35 % |
| Vent | Atténué |

Ces valeurs sont des proportions initiales de mixage à régler à l'oreille, avec une marge de niveau suffisante pour éviter la saturation.

Le changement de caméra doit produire un changement d'ambiance sonore immédiatement perceptible.

Le plus intéressant, c'est que ton `WorldAudio.begin()` reçoit déjà l'information `inside`.

Tu as également une gestion des fades, du panoramique et des filtres passe-bas.

Je conserverais cette infrastructure.

#### Attention à ta limite de voix

Dans `audio/world.ts` :

```ts
const VOICES = 8;
```

Tu limites déjà à huit boucles environnementales simultanées.

Je réserverais un petit bus météo indépendant, limité à trois ou quatre boucles actives, pour éviter de faire disparaître les sons des trains, avions ou autres événements lorsqu'une pluie démarre.

Avec un chargement et un décodage progressifs des fichiers, sans décoder toutes les longues ambiances pendant une frame de conduite.

### 7.3. Donner une signature sonore aux véhicules

Ça rejoint directement notre discussion précédente sur leur identité.

| Véhicule | Pluie en vue intérieure |
|---|---|
| Raptor | Habitacle relativement isolé |
| 2CV | Impacts métalliques très présents |
| Combi VW | Résonance importante du toit |
| Multipla | Pluie bien perceptible sur le pare-brise |
| Batmobile | Habitacle très feutré |
| Tuk-tuk | Mélange extérieur et impacts sur la bâche |
| Moto | Vent et pluie directs |
| Vélo | Pluie extérieure sans filtrage d'habitacle |
| Manitou | Résonance métallique de l'engin |

Trois ou quatre profils acoustiques suffiraient pour commencer.

## 8. La pluie dans le désert mérite une vraie mise en scène

Tu as déjà plusieurs événements dans [events/kinds/air.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/kinds/air.ts) et [events/kinds/storms.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/kinds/storms.ts).

- `shower`
- `desert-rain`
- `hailstorm`
- `dry-lightning`
- `flash-flood`

J'aime beaucoup l'idée de l'averse localisée visible de loin.

Ton implémentation actuelle de `curtain()` représente cette pluie distante par 22 grands faisceaux gris sous des nuages.

Je conserverais le concept, avec une texture de précipitations plus irrégulière, des bords très doux et une variation de densité.

En revanche, j'ai remarqué un détail dans `desert-rain` :

```ts
x = mix(h.x, truck.x, smooth(0, 60, age))
    + direction.x * age
```

Au bout d'une minute, le centre de l'averse se retrouve lié à la position du véhicule, avec un décalage dû au vent.

Cela garantit que le joueur profite de l'événement, mais réduit la crédibilité géographique de la pluie.

Je préférerais une véritable cellule météorologique qui traverse le désert.

Le joueur pourrait :

- Apercevoir une immense colonne de pluie à trois kilomètres.
- Décider de la rejoindre.
- Entrer progressivement dans l'averse.
- Traverser une zone de visibilité réduite.
- Ressortir sous un ciel bleu.
- Observer la tempête dans ses rétroviseurs.

C'est exactement le genre de découverte environnementale dont on parlait pour ta génération procédurale.

Une tempête peut devenir une destination à part entière.

## 9. Quel budget de performances viser ?

Compte tenu de ton Intel UHD 620, de ta résolution dynamique et de ta cible de 30 FPS à 300 km/h, je fixerais les budgets suivants comme objectifs à mesurer.

| Effet | Budget CPU | Budget GPU |
|---|---:|---:|
| Gouttes GPU | 0,05 ms | 0,30 ms |
| Impacts au sol | 0,10 ms | 0,15 ms |
| Sol mouillé supplémentaire | Négligeable | 0,50 ms |
| Projections des roues | 0,10 ms | 0,25 ms |
| Atmosphère | 0,05 ms | 0,10 ms |
| Pare-brise en vue intérieure | 0,05 ms | 0,35 ms |
| **Total cible** | **< 0,5 ms** | **< 2 ms** |

Ce sont des budgets de conception, pas des performances mesurées.

À 30 FPS, tu disposes de 33,33 ms par image. Une pluie qui consomme 2 ms GPU supplémentaires représente déjà 6 % de ce budget.

Je viserais idéalement :

- Un draw call supplémentaire pour les gouttes.
- Un draw call pour les impacts.
- Aucun rendu supplémentaire de la scène complète.
- Aucun raycast par goutte.
- Aucun tri CPU des gouttes.
- Aucune allocation JavaScript par goutte et par frame.
- Aucun shader météo coûteux sur le terrain lointain.

#### Adapter la qualité automatiquement

| Effet | Économique | Standard | Élevé |
|---|---:|---:|---:|
| Gouttes | 384 | 768 | 1 536 |
| Impacts | 16 | 48 | 96 |
| Ondes dans les flaques | Non | Oui | Oui |
| Projections d'eau | Simples | Oui | Oui |
| Gouttes pare-brise | Texture | Animées | Animées avec réfraction |
| Sol humide | Oui | Oui | Oui |
| Audio multicouche | Oui | Oui | Oui |

Je ne dégraderais jamais la qualité sonore en fonction des performances graphiques.

---

## 10. Comment tester correctement la nouvelle pluie

Tu as déjà un mécanisme très pratique dans [events/index.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/events/index.ts#L144-L145) permettant de forcer les événements avec un paramètre URL.

- [Tester l'averse locale](https://guillaumehanotel.github.io/raptor-drive/?event=shower)
- [Tester la pluie du désert](https://guillaumehanotel.github.io/raptor-drive/?event=desert-rain)
- [Tester la grêle](https://guillaumehanotel.github.io/raptor-drive/?event=hailstorm)

Sous réserve que les événements soient activés, le code prévoit de déclencher l'événement sélectionné après le démarrage de la conduite.

Je compléterais ton benchmark existant avec neuf scénarios reproductibles.

| Scénario | Ce qu'on vérifie |
|---|---|
| Arrêt, jour | Finesse et naturel des gouttes |
| Arrêt, nuit | Visibilité dans les phares |
| 50 km/h | Déplacement cohérent |
| 150 km/h | Inclinaison et projections |
| 300 km/h | Performances et lisibilité |
| Vue intérieure | Pare-brise et acoustique |
| Passage sous un tunnel | Interruption de la pluie locale |
| Traversée de flaque | Cohérence physique et sonore |
| Sortie d'averse | Séchage et transition atmosphérique |

Je contrôlerais notamment les temps d'image P95 et P99 ainsi que les allocations mémoire avec ton infrastructure de benchmark existante.

---

## 11. Mon ordre de développement

| Priorité | Modification | Gain visuel ou sonore | Complexité |
|---|---|---|---|
| P0 | Remplacer le bruit synthétique par des enregistrements | Immense | Faible |
| P0 | Corriger le déplacement relatif des gouttes | Immense | Moyenne |
| P0 | Réduire la poussière sur le sol mouillé | Élevé | Faible |
| P1 | Créer un renderer GPU dédié à la pluie | Très élevé | Moyenne |
| P1 | Mixer pluie extérieure, habitacle et pneus | Très élevé | Faible |
| P1 | Ajouter des projections d'eau aux roues | Très élevé | Moyenne |
| P1 | Différencier les matériaux mouillés | Élevé | Moyenne |
| P2 | Ajouter les impacts au sol et les ondulations | Élevé | Moyenne |
| P2 | Améliorer les rideaux de pluie distants | Élevé | Moyenne |
| P2 | Gérer les zones couvertes | Élevé | Moyenne |
| P3 | Gouttes sur le pare-brise | Très élevé en vue intérieure | Moyenne à élevée |
| P3 | Cellules météorologiques indépendantes | Très élevé pour l'exploration | Moyenne |

**Si je devais retenir une seule direction artistique pour JPL, je viserais davantage une ambiance de pluie à la Red Dead Redemption 2 qu'une simulation technique de pluie à la Driveclub.**

Un désert qui s'assombrit progressivement, des montagnes qui disparaissent dans la brume, les premières gouttes qui frappent le toit du Raptor, le sable qui devient brun, les phares qui se reflètent sur le bitume, la poussière qui laisse place aux projections d'eau et l'orage qui s'éloigne à l'horizon.

Tu peux obtenir une grande partie de cette impression avec des techniques relativement économiques, surtout avec les systèmes que tu possèdes déjà.
