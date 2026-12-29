# JPL V18 — Mon bilan de la journée

**Cette fois, Claude a vraiment bien travaillé.** Je suis nettement plus convaincu par cette version que par la V16.

J'ai examiné les 45 captures de la nouvelle galerie, comparé les réalisations avec celles de la V16 et nos concept arts, puis parcouru le code des six histoires, du canton, des habitants et de la progression.

Je n'ai pas personnellement joué aux missions. Mon appréciation du gameplay reste donc fondée sur leur conception et leur implémentation.

Mon constat principal est qu'**on commence à reconnaître JPL au premier coup d'œil**. C'est une étape importante.

En revanche, je trouve Claude encore trop indulgent sur certains aspects de son travail et trop sévère sur d'autres.

---

# 1. La transformation graphique

## La Corolle — Avant / après

| V16 | V18 |
|---|---|
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/corolla-street.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-street.webp) |
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/corolla-shop.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-shop.webp) |
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/corolla-night.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-night.webp) |

L'amélioration est considérable.

Les façades ont désormais du relief, les revêtements ont de la matière, les bâtiments possèdent des volumes distincts et les commerces commencent à raconter quelque chose.

Le pavage irrégulier, les bougainvilliers, les canalisations, les petites passerelles et les enseignes participent vraiment à l'identité de la ville.

![La Corolle](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-roofs.webp)

Sur cette vue, je retrouve enfin une partie de l'ambition des concept arts.

### Ce que je critique encore

**La direction artistique est parfois trop chargée en textures.**

Claude a corrigé le côté plastique de la V16, mais certaines surfaces paraissent désormais excessivement bruitées. En particulier les pavés et les enduits.

Notre concept art possédait des masses colorées beaucoup plus calmes. L'œil savait immédiatement où regarder.

Je travaillerais désormais sur :

- La simplification des textures à moyenne distance.
- La hiérarchie des couleurs.
- Les différences de matériaux entre quartiers.
- Les ombres de contact.
- La séparation visuelle des différents plans.
- Une végétation plus généreuse aux endroits stratégiques.

Je trouve aussi que le collecteur central manque encore de monumentalité dans certaines perspectives.

**Ma note pour la rue de l'Horloge : 7,5/10.**

Je valide le style pour la suite du projet.

---

## Les Balcons — La plus belle réussite

| V16 | V18 |
|---|---|
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/balcons-arrival.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/balcons-arrival.webp) |

![Les Balcons](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/p-balcons.webp)

C'est probablement l'endroit où Claude a le mieux compris nos illustrations.

On retrouve :

- La profondeur du canyon.
- La route suspendue.
- Les habitations accrochées aux falaises.
- Les passerelles.
- La silhouette de l'aqueduc.
- Les différences d'altitude.
- La perspective atmosphérique.

J'apprécie particulièrement que la composition du paysage soit intéressante lorsque le joueur conduit normalement.

### Ce que je pousserais encore

Le canyon pourrait devenir beaucoup plus vertigineux.

J'aimerais voir des infrastructures presque déraisonnables :

- Un immeuble entier suspendu au-dessus du vide.
- Un village logé dans une immense cavité naturelle.
- Une cascade traversant une route.
- Un ancien pont effondré utilisable comme tremplin.
- Une galerie commerciale directement creusée dans la roche.
- Un quartier accessible uniquement par ascenseur ou grappin.

Il manque encore cette petite dose de folie architecturale qui ferait des Balcons un endroit inoubliable.

**Ma note : 8/10.**

---

## Port-à-Sec — Une identité particulièrement forte

| V16 | V18 |
|---|---|
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/port-evening.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/port-evening.webp) |

![Port-à-Sec](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/port-ship.webp)

![Marché de Port-à-Sec](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/p-market.webp)

Les navires, les grues, les infrastructures métalliques et le marché éclairé fonctionnent très bien.

C'est une ville dont l'origine se comprend immédiatement.

Je trouve cependant que l'idée de **vivre dans les navires** reste sous-exploitée.

