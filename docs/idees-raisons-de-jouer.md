# Donner des raisons de jouer : bilan et dix chantiers

Analyse extérieure du jeu, collée telle quelle le 27/12/2026 · Rien de ce qu’elle propose n’est encore codé ni décidé.
Prolonge [le jeu d’aventure](idees-aventure.md), [Le dernier livreur](idees-dernier-livreur.md) et [les objectifs de jeu](idees-objectifs.md).
La partie 11 est une consigne prête à donner à Claude pour l’épisode pilote : elle n’a pas été lancée.
Avis révisé le même jour dans [Un monde fini à réhabiliter](idees-monde-aventure.md) : le monde d’abord, la campagne ensuite.

---

J'ai repris l'ensemble de Raptor Drive, les commits de la journée, les notes de game design, le scénario, les idées abandonnées ou différées et l'architecture actuelle.

La [version 15](https://github.com/guillaumehanotel/raptor-drive/commit/62eadf408148a2a9e30a77c52f7efd3d1041389c) a bien été publiée sur GitHub Pages à la suite du commit de 22h50.

**Je pense qu'il est temps de changer radicalement la nature des chantiers qu'on confie à Claude.** On a énormément travaillé sur les fondations du jeu. Maintenant, il faut travailler sur les raisons d'y jouer.

# 1. Le bilan de cette journée

Il y a eu environ cinquante commits aujourd'hui, en comptant les travaux préparatoires de la refonte.

| Chantier | État actuel |
|---|---|
| Refonte graphique des déserts | Déployée par défaut |
| Génération procédurale des paysages | Génération 5 |
| Vallées, volcans, lacs salés, forêts | Déployés |
| Lumière, atmosphère, ombres | Refondues |
| Mode photo | Déployé |
| Menu pause | Refondu |
| Paramètres | Réorganisés en six catégories |
| Bestiarium | Huit nouvelles espèces |
| Cohabitation avec le Chiendent | Déployée par défaut |
| Nouvelle décapotable rose | Déployée |
| Profils graphiques | Déployés |
| Historique des versions | Déployé |
| Mise à jour depuis l'accueil | Déployée |

En prenant davantage de recul sur les derniers jours, on dispose maintenant de :

- 18 véhicules.
- Six déserts.
- Un réseau routier procédural.
- Une météo dynamique.
- Un cycle jour/nuit.
- Des événements aléatoires.
- Quatorze mystères rares.
- 29 installations de Gilbert.
- Une radio avec des interventions contextuelles.
- Un moteur physique.
- Un personnage jouable à pied.
- Un revolver.
- Un poncho permettant de planer.
- Des créatures articulées.
- Des hordes.
- Des lieux à explorer.
- Une carte du monde.
- Plusieurs types de virées.
- Une compatibilité clavier, manette et tactile.

C'est considérable pour un projet aussi récent.

# 2. Le problème fondamental de JPL aujourd'hui

Imaginons que je découvre ton jeu demain.

### Après cinq minutes

Je découvre les voitures, je prends une dune à 200 km/h, j'explose les caisses de Gilbert.

### Après quinze minutes

Je découvre que Pete peut s'éjecter, planer, tirer, écraser des monstres. Je teste plusieurs véhicules.

### Après trente minutes

Je commence à explorer le désert, je découvre quelques installations, je traverse une tempête.

### Après une heure

Qu'est-ce que j'ai accompli ?

Qu'est-ce que j'ai obtenu ?

Qu'est-ce qui a changé dans mon monde ?

Qu'est-ce que j'ai envie de retrouver demain ?

C'est là que le projet présente encore une vraie faiblesse.

| Dimension | Mon évaluation actuelle |
|---|---:|
| Liberté | 9/10 |
| Richesse technique | 9/10 |
| Variété des systèmes | 9/10 |
| Direction artistique | 7/10 |
| Identité et humour | 8/10 |
| Exploration récompensée | 4/10 |
| Profondeur du gameplay à pied | 4/10 |
| Progression personnelle | 2/10 |
| Narration | 2/10 |
| Attachement au monde | 3/10 |
| Motivation à revenir | 4/10 |

Ces notes représentent mon appréciation du contenu et des systèmes disponibles. Je n'ai pas effectué une nouvelle session de jeu complète sur tablette.

# 3. Les dix grands chantiers que j'envisagerais

J'ai volontairement écarté les performances, le bestiaire et les améliorations graphiques secondaires.

| Chantier | Potentiel ludique | Autonomie cette nuit | Priorité |
|---|---:|---:|---|
| Le laboratoire de Gilbert et les outils physiques | 10/10 | Excellente | S |
| Le dernier livreur, première tournée | 10/10 | Très bonne | S |
| Le garage et la personnalisation automobile | 9/10 | Excellente | S |
| Les épaves et les trésors du désert | 9/10 | Excellente | S |
| Les grandes villes abandonnées | 9/10 | Moyenne | A |
| Les défis de conduite et fantômes | 8/10 | Excellente | A |
| Les reliques et combinaisons de pouvoirs | 9/10 | Bonne | A |
| Les catastrophes et boss environnementaux | 9/10 | Moyenne | A |
| Le désert qui se souvient | 10/10 | Moyenne | A |
| La vie à pied et les interactions environnementales | 8/10 | Très bonne | A |

Je vais développer les pistes qui me semblent les plus intéressantes.

---

# 4. Chantier A — Le laboratoire de Gilbert

**Inspirations : Just Cause, Tears of the Kingdom, Human Fall Flat, Teardown, Besiege.**

C'est le chantier que je privilégierais si tu veux te réveiller demain avec de nouvelles possibilités de faire absolument n'importe quoi.

J'ai retrouvé cette idée dans notre [document consacré au jeu d'aventure](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/idees-aventure.md).

