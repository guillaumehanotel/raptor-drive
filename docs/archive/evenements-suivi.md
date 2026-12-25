# Suivi : événements dynamiques

Mise en œuvre de `docs/archive/idees-evenements-dynamiques.md`, commencée le 23/12/2026 à partir de `e2e1157`.
**À relire après chaque compactage, avant toute action.**

États : `à faire`, `fait`, `adapté` (même idée, autre forme), `écarté` (raison donnée).

## Prochaine action

Terminé. Scripts de travail : `bench-results/night/` (hors git). **Une seule capture à la fois** : deux navigateurs en parallèle ont fait redémarrer le pilote de la carte graphique.

## Lots

| Lot | État | Commit |
|---|---|---|
| 0 Mesure de départ | fait | `e2e1157` |
| 1 Lieux | fait | voir git |
| 2 Socle | fait | voir git |
| 3 Désert qui respire | fait | voir git |
| 4 Faune | fait | voir git |
| 5 Ciel | fait | voir git |
| 6 Nuit et heures | fait | voir git |
| 7 Accidents et décors | fait | voir git |
| 8 Train | fait | voir git |
| 9 Circulation | fait | voir git |
| 10 Hordes et Uruk-hai | fait | voir git |
| 11 Géologie | fait | voir git |
| 12 Tempêtes et phénomènes rares | fait | voir git |
| 13 Chaînes et mystères | fait | voir git |
| 14 Radio | fait | voir git |
| 15 Équilibrage | fait | fréquences de `RULES` et `LOCAL`, relecture critique, voir git |
| 16 Bilan, mail, extinction | fait | `docs/archive/bilan-evenements.html` ; mail à envoyer à la main, extinction sans objet après 08:30 |

## Décisions

- Lieux : seuls ceux qui ont des modèles importés convaincants existent. Retirés : motel, aire de repos, poste de contrôle, panneau, village, centrale solaire, raffinerie, observatoire, port, anneau, carrière, motocross, barrage, canal. Ouvrages gardés : ponts, tunnels, voie, échangeur, glissières, oléoduc, aqueduc.
- Un seul matériau vieilli partagé par tout le « kit » (`src/kit.ts`) : peu de changements d'état pour la carte graphique, aspect cohérent entre catalogues.
- `node tools/live.mjs` conduit le vrai jeu et mesure les images ; `node tools/find-sites.mjs` donne où voir chaque lieu.
- `tools/test-dial.mjs` se lance avec `node --experimental-strip-types` (déjà le cas avant).

## Mesures

Événements coupés → activés, moyenne ms : lots 5 et 6, conduite 19,17 → 18,61, dunes 16,83 → 16,67 ; lots 7 à 9, conduite 18,44 → 19,17, dunes 16,67 → 16,67.
 Lots 10 à 13, conduite 18,50 → 18,89, dunes 16,67 → 16,67. Version finale, mesure plus bruyante que la nuit : conduite 22,22 → 20,28, dunes 19,11 → 17,11, nuit 19,50 → 17,72, donc un écart plus petit que le bruit.

Banc 1920 × 1080, RTX 4070 Ti SUPER, moyenne ms / 95e centile / carte ms.

| Scène | `e2e1157` | Lot 1 |
|---|---|---|
| dunes | 18,60 / 33,30 / 9,75 | 16,67 / 16,8 / 7,82 |
| cliffs | 16,93 / 16,80 / 8,77 | 17,03 / 16,8 / 8,82 |
| salt | 16,68 / 16,75 / 7,33 | 16,67 / 16,7 / 8,63 |
| drive | 19,59 / 33,40 / 12,36 | 18,71 / 33,3 / 11,44 |
| cabin | 30,73 / 49,90 / 23,44 | |
| sunset | 16,79 / 16,80 / 8,39 | |
| night | 17,20 / 16,80 / 8,73 | 17,25 / 16,8 / 9,10 |
| storm | 17,00 / 16,80 / 8,66 | |

Événements coupés puis activés, même version :

| Scène | Lot | Coupés | Activés |
|---|---|---|---|
| dunes | 3 | 16,67 / 16,7 / 8,8 | 16,67 / 16,7 / 9,54 |
| drive | 3 | 18,92 / 33,4 / 11,16 | 19,04 / 33,3 / 11,12 |
| night | 3 | 17,50 / 16,8 / 9,14 | 17,29 / 16,8 / 9,05 |
| dunes | 4 | 16,67 / 16,8 / 8,95 | 16,87 / 16,8 / 8,75 |
| drive | 4 | 18,62 / 33,3 / 11,16 | 18,96 / 33,3 / 11,31 |

