## Consigne prioritaire pour les points d’intérêt (POI)

**Retirer les POI faits maison dont le rendu est trop sommaire.** Avant d’ajouter de nouveaux lieux, chercher des modèles existants de qualité qui s’intègrent à un désert post-apocalyptique. Mieux vaut moins de lieux, reconnaissables et crédibles, que conserver tout le catalogue actuel.

1. Inventorier les POI actuels en distinguant les constructions générées maison des modèles importés déjà convaincants. Examiner leur rendu depuis la route et à hauteur du véhicule.
2. Pour chaque lieu à retirer, chercher d’abord un remplacement direct via les [MCP d’assets](../mcp-assets.md). Privilégier les structures abandonnées, rouillées, éventrées ou partiellement ensablées. Vérifier la licence, la redistribution et le coût de rendu.
3. **Adapter les lieux aux assets trouvés.** Si aucun équivalent convaincant n’existe, changer la nature du POI ou composer une scène avec plusieurs modèles compatibles. Par exemple, une raffinerie maison peut laisser place à un dépôt de carburant abandonné avec des cuves rouillées, une citerne renversée et un poste de garde déserté.
4. Si les recherches ne donnent rien de satisfaisant, retirer le lieu du tirage. Éviter de recréer une approximation en primitives pour remplir la carte. Mettre à jour les noms, les destinations de mission et les événements qui dépendaient du lieu.

Conserver le placement procédural pour varier les implantations, l’orientation et les accessoires. Adapter le terrain, les accès et les collisions aux dimensions réelles des modèles. Vérifier en jeu la lisibilité à grande vitesse, les passages praticables et les performances avant de généraliser un remplacement.

---

Je pense que **le plus gros potentiel de Raptor Drive, c'est de donner l'impression que le monde continue de vivre indépendamment du joueur**.

Tu roules depuis trois minutes dans un désert silencieux. Au loin, tu aperçois une colonne de fumée. Un avion passe à basse altitude au-dessus de toi. Quelques kilomètres plus loin, tu découvres un convoi accidenté, des marchandises éparpillées et une trentaine de zombies attirés par l'incendie. Pendant ce temps, une tempête se forme à l'horizon.

Rien ne t'oblige à t'arrêter. Tu peux foncer dedans, contourner la scène ou simplement continuer ta route.

Je construirais tout un système autour de cette idée, avec plusieurs échelles d'événements qui se superposent.

# 1. Les cinq échelles de vie du monde

| Échelle | Portée | Durée | Fréquence indicative |
|---|---:|---:|---:|
| Micro-événement | 0–50 m | 1–10 s | Toutes les 5–20 s |
| Événement local | 50–300 m | 10–60 s | Toutes les 30–90 s |
| Rencontre | 300–1 200 m | 1–5 min | Toutes les 2–5 min |
| Événement régional | 1–10 km | 3–15 min | Toutes les 5–15 min |
| Événement exceptionnel | Monde entier | Variable | Toutes les 20–60 min |

Ces fréquences seraient modulées selon le biome, l'heure, la météo, la vitesse et les événements précédents. Il faut conserver de véritables moments de solitude.

---

# 2. Micro-événements — Le désert qui respire

Ce sont probablement ceux qui apporteraient le plus de vie pour le moins de ressources.

| Événement | Comportement | Coût estimé |
|---|---|---|
| Boule de branches sèches | Traverse la route poussée par le vent, rebondit sur le véhicule | 🟢 |
| Sac plastique | Vole en tourbillonnant, peut se coller brièvement au pare-brise | 🟢 |
| Journal abandonné | Des feuilles s'envolent au passage du véhicule | 🟢 |
| Petit tourbillon de sable | Se forme, avance quelques mètres puis disparaît | 🟢 |
| Rafale de sable | Traverse horizontalement la route | 🟢 |
| Lézard | S'enfuit sous un rocher | 🟢 |
| Serpent | Traverse lentement une piste | 🟢 |
| Corbeaux | Décollent d'une carcasse à l'approche du joueur | 🟢 |
| Végétation sèche | Se couche sous une rafale | 🟢 |
| Panneau métallique | Tremble et grince sous le vent | 🟢 |
| Tôle détachée | S'envole depuis un bâtiment abandonné | 🟢 |
| Cailloux | Dévalent occasionnellement une pente | 🟢 |
| Câble électrique | Oscille entre deux poteaux | 🟢 |
| Insectes | Nuage localisé autour d'un cadavre ou d'une oasis | 🟢 |
| Poussière sur les crêtes | Le vent arrache du sable au sommet des dunes | 🟢 |
| Canette abandonnée | Roule sur le bitume et réagit aux roues | 🟢 |
| Enseigne lumineuse | Clignote de manière irrégulière la nuit | 🟢 |
| Bâche déchirée | Claque sur une clôture ou une épave | 🟢 |