On ne l'a toujours pas explorée.

## Le treuil

Pete obtient un treuil permettant de relier deux objets physiques.

Il peut notamment :

- Attacher une caisse à sa voiture.
- Remorquer une épave.
- Relier deux véhicules.
- Arracher une porte.
- Tracter un wagonnet.
- Renverser une tour.
- Se suspendre depuis un pont.
- Tirer une citerne sur une pente.
- Fabriquer une remorque improvisée.

Avec une corde visible, une tension maximale, un enroulement et une rupture spectaculaire.

## Le grappin

Un outil utilisable par Pete à pied.

- Se projeter vers un point haut.
- Se balancer sous une arche.
- S'accrocher à un véhicule en mouvement.
- Atteindre le toit d'un bâtiment.
- Attraper un objet éloigné.
- Enchaîner grappin, poncho et roulade.

Je trouve que ce serait particulièrement intéressant pour exploiter la verticalité de la nouvelle génération du terrain.

## Les accessoires physiques

| Accessoire | Effet |
|---|---|
| Ballon à hélium | Allège progressivement un objet |
| Propulseur | Applique une poussée directionnelle |
| Ressort | Éjecte ce qui le comprime |
| Aimant | Attire les objets métalliques proches |
| Ventouse | Assemble temporairement deux objets |
| Vérin | Pousse ou soulève une charge |
| Parachute | Ralentit une chute |
| Roulette | Transforme un objet en véhicule improvisé |

Imagine attacher quatre ballons à la décapotable rose, deux propulseurs à son coffre et partir dans le désert.

Ou monter sur une caisse tractée par sa propre voiture avant de la rappeler en sifflant.

## La décharge municipale de Gilbert

Un lieu physique accessible dans chaque monde, avec :

- Des rampes.
- Des grues.
- Des bascules.
- Des conteneurs.
- Des chaînes de dominos.
- Des épaves.
- Des tonneaux.
- Des ponts fragiles.
- Des outils.
- Un bouton de réinitialisation.

Un véritable terrain de jeu indépendant du scénario.

### Pourquoi j'aime particulièrement cette piste

Chaque outil supplémentaire multiplie les possibilités d'utilisation des outils précédents.

Les joueurs créent eux-mêmes des situations auxquelles nous n'avons pas pensé.

C'est aussi une excellente matière pour les vidéos, les captures et les défis entre amis.

**Risque :** développement physique potentiellement compliqué, particulièrement pour les interactions avec les véhicules à haute vitesse.

---

# 5. Chantier B — Le garage de Pete

**Inspirations : Pacific Drive, My Summer Car, Need for Speed Underground, Mad Max.**

C'est probablement le chantier le plus naturel pour un jeu dont l'identité repose encore majoritairement sur les voitures.