## §2 Micro-événements — Le désert qui respire

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Boule de branches sèches | fait | `tumbleweed` |
| Sac plastique | fait | `plastic-bag`, se plaque sur le pare-brise |
| Journal abandonné | fait | `newspapers` |
| Petit tourbillon de sable | fait | `small-whirl` |
| Rafale de sable | fait | `sand-gust` |
| Lézard | fait | `lizard` |
| Serpent | fait | `snake` |
| Corbeaux | fait | `startled-crows` |
| Végétation sèche | fait | `bent-plants`, vent dans `src/props.ts` |
| Panneau métallique | fait | `shaking-sign` |
| Tôle détachée | fait | `flying-sheet` |
| Cailloux | fait | `pebbles` |
| Câble électrique | fait | `loose-cable` |
| Insectes | fait | `insects` |
| Poussière sur les crêtes | fait | `crest-dust` |
| Canette abandonnée | fait | `rolling-can` |
| Enseigne lumineuse | fait | `neon` |
| Bâche déchirée | fait | `flapping-tarp` |
| Souffle du véhicule | fait | `draught` dans `src/events/blown.ts`, déchets de `litter.ts`, plantes écartées |

## §3 La faune

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Vautours | fait | `vultures` : cercles au-dessus d'une carcasse, deux à table qui s'envolent |
| Corbeaux | fait | `crows`, `startled-crows` |
| Coyotes | fait | `coyotes` et hurlements lointains (`howl`) |
| Chacals | fait | `jackals`, autour d'une carcasse |
| Fennecs | fait | `fennecs` |
| Kangourous | fait | `kangaroos` |
| Dromadaires | fait | `camels`, traversent la route en file |
| Chevaux sauvages | fait | `wild-horses`, galopent à côté du véhicule |
| Oryx | fait | `oryx`, et `gazelles` en plus |
| Vigognes | fait | `vicunas` |
| Chèvres sauvages | fait | `wild-goats`, seulement sur les pentes |
| Chauves-souris | fait | `bats`, au crépuscule |
| Flamants roses | fait | `flamingos` sur un lac temporaire, `high-flight` en vol |
| Chiens errants | fait | `stray-dogs`, courent après le véhicule près des lieux |
| Des vautours annoncent une carcasse ou un accident | fait | `vultures` ; réutilisé par les accidents |
| Des oiseaux qui s'envolent signalent une horde cachée | fait | `hordes.ts` hidden-horde |
| Des insectes indiquent une présence d'eau | fait | `swarm` au bord du lac et sur les carcasses |
| Un troupeau qui fuit annonce une perturbation | fait | `fleeing-herd` déclenche séisme, sable ou éboulement derrière lui |
| Des chauves-souris permettent de repérer une grotte | fait | `bats` sort des tunnels, ponts et pieds de falaise |
| Troupeau mené par un seul animal, qui se sépare en deux | fait | `src/events/herd.ts` |

## §4 Les phénomènes météorologiques

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Vent de sable | fait | `blown-sand` |
| Mirage | fait | reflet du ciel sur sel et routes, `src/ground.ts` |
| Brume matinale | fait | `morning-mist` |
| Nuages de poussière | fait | `cliff-dust`, `sand-wave` |
| Rafales latérales | fait | poussée latérale dans `src/events/air.ts` |
| Brouillard salin | fait | `salt-fog` |
| Nuages passagers | fait | `passing-clouds`, ombres sur le sol et le véhicule |
| Petites averses | fait | `shower`, sol mouillé et flaques |
| Dust devils (5 à 100 m, groupes, aspiration, traversables) | fait | `dust-devil`, `src/events/whirl.ts` |
| Front de tempête en 7 phases, avec traces | fait | `front.ts`, `storms.ts` sand-front, sand-drift, buried-convoy |
| Orage sec | fait | `storms.ts` dry-lightning, struck-bush |
| Pluie dans le désert | fait | `storms.ts` desert-rain, flaques du shader de sol |
| Tempête électrique | fait | `storms.ts` electric-storm |
| Crue éclair | adapté | `storms.ts` flash-flood, dans les ravins sous les ponts |
| Tornade de sable géante | fait | `storms.ts` giant-whirl |
| Chute de grêle | fait | `storms.ts` hailstorm |
| Nuage de cendres | fait | `storms.ts` ash-cloud |
| Tempête nocturne | fait | `storms.ts` night-storm |

