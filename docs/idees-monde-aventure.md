# Un monde fini à réhabiliter : la préproduction du mode Aventure

Analyse extérieure du jeu, collée telle quelle le 27/12/2026 · Rien de ce qu’elle propose n’est encore codé ni décidé.
Suite de [Donner des raisons de jouer](idees-raisons-de-jouer.md), dont elle change la recommandation : construire le monde d’abord, la campagne du
[Dernier livreur](idees-dernier-livreur.md) ensuite. Va avec [l’univers végétal](idees-univers.md).
La partie 13 est une consigne prête à donner à Claude : elle n’a pas été lancée. Les trois illustrations qu’elle cite sont déjà dans le dépôt,
présentées dans [Les villes du désert végétal](idees-villes-vegetales.md) : [la rue habitée](villes-vegetales/la-corolle.png),
[les trois villes](villes-vegetales/trois-villes.png), [le relais avant et après](villes-vegetales/relais.png).

---

Je pense que tu viens de soulever une question qui remet en perspective ma recommandation précédente concernant le mode histoire.

**Avant de construire l'aventure de Pete, il faudrait probablement construire le monde dans lequel cette aventure mérite d'être vécue.**

Et en regardant à nouveau tes trois planches préparatoires, je trouve qu'on tient quelque chose de beaucoup plus intéressant qu'un jeu de livraison dans un désert post-apocalyptique.

L'idée d'une civilisation végétale dont on pourrait progressivement restaurer les infrastructures, retrouver les habitants et ramener l'eau pourrait devenir le véritable cœur de JPL.

Je donnerais à Claude une mission de **préproduction jouable du monde ouvert** cette nuit. Un mélange de recherche, de conception, de prototypes techniques, de génération de villes et d'expérimentations artistiques.

# 1. Une carte finie ? Oui, absolument.

Je conserverais deux expériences distinctes.

| | Mode Libre | Mode Aventure |
|---|---|---|
| Monde | Infini et procédural | Fini et soigneusement composé |
| Graine | Aléatoire | Identique pour tous |
| Véhicules | Tous disponibles | Progressivement accessibles |
| Boost | Illimité | Ressource rechargeable |
| Santé | Facultative | Présente |
| Exploration | Libre | Récompensée |
| Villes | Éventuellement procédurales | Identité et histoire propres |
| Progression | Bac à sable | Persistante |
| Scénario | Aucun impératif | Campagne et histoires secondaires |
| Secrets | Générés | Placés intentionnellement |

Le travail déjà réalisé sur le générateur est extrêmement utile pour cette transition.

On peut générer plusieurs centaines de cartes candidates, les analyser automatiquement, retenir les meilleures puis travailler manuellement sur leur composition.

C'est l'approche que je privilégierais :

**Génération procédurale pendant le développement, géographie maîtrisée pendant la partie.**

Le terrain continuerait à être chargé dynamiquement autour du joueur. On n'aurait aucune raison de charger toute la carte en mémoire.

---

# 2. Quelle taille pour notre monde ?

J'ai réexaminé le générateur actuel.

Les centres des biomes sont espacés d'environ 18 km, les régions géographiques font environ 3 km et le réseau routier possède déjà des pôles espacés d'environ 18 km.

Le système actuel est donc dimensionné pour des espaces considérables.

Je réduirais probablement l'espacement des biomes dans le mode histoire.

## Trois dimensions à expérimenter

| Carte | Superficie | Traversée directe à 100 km/h | À 200 km/h |
|---|---:|---:|---:|
| 24 × 24 km | 576 km² | 14 min 24 | 7 min 12 |
| **36 × 36 km** | **1 296 km²** | **21 min 36** | **10 min 48** |
| 48 × 48 km | 2 304 km² | 28 min 48 | 14 min 24 |
| 60 × 60 km | 3 600 km² | 36 min | 18 min |

Ces temps supposent une trajectoire parfaitement rectiligne, sans obstacles ni arrêt.

### Ma recommandation initiale : 36 × 36 km

C'est déjà absolument gigantesque à l'échelle de Pete à pied.

À 5 km/h, il faudrait plus de sept heures pour traverser la carte.

On pourrait aussi envisager un territoire irrégulier d'environ 42 × 32 km, dont certaines zones sont occupées par des montagnes infranchissables, des failles, des mers de sable ou d'anciens bassins.

Je viserais initialement **800 à 1 200 km² réellement intéressants à parcourir**.

Mais je voudrais surtout que Claude produise un outil permettant de comparer ces différentes dimensions en conditions réelles.

La taille définitive doit dépendre des sensations de conduite et de la densité des découvertes.

## La densité est plus importante que la superficie

Je viserais les rythmes suivants.

| Type de découverte | Fréquence indicative en conduite |
|---|---|
| Curiosité visuelle | 10 à 25 secondes |
| Petit événement ou détour intéressant | 30 à 90 secondes |
| Véritable lieu explorable | 1 à 3 minutes |
| Village ou installation importante | 3 à 6 minutes |
| Grande ville | 8 à 15 minutes |

Avec évidemment quelques longues traversées volontairement vides.

Un désert doit également procurer une sensation de solitude.

# 3. Combien de villes ?

Je ne construirais pas six grandes villes de taille équivalente.

Tes illustrations montrent trois architectures suffisamment fortes pour devenir des destinations majeures.

**Je partirais sur une capitale, deux grandes villes secondaires et six petites villes régionales.**

| Catégorie | Nombre | Dimension approximative |
|---|---:|---:|
| Capitale | 1 | 2 à 3 km |
| Grandes villes secondaires | 2 | 1 à 1,6 km |
| Petites villes | 6 | 400 à 800 m |
| Villages et communautés | 12 | 150 à 350 m |
| Relais, fermes et postes isolés | 30 à 50 | 50 à 150 m |

Ces dimensions constituent des hypothèses de conception à éprouver, notamment parce que le système actuel de placement des lieux possède une marge de 512 mètres.

Il faudra donner aux villes leur propre système de génération et de réservation du terrain.

## La Corolle — La capitale

C'est la ville de ta deuxième illustration qui me semble avoir le plus gros potentiel.