Aujourd'hui, les véhicules sont déjà très différents, mais ils restent essentiellement des choix dans un catalogue.

J'aimerais qu'un véhicule devienne **mon véhicule**.

## Un garage physique

Un ancien garage municipal perdu au milieu du désert.

Pete peut en faire le tour à pied, monter sur une plateforme, ouvrir la porte, allumer les lumières, observer sa voiture.

On y retrouverait :

- Un atelier mécanique.
- Un pont élévateur.
- Une radio.
- Une carte murale.
- Une étagère à trophées.
- Un bureau avec les bons de livraison.
- Une cour pour tester les véhicules.
- Un tableau des records.

Le joueur pourrait revenir ici après chaque expédition.

## La préparation automobile

Une partie du travail sonore est déjà prête dans le laboratoire audio du projet.

Il reste à donner une existence ludique à ces possibilités.

| Catégorie | Personnalisation |
|---|---|
| Moteur | Couple, puissance, régime, sonorité |
| Transmission | Propulsion, traction, intégrale |
| Suspension | Hauteur, fermeté, débattement |
| Pneus | Route, sable, franchissement, drift |
| Freins | Puissance, répartition |
| Échappement | Sonorité et apparence |
| Carrosserie | Peinture, décoration, accessoires |
| Équipement | Treuil, réservoir, éclairage, protection |

## Les préparations absurdes

Je ne partirais pas sur un simulateur mécanique hyperréaliste.

Je voudrais qu'on puisse fabriquer :

- Une 2CV équipée d'un V8.
- Un véhicule de franchissement surélevé de façon ridicule.
- Une décapotable équipée d'un pare-buffle de camion.
- Un tuk-tuk de dragster.
- Un pickup doté de huit projecteurs.
- Une voiture capable de rebondir sur ses suspensions.

Chaque modification devrait avoir une conséquence perceptible.

## Les essais

Un bouton permet de tester immédiatement la configuration avant de revenir au garage.

Des mesures :

- 0 à 100 km/h.
- 400 mètres départ arrêté.
- Vitesse maximale.
- Distance de freinage.
- Franchissement.
- Résistance aux impacts.

Et la possibilité d'enregistrer ses configurations.

### Ce que cela apporte

Une nouvelle motivation pour explorer le désert, récupérer des pièces et retrouver son véhicule le lendemain.

---

# 6. Chantier C — Les épaves, les trésors et l'exploration

C'est peut-être le chantier présentant le meilleur rapport entre difficulté et richesse apportée.

Aujourd'hui, j'ai examiné [`mission.ts`](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/mission.ts).

Une destination est essentiellement validée lorsque tu passes dans son périmètre.

Le jeu possède déjà des gares, des aérodromes, des parcs éoliens, des installations pétrolières, des décharges, des barrages…

Mais qu'est-ce que je peux réellement faire une fois arrivé ?

## Les épaves à fouiller

Chaque épave possède une petite histoire et éventuellement quelque chose à récupérer.

- Une pièce automobile.
- Une cassette.
- Une carte.
- Une photographie.
- Une relique.
- Une clé.
- Un message.
- Un objet totalement inutile mais drôle.

Certaines sont accessibles directement. D'autres demandent de résoudre un problème physique.

Exemples :

- Une voiture ensevelie dont seule l'antenne dépasse.
- Un coffre coincé derrière un wagon.
- Un avion suspendu entre deux rochers.
- Une citerne qui roule lorsqu'on s'approche.
- Une locomotive enfermée dans un tunnel.
- Une caravane au sommet d'un arbre pétrifié.

## Les chaînes de découvertes

Tu trouves une boîte à gants contenant :

> Si quelqu'un retrouve cette voiture, les clés du hangar sont dans le pot de fleurs derrière la station.

Tu retrouves la station plusieurs kilomètres plus loin.

Dans le hangar, une voiture particulièrement étrange attend depuis vingt ans.

Elle devient jouable.

## Le carnet de Pete

Un carnet illustré qui se remplit progressivement.

- Lieux découverts.
- Mystères observés.
- Photographies.
- Modèles rares.
- Objets retrouvés.
- Histoires reconstituées.
- Records de conduite.

La fonctionnalité de mémorisation des lieux existe déjà partiellement dans le projet.