## §5 Les événements routiers

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Camion-citerne | fait | `slow-tanker`, 11 à 15 m/s |
| Convoi militaire | fait | `convoy`, trois à six véhicules, s'arrête si l'un est percuté |
| Pick-up de survivants | fait | `survivors`, hors-piste, évite le joueur |
| Motards | fait | `bikers`, viennent de derrière, doublent puis quittent la route (Suzuki SV650 du garage) |
| Concurrent solitaire | fait | `lone-racer` (Impala du garage), accélère à 55 m |
| Camion fou | fait | `mad-truck`, 31 m/s, klaxon bloqué |
| Buggy de rallye | fait | `rally-buggy` (Dune Hopper), décolle sur les crêtes |
| Dépanneuse | adapté | `tow-truck` : plateau portant une épave |
| Bus abandonné en mouvement | fait | `runaway-bus`, seulement dans les descentes |
| Véhicule poursuivi | fait | `chase`, deux poursuivants qui tirent |
| Camion de marchandises | fait | `goods-truck`, perd un objet toutes les 7 à 16 s |
| Voiture fantôme | fait | `ghost-car` et `ghost-lights` |
| Camion renversé en travers de la route | fait | `overturned-truck`, `src/events/kinds/accidents.ts` |
| Citerne percée qui laisse une traînée inflammable | fait | `leaking-tanker`, la flamme remonte la traînée |
| Transporteur de voitures accidenté servant de rampe | fait | `car-carrier`, rampe solide de 15 m |
| Semi-remorque suspendu au bord d'une falaise | fait | `hanging-trailer`, au bord du ravin des ponts, bascule à l'approche |
| Carambolage de quinze véhicules sur une autoroute | fait | `pile-up`, quinze véhicules, un passage libre |
| Bus renversé rempli de zombies | fait | `bus-of-dead`, quatorze passagers sortent un à un |
| Pont en cours d'effondrement | adapté | `falling-bridge` : des blocs tombent des bords, le tablier reste praticable |
| Voiture abandonnée dont le moteur tourne encore | fait | `idling-car` |
| Barrière défoncée suivie de traces de freinage jusqu'au ravin | fait | `broken-barrier` |
| Camion de bois ayant perdu son chargement | fait | `log-truck` |
| Remorque contenant des dizaines de pneus qui dévalent la route | fait | `tire-slide`, quarante pneus |
| La remorque qui lâche | fait | `loose-trailer` : la porte vibre, s'ouvre, 46 objets |

## §6 Les événements ferroviaires

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Une locomotive diesel | fait | `src/events/kinds/trains.ts` |
| Entre 10 et 40 wagons | fait | 10 à 40, deux locomotives au-delà de 24 |
| Une vitesse de 40 à 100 km/h | adapté | 43 à 97 km/h |
| Un klaxon audible à grande distance | fait | portée 420 m à mi-volume, retardé par la distance |
| Un long panache de fumée | fait | 15 s de fumée laissée sur place |
| Des vibrations à proximité des rails | fait | caméra, sous 75 m |
| Des feux rouges aux passages à niveau | fait | poteaux permanents et sonnerie, `SiteLife.crossings` |
| Des wagons plats pouvant transporter des véhicules | fait | trois pick-up par wagon |
| Train militaire chargé de blindés | fait | `military-train` |
| Train-citerne dont un wagon est en feu | fait | `burning-train` |
| Train complètement rouillé roulant de nuit | fait | `ghost-train`, sans feux ni klaxon, la nuit |
| Train transportant des conteneurs ouverts remplis de zombies | fait | `dead-train`, quelques-uns sautent |
| Train déraillé qui bloque un canyon | fait | `derailed-train`, choisit l'endroit le plus encaissé ; plus aucun train ne passe sur la ligne |
| Train de marchandises perdant progressivement sa cargaison | fait | `spilling-train` |