Je donnerais une importance particulière au **souffle du véhicule**. Quand tu passes à 180 km/h près d'une station abandonnée, les papiers s'envolent, les buissons bougent, une portière mal fermée claque et les oiseaux décollent.

Même sans rencontrer un seul personnage, le monde paraît vivant.

---

# 3. La faune

J'aimerais beaucoup introduire une vraie faune désertique, avec des comportements simples mais crédibles.

| Animal | Comportement | Région |
|---|---|---|
| Vautours | Tournent au-dessus des carcasses et des accidents | Toutes |
| Corbeaux | Se posent sur les poteaux, les épaves et les panneaux | Toutes |
| Coyotes | Traversent les routes au crépuscule | Mojave, Arizona |
| Chacals | Se déplacent entre les carcasses | Sahara, Namib |
| Fennecs | Fuient entre les dunes | Sahara |
| Kangourous | Traversent en petits groupes | Outback |
| Dromadaires | Caravanes errantes, certains chargés de marchandises | Sahara |
| Chevaux sauvages | Galopent parallèlement au véhicule | Mojave |
| Oryx | Se déplacent en troupeaux dans les plaines | Namib |
| Vigognes | Occupent les hauts plateaux | Atacama |
| Chèvres sauvages | Escaladent les falaises | Régions rocheuses |
| Chauves-souris | Sortent des tunnels au coucher du soleil | Canyons |
| Flamants roses | S'envolent depuis les rares lacs | Atacama |
| Chiens errants | Fouillent les villages abandonnés | Zones urbaines |

### Des comportements collectifs

Un troupeau de chevaux au loin qui commence à courir lorsque tu approches, puis se sépare en deux pour éviter ton véhicule, ferait une scène magnifique.

Techniquement, un troupeau pourrait être piloté par un seul meneur. Les autres animaux suivent avec des décalages et quelques variations individuelles.

Au loin, une animation simplifiée ou des silhouettes suffiraient. La physique détaillée resterait réservée aux interactions proches.

### Une faune qui indique quelque chose

- Des vautours annoncent une carcasse ou un accident.
- Des oiseaux qui s'envolent signalent une horde cachée.
- Des insectes indiquent une présence d'eau.
- Un troupeau qui fuit annonce une perturbation.
- Des chauves-souris permettent de repérer une grotte.

Le joueur apprendrait progressivement à lire le monde.

---

# 4. Les phénomènes météorologiques

Actuellement, la tempête de sable sert surtout à masquer le changement de désert. Je développerais une météo qui existe géographiquement et que l'on peut observer de loin.

## Les petits phénomènes

| Phénomène | Effet |
|---|---|
| Vent de sable | Voiles de poussière au ras du sol |
| Mirage | Reflet apparent du ciel sur le bitume chaud |
| Brume matinale | Remplit les vallées et les bassins |
| Nuages de poussière | Se détachent des falaises |
| Rafales latérales | Légère perturbation de la conduite à haute vitesse |
| Brouillard salin | Visibilité réduite dans les lacs asséchés |
| Nuages passagers | Grandes ombres mobiles sur le paysage |
| Petites averses | Assombrissement local du sol et poussière atténuée |

## Les dust devils

**Un indispensable pour ce jeu.**

Des colonnes de sable de 5 à 100 m de haut qui apparaissent dans les plaines chaudes.

- Elles se déplacent selon le vent.
- Elles aspirent les papiers, branches et petits déchets.
- On peut les traverser.
- La visibilité chute momentanément.
- Les plus importantes peuvent déplacer des objets légers.
- Certaines se forment par groupes de trois ou quatre.

Visuellement, quelques couches de géométrie transparente animée, une base poussiéreuse et des débris suffiraient. Il faudrait surveiller le coût des transparences lorsqu'on les traverse.

## Les fronts de tempête

Imagine un mur de sable orange qui s'étend sur tout l'horizon.

Tu le vois arriver plusieurs minutes à l'avance. Tu peux essayer de le distancer ou foncer dedans.

Il aurait plusieurs phases.

1. Le ciel change légèrement de couleur.
2. Le vent se renforce.
3. Les objets légers commencent à voler.
4. Le front devient visible.
5. Le joueur est englouti.
6. La visibilité tombe à quelques dizaines de mètres.
7. Le silence revient progressivement.

Après son passage, certaines routes seraient partiellement recouvertes de sable et de nouveaux débris seraient visibles.