## Les caches procédurales

Le plus intéressant serait que les secrets suivent la génération du monde.

Deux joueurs partageant la même graine pourraient chercher les mêmes trésors, échanger des coordonnées et se donner des indices.

C'est une première dimension sociale sans développer le multijoueur.

---

# 7. Chantier D — Les défis automobiles

**Inspirations : Forza Horizon, Trackmania, Burnout Paradise, Crazy Taxi.**

Aujourd'hui, le jeu permet de rouler très vite. Il lui manque encore une raison de maîtriser sa conduite.

## Des épreuves intégrées au monde

- Radars de vitesse.
- Zones de drift.
- Tremplins naturels.
- Courses de côte.
- Courses contre la montre.
- Slaloms.
- Destruction chronométrée.
- Descente sans moteur.
- Parcours sans toucher le sable.
- Défis de livraison.

Chaque lieu peut être découvert naturellement en roulant.

## Le fantôme de ses meilleures performances

En recommençant une épreuve, on voit son précédent véhicule reproduire son meilleur passage.

On peut également enregistrer ses trajectoires et les partager.

## Les défis quotidiens

Chaque jour, tous les joueurs obtiennent la même combinaison :

- Monde.
- Véhicule.
- Conditions météorologiques.
- Heure.
- Épreuve.

Exemple :

> **Le contrôle technique**
>
> Traversez 4,8 km de désert au volant d'une 2CV dont Gilbert a personnellement contrôlé les suspensions.
>
> Évitez les tonneaux. Les vôtres comme les autres.

## Les exploits absurdes

- Passer sous une arche en marche arrière.
- Atterrir sur un train après une éjection.
- Écraser vingt créatures sans toucher le sol entre deux impacts.
- Parcourir un kilomètre sur deux roues.
- Photographier un phénomène rare.

C'est une excellente piste pour augmenter rapidement la rejouabilité.

---

# 8. Chantier E — Le désert qui se souvient

C'est mon idée préférée concernant l'identité narrative à long terme de JPL.

## Le monde conserve les conséquences de tes parties précédentes

Aujourd'hui, Gilbert constitue déjà une excellente première expérimentation de cette mécanique.

Il se souvient de tes destructions, s'adapte et finit par prendre le volant.

Imagine étendre cette logique à tout le monde.

- Une épave reste là où tu l'as abandonnée.
- Une structure détruite est progressivement reconstruite.
- Un pont endommagé reçoit une déviation.
- Une ancienne trace de pneu conduit jusqu'à une cache.
- Les habitants commentent certaines de tes actions.
- La radio évoque tes derniers exploits.
- Une station-service retrouve de l'activité après un ravitaillement.

## Les échos

Certaines nuits, au détour d'une dune, tu croises une voiture translucide.

Elle roule bizarrement.

Après quelques secondes, tu comprends que c'est toi, lors d'une ancienne partie.

Tu peux la suivre jusqu'à une découverte oubliée.

Cette mécanique pourrait progressivement devenir un élément central du scénario.

Je réserverais toutefois ce chantier pour plus tard, une fois que le fonctionnement narratif sera mieux établi.

---

# 9. Chantier F — Le dernier livreur

**C'est celui que je choisirais personnellement pour cette nuit.**

J'ai relu notre [document de scénario](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/idees-dernier-livreur.md), qui contient déjà énormément de matière.

Il date d'avant l'introduction de Pete à pied, du revolver et de la refonte graphique.

Il mérite désormais une adaptation.

Je ne demanderais surtout pas à Claude de développer les cinq actes entiers en autonomie.

Je lui demanderais de construire une **première expérience complète de 20 à 40 minutes**, suffisamment aboutie pour déterminer si on tient réellement un bon jeu.

## Le dernier livreur — Épisode pilote

### Introduction

Pete arrive devant une ancienne boulangerie municipale.

Une lumière est encore allumée.

Une radio grésille.

> **Dédé**
>
> Pete ? Ah, enfin.
>
> J'ai une bonne nouvelle et une mauvaise.
>
> La bonne, c'est que le four remarche.
>
> La mauvaise, c'est que c'est toujours toi qui livres.

Le rideau métallique se lève.

Un bon de livraison apparaît.

### Mission 1 — La part en plus

Une première tournée simple.