## §7 Le ciel doit également vivre

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Avion de ligne | fait | `airliner`, traînées de condensation, feux la nuit |
| Petit avion à hélice | fait | `bushplane`, suit le relief |
| Hélicoptère | fait | `helicopter`, un ou deux rotors, sable soulevé, projecteur la nuit |
| Chasseurs militaires | fait | `fighters` |
| Avion cargo | fait | `cargo-drop`, quatre caisses sous parachute qui éclatent au choc |
| Ballon météo | fait | `weather-balloon` |
| Drone | fait | `drone`, observe le véhicule puis repart |
| Fusée éclairante | fait | `signal-flare` |
| Avion en difficulté | fait | `failing-plane` puis `air-crash` |
| Étoile filante | fait | `shooting-star` |
| Pluie de météores | fait | `meteor-shower` |
| Satellite | fait | `satellite` |
| Rentrée atmosphérique | fait | `reentry` |
| Éclipse solaire | fait | `eclipse` et `uEclipse` dans `src/sky.ts`, couronne et étoiles |
| Passage de chasseurs à très basse altitude, son décalé | fait | `fighters` : son placé où l'avion se trouvait (340 m/s), traînée de sable, secousse |

## §8 Les hordes et événements post-apocalyptiques

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Groupe errant sur une autoroute déserte | fait | `hordes.ts` highway-band |
| Horde qui traverse une plaine en migration | fait | `hordes.ts` migration |
| Zombies agglutinés devant une porte de bunker | fait | `hordes.ts` bunker-door |
| Groupe qui tombe d'un camion ouvert | fait | `hordes.ts` dead-load |
| Zombies qui émergent d'une tempête de sable | fait | `hordes.ts` storm-walkers |
| Station-service apparemment vide qui s'anime au premier coup de klaxon | fait | `hordes.ts` station-trap, klaxon touche G |
| Zombies couchés au milieu d'un cimetière de voitures | fait | `hordes.ts` wreck-sleepers |
| Groupe attiré par une alarme de véhicule | fait | `hordes.ts` car-alarm |
| Horreurs qui sortent d'un tunnel au coucher du soleil | fait | `hordes.ts` tunnel-dusk |
| Zombies qui tombent d'un pont au passage du joueur | fait | `hordes.ts` bridge-drop |
| Colonne de silhouettes avançant dans le brouillard matinal | fait | `hordes.ts` mist-column |
| Patrouille en formation | fait | `hordes.ts` uruk-patrol |
| Barrage improvisé sur une route | fait | `hordes.ts` uruk-barrage |
| Campement éclairé par des braseros | fait | `hordes.ts` uruk-camp |
| Colonne de marche dans un canyon | fait | `hordes.ts` uruk-column |
| Groupe qui descend une colline en courant | fait | `hordes.ts` uruk-charge |
| Sentinelles sur les ruines d'un ouvrage | fait | `hordes.ts` uruk-sentinels |
| Rassemblement autour d'un feu de camp | fait | `hordes.ts` uruk-fire |
| Affrontement avec une horde de zombies | fait | `hordes.ts` uruk-battle |
| Au-delà de 250 m | fait | `band.ts`, `crowd.ts` : silhouettes précalculées |
| 80–250 m | fait | `band.ts`, `crowd.ts` |
| 25–80 m | adapté | `band.ts` : vrais marcheurs à partir de 105 m, 3 par image |
| Moins de 25 m | fait | `zombies.ts`, plafond de corps articulés inchangé |
| Horde géante de 300 à 500, quatre paliers de distance | fait | `hordes.ts` great-horde |

## §9 Les événements géologiques

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Éboulement de canyon | fait | `geology.ts` canyon-slide |
| Avalanche de sable | fait | `geology.ts` sand-avalanche |
| Effondrement d'une arche | fait | `geology.ts` arch-collapse |
| Affaissement d'une mine | fait | `geology.ts` mine-sink |
| Fissure dans un lac salé | fait | `geology.ts` salt-crack |
| Chute de pierres | fait | `geology.ts` rockfall |
| Geyser de vapeur | fait | `geology.ts` steam-geyser |
| Coulée de boue | fait | `geology.ts` mudflow, sol glissant |
| Tremblement de terre | fait | `geology.ts` earthquake |
| Dune mouvante | adapté | `geology.ts` moving-dune, dune posée sur le sol |
| Effondrement de terrain | adapté | `geology.ts` ground-collapse, trou dessiné : on ne tombe pas dedans |