Une ancienne capitale bâtie autour d'un gigantesque collecteur d'eau en forme de fleur.

Son architecture est organisée en anneaux.

- Une couronne industrielle extérieure.
- Des quartiers résidentiels.
- Un marché couvert.
- Des serres monumentales.
- Un réseau de canaux asséchés.
- Un quartier administratif.
- Un réseau souterrain d'irrigation.
- Une tour centrale de récupération de l'eau.

Je voudrais qu'on puisse apercevoir la Corolle depuis plusieurs kilomètres, avant même de connaître son nom.

Et surtout, qu'on puisse y entrer très tôt dans l'aventure, constater son état dramatique et assister progressivement à son évolution.

## Les Balcons — La ville verticale

Une ville construite dans les canyons de l'Arizona.

- Habitations troglodytes.
- Aqueducs.
- Ponts suspendus.
- Routes en lacets.
- Ascenseurs à marchandises.
- Quartiers superposés.
- Anciennes conduites d'eau.
- Toitures accessibles à Pete.

C'est ici que le grappin et le poncho prendraient tout leur sens.

Une partie de la ville serait accessible uniquement à pied.

On pourrait se jeter du haut des falaises, planer entre les ponts et rappeler son véhicule en contrebas.

## Port-à-Sec — Le port sans mer

Probablement ma ville préférée en matière d'originalité.

Une ancienne étendue d'eau a disparu.

Les habitants continuent de vivre dans les navires échoués.

- Cargos transformés en immeubles.
- Grues servant d'ascenseurs.
- Habitations sur pilotis.
- Marché installé dans une cale.
- Routes tracées sur le fond marin.
- Conteneurs transformés en ateliers.
- Phare encore fonctionnel.
- Ancien sous-marin municipal.

Imagine arriver de nuit, rouler dans une immense plaine de sel et découvrir progressivement la silhouette d'un port entier, perché vingt mètres au-dessus du sol.

C'est le genre de découverte que je veux provoquer dans JPL.

---

# 4. Donner une véritable identité aux six régions

Je conserverais les noms géographiques actuels comme références techniques pour les biomes.

Dans l'univers narratif, je leur donnerais des noms fictifs.

| Biome actuel | Nom de travail | Identité |
|---|---|---|
| Mojave | Les Terres de Midi | Région de départ, garages, anciennes exploitations |
| Arizona | Les Hautes-Rigoles | Canyons, aqueducs et villes verticales |
| Sahara | La Mer Jaune | Caravanes, ruines ensevelies, tempêtes |
| Atacama | Le Grand Sel | Ancien océan, industrie, installations scientifiques |
| Namib | Les Dunes Rouges | Forêts mortes, géants enfouis, mystères |
| Outback | Les Terres de Fer | Mines, machines autonomes, convois ferroviaires |

La Corolle pourrait être située à la rencontre de plusieurs régions, autrefois alimentée par l'ensemble du réseau hydrographique.

Chaque région doit disposer d'une mécanique d'exploration dominante.

| Région | Gameplay privilégié |
|---|---|
| Terres de Midi | Apprentissage, automobile, livraisons |
| Hautes-Rigoles | Plateforme, grappin, verticalité |
| Mer Jaune | Orientation, exploration, survie aux tempêtes |
| Grand Sel | Vitesse, véhicules spéciaux, épaves |
| Dunes Rouges | Exploration de ruines, secrets, phénomènes étranges |
| Terres de Fer | Machines, destruction, treuil et puzzles physiques |

C'est ainsi qu'on évitera d'avoir six déserts dont seule la couleur change.

# 5. Comment limiter naturellement la carte ?

Je voudrais éviter le mur invisible qui apparaît brutalement quand tu roules à 250 km/h.

Les frontières pourraient elles-mêmes raconter le monde.

| Frontière | Comportement |
|---|---|
| Tempête permanente | Visibilité qui disparaît progressivement |
| Faille continentale | Canyon gigantesque infranchissable |
| Massif montagneux | Routes détruites, relief impraticable |
| Mer de sable mouvant | Véhicule qui s'enfonce progressivement |
| Bassin toxique | Territoire contaminé |
| Mur de racines | Manifestation spectaculaire de la catastrophe |

Dans les endroits où le joueur réussit malgré tout à franchir la limite, une tempête pourrait le ramener à un endroit sûr.

Je garderais également quelques routes volontairement condamnées, qui établiraient l'existence d'un monde extérieur.

Cela laisserait la porte ouverte à des extensions futures.

---

# 6. Le lore — Pourquoi les racines violettes et les cratères existent-ils ?

Je suis d'accord, il faut désormais arrêter de placer des éléments fantastiques uniquement parce qu'ils sont beaux.

Chaque anomalie importante devrait avoir une origine.

