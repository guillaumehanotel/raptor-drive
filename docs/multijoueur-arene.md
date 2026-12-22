# Raptor Drive en ligne — La curée

Proposition de V1. Le premier test jouable doit permettre à Alice de pousser Bob hors de sa trajectoire, de lui voler un zombie et de voir le même résultat sur les deux écrans.

## Pourquoi abandonner le relais

Une graine peut reproduire le terrain initial. Elle ne dit ni qui a dévié l'autre, ni qui a percuté une cible en premier. Même avec un générateur aléatoire identique, les deux navigateurs prennent des décisions différentes dès que les conducteurs se séparent.

- Dans `src/zombies.ts`, `populate` dépend du conducteur et de son orientation. Un marcheur poursuit à moins de 35 m et disparaît au-delà de 172 m du conducteur. Bob pourrait perdre toute une horde parce qu'Alice s'éloigne.
- Dans `src/main.ts`, la boucle encadre un seul `world.step` avec les calculs pour une voiture. Répéter cette boucle par joueur avancerait le monde plusieurs fois. La roue de la radio ralentit même le temps local jusqu'à 25 %.
- Dans `src/vehicle.ts`, les roues et le châssis dépendent du modèle chargé. Dans `src/zombies.ts`, le test de frappe final dépend du squelette animé. Ce sont les deux dépendances à lever pour arbitrer sur serveur.
- Un relais de positions accepte une téléportation comme un déplacement. À 300 km/h, 120 ms représentent 10 m par voiture. L'interpolation reste utile pour le rendu, elle ne tranche aucun litige.

Conserver le lien d'invitation, WebSocket, le préchargement et l'interpolation. Identifier une partie par un code de salon indépendant de la carte. Vérifier la compatibilité du protocole et des données physiques à la connexion.

## Partie proposée

Paramètres à tester à deux avant d'ouvrir à quatre.

- 3 minutes, un Ranger identique par joueur, départs symétriques, 1 zombie écrasé = 1 point. Fin au bout de 10 800 pas à 60 Hz. Le dernier pas compte. Égalité assumée, classement puis revanche avec rotation des départs.
- Une casse désertique de 400 × 400 m. Piste périphérique rapide, traversée centrale plus courte, deux passages assez étroits pour se rabattre devant un rival. Sol plat, murs et épaves fixes pour commencer. Une seule description versionnée fournit les formes de collision, le décor et la mini-carte. Le solo conserve son désert.
- 40 zombies au départ. Toutes les 20 secondes, une sirène annonce trois secondes à l'avance l'ouverture d'une porte visible sur la carte. Une vague de 12 sort, dans la limite de 80 vivants. Alterner les portes, décaler les apparitions occupées et renouveler les petits groupes périphériques si le centre se vide. Aucun point pour un choc entre voitures. Le gain tactique vient de la trajectoire volée.
- Le serveur choisit les apparitions dégagées loin des voitures. Chaque zombie poursuit le conducteur accessible le plus proche dans son rayon, avec une marge avant de changer de cible pour éviter les oscillations. Points de passage autour des obstacles. Aucun recyclage lié à une caméra.
- Relevage sur demande après immobilisation ou retournement, emplacement libre proche validé par le serveur, délai entre usages. Pas de raccourci vers la prochaine vague. Garage et changement de monde indisponibles en manche. La radio reste locale et le chrono continue.

## Ordre de réalisation

### 1. Faire rouler deux voitures dans un processus Node sans écran

Créer `src/sim/` partagé et `server/` en TypeScript avec la même version verrouillée de Rapier que le navigateur. Extraire une fiche Ranger à partir du modèle préparé dans le jeu, comprenant ancrages, rayons, dimensions, décalages, masse et inertie. Comparer la fiche aux valeurs du constructeur actuel. Charger uniquement les données au démarrage serveur.

Isoler les forces, la suspension, le boost, les figures qui affectent la conduite et l'état interne nécessaire à leur reprise. Garder les modèles, phares, sons et inclinaisons visuelles dans le navigateur. Remplacer la dépendance au terrain complet par les requêtes de sol nécessaires. Imposer les réglages de conduite du salon. Réutiliser le calcul dans le solo derrière son adaptateur de terrain.

**Preuve** — rejouer accélération, freinage, dérapage et boost sur sol plat avant et après extraction. Comparer trajectoires et vitesses. Faire se heurter deux Ranger de face et de côté à vitesse maximale. Vérifier le franchissement des murs et activer la détection continue sur les châssis si nécessaire.