## §10 Les décors interactifs

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Château d'eau | fait | jets, puis chute au choc fort, `src/events/site-life.ts` |
| Éolienne | adapté | tourne avec le vent, s'arrête et brûle au choc ; pas de pale arrachée (modèle d'un seul tenant) |
| Pylône électrique | fait | étincelles, coupure à 900 m |
| Réservoir de propane | fait | citerne : fuite audible 6 s puis explosion |
| Pompe à essence | fait | étincelles, souffle, incendie de 2 min |
| Station de lavage | écarté | aucun modèle convaincant dans les catalogues autorisés |
| Panneau publicitaire | fait | relais routier, tôles qui volent |
| Clôture grillagée | adapté | clôture de tôles de la casse, arrachée au passage |
| Hangar | fait | restes de portes en tôle, projetables |
| Serre abandonnée | fait | camp, vitres qui éclatent |
| Silo à grain | fait | déversement, tas qui grandit, puis chute |
| Grue de chantier | adapté | charge suspendue sous un hélicoptère, qui oscille |
| Convoyeur de carrière | fait | usine de minerai, de 8 h 30 à 18 h |
| Scie industrielle | écarté | aucun modèle ; l'usine en marche tient ce rôle (bruit, fumée, tapis) |
| Pompe à pétrole | fait | balancier, manivelle et bielle animés, grincement |
| Barrage routier | fait | plots, cônes et barrière projetables |
| Portail de péage | adapté | barre rouge et blanche du barrage, casse au passage |
| Lavomatic abandonné | adapté | corde à linge du camp : le linge s'envole au choc |
| Antenne satellite | fait | s'oriente lentement |
| Sirène de défense civile | fait | `ghost-siren` |
| Groupe électrogène | fait | étincelles, plus de lumière dans le lieu |
| Pile de pneus | fait | casse automobile |
| Camping-car | adapté | auvent et mobilier devant une remorque, au relais routier |

## §11 De nouveaux lieux et assets à ajouter

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Immense mine à ciel ouvert avec engins géants | adapté | Usine de minerai (`plant`, broyeurs et convoyeurs importés) ; pas de fosse creusée |
| Excavatrice à roue-pelle | écarté | aucun modèle libre convaincant trouvé |
| Champs de pompes à pétrole | fait | `pump` dans `src/places.ts` |
| Raffinerie avec torchères actives | adapté | Dépôt de carburant (`depot`), feu actif selon l'événement |
| Centrale thermique avec tours aéroréfrigérantes | écarté | aucun modèle libre convaincant |
| Centrale solaire à miroirs entourant une tour lumineuse | écarté | aucun modèle libre convaincant |
| Cimetière d'éoliennes démantelées | adapté | Parc éolien `wind`, rotors en partie bloqués |
| Parc de stockage de conteneurs | fait | dans la gare de fret (`railyard`) |
| Chantier naval au milieu d'un lac asséché | adapté | Bateaux échoués sur le sel (`ships`) |
| Complexe de concassage de pierres | fait | `plant` |
| Pipeline éventré | écarté | l'oléoduc existant reste ; pas de modèle de brèche |
| Décharge automobile avec compacteur | adapté | Casse automobile (`scrapyard`) sans compacteur, aucun modèle |
| Usine de dessalement abandonnée | écarté | aucun modèle libre convaincant |
| Silo à missiles ouvert | fait | `silo`, une trappe ouverte et une fermée |
| Base souterraine accessible par une grande rampe | écarté | demanderait de creuser le relief |
| Radar géant rotatif | adapté | `radar`, trois paraboles de 27 à 34 m |
| Champ d'antennes paraboliques | fait | `radar` |
| Centre d'essais nucléaires | écarté | aucun modèle libre convaincant |
| Ville factice destinée aux essais militaires | écarté | trop proche de la ville en ruine |
| Bunker éventré | écarté | aucun modèle libre convaincant |
| Cimetière de chars | adapté | chars alignés dans la base militaire |
| Ballon captif de surveillance | écarté | aucun modèle libre convaincant |
| Centre de lancement spatial | écarté | aucun modèle libre convaincant |
| Cratère entouré d'un périmètre de quarantaine | fait | `chains.ts` quarantine-crater |
| Laboratoire improvisé sous des tentes | adapté | tentes du camp et du site fossile |
| Drive-in abandonné avec écran géant | écarté | aucun modèle libre convaincant |
| Parc d'attractions rouillé | écarté | aucun modèle libre convaincant |
| Grande roue tournant avec le vent | écarté | aucun modèle libre convaincant |
| Casino isolé au milieu du désert | écarté | aucun modèle libre convaincant |
| Diner américain aux néons défaillants | écarté | modèles trouvés trop « jouet » |
| Station-service gigantesque pour poids lourds | adapté | Relais routier (`truckstop`) avec semi-remorques |
| Parking à étages partiellement effondré | écarté | aucun modèle libre convaincant |
| Centre commercial abandonné traversable | écarté | aucun modèle libre convaincant |
| Village de caravanes | adapté | Camp de survivants (`camp`) |
| Motel enseveli sous le sable | écarté | le motel fait maison est retiré, pas de remplaçant |
| Lotissement fantôme | adapté | Ville en ruine existante |
| Autodrome ovale désaffecté | écarté | l'anneau fait maison est retiré comme demandé |
| Autoroute inachevée | adapté | pont effondré et nationales abandonnées existants |
| Échangeur à plusieurs niveaux | fait | existait déjà (`interchange`) |
| Route suspendue au flanc d'un canyon | écarté | demanderait de creuser le relief |
| Forêt pétrifiée | adapté | troncs morts dispersés existants (`src/scatter.ts`) |
| Champ de cristaux de sel géants | écarté | aucun modèle libre convaincant |
| Ancien récif fossilisé | écarté | aucun modèle libre convaincant |
| Squelette de baleine dans un désert asséché | adapté | Ossements géants (`fossil`), cages thoraciques de 28 m |
| Squelettes de dinosaures | adapté | même lieu |
| Grottes traversantes | adapté | tunnels et arches existants |
| Cheminées de fée | adapté | aiguilles rocheuses existantes (`src/landmarks.ts`) |
| Labyrinthe de formations rocheuses | adapté | canyons existants |
| Cratère météoritique | adapté | `chains.ts` quarantine-crater, événement plutôt que lieu |
| Arches naturelles successives | fait | existait déjà (`src/landmarks.ts`) |
| Sources chaudes colorées | adapté | `geology.ts` bassins de steam-geyser |
| Lac temporaire rempli de flamants roses | fait | `flamingos`, eau dans `src/ground.ts` |
| Dunes noires volcaniques | adapté | `chains.ts` black-dunes, événement plutôt que lieu |
| Ancienne cité engloutie par le sable | adapté | ville en ruine à demi ensablée existante |
| Navire pétrolier échoué à plusieurs kilomètres de toute étendue d'eau | adapté | bateaux en bois échoués ; pas de pétrolier libre convaincant |

