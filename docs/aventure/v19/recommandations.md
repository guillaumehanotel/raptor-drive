# V19 : recommandations et prompt de mission

Avec ton retour, je change assez radicalement mes recommandations pour la V19.

Je pense même qu'il faut temporairement arrêter de développer de nouvelles fonctionnalités. On est en train d'accumuler des réalisations individuellement intéressantes sans avoir suffisamment réfléchi à leur articulation.

**Le chantier que je confierais à Fable cette nuit, c'est la conception définitive du monde et son level design.**

Et je lui demanderais de travailler comme un urbaniste, un géographe et un level designer.

# 1. Le problème des cartes postales

Ta critique est particulièrement pertinente. Et je reconnais que mon analyse précédente, fondée essentiellement sur les captures, est également tombée dans ce piège.

On a demandé à Claude que chaque écran puisse être un fond d'écran. Il a optimisé les compositions qu'on lui a demandé de regarder.

Or une ville de jeu vidéo doit d'abord fonctionner spatialement.

Prenons Les Balcons.

![Les Balcons](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/balcons-arrival.webp)

Pour chaque habitation visible, il faudrait pouvoir répondre aux questions suivantes :

- Comment son propriétaire rentre-t-il chez lui ?
- Comment reçoit-il ses marchandises ?
- Comment est-il raccordé à l'eau ?
- Comment rejoint-il le marché ?
- Comment traverse-t-il le canyon ?
- Où gare-t-il son véhicule ?
- Comment Pete peut-il atteindre sa porte ?
- Que découvre-t-on derrière cette habitation ?

Si ces questions n'ont aucune réponse, on a construit un décor de cinéma.

Ce que je voudrais désormais imposer comme règle fondamentale :

> **Tout lieu qui semble accessible doit l'être. Tout lieu inaccessible doit avoir une raison crédible de l'être.**

Cela ne signifie évidemment pas que chaque habitation doit disposer d'un intérieur visitable.

Mais chaque habitation doit appartenir à un véritable réseau de circulation.

# 2. Il faut entériner la carte du monde

Je suis également favorable à une carte entièrement maîtrisée.

Je conserverais la génération procédurale pour fabriquer le détail des environnements, tout en définissant manuellement la géographie générale.

| Élément | Méthode |
|---|---|
| Position des villes | Manuelle |
| Forme des régions | Manuelle |
| Grandes montagnes | Manuelle |
| Canyons principaux | Manuelle |
| Ancienne mer | Manuelle |
| Réseau hydrographique | Manuel |
| Routes principales | Manuelle |
| Quartiers urbains | Manuelle |
| Lieux remarquables | Manuelle |
| Relief secondaire | Procédural contraint |
| Rochers | Procédural |
| Végétation | Procédurale |
| Variations des habitations | Procédurales |
| Accessoires | Procéduraux |
| Usure et matériaux | Procéduraux |

Le générateur procédural devient un outil de production artistique.

Pour le mode Libre, on conserve évidemment les mondes infinis actuels.

## Quelle taille ?

Je conserverais l'hypothèse d'un territoire d'environ **36 × 36 km**, avec une forme irrégulière et des limites naturelles.

Cela représente 1 296 km² théoriques, ce qui est déjà extrêmement ambitieux pour notre projet.

Je ne chercherais surtout pas à les remplir intégralement.

Je concevrais le monde autour de plusieurs grandes zones densément travaillées, séparées par des étendues désertiques intéressantes à traverser.

À 150 km/h de moyenne :

| Distance | Temps de conduite |
|---|---:|
| 1 km | 24 secondes |
| 3 km | 1 min 12 |
| 5 km | 2 min |
| 10 km | 4 min |
| 20 km | 8 min |
| 36 km | 14 min 24 |

Avec les détours, le relief, les intersections et les arrêts, cela laisse déjà largement de quoi créer une sensation de voyage.

# 3. Construire la géographie à partir de l'histoire

Je voudrais que Fable réfléchisse au monde **avant la catastrophe**.

Pourquoi ces trois villes ont-elles été construites à ces endroits ?

### La Corolle