- Livrer du pain et de l'eau à une station.
- Déposer des croissants au parc éolien.
- Apporter sept parts de flan à un camp.

Une huitième part a été glissée dans la caisse.

À l'arrivée, l'habitant remercie Pete d'avoir pensé à l'anniversaire de quelqu'un.

Puis Dédé rappelle.

> Au fait, mon flan, je l'avais mis dans la caisse du fond. Tu me l'as gardé ?

C'est une petite histoire, mais elle donne immédiatement une fonction émotionnelle aux déplacements.

### Mission 2 — La pièce montée

Celle-ci est déjà décrite dans le scénario et je pense qu'elle pourrait devenir une mission emblématique du jeu.

Une pièce montée de mariage doit être livrée dans le désert.

Le gâteau est réellement visible dans le véhicule, composé de plusieurs étages.

Il réagit aux :

- Freinages.
- Accélérations.
- Virages.
- Réceptions de sauts.
- Tonneaux.
- Collisions.

Tu peux rouler à 200 km/h sur une route parfaitement plate.

Tu peux également détruire le gâteau à 30 km/h en franchissant une mauvaise bosse.

La mission est toujours validée.

| État du gâteau | Réaction à l'arrivée |
|---|---|
| Impeccable | « C'est exactement celle qu'elle voulait. » |
| Légèrement abîmé | « On va mettre ce côté-là contre le mur. » |
| Très abîmé | « Gérard, va chercher des bols. » |
| Complètement détruit | « Vous avez fait le trajet dans le gâteau ou dans la voiture ? » |

Le joueur peut volontairement recommencer pour découvrir les différentes conséquences.

### Mission 3 — Le dernier kilomètre

De nuit, Véra reçoit une demande d'aide.

Quelqu'un est immobilisé dans le désert.

Il n'y a pas de coordonnées précises.

Seulement quelques indications :

- Un ancien pylône.
- Une carcasse d'avion.
- Une lumière intermittente.
- Une route recouverte de sable.

Pete doit chercher le véhicule, descendre, inspecter les environs et apporter une caisse de ravitaillement.

C'est ici qu'on exploite enfin le gameplay à pied.

On pourrait utiliser les racines pour attendre qu'une horde passe, le poncho pour descendre dans une vallée ou le revolver pour ouvrir un passage.

### Mission 4 — Le raccourci de Dédé

Le GPS tombe en panne.

Dédé explique le chemin.

> Tu continues jusqu'au gros caillou.
>
> Non, l'autre.
>
> Bon, tu vois les deux gros cailloux ?
>
> C'est que t'es allé trop loin.

La mission repose sur la lecture du paysage.

Pour la première fois, les différentes formations géologiques de la refonte ont un véritable rôle ludique.

Le raccourci existe réellement et peut être réutilisé.

### Mission 5 — L'homme qui attend

Une livraison revient régulièrement à une adresse isolée.

À chaque passage, le destinataire attend devant sa maison.

Un jour, il n'y est plus.

La caisse de la veille est toujours là.

Aucune blague. Aucun commentaire de la radio.

On commence à comprendre que quelque chose de plus grave se joue dans le désert.

Fin de l'épisode pilote.

---

# 10. Pourquoi je choisirais ce chantier cette nuit

Parce qu'il permet de rentabiliser simultanément presque tout ce qui a été construit.

| Fonctionnalité existante | Utilisation dans le pilote |
|---|---|
| Réseau routier | Parcours de livraison |
| Génération procédurale | Placement des clients |
| Physique automobile | État des marchandises |
| Pete à pied | Recherche et livraison manuelle |
| Poncho | Accès aux endroits difficiles |
| Créatures | Obstacles émergents |
| Radio | Narration |
| Météo | Modification des conditions de livraison |
| Cycle jour/nuit | Ambiance et recherche |
| Carte | Organisation des tournées |
| Sauvegarde | Progression |
| Mode photo | Souvenirs des situations absurdes |

Et surtout, demain matin, tu pourrais enfin répondre à cette question :

**Est-ce que Jantes, Poussière & Liberté peut devenir un véritable jeu d'aventure auquel j'ai envie de continuer à jouer ?**

# 11. Le prompt que je donnerais à Claude Opus 5.6