### 2. Arbitrer une cible disputée avant de construire le salon

Un monde Rapier par partie. À chaque pas serveur de 1/60 s, indépendamment des paquets reçus et des images affichées,

1. Valider les commandes de chaque pilote et mémoriser les poses initiales.
2. Avancer les marcheurs, appliquer les commandes à tous les véhicules, puis avancer Rapier une seule fois.
3. Pour chaque cible vivante, calculer les contacts sur le mouvement relatif pendant le pas. Réutiliser le principe de `sweptHit`. Remplacer la confirmation par squelette par un volume de torse standard contre le châssis orienté. Calibrer sur des passages rasants, sauts et virages. Conserver le seuil de 10 km/h du solo pour une frappe mortelle.
4. Filtrer les frappes admissibles avant de les classer par instant de contact dans le pas. En cas d'égalité exacte, départager par un tirage reproductible lié à la manche et à la cible. Résoudre chaque cible une fois, retirer son identifiant, incrémenter le score et publier un événement numéroté avec auteur, cible, point et impulsion.
5. Mettre à jour la manche et publier l'état si nécessaire. Sang, sons et corps projetés sont déclenchés par l'événement confirmé. Isoler ces corps de la physique de conduite.

**Preuve** — deux pilotes automatiques visent la même cible dans le même pas. Inverser l'ordre des joueurs doit conserver le vainqueur. Tester aussi le contact lent suivi d'un impact rapide, deux cibles dans un passage, une poussée qui fait manquer la cible et une frappe après le gong. Total des points égal au nombre de morts attribuées.

### 3. Jouer à deux par le réseau

Commencer avec une partie unique et deux navigateurs. Utiliser Node et WebSocket sécurisé en production. Conserver l'hébergement statique du client. Fréquences de départ à mesurer.

| Sens | Contenu |
| --- | --- |
| Client vers serveur | Entrées `DriveInput` numérotées à 60 Hz regroupées par deux à 30 Hz, demande de relevage, prêt, ping |
| Serveur vers client | À 20 Hz, numéro de pas, dernière commande appliquée par pilote, poses et vitesses, état de conduite nécessaire à la reprise, zombies vivants avec identifiants, scores et fin de manche |
| Serveur vers client | Événements de partie numérotés et état complet à la connexion ou à la reprise |

Le serveur associe la connexion à une place, borne les axes, rejette les séquences périmées, limite les files et applique au plus une commande par pilote et par pas. Une rafale de messages ne fait jamais avancer le temps. Après 200 ms sans entrée, couper les gaz et freiner. Aucun message client ne peut fixer position, vitesse, victime ou points.

Prédire immédiatement la conduite locale avec le moteur partagé. À réception, restaurer l'état confirmé, y compris les variables internes de conduite, puis rejouer les commandes non acquittées. Lisser les écarts visuels mineurs. Pour les chocs, utiliser des châssis adverses prédits à court terme depuis le dernier état reçu. Interpoler les modèles distants avec un tampon ajusté à la gigue, réduire ce retard à l'approche du contact. Mesurer l'écart visible au choc. Le serveur tranche sans rembobiner séparément le monde pour chaque joueur.

Dédupliquer les effets par identifiant de manche et d'événement. Les états complets réparent les scores et les listes de vivants. Si une connexion accumule du retard, cesser d'empiler les états et reprendre avec un état récent dès que la file se vide.

**Preuve** — deux navigateurs, une cible, un choc, un seul point. Refaire avec 40, 100 et 180 ms aller-retour, gigue et pertes simulées. Relever les corrections de position en conduite libre et lors des impacts. Vérifier que les affichages convergent, y compris après suspension d'un onglet.

### 4. Livrer la manche et l'hébergement

Ajouter le choix Solo / Arène, l'invitation, le préchargement, le départ après confirmation des pilotes, les vagues, le classement et la revanche. En cours de manche, réserver une place déconnectée 15 secondes avec jeton de reprise, immobiliser puis retirer le véhicule si nécessaire. Les nouveaux arrivants attendent la manche suivante. Afficher la perte de connexion. Une panne ne doit jamais poursuivre localement une partie classée.

Fournir un conteneur serveur, un contrôle de santé et un proxy HTTPS avec prise en charge WebSocket. Vérifier sur le Pi la configuration réseau et la cohabitation avec la radio avant publication. Mesurer à 2 puis 4 pilotes avec 80 zombies pendant dix manches. Suivre durée des pas, retard accumulé, mémoire, débit par client et files d'envoi.

