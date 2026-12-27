# Idées : ce qui est fait, ce qui reste

Point du 26/12/2026, vérifié dans le code. Une idée terminée part dans `archive/` avec sa fiche ; ce sommaire est le seul endroit où
son état se met à jour.

## Reste à faire

| Idée | État | Ce qui manque | Fiche |
|---|---|---|---|
| Villes abandonnées au bout des grands axes | rien de commencé | Tout. Demande une `gen=5` : les mondes `gen=4` sont figés | [idees-villes.md](idees-villes.md) |
| Objectifs de jeu | en partie | Compteur de lieux par désert, score de style, chrono et fantôme, défi du jour, épaves à fouiller, livraisons payées, carburant | [idees-objectifs.md](idees-objectifs.md) |
| Conduite inspirée de Burnout 3 | en partie | Freinage en virage, nouvelles façons de lancer une dérive, dérive dosée, sauts, forces appliquées en hauteur | [idees-physique-burnout3.md](idees-physique-burnout3.md) |
| En faire un jeu d'aventure | en ligne : Pete à pied, puis son revolver ; testés par des programmes, pas encore par un joueur | Jouer Pete et régler les sensations (ce qui reste à éprouver : [à pied](plan-pete-a-pied.md), [au revolver](plan-pete-revolver.md)). Puis les quatre autres nouveautés retenues : outils physiques, reliques à combiner, garage où l'on vit, désert qui garde la trace des anciennes parties | [idees-aventure.md](idees-aventure.md) |
| Mode Aventure : un monde fini à réhabiliter | rien de commencé ; analyse du 27/12/2026, à trancher | Tout, à côté du mode Libre qui reste infini : carte finie (36 × 36 km conseillés), trois grandes villes, relais remis en eau, grappin et treuil, santé en réserves d'eau, boost limité. L'analyse conseille de commencer par des laboratoires jouables, avec une consigne prête | [idees-monde-aventure.md](idees-monde-aventure.md) |
| Donner des raisons de jouer : dix chantiers | rien de commencé ; analyse du 27/12/2026, à trancher | Choisir par quoi commencer. Avis révisé le même jour : construire d'abord le monde (ligne au-dessus). L'analyse conseillait l'épisode pilote du « Dernier livreur » (cinq missions, 20 à 40 minutes, consigne prête), puis le laboratoire de Gilbert (treuil, grappin, objets physiques). Ensuite : garage de Pete, épaves et trésors, défis de conduite et fantômes, désert qui se souvient | [idees-raisons-de-jouer.md](idees-raisons-de-jouer.md) |
| Histoire « Le dernier livreur » | rien de commencé | Tout : tournées, personnages, cinq actes. Les voix ElevenLabs sont payantes | [idees-dernier-livreur.md](idees-dernier-livreur.md) |
| Univers végétal autour de Pete | les trois choix sont tranchés (25/12/2026) : végétaux et animaux anthropomorphes (1B), plusieurs menaces d'origine commune (2D), univers chaleureux et absurde sur fond sérieux (3B) avec des incursions inquiétantes (3C) ; la menace ordinaire est en ligne, c'est le Chiendent | Les habitants : un casting pilote de huit modèles. Les autres menaces (machines, Desséchés), les boss | [idees-univers.md](idees-univers.md) |
| Créatures générées (« Le Chiendent ») | en ligne : quatre familles générées par génome (Flétri, Betterave de combat, Mygale racinaire, Chardon roulant), 144 génomes validés et évolués hors ligne, un peuple par désert, objets ramassés portés par les créatures, manières propres à chaque famille, chocs, balles, hordes, plafond de foule, laboratoire interactif (`?creature-lab`) ; testées par des programmes et vues en captures, pas encore jouées par un joueur | Mesures sur le portable et sur un téléphone ; le jugement de Guillaume sur l'allure et les voix ; une meute de chardons qui traverse la route avec le vent (événement scénarisé, pas fait). Suivi : [suivi-chiendent.md](suivi-chiendent.md) | [idees-creatures.md](idees-creatures.md) |
| Préparer un véhicule : autre moteur, autre échappement | le son est prêt, à essayer dans le labo (`?audio-lab`) | Le choix au garage, les pièces visibles, un effet éventuel sur la conduite, la sauvegarde | [README, « Préparation »](../README.md#son) |
| Refonte graphique du désert | décidée le 25/12/2026 (« un western stylisé avec un rendu de film d'animation haut de gamme »), préparation commencée le 26/12 : audit du rendu actuel et étude des projets de référence ; aucun changement visible dans le jeu | Tout le reste des 74 lots : scènes de référence et mesures de départ, laboratoire `?environment-lab`, une première scène exceptionnelle (frontière Mojave et Arizona), puis lumière, ciel, matières, vent, géologie, identité des six déserts. Les changements de relief demandent une `gen=5`. Suivi : [refonte-graphique-suivi.md](refonte-graphique-suivi.md) | [idees-graphismes.md](idees-graphismes.md) |
| Titre du jeu | à choisir | 30 propositions, aucune retenue | [idees-titres.md](idees-titres.md) |
| Multijoueur « La curée » | rien de commencé | Tout : règles partagées, serveur, salons | [multijoueur-arene.md](multijoueur-arene.md) |
| Performances | en partie | Mesures sur le portable, processeur par image, mémoire | [suite-perf.md](suite-perf.md) |

### Petits restes d'idées archivées

- **Véhicules** : fourches du chariot qui soulèvent, bras de la nacelle pilotable ; mesurer le chargement du terrain au-delà de
  330 km/h avant de relever les plafonds de boost.
- **Curiosité** : lieux secrets à part, modes d'affichage (guidé, immersion), carte de chaleur des déplacements. Écartés pour rester simple.
- **Événements** : les lieux écartés l'ont été surtout faute de modèle 3D libre convaincant (parc d'attractions, casino, drive-in,
  centre de lancement…). À reprendre si un bon modèle apparaît.

## Fait

| Idée | Terminée le | Fiche |
|---|---|---|
| `gen=4`, la mise à jour de la curiosité : départs variés, lieux placés selon le relief, formations, silhouettes au loin, virées | 25/12/2026 | [archive/idees-gen4-curiosite.md](archive/idees-gen4-curiosite.md) |
| Gilbert et les installations à détruire au départ | 25/12/2026 | [archive/idees-caisses-gilbert.md](archive/idees-caisses-gilbert.md) |
| Une pluie qui ressemble à de la pluie | 25/12/2026 | [archive/idees-pluie.md](archive/idees-pluie.md) |
| Une conduite propre à chacun des 18 véhicules | 24/12/2026 | [idée](archive/idees-vehicules.md), [plan et résultats](archive/plan-vehicules.md) |
| Refonte du calcul du terrain | 24/12/2026 | [critique qui l'a orientée](archive/critique-astra-perf.md) ; la suite est dans [suite-perf.md](suite-perf.md) |
| Événements dynamiques : faune, ciel, trains, hordes, tempêtes, mystères | 23/12/2026 | [idées](archive/idees-evenements-dynamiques.md), [suivi une par une](archive/evenements-suivi.md), [bilan](archive/bilan-evenements.html) |
| Six déserts dans un seul monde | 23/12/2026 | [archive/plan-multi-biomes.md](archive/plan-multi-biomes.md) |

[Le plan des 17 lots](archive/plan-reste-des-idees.md) du 24/12/2026 est clos : ses lots de terrain sont faits, les autres sont dans
« Reste à faire ».

## Pas des idées

[mcp-assets.md](mcp-assets.md) (chercher des modèles et des sons) et [assets-evenements.md](assets-evenements.md) (provenance et licences)
sont des documents de référence.
