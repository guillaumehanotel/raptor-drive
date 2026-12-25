# En faire un jeu d’aventure : critique et propositions

Analyse extérieure du jeu, collée telle quelle le 25/12/2026 · Rien de ce qu’elle propose n’est encore codé ni décidé.

---

J'ai parcouru le [dépôt de Raptor Drive](https://github.com/guillaumehanotel/raptor-drive), une partie du code, les idées archivées, les propositions de multijoueur, de physique, de villes et surtout ton très long document sur [Le dernier livreur](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/idees-dernier-livreur.md).

Je vais être assez critique, parce que je pense que tu sous-estimes le potentiel de ce que tu as déjà développé.

**Tu as construit un monde dans lequel il pourrait se passer énormément de choses, mais dans lequel le joueur a finalement très peu de choses à faire.**

Et je pense que la meilleure évolution possible serait de faire de Raptor Drive un véritable jeu d'aventure indépendant, avec une identité suffisamment forte pour qu'on puisse le reconnaître sur une capture d'écran.

Mon analyse repose sur le code et tes documents de conception. Je n'ai pas pu éprouver personnellement les sensations de conduite en jouant.

# 1. Le diagnostic actuel

## Tu as déjà largement assez de contenu pour commencer à faire un vrai jeu

Quand on regarde le dépôt, c'est assez impressionnant pour un projet personnel.

| Système existant | Potentiel ludique inexploité |
|---|---|
| 18 véhicules avec des physiques différentes | Classes de personnages, compétences, stratégies |
| Six déserts procéduraux | Régions avec leurs propres règles |
| Trains fonctionnels | Braquages, poursuites, embarquement |
| Tempêtes de sable | Expéditions, survie, phénomènes surnaturels |
| Hordes de zombies | Diversion, manipulation, défense de convois |
| Radio dynamique | Enquêtes, communication, narration interactive |
| Cycle jour/nuit | Transformation du monde |
| 14 mystères rares | Quêtes secrètes, mythologie |
| Installations destructibles de Gilbert | Énigmes physiques, réactions en chaîne |
| Prickly Pete | Véritable protagoniste jouable |
| Génération par graine | Rejouabilité, défis communautaires |
| Chariot élévateur et nacelle | Interactions avec l'environnement |

Tu as déjà davantage de matière première que nécessaire.

En revanche, dans [`mission.ts`](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/mission.ts), la réussite d'une étape repose essentiellement sur cette condition :

```ts
Math.hypot(target.x - x, target.z - z) < target.radius + 20
```

Tu arrives dans une zone, l'objectif est accompli.

Que tu sois arrivé en marche arrière, en traversant une tempête, après avoir fait six tonneaux ou en ayant tranquillement suivi la route ne change pratiquement rien au résultat.

C'est là que se trouve ton problème principal.

## Mon évaluation du game design

Notes subjectives sur la conception actuelle, indépendamment de la qualité technique.

| Dimension | Note |
|---|---:|
| Variété du monde | 9/10 |
| Potentiel de l'univers | 9/10 |
| Liberté du joueur | 8/10 |
| Curiosité des premières minutes | 8/10 |
| Interactions avec le monde | 3/10 |
| Profondeur des décisions | 2/10 |
| Sentiment de progression | 2/10 |
| Attachement émotionnel | 2/10 |
| Rejouabilité à long terme | 3/10 |
| Potentiel après refonte | 9/10 |

Actuellement, la principale récompense de l'exploration est de découvrir ce que tu as développé.

Une fois que le joueur a compris ce que le générateur est capable de produire, une partie de la magie risque de disparaître.

---

# 2. La meilleure mécanique de ton jeu est probablement Gilbert

Et je suis très sérieux.

J'ai regardé [`src/gilbert/catalogue.ts`](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/gilbert/catalogue.ts).

Gilbert possède déjà :

- Une mémoire persistante.
- Une personnalité.
- Des réactions au comportement du joueur.
- Des surprises rares.
- Une escalade dans ses réponses.
- Une relation implicite avec le joueur.
- Une récompense à la curiosité.
- Une forme de progression invisible.

Après cinq destructions consécutives, il renforce ses installations. À la 25e, il utilise du béton. À la 50e, il prend le volant.

Et surtout, personne ne demande au joueur de détruire ses caisses.

Il le fait parce qu'il en a envie.

Puis il recommence parce qu'il veut savoir ce que Gilbert va inventer.

**C'est exactement ce que tu devrais chercher à reproduire à l'échelle du jeu entier.**

Imagine que tous les personnages, toutes les factions et certains phénomènes naturels possèdent cette capacité à se souvenir de toi.

---

# 3. Ce que j'emprunterais aux meilleurs jeux

Je ne chercherais pas à reproduire leurs univers. Je chercherais à comprendre pourquoi leurs mécaniques donnent envie de continuer à jouer.

| Jeu | Ce que je retiendrais | Application à Raptor Drive |
|---|---|---|
| **Clair Obscur: Expedition 33** | Maîtrise du timing, compositions, émotion | Contres en conduite, équipements combinables, compagnons |
| **Outer Wilds** | La connaissance comme progression | Comprendre les phénomènes du désert |
| **Hades** | L'échec fait avancer les personnages | Chaque retour au garage raconte quelque chose |
| **Zelda TOTK** | Liberté d'expérimentation physique | Assembler des véhicules et détourner des objets |
| **Death Stranding** | Le trajet constitue le défi | Chargement, terrain, infrastructures |
| **Pacific Drive** | Attachement à son véhicule | Voiture unique, anomalies, garage |
| **Balatro** | Combinaisons de règles qui dégénèrent | Builds automobiles volontairement abusés |
| **Disco Elysium** | Personnages et conséquences | Dialogues, réputation, choix absurdes |
| **Subnautica** | Curiosité mêlée d'appréhension | Exploration de zones inquiétantes |
| **Elden Ring** | Découverte sans sollicitation permanente | Secrets monumentaux, boss facultatifs |
| **Red Dead Redemption 2** | Rencontres mémorables | PNJ récurrents qui évoluent |
| **Burnout 3** | Prise de risque récompensée | Conduite dangereuse, destruction spectaculaire |
| **SnowRunner** | Satisfaction de résoudre un problème physique | Treuil, remorquage, franchissement |
| **Inscryption** | Remise en question des règles | Le jeu cache une seconde nature |
| **Dredge** | Alternance entre tranquillité et inquiétude | Désert accueillant le jour, étrange la nuit |
| **Shadow of the Colossus** | Gigantisme et solitude | Machines colossales parcourant le désert |
| **Deep Rock Galactic** | Expéditions courtes et imprévisibles | Contrats procéduraux, équipement, extraction |
| **Mad Max** | Combat automobile et destruction | Attaque de convois, harpon, récupération |