## Les événements météorologiques rares

| Événement | Spectacle | Coût estimé |
|---|---|---|
| Orage sec | Éclairs sans pluie, tonnerre lointain | 🟢 |
| Pluie dans le désert | Sol sombre et flaques temporaires | 🟡 |
| Tempête électrique | Éclairs multiples dans les nuages de poussière | 🟡 |
| Crue éclair | Un canyon sec se remplit progressivement d'eau | 🟠 |
| Tornade de sable géante | Colonne visible à plusieurs kilomètres | 🟡 |
| Chute de grêle | Impacts sur la carrosserie et le sol | 🟡 |
| Nuage de cendres | Atmosphère volcanique dans l'Atacama | 🟢 |
| Tempête nocturne | Éclairs révélant des silhouettes dans le sable | 🟡 |

Pour les crues, je limiterais le phénomène à certains canyons spécialement générés. Un niveau d'eau animé et un courant prédéfini permettraient d'éviter une simulation hydraulique complète.

---

# 5. Les événements routiers

C'est ici qu'on peut vraiment enrichir le plaisir de conduite.

## Les véhicules autonomes

Le jeu possède déjà beaucoup de véhicules, mais le monde routier gagnerait énormément à accueillir quelques conducteurs indépendants.

| Rencontre | Comportement |
|---|---|
| Camion-citerne | Roule lentement sur les grands axes |
| Convoi militaire | Trois à six véhicules en formation |
| Pick-up de survivants | Traverse le désert en laissant un panache de poussière |
| Motards | Dépassent le joueur puis quittent la route |
| Concurrent solitaire | Accélère lorsqu'on le rejoint |
| Camion fou | Roule à pleine vitesse avec une trajectoire instable |
| Buggy de rallye | Coupe les dunes en suivant un itinéraire hors-piste |
| Dépanneuse | Transporte une épave |
| Bus abandonné en mouvement | Descend une pente sans conducteur |
| Véhicule poursuivi | Fuit une horde ou un autre véhicule |
| Camion de marchandises | Perd occasionnellement une partie de son chargement |
| Voiture fantôme | Phares visibles uniquement la nuit, disparaît derrière un virage |

Je garderais une circulation très faible pour préserver l'ambiance post-apocalyptique.

Le simple fait d'apercevoir **deux phares à l'horizon en pleine nuit** deviendrait un événement.

## Les accidents générés

Des scènes apparaîtraient dans des configurations différentes.

- Camion renversé en travers de la route.
- Citerne percée qui laisse une traînée inflammable.
- Transporteur de voitures accidenté servant de rampe.
- Semi-remorque suspendu au bord d'une falaise.
- Carambolage de quinze véhicules sur une autoroute.
- Bus renversé rempli de zombies.
- Pont en cours d'effondrement.
- Voiture abandonnée dont le moteur tourne encore.
- Barrière défoncée suivie de traces de freinage jusqu'au ravin.
- Camion de bois ayant perdu son chargement.
- Remorque contenant des dizaines de pneus qui dévalent la route.

Certaines scènes seraient de simples décors. D'autres seraient encore en train de se produire lorsque le joueur arrive.

### Mon préféré — La remorque qui lâche

Tu suis un camion transportant des caisses et des fûts.

Sa porte arrière commence à vibrer, puis s'ouvre. Des dizaines d'objets roulent sur la route à différentes vitesses.

Tu dois improviser une trajectoire ou foncer dans le tas.

Le jeu possède déjà une bonne partie de la physique nécessaire avec `props.ts` et `debris.ts`.

---

# 6. Les événements ferroviaires

Le jeu possède déjà des voies ferrées et des trains abandonnés. J'en profiterais pour introduire un véritable train dynamique.

### Le train de marchandises

- Une locomotive diesel.
- Entre 10 et 40 wagons.
- Une vitesse de 40 à 100 km/h.
- Un klaxon audible à grande distance.
- Un long panache de fumée.
- Des vibrations à proximité des rails.
- Des feux rouges aux passages à niveau.
- Des wagons plats pouvant transporter des véhicules.

On pourrait faire la course avec lui, le suivre, essayer de passer devant ou sauter par-dessus depuis un talus.

### Variantes rares

- Train militaire chargé de blindés.
- Train-citerne dont un wagon est en feu.
- Train complètement rouillé roulant de nuit.
- Train transportant des conteneurs ouverts remplis de zombies.
- Train déraillé qui bloque un canyon.
- Train de marchandises perdant progressivement sa cargaison.

Techniquement, la trajectoire serait entièrement contrainte aux rails. Les wagons éloignés n'auraient besoin ni de suspension simulée ni de physique individuelle.

