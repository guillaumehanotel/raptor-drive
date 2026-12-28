# Recherches

Nuit du 27 au 28/12/2026. Vingt-cinq sources ouvertes et lues, plus trois mesures faites avec le moteur physique du jeu. Une source dont seul un extrait a pu être lu le dit. Ce qui n’a pas pu être ouvert est en fin de page.

## Ce qui devrait changer les ateliers en cours

1. **Une corde faite d’une chaîne de petits corps ne tient pas.** Mesuré chez nous : 10 m de corde en 20 maillons s’étirent jusqu’à 29 m sous 1 500 kg. Une seule articulation `JointData.rope` reste à 10,00 m. La courbe de la corde se dessine à part, sans physique.
2. **La corde de Rapier 0.21 ne change pas de longueur en JavaScript.** `RopeImpulseJoint` n’a aucune méthode. Pour enrouler, on retire et on recrée l’articulation à chaque pas : aucun dépassement mesuré de 300 à 6 000 kg.
3. **Un véhicule qui treuille se fait tirer autant qu’il tire.** Face à 6 000 kg, un pick-up de 2 500 kg avance de 8,5 m pendant que la charge en fait 3,5. C’est une idée de jeu : se caler contre un rocher, ou enraciner Pete comme ancre.
4. **Le poncho traverse un canyon.** Pete plane à 11 m/s sur une pente de 10° : 100 m de distance pour 18 m de chute. Une passerelle des Balcons à 20 m de haut donne donc accès à tout ce qui est à moins de 110 m. Placer les murs, les quais et les raccourcis avec ce chiffre.
5. **Une carte de 36 km est trop grande pour ce qu’on sait remplir.** Avec les 231 lieux visés, deux voisins sont à 1,2 km en moyenne. Avec une vingtaine de lieux faits, à 4 km. Sept fois moins de surface vaut mieux qu’un désert de remplissage (détail plus bas).
6. **Le relais doit se terminer par un départ.** Terra Nil n’a trouvé sa fin qu’en faisant ranger ses outils au joueur. Dernière action proposée : décrocher le treuil, recharger la caisse, repartir, et voir l’endroit vivre dans le rétroviseur.

## Carte, distances, densité

**1. Breath of the Wild, conférence CEDEC 2017**, [traduction de Matt Walker mise en page par idbrii](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399). Seconde main : traduction de comptes rendus de presse.
- *Dit* : premier plan, des tours réparties et des événements entre elles ; les testeurs se sentaient guidés, le jeu trop linéaire. Remède : des constructions plus ou moins visibles qui attirent dans des directions différentes. Relief en triangles de trois tailles : les grands servent de repères, les moyens cachent, les petits donnent le rythme. Un triangle laisse choisir entre passer dessus et contourner, et découvre peu à peu ce qu’il cache.
- *Limites* : pensé pour un héros à pied ; aucun chiffre de distance dans ce texte.
- *Ici* : **décision** pour la carte. Depuis toute sortie de ville, au moins trois silhouettes d’importance différente, dans trois directions. Une dune ou une mesa juste avant une grande ville, pour qu’elle se découvre.

