# Des créatures générées, marchantes et percutables : recherche et propositions

Analyse extérieure du jeu, collée telle quelle le 25/12/2026 · Rien de ce qu’elle propose n’est encore codé ni décidé.
Suite de [l’univers végétal autour de Pete](idees-univers.md).

---

J'ai trouvé plusieurs projets particulièrement intéressants sur GitHub, Reddit et dans la recherche universitaire. L'un d'entre eux utilise même **exactement ta stack Three.js + Rapier pour générer aléatoirement des créatures articulées capables de marcher, de tomber et de se relever.**

Et plus je creuse le sujet, plus je pense que tu devrais faire de la génération procédurale de créatures une véritable composante de l'identité de Raptor Drive.

Ton désert est déjà procédural. Ses habitants hostiles pourraient l'être également, avec des caractéristiques qui dépendent de leur environnement, de leur espèce et de leur origine.

**Oui, les algorithmes génétiques ont un véritable intérêt ici.** Je les utiliserais en complément d'un système de génération procédurale anatomiquement contraint, principalement pendant la fabrication des créatures.

# 1. Les projets existants que j'ai trouvés

## 1.1. Creature Playground — La référence technique la plus proche de ton besoin

[GitHub — Feelsrat/creature-playground](https://github.com/Feelsrat/creature-playground)

C'est probablement la découverte la plus intéressante pour toi.

Le projet utilise :

- Three.js.
- Rapier 3D.
- TypeScript.
- Des morphologies générées par graine.
- Des articulations physiques.
- Des animations de locomotion procédurales.
- Des ragdolls actifs.
- Des mécanismes de récupération après une chute.

J'ai également examiné directement ses fichiers [genome.ts](https://github.com/Feelsrat/creature-playground/blob/main/src/sim/genome.ts) et [creature.ts](https://github.com/Feelsrat/creature-playground/blob/main/src/sim/creature.ts).

Chaque créature possède un génome qui détermine notamment :

- Le nombre de paires de jambes.
- La forme du torse.
- Les dimensions du corps.
- La forme de la tête.
- Les proportions des membres.
- L'orientation des genoux.
- La présence d'une queue.
- Les antennes et les yeux.
- Les couleurs.
- Les paramètres de démarche.

Les créatures peuvent être bipèdes, quadrupèdes, hexapodes ou octopodes.

Le système physique possède trois états principaux.

| État | Fonctionnement |
|---|---|
| `walk` | Les articulations sont motorisées pour produire la marche |
| `ragdoll` | Les moteurs sont relâchés après un choc |
| `recover` | La créature tente de retrouver sa position debout |

Le joueur peut saisir une créature, la projeter et l'observer essayer de se relever.

C'est extrêmement proche de ce que tu demandes. [Three.js + Rapier, walk/ragdoll/recover · GitHub](https://github.com/Feelsrat/creature-playground?utm_source=chatgpt.com)

### Ce que j'en reprendrais

- La représentation génétique des morphologies.
- La génération des articulations.
- Les paramètres de locomotion associés au génome.
- La transition entre animation et chute physique.
- La possibilité de se relever.

### Ce que je changerais

Son système de locomotion physique intégrale risque d'être trop coûteux pour tes hordes de plusieurs dizaines de créatures.

Je m'en servirais comme référence technique pour un laboratoire indépendant. Je n'ai pas pu confirmer la présence d'une licence de réutilisation dans ce dépôt, donc je vérifierais ce point avant toute reprise directe de code.

---

## 1.2. Three.js Procedural Animals — Pour la variété anatomique

[GitHub — threejs-procedural-animals](https://github.com/majidmanzarpour/threejs-procedural-animals)

[Démo interactive](https://majidmanzarpour.github.io/threejs-procedural-animals/)

Ce projet génère 24 espèces animales entièrement par programmation, avec six architectures corporelles différentes.

- Animaux à pattes.
- Animaux à sabots.
- Oiseaux.
- Animaux aquatiques.
- Serpents.
- Araignées.

Il génère également la géométrie, le squelette, les déformations et les animations procédurales avec cinématique inverse. [GitHub](https://github.com/majidmanzarpour/threejs-procedural-animals?utm_source=chatgpt.com)

Son intérêt principal est de démontrer que l'on peut dépasser visuellement les assemblages de cubes et de sphères sans devoir modéliser manuellement chaque personnage.

Je regarderais particulièrement sa manière de construire des volumes organiques autour du squelette.

C'est exactement ce qu'il faudrait pour produire :

- Des racines articulées.
- Des corps végétaux.
- Des créatures rampantes.
- Des tiges.
- Des membres aux proportions irrégulières.
- Des silhouettes animales contaminées.

---

## 1.3. Myriapoda — Pour les créatures à beaucoup de pattes

[GitHub — pajama-studio/myriapoda](https://github.com/pajama-studio/myriapoda)

Ce projet génère un arthropode possédant quinze paires de jambes.

Le squelette, la géométrie, les poids de déformation, les poses, les matériaux et la locomotion sont générés procéduralement.

L'utilisateur peut modifier le nombre de segments de la créature, qui est alors reconstruite dynamiquement. [GitHub](https://github.com/pajama-studio/myriapoda?utm_source=chatgpt.com)

C'est une excellente référence pour imaginer des ennemis beaucoup plus étranges que des zombies.

Par exemple, une racine géante constituée de dizaines de segments qui traverse les dunes comme un mille-pattes.

Ou une plante parasite utilisant ses racines comme les pattes d'une araignée.

---

## 1.4. Primordium — Un développeur indépendant travaille déjà sur quelque chose de très similaire

[Reddit — Procedural creature meshes and IK walking for a Spore-inspired evolution game](https://www.reddit.com/r/proceduralgeneration/comments/1xqpk3r/procedural_creature_meshes_and_ik_walking_for_a/)

Le développeur explique avoir créé un système générant directement :

- Un squelette à partir d'une colonne vertébrale et de membres.
- Une enveloppe corporelle commune.
- La pose des pieds par cinématique inverse.
- Le balancement du corps à chaque pas.
- L'inclinaison dans les virages.
- Des éléments procéduraux supplémentaires comme les cornes et les queues. [reddit.com](https://www.reddit.com/r/proceduralgeneration/comments/1xqpk3r/procedural_creature_meshes_and_ik_walking_for_a/?utm_source=chatgpt.com)

C'est une approche que je trouve très pertinente pour obtenir des créatures qui semblent véritablement appartenir à une même famille biologique.

---

## 1.5. Spore — La référence incontournable

L'équipe de Spore a publié en 2008 un article technique sur la manière d'animer en temps réel des créatures dont la morphologie n'était pas connue à l'avance.

[Real-Time Motion Retargeting to Highly Varied User-Created Morphologies](https://enriquevelasco.com/papers/hecker-realtime-retargeting-2008/)

Le principe consiste notamment à décrire les animations avec des informations sémantiques indépendantes de la structure exacte du squelette. [Enrique Velasco](https://enriquevelasco.com/papers/hecker-realtime-retargeting-2008/?utm_source=chatgpt.com)

Autrement dit, on peut décrire une intention de mouvement telle que :

> Le membre avant droit prend appui pendant que le corps avance.

Puis résoudre les mouvements des articulations nécessaires selon la morphologie de la créature.

C'est beaucoup plus intéressant pour toi que d'essayer de fabriquer une animation de marche différente pour chaque ennemi.

---

## 1.6. Creature Grammar — La génération de monstres par règles anatomiques

[Article scientifique — Creature Grammar for Creative Modeling of 3D Monsters](https://kevinkaixu.net/papers/guo_gmp14_creature.pdf)

Les chercheurs ont travaillé sur la génération de monstres à partir d'une petite collection de formes et de catégories anatomiques.

Le système permet de produire des créatures inattendues tout en conservant une certaine plausibilité visuelle. [kevinkaixu.net](https://kevinkaixu.net/papers/guo_gmp14_creature.pdf?utm_source=chatgpt.com#page=1)

C'est particulièrement intéressant pour ta direction artistique.

Tu pourrais définir une grammaire biologique propre à l'espèce parasite du désert.

Par exemple :

- Un organisme possède obligatoirement un noyau.
- Le noyau peut produire des branches.
- Une branche peut se spécialiser en membre.
- Un membre peut produire un pied, une pince ou une racine.
- Certaines excroissances n'ont qu'une fonction décorative.
- Les organes sensoriels apparaissent aux endroits dégagés.
- Les accessoires récupérés s'accrochent aux branches compatibles.

Tu obtiens des résultats cohérents sans devoir décider manuellement de chaque détail.

---

# 2. Les algorithmes génétiques peuvent-ils réellement créer des morphologies fonctionnelles ?

Oui. C'est même un domaine de recherche relativement ancien.

## Karl Sims — Evolving Virtual Creatures

[Publication originale de 1994](https://www.karlsims.com/papers/siggraph94.pdf)

Karl Sims faisait déjà évoluer simultanément la morphologie et le comportement de créatures virtuelles dans un environnement physique tridimensionnel.

Les créatures étaient évaluées sur leur capacité à réaliser certaines tâches, puis les meilleures configurations participaient aux générations suivantes. [karlsims.com](https://www.karlsims.com/papers/siggraph94.pdf?utm_source=chatgpt.com#page=1)

Le principe est très proche de ce que tu imagines.

```mermaid
flowchart TD
    A["Population de créatures aléatoires"] --> B["Construction des corps articulés"]
    B --> C["Simulation physique"]
    C --> D["Évaluation des résultats"]
    D --> E["Sélection des individus intéressants"]
    E --> F["Mutations et croisements"]
    F --> B
    E --> G["Catalogue de créatures validées"]
```

## Evolution Gym

[GitHub — EvolutionGym/evogym](https://github.com/EvolutionGym/evogym)

Ce projet fournit un environnement de recherche permettant de faire évoluer conjointement la morphologie et le contrôleur de robots souples.

Il constitue une bonne référence pour comprendre comment associer le corps d'une créature à sa capacité de déplacement. Sa simulation est toutefois différente de ton environnement 3D Rapier. [GitHub](https://github.com/EvolutionGym/evogym?utm_source=chatgpt.com)

J'ai également trouvé un développeur sur Reddit qui décrit un système d'apprentissage par renforcement permettant à des créatures de morphologies arbitraires d'apprendre à marcher en quelques minutes selon ses propres mesures.

[Reddit — Any creature morphology learns to walk via RL](https://www.reddit.com/r/proceduralgeneration/comments/1qgo5oe)

C'est prometteur, mais ses résultats déclarés ne constituent pas une garantie de performance dans ton contexte. [where should I start?](https://www.reddit.com/r/proceduralgeneration/comments/1qgo5oe?utm_source=chatgpt.com)

## Le problème des algorithmes génétiques classiques

Si tu demandes à 10 000 créatures d'évoluer pour devenir les plus rapides possible, tu risques de voir apparaître progressivement des morphologies très similaires.

Les plus efficaces vont dominer la population.

Tu peux également obtenir des comportements complètement absurdes :

- Une créature qui avance en tombant continuellement sur la tête.
- Une autre qui se propulse avec ses bras.
- Une autre qui exploite des imperfections du moteur physique.
- Une créature qui tremble tellement qu'elle finit par se déplacer.
- Un organisme réduit à une roue.

Certaines de ces anomalies peuvent être amusantes dans ton jeu. Mais tu dois pouvoir les sélectionner volontairement.

Il existe justement une approche qui me semble particulièrement adaptée.

---

# 3. MAP-Elites — L'algorithme que je choisirais

[Publication — Illuminating Search Spaces by Mapping Elites](https://arxiv.org/abs/1504.04909)

MAP-Elites appartient à une famille d'algorithmes appelée **Quality Diversity**.

Son objectif est de trouver une grande diversité de solutions performantes en conservant les meilleurs individus dans différentes régions de l'espace de recherche. [arxiv.org](https://arxiv.org/abs/1504.04909?utm_source=chatgpt.com)

Dans ton cas, tu pourrais rechercher simultanément :

- Le meilleur petit bipède rapide.
- Le meilleur gros bipède lent.
- Le meilleur quadrupède massif.
- Le meilleur organisme rampant.
- Le meilleur ennemi capable de poursuivre un véhicule dans les dunes.
- Le meilleur ennemi capable de retrouver son équilibre après un choc.

### Exemple de grille d'exploration

| Morphologie | Très petite | Petite | Moyenne | Grande | Gigantesque |
|---|---|---|---|---|---|
| Bipède | Radis | Navet | Flétri | Poireau | Saguaro |
| Quadrupède | Bulbe | Betterave | Courge | Potiron | Souche |
| Hexapode | Graine | Ronce | Parasite | Araignée | Mangrove |
| Roulante | Noix | Chardon | Buisson | Meule | Colosse |
| Serpentiforme | Germe | Liane | Racine | Vrille | Rhizome |

Chaque case peut contenir plusieurs excellentes créatures ayant des qualités différentes.

L'algorithme ne cherche donc plus à fabriquer un ennemi universellement optimal.

Il cherche à remplir un bestiaire.

**Pour un jeu vidéo, c'est beaucoup plus intéressant.**

---

# 4. Ce que je construirais pour Raptor Drive

Je créerais un véritable outil indépendant de génération de créatures.

Nom de travail :

## Le Jardin des horreurs

Un laboratoire accessible depuis une page de développement :

`?creature-lab`

Il utiliserait directement Three.js, Rapier et les conventions de ton projet.

L'objectif serait de pouvoir :

- Générer instantanément une créature.
- Modifier son génome.
- Visualiser son squelette.
- Visualiser ses colliders.
- Modifier ses proportions.
- Ajouter ou retirer des membres.
- Tester sa marche.
- Tester sa course.
- Tester sa capacité à poursuivre Pete.
- Lui tirer dessus.
- Lui foncer dessus avec un Raptor.
- Générer cent variantes.
- Faire évoluer les variantes intéressantes.
- Sélectionner les meilleurs résultats.
- Exporter les créatures validées vers le jeu.

Je ne commencerais pas par intégrer directement les nouveaux monstres au désert.

Le laboratoire serait ton outil de fabrication et de validation artistique, utilisable pendant toute la durée du développement.

---

# 5. Définir les règles biologiques de tes monstres

Pour rester cohérent avec la direction 1B, 2D et 3B que tu as choisie, je repartirais de l'idée d'une plante parasite ayant colonisé le désert.

Je lui donnerais un nom provisoire.

## Le Chiendent

Une plante initialement développée pour retrouver les réserves d'eau souterraines.

Ses racines ont acquis la capacité de reproduire les formes de vie qu'elles rencontrent.

Mais cette imitation est imparfaite.

Le Chiendent peut :

- Produire des silhouettes humanoïdes.
- Imiter des animaux.
- Coloniser des carcasses.
- Utiliser des objets comme protection.
- Former des colonies.
- Développer de nouveaux organes.
- Fusionner plusieurs organismes.
- S'adapter au terrain.

Cela justifie naturellement la génération procédurale.

Et surtout, tu peux conserver des créatures franchement rigolotes le jour et découvrir des choses beaucoup plus inquiétantes dans certaines régions.

## Une règle commune à toutes les créatures

Chaque monstre doit visuellement posséder :

1. **Un cœur végétal** — une graine, un bulbe ou une fleur parasite.
2. **Une structure racinaire** — ses membres, son squelette et ses articulations.
3. **Une enveloppe** — écorce, feuilles, fibres ou chair végétale.
4. **Une fonction biologique** — courir, bondir, rouler, protéger, attraper.
5. **Éventuellement des objets récupérés** — qui racontent son origine.

Ainsi, même deux créatures radicalement différentes pourront appartenir à la même famille.

# 6. Les huit grandes architectures anatomiques

Je ne partirais pas sur un générateur complètement libre capable de connecter n'importe quel membre à n'importe quelle articulation.

Je définirais plusieurs architectures corporelles compatibles avec leurs propres règles de locomotion.

| Architecture | Membres | Déplacement | Comportement après collision |
|---|---:|---|---|
| Bipède | 2 jambes, 0 à 4 bras | Marche, course | Ragdoll humanoïde |
| Quadrupède | 4 pattes | Trot, galop | Rotation, basculement |
| Hexapode | 6 pattes | Marche alternée | Repli des pattes |
| Arachnéenne | 8 pattes | Déplacement latéral | Effondrement radial |
| Rampante | 2 à 6 bras | Traction au sol | Projection désarticulée |
| Serpentiforme | 4 à 12 segments | Ondulation | Fouet, enroulement |
| Roulante | 0 à 4 appendices | Rotation | Rebond et roulement |
| Bondissante | 2 grandes pattes | Sauts successifs | Compression et rebond |

Chaque architecture peut ensuite subir des mutations considérables.

## Quelques premières espèces que j'imagine

### Le Flétri

Le remplaçant du zombie classique.

- Bipède.
- Tête constituée d'un bulbe.
- Membres maigres.
- Démarche légèrement désynchronisée.
- Chaussures et vêtements récupérés.
- Un coup de revolver pour les plus fragiles.

Il doit être très peu coûteux pour pouvoir former des hordes importantes.

### La Betterave de combat

- Quadrupède.
- Corps extrêmement massif.
- Petites pattes.
- Feuilles retombant sur son visage.
- Charge en ligne droite lorsqu'elle aperçoit un véhicule.
- Roule sur plusieurs mètres après une collision.

### Le Chardon

- Corps sphérique.
- Branches épineuses.
- Suit naturellement les pentes.
- Peut former des groupes de plusieurs dizaines d'individus.
- Se fait projeter comme une balle lorsqu'il est percuté.

### Le Faucheur

- Deux jambes extrêmement longues.
- Corps ridiculement petit.
- Grandes branches servant de bras.
- Enjambe les obstacles.
- Peut passer au-dessus de certains véhicules.

Le plaisir serait de percuter ses jambes avec une 205 et de le voir se plier sur le toit.

### La Mygale des stations-service

- Six ou huit racines articulées.
- Corps constitué autour d'un vieux bidon.
- Yeux dissimulés sous une plaque métallique.
- Se déplace latéralement.
- Se cache sous les véhicules abandonnés.

### Le Rampant

- Aucun membre inférieur.
- Deux énormes bras.
- Se propulse en prenant appui sur le sol.
- Peut se hisser sur le capot.

### Le Rhizome

- Longue succession de bulbes.
- Racines latérales.
- Ondulation dans le sable.
- Peut traverser la route sur plusieurs mètres.
- Se déforme autour du véhicule lorsqu'il est percuté.

### Le Faux Livreur

Une variante particulièrement inquiétante.

- Silhouette approximativement humanoïde.
- Uniforme récupéré.
- Carton dans les bras.
- Tête cachée sous une casquette.
- Semble attendre au bord de la route.

Quand Pete s'arrête, le carton s'ouvre et plusieurs racines en sortent.

Il y a quelque chose de beaucoup plus mémorable là-dedans qu'un simple zombie.

---

# 7. À quoi ressemblerait le génome d'une créature ?

Je séparerais impérativement six catégories de données.

| Génome | Responsabilité |
|---|---|
| Anatomie | Structure du squelette |
| Morphologie | Dimensions et proportions |
| Locomotion | Manière de se déplacer |
| Physique | Masse, articulations et souplesse |
| Apparence | Enveloppe visuelle et accessoires |
| Comportement | Agressivité et réactions |

Exemple simplifié d'une définition TypeScript :

```ts
interface CreatureGenome {
  version: number;
  seed: number;

  anatomy: {
    plan: BodyPlan;
    spineSegments: number;
    legPairs: number;
    armPairs: number;
    tailSegments: number;
  };

  body: {
    length: number;
    width: number;
    height: number;
    curvature: number;
    asymmetry: number;
    centerOfMass: number;
  };

  limbs: {
    upperLength: number;
    lowerLength: number;
    thickness: number;
    footSize: number;
    kneeDirection: number;
    spread: number;
  };

  gait: {
    stride: number;
    cadence: number;
    lift: number;
    phaseOffset: number;
    sway: number;
    bounce: number;
  };

  physics: {
    density: number;
    stiffness: number;
    damping: number;
    flexibility: number;
    restitution: number;
  };

  appearance: {
    plant: PlantSpecies;
    bark: BarkType;
    palette: number;
    leaves: number;
    thorns: number;
    accessories: Accessory[];
  };

  behavior: {
    aggression: number;
    awareness: number;
    courage: number;
    packAffinity: number;
  };
}
```

Pour les architectures complexes, il faudra compléter cela par un arbre explicite de segments et d'articulations.

Un même génome doit permettre de reconstruire :

- Le modèle 3D.
- Le squelette.
- Les articulations.
- Les volumes de collision.
- Les limites de rotation.
- Les animations.
- Les variantes de niveau de détail.

C'est un point fondamental.

**Le squelette visuel et le squelette physique doivent provenir de la même description anatomique.**

Autrement, tu vas passer ton temps à corriger des jambes flottantes, des collisions mal positionnées et des monstres qui se déforment de façon incohérente.

---

# 8. Comment obtenir des morphologies aléatoires qui se tiennent ?

Il faut combiner plusieurs techniques.

## A. Une grammaire anatomique

Elle définit ce qui est autorisé.

Par exemple, pour un quadrupède :

- Une colonne centrale obligatoire.
- Une paire de membres antérieurs.
- Une paire de membres postérieurs.
- Des points d'attache distincts.
- Une longueur de jambe permettant d'atteindre le sol.
- Des articulations ayant des limites plausibles.
- Des membres qui ne se traversent pas au repos.

Le générateur peut choisir librement les proportions dans ces limites.

## B. Des mutations corrélées

Une erreur serait de tirer toutes les dimensions indépendamment.

Si tu augmentes la taille du corps de 40 %, certaines caractéristiques doivent évoluer conjointement.

| Mutation | Adaptations associées |
|---|---|
| Corps plus lourd | Membres plus épais, appuis élargis |
| Jambes plus longues | Foulées plus longues |
| Corps très haut | Centre de masse et équilibre adaptés |
| Tête massive | Cou renforcé |
| Plusieurs paires de jambes | Phases de marche adaptées |
| Grande queue | Compensation de l'équilibre |
| Corps sphérique | Capacité à rouler |
| Morphologie très large | Rotation plus lente |

Ces contraintes permettront de conserver des silhouettes cohérentes tout en ayant énormément de variété.

## C. Des L-systems pour la partie végétale

Les systèmes de Lindenmayer sont particulièrement intéressants pour produire des structures ramifiées.

Je les utiliserais pour :

- Les racines.
- Les branches.
- Les excroissances.
- Les ramifications de bois.
- Les antennes végétales.
- Les réseaux de lianes.
- Les fleurs parasites.

Des travaux existent d'ailleurs sur l'évolution de créatures virtuelles générées à partir de L-systems. [ScienceDirect](https://www.sciencedirect.com/science/article/pii/S0097849301001571?utm_source=chatgpt.com)

Les ramifications décoratives ne nécessitent pas chacune une simulation physique indépendante.

Une racine peut être visuellement très détaillée tout en étant animée par deux ou trois os.

## D. Une génération de surface organique

Pour éviter l'apparence d'un assemblage de primitives, je testerais plusieurs méthodes :

- Tubes à rayon variable le long de courbes.
- Profils de révolution déformés.
- Superellipsoïdes.
- Géométries basées sur des champs de distance signés.
- Fusion de volumes par *smooth union*.
- Génération de maillage par Marching Cubes ou Surface Nets.
- Bruit procédural de faible amplitude.
- Couleurs de sommets.

Je privilégierais les formes contrôlées et peu coûteuses pour les membres.

Les méthodes volumétriques plus lourdes seraient réservées à la fabrication hors ligne de certains noyaux et corps organiques.

---

# 9. Faire marcher tout ce petit monde

Il existe trois grandes approches.

| Technique | Qualité potentielle | Coût CPU | Flexibilité |
|---|---:|---:|---:|
| Animations précalculées | Bonne | Très faible | Moyenne |
| Animation procédurale + IK | Très bonne | Modéré | Très élevée |
| Ragdoll actif motorisé | Excellente si bien réglé | Élevé | Très élevée |
| Contrôleur neuronal appris | Variable | Variable | Très élevée |

Je combinerais les trois premières.

## La locomotion procédurale

Pour chaque patte, le système connaît :

- Sa position naturelle.
- Sa longueur maximale.
- Sa position actuelle.
- Sa prochaine position d'appui.
- Le temps restant avant son prochain pas.

Lorsque la créature avance, les pieds déjà posés restent momentanément fixes dans le monde.

Quand une patte atteint sa limite de confort, elle se soulève et vient chercher une nouvelle position.

La cinématique inverse calcule ensuite l'orientation des articulations.

Cela permet aux créatures de marcher naturellement sur :

- Les dunes.
- Les pentes.
- Les routes.
- Les rochers.
- Les bordures.
- Les terrains irréguliers.

### Les différentes démarches

| Morphologie | Cycle de locomotion |
|---|---|
| Bipède | Alternance gauche/droite |
| Quadrupède lent | Appuis successifs |
| Quadrupède rapide | Paires diagonales |
| Hexapode | Deux groupes de trois pattes |
| Octopode | Groupes alternés ou vagues successives |
| Serpent | Onde progressive |
| Bondissant | Compression, propulsion, réception |
| Roulant | Rotation pilotée par la vitesse |

Chaque créature peut ensuite modifier son cycle grâce à son génome.

Deux quadrupèdes possédant la même structure peuvent avoir des démarches radicalement différentes.

L'un est lourd et presque pataud.

L'autre avance avec des mouvements secs et nerveux.

---

# 10. Les collisions automobiles — Le point crucial

J'ai relu plus précisément ton implémentation actuelle.

Tu as déjà une excellente base dans :

- [src/ragdoll.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/ragdoll.ts)
- [src/impact.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/impact.ts)
- [src/zombies.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/zombies.ts)

Ton système actuel réalise notamment :

- Une détection anticipée des collisions.
- Des tests de volumes balayés contre les parties du véhicule.
- Une identification du membre touché.
- Une projection différenciée des parties du corps.
- Des articulations physiques.
- Des limites de rotation.
- Une détection continue des collisions.
- Une gestion du relâchement des muscles après l'impact.

**Je conserverais absolument cette philosophie.**

En revanche, ton implémentation est actuellement très liée à l'anatomie humanoïde.

Dans `ragdoll.ts`, tu définis explicitement les parties anatomiques.

```ts
['Hips', 'Spine1', 0.17, -1, 12],
['Spine1', 'Neck', 0.19, 0, 20],
['Neck', 'Head', 0.13, 1, 5],
```

Avec ensuite les bras, avant-bras, cuisses et jambes gauche/droite.

Dans `zombies.ts`, certains calculs supposent également un torse situé à une hauteur fixe de 81 cm et utilisent des marges communes pour les collisions.

Cela va devoir évoluer pour accueillir une betterave quadrupède ou un serpent de huit mètres.

## Un ragdoll généré à partir du génome

Je remplacerais progressivement cette anatomie rigide par une description générique.

```ts
interface AnatomySegment {
  id: string;
  parent: number;

  role:
    | 'core'
    | 'head'
    | 'spine'
    | 'leg'
    | 'arm'
    | 'tail'
    | 'root';

  shape: 'capsule' | 'sphere' | 'box';

  radius: number;
  length: number;
  mass: number;

  joint: {
    type: 'hinge' | 'ball' | 'fixed';
    minAngle: number;
    maxAngle: number;
    stiffness: number;
    damping: number;
  };
}
```

Le système de collision demande simplement à la créature de fournir ses segments anatomiques actifs.

Il ne doit plus avoir besoin de savoir si elle possède deux jambes ou huit.

## La transition physique

```mermaid
flowchart TD
    A["Créature animée"] --> B["Détection du véhicule"]
    B --> C["Recherche du premier membre touché"]
    C --> D["Capture de la pose actuelle"]
    D --> E["Activation du ragdoll Rapier"]
    E --> F["Impulsion sur le membre touché"]
    F --> G["Propagation entre les articulations"]
    G --> H{"Créature encore viable ?"}
    H -->|Oui| I["Récupération et reprise de marche"]
    I --> A
    H -->|Non| J["Immobilisation ou dispersion"]
```

La transition doit préserver la pose, la vitesse linéaire et, autant que possible, la vitesse angulaire des membres.

C'est ce qui évitera qu'une créature revienne brièvement dans une pose neutre au moment de se faire percuter.

## Je donnerais des personnalités physiques aux espèces

| Créature | Masse de gameplay indicative | Réaction à un impact |
|---|---:|---|
| Petit radis | 4 kg | Projection lointaine |
| Chardon | 8 kg | Rebond et roulement |
| Flétri | 30 kg | Désarticulation souple |
| Faux livreur | 45 kg | Carton qui s'ouvre, objets dispersés |
| Faucheur | 65 kg | Jambes balayées, torse qui bascule |
| Betterave | 120 kg | Rotation lourde |
| Potiron blindé | 250 kg | Résistance et basculement |
| Souche géante | 800 kg | Modification perceptible de la trajectoire |

Valeurs à régler comme paramètres de gameplay, sans prétention de réalisme biologique.

Je jouerais également sur l'élasticité.

Une racine flexible peut fouetter le toit du véhicule après l'impact.

Une courge peut éclater en plusieurs morceaux.

Un chardon peut rebondir sur trois voitures successives.

Une créature couverte de ferraille peut perdre son blindage progressivement.

C'est là que tu peux réellement créer un défouloir physique mémorable.

---

# 11. Comment faire fonctionner les algorithmes génétiques concrètement ?

Je proposerais un processus de fabrication en plusieurs étapes.

## Étape 1 — Génération d'une population

Pour chaque famille anatomique, générer par exemple 256 génomes initiaux.

Chaque génome est soumis à des contrôles rapides :

- Dimensions valides.
- Points d'attache valides.
- Absence d'intersection majeure.
- Centre de masse plausible.
- Membres capables d'atteindre le sol.
- Budget de triangles respecté.
- Budget d'articulations respecté.

Les créatures invalides sont immédiatement éliminées ou réparées.

## Étape 2 — Tests de locomotion

Faire évoluer les créatures dans une simulation indépendante, sans rendu graphique.

Chaque individu réalise des épreuves.

| Épreuve | Mesure |
|---|---|
| Terrain plat | Distance parcourue en dix secondes |
| Demi-tour | Temps nécessaire pour changer de direction |
| Pente | Capacité à monter une inclinaison donnée |
| Dunes | Stabilité sur terrain irrégulier |
| Obstacle | Franchissement d'une petite marche |
| Poursuite | Capacité à rejoindre une cible mobile |
| Bousculade | Résistance à une perturbation |
| Chute | Capacité à retrouver une posture valide |
| Collision automobile | Stabilité et qualité de la réaction |

Pour une locomotion principalement cinématique, il faudra mesurer les erreurs de pose, le glissement des pieds et les positions d'appui. Une vitesse imposée par le contrôleur ne prouve pas qu'une morphologie saurait marcher physiquement.

## Étape 3 — Fonction de qualité

Exemple de pondération à expérimenter :

| Critère | Poids |
|---|---:|
| Stabilité anatomique | 20 % |
| Qualité de locomotion | 20 % |
| Adaptation au terrain | 15 % |
| Cohérence des articulations | 15 % |
| Réaction physique aux collisions | 15 % |
| Coût de simulation | 10 % |
| Régularité des mouvements | 5 % |

La diversité serait assurée principalement par l'archive MAP-Elites.

## Étape 4 — Mutation

Exemples de mutations :

- Allonger les tibias de 8 %.
- Réduire la largeur du torse.
- Augmenter la courbure du dos.
- Déplacer les points d'attache.
- Modifier la cadence de marche.
- Modifier la souplesse des articulations.
- Ajouter une excroissance.
- Modifier la forme d'un bulbe.
- Augmenter la taille des pieds.
- Inverser le sens de flexion d'une articulation compatible.

Je commencerais par faire évoluer les proportions et les démarches au sein de chaque famille.

Les mutations modifiant la topologie elle-même arriveraient ensuite.

Croiser directement une créature à huit pattes avec un bipède implique beaucoup plus de complexité que de faire varier les proportions de deux quadrupèdes compatibles.

## Étape 5 — Sélection artistique humaine

C'est important.

L'algorithme peut déterminer qu'une créature est stable et rapide.

Il ne sait pas nécessairement qu'elle est hilarante, attachante ou inquiétante.

Dans le laboratoire, je prévoirais une galerie de 16 ou 24 créatures animées simultanément, avec des actions simples :

- Conserver.
- Écarter.
- Générer des variantes.
- Croiser deux individus compatibles.
- Verrouiller certaines caractéristiques.
- Modifier uniquement l'apparence.
- Modifier uniquement la démarche.
- Tester une collision.

Tu pourrais même verrouiller la silhouette d'un spécimen intéressant et laisser l'algorithme optimiser sa démarche.

Ce système d'évolution interactive me semble particulièrement adapté à ton projet personnel.

---

# 12. Est-ce qu'il faut utiliser du machine learning ou du reinforcement learning ?

Je distinguerais clairement les différentes technologies.

| Technologie | Intérêt pour ton projet | Priorité |
|---|---|---|
| Génération procédurale contrainte | Fondamentale | Immédiate |
| Génération déterministe par graine | Fondamentale | Immédiate |
| Cinématique inverse | Très élevée | Immédiate |
| Grammaire anatomique | Très élevée | Immédiate |
| L-systems | Élevée | Immédiate |
| Algorithme génétique | Très élevée pour explorer | Deuxième phase |
| MAP-Elites | Excellente pour la diversité | Deuxième phase |
| Sélection interactive | Excellente pour la DA | Deuxième phase |
| Apprentissage par renforcement | Intéressant pour certains monstres | Expérimental |
| Génération de mesh par IA | Accessoires et recherches | Facultative |
| Réseau neuronal pour chaque ennemi | Faible intérêt initial | À repousser |

Je ne consacrerais pas immédiatement plusieurs semaines à entraîner des réseaux neuronaux pour faire marcher des radis.

En revanche, pour un boss doté de huit grandes racines articulées qui doit poursuivre Pete dans des dunes, l'apprentissage par renforcement pourrait devenir une expérience particulièrement intéressante.

---

# 13. Préserver les performances sur ton Intel UHD 620

C'est le point sur lequel je serais le plus strict avec Claude.

Ton système actuel utilise déjà une stratégie intelligente avec trois catégories :

- Les ennemis proches et animés individuellement.
- Les foules éloignées rendues par instanciation.
- Les corps physiques activés après collision.

Je conserverais cette approche en ajoutant des niveaux de simulation.

## Des niveaux de détail indépendants

| Distance indicative | Rendu | Animation | Physique |
|---|---|---|---|
| 0–12 m | Modèle détaillé | IK complète | Volumes articulés prêts à tester |
| 12–35 m | Modèle intermédiaire | Procédurale simplifiée | Volumes simplifiés |
| 35–80 m | Modèle léger | Animation précalculée | Volume global |
| 80–250 m | Très basse définition | Animation GPU instanciée | Aucune simulation individuelle complexe |
| Au-delà | Silhouettes ou groupes | Animation minimale | Aucune |

Avec une exception importante pour les voitures rapides.

À 300 km/h, tu parcours environ 83 mètres par seconde.

Une créature située à 35 mètres devant le véhicule peut être percutée en moins d'une demi-seconde.

Il faudra donc promouvoir les créatures situées dans le couloir de collision prévisionnel du véhicule, indépendamment de leur distance visuelle.

## Les budgets que je proposerais

Ce sont des objectifs initiaux à vérifier par benchmark.

| Ressource | Budget cible |
|---|---:|
| Créatures actives individuelles | 60, comme actuellement |
| Créatures en IK détaillée | 8 à 12 |
| Ragdolls complexes simultanés | 6 à 12 |
| Segments physiques actifs de ragdolls | Environ 120 maximum au départ |
| Créatures lointaines | Plusieurs centaines par instanciation |
| Triangles d'un ennemi proche | 1 500 à 4 000 |
| Triangles d'un ennemi éloigné | 150 à 500 |
| Matériaux par ennemi courant | 1 |
| Textures par famille | Atlas partagé |

Je remplacerais également la simple limite actuelle de douze cadavres par un budget complémentaire portant sur le nombre réel de segments physiques.

Douze créatures sphériques et douze araignées à huit pattes ne coûtent absolument pas la même chose.

## Le piège de la génération totalement unique

Si chaque créature possède une géométrie et un squelette uniques, tu risques de perdre une grande partie des avantages de ton système actuel d'instanciation dans [crowd.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/crowd.ts).

Ce système précalcule déjà les positions et les normales des sommets pour différentes poses d'animation.

Il faut absolument préserver cette capacité.

Je distinguerais donc trois niveaux de variété.

| Niveau | Quantité initiale | Méthode |
|---|---:|---|
| Architectures anatomiques | 8 | Conçues et contrôlées |
| Morphologies validées | 48 à 96 | Générées et sélectionnées hors ligne |
| Apparences individuelles | Plusieurs milliers | Variations légères à l'exécution |

Les variations en jeu pourraient concerner :

- La couleur.
- La taille globale.
- Les proportions dans des plages compatibles.
- La phase d'animation.
- La cadence.
- Les motifs.
- Certaines excroissances.
- Les accessoires compatibles.
- Le niveau de dessèchement.

Il faudrait conserver un nombre limité de modèles différents simultanément dans une même zone pour maintenir un bon regroupement des appels de rendu.

**Tu peux donner l'impression d'un écosystème infiniment varié sans calculer une anatomie entièrement nouvelle pour chaque ennemi rencontré.**

---

# 14. Donner une véritable cohérence biologique au désert

Je ne générerais pas chaque créature indépendamment avec une graine totalement aléatoire.

J'introduirais une notion de population locale.

Chaque région possède un patrimoine génétique dominant.

```mermaid
flowchart TD
    A["Graine du désert"] --> B["Génome du biome"]
    B --> C["Colonie locale"]
    C --> D["Famille dominante"]
    D --> E["Mutations individuelles"]
    E --> F["Apparence et comportement"]
```

## Exemple de répartition

| Environnement | Adaptations |
|---|---|
| Grandes dunes | Pattes larges, formes roulantes, couleurs sable |
| Désert rocheux | Corps bas, carapaces, membres puissants |
| Plaine de sel | Organismes blanchis, cristaux, silhouettes fines |
| Canyon | Créatures grimpantes et racines agrippantes |
| Zone volcanique | Écorces sombres, fissures lumineuses |
| Oasis | Couleurs vives, fleurs gigantesques, spores |
| Décharge | Organismes utilisant de la ferraille |
| Dépôt logistique | Cartons, sangles, palettes et vêtements récupérés |

Une horde doit ressembler à une famille.

Tu reconnais une espèce commune, avec des individus plus grands, plus gros, plus rapides ou plus dégénérés.

C'est beaucoup plus crédible que quarante monstres visuellement sans rapport entre eux.

## Une idée de progression particulièrement intéressante

Les colonies pourraient conserver la mémoire des interactions avec le joueur.

Par exemple :

- Pete écrase systématiquement les petites créatures d'une région.
- Lors des visites suivantes, les populations comportent davantage de variantes lourdes ou bondissantes.
- Pete utilise beaucoup le revolver.
- Les colonies produisent progressivement davantage de variantes protégées par de la ferraille.
- Pete rétablit l'irrigation d'une région.
- Certaines mutations agressives disparaissent au profit de formes moins hostiles.

Il n'est pas nécessaire de faire tourner un véritable algorithme génétique en permanence pour cela.

Tu peux simplement modifier progressivement les probabilités d'apparition des génomes déjà validés.

Et cela rejoint exactement ce qui fonctionne si bien avec Gilbert.

**Le monde se souvient du comportement du joueur et s'adapte.**

---

# 15. Le plan de développement que je proposerais à Claude

Je découperais ce chantier en quatre grandes phases.

## Phase 1 — Construire le laboratoire

| Lot | Objectif |
|---|---|
| 0 | Auditer l'architecture actuelle des zombies, ragdolls et foules |
| 1 | Étudier les projets GitHub identifiés et leurs licences |
| 2 | Créer la page indépendante Creature Lab |
| 3 | Définir le format du génome et les graines reproductibles |
| 4 | Créer un générateur d'anatomies génériques |
| 5 | Créer un visualiseur des squelettes et colliders |
| 6 | Générer les enveloppes végétales organiques |

**Résultat attendu :** pouvoir générer visuellement des dizaines de créatures différentes et modifier leurs proportions.

## Phase 2 — Les faire vivre

| Lot | Objectif |
|---|---|
| 7 | Locomotion bipède |
| 8 | Locomotion quadrupède |
| 9 | Locomotion hexapode et arachnéenne |
| 10 | Locomotion roulante et rampante |
| 11 | Adaptation au terrain par IK |
| 12 | Animation secondaire des feuilles, branches et accessoires |
| 13 | Génération automatique des ragdolls |
| 14 | Tests de collisions avec les véhicules |
| 15 | Réactions aux tirs du revolver |

**Résultat attendu :** des monstres capables de poursuivre Pete et d'être percutés de manière crédible.

## Phase 3 — L'évolution artificielle

| Lot | Objectif |
|---|---|
| 16 | Simulation sans rendu graphique |
| 17 | Génération de populations initiales |
| 18 | Validation anatomique automatique |
| 19 | Mesure de locomotion et de stabilité |
| 20 | Mutations et croisements |
| 21 | Implémentation de MAP-Elites |
| 22 | Galerie de sélection artistique |
| 23 | Constitution du catalogue de génomes validés |

**Résultat attendu :** Claude peut générer plusieurs centaines de candidats, éliminer automatiquement les spécimens invalides et te présenter les résultats les plus intéressants.

## Phase 4 — Industrialisation et intégration dans le jeu

| Lot | Objectif |
|---|---|
| 24 | Génération hors ligne des modèles optimisés |
| 25 | Création des LOD |
| 26 | Précalcul des animations lointaines |
| 27 | Instanciation GPU compatible avec les foules |
| 28 | Gestion des populations par biome |
| 29 | Intégration progressive aux événements |
| 30 | Remplacement des zombies et Uruk-hai |
| 31 | Benchmarks et tests de non-régression |

---

# 16. Ce que je ferais concrètement en premier

Je commencerais par une expérience volontairement limitée à trois familles.

| Famille | Pourquoi |
|---|---|
| **Le Flétri bipède** | Valider le remplacement de tes zombies actuels |
| **La Betterave quadrupède** | Valider une anatomie réellement différente |
| **La Mygale racinaire hexapode** | Valider la généricité du squelette et des articulations |

Pour chacune :

- 20 morphologies générées.
- Une dizaine de paramètres anatomiques modifiables.
- Une véritable enveloppe végétale.
- Une démarche adaptée.
- Un mode de visualisation des articulations.
- Une simulation de collision automobile.
- Une réaction au revolver.
- Une génération par graine reproductible.

Puis je mettrais les trois dans une petite arène avec Pete et son Raptor.

Si tu arrives à générer soixante créatures convaincantes, reconnaissables, physiquement cohérentes et amusantes à percuter, tu auras validé la partie la plus risquée du projet.

C'est seulement ensuite que j'introduirais MAP-Elites pour explorer automatiquement des milliers de combinaisons supplémentaires.

## Ma conclusion

Je pense que tu as davantage intérêt à investir du temps dans **un générateur de vie extraterrestre végétale** que dans la recherche de centaines de modèles 3D gratuits ou la génération individuelle de monstres par Meshy.

Tu n'as pas besoin d'un GPU d'entraînement coûteux pour commencer. TypeScript, Three.js, Rapier, des simulations hors ligne et des algorithmes évolutionnaires suffisent pour explorer cette direction.

Et il y a une perspective que je trouve particulièrement séduisante pour ton jeu.

Aujourd'hui, lorsqu'on génère un nouveau désert, on découvre une géographie différente.

Demain, lorsqu'on générera un nouveau désert, on pourrait également découvrir **une branche différente de l'évolution du Chiendent**, avec des espèces locales, des morphologies rares, des comportements particuliers et des aberrations biologiques que le joueur n'a encore jamais rencontrées.

La génération procédurale deviendrait alors une véritable raison de recommencer une partie.