**Potentiel spectaculaire énorme pour un coût raisonnable.**

---

# 7. Le ciel doit également vivre

Le ciel représente une grande partie de l'image dans un jeu désertique. Il mérite ses propres événements.

| Événement | Description | Rareté |
|---|---|---|
| Avion de ligne | Traînée de condensation très haute | Courant |
| Petit avion à hélice | Relie deux aérodromes | Occasionnel |
| Hélicoptère | Survole les routes et les installations | Occasionnel |
| Chasseurs militaires | Passage supersonique en formation | Rare |
| Avion cargo | Largage de caisses sous parachute | Rare |
| Ballon météo | Dérive lentement avec le vent | Occasionnel |
| Drone | Observe une zone avant de repartir | Occasionnel |
| Fusée éclairante | Monte depuis une position inconnue | Rare |
| Avion en difficulté | Fume et perd progressivement de l'altitude | Très rare |
| Étoile filante | Traverse le ciel nocturne | Occasionnel |
| Pluie de météores | Plusieurs minutes de spectacle nocturne | Très rare |
| Satellite | Petit point lumineux régulier dans le ciel | Courant |
| Rentrée atmosphérique | Traînées lumineuses qui se fragmentent | Exceptionnel |
| Éclipse solaire | Obscurité progressive en pleine journée | Exceptionnel |

### Le passage de chasseurs

Deux avions arrivent derrière le joueur à très basse altitude, passent au-dessus de lui, soulèvent une traînée de poussière, puis disparaissent derrière les montagnes.

Le bruit arrive avec un léger décalage selon leur position.

C'est typiquement le genre de scène qui dure quatre secondes et dont on se souvient une heure après.

---

# 8. Les hordes et événements post-apocalyptiques

Puisque Raptor Drive possède déjà des zombies et des Uruk-hai, j'exploiterais beaucoup plus leurs interactions avec le monde.

## Les zombies

- Groupe errant sur une autoroute déserte.
- Horde qui traverse une plaine en migration.
- Zombies agglutinés devant une porte de bunker.
- Groupe qui tombe d'un camion ouvert.
- Zombies qui émergent d'une tempête de sable.
- Station-service apparemment vide qui s'anime au premier coup de klaxon.
- Zombies couchés au milieu d'un cimetière de voitures.
- Groupe attiré par une alarme de véhicule.
- Horreurs qui sortent d'un tunnel au coucher du soleil.
- Zombies qui tombent d'un pont au passage du joueur.
- Colonne de silhouettes avançant dans le brouillard matinal.

## Les Uruk-hai

Je leur donnerais une présence beaucoup plus organisée.

- Patrouille en formation.
- Barrage improvisé sur une route.
- Campement éclairé par des braseros.
- Colonne de marche dans un canyon.
- Groupe qui descend une colline en courant.
- Sentinelles sur les ruines d'un ouvrage.
- Rassemblement autour d'un feu de camp.
- Affrontement avec une horde de zombies.

### Les hordes géantes

Imagine une autoroute entièrement recouverte de silhouettes sur plusieurs centaines de mètres.

On pourrait donner l'impression de voir 300 à 500 individus sans les simuler tous.

| Distance | Représentation envisagée |
|---|---|
| Au-delà de 250 m | Silhouettes animées instanciées |
| 80–250 m | Modèles très simplifiés, animations partagées |
| 25–80 m | Déplacements individuels simplifiés |
| Moins de 25 m | Interactions physiques limitées aux individus proches |

Les corps articulés conserveraient un plafond strict.

Ces événements respecteraient évidemment le réglage actuel permettant de désactiver les populations et le sang.

---

# 9. Les événements géologiques

Ils permettraient au relief lui-même de devenir vivant et interactif.

### Éboulements

En entrant dans un canyon, quelques petits cailloux tombent.

Une seconde plus tard, une partie de la falaise s'effondre et des blocs traversent la piste dans un nuage de poussière.

Certains pourraient être déclenchés par le passage du véhicule, d'autres spontanément.

### Autres idées

| Événement | Conséquence |
|---|---|
| Avalanche de sable | Une pente libère une vague de sable |
| Effondrement d'une arche | L'arche se fracture en quelques gros morceaux |
| Affaissement d'une mine | Un nuage de poussière s'élève, certains accès deviennent impraticables |
| Fissure dans un lac salé | Apparition d'une zone fragile ou accidentée |
| Chute de pierres | Des rochers traversent la route en montagne |
| Geyser de vapeur | Jet intermittent dans une région volcanique |
| Coulée de boue | Une piste devient glissante après la pluie |
| Tremblement de terre | Caméra, poussière, vibrations et dégâts localisés |
| Dune mouvante | Certaines routes changent légèrement après une tempête |
| Effondrement de terrain | Ouverture d'un passage vers une ancienne galerie |