Trois références me semblent particulièrement pertinentes pour toi.

*Outer Wilds* a été pensé pour encourager une exploration guidée par la curiosité du joueur. *Pacific Drive* articule son expérience autour des expéditions automobiles et du retour au garage. *Clair Obscur* donne au joueur une véritable capacité à renverser une situation par sa maîtrise de l'esquive et de la parade. [PlayStation.Blog](https://blog.playstation.com/2019/10/08/outer-wilds-launches-on-ps4-october-15/?utm_source=chatgpt.com)

Ces trois philosophies sont parfaitement compatibles avec ton projet.

---

# 4. Ma critique de tes idées actuelles

## Le convoyage

**Potentiel actuel — 5/10**

Livrer des caisses, gagner de l'argent, acheter un réservoir plus grand, recommencer.

C'est fonctionnel. C'est aussi extrêmement générique.

Le risque est de construire un Euro Truck Simulator simplifié dans un monde qui invite pourtant à faire des choses complètement déraisonnables.

Je conserverais la livraison comme prétexte à l'aventure.

Chaque cargaison devrait introduire une règle de gameplay.

| Cargaison | Particularité |
|---|---|
| Pièce montée de mariage | Le centre de gravité se déplace dans les virages |
| Glaces | Les zones ombragées ralentissent la fonte |
| Essaim d'abeilles | Les collisions rendent les abeilles progressivement agressives |
| Piano | Chaque bosse produit une note, certaines combinaisons déclenchent un événement |
| Bombe artisanale | Une fois armée, interdiction de descendre sous 70 km/h |
| Cercueil | Quelqu'un frappe occasionnellement depuis l'intérieur |
| Groupe électrogène | Alimente des infrastructures pendant le trajet |
| Œuf gigantesque | Sa créature mère suit le véhicule |
| Miroir | Montre dans son reflet des éléments invisibles normalement |
| Passager endormi | Il faut éviter de le réveiller |
| Cargaison non déclarée | Le joueur peut décider de l'ouvrir malgré les instructions |
| 400 ballons gonflés à l'hélium | La voiture devient progressivement plus légère |

Là, je commence à avoir envie de connaître la prochaine commande.

## Les grandes villes

**Potentiel actuel — 4/10**

Je comprends ton raisonnement dans [idees-villes.md](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/idees-villes.md). Les autoroutes doivent mener quelque part.

Mais une grande ville procédurale vide va surtout démultiplier la sensation de vide.

Je préférerais six villes radicalement différentes, avec chacune une raison d'exister.

| Ville | Concept |
|---|---|
| **La Verticale** | Une ville dont seuls les derniers étages dépassent du sable |
| **Le Rond-Point** | Une communauté entière construite autour d'un échangeur autoroutier |
| **Bellevue** | Une ville parfaitement entretenue, sans aucun habitant visible |
| **La Fosse** | Une ville souterraine accessible par une immense carrière |
| **Caravane** | Une ville mobile composée de centaines de véhicules assemblés |
| **Saint-Gilbert** | Une municipalité intégralement construite en caisses empilées |

Une seule de ces villes bien exploitée aurait davantage de valeur ludique que cinquante agglomérations génériques.

## La Curée, ton multijoueur

**Potentiel actuel — 6/10**

Le concept de voler les zombies des autres joueurs en les percutant peut être amusant.

Mais tu envisages déjà une architecture réseau relativement complexe pour une mécanique dont la profondeur reste à démontrer.

Je transformerais d'abord La Curée en un mode arcade solo, jouable contre des adversaires contrôlés par le jeu, avec des règles qui changent entre les manches.

J'y reviendrai pour le multijoueur.

## Le dernier livreur

**Potentiel narratif — 9/10**  
**Potentiel ludique dans sa forme actuelle — 5/10**

C'est clairement ta meilleure idée originale.

Un cactus mexicain en poncho, dernier livreur de boulangerie-pâtisserie dans un désert post-apocalyptique, confronté aux problèmes administratifs d'une entreprise qui continue de fonctionner après l'effondrement de la civilisation.

Ça possède une identité.

En revanche, cette phrase de ton document me dérange particulièrement :

> Tout se joue au volant. Rouler, choisir une direction, s’arrêter, repartir.

C'est une contrainte que tu t'es imposée et qui bride considérablement ton imagination.

Tu as déjà réfléchi à des personnages, à des rebondissements, à des intentions émotionnelles, à des dizaines de dialogues.

Mais que fait concrètement le joueur pendant que tout cela se déroule ?

Il conduit.

Le risque est de produire un excellent feuilleton radiophonique accompagné d'un simulateur de conduite.

Je conserverais ton univers et je remettrais complètement à plat son gameplay.

---

# 5. Les quatre directions ambitieuses que j'envisagerais

Avant de parler de fonctionnalités individuelles, il faut décider du type d'expérience que tu souhaites créer.

## Direction A — Le dernier livreur

*Death Stranding × Outer Wilds × Fallout*

Une aventure narrative dans laquelle tu dois reconnecter les communautés d'un désert après l'effondrement de la civilisation.

Tu explores les ruines, reconstruis des infrastructures, livres des marchandises, rencontres des personnages et découvres progressivement ce qui s'est passé.

Le monde reprend vie grâce à tes actions.

**Le joueur revient pour découvrir la suite et retrouver les personnages.**

## Direction B — Le garage de l'apocalypse

*Pacific Drive × Hades × Balatro*

Un roguelite automobile.

Tu pars du garage avec un véhicule relativement banal. Au cours de ton expédition, tu récupères des technologies improbables, des pièces détachées et des anomalies.