Je voudrais qu'on puisse :

- Entrer dans les cales.
- Circuler dans les anciennes cabines.
- Monter sur les ponts supérieurs.
- Découvrir un quartier entier dans un paquebot.
- Accéder à une mission depuis une ancienne salle des machines.
- Utiliser les grues pour déplacer des morceaux d'épaves.

Port-à-Sec pourrait devenir une ville-donjon verticale absolument géniale.

**Ma note : 7,5/10.**

---

# 2. Le garage et les véhicules

## Le garage de Pete

| V16 | V18 |
|---|---|
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v16/garage-day.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/garage-day.webp) |

![Garage de nuit](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/garage-night.webp)

Le garage est devenu infiniment plus convaincant.

J'aime beaucoup l'enseigne représentant Pete, le côté station-service de bord de route et son éclairage nocturne.

Il commence à ressembler à un endroit auquel le joueur pourrait s'attacher.

Je voudrais cependant développer davantage sa fonction de foyer.

Pour l'instant, je vois surtout un excellent décor. J'aimerais que chaque retour au garage soit l'occasion de découvrir quelque chose.

- Une carte postale reçue.
- Un message sur le répondeur.
- Une nouvelle pièce mécanique déposée devant la porte.
- Un souvenir rapporté d'une mission.
- Une vieille épave progressivement restaurée.
- Un personnage qui s'est installé dans la caravane voisine.

Et pourquoi pas un petit Pistou qui attend Pete devant chez lui.

## Le véhicule de Pete

![Tableau de bord](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/road-wheel.webp)

![Camionnette](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/p-garage.webp)

Je trouve que le passage au vieux pick-up bleu constitue une excellente décision.

La voiture s'intègre beaucoup mieux dans cet univers. Les motifs du poncho sur le tableau de bord participent à cette cohérence.

En revanche, j'attends toujours une véritable personnalisation automobile avec des conséquences sur le gameplay.

C'est l'un des objectifs du prompt V17 qui me semble avoir été laissé de côté.

---

# 3. Mon principal reproche graphique — le monde entre les villes

C'est là que je rejoins totalement le relecteur indépendant.

| | |
|---|---|
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-1.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-2.webp) |
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-3.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-4.webp) |
| ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-5.webp) | ![](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/o-road-6.webp) |

Ces six captures sont particulièrement révélatrices.

On retrouve presque systématiquement :

- Une route relativement droite.
- Un horizon à hauteur comparable.
- Des terrains ouverts.
- Des poteaux électriques.
- Une canalisation.
- Des montagnes tabulaires au loin.
- Un peu de végétation dispersée.

C'est propre, mais ça reste visuellement monotone.

Et c'est un problème majeur puisque le joueur risque de passer une grande partie de son temps sur ces routes.

### Ce qui manque réellement

Je pense que Claude doit désormais étudier davantage **le level design routier**.

Une belle route de jeu vidéo doit être capable de divertir par son tracé et par la succession de paysages qu'elle propose.

Je voudrais voir :

- Des descentes impressionnantes.
- Des routes creusées dans la montagne.
- Des tunnels naturels.
- Des arches rocheuses.
- Des portions d'autoroute abandonnée.
- Des échangeurs effondrés.
- Des épingles en montagne.
- Des champs d'éoliennes gigantesques.
- Des passages sous des racines monumentales.
- Des routes partiellement ensevelies.
- Des ponts traversant des gouffres.
- Des pistes permettant de couper plusieurs virages.
- Des vestiges de civilisation.

Une route devrait être conçue comme une succession de révélations.

Tu quittes une ville. Tu traverses un verger. Tu grimpes sur un plateau. Tu passes dans un tunnel. Tu débouches sur un canyon gigantesque. Tu aperçois une ville suspendue à l'autre bout.

Le simple fait de conduire devient alors une aventure.

**Ma note pour les routes ordinaires : 4,5/10.**

---

# 4. La Corolle vue de loin reste assez décevante

![Vue aérienne de La Corolle](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-above.webp)