Je préparerais des variantes intactes et endommagées des éléments concernés. Le changement de géométrie se ferait uniquement aux endroits conçus pour cela.

---

# 10. Les décors interactifs

Je voudrais que le joueur ait constamment envie de percuter des choses pour voir ce qui se passe.

| Décor | Interaction |
|---|---|
| Château d'eau | Fuite, jet d'eau, puis effondrement possible |
| Éolienne | Rotation selon le vent, arrêt ou perte d'une pale |
| Pylône électrique | Étincelles et coupure électrique locale |
| Réservoir de propane | Fuite audible puis explosion éventuelle |
| Pompe à essence | Incendie localisé |
| Station de lavage | Brosses et jets d'eau encore fonctionnels |
| Panneau publicitaire | Se détache, pivote ou tombe |
| Clôture grillagée | Se déforme puis s'arrache |
| Hangar | Portes coulissantes ou battantes destructibles |
| Serre abandonnée | Éclatement des vitres |
| Silo à grain | Déversement de son contenu |
| Grue de chantier | Charge suspendue qui oscille |
| Convoyeur de carrière | Transporte encore des pierres |
| Scie industrielle | Machine tournant dans une usine abandonnée |
| Pompe à pétrole | Mouvement mécanique lent et répétitif |
| Barrage routier | Herse, plots et barrières projetables |
| Portail de péage | Barre qui casse au passage |
| Lavomatic abandonné | Machines et linge qui volent |
| Antenne satellite | Oriente lentement sa parabole |
| Sirène de défense civile | Se déclenche à certains moments |
| Groupe électrogène | Éteint les lumières d'un camp si détruit |
| Pile de pneus | Se disperse dans toutes les directions |
| Camping-car | Auvent, portes et mobilier qui se détachent |

L'objectif serait d'introduire quelques réactions mémorables par lieu, en conservant la majorité du décor statique.

---

# 11. De nouveaux lieux et assets à ajouter

Les listes suivantes servent de pistes de recherche. Choisir les lieux en fonction des meilleurs assets post-apo disponibles et les utiliser en priorité pour remplacer les POI faits maison.

## Industriels

- Immense mine à ciel ouvert avec engins géants.
- Excavatrice à roue-pelle.
- Champs de pompes à pétrole.
- Raffinerie avec torchères actives.
- Centrale thermique avec tours aéroréfrigérantes.
- Centrale solaire à miroirs entourant une tour lumineuse.
- Cimetière d'éoliennes démantelées.
- Parc de stockage de conteneurs.
- Chantier naval au milieu d'un lac asséché.
- Complexe de concassage de pierres.
- Pipeline éventré.
- Décharge automobile avec compacteur.
- Usine de dessalement abandonnée.

## Militaires et scientifiques

- Silo à missiles ouvert.
- Base souterraine accessible par une grande rampe.
- Radar géant rotatif.
- Champ d'antennes paraboliques.
- Centre d'essais nucléaires.
- Ville factice destinée aux essais militaires.
- Bunker éventré.
- Cimetière de chars.
- Ballon captif de surveillance.
- Centre de lancement spatial.
- Cratère entouré d'un périmètre de quarantaine.
- Laboratoire improvisé sous des tentes.

## Routiers et urbains

- Drive-in abandonné avec écran géant.
- Parc d'attractions rouillé.
- Grande roue tournant avec le vent.
- Casino isolé au milieu du désert.
- Diner américain aux néons défaillants.
- Station-service gigantesque pour poids lourds.
- Parking à étages partiellement effondré.
- Centre commercial abandonné traversable.
- Village de caravanes.
- Motel enseveli sous le sable.
- Lotissement fantôme.
- Autodrome ovale désaffecté.
- Autoroute inachevée.
- Échangeur à plusieurs niveaux.
- Route suspendue au flanc d'un canyon.

## Naturels et étranges

- Forêt pétrifiée.
- Champ de cristaux de sel géants.
- Ancien récif fossilisé.
- Squelette de baleine dans un désert asséché.
- Squelettes de dinosaures.
- Grottes traversantes.
- Cheminées de fée.
- Labyrinthe de formations rocheuses.
- Cratère météoritique.
- Arches naturelles successives.
- Sources chaudes colorées.
- Lac temporaire rempli de flamants roses.
- Dunes noires volcaniques.
- Ancienne cité engloutie par le sable.
- Navire pétrolier échoué à plusieurs kilomètres de toute étendue d'eau.