Au bout de vingt minutes, tu conduis une Peugeot 205 équipée d'un réacteur d'avion, d'un aimant industriel et d'une suspension capable de sauter par-dessus un train.

Tu essaies de rentrer vivant.

**Le joueur revient pour essayer de nouvelles combinaisons.**

## Direction C — Les géants du désert

*Shadow of the Colossus × Mad Max × Zelda*

D'immenses machines autonomes parcourent le désert depuis la disparition de leurs créateurs.

Tu dois les retrouver, les poursuivre, grimper dessus, comprendre leur fonctionnement et choisir de les détruire, de les réparer ou de les détourner.

Chaque machine constitue un donjon mobile.

**Le joueur revient pour découvrir la prochaine créature mécanique.**

## Direction D — Le désert qui se souvient

*Outer Wilds × Dredge × Inscryption*

Au premier abord, tout ressemble à ton jeu actuel.

Mais progressivement, des incohérences apparaissent.

Une station-service se déplace. Des empreintes de pneus apparaissent avant ton passage. Un animateur radio décrit ce que tu vas faire. Un véhicule identique au tien t'observe depuis les dunes.

Le joueur comprend que le monde possède des règles cachées qu'il peut apprendre à exploiter.

**Le joueur revient parce qu'il veut comprendre.**

### Mon classement

| Direction | Originalité | Fun immédiat | Longévité | Difficulté de production |
|---|---:|---:|---:|---|
| Le dernier livreur | 9 | 6 | 8 | Moyenne |
| Le garage de l'apocalypse | 8 | 10 | 10 | Moyenne |
| Les géants du désert | 10 | 9 | 8 | Très élevée |
| Le désert qui se souvient | 10 | 7 | 9 | Moyenne |

Personnellement, je combinerais les quatre, avec des proportions différentes.

- 40 % d'aventure et de personnages.
- 30 % de constructions et d'expérimentations automobiles.
- 20 % de mystères.
- 10 % de rencontres monumentales.

Avec cette direction, ton jeu pourrait réellement avoir sa propre personnalité.

---

# 6. Oui, il faut pouvoir sortir de la voiture

C'est probablement l'évolution qui ouvrirait le plus de possibilités.

Je ne chercherais pas à faire un GTA avec des armes, des passants et des centaines d'animations.

Je ferais de Pete un personnage dont les capacités complètent celles de la voiture.

## Le fait que Pete soit un cactus est une opportunité énorme

Pourquoi en faire simplement un conducteur avec un skin amusant ?

Exploite sa nature.

| Capacité | Gameplay |
|---|---|
| **S'enraciner** | Résister au vent, immobiliser un mécanisme, absorber de l'eau |
| **Se gonfler d'eau** | Prendre du poids pour activer des plaques de pression |
| **Se dégonfler** | Se glisser dans des passages étroits |
| **Se mettre en boule** | Dévaler les dunes à grande vitesse |
| **Projeter des épines** | Crever des pneus, déclencher un interrupteur distant |
| **Faire pousser un bras** | Atteindre une poignée inaccessible |
| **Fleurir** | Attirer certaines créatures |
| **Photosynthèse** | Récupérer de l'énergie au soleil |
| **Planter une bouture** | Laisser un point de retour ou un petit compagnon |
| **Se camoufler** | Se faire passer pour un cactus ordinaire |

Imagine une horde qui poursuit Pete.

Le joueur s'arrête brutalement, s'enracine, prend une pose de cactus parfaitement immobile.

Les zombies passent devant lui.

C'est visuellement drôle, cohérent avec le personnage, immédiatement compréhensible et exploitable dans plusieurs situations.

## La mécanique que je développerais absolument

### Le lancer de Pete

À pleine vitesse, tu peux éjecter Pete de son véhicule.

Il conserve l'inertie, traverse les airs, ouvre son poncho en guise de parachute et peut atterrir sur :

- Un train.
- Le toit d'un bâtiment.
- Une tour radio.
- Un camion ennemi.
- Une machine gigantesque.
- Une plateforme inaccessible.

Pendant ce temps, la voiture continue sa course.

Tu peux ensuite la rappeler grâce à une fonction de conduite autonome rudimentaire, avec tous les accidents que cela implique.

Rien que cette mécanique pourrait générer des dizaines de vidéos amusantes.

Et elle lie naturellement les deux formes de gameplay.

## La relation entre Pete et son véhicule

| En voiture | À pied |
|---|---|
| Vitesse | Précision |
| Traversée de grands espaces | Exploration des intérieurs |
| Protection | Vulnérabilité |
| Transport d'objets lourds | Manipulation d'objets |
| Destruction | Infiltration |
| Production d'électricité | Activation des mécanismes |

Le joueur devrait régulièrement se demander s'il peut résoudre un problème autrement qu'en descendant de sa voiture.

Et parfois réussir.

C'est cette liberté qui fait une grande partie du plaisir d'un jeu systémique.

---

# 7. Ce que je reprendrais spécifiquement de Clair Obscur

Je pense qu'il existe quatre enseignements particulièrement intéressants pour ton projet.

## A. La parade parfaite appliquée à la conduite