![Arrivée à La Corolle](https://raw.githubusercontent.com/guillaumehanotel/raptor-drive/main/public/gallery/v17/corolla-arrival.webp)

On retrouve l'intention de notre concept art, mais beaucoup moins sa richesse.

Le problème de la vue aérienne est que La Corolle ressemble encore à une ville déposée sur un terrain relativement plat.

Dans notre illustration, la ville s'était développée dans une cuvette naturelle, entourée de falaises et d'une succession de zones agricoles.

L'aqueduc formait une frontière sociale extrêmement lisible.

Ici, je trouve que les quartiers se confondent encore trop.

Il manque notamment :

- Une véritable topographie urbaine.
- Une ville haute et une ville basse.
- Des exploitations agricoles irrégulières.
- Des faubourgs industriels.
- Un quartier populaire développé sous l'aqueduc.
- Des routes secondaires qui racontent l'expansion de la ville.
- De grandes infrastructures hydrauliques.

Et surtout, Claude reconnaît lui-même que **la majorité de La Corolle reste un décor**.

Je considère donc que la V18 a démontré qu'on savait fabriquer une belle rue. La fabrication d'une véritable ville reste un chantier ouvert.

---

# 5. Le travail de développement est beaucoup plus conséquent que son rapport ne le laisse penser

J'ai regardé le code des histoires. Il y a de vraies réalisations techniques intéressantes.

| Module principal | Taille approximative du fichier | Contenu |
|---|---:|---|
| [Première livraison](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/first/story.ts) | 36 000 caractères | Téléphone, livraison, conversations, progression |
| [Moulin](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/mill/index.ts) | 34 000 | Ailes, frein, mécanismes, racines |
| [Train](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/train/index.ts) | 49 000 | Wagons, traction, déplacement, chargement |
| [Poste](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/post/index.ts) | 39 000 | Sable, monte-charge, trappes, soufflerie |
| [Barrage](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/dam/index.ts) | 57 000 | Racine, vannes, nacelle, eau |
| [Bistrot](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/stories/bistro/index.ts) | 47 000 | Cuisine, clients, éclairage, installations |

Ces chiffres ne comprennent même pas l'ensemble des modules auxiliaires.

La quantité de code ne prouve évidemment pas sa qualité. En revanche, elle confirme que Claude a réellement développé des systèmes spécifiques à ces lieux.

### Ce que j'aime particulièrement

Il a commencé à créer des relations entre les missions.

Par exemple, dans le code de la poste, Léonie peut être réveillée en fonction de la progression du barrage. Sa présence dépend également de la restauration du bistrot et de l'heure.

C'est exactement le genre de petite relation que je voulais voir apparaître.

Le monde commence à avoir une mémoire.

### Autre amélioration importante

Les scripts de la première livraison ont été repensés pour effectuer les interactions au clavier et à la souris sans téléporter artificiellement Pete pendant le parcours.

Le script fonctionne par étapes avec rechargement des sauvegardes entre elles.

C'est beaucoup plus convaincant que la validation de la V16.

[Voir le script de parcours](https://github.com/guillaumehanotel/raptor-drive/blob/main/tools/play/first.mjs)

---

# 6. Attention à la dette technique

C'est maintenant un sujet que je commencerais à surveiller sérieusement.

Claude a produit énormément de code spécifique aux missions.

Le moulin possède ses propres mécanismes, le train ses wagons, la poste son système de sable, le barrage ses propres interactions.

C'est parfaitement acceptable pour expérimenter.

Mais si demain on veut produire 80 missions, il faudra éviter que chacune demande plusieurs dizaines de milliers de caractères de code spécifique.

Je commencerais à identifier les systèmes réutilisables :

- Les mécanismes rotatifs.
- Les éléments à tracter.
- Les plateformes mobiles.
- Les circuits d'eau.
- Les objets transportables.
- Les interrupteurs.
- Les changements d'état environnementaux.
- Les dialogues conditionnels.
- Les personnages liés à plusieurs lieux.
- Les conséquences entre missions.

Je ne lancerais pas encore une grande réécriture générique. Il faut d'abord identifier ce qui mérite réellement d'être mutualisé après avoir joué aux six histoires.

---

# 7. Le gameplay annoncé est-il entièrement présent ?

Il faut distinguer le canton et les laboratoires techniques.

J'ai remarqué un point important dans le code.

Dans [src/labs/canton/index.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/labs/canton/index.ts), le canton initialise les capacités de Pete avec :

```typescript
const hands = await outfit(stage)
```

Or, dans [src/adventure/kit.ts](https://github.com/guillaumehanotel/raptor-drive/blob/main/src/adventure/kit.ts), le chargement du système d'ennemis nécessite une configuration supplémentaire.

```typescript
const foes = quarry && kinds.length
  ? await Foes.load(arena, quarry, health, kinds)
  : null
```

Cette initialisation du canton ne charge donc pas le système de combat général du laboratoire.

C'est une distinction importante.

| Fonctionnalité | Mon constat |
|---|---|
| Conduite | Implémentée |
| Exploration à pied | Implémentée |
| Grappin | Implémenté |
| Treuil | Implémenté |
| Poncho | Implémenté |
| Santé | Présente dans les outils |
| Six histoires | Implémentées |
| Atlas | Implémenté dans l'aventure |
| Sauvegarde | Implémentée |
| Combat général contre les hordes dans le canton | Intégration restant à confirmer |
| Personnalisation automobile approfondie | Inachevée |
| Vie quotidienne généralisée | Inachevée |
| Commerces visitables | Inachevés |

Je ne considérerais donc pas encore que l'ensemble des mécanismes du mode Libre et des laboratoires ont été réunis dans le canton.

---

# 8. Le scénario est probablement sous-estimé

J'ai également regardé le [document d'histoire](https://github.com/guillaumehanotel/raptor-drive/blob/main/docs/aventure/v17/histoire.md).

Il représente près de 28 000 caractères et approfondit considérablement les propositions précédentes.

Plusieurs idées me plaisent énormément.

### La poste engloutie

L'idée que Pete soit un livreur qui refuse d'ouvrir les lettres et ne consulte que les adresses est excellente.

Cela permet de raconter progressivement l'histoire des habitants en retrouvant les destinataires.

### Les Flétris

Les copies végétales qui continuent à reproduire absurdement les gestes des anciens habitants constituent une excellente signature narrative.

Je voudrais maintenant qu'on les voie réellement accomplir ces gestes dans le monde.

Un Flétri qui balaie éternellement le désert devant une maison ensevelie peut être à la fois drôle et terriblement triste.

### Les conséquences de la restauration

J'aime beaucoup cette idée présente dans le document : **chaque restauration devrait également faire perdre quelque chose à quelqu'un.**

Le retour de l'eau met en difficulté celui qui en revendait.

La réouverture d'un commerce déloge celui qui occupait les lieux.

Le retour d'un habitant fait disparaître son remplaçant végétal.

Cela donne une profondeur inattendue à une mécanique qui aurait pu être extrêmement manichéenne.

Je conserverais cette direction narrative.

---

# 9. Est-ce qu'Ultracode a valu le coup ?

À mon avis, oui.

| | V16 | V18 |
|---|---:|---:|
| Temps de travail annoncé | 2 h 30 | 10 h 40 |
| Missions | 1 | 6 |
| Monde continu | Prototype | Canton jouable |
| Architecture | Basique | Nettement travaillée |
| Habitants | Statiques | Premiers comportements |
| Véhicule personnel | Générique | Pick-up identifiable |
| Direction artistique | 4/10 | 7/10 |
| Progression | Embryonnaire | Première architecture fonctionnelle |

Je ne peux pas isoler l'effet du niveau d'effort de celui du nouveau prompt, des concept arts et du temps de travail supplémentaire.

Mais le résultat confirme qu'il était pertinent de consacrer davantage de ressources à ce chantier.

Je note également que les 340 commits représentent en moyenne **un commit toutes les deux minutes de travail**. C'est beaucoup, probablement lié aux développements parallèles et au découpage des tâches. Je ne prendrais surtout pas ce chiffre comme indicateur de productivité en soi.

---

# 10. Mes réponses aux arbitrages de Claude

### Le style architectural mérite-t-il d'être étendu ?

**Oui.** Je valide la direction architecturale des rues à 80 %.

Je conserverais toutefois des palettes et des matériaux différents selon les régions.

### Faut-il maintenir la compatibilité avec les PC sans carte graphique dédiée ?

**Évidemment.**

Ton propre portable possède une Intel UHD 620 et l'intérêt de ton projet repose aussi sur son accessibilité depuis un navigateur.

Mais je ne diminuerais pas globalement la qualité graphique pour cette raison. Je prévoirais plusieurs niveaux de qualité.

- Faible — GPU intégrés anciens et tablettes.
- Moyen — PC ordinaires.
- Élevé — GPU dédiés.
- Cinématique — captures et machines puissantes.

Les 4,8 millions de triangles à l'arrivée de La Corolle justifient un travail ultérieur sur la représentation des éléments éloignés.

### Quels éléments narratifs conserver ?

- Le Grand Porte-Greffe.
- Dédé.
- Le levain Jean-Pierre.
- Les Dormants.
- Les Flétris remplaçants.
- Les Égarés.
- La Compagnie des Eaux.
- Le métier de livreur comme fil conducteur de l'aventure.
- Les conséquences ambiguës des restaurations.

---

# 11. Ce que je ferais pour la V19

Je ne suivrais pas exactement l'ordre proposé par Claude.

Je donnerais à la prochaine version un thème central.

## V19 — Un monde qui mérite d'être traversé

| Priorité | Chantier | Effort |
|---|---|---:|
| 1 | Level design des routes et grands paysages | 30 % |
| 2 | Exploration libre et lieux secrets | 20 % |
| 3 | Intégration du combat et des créatures dans le canton | 15 % |
| 4 | Vie des habitants et circulation | 15 % |
| 5 | Progression automobile et garage | 10 % |
| 6 | Performances adaptatives | 10 % |

Je ne construirais aucune nouvelle grande ville pour le moment.

J'aimerais surtout que le joueur puisse partir sans mission particulière et vivre une aventure imprévue.

Par exemple, tu pars acheter une pièce à Port-à-Sec. En chemin, tu aperçois une ancienne voie ferrée suspendue au-dessus d'un ravin. Tu décides de t'arrêter. Tu trouves une entrée dans la falaise, un groupe de Flétris, un vieux camion abandonné et une lettre qui t'indique l'emplacement d'un garage oublié.

Une demi-heure plus tard, tu te rappelles que tu étais initialement parti acheter une pièce.

**C'est ce sentiment qui manque encore à JPL.**

---

# Verdict général

| Critère | V16 | V18 |
|---|---:|---:|
| Direction artistique urbaine | 4/10 | 7,5/10 |
| Architecture | 4/10 | 8/10 |
| Paysages hors des villes | 4/10 | 5/10 |
| Identité de l'univers | 6/10 | 8,5/10 |
| Écriture et lore | 7/10 | 8,5/10 |
| Variété des situations conçues | 4/10 | 7,5/10 |
| Vie du monde | 2/10 | 4,5/10 |
| Exploration émergente | 3/10 | 4/10 |
| Progression à long terme | 2/10 | 4/10 |
| Qualité du travail accompli | 8/10 | **9/10** |

**La V18 est la première version où je commence sérieusement à visualiser ce que pourrait être le jeu terminé.**

On a désormais une identité artistique, un protagoniste, un véhicule, une géographie, une catastrophe, une civilisation, des mécanismes de déplacement et six histoires.

La prochaine grande étape sera de donner au joueur le sentiment que ce monde existe indépendamment de lui. Et surtout qu'il peut y arriver quelque chose d'intéressant entre deux missions, même lorsqu'il n'a absolument rien prévu de faire.