---

# 12. Les événements qui évoluent avec l'heure

Le jeu possède déjà un cycle jour/nuit d'environ 29 minutes. Je l'exploiterais beaucoup plus.

| Heure | Changements |
|---|---|
| 4 h – 6 h | Brume basse, premiers animaux, extinction progressive des feux de camp |
| 6 h – 9 h | Oiseaux actifs, caravanes, hélicoptères, longues ombres |
| 9 h – 12 h | Activité industrielle, véhicules sur les routes |
| 12 h – 16 h | Chaleur maximale, mirages, tourbillons de sable, animaux cachés |
| 16 h – 18 h | Vent renforcé, poussière, troupeaux en déplacement |
| 18 h – 20 h | Chauves-souris, feux de camp, allumage progressif des installations |
| 20 h – 23 h | Hordes plus présentes, phares lointains, fusées éclairantes |
| 23 h – 4 h | Silence, événements étranges, signaux radio, météores |

### La nuit pourrait devenir un autre jeu

- Des fenêtres s'allument occasionnellement dans une ville supposée abandonnée.
- Des phares apparaissent sur une route parallèle.
- Une balise aéronautique rouge clignote au sommet d'une montagne.
- Un faisceau de projecteur balaie une base militaire.
- Un incendie éclaire l'horizon.
- Des silhouettes passent derrière les fenêtres d'un motel.
- Un néon grésille à plusieurs centaines de mètres.
- Des yeux d'animaux réfléchissent les phares.
- Une sirène retentit dans une ville fantôme.

La plupart de ces effets peuvent utiliser des matériaux émissifs et des halos précalculés, avec de vraies lumières dynamiques uniquement à proximité.

---

# 13. Les événements en chaîne — Ma fonctionnalité préférée

C'est ce qui permettrait de dépasser le simple catalogue d'événements aléatoires.

Un événement pourrait en provoquer d'autres.

### Exemple A — Le crash aérien

```text
Avion en difficulté
        ↓
Traînée de fumée visible à l'horizon
        ↓
Impact derrière une montagne
        ↓
Explosion et colonne de fumée
        ↓
Apparition d'une épave et de débris
        ↓
Arrivée de vautours et de zombies
        ↓
Extinction progressive de l'incendie
        ↓
Épave persistante dans le monde
```

### Exemple B — La tempête

```text
Vent qui se renforce
        ↓
Formation de plusieurs dust devils
        ↓
Front de sable
        ↓
Visibilité réduite
        ↓
Accident d'un convoi
        ↓
Route encombrée
        ↓
Véhicules partiellement ensevelis
```

### Exemple C — La panne électrique

```text
Éclair sur une installation
        ↓
Explosion d'un transformateur
        ↓
Extinction d'une partie du village
        ↓
Déclenchement des alarmes
        ↓
Arrivée d'une horde
        ↓
Incendie dans la station-service
```

### Exemple D — Le train

```text
Klaxon lointain
        ↓
Activation du passage à niveau
        ↓
Arrivée du train
        ↓
Une porte de wagon s'ouvre
        ↓
Des marchandises tombent sur la voie
        ↓
Obstacle temporaire sur la route
```

Avec une trentaine d'événements élémentaires compatibles entre eux, on pourrait créer des centaines de situations différentes.

---

# 14. Des événements exceptionnels et mystérieux

Je glisserais également des événements extrêmement rares, que certains joueurs pourraient mettre des heures à rencontrer.

| Événement | Description |
|---|---|
| Le convoi fantôme | Une dizaine de véhicules rouillés traversent le désert en pleine nuit |
| La lumière dans le ciel | Un objet lumineux stationne au-dessus d'un cratère puis disparaît |
| La ville réveillée | Toutes les lumières d'une ville abandonnée s'allument simultanément |
| La chasse sauvage | Une centaine de chevaux traversent une plaine au lever du soleil |
| La grande migration | Une horde interminable traverse une autoroute |
| Le soleil noir | Une éclipse plonge le désert dans l'obscurité |
| Le dernier vol | Un avion cargo en feu tente un atterrissage d'urgence sur l'autoroute |
| La pluie de feu | Une météorite se fragmente au-dessus du désert |
| La sirène | Toutes les sirènes d'une région se déclenchent simultanément |
| La tempête rouge | Le ciel devient rouge sombre, visibilité presque nulle |
| La course fantôme | Plusieurs véhicules de rallye apparaissent dans un nuage de poussière |
| Le signal | Une transmission radio répétitive mène à une installation étrange |
| Le cimetière réveillé | Les moteurs et phares de centaines d'épaves se mettent brièvement en marche |
| Le mur | Une gigantesque tempête de sable occupe tout l'horizon |