Je partirais sur un effort élevé, `xhigh` ou `max` si disponible dans ta session, avec une mission autonome et des livraisons intermédiaires.

```text
Tu reprends Jantes, Poussière & Liberté (Raptor Drive).

Je vais me coucher. Je souhaite te confier un chantier important
à réaliser en autonomie complète.

Il n'y a pas de limite horaire. Prends le temps nécessaire pour
produire une expérience réellement aboutie.

Je ne serai pas disponible pour répondre aux questions.
Prends les décisions raisonnables et réversibles nécessaires.

# MISSION — LE DERNIER LIVREUR, ÉPISODE PILOTE

Le jeu dispose désormais d'un monde ouvert procédural, de véhicules,
d'une physique, d'événements, d'une radio, de créatures, de Pete
à pied, de son revolver et d'une direction artistique affirmée.

Il manque une véritable aventure donnant un sens à tout cela.

Je veux pouvoir jouer demain à une première expérience narrative
complète, amusante, cohérente et rejouable.

Le mode Libre actuel doit rester intégralement disponible.

# 0 — Prendre connaissance du projet

Lis obligatoirement :

- CLAUDE.md
- README.md
- CHANGELOG.md
- docs/idees.md
- docs/idees-dernier-livreur.md
- docs/idees-aventure.md
- docs/idees-univers.md
- docs/idees-objectifs.md
- Les règles de performance du projet.

Examine particulièrement :

- src/mission.ts
- src/journeys.ts
- src/discovery.ts
- src/player/
- src/gilbert/
- src/events/
- src/radio/
- src/places.ts
- Les interfaces clavier, manette et tactiles.

Les documents de conception contiennent des propositions anciennes.
Adapte-les aux fonctionnalités désormais disponibles.

Commence par établir un plan de travail avec des lots et des cases
à cocher dans docs/plan-dernier-livreur.md.

Puis exécute ce plan immédiatement, sans attendre mon approbation.

# 1 — Direction artistique et narrative

Univers : western absurde dans un désert autrefois habité par une
civilisation de végétaux anthropomorphes.

La disparition de l'eau a provoqué l'effondrement de la société.

Pete est un cactus, ancien livreur de produits alimentaires.

Conserver l'humour français du scénario, les personnages ordinaires,
les situations absurdes et les moments sincères.

Personnages récurrents :

- Dédé
- Véra
- Le Cousin
- Mireille, lorsque pertinent

Respecter leur caractérisation dans les documents existants.

Ne pas figer les grandes révélations du scénario ou la conclusion
des cinq actes.

Concevoir un épisode pilote autonome.

Éviter l'exposition excessive, les dialogues interminables,
les tutoriels envahissants et les plaisanteries permanentes.

# LOT 1 — Un véritable mode aventure

[ ] Ajouter un accès clair à « Le dernier livreur » depuis l'accueil.
[ ] Préserver le mode Libre.
[ ] Nouvelle partie, continuer, recommencer un épisode.
[ ] Progression locale persistante et versionnée.
[ ] Sauvegarde automatique aux étapes significatives.
[ ] Reprise après fermeture du navigateur.
[ ] Abandon et reprise d'une mission.
[ ] Conservation du monde associé à la partie.
[ ] Au moins un véhicule parfaitement adapté à l'expérience.
[ ] Aucun écrasement des préférences du mode Libre.

# LOT 2 — Système de missions

Construire un système suffisamment général pour les besoins réels
du pilote, sans créer un moteur de quêtes disproportionné.

[ ] Missions composées de plusieurs étapes.
[ ] Objectifs au volant.
[ ] Objectifs à pied.
[ ] Interactions avec un lieu ou un objet.
[ ] Recherche dans une zone.
[ ] Conditions de livraison.
[ ] Dialogues déclenchés par le contexte.
[ ] Résultats variables selon les actions du joueur.
[ ] Points de reprise.
[ ] Récompenses et progression.
[ ] Compatibilité avec les changements de mode de contrôle.

Une destination ne doit plus systématiquement être validée par
le simple passage à proximité à pleine vitesse.

Réutiliser les infrastructures existantes.

# LOT 3 — Les marchandises

[ ] Créer plusieurs marchandises stylisées visibles en 3D.
[ ] Caisses de pain.
[ ] Bidons d'eau.
[ ] Cartons de pâtisseries.
[ ] Parts de flan.
[ ] Pièce montée composée de plusieurs étages.
[ ] Positionnement cohérent dans le véhicule de livraison.
[ ] État des marchandises préservé pendant la mission.
[ ] Réactions aux accélérations et aux impacts.
[ ] Déformations ou destructions visuelles progressives.
[ ] Sons et effets adaptés.

L'objectif est que transporter quelque chose modifie réellement
la façon de conduire.

Ne pas pénaliser artificiellement la vitesse brute.

Utiliser une physique simplifiée ou hybride si elle procure
un meilleur résultat qu'une simulation complète.

# LOT 4 — La narration et les interactions

[ ] Système de dialogues contextuels.
[ ] Sous-titres lisibles et élégants.
[ ] Identification discrète du locuteur.
[ ] Conversations pendant la conduite.
[ ] Gestion des interruptions et reprises.
[ ] Messages radio liés aux missions.
[ ] Interactions facultatives à pied.
[ ] Destinataires représentés visuellement.
[ ] Réactions différentes selon les marchandises livrées.
[ ] Possibilité de passer les séquences.

Privilégier des personnages simples et cohérents avec Pete,
fabriqués avec les moyens et ressources disponibles.

Les habitants encore sains doivent être visuellement distincts
des créatures hostiles.

Ne lance aucune dépense, notamment ElevenLabs.

Si les voix ne sont pas disponibles, produire une expérience
complètement jouable avec les textes et quelques effets sonores.

# LOT 5 — Mission : La part en plus

Adapter la mission décrite dans le scénario existant.

[ ] Introduction courte avec Dédé.
[ ] Départ depuis un dépôt identifiable.
[ ] Trois livraisons dans des lieux différents.
[ ] Présentation du bon de livraison.
[ ] Choix d'itinéraire.
[ ] Interactions avec les destinataires.
[ ] Scène de la huitième part de flan.
[ ] Appel de Dédé après la dernière livraison.
[ ] Premier bilan de tournée.

Cette mission apprend naturellement à jouer.

# LOT 6 — Mission : La pièce montée

C'est la mission prioritaire du pilote.

[ ] Gâteau de mariage visible dans le véhicule.
[ ] Étages, glaçage, décoration et figurines stylisées.
[ ] Balancement perceptible selon la conduite.
[ ] Dégâts progressifs.
[ ] Pertes de morceaux.
[ ] Réaction particulière aux tonneaux.
[ ] Choix entre route et raccourci dangereux.
[ ] Au moins quatre résultats narratifs différents.
[ ] Bilan montrant l'état réel du gâteau.
[ ] Possibilité de recommencer immédiatement.

La mission reste réussie même si le gâteau est détruit.

L'échec doit pouvoir être plus amusant que la réussite.

# LOT 7 — Mission : Le dernier kilomètre

[ ] Mission nocturne.
[ ] Appel radio de Véra.
[ ] Recherche d'un véhicule immobilisé.
[ ] Indices visuels dans le paysage.
[ ] Zone de recherche plutôt qu'un marqueur exact.
[ ] Obligation de descendre du véhicule.
[ ] Inspection et récupération d'un objet.
[ ] Utilisation intéressante des capacités de Pete.
[ ] Livraison finale à pied.
[ ] Conclusion narrative.

Prévoir des solutions si les événements ou les créatures sont
désactivés. Aucune mission ne doit devenir impossible.

# LOT 8 — Mission : Le raccourci de Dédé

[ ] Guidage par indications contextuelles.
[ ] Utilisation des formations géologiques et des lieux visibles.
[ ] Indications parfois absurdes mais réellement exploitables.
[ ] Itinéraire alternatif.
[ ] Découverte d'un raccourci utile.
[ ] Réaction de Dédé selon le trajet.
[ ] Solution de secours en cas de perte du joueur.

Ne pas imposer une exploration frustrante d'un monde immense.

# LOT 9 — Mission : L'homme qui attend

Adapter la proposition du document narratif.

[ ] Établir une habitude de livraison.
[ ] Créer un attachement léger au destinataire.
[ ] Faire évoluer le lieu entre plusieurs passages.
[ ] Introduire une absence inhabituelle.
[ ] Utiliser le silence et l'environnement.
[ ] Terminer sur une interrogation donnant envie de poursuivre.

Cette mission doit apporter une respiration émotionnelle.

Ne pas révéler les secrets centraux de l'univers.

# LOT 10 — Progression et envie de revenir

[ ] Carnet des tournées terminées.
[ ] Résultats selon les livraisons.
[ ] Historique des marchandises abîmées.
[ ] Meilleures performances personnelles.
[ ] Récompenses cosmétiques ou souvenirs visibles.
[ ] Missions rejouables.
[ ] Quelques variantes de tournées après le pilote.
[ ] Mémoire des décisions nécessaires aux dialogues.

Ne pas introduire de système économique complexe,
de grind obligatoire, de faim, de soif ou de carburant contraignant.

# LOT 11 — Interface

Respecter la direction artistique actuelle du jeu.

[ ] Bon de livraison visuellement travaillé.
[ ] HUD discret pendant la conduite.
[ ] Objectif actuel et distance.
[ ] État visible des marchandises si nécessaire.
[ ] Journal des objectifs dans la pause.
[ ] Bilan de tournée.
[ ] Commandes contextuelles.
[ ] Clavier et souris.
[ ] Manette.
[ ] Tablette et téléphone.
[ ] Mise en page lisible en paysage.

Pas d'empilement permanent de panneaux.

Le joueur doit continuer à regarder le monde.

# LOT 12 — Vérifications et publication

[ ] Vérifier toutes les missions depuis une nouvelle partie.
[ ] Vérifier les sauvegardes et reprises.
[ ] Vérifier les variantes de résultats.
[ ] Vérifier les accidents et les retournements.
[ ] Vérifier Pete à pied.
[ ] Vérifier les interactions tactiles.
[ ] Vérifier plusieurs tailles d'écran.
[ ] Vérifier l'absence de régression du mode Libre.
[ ] Vérifier plusieurs graines de monde si le pilote les utilise.
[ ] Effectuer les captures comparatives pertinentes.
[ ] Construire le projet.
[ ] Mettre à jour le changelog.
[ ] Documenter les limites restantes.

Les performances ne sont pas le chantier principal.
Respecter les budgets existants sans partir dans une nouvelle
campagne générale d'optimisation.

# ORGANISATION AUTONOME

Travaille sur une branche dédiée.

Tu peux utiliser des sous-agents pour les tâches indépendantes :
narration, marchandises, interface, missions, tests.

Coordonne les interfaces entre les différents modules.

Privilégie d'abord une première mission complète et jouable,
puis enrichis progressivement l'aventure.

Commit et push régulièrement les avancées cohérentes.

Dès qu'une version stable et réellement jouable du pilote existe,
fusionne-la proprement dans main et vérifie le déploiement
GitHub Pages.

Continue ensuite sur les lots restants.

Ne publie pas une version qui casse le mode Libre.

Aucune limite horaire artificielle.

Si une difficulté bloque une fonctionnalité, trouve une solution
plus simple et fonctionnelle puis continue.

Ne passe pas des heures à perfectionner un détail secondaire.

La priorité est le contenu jouable, les situations mémorables,
la qualité des interactions et l'envie de recommencer.

À la fin, fournis :

- Ce qui est terminé.
- Ce qui est effectivement en production.
- Les liens directs pour essayer les missions.
- Les captures représentatives.
- Les limites rencontrées.
- Les éléments qui méritent mon jugement humain.
- Les prochaines possibilités de développement.

Tu as mon autorisation pour travailler en autonomie et publier
les versions stables de ce chantier sur le dépôt existant.
```

# 12. Mon dernier conseil avant de lancer Claude

Il y a deux directions entre lesquelles j'hésite vraiment pour cette nuit.

| Si tu veux te réveiller avec… | Chantier |
|---|---|
| Un énorme terrain de jeu physique où faire des expériences absurdes | Le laboratoire de Gilbert |
| Les premières véritables aventures de Pete, une progression et des situations mémorables | Le dernier livreur |

Les deux sont excellentes.

**Personnellement, je lancerais Le dernier livreur cette nuit, puis le laboratoire de Gilbert demain.**

Parce qu'après avoir passé autant de temps à construire un désert, des véhicules, des personnages et un univers, j'ai maintenant envie de savoir ce que Pete va y vivre.