**Critère de mise en ligne proposé** — 99 % des pas de calcul sous 12 ms pour un budget de 16,7 ms, sans dérive du chrono ni divergence du classement. Si le Pi sature, profiler les voisinages des zombies, la sérialisation et le nombre de salons. Limiter la capacité mesurée ou déplacer le serveur en conservant l'arbitrage central.

## Après la première partie

Évaluer d'abord le nombre de cibles disputées, le temps sans cible et l'avantage du joueur qui campe à une porte. Ajuster la taille de l'arène et les vagues. Ensuite seulement, ouvrir le garage avec des fiches physiques vérifiées, ajouter des obstacles destructibles persistants par manche ou générer des arènes bornées à partir d'une graine choisie par le serveur.

---

Le problème du plan précédent, c'est qu'il répond à « comment voir mes potes dans le désert ? » alors que la demande est **« comment jouer ensemble et se foutre sur la gueule ? »**

Et ça change complètement l'architecture.

J'ai examiné le code et rédigé un [plan technique et gameplay complet dans le dépôt](docs/multijoueur-arene.md).

# 1. Pourquoi le premier plan est foireux

| Proposition initiale | Problème |
|---|---|
| Serveur relais | Aucune autorité sur la partie |
| Véhicules fantômes | Impossible de bloquer ou de percuter un adversaire |
| Zombies locaux | Aucune compétition pour les mêmes cibles |
| Synchronisation des positions | Triche triviale et collisions incohérentes |
| Monde infini | Les joueurs risquent de passer leur temps à se chercher |
| Missions synchronisées | Complexité supplémentaire sans véritable interaction |
| Collisions pour plus tard | Il faudra revoir les fondations du réseau |

Le pire, c'est que les difficultés techniques les plus importantes sont précisément celles qu'il propose de repousser.

# 2. Ma proposition — RAPTOR DRIVE : LA CURÉE

Un mode multijoueur indépendant du solo, quelque part entre le derby automobile et la chasse aux zombies.

### Les règles

- **2 à 4 joueurs** pour commencer.
- **3 minutes** par manche.
- Une arène désertique de 400 × 400 mètres.
- 40 zombies initialement, jusqu'à 80 simultanément.
- Un zombie écrasé rapporte un point.
- Collisions physiques entre tous les véhicules.
- Classement en direct et revanche immédiate.

### Une carte conçue pour provoquer les rencontres

```text
┌─────────────────────────────────────┐
│          PISTE RAPIDE               │
│   ╭─────────────────────────────╮   │
│   │      CASSE       HANGAR     │   │
│   │        ███       ███        │   │
│   │           ╲     ╱           │   │
│   │            HORDE            │   │
│   │           ╱     ╲           │   │
│   │    RAMPE         STATION    │   │
│   │                             │   │
│   ╰─────────────────────────────╯   │
│          PISTE RAPIDE               │
└─────────────────────────────────────┘
```

Toutes les 20 secondes, une sirène annonce l'arrivée d'une nouvelle horde par une porte de l'arène.

Tout le monde fonce dessus.

Tu peux alors :
- Percuter ton adversaire pour lui faire rater la horde.
- Lui couper la route.
- Exploiter sa vitesse pour l'envoyer dans un mur.
- Attendre qu'il s'engage pour lui voler ses cibles.

**Les collisions deviennent une mécanique de jeu à part entière.**

La seed ? On s'en fout pour cette première version. Une excellente petite carte fixe fera largement l'affaire.

# 3. Un véritable serveur de jeu

```text
     NAVIGATEUR A             NAVIGATEUR B
    ┌──────────────┐         ┌──────────────┐
    │ Rendu Three  │         │ Rendu Three  │
    │ Commandes    │         │ Commandes    │
    │ Prédiction   │         │ Prédiction   │
    └──────┬───────┘         └──────┬───────┘
           │                        │
           └───────────┬────────────┘
                       │ WSS
             ┌─────────▼─────────┐
             │ SERVEUR NODE.JS   │
             │                   │
             │ Rapier     60 Hz  │
             │ Véhicules         │
             │ Collisions        │
             │ IA des zombies    │
             │ Apparitions       │
             │ Attribution kills │
             │ Scores et chrono  │
             │ Salons            │
             └───────────────────┘
```

Le serveur possède la vérité de la partie.