## §12 Les événements qui évoluent avec l'heure

| Élément | État | Où, preuve ou raison |
|---|---|---|
| 4 h – 6 h | fait | brume, animaux à l'aube, feux qui s'éteignent à 5 h 30 |
| 6 h – 9 h | fait | poids des oiseaux, caravanes et hélicoptères |
| 9 h – 12 h | fait | usine en marche ; véhicules au lot 9 |
| 12 h – 16 h | fait | mirages et tourbillons |
| 16 h – 18 h | fait | rafales, troupeaux |
| 18 h – 20 h | fait | chauves-souris, feux de camp, lampes allumées une à une |
| 20 h – 23 h | fait | fusées, phares lointains ; hordes au lot 10 |
| 23 h – 4 h | fait | météores, événements étranges au lot 13 |
| Des fenêtres s'allument occasionnellement dans une ville supposée abandonnée | fait | `SiteLife.windows`, s'éteignent quand on approche |
| Des phares apparaissent sur une route parallèle | fait | `ghost-lights` |
| Une balise aéronautique rouge clignote au sommet d'une montagne | fait | `peak-beacon` |
| Un faisceau de projecteur balaie une base militaire | fait | `SiteLife.sweep`, alarme si le véhicule est pris dans la lumière |
| Un incendie éclaire l'horizon | fait | `far-fire`, lot 3 |
| Des silhouettes passent derrière les fenêtres d'un motel | adapté | derrière les fenêtres de la ville en ruine (plus de motel) |
| Un néon grésille à plusieurs centaines de mètres | fait | station-service et relais routier |
| Des yeux d'animaux réfléchissent les phares | fait | `eyeOf`, lot 4 |
| Une sirène retentit dans une ville fantôme | fait | `ghost-siren` |