**2. Sable, structure « en citron »**, [entretien, Game Developer, 2021](https://www.gamedeveloper.com/design/using-a-lemon-shaped-structure-to-create-the-sanguine-open-world-of-i-sable-i-), et [Shedworks dans MCV, 2022](https://mcvuk.com/business-news/when-we-made-how-shedworks-went-from-a-north-london-shed-to-the-stunning-dunes-of-sable/).
- *Dit* : un début et une fin fixes, un milieu libre fait de lieux qui ne dépendent pas les uns des autres. Ils pouvaient prévoir le double et couper la moitié sans casser le reste. Équipe de 6 à 10 personnes, quatre ans. Hauteur d’escalade fixée tôt, niveaux bâtis autour ; le sprint, arrivé tard, a permis des sauts imprévus.
- *Limites* : pas de combat, pas de vitesse de voiture.
- *Ici* : **décision** pour la campagne : prologue et fin fixes, régions dans n’importe quel ordre. **Décision** pour l’architecture : geler les cotes de saut, de grappin et de plané avant de bâtir.

**3. Sable, architecture**, [Microsoft Game Dev, 2023](https://developer.microsoft.com/en-us/games/articles/2023/01/pathfinding-sable-greg-kythreotis-daniel-fineberg/).
- *Dit* : le désert est un océan, les lieux des îles ; une île retirée ne casse rien. La ville du désert a de hauts murs dehors et des ruelles étroites dedans, contre le sable ; Arcosanti et Marrakech pour modèles.
- *Limites* : des ruelles étroites ne conviennent pas à un pick-up.
- *Ici* : deux largeurs franches, une pour le Raptor et une pour Pete, plutôt qu’une largeur moyenne qui ne sert personne.

**4. Taille des mondes**, [Nathan Cheever, 80.lv, octobre 2026](https://80.lv/articles/veteran-game-world-designer-explains-why-bigger-game-worlds-aren-t-always-better).
- *Dit* : la mesure utile est le temps de traversée à la vitesse du joueur, pas la surface. Une ville avec véhicules doit être plus grande. À 50 m, une silhouette humaine se repère mal sans aide visuelle.
- *Limites* : plusieurs comparaisons sont des estimations, il le dit.
- *Ici* : un habitant qui a quelque chose à dire doit se voir depuis le volant : lumière, geste ou couleur, pas sa seule silhouette.

**5. Coulisses de villes ouvertes**, [Nathan Cheever, 80.lv, octobre 2026](https://80.lv/articles/hidden-design-decisions-behind-believable-open-world-cities).
- *Dit* : Mafia 3 a connu plus de trente grandes versions de son plan, les deux premières guidées par l’image. Les grandes voies ne finissent jamais en cul-de-sac. Fixer tôt la vitesse maximale. Les trains ont été retirés à cause des cas limites avec les piétons et les voitures.
- *Limites* : conseils généraux, sans cotes.
- *Ici* : **critique** du calque « voies ferrées » : le garder hors des villes. **Décision** : une avenue barrée par une racine offre toujours une sortie visible avant l’obstacle.

**6. Sunset Overdrive**, [résumé de la conférence de Liz England, GDC 2015](https://gamedeveloper.com/design/video-designing-cities-for-high-speed-traversal-in-i-sunset-overdrive-i-). Résumé lu, conférence non vue.
- *Dit* : deux villes entières construites puis jetées avant la bonne, faute d’avoir été faites pour la vitesse de déplacement.
- *Limites* : aucune règle chiffrée.
- *Ici* : **essai à faire** avant tout habillage : traverser l’ossature grise de La Corolle à 60, 90 et 130 km/h, et noter où l’on rate ses sorties.

**7. SnowRunner**, [entretien, GamingBolt, 2020](https://gamingbolt.com/snowrunner-interview-physics-progression-customization-and-more) et [TheSixthAxis, 2020](https://www.thesixthaxis.com/2020/05/05/snowrunner-interview-trucks-toughness-sequel-vitaliy-yaruta/).
- *Dit* : environ 30 km² en tout, des cartes de 1 à 4 km², jusqu’à 100 heures de jeu. Aucune zone de simple décor. Le terrain est l’adversaire.
- *Limites* : on y roule lentement, dans la boue ; les heures viennent en partie de cette lenteur.
- *Ici* : quarante fois moins de surface que 36 × 36 km. Le Grand Sel peut être vide et rapide ; les autres régions doivent avoir un sol qui se lit et se négocie.

**8. Espacement du contenu**, [Aleksander Adamkiewicz, 2012](https://www.gamedeveloper.com/design/the-importance-of-content-spacing-and-level-design-in-free-roam-games-), et [regroupement en grappes, Pascal Luban, 2020](https://www.gamedeveloper.com/design/open-world-level-design-the-full-vision-part-2-5-).
- *Dit* : Skyrim et Fallout 3 ne laissent guère plus d’une minute de trajet sans contenu ; un trajet de 3 à 5 minutes sans rien lasse. Le second conseille de grouper les lieux en petites grappes plutôt que de les saupoudrer : aller à la grappe devient une petite expédition.
- *Limites* : deux billets d’opinion, estimations d’auteurs, jeux à pied.
- *Ici* : **décision** : des grappes de trois à cinq lieux autour d’un relais, et du vide assumé entre les grappes.

### Le calcul pour notre carte

Distance moyenne au plus proche voisin si les lieux étaient semés au hasard : 0,5 ÷ √densité. À 120 km/h.

| Carte | Surface | 231 lieux | 60 lieux | 20 lieux |
|---|---:|---:|---:|---:|
| 14 × 14 km | 196 km² | 0,5 km, 14 s | 0,9 km, 27 s | 1,6 km, 47 s |
| 24 × 24 km | 576 km² | 0,8 km, 24 s | 1,5 km, 46 s | 2,7 km, 1 min 20 |
| 36 × 36 km | 1 296 km² | 1,2 km, 36 s | 2,3 km, 1 min 10 | 4,0 km, 2 min |

À vol d’oiseau ; par la route, compter 30 à 50 % de plus. **Proposition** : garder la géographie de 36 km si elle est belle, mais n’ouvrir d’abord que 12 à 14 km autour de La Corolle, le reste derrière la Tempête. On élargit quand il y a de quoi remplir. À trancher par Guillaume.

## Villes en voiture et à pied

**9. Les cinq éléments de Lynch dans Hyrule**, [Justin Reeve, 2018](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design).
- *Dit* : chemins, bords, quartiers, nœuds et repères structurent Hyrule ; le réalisme est sacrifié à la lisibilité ; un repère se tient presque toujours près d’un nœud.
- *Limites* : essai d’opinion, sans joueurs observés.
- *Ici* : la tour de La Corolle est le repère, son rond-point le nœud ; chaque anneau est un bord qu’on sent en le franchissant.

**10. Ce que les joueurs retiennent vraiment**, [Boakye et al., Wellesley, 2025](https://cs.wellesley.edu/~pmwh/mvmap/papers/open_world_elements/open_world_elements.html).
- *Dit* : dans A Short Hike et Sable, les joueurs se souviennent surtout des repères, un peu des bords, et **des personnages**. Chemins, nœuds et quartiers n’ont pas fait consensus.
- *Limites* : trois participants analysés. C’est une piste, pas une preuve.
- *Ici* : on dira « tourne chez la dame aux trois pneus » avant « prends l’avenue Est ». Un habitant fixe et reconnaissable à chaque carrefour important ; les indications de Dédé passent par des gens et des choses, jamais par des points cardinaux.

**11. Karnaca dans Dishonored 2**, [Justin Reeve, 2018](https://gamedeveloper.com/design/space-place-and-the-art-of-designing-deep-levels).
- *Dit* : la ville est bâtie sur des oppositions, dont haut et bas : riches en hauteur, pauvres au pied.
- *Limites* : analyse extérieure, sans cotes ni méthode.
- *Ici* : l’altitude doit dire quelque chose. Aux Balcons, la réserve d’eau est en bas et la lumière en haut : personne ne peut avoir les deux. Voir la [fiche des villes](../univers/villes.md).

**12. Dying Light 2**, [entretien avec Piotr Pawlaczyk, 2022](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate).
- *Dit* : leur outil génère des kilomètres de ville, puis l’équipe reprend chaque endroit à la main. Toits et ruelles passent avant les routes. Mieux vaut moins pour donner plus.
- *Limites* : jeu sans voiture au moment des choix décrits ; pas de chiffres de densité.
- *Ici* : aux Balcons, concevoir les toits d’abord et la route ensuite. À La Corolle, l’inverse.

## Générer des rues et des bâtiments en gardant la main

**13. Rues par champ de tenseurs**, [Chen, Esch, Wonka, Müller et Zhang, SIGGRAPH 2008](https://web.engr.oregonstate.edu/~zhange/images/street_sig08.pdf). Article lu.
- *Dit* : on pose des motifs (grille, rayons) à des endroits choisis, ils se fondent avec la distance et guident le tracé ; le graphe obtenu se corrige à la main. Cinq minutes pour une ville, puis 30 à 60 minutes de réglages. Les autoroutes de leur Portland sont dessinées à la main par-dessus.
- *Limites* : une seule échelle de détail à la fois, dit l’article ; les carrefours en 3D sont laissés de côté.
- *Ici* : trop pour La Corolle, dont le plan en anneaux s’écrit directement. **À garder** pour les six petites villes. Règle reprise tout de suite : les grands axes à la main, le remplissage par le code.

**14. MapGenerator de ProbableTrain**, [dépôt](https://github.com/ProbableTrain/MapGenerator), TypeScript, licence LGPL-3.0.
- *Dit* : le même principe dans un navigateur, sortie en SVG, PNG, STL. Conseil d’usage : quatre grilles et un champ radial.
- *Limites* : dernière version annoncée en mai 2020 ; la licence impose des conditions à qui intègre ce code.
- *Ici* : s’en servir comme planche d’essai, réécrire l’idée si besoin, **ne pas copier le code**.

**15. Townscaper et Bad North**, [Tommy Thompson, 2022](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making). Première moitié lue mot à mot.
- *Dit* : les pièces sont faites à la main (plus de 300 pour Bad North), l’algorithme ne fait que les assembler ; certaines pièces occupent deux cases pour casser la grille. Un contrôle vérifie que chaque maison est accessible, sinon retour en arrière. L’auteur juge la méthode mauvaise pour ce qui est long et mince.
- *Limites* : petites îles, pas de routes à 90 km/h.
- *Ici* : ni tuyaux ni rues par ce procédé, justement parce qu’ils sont longs et minces. **Décision** : quelques pièces doubles (arche entre deux maisons, toit partagé), et un contrôle d’accès automatique après chaque génération.

**16. Wave Function Collapse**, [dépôt de mxgmn](https://github.com/mxgmn/WaveFunctionCollapse). Licence non vérifiée.
- *Dit* : l’algorithme peut compléter un plan commencé par un humain ; il peut aussi se contredire et ne rien rendre, rarement en pratique ; le problème est NP-difficile (aucune garantie de finir vite).
- *Limites* : un code C# de démonstration, pas un outil de villes.
- *Ici* : écarté cette nuit. Des règles de parcelle simples suffisent et ne peuvent pas échouer.

**17. Le modulaire dans Skyrim**, [Joel Burgess, GDC 2013](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design). Première moitié lue mot à mot.
- *Dit* : deux artistes ont fait sept jeux de pièces, qui servent dans plus de 400 cellules, assemblées par huit concepteurs. La lassitude vient quand la répétition se voit ; remèdes : ne plus copier-coller de salles entières, mélanger les jeux de pièces. Une pièce corrigée peut casser des centaines d’endroits.
- *Limites* : intérieurs vus de près et lentement.
- *Ici* : **décision** pour l’architecture : une pièce unique par façade de commerce (enseigne, objet du métier), et jamais deux fois la même combinaison dans une même vue. Une ville emprunte quelques pièces à une autre : des grues de Port-à-Sec à La Corolle racontent un échange.

## Rebâtir un territoire

**18. Terra Nil**, [Sam Alfred, Game Developer, 2023](https://gamedeveloper.com/design/why-a-recycling-mechanic-saved-terra-nil-s-climate-cleanup-mechanics).
- *Dit* : assainir puis reverdir marchait ; finir un niveau, non : trop de bâtiments restaient. Solution : le joueur démonte et remporte ses machines. L’idée est venue en préproduction et ne serait plus passée ensuite.
- *Limites* : jeu de gestion vu de haut.
- *Ici* : la réparation provisoire de Pete (câble, cale, bidon) disparaît au stade 3, remplacée par celle des habitants. L’endroit n’a plus besoin de lui.

**19. Death Stranding**, [Josh Bycer, 2021](https://www.gamedeveloper.com/design/a-design-discussion-on-death-stranding).
- *Dit* : les véhicules ne servent qu’une fois routes et ponts posés ; mais livrer aux gens ne change ni le jeu ni le monde, cela ne rapporte que des mentions « j’aime ».
- *Limites* : l’avis d’un critique, contestable.
- *Ici* : **règle** : chaque remise en eau change un trajet (pont praticable, raccourci, bain où l’on se soigne, relais d’où l’on part). Sans quoi ce n’est qu’un décor plus vert.

**20. Raconter par le décor**, [Harvey Smith et Matthias Worch, GDC 2010, notes complètes](http://www.worch.com/files/gdc/What_Happened_Here_Web_Notes.pdf). Lues en entier.
- *Dit* : le joueur relie des indices et conclut lui-même. Penser la suite des événements avant de poser les objets ; un seul objet déplacé change la scène. Toute scène doit renvoyer au sujet du jeu. Danger : montrer des gestes que le joueur ne peut pas faire. Et garder les traces du joueur, en le faisant repasser au même endroit.
- *Limites* : exemples de jeux à la première personne, lents.
- *Ici* : chaque scène muette tient en trois objets lisibles à 40 km/h, avec un quatrième pour qui descend. Les traces de pneus, caisses et câbles laissés au relais doivent encore y être au retour.

## Alterner voiture et pied, et finir sans corvée

**21. Pacific Drive**, [Alex Dracott, 2022](https://gamedeveloper.com/design/the-secret-sauce-of-pacific-drive-s-spooky-vibes-maintaining-your-car), et [Seth Rosen, 2024](https://www.gamedeveloper.com/design/did-you-know-the-car-in-pacific-drive-has-a-soul-).
- *Dit* : la voiture est traitée comme un personnage, avec des manies tirées de vraies anecdotes. L’atelier rapide par menu était « trop efficace » ; tourner autour de la voiture avec un outil attache davantage. Mais on ne gêne jamais le départ.
- *Limites* : vue subjective, jeu de survie.
- *Ici* : au garage, les pièces se posent en faisant le tour du Raptor. Au treuil, le crochet se porte à la main sur la charge : c’est ce qui fait descendre.

**22. Missions de vingt grands jeux**, [Xu, Zhang, Yang et Verbrugge, 2026](https://arxiv.org/html/2603.18398v1). Introduction et annexes lues, milieu en résumé.
- *Dit* : environ 2 200 missions décrites selon six dimensions (combat, exploration, récit, émotion, réflexion, singularité). D’après le résumé, on se lasse quand une même dimension reste au même niveau ou qu’une forme se répète.
- *Limites* : missions tirées de solutions en ligne par un modèle de langage ; prépublication.
- *Ici* : **outil simple** : noter chaque situation sur ces six axes et refuser deux voisines de même profil.

**23. Les 900 noix korogu**, [Hidemaro Fujibayashi, entretien IGN repris par GoNintendo, 2017](https://www.gonintendo.com/stories/298846-nintendo-on-maintaining-zelda-botw-s-freedom-for-future-zelda-ti).
- *Dit* : la récompense pour les avoir toutes est volontairement une blague.
- *Limites* : extrait ; il ne dit pas combien ils pensaient qu’on en trouverait.
- *Ici* : le 100 % ne débloque jamais rien d’utile. Les cagettes de Mireille peuvent porter ce gag : le compte ne tombe jamais juste.

## Grappin, treuil, corde, caméra

**24. Cordes.** [Jamie Fristrom, le balancement de Spider-Man 2, 2013](https://code.tutsplus.com/swinging-physics-for-player-movement-as-seen-in-spider-man-2-and-energy-hook--gamedev-8782t) ; [Müller et al., Cable Joints, 2018](https://matthias-research.github.io/pages/publications/cableJoints.pdf) ; [guide JavaScript de Rapier](https://rapier.rs/docs/user_guides/javascript/joints) ; [RopeJoint en Rust](https://docs.rs/rapier3d/latest/rapier3d/dynamics/struct.RopeJoint.html) ; [un cas d’échec sur le forum three.js, 2025](https://discourse.threejs.org/t/need-help-with-rope-feature-in-react-three-fiber-rapier/87382).
- *Dit* : Fristrom traite la corde comme une sphère invisible : on avance, on ramène sur la sphère, puis on recalcule la vitesse. Corde raccourcie peu à peu pour ne pas racler le sol, correction limitée pour éviter les à-coups, direction laissée au joueur en l’air. Müller remplace les maillons par une distance maximale entre objets : le rapport de masses ne gêne plus, et un tambour n’est qu’une longueur enroulée. Le forum décrit l’échec habituel des chaînes de corps.
- *Limites* : la corde de Müller est supposée droite entre deux appuis ; la version Rust documentée (0.36) sait changer de longueur, la nôtre non.
- *Ici* : **décision** : projection à la Fristrom pour Pete, dont le corps est piloté par le code ; une seule articulation recréée pour le treuil ; dessin de la corde indépendant.

Mesures faites cette nuit, Rapier 0.21 du dépôt, 60 pas par seconde, réglages par défaut :

| Essai | Résultat |
|---|---|
| 1 500 kg pendus à 10 m, une articulation `rope` | 10,00 m |
| Même charge, 10, 20 ou 40 maillons de 0,5 kg | étirement jusqu’à 19, 29 et 50 m |
| Treuil 1,5 m/s pendant 8 s, articulation recréée à chaque pas, 300, 1 500 et 6 000 kg | corde jamais dépassée ; le tracteur de 2 500 kg, sans frein, est tiré de 1,3, 4,5 et 8,5 m |
| Balancement de 10 m sans moteur, hauteur gardée après 15 s | articulation : 98 % ; projection simple de la position et de la vitesse : 87 % |

La projection perd de l’élan : à 60 pas par seconde, prévoir une petite poussée dans le sens du mouvement. Non mesuré : corde qui s’enroule sur un angle, charge accrochée à une voiture en virage.

**25. Cinquante erreurs de caméra**, [conférence de John Nesky, GDC 2014, résumée par Matellion](https://matellion.blogspot.com/2016/08/50-common-game-camera-mistakes-and-how.html). Résumé d’un tiers, conférence non vue.
- *Dit* : sonder les côtés avant que l’obstacle ne coupe la vue ; si le joueur tourne la caméra, il gagne ; ignorer les poteaux fins ; une colline n’est pas un mur, on monte ; caméra qui avance si quelque chose passe derrière ; hauteur, distance et angle liés entre eux.
- *Limites* : pensé pour Journey, sans combat ni voiture.
- *Ici* : aux Balcons, marquer câbles, rambardes et lampadaires comme invisibles pour la caméra. `src/player/camera.ts` ignore déjà les objets de moins de 400 kg : vérifier que les poteaux fixes le sont aussi.

## Dix règles

1. **Mesurer en secondes.** Rien de nouveau à voir pendant plus de 30 s : c’est un choix, donc écrit quelque part.
2. **Grouper, puis laisser du vide.** Des grappes de trois à cinq lieux ; le silence entre elles est un contenu.
3. **Trois appels, trois directions.** À chaque sortie de ville et chaque sommet.
4. **Figer les corps avant les murs.** Pete mesure 1,34 m, saute 1,35 m, court à 4,2 m/s, sprinte à 7, plane 100 m pour 18. Tout se bâtit là-dessus.
5. **Deux largeurs, jamais entre les deux.** Le Raptor passe et fait demi-tour, ou il ne rentre pas.
6. **Les axes et les vues à la main, le remplissage par le code.** Et un contrôle automatique que tout reste accessible.
7. **Une distance par corde.** La physique ne voit qu’une longueur ; l’œil voit la courbe.
8. **Une remise en eau change un trajet.** Sinon elle ne compte pas.
9. **Le lieu garde les traces du joueur, puis se passe de lui.**
10. **Rien n’est obligatoire pour finir, rien d’utile n’attend au bout du 100 %.**

## Pas lu

Refus ou contenu absent : GamesBeat (Just Cause 4), Epic (RoadCraft), GamesRadar (Jak 3), PC Gamer (corvée des icônes, Pacific Drive). Les conférences d’Insomniac sur Manhattan (GDC 2019) n’ont été vues que par des résumés sans contenu : elles n’appuient rien ici. Pour Jak 3, aucune source de première main trouvée sur l’alternance conduite et plateforme : cette question reste à éprouver en jouant.