Je ne les annoncerais pas dans l'interface. Leur découverte ferait partie du plaisir.

---

# 15. Le son et la radio comme éléments du monde

Le jeu dispose déjà d'un système audio et d'une radio. Il y a un potentiel considérable pour connecter les événements à ces systèmes.

### Sons environnementaux spatialisés

- Klaxon d'un train lointain.
- Réacteur d'avion.
- Tonnerre qui résonne dans les canyons.
- Tôle qui claque dans un hangar.
- Câbles électriques qui sifflent.
- Hurlement de coyote.
- Cri de vautour.
- Éboulement derrière une montagne.
- Sirène lointaine.
- Moteur d'un véhicule invisible derrière une dune.
- Bourdonnement d'une ligne électrique.
- Crépitement d'un feu de camp.
- Grincement d'une éolienne.

### Des interruptions radio contextuelles

Occasionnellement, une émission pourrait être interrompue par un bulletin.

> *« Avis aux voyageurs… Un important front de sable se dirige vers les plaines du sud. Visibilité estimée à moins de cinquante mètres… »*

Ou une transmission improvisée.

> *« Ici convoi Delta… On vient de perdre le troisième camion… Si quelqu'un reçoit ce message, évitez le passage sous le viaduc… »*

Ou simplement un signal de détresse qui devient plus clair à mesure qu'on se rapproche de sa source.

Ces messages pourraient être liés à de véritables événements présents dans le monde. Ils fonctionneraient aussi via un canal radio indépendant lorsque la musique est désactivée.

---

# 16. Comment gérer tout cela sans perdre en performances

Je créerais un système central d'événements qui s'appuie sur le découpage actuel du monde.

## Trois niveaux de simulation

| Niveau | Distance indicative | Simulation |
|---|---:|---|
| Lointain | 500 m et plus | Position calculée selon le temps, silhouettes, fumée, sons |
| Intermédiaire | 100–500 m | Animations et trajectoires simplifiées |
| Proche | 0–100 m | Physique, collisions et interactions détaillées |

Les événements situés au-delà de la distance d'affichage n'existeraient que sous forme de données.

Un train à 8 km du joueur, par exemple, pourrait être représenté par quelques valeurs.

```ts
{
  type: 'freight-train',
  railwayId: 42,
  startTime: 1250,
  speed: 22,
  wagons: 24,
  seed: 89134
}
```

Sa position serait déduite du temps écoulé lorsqu'il redevient pertinent. Aucun besoin de simuler ses 24 wagons pendant tout le trajet.

## Un budget global strict

Je partirais sur ces plafonds initiaux, à ajuster après benchmark.

| Ressource | Budget supplémentaire proposé |
|---|---:|
| Événements régionaux visibles | 1 à 2 |
| Rencontres locales actives | 2 à 3 |
| Micro-événements simultanés | 8 |
| Véhicules autonomes détaillés | 2 à 4 |
| Animaux détaillés | 8 à 12 |
| Corps physiques supplémentaires | 12 à 20 |
| Lumières dynamiques supplémentaires | 0 à 2 |
| Émetteurs audio simultanés | 8 |
| Temps CPU du gestionnaire d'événements | Cible inférieure à 0,3 ms/image |

Ces budgets sont des objectifs de conception, à valider sur le matériel cible. Ils ne constituent pas encore des performances mesurées.

En particulier, les événements devraient partager les ressources existantes de débris, d'animations, de zombies et d'effets de particules.

## Une génération aléatoire crédible

L'apparition d'un événement dépendrait de plusieurs paramètres.

```text
Probabilité de base
× compatibilité du biome
× compatibilité du relief
× heure
× météo
× proximité d'un lieu adapté
× temps depuis le dernier événement similaire
× budget de performance disponible
```

Quelques règles importantes :

- Aucun train ailleurs que sur une voie ferrée.
- Aucun troupeau terrestre sur une falaise.
- Aucun accident qui apparaît soudainement devant le véhicule.
- Aucun obstacle incontournable créé sous les roues.
- Aucun événement majeur répété toutes les deux minutes.
- Aucun chargement brutal de modèle au moment de son apparition.
- Aucun événement dépendant uniquement de la direction de la caméra.
- Les événements restent cohérents si le joueur fait demi-tour.
- Les événements importants laissent des traces persistantes pendant la partie.

Je conserverais également des périodes de calme. Le contraste entre le silence et un événement spectaculaire augmente énormément son impact.

---

# 17. Les packs d’assets à rechercher en priorité