## §13 Les événements en chaîne — Ma fonctionnalité préférée

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Exemple A : crash aérien | fait | `sky.ts` failing-plane, air-crash, puis vultures et wreck-crowd |
| Exemple B : tempête | fait | `storms.ts` passing : dust-devil, front, buried-convoy |
| Exemple C : panne électrique | fait | `chains.ts` power-failure, wreck-crowd, station-fire |
| Exemple D : train | fait | `trains.ts` spilling-train, `chains.ts` lost-goods |

## §14 Des événements exceptionnels et mystérieux

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Le convoi fantôme | fait | `mysteries.ts` ghost-convoy |
| La lumière dans le ciel | fait | `mysteries.ts` sky-light |
| La ville réveillée | fait | `mysteries.ts` town-awake |
| La chasse sauvage | fait | `mysteries.ts` wild-hunt, 100 chevaux |
| La grande migration | fait | `hordes.ts` great-horde |
| Le soleil noir | fait | `sky.ts` eclipse |
| Le dernier vol | fait | `mysteries.ts` last-flight |
| La pluie de feu | fait | `sky.ts` reentry, impact |
| La sirène | fait | `mysteries.ts` all-sirens |
| La tempête rouge | fait | `storms.ts` red-storm |
| La course fantôme | fait | `mysteries.ts` ghost-race |
| Le signal | fait | `mysteries.ts` signal-station |
| Le cimetière réveillé | adapté | `mysteries.ts` graveyard-awake, environ 200 épaves |
| Le mur | fait | `storms.ts` the-wall |

## §15 Le son et la radio comme éléments du monde

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Klaxon d'un train lointain | fait | `trains.ts`, train-horn (Freesound, CC0) |
| Réacteur d'avion | fait | `sky.ts`, son retardé par la distance |
| Tonnerre qui résonne dans les canyons | adapté | `front.ts` strike : tonnerre retardé et étouffé par la distance, sans écho propre aux canyons |
| Tôle qui claque dans un hangar | fait | `site-life.ts`, `micro.ts` |
| Câbles électriques qui sifflent | fait | `site-life.ts`, `micro.ts` : vent et bourdonnement |
| Hurlement de coyote | fait | `fauna.ts` coyotes, son synthétisé |
| Cri de vautour | fait | `birds.ts`, son synthétisé |
| Éboulement derrière une montagne | fait | `geology.ts`, son étouffé par la distance |
| Sirène lointaine | fait | `night.ts`, `mysteries.ts` |
| Moteur d'un véhicule invisible derrière une dune | adapté | `driver.ts` : le moteur s'entend avant de voir le véhicule, aucun événement réservé à cela |
| Bourdonnement d'une ligne électrique | fait | `site-life.ts` |
| Crépitement d'un feu de camp | fait | `field.ts` fire |
| Grincement d'une éolienne | fait | `site-life.ts` |
| Bulletin radio sur un front de sable | fait | `src/radio/bulletins.ts`, `tools/check-radio.mjs` |
| Transmission improvisée | fait | `src/radio/bulletins.ts`, convoi Delta et témoins |
| Signal de détresse plus clair en approchant | fait | `chains.ts` distress-call, `mysteries.ts` signal-station, `tools/check-radio.mjs` |
| Canal radio indépendant de la musique | fait | `tools/check-radio.mjs`, station coupée |

## §17 Les packs d’assets à rechercher en priorité

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Déchets désertiques | fait | `litter.ts`, `shapes.ts`, kit `props` |
| Faune aérienne | adapté | formes originales de `shapes.ts`, aucun modèle libre convaincant |
| Faune terrestre | adapté | Quaternius et 3DAssets.dev, coyote tiré du loup, lézard et serpent originaux |
| Fret ferroviaire | fait | kit `vehicles` |
| Transport routier | fait | kit `vehicles` |
| Aéronautique | adapté | kit `sky`, chasseur et parachute originaux |
| Accidents | adapté | épaves entières et pneus, pas de portières ni de moteurs séparés |
| Installations industrielles | fait | kit `places` |
| Survivants | fait | kits `places` et `props` |
| Signalisation animée | adapté | `site-life.ts` : néons, projecteurs et balises, ni drapeau ni manche à air |
| Catastrophes | adapté | rochers originaux, dalles et épaves du kit |