Dans *Expedition 33*, la maîtrise du timing permet de transformer une attaque adverse en opportunité de contre-attaque. [AUTOMATON WEST](https://automaton-media.com/en/tips/clair-obscur-expedition-33-how-to-get-the-hang-of-dodges-parries-jumps-and-gradient-counters/?utm_source=chatgpt.com)

Comment retrouver ce plaisir dans un jeu automobile ?

### Le contre automobile

Lorsqu'un obstacle ou une attaque arrive, plusieurs réponses sont possibles.

| Action | Résultat |
|---|---|
| Évitement classique | Le joueur ne subit aucun dégât |
| Esquive au dernier moment | Recharge partielle du boost |
| Contre parfaitement synchronisé | Renvoi de l'impact et accélération |
| Mauvais timing | Collision normale |

Quelques applications :

- Un véhicule ennemi essaie de te percuter latéralement. Tu contre-braques au dernier instant et le projettes hors de la route.
- Une onde de choc mécanique traverse le désert. Tu comprimes les suspensions au bon moment pour rebondir dessus.
- Une créature frappe le sol. Tu utilises l'impulsion pour être propulsé en hauteur.
- Un poursuivant te tire un projectile. Une impulsion électromagnétique parfaitement synchronisée le lui renvoie.

Le joueur débutant peut simplement esquiver.

Le joueur expérimenté peut transformer chaque danger en source de vitesse.

Tu obtiens une véritable courbe de maîtrise.

## B. Les Pictos et Luminas appliqués aux véhicules

C'est probablement la mécanique que j'emprunterais le plus volontiers dans son principe.

Je créerais des **reliques mécaniques** aux effets particuliers.

Chaque véhicule dispose de trois emplacements principaux et d'un budget limité pour des capacités supplémentaires maîtrisées.

Des exemples originaux :

| Relique | Effet |
|---|---|
| **Le mauvais payeur** | Chaque collision génère de l'argent, mais les réparations coûtent plus cher |
| **La roue de secours** | Le premier tonneau recharge intégralement le boost |
| **Le courant alternatif** | Alterner les dérapages gauche et droite augmente progressivement la puissance |
| **L'assurance tous risques** | Les dégâts reçus augmentent les prochains dégâts infligés |
| **Le plein soleil** | Le boost se recharge à la lumière du jour |
| **Le poids des regrets** | Plus le coffre est rempli, plus les collisions sont puissantes |
| **Le moteur à réaction** | Chaque saut augmente la puissance du prochain boost |
| **La priorité à droite** | Les impacts reçus sur le côté droit sont annulés à intervalles réguliers |
| **La marche arrière** | Reculer recharge une capacité de rembobinage |
| **Le dimanche** | Après dix secondes sans accélérer, la prochaine accélération est démesurée |
| **La franchise** | Le premier choc de chaque combat ne provoque aucun dégât |
| **La livraison express** | Les marchandises fragiles augmentent la vitesse maximale |

Le plaisir vient ensuite des synergies.

### Build « Catastrophe industrielle »

- Les collisions rechargent le boost.
- Le boost augmente les dégâts d'impact.
- Les objets détruits restaurent le blindage.

Tu construis un véhicule qui doit continuellement détruire quelque chose pour rester efficace.

### Build « Compagnie aérienne »

- Temps passé en l'air converti en énergie.
- Suspensions capables de sauter.
- Boost orientable en vol.
- Atterrissage parfait déclenchant une nouvelle impulsion.

Tu passes progressivement plus de temps en l'air que sur terre.

### Build « Livreur du dimanche »

- Les cargaisons augmentent la masse.
- La masse augmente les dégâts.
- Les dégâts augmentent la capacité de transport.

Une camionnette remplie de pains aux raisins finit par devenir l'arme la plus dangereuse du désert.

**Je laisserais volontairement certaines combinaisons devenir complètement absurdes.**

Dans un jeu solo, découvrir que l'on peut casser les règles est une excellente source de plaisir.

## C. Les compagnons qui changent ta façon de jouer

Tes personnages sont actuellement envisagés principalement comme des voix à la radio.

Je leur donnerais une existence mécanique.

| Compagnon | Personnalité | Capacité active |
|---|---|---|
| Gilbert | Ingénieur municipal susceptible | Déploie instantanément des constructions |
| Dédé | Ancien routier | Révèle un passage alternatif |
| Véra | Animatrice radio | Pirate les communications ennemies |
| Le Cousin | Ferrailleur opportuniste | Transforme les débris en équipement |
| Mireille | Responsable administrative | Réquisitionne un véhicule ou un ravitaillement |
| Une petite bouture | Cactus inexpérimenté | Reproduit la dernière capacité de Pete |

Tu ne peux embarquer qu'un ou deux compagnons selon le véhicule.

Ils discutent entre eux, réagissent à tes actions et débloquent progressivement des capacités.

Un trajet avec Gilbert et Mireille devrait donner une expérience différente d'un trajet avec Dédé et le Cousin.

## D. Savoir quand arrêter de faire des blagues

C'est particulièrement important pour ton univers.

*Clair Obscur* peut passer d'une situation complètement loufoque à un moment profondément mélancolique.

Tu peux parfaitement avoir un cactus mexicain, des pains au chocolat, un fonctionnaire obsédé par ses caisses et une histoire qui touche réellement le joueur.

Pour cela, il faut accepter des moments de silence.

Une station qui ne répond plus.

Un compagnon qui cesse de commenter tes accidents.

Une livraison qui n'a plus de destinataire.

Une table dressée pour quatre personnes dans une maison vide.

La radio qui continue d'émettre automatiquement une émission enregistrée des années auparavant.

L'humour rendra ces moments plus forts parce que le joueur se sera attaché à cet univers.

---

# 8. Le système qui donnerait envie de revenir tous les jours

## Un vrai garage que l'on peut visiter à pied

Je remplacerais progressivement le simple sélecteur de véhicules par un lieu physique.

Le dépôt de l'entreprise.

Au début, il est presque entièrement abandonné.

On y trouve :

- Un pont élévateur.
- Le Raptor.
- Une vieille machine à café.
- Une imprimante de bons de livraison.
- Une radio.
- Un tableau des commandes.
- Une chambre pour Pete.
- Un atelier condamné.
- Une porte de hangar gigantesque verrouillée.

Progressivement, le joueur ramène du matériel et des habitants.

Le garage devient son foyer.

### Ce que j'aimerais y retrouver

- Les véhicules récupérés physiquement garés.
- Les pièces rares exposées sur des étagères.
- Gilbert en train de construire quelque chose.
- Des photographies de mes aventures.
- Une carte du monde avec mes annotations.
- Des trophées provenant des boss.
- Des souvenirs offerts par les habitants.
- Les épaves de mes anciens véhicules.
- Un tableau avec mes records les plus absurdes.

Le joueur doit pouvoir regarder son garage après vingt heures et se souvenir de ce qu'il a vécu.

## Une boucle de jeu à plusieurs échelles

| Durée | Satisfaction recherchée |
|---|---|
| 5 secondes | Réussir un virage, un saut, un contre |
| 30 secondes | Découvrir une interaction inattendue |
| 3 minutes | Résoudre un problème ou une rencontre |
| 15 minutes | Réussir une expédition |
| 1 heure | Débloquer une nouvelle possibilité de gameplay |
| 5 heures | Transformer une région |
| 15 heures | Comprendre le mystère principal |
| Après la campagne | Expérimenter, optimiser, relever des défis |

Aujourd'hui, ton jeu travaille surtout les deux premières lignes.

### La boucle principale que je viserais

```mermaid
flowchart TD
    A["Retour au garage"] --> B["Choisir une expédition"]
    B --> C["Préparer véhicule et équipage"]
    C --> D["Explorer le désert"]
    D --> E{"Découverte imprévue"}
    E --> F["Prendre un risque supplémentaire"]
    F --> D
    E --> G["Rentrer avec ses trouvailles"]
    D --> H["Accident ou échec"]
    H --> I["Secours et conséquences"]
    I --> A
    G --> J["Modifier le véhicule et le monde"]
    J --> A
```

Le moment essentiel est celui où le joueur pourrait rentrer avec ce qu'il a récupéré, mais aperçoit quelque chose d'intrigant derrière une montagne.

Il décide de faire un dernier détour.

C'est ce « dernier détour » qui peut faire passer une session de quinze minutes à deux heures.

---

# 9. Faire du désert un véritable terrain d'expérimentation

Tu utilises déjà Rapier. J'exploiterais beaucoup plus sa dimension physique.

## Les outils universels

Je développerais quelques outils capables d'interagir avec énormément d'objets.

| Outil | Utilisations possibles |
|---|---|
| Treuil | Remorquer, renverser, franchir, arracher |
| Harpon | S'accrocher à un train, voler une cargaison |
| Électroaimant | Attirer des débris, désarmer un ennemi |
| Vérin hydraulique | Sauter, soulever, retourner |
| Câble électrique | Alimenter un bâtiment depuis la voiture |
| Bombe de peinture | Marquer un chemin, révéler des objets invisibles |
| Ventilateur industriel | Propulser Pete, dégager le sable |
| Ballons | Alléger un objet, faire flotter un véhicule |
| Colle industrielle | Assembler temporairement deux objets |
| Balise radio | Attirer, distraire, localiser |
| Pont déployable | Traverser un ravin, créer un tremplin |
| Ressort géant | Projeter des objets et des véhicules |

L'objectif est que ces outils soient compatibles entre eux.

### Exemple de situation

Un coffre-fort se trouve au sommet d'un bâtiment dont l'escalier s'est effondré.

Le joueur pourrait :

- Monter avec la nacelle.
- Utiliser un tremplin et s'éjecter.
- Accrocher le coffre au harpon et l'arracher.
- Faire tomber le bâtiment.
- Sauter depuis un train qui passe à proximité.
- Empiler les caisses de Gilbert avec le chariot élévateur.
- Attacher des ballons à Pete.

Tu as conçu un problème et plusieurs systèmes physiques.

Le joueur invente sa solution.

C'est beaucoup plus intéressant à long terme que de programmer une interaction dédiée « Appuyer sur E pour récupérer le coffre ».

---

# 10. Les boss que j'adorerais rencontrer dans ce jeu

Je donnerais à chaque région une présence monumentale reconnaissable à plusieurs kilomètres.

## 1. Le dernier TER

Un train de plusieurs kilomètres qui ne s'arrête jamais.

Il traverse le désert depuis l'effondrement.

Le joueur doit le poursuivre, monter à bord, traverser les wagons à pied et découvrir ce qui alimente encore la locomotive.

Chaque wagon constitue une petite épreuve différente.

Dans le dernier, un contrôleur demande à Pete son titre de transport.

## 2. La moissonneuse

Une machine agricole gigantesque qui avale tout ce qui se trouve sur son passage.

Les bâtiments, les véhicules, les zombies et les cactus disparaissent sous son mécanisme.

Pour l'arrêter, il faut pénétrer dans la machine pendant son fonctionnement et bloquer ses engrenages.

Une fois réparée, elle devient éventuellement un moyen de transport mobile.

## 3. Le roi des casseurs

Un énorme électroaimant mobile constitué de milliers de carcasses de voitures.

Pendant le combat, il aspire progressivement les pièces métalliques de ton véhicule.

Tu peux retourner cette capacité contre lui en lui faisant absorber des objets explosifs ou inutiles.

Le vélo devient soudainement un choix stratégique.

## 4. Le convoi funéraire

Une procession de véhicules noirs apparaît exclusivement la nuit.

Impossible de dépasser le premier véhicule par des moyens classiques.

Plus tu accélères, plus il accélère.

Il faut comprendre que le convoi reproduit certains comportements du joueur et exploiter cette règle.

## 5. Le château d'eau

Une structure gigantesque montée sur quatre jambes mécaniques.

Plusieurs villages dépendent de son approvisionnement.

Le joueur peut choisir de le détruire pour récupérer ses technologies ou de le remettre en fonctionnement.

Cette décision transforme durablement la région.

## 6. La tempête vivante

Une tempête de sable perpétuelle dont la trajectoire semble intentionnelle.

À l'intérieur :

- Des voitures flottent.
- Des bâtiments apparaissent puis disparaissent.
- La gravité change.
- Des voix provenant de la radio se matérialisent.
- Le terrain semble se répéter.

Le boss est un phénomène à comprendre et à traverser.

## 7. Gilbert

Après suffisamment de provocations, Gilbert quitte le dépôt.

Plusieurs heures plus tard, une silhouette rectangulaire apparaît à l'horizon.

Une forteresse roulante constituée de toutes les caisses qu'il a pu récupérer.

Chaque installation précédemment détruite par le joueur se retrouve intégrée à la forteresse.

Gilbert a littéralement construit le boss à partir de ton comportement.

Et si tu n'as jamais détruit ses installations, cette rencontre prend une forme complètement différente.

---

# 11. Trente idées supplémentaires de mécaniques

## Conduite et sensations

1. **Le surf sur les dunes** — Maintenir une trajectoire sur leur crête accumule une vitesse supplémentaire.

2. **L'aspiration extrême** — Suivre un train suffisamment longtemps permet de le dépasser à une vitesse normalement inaccessible.

3. **Les réceptions parfaites** — Orienter correctement la voiture pendant un saut évite toute perte de vitesse.

4. **Le boost à stockage physique** — Comprimer les suspensions dans une descente accumule une impulsion libérable.

5. **La conduite sur deux roues** — Permet de traverser des passages très étroits.

6. **Le rembobinage personnel** — Le véhicule revient cinq secondes en arrière pendant que le reste du monde continue d'avancer.

7. **Les pneus expérimentaux** — Adhérence aux murs, rebonds, flottabilité, glisse incontrôlable.

8. **Les changements de véhicule en mouvement** — Sauter d'une voiture à une autre pendant une poursuite.

## Exploration

9. **Les stations-service souterraines** — Elles apparaissent lorsque certaines tempêtes déplacent suffisamment de sable.

10. **Les cartes au trésor photographiques** — Retrouver un endroit grâce à une vieille photographie du paysage.

11. **Les fréquences radio directionnelles** — Orienter le véhicule pour trianguler un signal.

12. **Les routes invisibles** — Certaines routes apparaissent exclusivement dans les rétroviseurs.

13. **Les puits sans fond** — Descendre Pete avec un treuil pendant qu'un compagnon reste au volant.

14. **Les bunkers à plusieurs entrées** — Certaines nécessitent un petit véhicule, d'autres beaucoup de puissance.

15. **Les mirages accessibles** — Un mirage devient réel si le joueur comprend les conditions nécessaires.

16. **Les fossiles gigantesques** — Reconstituer progressivement la silhouette d'une créature ayant autrefois vécu dans le désert.

## Monde vivant

17. **Les conducteurs rivaux** — Ils se souviennent des précédentes rencontres et améliorent progressivement leur véhicule.

18. **Les villages qui déménagent** — Une communauté peut quitter son emplacement après une catastrophe.

19. **Les épaves persistantes** — Retrouver plusieurs jours plus tard le véhicule que tu as abandonné.

20. **Les rumeurs déformées** — Les événements provoqués par le joueur deviennent des histoires de plus en plus exagérées à la radio.

21. **Les animaux apprivoisables** — Certaines créatures suivent le véhicule et offrent des avantages.

22. **Les routes commerciales** — Une fois un trajet sécurisé, des véhicules autonomes commencent à l'emprunter.

23. **Les travaux de Gilbert** — Il construit de véritables infrastructures à partir des matériaux que tu lui fournis.

24. **Les secours inversés** — Un personnage précédemment sauvé vient te dépanner lors d'une future expédition.

## Absurdité assumée

25. **Le contrôle technique** — Une inspection administrative examine ton véhicule équipé de quatre réacteurs et refuse sa validation pour un feu de plaque défectueux.

26. **La guerre des viennoiseries** — Deux communautés refusent de commercer à cause d'un désaccord terminologique.

27. **Le klaxon musical** — Certaines machines répondent à des séquences sonores.

28. **Le GPS syndiqué** — Il exige une pause après un certain temps et refuse de calculer des itinéraires dangereux.

29. **Le véhicule possédé** — Il développe ses propres habitudes, refuse certaines routes et s'attache à un personnage.

30. **Le faux générique de fin** — Une mission administrative apparemment banale déclenche un générique avant qu'un personnage ne rappelle Pete pour une livraison oubliée.

---

# 12. L'idée narrative que je trouve la plus prometteuse pour ton jeu

## Et si le désert conservait les traces des anciennes parties ?

Ton système de génération par graine rend cette idée particulièrement intéressante.

Actuellement, on peut générer un nouveau désert.

Je transformerais cette fonctionnalité en élément narratif.

### Au début

Pete travaille dans une entreprise de livraison.

Le monde a subi une catastrophe dont personne ne parle vraiment.

La mission est simple. Rétablir les communications et ravitailler les survivants.

Tout semble normal, selon les standards de cet univers.

### Après quelques heures

Le joueur découvre une épave.

C'est exactement son premier véhicule.

Même couleur. Même équipement. Même autocollant.

Dans la boîte à gants, un bon de livraison porte son nom.

Mais il est daté de plusieurs années auparavant.

### Plus tard

Une tempête révèle un ancien dépôt.

Il ressemble au garage du joueur, avec une disposition légèrement différente.

Sur le tableau des commandes figurent les noms de personnages qu'il vient de rencontrer.

Certains sont barrés.

Dans un bureau, une cassette contient un message de Pete à son intention.

### La révélation

Chaque fois qu'une tempête majeure traverse le désert, le monde se recompose.

Les routes changent. Les villes se déplacent. Les habitants oublient une partie de leur vie.

Quelques objets persistent.

Les bons de livraison.

Les installations municipales.

Les transmissions radio.

Et certaines plantes particulièrement résistantes.

Pete, en tant que cactus, conserve progressivement ses souvenirs d'un monde à l'autre.

### Le rôle de l'entreprise

L'entreprise de livraison est la dernière organisation capable de maintenir un lien entre les différentes versions du monde.

Ses procédures administratives absurdes ont accidentellement permis de préserver l'histoire de la civilisation.

Les numéros de commande, les archives, les signatures, les bons de retour et les consignes permettent de retrouver les personnes qui ont existé avant chaque catastrophe.

Le joueur comprend pourquoi Mireille insiste autant sur la conservation des documents.

Et pourquoi Gilbert reconstruit inlassablement ses installations.

### Le dilemme final

Le joueur découvre comment empêcher définitivement le désert de se recomposer.

Mais cela figera le monde dans son état actuel.

Certains personnages disparus ne reviendront jamais.

D'autres existent uniquement grâce aux précédentes recompositions.

Faut-il accepter ce monde ou tenter d'en générer un meilleur ?

---

Ce qui m'intéresse dans cette proposition, c'est qu'une fonctionnalité technique existante, la génération procédurale, devient progressivement le sujet même du jeu.

La touche permettant de changer de monde prend une tout autre dimension.

Et le joueur pourrait commencer une nouvelle partie avec une compréhension complètement différente des premières heures.

---

# 13. Une mécanique encore plus ambitieuse — Jouer avec ses anciennes parties

C'est peut-être mon idée préférée de toute cette réponse.

Tu évoques déjà les véhicules fantômes pour les contre-la-montre.

Pousse le concept beaucoup plus loin.

## Les échos

Le jeu enregistre certaines actions importantes de tes précédentes expéditions.

Lors d'une nouvelle expédition, tu peux temporairement rappeler une ancienne version de Pete.

Cette version reproduit ses actions.

### Exemple

Une immense porte nécessite deux véhicules positionnés simultanément sur deux plaques éloignées.

Tu effectues une première tentative.

Tu roules jusqu'à la première plaque et tu stationnes.

Tu recommences.

Ton ancien véhicule apparaît et reproduit le trajet précédent.

Pendant ce temps, tu te diriges vers la seconde plaque.

La porte s'ouvre.

### Autres possibilités

- Utiliser son ancienne voiture comme tremplin.
- Organiser un braquage avec trois versions de soi-même.
- Faire diversion pendant qu'un ancien Pete transporte une cargaison.
- Se synchroniser pour percuter simultanément plusieurs points faibles d'un boss.
- Organiser une course contre toutes ses anciennes tentatives.
- Faire déclencher un mécanisme à distance par sa précédente version.

Tu obtiens des énigmes coopératives jouables seul.

Et tu peux rattacher cette mécanique à l'histoire des différentes versions du désert.

Techniquement, je commencerais par des séquences courtes enregistrant les transformations du véhicule et quelques interactions explicitement autorisées. Rejouer arbitrairement toute une simulation physique serait beaucoup plus difficile et fragile.

---

# 14. Comment exploiter intelligemment les 18 véhicules

Je trouve dommage d'offrir immédiatement tous les véhicules dans un carrousel si tu souhaites développer une progression.

Je conserverais cet accès en mode libre, avec une logique différente en aventure.

Chaque véhicule pourrait se découvrir dans une situation mémorable.

| Véhicule | Fonction particulière | Déblocage possible |
|---|---|---|
| Raptor | Polyvalence, remorquage | Véhicule de départ |
| 205 GTI | Agilité, passages étroits | Gagner une course clandestine |
| Moto | Infiltration, franchissement | Retrouver un ancien livreur |
| Vélo | Silence, insensibilité aux pannes moteur | Trouvé dans un village isolé |
| Tuk-tuk | Transport de compagnons | Aider un chauffeur |
| Chariot élévateur | Manipulation de charges | Libérer un entrepôt |
| Nacelle | Exploration verticale | Réparer un chantier |
| Véhicule ultra-rapide | Traversée des zones instables | Récupérer une technologie expérimentale |

Je ferais également en sorte que certaines missions valorisent les véhicules les plus ridicules.

Une mission d'infiltration où les ennemis détectent tous les moteurs thermiques.

Le joueur regarde son garage rempli de véhicules surpuissants.

Il ressort le vélo.

C'est le genre de situation que l'on raconte après avoir terminé une partie.

---

# 15. Le multijoueur que je développerais en priorité

Avant une véritable synchronisation réseau en temps réel, je regarderais du côté du multijoueur asynchrone.

## Les autres livreurs

Chaque joueur existe dans sa propre version du désert, mais peut laisser des traces dans les parties des autres.

- Une rampe construite à un endroit difficile.
- Une caisse de secours.
- Un véhicule abandonné.
- Une photographie indiquant un lieu secret.
- Une cargaison à retrouver.
- Un record de saut.
- Une balise d'avertissement.
- Une infrastructure collective.

Imagine que ton véhicule tombe en panne en pleine tempête.

Tu aperçois une petite lumière au loin.

Un autre joueur a laissé un abri contenant une batterie.

Tu peux ensuite déposer quelque chose pour le prochain.

Cela donne une sensation de communauté sans nécessiter immédiatement une simulation physique multijoueur complète.

## Le défi hebdomadaire

Une même graine pour tout le monde, avec des règles particulières.

| Semaine | Défi |
|---|---|
| 1 | Livrer un gâteau sur 12 km avec une 205 sans frein |
| 2 | Traverser le désert uniquement en marche arrière |
| 3 | Réussir la plus longue distance sans toucher le sol |
| 4 | Transporter 200 caisses de Gilbert |
| 5 | Rejoindre une destination poursuivi par une tempête |
| 6 | Réaliser le plus gros accident avec un seul véhicule |
| 7 | Terminer une tournée à vélo dans un désert infesté |
| 8 | Construire le véhicule le plus rapide avec cinq pièces imposées |

Avec classements, fantômes et partage de replays.

## Et ensuite, le vrai multijoueur

Je verrais un potentiel énorme dans des missions coopératives à deux ou quatre.

- Un joueur conduit, un autre manipule la grue.
- Un joueur détourne une horde, un autre récupère une cargaison.
- Deux véhicules transportent une charge suspendue entre eux.
- Un joueur possède la carte, l'autre voit la route.
- Un convoi doit maintenir un camion frigorifique en fonctionnement.
- Deux équipes doivent récupérer le même objet physique.

La mission où deux joueurs transportent un piano suspendu entre leurs véhicules sur quinze kilomètres de dunes pourrait pratiquement constituer un jeu indépendant à elle seule.

---

# 16. Ce que je ne développerais surtout pas maintenant

| Fonctionnalité | Pourquoi je la repousserais |
|---|---|
| Jauge de faim | Entretien répétitif |
| Jauge de soif | Peu intéressante sans mécanisme spécifique |
| Essence obligatoire | Peut décourager l'exploration spontanée |
| Arbre de compétences de 100 niveaux | Beaucoup de contenu artificiel |
| 50 véhicules supplémentaires | Les 18 actuels sont encore sous-exploités |
| Villes procédurales gigantesques | Coût technique et risque de vide |
| Des centaines de dialogues enregistrés | Gameplay principal encore incertain |
| Inventaire complexe | Risque de transformer le jeu en gestion de menus |
| Économie réaliste | Peu adaptée à la liberté actuelle |
| Multijoueur massif | Coût disproportionné à ce stade |
| Crafting avec 40 ressources | Complexité sans bénéfice garanti |
| Monde encore plus grand | Tu disposes déjà de suffisamment d'espace |

Je me méfierais particulièrement de la tentation de reprendre tous les systèmes classiques des jeux de survie.

Ton jeu possède une certaine légèreté. Il serait dommage de la perdre.

---

# 17. Ce que je développerais concrètement en premier

Compte tenu de ton architecture Three.js, Rapier, du support mobile et des contraintes de performances que tu as rencontrées sur l'Intel UHD 620, je procéderais par prototypes indépendants.

Je ne lancerais aucune refonte massive du moteur à ce stade.

## Prototype 1 — Pete sort de sa voiture

**Objectif : vérifier si le changement d'échelle est amusant.**

- Entrer et sortir de tous les véhicules.
- Marcher et courir.
- Sauter.
- Se mettre en boule.
- S'éjecter en mouvement.
- Planer avec le poncho.
- Rappeler son véhicule.
- Monter sur des objets physiques.

Une petite zone de test avec un train, un bâtiment et des tremplins suffit.

## Prototype 2 — Le laboratoire de Gilbert

**Objectif : vérifier si le joueur s'invente lui-même des activités.**

- Treuil.
- Harpon.
- Ressort.
- Ballons.
- Chariot élévateur fonctionnel.
- Nacelle fonctionnelle.
- Objets transportables.
- Bouton de réinitialisation de la zone.

Pas de scénario. Pas de récompense.

Si, après trente minutes, tu continues à essayer de nouvelles bêtises sans que le jeu te demande quoi que ce soit, tu tiens quelque chose.

## Prototype 3 — Les builds automobiles

**Objectif : créer le goût de la partie supplémentaire.**

- Une quinzaine de reliques.
- Trois emplacements.
- Un choix parmi trois améliorations après certaines rencontres.
- Une expédition de quinze minutes.
- Un boss ou une extraction finale.

Chaque partie doit pouvoir produire une voiture sensiblement différente.

## Prototype 4 — Une véritable aventure

**Objectif : réunir les systèmes précédents.**

Une seule région, travaillée à la main autour d'une graine sélectionnée.

- Un dépôt.
- Une communauté.
- Trois personnages.
- Un mystère.
- Un train.
- Une machine gigantesque.
- Une dizaine de reliques.
- Trois livraisons spéciales.
- Une décision qui transforme la région.

Je viserais 45 à 60 minutes de jeu particulièrement soignées avant de généraliser la génération procédurale.

---

# 18. Le premier chapitre que j'imagine

## JPL — Jantes, Poussière & Liberté

### Chapitre 1 — Livraison avant 11 heures

L'écran est noir.

On entend une vieille imprimante matricielle.

Un bon sort lentement.

> **BON DE LIVRAISON N° 000001**
>
> Client — Maison de retraite Les Mimosas  
> Quantité — 48 croissants  
> Livraison impérative avant 11 h  
> Retard actuel — 14 ans, 3 mois et 6 jours

Le joueur prend le contrôle de Pete dans un entrepôt délabré.

Il découvre comment marcher, manipuler les objets et ouvrir la porte du garage.

Dehors, le désert à perte de vue.

À droite, Gilbert termine une pyramide de caisses.

Le Raptor bleu attend devant le quai.

La radio grésille.

> — Pete ? C'est Mireille. Tu peux me confirmer que t'as bien pris les deux cartons ? Parce que le logiciel me dit que t'en as pris trois.

Le joueur part.

Pendant le trajet, il aperçoit une immense structure métallique se déplacer derrière les dunes.

Aucune indication.

Il peut continuer ou aller voir.

Quelques kilomètres plus loin, le pont est effondré.

Plusieurs solutions sont possibles. Construire un tremplin, faire un détour, utiliser le treuil ou embarquer sur un train.

En arrivant aux Mimosas, le bâtiment semble vide.

Il faut descendre du véhicule.

À l'intérieur, toutes les tables sont dressées.

Une vieille dame attend près d'une fenêtre.

Elle regarde Pete.

> — Ah, enfin.
>
> — Vous avez changé de camion ?

Elle signe le bon.

Sur le comptoir, le joueur découvre une photographie.

La vieille dame, beaucoup plus jeune, pose devant la maison de retraite.

À côté d'elle, Pete.

Avec exactement le même poncho.

Devant exactement le même Raptor.

En retournant la photographie, une inscription.

> *Première livraison. Ne surtout pas oublier ce qu'on a trouvé sous le dépôt.*

Le joueur rentre.

Pendant son absence, Gilbert a reconstruit sa pyramide.

Cette fois, une caisse porte son nom.

À l'intérieur, une clé.

**Fin du premier chapitre.**

---

# 19. Ma recommandation finale

Si c'était mon projet, je conserverais deux expériences accessibles depuis l'accueil.

### Mode libre

Tout ce que tu as développé actuellement, enrichi de possibilités physiques, d'outils, de destruction et d'expérimentation.

Une immense boîte à jouets accessible immédiatement.

### Mode aventure — Le dernier livreur

Une campagne avec une progression, des personnages, des véhicules à découvrir, un garage à améliorer, des pouvoirs absurdes et un véritable mystère autour du désert.

Je définirais ensuite cinq piliers auxquels chaque nouvelle fonctionnalité devrait contribuer.

| Pilier | Promesse faite au joueur |
|---|---|
| **Liberté** | Je peux essayer des solutions auxquelles le développeur n'a peut-être pas pensé. |
| **Maîtrise** | Je deviens réellement meilleur en jouant. |
| **Curiosité** | Je ne sais jamais exactement ce que je vais trouver derrière la prochaine dune. |
| **Attachement** | Mes véhicules, mes compagnons et mon garage ont une histoire. |
| **Conséquences** | Le monde se souvient de ce que j'ai fait. |

Et si je devais retenir seulement **cinq nouveautés** parmi toutes celles proposées, ce seraient celles-ci :

1. **Pete jouable à pied, avec éjection en mouvement et poncho permettant de planer.**
2. **Des outils physiques universels permettant d'expérimenter librement.**
3. **Des reliques automobiles combinables inspirées de la philosophie de Clair Obscur et Balatro.**
4. **Un garage persistant qui devient progressivement un lieu de vie.**
5. **Un désert qui conserve les traces des anciennes parties et cache un véritable mystère.**

Tu as quelque chose d'assez rare entre les mains. Un univers suffisamment absurde pour autoriser presque toutes les mécaniques imaginables, et suffisamment solitaire et mélancolique pour raconter une histoire sérieuse.

Je ne chercherais plus à en faire un excellent simulateur de conduite.

**Je chercherais à en faire un jeu dont les joueurs racontent leurs aventures aux autres.**