Une ancienne capitale agricole et administrative, construite dans une cuvette fertile au croisement des réseaux de distribution d'eau.

Elle doit concentrer :

- Les administrations.
- Les grands marchés.
- Les installations hydrauliques.
- Les exploitations agricoles.
- Les infrastructures de la Compagnie.
- Les principaux axes commerciaux.

### Les Balcons

Une ville développée autour du franchissement d'un immense canyon et de l'exploitation de ses ressources.

Les quartiers se seraient construits progressivement à différentes hauteurs.

- Le plateau supérieur.
- Les anciennes carrières.
- Les terrasses résidentielles.
- La ville suspendue.
- Les galeries troglodytes.
- Les quartiers du fond.
- Les installations hydrauliques.
- Les anciennes voies commerciales.

### Port-à-Sec

L'ancien port maritime du territoire.

Il faut donc pouvoir deviner géographiquement :

- L'ancien littoral.
- Les plages.
- Les anciennes îles.
- Les voies d'accès au port.
- Les chantiers navals.
- Les entrepôts.
- Les quartiers ouvriers.
- Les voies ferrées.
- Les fonds marins désormais accessibles en voiture.

**Le paysage lui-même doit raconter la disparition de l'eau.**

# 4. Les deux autres problèmes que tu soulèves

## Les PNJ

Je suis d'accord. On a développé Bestiarium pour obtenir des créatures expressives, puis on a accepté des habitants visuellement beaucoup plus rudimentaires.

C'est une incohérence artistique majeure.

Je profiterais justement de Bestiarium pour travailler une représentation des populations :

| État | Apparence |
|---|---|
| Habitant | Végétal vivant, expressif, personnalité |
| Dormant | Desséché, recroquevillé, fragile |
| Flétri | Imitation grotesque, agressive, déformée |
| Égaré | Corruption avancée, identité encore perceptible |

Mais j'en ferais un chantier indépendant, avec ses propres concept arts et critères de qualité.

## Le gameplay de Pete

Ton retour confirme également une crainte que j'avais.

On a probablement construit un couteau suisse beaucoup trop compliqué.

Je repartirais sur une philosophie proche des jeux d'action-aventure accessibles.

| Commande | Fonction |
|---|---|
| Directions | Déplacement |
| Espace | Saut, puis poncho |
| Maj | Course |
| Ctrl | Esquive, roulade |
| Clic gauche | Tir automatique assisté |
| Clic droit | Lasso, grappin contextuel |
| X | Interaction universelle |
| G | Rappeler son véhicule |

La manipulation d'un objet, l'ouverture d'une porte, l'utilisation d'une vanne, la discussion avec un PNJ et l'entrée dans un véhicule doivent dépendre du contexte.

Je remettrais même certaines capacités en question.

Est-ce qu'on a réellement besoin d'un lance-épines à ricochets ? D'une marche lente ? D'une commande spécifique pour s'enraciner ? D'une gestion manuelle de chaque étape du treuil ?

Mais là encore, j'en ferais un chantier indépendant.

# 5. Mon organisation des prochaines versions

| Version | Chantier | Objectif |
|---|---|---|
| **V19** | Géographie et urbanisme | Un monde cohérent et explorable |
| V20 | Gameplay de Pete | Des commandes simples et agréables |
| V21 | Population | Des habitants dignes de Bestiarium |
| V22 | Exploration | Des raisons de quitter la route |
| V23 | Progression | Des raisons de revenir |
| V24 | Campagne | Une véritable aventure narrative |

# 6. Le prompt pour Fable cette nuit

Je partirais sur **Fable 5.2 en XHigh**, si ce réglage est disponible, avec Ultracode désactivé pour ce chantier. Je veux privilégier une vision d'ensemble cohérente et éviter que plusieurs agents construisent indépendamment des morceaux de monde incompatibles.

Il pourra tout de même déléguer des recherches ciblées.