| Pack | Contenu | Réutilisation |
|---|---|---|
| **Déchets désertiques** | Branches roulantes, sacs, journaux, tôles, cartons, bâches | Partout |
| **Faune aérienne** | Vautour, corbeau, chauve-souris | Partout |
| **Faune terrestre** | Coyote, dromadaire, cheval, kangourou, lézard | Selon biome |
| **Fret ferroviaire** | Locomotive, wagon plat, citerne, wagon fermé, conteneur | Trains et épaves |
| **Transport routier** | Semi-remorque, citerne, camion militaire, bus, dépanneuse | Circulation et accidents |
| **Aéronautique** | Cargo, chasseur, hélicoptère, parachute | Ciel, crashs, aérodromes |
| **Accidents** | Carcasses modulaires, portières, essieux, moteurs, pneus | Routes et décharges |
| **Installations industrielles** | Torchère, transformateur, générateur, radar, château d'eau | Usines et villages |
| **Survivants** | Tentes, feux de camp, barricades, miradors, lampes | Camps et rencontres |
| **Signalisation animée** | Néons, enseignes, drapeaux, manches à air, projecteurs | Tous les sites |
| **Catastrophes** | Blocs rocheux, morceaux de pont, structures endommagées | Éboulements et destructions |

Chaque modèle important aurait idéalement plusieurs niveaux de détail, des matériaux partagés et une collision simplifiée. Les variantes détruites réutiliseraient autant que possible les pièces du modèle intact.

---

# 18. Ce que je développerais en premier

Si je devais sélectionner les fonctionnalités ayant le meilleur rapport entre immersion, temps de développement et performances :

| Priorité | Fonctionnalité | Impact | Complexité |
|---|---|---|---|
| 1 | Dust devils et rafales localisées | ★★★★★ | Faible |
| 2 | Vautours et oiseaux qui s'envolent | ★★★★★ | Faible |
| 3 | Déchets animés par le vent et le véhicule | ★★★★☆ | Faible |
| 4 | Colonnes de fumée et incendies lointains | ★★★★★ | Faible |
| 5 | Passages d'avions et d'hélicoptères | ★★★★★ | Faible |
| 6 | Événements sonores spatialisés | ★★★★★ | Faible |
| 7 | Enseignes, éclairages et vie nocturne | ★★★★★ | Faible |
| 8 | Accidents routiers procéduraux | ★★★★★ | Moyenne |
| 9 | Trains de marchandises | ★★★★★ | Moyenne |
| 10 | Hordes migratoires | ★★★★★ | Moyenne |
| 11 | Troupeaux d'animaux | ★★★★☆ | Moyenne |
| 12 | Tempêtes géographiques | ★★★★★ | Moyenne |
| 13 | Véhicules autonomes et convois | ★★★★★ | Élevée |
| 14 | Éboulements dynamiques | ★★★★☆ | Moyenne |
| 15 | Événements en chaîne | ★★★★★ | Élevée |

---

## À quoi ressembleraient dix minutes de jeu ?

| Temps | Ce que vit le joueur |
|---|---|
| 00:00 | Départ au lever du soleil, légère brume dans la vallée. |
| 00:25 | Une boule de branches sèches traverse la route. |
| 00:50 | Des corbeaux décollent d'une voiture abandonnée. |
| 01:20 | Deux chasseurs passent à très basse altitude. |
| 02:10 | Un tourbillon de sable se forme au pied d'une dune. |
| 02:45 | Le joueur aperçoit une colonne de fumée au loin. |
| 03:30 | Un camion-citerne accidenté brûle sur le bord de la route. Une horde commence à arriver. |
| 04:15 | Longue traversée silencieuse d'un lac salé. |
| 05:20 | Un troupeau de chevaux galope parallèlement au véhicule. |
| 06:00 | Un klaxon de train retentit derrière une montagne. |
| 06:40 | Le joueur rejoint le train et roule à côté des wagons. |
| 07:30 | Une fusée éclairante monte au-dessus d'un village. |
| 08:15 | Le vent se renforce. Des papiers et des tôles traversent la route. |
| 09:00 | Un immense front de sable apparaît à l'horizon. |
| 09:40 | Un convoi militaire sort de la poussière en sens inverse. |
| 10:00 | Le joueur est englouti par la tempête, seuls les phares des véhicules restent visibles. |

Le tout sans cinématique, sans interruption de la conduite et sans ajouter une multitude d'icônes sur la mini-carte.

**Ma vision pour Raptor Drive serait un mélange de road trip solitaire, de chaos physique et de spectacle environnemental imprévisible.** Un jeu dans lequel on peut simplement décider de rouler tout droit pendant une heure et avoir malgré tout des histoires à raconter à la fin.