## §18 Ce que je développerais en premier

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Dust devils et rafales localisées | fait | lot 3 |
| Vautours et oiseaux qui s'envolent | fait | `vultures`, `crows`, `startled-crows`, `hidden-horde` |
| Déchets animés par le vent et le véhicule | fait | lot 3 |
| Colonnes de fumée et incendies lointains | fait | `far-smoke`, `horizon-fire`, `burning-wreck` |
| Passages d'avions et d'hélicoptères | fait | `sky.ts` |
| Événements sonores spatialisés | fait | `src/audio/world.ts` |
| Enseignes, éclairages et vie nocturne | fait | `site-life.ts`, `night.ts`, `neon` |
| Accidents routiers procéduraux | fait | `accidents.ts` |
| Trains de marchandises | fait | `trains.ts` |
| Hordes migratoires | fait | `hordes.ts` |
| Troupeaux d'animaux | fait | `herd.ts`, `fauna.ts` |
| Tempêtes géographiques | fait | `storms.ts`, `front.ts` |
| Véhicules autonomes et convois | fait | `driver.ts`, `traffic.ts` |
| Éboulements dynamiques | fait | `geology.ts` |
| Événements en chaîne | fait | `chains.ts` |
| 00:00 Départ au lever du soleil, légère brume dans la vallée. | adapté | `morning-mist` ; le scénario est tiré au sort, pas joué à la seconde |
| 00:25 Une boule de branches sèches traverse la route. | fait | `tumbleweed` |
| 00:50 Des corbeaux décollent d'une voiture abandonnée. | fait | `startled-crows` |
| 01:20 Deux chasseurs passent à très basse altitude. | fait | `fighters` |
| 02:10 Un tourbillon de sable se forme au pied d'une dune. | fait | `dust-devil` |
| 02:45 Le joueur aperçoit une colonne de fumée au loin. | fait | `far-smoke` |
| 03:30 Un camion-citerne accidenté brûle sur le bord de la route. Une horde commence à arriver. | adapté | `leaking-tanker`, puis `wreck-crowd` |
| 04:15 Longue traversée silencieuse d'un lac salé. | fait | périodes de calme de `director.ts` |
| 05:20 Un troupeau de chevaux galope parallèlement au véhicule. | fait | `wild-horses`, allure « along » |
| 06:00 Un klaxon de train retentit derrière une montagne. | fait | `freight-train`, train-horn |
| 06:40 Le joueur rejoint le train et roule à côté des wagons. | fait | `freight-train`, wagons solides de près |
| 07:30 Une fusée éclairante monte au-dessus d'un village. | fait | `signal-flare` |
| 08:15 Le vent se renforce. Des papiers et des tôles traversent la route. | fait | `sand-front`, `flying-sheet`, `newspapers` |
| 09:00 Un immense front de sable apparaît à l'horizon. | fait | `sand-front` |
| 09:40 Un convoi militaire sort de la poussière en sens inverse. | adapté | `convoy`, sans garantie qu'il croise la tempête |
| 10:00 Le joueur est englouti par la tempête, seuls les phares des véhicules restent visibles. | fait | `sand-front`, phares visibles dans le sable |

## §16 Règles du directeur

| Élément | État | Où, preuve ou raison |
|---|---|---|
| Trois niveaux de simulation | fait | `Schedule` (nombres), `Director` (affiché à portée), détail près du véhicule |
| Événement = données, position déduite du temps | fait | `Happening`, `src/events/types.ts` |
| Budgets | fait | `RULES`, `BUDGET`, vérifiés par `tools/test-events.mjs` |
| Gestionnaire sous 0,3 ms par image | fait | 0,03 à 0,10 ms par image mesuré par `tools/check-events.mjs` |
| Probabilité pondérée | fait | `Schedule.weights` |
| Aucun train hors des rails | fait | testé par `tools/test-events.mjs` |
| Aucun troupeau sur une falaise | fait | testé par `tools/test-events.mjs` |
| Aucun accident qui surgit devant le véhicule | fait | rencontres à plus de 330 m, testé |
| Aucun obstacle incontournable | fait | `tools/check-paths.mjs` : passage de 2,6 m trouvé autour de toutes les scènes solides posées sur une route |
| Aucun événement majeur répété | fait | délai par type et par famille, testé |
| Aucun chargement au moment de l’apparition | fait | préchauffage avec le reste, `src/main.ts` |
| Indépendant de la direction de la caméra | fait | tirage autour du véhicule, jamais de la caméra |
| Cohérent après un demi-tour | fait | cellules décidées une fois, testé |
| Traces persistantes | fait | `lasting` |
| Périodes de calme | fait | `Schedule.quiet` |
| Réglage dans le menu | fait | « Événements » dans les réglages |