| Fonction | Serveur | Client |
|---|:---:|:---:|
| Physique automobile officielle | ✅ | |
| Prédiction de conduite | | ✅ |
| Collisions entre joueurs | ✅ | Prédiction |
| Déplacement des zombies | ✅ | Interpolation |
| Mort des zombies | ✅ | |
| Attribution des points | ✅ | |
| Chronomètre | ✅ | Affichage |
| Ragdolls et projections de sang | | ✅ |
| Graphismes et audio | | ✅ |

Les clients envoient leurs **commandes de conduite**. Le serveur calcule leurs conséquences.

# 4. Ce que j'ai trouvé dans ton code

Bonne nouvelle, on peut réutiliser une partie importante de l'existant.

### `src/vehicle.ts`

Le moteur physique Rapier est déjà là. En revanche, la construction physique du véhicule dépend actuellement du modèle 3D, notamment pour la position des roues et les dimensions du châssis.

Il faut extraire une définition physique indépendante du rendu.

### `src/zombies.ts`

C'est le gros chantier.

Actuellement, les zombies :

- Apparaissent autour du véhicule local.
- Poursuivent ce véhicule.
- Disparaissent au-delà de 172 mètres.
- Utilisent le squelette animé pour confirmer certains impacts.

Il faut transformer cette logique en simulation globale capable de gérer plusieurs conducteurs, avec des volumes de collision simplifiés côté serveur.

### `src/main.ts`

Le jeu utilise déjà une simulation à 60 Hz. Excellent point de départ.

Il faudra toutefois restructurer la boucle pour simuler tous les véhicules dans le même monde physique. Et supprimer en multijoueur le ralentissement temporel déclenché par la sélection de la radio.

# 5. Comment conserver une conduite réactive

C'est probablement le principal défi technique du projet.

À 300 km/h, une voiture parcourt **8,33 mètres en 100 ms**.

Attendre systématiquement la réponse du serveur rendrait la conduite désagréable.

Je partirais donc sur :

- Simulation serveur à **60 Hz**.
- Envoi des commandes à **30 Hz**.
- Envoi des états du monde à **20 Hz**.
- Prédiction immédiate du véhicule local.
- Réconciliation avec la simulation officielle.
- Prédiction à court terme des collisions avec les adversaires.

Ces fréquences sont des objectifs initiaux à valider en conditions réelles.

# 6. Le plan de développement

| Phase | Travail | Critère de réussite |
|---|---|---|
| **1** | Extraction de la physique partagée | Deux voitures se percutent sur un serveur sans écran |
| **2** | Simulation des zombies et arbitrage | Deux voitures visent le même zombie, un seul point est attribué |
| **3** | Réseau et prédiction | Deux navigateurs jouent ensemble avec collisions |
| **4** | Construction de l'arène | Première véritable partie jouable |
| **5** | Vagues, chrono et classement | Une manche complète avec vainqueur |
| **6** | Salons et invitations | Un ami rejoint via un lien |
| **7** | Docker et déploiement | Partie accessible depuis Internet |
| **8** | Optimisation | Quatre joueurs et 80 zombies sous charge réelle |

Le Pi reste un candidat intéressant pour l'hébergement. Sa capacité à maintenir cette simulation à 60 Hz devra être mesurée avant de promettre quatre joueurs.

# 7. Et ensuite, on peut vraiment s'amuser

Une fois cette architecture fonctionnelle, elle ouvre la porte à plusieurs modes.

| Mode | Concept |
|---|---|
| **La Curée** | Écraser le maximum de zombies |
| **Derby** | Dernier véhicule encore capable de rouler |
| **Extraction** | Ramasser des ressources et rejoindre une zone d'évacuation |
| **Infection** | Un joueur infecté doit percuter les autres |
| **Convoi** | Protéger collectivement un véhicule contre les hordes |
| **Survie** | Résister ensemble à des vagues toujours plus nombreuses |
| **Free Ride** | Retrouver le désert procédural en exploration libre multijoueur |

Le solo conserve son fonctionnement actuel.

---

**Ma recommandation est de commencer par la physique serveur et l'arbitrage des zombies.** La première démonstration doit prouver que deux joueurs peuvent physiquement se disputer une victime et obtenir un résultat incontestable.

J'ai consigné le plan détaillé dans **[docs/multijoueur-arene.md](docs/multijoueur-arene.md)**, avec l'architecture, les règles, le protocole réseau, les modifications du moteur et les tests d'acceptation.

Aucun code du jeu n'a été modifié à ce stade.