Je reprendrais les propositions de notre [document sur l'univers végétal](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/idees-univers.md) et je les simplifierais autour d'un seul phénomène.

## Avant la catastrophe

Cette civilisation végétale a réussi à prospérer dans le désert grâce à un réseau d'irrigation gigantesque.

L'eau est au centre de toute l'organisation sociale.

- Les villes récupèrent la condensation nocturne.
- Les maisons possèdent des toitures collectrices.
- Les habitants disposent de bains de racines.
- Les bâtiments possèdent des systèmes d'ombrage.
- Les routes suivent les anciennes canalisations.
- Les fontaines jouent un rôle de places publiques.

Les détails de ta première illustration deviennent alors des éléments culturels cohérents.

## La catastrophe

Face à la raréfaction de l'eau, une entreprise a développé une plante capable de retrouver les nappes phréatiques les plus profondes.

Nom de travail : **le Grand Porte-Greffe**.

Il devait connecter les régions entre elles et redistribuer l'eau selon leurs besoins.

Il a fonctionné extraordinairement bien.

Puis il a commencé à considérer toute forme de vie contenant de l'eau comme une réserve potentiellement exploitable.

Y compris les habitants.

## Les manifestations actuelles

| Élément du monde | Explication possible |
|---|---|
| Fissures violettes | Remontées de sève concentrée |
| Racines monumentales | Artères du réseau souterrain |
| Cratères | Effondrements provoqués par les nappes vidées |
| Flétris | Anciens habitants privés d'eau |
| Chiendent | Organismes produits par le réseau |
| Arbres pétrifiés | Anciennes colonies végétales brutalement asséchées |
| Machines hostiles | Automatismes industriels poursuivant leur mission |
| Tempêtes anormales | Conséquences de la transformation du territoire |

Je conserverais des mystères sur la nature profonde du réseau.

Est-il devenu conscient ? Obéit-il toujours à ses instructions ? Essaie-t-il de préserver quelque chose ?

On n'a aucune obligation d'y répondre immédiatement.

## Pourquoi Pete résiste-t-il ?

Parce que c'est un cactus.

Il possède ses propres réserves d'eau et supporte des conditions que les autres habitants ne peuvent plus tolérer.

Cette particularité biologique justifie naturellement son rôle dans le monde, sans nécessairement en faire un élu prophétique.

---

# 7. La réhabilitation des territoires pourrait devenir LA mécanique centrale

Ta troisième illustration est probablement la plus importante pour le game design.

Le même lieu, avant et après l'intervention de Pete.

J'y vois une progression extrêmement satisfaisante, proche du plaisir de reconstruire un monde abîmé.

## Chaque territoire possède plusieurs états

| État | Apparence | Fonction |
|---|---|---|
| 0 — À sec | Ensablé, sombre, abandonné | Exploration et danger |
| 1 — Sécurisé | Racines neutralisées, accès dégagé | Passage possible |
| 2 — Raccordé | Eau rétablie, végétation naissante | Retour des habitants |
| 3 — Réhabilité | Lumières, commerces, circulation | Services et nouvelles missions |

La transformation doit être réellement visible.

Je veux que le joueur puisse revenir plusieurs heures après et constater que quelque chose existe désormais grâce à lui.

## Exemple concret — Le relais des Trois-Gouttes

Pete découvre une station abandonnée.

Le garage est fermé. Le boulanger a disparu. Une racine traverse une conduite d'eau.

Il faut :

1. Utiliser le treuil pour déplacer une citerne renversée.
2. Descendre du véhicule.
3. Atteindre la vanne en passant par les toits.
4. Neutraliser les racines qui ont envahi la pompe.
5. Récupérer une pièce mécanique.
6. Remettre le système d'irrigation en marche.
7. Livrer les premières provisions.

Quelques minutes plus tard :

- L'eau coule dans le canal.
- Le moulin tourne.
- La lumière revient.
- Des habitants s'installent.
- Le garage ouvre.
- Une nouvelle tournée devient disponible.
- La radio annonce la réouverture.

Et les prochaines fois que tu passes devant cette station, elle reste habitée.

### Il faut éviter la répétitivité

Je ne veux pas trente avant-postes où il faudrait systématiquement tuer huit ennemis puis tourner une vanne.

Chaque réhabilitation devrait reposer sur un problème différent :

- Physique.
- Mécanique.
- Livraison.
- Exploration.
- Orientation.
- Plateforme.
- Sauvetage.
- Combat.
- Enquête.
- Choix entre plusieurs communautés.

Certaines zones pourraient même être réhabilitées sans combattre.

---

# 8. Les complétionnistes — Donner un véritable sens au 100 %

Le projet possède déjà un système de mémorisation des lieux dans [`discovery.ts`](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/discovery.ts).

Je le prolongerais avec un véritable atlas.

## Un premier budget de contenu

| Catégorie | Objectif indicatif |
|---|---:|
| Quartiers des trois grandes villes | 15 |
| Petites villes et villages | 18 |
| Installations à réhabiliter | 24 |
| Ruines et lieux d'exploration | 36 |
| Épaves remarquables | 30 |
| Défis automobiles | 36 |
| Mystères et anomalies | 18 |
| Parcours à pied | 18 |
| Points de vue | 24 |
| Sanctuaires et secrets majeurs | 12 |
| **Total** | **231** |

Je ne demanderais évidemment pas à Claude de créer ces 231 activités cette nuit.

Ce chiffre sert à évaluer la densité du monde et à dimensionner les outils.

Je distinguerais aussi trois niveaux :

- **Découvert** — Je sais que ce lieu existe.
- **Exploré** — J'ai compris ce qu'il contient.
- **Accompli** — J'ai résolu son activité principale.

Un lieu peut être découvert depuis la voiture sans être terminé.

### Exemple d'écran régional

**LES HAUTES-RIGOLES — 43 %**

| Activité | Progression |
|---|---:|
| Communautés réhabilitées | 3/7 |
| Quartiers visités | 4/6 |
| Épaves retrouvées | 7/12 |
| Aqueducs remis en service | 2/5 |
| Défis automobiles | 5/9 |
| Mystères | 1/4 |

Je ne révélerais pas tous les marqueurs dès le début.

Les habitants, les cartes trouvées dans les épaves, les tours d'observation et les conversations radio permettraient de découvrir progressivement les possibilités.

---

# 9. Faut-il transformer Pete en véritable personnage d'action-aventure ?

**Oui. Et je choisirais clairement la troisième personne comme caméra principale.**

Ton intuition autour de Jak 3 est intéressante.

JPL pourrait proposer une alternance naturelle entre exploration automobile, déplacements à pied, plateforme et affrontements légers.

Je viserais initialement cette répartition dans le mode histoire :

| Activité | Temps de jeu |
|---|---:|
| Conduite et exploration automobile | 50 % |
| Exploration à pied et plateforme | 20 % |
| Interactions et problèmes physiques | 15 % |
| Combat | 10 % |
| Narration et gestion | 5 % |

## Pourquoi la troisième personne ?

Parce que Pete est probablement l'un de nos meilleurs arguments artistiques.

J'ai envie de voir :

- Son poncho se déployer.
- Sa moustache bouger.
- Ses mouvements de cowboy.
- Sa manière de trébucher.
- Ses transformations en boule.
- Ses réactions lorsqu'il se fait percuter.

Une caméra subjective pourrait exister pour inspecter les objets, mais je ne consacrerais pas maintenant des mois à fabriquer deux systèmes de combat complets.

## Les capacités de Pete

### Déjà existantes

- Marche et course.
- Saut.
- Roulade.
- Rebond.
- Enracinement.
- Poncho.
- Revolver.
- Éjection du véhicule.

### Celles que je développerais

| Capacité | Utilisation |
|---|---|
| Grappin | Traverser des espaces, rejoindre des hauteurs |
| Lasso | Attraper et déplacer des objets |
| Escalade de rebord | Atteindre les toitures |
| Glissade | Descendre rapidement les pentes |
| Attaque plongeante | Briser une structure fragile |
| Poussée | Déplacer des objets encombrants |
| Porter et lancer | Résoudre des problèmes physiques |
| Interaction avec l'eau | Réhabiliter et manipuler la végétation |

Le gameplay de Pete doit être amusant même dans un laboratoire complètement vide d'ennemis.

# 10. Les armes et la santé

## Une jauge de vie sous forme de réserves d'eau

Je proposerais que Pete dispose initialement de cinq à huit compartiments d'eau.

Chaque impact important consomme une partie de sa réserve.

Visuellement :

- Pete est vert et vigoureux lorsqu'il est hydraté.
- Sa couleur ternit progressivement.
- Sa fleur s'incline.
- Son poncho devient poussiéreux.
- À la limite de l'épuisement, il commence à flétrir.

Il peut récupérer de l'eau :

- Aux fontaines.
- Dans les stations réhabilitées.
- En prenant racine près d'une zone humide.
- Avec des gourdes.
- Sous la pluie.

Je déconseille fortement une déshydratation permanente pendant l'exploration normale.

Je ne veux pas qu'on transforme le jeu en gestionnaire de barre de soif.

## Les armes

Je conserverais le revolver comme arme emblématique et je limiterais le nombre d'armes supplémentaires.

| Arme | Principe |
|---|---|
| Revolver | Tir rapide et visée automatique |
| Tromblon à graines | Dispersion et repoussement |
| Lasso | Immobilisation et traction |
| Lance-épines | Projectiles rebondissants |
| Pulvérisateur | Interaction avec la végétation et les racines |
| Dynamite agricole | Destruction d'obstacles et attaques de zone |

Je voudrais que presque toutes les armes aient également une utilisation environnementale.

C'est particulièrement important pour la jouabilité sur tablette.

---

# 11. Le boost et les distances

Je conserverais le boost illimité en mode Libre.

Dans le mode Aventure, je proposerais un système rechargeable reposant sur les actions du joueur.

## Une réserve de cinq à huit secondes

Elle se recharge grâce à :

- Une conduite fluide à grande vitesse.
- Des dérapages maîtrisés.
- Des réceptions de saut propres.
- Des passages risqués.
- Certaines améliorations mécaniques.
- Des stations de ravitaillement.

Une récupération passive lente éviterait d'être bloqué.

Il ne faut pas oublier non plus les arches actuelles qui propulsent les véhicules à 666 km/h.

Je les conserverais comme phénomènes exceptionnels du désert, voire comme raccourcis à découvrir et à activer.

Une sorte de réseau de déplacement rapide complètement intégré à la physique du jeu.

---

# 12. Sur quoi lancer Claude cette nuit ?

Après toute cette réflexion, je modifierais ma recommandation précédente.

Je reporterais légèrement le développement de la campagne du Dernier Livreur.

Il y a encore trop de décisions fondamentales à prendre concernant le monde et le gameplay.

**Je lancerais Claude sur un gigantesque laboratoire de conception du mode Aventure.**

Avec cinq chantiers relativement indépendants.

| Atelier | Ce que tu dois pouvoir essayer demain |
|---|---|
| Atlas | Comparer des cartes finies, leurs villes, leurs routes et leurs distances |
| Urbanisme | Conduire dans des prototypes de La Corolle, des Balcons et de Port-à-Sec |
| Renaissance | Réhabiliter une véritable station abandonnée |
| Pete | Expérimenter grappin, lasso, santé et plateforme |
| Univers | Lire et comparer des propositions narratives cohérentes |

Tous ces ateliers devraient partager suffisamment de code pour préparer le futur jeu.

Et surtout, tout peut rester accessible depuis des adresses expérimentales, sans bouleverser la version publique habituelle.

# 13. Le prompt pour Claude Opus 5.6

Je partirais sur **Opus 5.6, effort maximal disponible**, avec des sous-agents spécialisés. Pour une fois, je pense que le sujet justifie vraiment d'utiliser beaucoup de réflexion et de parallélisme.

Voici le prompt que je lui donnerais, accompagné de tes trois images.

````text
# JPL — PRÉPRODUCTION DU MONDE OUVERT ET DU MODE AVENTURE

Tu reprends le projet Jantes, Poussière & Liberté, anciennement
Raptor Drive.

Je vais me coucher.

Je te confie une mission de grande ampleur à réaliser en autonomie.
Il n'y a aucune contrainte horaire. Cela prendra le temps nécessaire.

Je veux que tu travailles comme une équipe de préproduction de jeu
vidéo comprenant notamment :

- Un directeur créatif.
- Un game designer senior.
- Un narrative designer.
- Un level designer open world.
- Un urbaniste procédural.
- Un artiste 3D spécialisé dans les environnements stylisés.
- Un développeur Three.js senior.
- Un développeur gameplay et physique.
- Un spécialiste des interfaces et commandes tactiles.

Tu peux employer des sous-agents spécialisés, organiser plusieurs
travaux en parallèle et coordonner leurs interfaces.

Ne te limite pas à produire de la documentation.

Le résultat attendu comporte des prototypes jouables, des outils
interactifs, des propositions de conception, des recherches,
des comparaisons et des réalisations 3D visibles.

Je veux pouvoir explorer tes résultats directement dans mon
navigateur demain.

# 0 — CONTEXTE

Le jeu actuel fonctionne bien, y compris sur tablette.

Les performances ne sont pas la priorité de cette mission.
Respecte les budgets existants sans relancer une refonte générale
des performances.

Le bestiaire est suffisamment avancé pour le moment.
Ne consacre pas cette mission à la fabrication de nouvelles créatures.

Le mode Libre actuel doit rester disponible et fonctionnel.

Lis au minimum :

- CLAUDE.md
- README.md
- CHANGELOG.md
- docs/idees.md
- docs/idees-aventure.md
- docs/idees-dernier-livreur.md
- docs/idees-univers.md
- docs/idees-villes.md
- docs/idees-objectifs.md
- Les documents de la refonte graphique.
- Les documents relatifs à Pete à pied.
- Les documents relatifs au revolver.
- Les références artistiques du dépôt.

Observe attentivement les trois illustrations jointes :

1. Une rue habitée avec une boulangerie, un garage,
   des collecteurs d'eau et des habitants végétaux.

2. Trois concepts de villes :
   La Corolle, Les Balcons et Port-à-Sec.

3. Une station-service abandonnée puis réhabilitée.

Conserve ces références dans le projet si elles n'y figurent pas
déjà et si les fichiers sont accessibles.

Elles constituent une orientation artistique essentielle.

# 1 — VISION

Nous voulons faire évoluer JPL vers un jeu d'action-aventure
en monde ouvert stylisé.

Inspirations de gameplay et de conception :

- Jak 3 pour l'alternance véhicules, plateforme et aventure.
- Zelda BOTW/TOTK pour la liberté de résolution.
- Mad Max pour les véhicules et le désert.
- Pacific Drive pour l'attachement à son véhicule.
- Red Dead Redemption pour le sentiment de voyage.
- Forza Horizon pour les activités automobiles.
- Clair Obscur pour la personnalité de l'univers.
- Les jeux de restauration de territoires pour la transformation
  durable du monde.

Étudie les principes utiles de ces références.
Crée des mécaniques, personnages et environnements originaux.

Notre direction artistique :

Western absurde, chaleureux et végétal avec un rendu de film
d'animation stylisé haut de gamme.

Un univers amusant et accessible qui dissimule une catastrophe
sérieuse et parfois inquiétante.

Pete est un cactus ancien livreur.

Une civilisation végétale anthropomorphe a été ravagée par
la disparition de l'eau.

Le réseau d'irrigation, les racines gigantesques, les cratères,
les fissures violettes, les villes et les créatures doivent
progressivement trouver une cohérence narrative.

Le scénario définitif n'est pas encore décidé.

# 2 — ORGANISATION

Crée une branche de travail dédiée depuis main.

Prépare :

docs/aventure/README.md
docs/aventure/plan.md
docs/aventure/suivi.md
docs/aventure/decisions.md

Le plan contient des lots, sous-lots et cases à cocher.

Distingue clairement :

- Les fonctionnalités réalisées.
- Les expériences.
- Les hypothèses.
- Les décisions déjà prises.
- Les propositions attendant mon avis.

Établis des interfaces communes entre les ateliers.

Ne réécris pas inutilement les systèmes existants.

Commence immédiatement les travaux après avoir établi le plan.
N'attends pas mon approbation intermédiaire.

# LOT A — RECHERCHES ET GAME DESIGN

Effectue de véritables recherches sur Internet, GitHub,
les conférences GDC, les publications techniques et les projets
open source pertinents, dans la mesure des accès disponibles.

Étudie notamment :

[ ] Composition de cartes finies en monde ouvert.
[ ] Densité des points d'intérêt.
[ ] Temps de trajet et distances perçues.
[ ] Placement de repères visuels.
[ ] Conception de villes accessibles en voiture et à pied.
[ ] Génération procédurale de rues et bâtiments.
[ ] Génération avec contrôle artistique manuel.
[ ] Villes multi-niveaux et verticalité.
[ ] Reconstruction progressive de territoires.
[ ] Alternance conduite et plateforme.
[ ] Grappins, treuils et cordes physiques avec Rapier.
[ ] Caméras troisième personne.
[ ] Identification des lieux et complétion du monde.
[ ] Narration environnementale.

Documente les sources pertinentes et les limites de chaque approche.

Chaque recherche doit déboucher sur une décision possible,
un prototype ou une critique applicable à JPL.

Ne passe pas toute la nuit à rédiger des rapports.

# LOT B — LABORATOIRE DE CARTOGRAPHIE

Créer une page accessible par ?world-lab.

Le mode Libre infini actuel reste inchangé.

Nous souhaitons expérimenter une carte finie et identique pour
tous les joueurs du futur mode Aventure.

Réutiliser le générateur procédural actuel comme outil de création
du monde.

[ ] Carte interactive en vue aérienne.
[ ] Zoom, déplacement et inspection.
[ ] Choix de la graine.
[ ] Dimensions configurables.
[ ] Préréglages 24 × 24, 36 × 36, 48 × 48 et 60 × 60 km.
[ ] Répartition configurable des six régions.
[ ] Affichage des hauteurs.
[ ] Affichage des routes.
[ ] Affichage des villes et villages.
[ ] Affichage des points d'intérêt.
[ ] Affichage des zones corrompues.
[ ] Affichage du réseau hydrographique envisagé.
[ ] Affichage des voies ferrées.
[ ] Affichage des grandes formations géologiques.
[ ] Affichage des frontières.
[ ] Distances entre deux points.
[ ] Estimation des durées de déplacement par route et hors piste.
[ ] Téléportation dans le monde 3D correspondant.
[ ] Export et import d'une configuration de carte.
[ ] URL reproductible.

Ne pas fabriquer une carte illustrative déconnectée du terrain réel.

La carte 2D et le monde 3D doivent utiliser les mêmes données.

Étudier une géographie irrégulière avec des limites naturelles.

Tester :

- Massifs montagneux.
- Failles.
- Mers de sable.
- Tempêtes permanentes.
- Zones contaminées.
- Murs de racines.

Préserver les anciennes graines et les liens historiques du jeu.

# LOT C — RECHERCHE DES MEILLEURES CARTES

Créer un outil hors ligne capable d'examiner automatiquement
un grand nombre de graines candidates.

Critères :

[ ] Présence réelle des six biomes.
[ ] Diversité et équilibre des surfaces.
[ ] Continuité du réseau routier.
[ ] Possibilités d'implantation des villes.
[ ] Distance entre destinations majeures.
[ ] Variété des reliefs.
[ ] Présence de panoramas.
[ ] Existence d'itinéraires alternatifs.
[ ] Emplacements adaptés aux villes verticales.
[ ] Présence de grands bassins secs.
[ ] Répartition des ressources et lieux.
[ ] Absence de zones importantes inaccessibles.

Présélectionner au moins une dizaine de cartes intéressantes
si le coût de calcul le permet.

Produire une galerie comparative et recommander trois candidates.

Expliquer les avantages et inconvénients.

Construire un format de configuration permettant plus tard
de modifier manuellement l'emplacement des villes, routes,
zones narratives et points d'intérêt.

# LOT D — ORGANISATION DU MONDE

Expérimenter l'hypothèse suivante :

- Une capitale.
- Deux grandes villes secondaires.
- Six petites villes régionales.
- Douze villages.
- Trente à cinquante relais et installations isolés.

Cette répartition reste modifiable.

Préparer un registre de points d'intérêt avec identifiants stables.

Prévoir plusieurs catégories :

- Quartiers urbains.
- Villages.
- Installations à restaurer.
- Épaves.
- Ruines.
- Défis de conduite.
- Parcours de plateforme.
- Points de vue.
- Secrets.
- Anomalies.
- Sites narratifs.

Budget indicatif à terme : 180 à 250 activités et lieux importants.

Ne génère pas artificiellement des centaines de fiches sans contenu.

Le but actuel est de concevoir et éprouver leur répartition.

Créer les fondations d'un atlas de progression :

[ ] Inconnu.
[ ] Découvert.
[ ] Exploré.
[ ] Accompli.
[ ] Progression par région.
[ ] Progression globale.
[ ] Persistance locale.
[ ] Réinitialisation indépendante du mode Libre.

# LOT E — ATELIER D'ARCHITECTURE 3D

Créer une page accessible par ?architecture-lab.

Concevoir une bibliothèque de bâtiments modulaires originaux
dans la direction artistique des références.

Priorité à la qualité visuelle.

Caractéristiques :

- Crépi ocre.
- Adobe.
- Pierre claire.
- Bois peint.
- Métal turquoise oxydé.
- Toitures collectrices d'eau.
- Grandes arches.
- Tuyaux d'irrigation bleus.
- Enseignes illustrées.
- Motifs végétaux intégrés à l'architecture.
- Bâches.
- Stores rayés.
- Réservoirs.
- Bains de racines.
- Terrasses.
- Passerelles.
- Escaliers.
- Serres.
- Éclairage chaleureux.

Créer des premiers modules réellement utilisables :

[ ] Maison modeste.
[ ] Maison à étage.
[ ] Boulangerie.
[ ] Garage.
[ ] Station-service.
[ ] Entrepôt.
[ ] Fontaine.
[ ] Serre.
[ ] Tour de récupération d'eau.
[ ] Château d'eau.
[ ] Marché couvert.
[ ] Éléments de mobilier urbain.
[ ] Façades de commerces.
[ ] Lampadaires.
[ ] Décoration des rues.

Permettre de régler les dimensions, couleurs, matériaux,
ouvertures, étages et états de dégradation.

Créer un système modulaire capable de réutiliser les éléments
sans donner une impression de copier-coller systématique.

Étudier et implémenter les techniques de rendu nécessaires :

- Biseaux.
- Occlusion précalculée.
- Couleurs de sommets.
- Variations contrôlées.
- Ombres de contact.
- Salissure.
- Accumulation de sable.
- Détails sélectifs.
- Niveaux de détail.

Éviter l'accumulation de cubes aux couleurs uniformes.

Je veux des bâtiments ayant une véritable personnalité.

Afficher les réalisations en contexte, avec Pete et un véhicule
pour apprécier l'échelle.

# LOT F — LES TROIS GRANDES VILLES

Créer ?city-lab.

Développer trois prototypes réellement explorables en voiture
et à pied.

## F1 — La Corolle

Ancienne capitale de l'irrigation.

- Organisation concentrique.
- Avenues radiales.
- Grand collecteur d'eau central en forme de fleur.
- Canaux.
- Quartiers commerciaux.
- Zones industrielles.
- Serres.
- Places publiques.
- Vues lointaines.
- Quartiers résidentiels.

Étudier une taille de 2 à 3 km.

## F2 — Les Balcons

Ville verticale intégrée à un canyon.

- Maisons troglodytes.
- Routes en lacets.
- Ponts.
- Aqueducs.
- Passerelles.
- Ascenseurs.
- Escaliers.
- Terrasses.
- Plusieurs niveaux de circulation.
- Itinéraires réservés à Pete.

## F3 — Port-à-Sec

Ancien port construit dans une mer disparue.

- Navires échoués.
- Cargos transformés en bâtiments.
- Grues.
- Pilotis.
- Conteneurs.
- Marchés.
- Ancien phare.
- Routes tracées sur le fond marin.
- Conduites et passerelles.

Pour chacune :

[ ] Vue aérienne.
[ ] Vue depuis une route d'arrivée.
[ ] Exploration à pied.
[ ] Exploration automobile.
[ ] Collisions fonctionnelles.
[ ] Jour et nuit.
[ ] État abandonné et état réhabilité.
[ ] Variantes de génération.
[ ] Contrôle des paramètres.
[ ] Captures représentatives.

Ne cherche pas à terminer trois villes gigantesques en une nuit.

Priorité à un quartier particulièrement abouti, dans une ville
dont le reste de la structure permet d'évaluer les proportions.

Une rue exceptionnelle vaut mieux que 300 immeubles médiocres.

# LOT G — PROTOTYPE DE RÉHABILITATION

Créer ?restoration-lab.

Reproduire l'intention de la troisième illustration fournie.

Construire un relais complet comprenant :

- Station-service.
- Garage.
- Boulangerie.
- Canal.
- Petit pont.
- Route.
- Pompe.
- Réservoir.
- Quelques habitations.
- Végétation.

Implémenter quatre états :

0. À sec.
1. Sécurisé.
2. Raccordé.
3. Réhabilité.

La transformation doit concerner réellement :

[ ] L'architecture.
[ ] Le sable.
[ ] Les racines.
[ ] L'eau.
[ ] La végétation.
[ ] Les enseignes.
[ ] Les lumières.
[ ] Les habitants ou silhouettes provisoires.
[ ] Les objets disponibles.
[ ] Les interactions.

Créer une première activité jouable permettant de restaurer
ce relais.

Exemple :

- Déplacer un obstacle physique.
- Descendre du véhicule.
- Retrouver la vanne.
- Dégager l'installation.
- Réparer la pompe.
- Rétablir l'eau.
- Livrer des ressources.
- Observer le retour progressif de l'activité.

La restauration est persistante et réinitialisable dans le labo.

Créer une comparaison avant/après au même endroit et sous
le même angle de caméra.

Le joueur doit pouvoir constater une transformation spectaculaire.

Ce lot constitue l'une des principales priorités artistiques
de toute la mission.

# LOT H — LABORATOIRE D'ACTION-AVENTURE DE PETE

Créer ?adventure-lab.

Concevoir un terrain d'essai modulaire comprenant :

- Plateformes.
- Rampes.
- Passerelles.
- Toits.
- Poteaux.
- Caisses.
- Obstacles.
- Gouffres.
- Structures verticales.
- Cibles.
- Véhicule.

Conserver les capacités déjà présentes.

## H1 — Caméra et déplacements

[ ] Améliorer la caméra troisième personne.
[ ] Éviter les passages à travers les murs.
[ ] Améliorer les changements de direction.
[ ] Étudier l'accrochage aux rebords.
[ ] Monter un obstacle bas.
[ ] Glissade.
[ ] Meilleure transition entre saut, poncho et roulade.
[ ] Caméra subjective expérimentale uniquement si pertinente.

## H2 — Grappin

[ ] Sélection assistée d'un point d'accroche.
[ ] Corde visible.
[ ] Projection.
[ ] Balancement.
[ ] Conservation de l'élan.
[ ] Relâchement.
[ ] Enchaînement avec le poncho.
[ ] Accrochage à des structures mobiles lorsque possible.
[ ] Commandes tactiles adaptées.

## H3 — Treuil et lasso

[ ] Relier deux points.
[ ] Tirer une caisse.
[ ] Déplacer une épave.
[ ] Tracter un objet derrière un véhicule.
[ ] Enroulement progressif.
[ ] Limite de tension.
[ ] Rupture.
[ ] Décrochage.
[ ] Réinitialisation.
[ ] Expérimentation libre.

## H4 — Interactions

[ ] Attraper.
[ ] Porter.
[ ] Lancer.
[ ] Pousser.
[ ] Actionner une vanne.
[ ] Activer un mécanisme.
[ ] Inspecter un objet.

Éviter de créer une touche pour chaque action.

Privilégier les commandes contextuelles et la sélection assistée.

Tous ces outils restent expérimentaux et peuvent être désactivés.

# LOT I — SANTÉ ET COMBAT

Dans le laboratoire uniquement, expérimenter :

[ ] Santé représentée par les réserves d'eau de Pete.
[ ] Compartiments de santé.
[ ] Dégâts.
[ ] Courte invulnérabilité après un impact.
[ ] Récupération aux sources d'eau.
[ ] Enracinement dans une zone humide.
[ ] État de flétrissement.
[ ] Mise hors combat.
[ ] Réapparition à un endroit sûr.

Pas de perte d'eau permanente liée au temps.

Expérimenter quelques outils complémentaires au revolver :

- Tromblon à graines avec repoussement.
- Lasso.
- Lance-épines à ricochets.
- Pulvérisateur.
- Dynamite agricole.

Privilégier les outils ayant également un usage dans le décor.

Ne pas transformer le jeu en FPS militaire.

Préserver le ton absurde et l'accessibilité de la visée assistée.

# LOT J — LABORATOIRE DE CONDUITE DU MODE HISTOIRE

Expérimenter séparément du mode Libre :

[ ] Boost limité.
[ ] Réserve configurable.
[ ] Recharge passive.
[ ] Recharge par actions de conduite.
[ ] Différentes vitesses maximales.
[ ] Différents profils de véhicule.
[ ] Chronométrage d'un trajet.
[ ] Comparaison de plusieurs tailles de carte.
[ ] Simulation de tournées entre villes.
[ ] Influence des raccourcis.
[ ] Utilisation des arches comme déplacements exceptionnels.

Ne pas modifier les paramètres habituels du mode Libre.

# LOT K — LORE ET ÉCRITURE

Produire une véritable bible de l'univers dans docs/univers/.

Clarifier :

[ ] Les origines de la civilisation végétale.
[ ] L'importance de l'eau.
[ ] L'organisation sociale.
[ ] Les différentes espèces intelligentes.
[ ] Les besoins biologiques.
[ ] Le réseau d'irrigation.
[ ] L'origine de la catastrophe.
[ ] Les racines gigantesques.
[ ] Les fissures violettes.
[ ] Les cratères.
[ ] Les Flétris.
[ ] Le Chiendent.
[ ] Les infrastructures abandonnées.
[ ] Les machines autonomes.
[ ] La raison pour laquelle Pete résiste.
[ ] L'entreprise de livraison.
[ ] Les relations entre les villes.
[ ] La possibilité de restaurer les territoires.

Explorer notamment l'hypothèse d'une plante conçue pour retrouver
et redistribuer l'eau, devenue incontrôlable.

Reprendre les personnages existants :

- Dédé.
- Véra.
- Le Cousin.
- Mireille.
- Gilbert.

Élaborer plusieurs propositions lorsque les choix narratifs sont
structurants.

Préparer :

- Une chronologie.
- Une géographie politique.
- Une description des six régions.
- Une histoire de chaque grande ville.
- Une vingtaine de situations de jeu liées au lore.
- Des exemples de narration environnementale.
- Une proposition d'organisation de la campagne.
- Les contradictions de conception identifiées.
- Les décisions importantes qui doivent rester les miennes.

Ne pas présenter une proposition nouvelle comme une décision
définitivement validée.

Étudier notamment l'incohérence possible entre des habitants
végétaux intelligents et la production agricole destinée à
l'alimentation.

Conserver de l'humour, des moments silencieux et une part de mystère.

# LOT L — CONCEPTION DU GARAGE

Préparer un prototype physique du garage de Pete.

[ ] Bâtiment visitable à pied.
[ ] Emplacement du véhicule.
[ ] Pont élévateur.
[ ] Atelier.
[ ] Bureau.
[ ] Carte murale.
[ ] Zone de stockage.
[ ] Présentoir de souvenirs.
[ ] Éclairage nocturne.
[ ] Porte fonctionnelle.

Étudier la personnalisation automobile :

- Moteur.
- Transmission.
- Pneus.
- Suspensions.
- Peinture.
- Accessoires.
- Treuil.
- Éclairage.

Réutiliser le laboratoire audio déjà existant.

Un premier système expérimental de préparation réversible
est bienvenu si les autres priorités sont suffisamment avancées.

# LOT M — PORTAIL DES LABORATOIRES

Créer une entrée unique accessible par ?labs ou équivalent.

Je veux pouvoir retrouver tous les prototypes facilement.

Présentation soignée avec :

[ ] Vignettes.
[ ] Description.
[ ] Bouton de lancement.
[ ] État de chaque expérimentation.
[ ] Liste des commandes.
[ ] Retour aux laboratoires.
[ ] Réinitialisation des réglages.
[ ] Liens directs reproductibles.
[ ] Compatibilité tablette pour consulter et essayer les prototypes.

Les outils de conception avancée peuvent être optimisés pour PC.

Les prototypes jouables doivent rester accessibles sur tablette
autant que possible.

# LOT N — EXPÉRIENCE JOUABLE TRANSVERSALE

Lorsque suffisamment de briques fonctionnent, réunis-les dans
une première petite tranche jouable.

Objectif idéal :

1. Pete démarre dans un garage.
2. Il reçoit un message de Dédé.
3. Il traverse une portion de la carte finie.
4. Il aperçoit une ville.
5. Il découvre une station à sec.
6. Il utilise un outil physique.
7. Il descend du véhicule.
8. Il atteint une installation en hauteur.
9. Il restaure l'eau.
10. Le lieu se transforme.
11. Une activité supplémentaire se débloque.
12. La progression est sauvegardée.

Cette expérience doit rester un démonstrateur indépendant.

Elle doit permettre d'évaluer si les systèmes fonctionnent ensemble
et si cette direction mérite de devenir le mode Aventure.

# PRIORITÉS

Si tu dois arbitrer entre plusieurs chantiers, privilégie :

P0 :
- Carte finie et laboratoire de cartographie.
- Architecture modulaire.
- Un quartier urbain réussi.
- Relais à réhabiliter.
- Grappin et treuil.
- Première expérience transversale jouable.

P1 :
- Trois prototypes urbains.
- Progression et atlas.
- Santé et interactions.
- Garage.
- Recherches narratives.
- Boost limité.

P2 :
- Armes supplémentaires.
- Personnalisation avancée.
- Autres activités.
- Études complémentaires.

Ne laisse pas tous les chantiers à 30 %.

Termine les briques prioritaires avant de multiplier les extensions.

Dès qu'un prototype est jouable, conserve une version stable.

# RÈGLES DE TRAVAIL

- Autonomie complète.
- Pas de demande d'approbation intermédiaire.
- Utilisation de sous-agents lorsque pertinente.
- Commits et push réguliers.
- Aucun achat.
- Aucune API payante supplémentaire.
- Aucun remplacement destructeur des fonctionnalités existantes.
- Pas de modification majeure du mode Libre.
- Pas de régression volontaire sur les anciens mondes.
- Pas de développement de systèmes abstraits sans usage démontré.
- Pas de chantier général de performance.
- Ne pas consacrer des heures à un détail invisible.
- Ne pas produire uniquement de la documentation.
- Préférer une expérience courte et excellente à un monde immense
  sans rien à faire.

Vérifie visuellement les réalisations.
Compare-les régulièrement aux illustrations de référence.

Lorsque les éléments sont stables, intégrer les laboratoires
derrière des entrées expérimentales distinctes sur main.

Le mode Libre normal ne doit pas charger inutilement leurs
ressources.

Publier les versions stables afin que je puisse les consulter
directement sur GitHub Pages depuis ma tablette.

Si une expérimentation est trop instable pour être publiée,
la conserver sur la branche de travail et poursuivre les autres.

Respecter les règles de version du dépôt.

# RAPPORT FINAL

À mon retour, je veux obtenir :

1. Le lien du portail des laboratoires.
2. Les liens directs de chaque prototype jouable.
3. Une galerie des réalisations 3D.
4. Les cartes candidates et leur comparaison.
5. Les principales décisions de conception proposées.
6. Les fonctionnalités terminées.
7. Les expérimentations incomplètes.
8. Les limites techniques.
9. Les recommandations pour poursuivre.
10. Les décisions importantes nécessitant mon avis.

Travaille aussi longtemps que nécessaire.

Si tu termines les priorités avant mon retour, poursuis les
objectifs secondaires tant qu'ils apportent une réelle valeur.

Tu peux commencer immédiatement.
````

---

# 14. Ma vision de JPL après cette réflexion

Je pense qu'on commence à identifier ce qui pourrait rendre ce jeu vraiment singulier.

Tu incarnes un cactus livreur dans une civilisation végétale mourante, au volant d'un véhicule que tu construis et personnalises progressivement.

Tu traverses un monde immense, tu découvres ses secrets, tu bricoles des solutions improbables avec les moyens du bord, tu livres des habitants isolés et tu rétablis progressivement l'eau.

À chaque région restaurée, quelque chose change physiquement dans le paysage.

Une lumière se rallume au loin.

Une route redevient fréquentée.

Une boulangerie recommence à produire du pain.

Une voix revient à la radio.

Et lorsque tu retournes plusieurs heures plus tard dans un endroit que tu avais découvert complètement mort, tu y retrouves une petite communauté qui vit désormais grâce à toi.

**C'est cette transformation du monde qui pourrait donner envie d'y revenir, bien davantage qu'un compteur de kilomètres ou qu'une nouvelle voiture à débloquer.**