```markdown
# JPL V19 — Construire un véritable monde

## Mission de préproduction géographique, urbanistique et de level design

Tu reprends Jantes, Poussière & Liberté après la publication
de la version 18.

Tu disposes d'une longue session de travail autonome.

Guillaume va dormir. Il ne sera pas disponible pour répondre
aux questions intermédiaires.

Tu peux travailler aussi longtemps que nécessaire.
Aucune contrainte horaire ne t'impose de terminer rapidement.

Cette mission est volontairement concentrée sur UN SEUL
grand chantier :

LA CONCEPTION DU MONDE DÉFINITIF DU MODE HISTOIRE
ET LE LEVEL DESIGN GLOBAL DE SES AGGLOMÉRATIONS.

Tu es responsable de la géographie, de l'urbanisme,
de l'architecture spatiale, des infrastructures,
des circulations et de la cohérence du territoire.

Adopte le regard d'un directeur de monde ouvert expérimenté,
d'un urbaniste, d'un géographe et d'un level designer.

---

# 0. RETOUR TRÈS IMPORTANT DE GUILLAUME

La V18 contient des réalisations artistiques réussies.

Cependant, elle souffre d'un problème fondamental.

Les villes ressemblent à des cartes postales.

Les illustrations préparatoires ont été reproduites en 3D
comme des compositions photographiques.

Or ces illustrations étaient destinées à communiquer une
direction artistique générale.

Elles ne constituaient pas des plans de construction.

Lorsqu'on quitte certains cadrages, après seulement quelques
dizaines de mètres, on découvre des espaces vides,
des bâtiments inaccessibles et des incohérences spatiales.

Les Balcons constituent l'exemple le plus critique.

Des habitations ont été placées sur les falaises alors
qu'aucun chemin, escalier, ascenseur ou réseau de circulation
ne permet de les atteindre.

C'est joli sur une capture.

C'est insuffisant pour un monde ouvert.

La V19 doit corriger cette manière de concevoir le monde.

Nous voulons désormais raisonner à l'échelle du territoire,
des régions, des villes, des quartiers, des rues, puis
des bâtiments.

Dans cet ordre.

---

# 1. PÉRIMÈTRE STRICT

Cette nuit, tu travailles sur :

- la géographie générale ;
- la carte définitive ;
- l'histoire géographique ;
- les villes ;
- les villages ;
- les quartiers ;
- les infrastructures ;
- les routes ;
- la circulation ;
- le relief ;
- le level design ;
- l'exploration ;
- les outils de conception du monde ;
- les prototypes spatiaux jouables.

Tu ne travailles pas sur :

- de nouvelles armes ;
- de nouvelles capacités de Pete ;
- une refonte du combat ;
- la fabrication de nouvelles créatures ;
- la refonte artistique des PNJ ;
- de nouveaux véhicules ;
- une refonte générale du HUD ;
- l'écriture complète de nouvelles quêtes ;
- une optimisation générale des performances.

Ces sujets feront l'objet de chantiers indépendants.

Ne te disperse pas.

---

# 2. AUDIT INITIAL

- [ ] Récupérer main à jour.
- [ ] Lire les instructions du dépôt.
- [ ] Lire la documentation des versions précédentes.
- [ ] Lire la bible artistique.
- [ ] Lire le lore et l'histoire du monde.
- [ ] Examiner la génération du monde existante.
- [ ] Examiner le laboratoire des cartes.
- [ ] Examiner le canton de la V18.
- [ ] Examiner les trois grandes villes.
- [ ] Examiner les illustrations préparatoires.
- [ ] Examiner les architectures de chargement du terrain.
- [ ] Créer une branche v19-monde.
- [ ] Créer un suivi de chantier.

Examine réellement les villes existantes.

Ne te contente pas des points de vue de la galerie.

Promène-toi derrière les bâtiments, dans les rues secondaires,
au pied des falaises, sur les hauteurs et aux limites des zones.

Observe les lieux depuis des positions inhabituelles.

Produis une liste illustrée des incohérences spatiales.

Identifie ce qui est réellement réutilisable.

Préserve les réalisations artistiques réussies.

---

# 3. RECHERCHES DE LEVEL DESIGN

Effectue de véritables recherches sur Internet, dans les
conférences GDC, les publications de développeurs et les
articles techniques consacrés à la création de mondes ouverts.

Étudie notamment les principes généraux de :

- Zelda Breath of the Wild ;
- Zelda Tears of the Kingdom ;
- Red Dead Redemption 2 ;
- GTA V ;
- Jak 3 ;
- Mad Max ;
- Death Stranding ;
- The Witcher 3 ;
- Elden Ring ;
- Forza Horizon ;
- Sable ;
- Dofus ;
- Outer Wilds.

Étudie particulièrement :

- la compression géographique ;
- la conception des routes ;
- les distances entre activités ;
- les silhouettes remarquables ;
- les moyens d'orientation naturelle ;
- les transitions entre régions ;
- la révélation progressive des paysages ;
- la verticalité ;
- les boucles d'exploration ;
- les chemins alternatifs ;
- les villes explorables ;
- les villages crédibles ;
- les limites naturelles ;
- les quartiers ;
- les espaces négatifs ;
- la distinction entre monde réaliste et monde agréable
  à parcourir.

Étudie également des exemples réels :

- villes construites dans les canyons ;
- villes troglodytes ;
- anciennes villes minières ;
- villages pueblo ;
- réseaux d'irrigation ;
- villes portuaires reconverties ;
- anciennes mers asséchées ;
- villes développées autour d'un aqueduc ;
- villes organisées à plusieurs niveaux.

Produis une synthèse sourcée et concise.

Transforme les conclusions en décisions concrètes.

---

# 4. DÉCISION FONDAMENTALE SUR LA CARTE

Le mode Histoire possédera UNE carte canonique.

Tous les joueurs découvriront le même territoire.

Le mode Libre actuel conserve ses mondes procéduraux.

Pour le mode Histoire, tu peux utiliser une graine existante
comme point de départ si elle est réellement pertinente.

Tu peux également construire entièrement le territoire
sur mesure.

Tu es autorisé à abandonner les contraintes du générateur
actuel lorsqu'elles nuisent à la qualité du monde.

Le résultat doit être explicitement défini, stable,
reproductible, éditable et versionné dans le dépôt.

Les éléments suivants doivent être maîtrisés manuellement :

- positions des villes ;
- relief principal ;
- frontières ;
- canyons ;
- ancienne mer ;
- bassins géographiques ;
- hydrographie ;
- principaux monuments ;
- grands axes routiers ;
- quartiers ;
- lieux remarquables ;
- itinéraires d'exploration.

Les détails peuvent conserver une génération procédurale
contrainte.

Le hasard ne doit jamais décider seul de la géographie
principale.

---

# 5. CONCEVOIR LE MONDE AVANT LA CATASTROPHE

Avant de dessiner le monde actuel, reconstitue son organisation
historique.

Réponds aux questions suivantes :

- Où se trouvait l'eau ?
- Où étaient les rivières ?
- Où se trouvaient les nappes ?
- Où était l'ancienne mer ?
- Quelle était son altitude ?
- Pourquoi les villes sont-elles apparues à ces endroits ?
- Quelles routes commerciales les reliaient ?
- Que produisait chaque région ?
- Quelles ressources étaient transportées ?
- Où se trouvaient les exploitations agricoles ?
- Où se trouvaient les industries ?
- Pourquoi une compagnie hydraulique était-elle nécessaire ?
- Où passaient ses infrastructures ?
- Comment fonctionnait le Grand Porte-Greffe ?
- Quels secteurs ont souffert les premiers ?
- Comment la géographie a-t-elle changé après la Coupure ?

La catastrophe doit laisser des traces géographiques visibles.

Exemples :

- anciens ponts au-dessus de rivières disparues ;
- ports désormais entourés de sel ;
- anciens littoraux ;
- barrages inutiles ;
- champs abandonnés ;
- routes interrompues ;
- villes partiellement ensevelies ;
- infrastructures gigantesques ;
- nappes effondrées ;
- conduites traversant les régions ;
- réseaux de racines.

Le joueur doit pouvoir comprendre une partie de l'histoire
en observant simplement le paysage.

---

# 6. PROPOSITIONS DE CARTES DU MONDE

Produis au minimum trois propositions réellement différentes
de géographie globale.

Ne crée pas trois variations cosmétiques d'une même graine.

Explore des organisations topologiques différentes :

- un monde radial autour de La Corolle ;
- un monde organisé autour d'un ancien bassin maritime ;
- un territoire traversé par un canyon et plusieurs plateaux ;
- toute autre proposition pertinente.

Pour chaque proposition, étudie :

- la taille ;
- la cohérence géographique ;
- les distances ;
- les temps de conduite ;
- les vues remarquables ;
- la progression narrative ;
- les possibilités d'exploration ;
- les possibilités de raccourcis ;
- la cohérence avec les déserts déjà développés ;
- la capacité d'extension future ;
- les contraintes techniques.

Hypothèse initiale : environ 36 × 36 km.

Tu peux proposer une autre dimension si elle est mieux justifiée.

Conserve de véritables grandes étendues désertiques.

Évite l'inflation artificielle de la superficie.

Choisis toi-même la meilleure proposition à l'issue de
la comparaison.

Continue ensuite l'implémentation sans attendre Guillaume.

Conserve les alternatives pour consultation ultérieure.

---

# 7. ATLAS CANONIQUE ET OUTIL D'ÉDITION

Développe ou améliore un véritable atelier de conception
du territoire.

Il doit permettre de visualiser :

- [ ] Relief et altitude.
- [ ] Pentes.
- [ ] Régions.
- [ ] Biomes.
- [ ] Ancienne hydrographie.
- [ ] Hydrographie actuelle.
- [ ] Ancien littoral.
- [ ] Zones de corruption.
- [ ] Villes.
- [ ] Villages.
- [ ] Quartiers.
- [ ] Routes principales.
- [ ] Routes secondaires.
- [ ] Pistes.
- [ ] Voies ferrées.
- [ ] Réseau hydraulique.
- [ ] Points d'intérêt.
- [ ] Points de vue.
- [ ] Limites du monde.

Prévoir des fonctions d'édition pertinentes :

- déplacement des lieux ;
- modification des routes ;
- modification des zones ;
- ajustement des altitudes ;
- édition de splines ;
- mesure des distances ;
- estimation des temps de trajet ;
- export et import ;
- sauvegarde versionnée ;
- bascule entre carte 2D et monde 3D ;
- visite immédiate à pied ou en véhicule.

L'objectif est de pouvoir construire progressivement le monde
à la main sans devoir réécrire des centaines de coordonnées
dans le code source.

Évite de construire un logiciel SIG inutilement complexe.

L'outil doit rester au service de la construction du jeu.

---

# 8. PLAN D'URBANISME DE LA COROLLE

Avant de construire de nouvelles façades, produis le plan
complet de La Corolle.

Conserve la rue de l'Horloge et les réalisations réussies.

Définis et dessine :

- les limites historiques ;
- le collecteur central ;
- les terrasses ;
- les quartiers ;
- les axes commerciaux ;
- les voies automobiles ;
- les rues piétonnes ;
- les places ;
- les accès au réseau hydraulique ;
- les ponts ;
- les escaliers ;
- les entrées de ville ;
- les infrastructures publiques ;
- les quartiers industriels ;
- les exploitations agricoles ;
- les faubourgs ;
- les raccordements au désert.

Quartiers proposés :

1. Le Pistil.
   Centre historique, collecteur et institutions.

2. Les Pétales.
   Quartiers bourgeois, jardins, villas.

3. La Ceinture.
   Aqueduc monumental formant une ancienne enceinte.

4. Les Dessous.
   Quartiers populaires développés sous l'aqueduc.

5. Les Jardinières.
   Banlieues résidentielles et agricoles.

6. Les Confins.
   Garages, stations-service et installations périphériques.

Chaque quartier doit avoir :

- une histoire ;
- une forme ;
- une densité ;
- une population ;
- une fonction ;
- une architecture ;
- des infrastructures ;
- plusieurs accès ;
- des possibilités d'exploration ;
- une identité visuelle.

La ville doit fonctionner depuis toutes les directions.

Elle doit pouvoir être traversée, contournée et explorée
sans rencontrer une succession de façades factices.

---

# 9. LES BALCONS — PRIORITÉ DU PROTOTYPE URBAIN

Les Balcons représentent le problème spatial le plus
intéressant et le plus urgent.

Reprends entièrement leur organisation si nécessaire.

Construis une véritable ville verticale.

Définis d'abord plusieurs niveaux :

- plateau supérieur ;
- sommet des falaises ;
- quartier du pont ;
- terrasses intermédiaires ;
- galeries troglodytes ;
- quartiers suspendus ;
- anciennes exploitations ;
- fond du canyon.

Crée un réseau de circulation cohérent.

Possibilités :

- routes en lacets ;
- passages creusés dans la roche ;
- tunnels ;
- ascenseurs ;
- escaliers ;
- passerelles ;
- ponts suspendus ;
- plateformes ;
- galeries ;
- monte-charges ;
- chemins de service ;
- raccourcis au grappin ;
- descentes en poncho.

RÈGLE FONDAMENTALE :

Toute habitation habitée représentée dans le quartier
jouable doit disposer d'un chemin plausible jusqu'à sa porte.

Un habitant ordinaire doit pouvoir rejoindre son logement
sans posséder les capacités extraordinaires de Pete.

Les capacités de Pete doivent lui donner accès à des
raccourcis et à des lieux supplémentaires.

Travaille particulièrement les boucles de circulation.

Exemple :

- arrivée en voiture ;
- stationnement sur une terrasse ;
- montée à pied ;
- traversée d'une galerie ;
- accès à un ascenseur ;
- exploration du quartier supérieur ;
- descente en poncho ;
- découverte d'une rue secondaire ;
- retour au véhicule par un autre chemin.

Conçois plusieurs itinéraires comparables.

Les Balcons doivent devenir le prototype de référence
de notre nouvelle méthode de level design.

---

# 10. PLAN D'URBANISME DE PORT-À-SEC

Reconstitue la ville lorsqu'elle était encore un port actif.

Détermine :

- l'ancien niveau de la mer ;
- les quais ;
- les bassins ;
- les docks ;
- les chantiers navals ;
- les zones industrielles ;
- les quartiers ouvriers ;
- les routes commerciales ;
- les voies ferrées ;
- les anciennes plages ;
- les îles devenues des collines.

Puis construis sa transformation après l'assèchement.

Chaque navire doit posséder une histoire et une fonction.

Explore :

- les cales accessibles ;
- les anciennes cabines ;
- les rues aménagées sur les ponts ;
- les rampes automobiles ;
- les infrastructures de chargement ;
- les habitations construites contre les coques ;
- les quartiers sous les pilotis ;
- les accès aux grues ;
- les passages dans les fonds marins.

Prévois un réseau de circulation pour les habitants ordinaires
et des itinéraires supplémentaires pour Pete.

La verticalité de Port-à-Sec doit être industrielle.

Celle des Balcons doit être géologique.

---

# 11. VILLAGES ET HABITATS INTERMÉDIAIRES

Détermine le nombre pertinent de villages et petites villes
dans le territoire définitif.

Ne multiplie pas les agglomérations sans raison.

Chaque implantation doit avoir une fonction identifiable.

Exemples :

- village agricole ;
- ancienne cité minière ;
- relais commercial ;
- village de mécaniciens ;
- gare ferroviaire ;
- communauté installée dans une serre ;
- village troglodyte ;
- ancienne station thermale ;
- communauté de récupérateurs ;
- village abandonné.

Pour chacun, définis son emplacement, sa fonction historique,
ses accès et sa silhouette.

Construis quelques prototypes représentatifs.

Les autres peuvent être réservés et documentés dans l'atlas.

---

# 12. LEVEL DESIGN ROUTIER

Il faut profondément améliorer le plaisir de traverser le monde.

Étudie chaque route comme un parcours conçu intentionnellement.

Utilise :

- montées ;
- descentes ;
- courbes ;
- changements de largeur ;
- crêtes ;
- occultations ;
- passages étroits ;
- grandes ouvertures ;
- tunnels ;
- remblais ;
- ponts ;
- échangeurs ;
- talus ;
- épingles ;
- pistes ;
- anciens tracés ;
- portions effondrées ;
- raccourcis.

Chaque grande liaison entre villes doit avoir une identité.

Évite les longues routes où le paysage reste identique pendant
plusieurs kilomètres, sauf choix volontaire et justifié.

Crée des séquences de découverte.

Exemple :

Le joueur quitte les jardins de La Corolle.
Il longe une canalisation.
Il traverse une ancienne exploitation.
Il monte sur un plateau.
Il entre dans un tunnel.
Il débouche sur une vue spectaculaire des Balcons.
Il découvre ensuite la route permettant de descendre.

Travaille les routes dans les deux sens.

Un trajet retour doit également être intéressant.

---

# 13. BLOCKOUT 3D JOUABLE

Avant de détailler artistiquement toute la carte,
construis un véritable blockout 3D.

Tu peux employer des volumes simples pour les nouveaux secteurs.

Le blockout doit représenter :

- les volumes des quartiers ;
- les bâtiments approximatifs ;
- les circulations ;
- les ponts ;
- les escaliers ;
- les accès ;
- les terrasses ;
- le relief ;
- les monuments ;
- les grandes infrastructures.

Le joueur doit pouvoir circuler dans cette maquette avec
les véritables contrôles de Pete et du véhicule.

Les proportions doivent être réalistes à l'échelle du jeu.

Le blockout doit permettre de juger les distances, le plaisir
d'exploration et la cohérence des lieux.

Le rendu artistique final viendra progressivement.

Conserve la possibilité de comparer :

- le plan 2D ;
- le blockout 3D ;
- les secteurs possédant leur réalisation artistique.

---

# 14. VALIDATION DE L'ACCESSIBILITÉ

Conçois des moyens de détecter les incohérences spatiales.

Lorsque pertinent, représente les accès et circulations
sous forme de graphe.

Distingue :

- réseau automobile ;
- réseau piéton ;
- réseau accessible avec les capacités de Pete ;
- accès techniques ;
- zones volontairement inaccessibles.

Détecte notamment :

- bâtiments habités sans accès ;
- portes donnant dans le vide ;
- escaliers menant nulle part ;
- passerelles déconnectées ;
- routes interrompues ;
- pentes impraticables ;
- ascenseurs inutilisables ;
- quartiers sans raccordement ;
- zones dont le joueur ne peut plus ressortir ;
- bâtiments flottants ;
- superpositions incohérentes ;
- collisions incorrectes.

Affiche les problèmes dans l'atelier d'urbanisme.

Un graphe théoriquement connecté ne suffit pas.

Teste aussi des parcours réels dans le moteur avec les
collisions et les capacités normales du joueur.

Ne développe pas une infrastructure disproportionnée de
validation au détriment de la conception du territoire.

---

# 15. NOUVELLE MÉTHODE DE VALIDATION VISUELLE

Abandonne toute validation exclusivement fondée sur des
points de vue spécialement choisis.

Pour chaque quartier travaillé :

- observe la rue principale ;
- examine les rues secondaires ;
- regarde derrière les bâtiments ;
- observe les toitures ;
- examine les limites du quartier ;
- explore les niveaux inférieurs ;
- explore les niveaux supérieurs ;
- observe les entrées et sorties ;
- parcours le lieu dans les deux sens ;
- prends des captures depuis des positions ordinaires ;
- réalise des captures depuis des positions aléatoires
  accessibles au joueur.

Produis des planches de comparaison.

Présente les pires vues aussi clairement que les meilleures.

Les illustrations préparatoires restent une référence
artistique générale.

Ne déforme jamais l'organisation spatiale d'un lieu dans
le seul but de reproduire une illustration.

---

# 16. LIVRABLES PAR ORDRE DE PRIORITÉ

PRIORITÉ 1 — indispensable

- [ ] Diagnostic de la V18.
- [ ] Histoire géographique.
- [ ] Comparaison des propositions de monde.
- [ ] Choix d'une carte canonique.
- [ ] Carte canonique enregistrée et éditable.
- [ ] Plans d'urbanisme des trois villes.
- [ ] Réseau de circulation cohérent des Balcons.
- [ ] Prototype 3D jouable des Balcons.
- [ ] Atelier permettant de visualiser le territoire.

PRIORITÉ 2 — fortement souhaitée

- [ ] Blockout du territoire complet.
- [ ] Blockout de La Corolle.
- [ ] Blockout de Port-à-Sec.
- [ ] Réseau routier principal.
- [ ] Première grande liaison travaillée.
- [ ] Implantation des villages.
- [ ] Vérification des accès.
- [ ] Intégration progressive des bâtiments existants.

PRIORITÉ 3 — si les fondations sont suffisamment solides

- [ ] Plusieurs itinéraires routiers détaillés.
- [ ] Amélioration des périphéries urbaines.
- [ ] Prototype de village.
- [ ] Réseau ferroviaire historique.
- [ ] Infrastructures hydrauliques visibles.
- [ ] Ancien littoral explorable.
- [ ] Intégration de lieux de la V18.
- [ ] Premiers secteurs artistiquement finalisés
      selon les nouveaux plans.

Si tu termines une priorité, poursuis immédiatement la suivante.

---

# 17. ORGANISATION ET PUBLICATION

Travaille sur la branche v19-monde.

Effectue des commits cohérents et pousse régulièrement.

Documente les décisions importantes.

Conserve les missions de la V18 accessibles.

Ne casse pas le mode Libre.

Évite de remplacer directement les environnements artistiques
existants par des blockouts dans les modes normaux.

Expose les nouveaux travaux dans des laboratoires identifiés :

- atelier du monde ;
- plan de La Corolle ;
- plan des Balcons ;
- plan de Port-à-Sec ;
- visite du territoire ;
- étude des circulations.

Tu peux intégrer et publier les nouveaux laboratoires dans
main lorsque leur isolation et leur stabilité sont vérifiées.

Les versions artistiques existantes doivent rester disponibles
pour comparaison.

---

# 18. RAPPORT FINAL

À mon retour, je veux pouvoir examiner :

1. La carte définitive proposée.
2. Les alternatives étudiées.
3. Les raisons du choix.
4. La superficie et les distances.
5. Les temps de trajet.
6. L'histoire géographique.
7. Le plan de chaque ville.
8. Les différents quartiers.
9. Les réseaux routiers.
10. Les réseaux piétons.
11. Les circulations verticales.
12. Les liens vers les prototypes.
13. Les parcours réellement vérifiés.
14. Les incohérences restant à corriger.
15. Les décisions nécessitant mon avis.
16. Les commits et l'état de publication.

Fournis des cartes et illustrations directement consultables.

Un long document Markdown sans représentation graphique du
territoire est insuffisant.

---

# CONSIGNE FINALE

Cette nuit, nous cherchons à construire les fondations
spatiales du jeu pour toutes les versions futures.

Je préfère découvrir demain matin un monde encore partiellement
gris mais passionnant à explorer, cohérent et réellement
traversable, plutôt que dix nouvelles captures magnifiques
cachant des décors creux.

Le joueur doit pouvoir suivre sa curiosité.

S'il aperçoit une maison, il doit pouvoir découvrir comment
la rejoindre.

S'il voit un pont, il doit pouvoir comprendre ce qu'il relie.

S'il aperçoit une route au loin, il doit pouvoir l'emprunter.

S'il voit une cascade, il doit pouvoir remonter vers sa source.

S'il découvre une ville, il doit pouvoir s'y perdre.

Commence maintenant et travaille en autonomie.
```

---

**Un dernier point sur lequel j'insisterais personnellement :** je pense qu'on gagnerait énormément à développer progressivement notre propre éditeur de monde intégré au navigateur.

Tu es développeur, tu as une vision artistique et tu sais reconnaître ce qui te plaît. Il serait dommage que tu sois obligé de demander à Claude de déplacer un pont de 200 mètres, de creuser un canyon ou de déplacer un quartier entier à chaque fois que tu souhaites expérimenter.

À terme, j'aimerais que Claude fabrique les outils et que tu puisses toi-même faire du level design directement dans ton navigateur, puis exporter le résultat pour l'intégrer au jeu.

C'est probablement l'un des investissements les plus rentables que l'on puisse faire pour la suite de JPL.
