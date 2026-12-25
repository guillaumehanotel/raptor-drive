# Le revolver de Prickly Pete : plan et suivi

Pete reçoit le revolver que tenait déjà sa main dans le modèle d’origine. Un seul bouton : il dégaine, tire, enchaîne, recharge et
range tout seul, et choisit qui viser. Trois priorités, dans cet ordre : le geste de la main gauche sur le chien (*fanning* : la
main droite garde la détente enfoncée, la gauche arme le chien d’un revers à chaque coup), le choix de la cible, la sensation du tir.

**Légende** : `[x]` = fait, et vérifié en jeu par une machine ou sur une image ; `[~]` = fait en partie, la raison est à côté ;
`[ ]` = pas fait. Ce qu’aucune machine ne peut dire (le plaisir, l’oreille, un vrai téléphone) est à la fin.

## Architecture retenue

L’arme a son propre état, sans lien avec les jambes : Pete tire en marchant, en courant, en sautant. Il n’y a pas d’état « court en
tirant ».

| Fichier de `src/player/combat/` | Rôle |
|---|---|
| `revolver.ts` | Les règles, et rien d’autre : `holstered`, `drawing`, `ready`, `firing`, `fanning`, `reloading`, `holstering`, six cartouches, une cadence. Aucune image, aucun son : testé sans navigateur. Toutes les durées sont dans `GUN` |
| `targeting.ts` | Qui viser, et ce que la balle rencontre. Toutes les distances et les poids sont dans `SIGHT` |
| `combat.ts` | L’ensemble : le bouton, la cible, le tir, ce qu’il fait, ce qu’on entend, la façon de ranger |
| `gun-animation.ts` | Les deux bras, le buste et la tête, posés par-dessus la marche. La courbe de la main gauche est dans `FAN` |
| `weapon-model.ts` | Le modèle : l’arme, le poing fermé, l’étui, la ceinture, les points d’attache |
| `gun-effects.ts` | Flamme, trait, fumée, douilles, impacts |
| `combat-hud.ts` | Le barillet, les deux chevrons, « Six sur six » |

- **Un tir se décide une seule fois, dans un pas de la physique** (60 par seconde), et se montre à l’image suivante, depuis le canon
  tel qu’il est dessiné. Un écran lent ne perd donc aucun coup : six tirs en 0,97 s à 20 comme à 120 images par seconde. Aucun
  `setTimeout`.
- **La main gauche connaît le prochain tir d’avance** (`next`) : elle part avant lui, touche le chien au moment du coup, dépasse et
  revient. C’est le tir qui commande la main, pas l’inverse.
- **Le choix de la cible** pose les questions bon marché d’abord (distance, angle, menace), puis cherche une ligne de vue pour les
  trois meilleures au plus, dix fois par seconde. Une cible gardée a un avantage, sinon l’arme hésiterait entre deux voisins.
- **La caméra ne tourne pas vers l’ennemi** quand le joueur bouge ou regarde ailleurs. Elle passe seulement au-dessus de l’épaule
  droite, sinon le corps de Pete cacherait son arme, et dérive lentement vers la cible quand il est à l’arrêt.
- **Le modèle** : `tools/build-pete-revolver.mjs` découpe l’arme et le poing dans le Pete d’origine et fabrique l’étui et la ceinture
  dans le même cuir. L’arme change de parent (hanche, puis main) pendant le dégainé.
- **Rien n’est créé pendant un tir** : deux objets fixes pour la flamme et le trait, la réserve de particules du jeu, pas de lampe
  (la lueur sur Pete est un réglage de sa matière), pas de second monde physique.

## Lots

### LOT 0 — Architecture du système de combat

- [x] Examiner la machine à états de Hero.
- [x] Examiner la boucle à pas physique fixe.
- [x] Examiner le calcul des poses de l'Animator.
- [x] Examiner la hiérarchie des os de Figure.
- [x] Examiner la gestion des directions de déplacement.
- [x] Examiner le fonctionnement des commandes.
- [x] Examiner le fonctionnement des zombies et Uruk-hai.
- [x] Examiner les mécanismes de recyclage des ennemis.
- [x] Examiner les ragdolls existants.
- [x] Examiner le système de comptage des victimes.
- [x] Examiner les effets sonores et visuels réutilisables.
- [x] Identifier les budgets de performance.
- [x] Définir les interfaces nécessaires.
- [x] Documenter l'architecture retenue.

### LOT 1 — Récupération du revolver original

#### Extraction

- [x] Charger et examiner le GLB original.
- [x] Inventorier ses meshes, primitives et matériaux.
- [x] Identifier les composantes géométriques du revolver.
- [x] Identifier la main droite originale tenant le revolver.
- [x] Identifier les éventuels accessoires associés.
- [x] Examiner la possibilité de récupérer un étui existant.
- [x] Séparer les éléments nécessaires du reste du modèle.
- [x] Préserver les UV.
- [x] Préserver les textures.
- [x] Préserver les matériaux.
- [x] Respecter les proportions originales.
- [x] Corriger l'orientation et l'échelle.
- [x] Vérifier le résultat sous plusieurs angles.

#### Pipeline

- [x] Créer un pipeline reproductible d'extraction.
- [x] Adapter build-pete-walking.mjs ou créer build-pete-revolver.mjs.
- [x] Produire un modèle optimisé pour le navigateur.
- [x] Mutualiser les textures existantes lorsque possible.
- [x] Éviter les matériaux dupliqués inutilement.
- [x] Documenter les étapes de reconstruction.
- [x] Conserver les crédits et la licence.

#### Points d'attache

- [x] Définir les points d'attache.
- [x] Vérifier leur position visuellement.
- [x] Attacher l'arme à hand_R.
- [x] Vérifier l'orientation de l'arme.
- [x] Vérifier son alignement avec le bras droit.
- [x] Vérifier la fermeture de la main sur la poignée.

### LOT 2 — Étui et port du revolver

- [x] Examiner la ceinture ou les vêtements existants.
- [x] Créer un étui stylisé si nécessaire.
- [x] Adapter sa couleur et son matériau au modèle de Pete.
- [x] Positionner l'étui à la hanche droite.
- [x] Attacher l'étui à la hiérarchie corporelle appropriée.
- [x] Faire dépasser visiblement la poignée du revolver.
- [x] Vérifier le rendu de face.
- [x] Vérifier le rendu de dos.
- [x] Vérifier le rendu de profil.
- [x] Vérifier les intersections avec le poncho.
- [x] Vérifier les intersections avec les jambes.
- [x] Vérifier la marche.
- [x] Vérifier le sprint.
- [x] Vérifier les sauts.
- [x] Vérifier la transformation en boule.
- [x] Vérifier la transformation en cactus enraciné.
- [x] Vérifier le déploiement du poncho.

### LOT 3 — Animation de dégainé rapide

#### Implémentation

- [x] Créer une courbe d'animation de dégainé.
- [x] Définir les poses intermédiaires.
- [x] Utiliser des interpolations travaillées.
- [x] Synchroniser le transfert de l'arme.
- [x] Synchroniser le changement de gant.
- [x] Synchroniser le premier tir.
- [x] Orienter progressivement le buste.
- [x] Ajouter une légère réaction du chapeau.
- [x] Ajouter une légère réaction du poncho.
- [x] Conserver l'animation des jambes.
- [x] Permettre le dégainé en courant.
- [x] Permettre le dégainé pendant un saut classique.
- [x] Accepter une pression très courte sur le bouton.
- [x] Mémoriser l'intention de tir pendant le dégainé.

### LOT 4 — Animation signature de Fanning

#### Main droite

- [x] Maintenir le revolver près de la hanche droite.
- [x] Garder le coude légèrement fléchi.
- [x] Orienter le bras selon la cible.
- [x] Permettre une correction verticale.
- [x] Ajouter une impulsion de recul à chaque coup.
- [x] Ajouter un retour rapide vers la pose de tir.
- [x] Éviter les rotations impossibles du poignet.

#### Main gauche

- [x] Définir une trajectoire crédible.
- [x] Définir une pose de préparation.
- [x] Définir une pose de contact.
- [x] Définir une pose de dépassement.
- [x] Définir une pose de récupération.
- [x] Synchroniser précisément la pose de contact et le départ du coup.
- [x] Vérifier la proximité réelle entre la main et le revolver.
- [x] Empêcher la main de traverser le ventre.
- [x] Empêcher la main de traverser le revolver de manière excessive.
- [x] Empêcher le coude de se retourner.
- [x] Adapter le geste à la morphologie particulière de Pete.

#### Animation secondaire

- [x] Légère réaction du sombrero.
- [x] Petit mouvement de moustache.
- [x] Impulsion du poncho.
- [x] Flexion discrète des jambes lorsque Pete est immobile.
- [x] Légère inclinaison du corps.
- [x] Retour progressif en pose normale.

### LOT 5 — Visée automatique intelligente

#### Cibles valides

- [x] Zombies vivants.
- [x] Différentes variantes de zombies.
- [x] Uruk-hai vivants.
- [x] Ennemis générés par les événements lorsqu'ils représentent réellement des acteurs attaquables.
- [x] Exclure les cadavres.
- [x] Exclure les acteurs en cours de recyclage.
- [x] Exclure les silhouettes purement décoratives.
- [x] Exclure les animaux.
- [x] Exclure les personnages amicaux.
- [x] Exclure les véhicules ordinaires.

#### Ligne de vue

- [x] Vérifier la distance.
- [x] Vérifier l'angle.
- [x] Vérifier la présence d'obstacles.
- [x] Vérifier le relief.
- [x] Vérifier les bâtiments.
- [x] Vérifier les véhicules.
- [x] Vérifier les caisses solides.
- [x] Exclure les colliders de Pete.
- [x] Ignorer les capteurs sans volume solide.
- [x] Gérer les ragdolls selon les règles de collision du projet.

#### Orientation

- [x] Orienter le buste vers la cible.
- [x] Orienter la tête vers la cible.
- [x] Orienter le bras droit.
- [x] Orienter visuellement le revolver.
- [x] Préserver la direction de déplacement.
- [x] Autoriser Pete à courir latéralement.
- [x] Autoriser Pete à reculer tout en tirant.
- [x] Pivoter le corps lorsque la cible dépasse les limites naturelles.
- [x] Ne pas faire pivoter brutalement la caméra du joueur.

#### Changement automatique de cible

- [x] Invalider immédiatement la cible.
- [x] Rechercher la cible suivante.
- [x] Préférer une transition angulaire naturelle.
- [x] Anticiper la rotation pendant la récupération du recul.
- [x] Préparer la cible du tir suivant.
- [x] Réévaluer sa validité au moment du coup.

#### Absence de cible

- [x] Autoriser le tir libre dans la direction générale de la caméra.
- [x] Produire les effets de tir habituels.
- [x] Détecter un éventuel impact sur le décor.
- [x] Permettre de tirer sur les objets physiques compatibles.
- [x] Ne pas forcer la caméra vers une cible lointaine.
- [x] Ne pas tirer automatiquement sans action du joueur.

### LOT 6 — Système de tir et dégâts

#### Tir

- [x] Calculer l'origine logique du tir.
- [x] Calculer une direction cohérente avec l'animation.
- [x] Résoudre les obstacles.
- [x] Résoudre l'impact sur les ennemis.
- [x] Résoudre l'impact sur le terrain.
- [x] Résoudre l'impact sur les objets physiques compatibles.
- [x] Produire un événement de tir complet.
- [x] Garantir un seul impact de dégâts par coup dans la version initiale.

#### Dégâts arcade

- [x] Ajouter une gestion légère des points de résistance si nécessaire. *(réglable par espèce avec `hits` dans `src/breeds.ts` ; une balle pour tous depuis le 25/12/2026)*
- [x] Réinitialiser correctement les points lors du recyclage.
- [x] Jouer une réaction aux dégâts non mortels.
- [x] Permettre une interruption visuelle de l'attaque ennemie.
- [x] Déclencher le ragdoll lors de l'élimination.
- [x] Appliquer une impulsion directionnelle stylisée.
- [x] Réutiliser les effets existants adaptés.
- [x] Réutiliser les sons de réaction.
- [x] Mettre à jour le compteur global de victimes.
- [x] Respecter la limite de ragdolls existante.
- [x] Éviter toute double comptabilisation.

#### Interactions physiques

- [x] Impulsion sur les petites caisses.
- [x] Impulsion sur les objets légers compatibles.
- [x] Impact visuel sur les véhicules.
- [x] Impact visuel sur le sable.
- [x] Impact visuel sur les murs.
- [x] Tester les installations de Gilbert.
- [x] Respecter leurs mécanismes de mise en sommeil et de réveil.

### LOT 7 — Barillet, cadence et rechargement

#### Comportement

- [x] Un clic simple produit un seul tir.
- [x] Un maintien déclenche automatiquement le fanning.
- [x] Un relâchement arrête la séquence après le coup engagé.
- [x] Le premier tir n'attend pas de savoir si le clic sera maintenu.
- [x] Les pressions rapides ne contournent pas la cadence maximale.
- [x] Chaque coup consomme exactement une cartouche.
- [x] Le sixième tir déclenche le rechargement automatique.
- [x] Le joueur peut continuer à se déplacer pendant le rechargement.
- [x] Un maintien prolongé reprend le tir après rechargement.
- [x] Un clic bref pendant la fin du rechargement peut être mémorisé.
- [x] Pas de tir supplémentaire après interruption par un menu.
- [x] Pas de duplication de munition après changement d'état.

#### Animation de rechargement

- [x] Pete rapproche son revolver de son torse.
- [x] Il incline légèrement la tête.
- [x] Sa main gauche vient manipuler l'arme.
- [x] Le barillet peut tourner visuellement si le modèle le permet.
- [x] Jouer des sons mécaniques distincts.
- [x] Ajouter éventuellement une rotation élégante de l'arme.
- [x] Revenir rapidement à la pose de tir.
- [x] Synchroniser la disponibilité des munitions avec la fin du geste.

### LOT 8 — Effets visuels et sensations de tir

#### Flash du revolver

- [x] Positionner le flash à l'extrémité réelle du canon.
- [x] Créer une forme de flash stylisée.
- [x] Utiliser une durée très courte.
- [x] Varier légèrement la taille et la rotation.
- [x] Utiliser une couleur chaude jaune-orangée.
- [x] Éclairer brièvement la main et le visage lorsque possible.
- [x] Adapter le rendu à la nuit.
- [x] Éviter un flash blanc envahissant.

#### Fumée

- [x] Petite bouffée de fumée à chaque coup.
- [x] Dissipation progressive.
- [x] Légère influence du vent.
- [x] Fumée résiduelle après six tirs.
- [x] Budget fixe de particules.
- [x] Réutilisation des ressources.

#### Trajectoire visuelle

- [x] Ajouter un trait de balle très bref si cela améliore la lisibilité.
- [x] Ne pas transformer le revolver en arme laser.
- [x] Garantir la cohérence entre le canon et le point d'impact.
- [x] Ne pas afficher un trait traversant un obstacle.

#### Impacts

- [x] Petit nuage de sable.
- [x] Projections sur le sol.
- [x] Étincelles sur le métal.
- [x] Éclats sur les caisses compatibles.
- [x] Poussière sur les murs.
- [x] Réactions des ennemis.
- [x] Réutiliser les effets existants lorsque pertinent.

#### Camera feedback

- [x] Très légère impulsion de caméra au départ du coup.
- [x] Retour rapide et amorti.
- [x] Pas de dérive progressive du cadrage.
- [x] Intensité légèrement différente selon les situations.
- [x] Réduction selon les réglages de confort lorsqu'ils existent.
- [x] Pas de changement brutal de FOV à chaque tir.

### LOT 9 — Sound design

#### Sons à prévoir

- [x] Dégainé avec frottement de cuir.
- [x] Son principal du revolver.
- [x] Plusieurs variantes du son principal.
- [x] Petit bruit mécanique synchronisé au geste de la main gauche.
- [x] Résonance extérieure dans le désert.
- [~] Écho adapté aux environnements lorsque pertinent. *(la même résonance de désert partout, canyon ou plaine)*
- [x] Réaction à un impact métallique.
- [x] Réaction à un impact dans le sable.
- [x] Son distinctif du dernier coup du barillet.
- [x] Sons du rechargement.
- [x] Rotation du revolver.
- [x] Rangement dans l'étui.

#### Qualité sonore

- [x] Éviter la répétition exacte du même échantillon.
- [x] Introduire de légères variations de hauteur et de volume.
- [x] Préserver une attaque sonore franche.
- [x] Éviter la saturation lors des tirs rapides.
- [~] Équilibrer le volume avec les moteurs et la radio. *(réglé d’après les niveaux mesurés, pas à l’oreille)*
- [x] Utiliser le système audio existant.
- [x] Précharger les sons nécessaires avant le premier tir.
- [x] Respecter les paramètres de volume.
- [x] Gérer correctement la suspension du contexte audio.

### LOT 10 — Commandes multiplateformes

#### Clavier et souris

- [x] Distinguer une reprise de capture d'un véritable tir.
- [x] Ne pas tirer accidentellement lors de la fermeture d'un menu.
- [x] Ne pas tirer lors d'un clic sur une interface.
- [x] Préserver la rotation de caméra.
- [x] Préserver le fonctionnement lorsque Pointer Lock est indisponible.
- [x] Gérer pointerup.
- [x] Gérer pointercancel.
- [x] Gérer la perte de focus.
- [x] Gérer la perte du verrouillage du pointeur.
- [x] Préserver les commandes de conduite.

#### Manette

- [x] Gérer la gâchette analogique.
- [x] Définir un seuil de déclenchement.
- [x] Définir une hystérésis de relâchement.
- [x] Éviter les tirs involontaires pendant les transitions.
- [x] Ajouter une vibration brève à chaque tir.
- [x] Ajouter une vibration distincte au dernier tir.
- [x] Ne pas perturber les commandes du menu.

#### Smartphone et tablette

- [x] Ajouter un bouton de tir dédié.
- [x] Le positionner dans la zone naturelle du pouce droit.
- [x] Conserver le bouton de saut accessible.
- [x] Conserver le bouton cactus accessible.
- [x] Ne pas recouvrir les commandes contextuelles.
- [x] Utiliser une icône cohérente avec la DA.
- [x] Permettre le maintien pour enchaîner les tirs.
- [x] Permettre le déplacement simultané.
- [x] Permettre la rotation de caméra avec un autre doigt.
- [x] Gérer correctement les identifiants multitouch.
- [x] Gérer pointercancel.
- [x] Respecter les safe areas.
- [x] Tester sur petit écran.
- [x] Tester en paysage et portrait selon les modes supportés.

#### Aide

- [x] Mettre à jour les commandes intégrées.
- [x] Mettre à jour les indications contextuelles.
- [x] Mettre à jour le README.
- [x] Vérifier les changements de périphérique à chaud.

### LOT 11 — HUD de combat minimaliste

#### Indicateur de barillet

- [x] Afficher le barillet lorsque Pete dégaine.
- [x] Actualiser les six emplacements.
- [x] Animer le rechargement.
- [x] Masquer progressivement après le rangement.
- [x] Adapter le positionnement au smartphone.
- [x] Respecter la typographie et les couleurs du HUD actuel.
- [x] Vérifier la lisibilité de jour et de nuit.

#### Cible automatique

- [x] Afficher un repère discret.
- [x] Utiliser éventuellement deux petits chevrons ou un losange fin.
- [x] Ne pas masquer le personnage ciblé.
- [x] Ne pas afficher les ennemis à travers les murs.
- [x] Atténuer le repère avec la distance.
- [x] Retirer immédiatement le repère d'une cible éliminée.
- [x] Animer légèrement le changement de cible.

#### Retour d'impact

- [x] Confirmation visuelle brève d'un impact.
- [x] Confirmation distincte d'une élimination si nécessaire.
- [x] Mise à jour du compteur existant.
- [x] Éviter la surcharge visuelle pendant les rafales.

### LOT 12 — Intégration avec les capacités de Pete

#### Matrice de comportement

- [x] Ranger ou neutraliser l'arme lors de la transformation en boule.
- [x] Ranger l'arme lors de l'enracinement.
- [x] Ranger l'arme lors de l'ouverture du poncho.
- [x] Neutraliser le tir lors de l'entrée en véhicule.
- [x] Empêcher le tir pendant une transition.
- [x] Empêcher le tir pendant la carte.
- [x] Empêcher le tir pendant l'aide.
- [x] Empêcher le tir pendant le menu.
- [x] Réinitialiser correctement lors d'un changement de désert.
- [x] Réinitialiser correctement lors d'un changement de véhicule.
- [x] Gérer les interruptions de rechargement.
- [x] Préserver le nombre de cartouches lors d'une simple transition.
- [x] Empêcher le transfert d'une gâchette maintenue entre deux modes.
- [x] Gérer les changements de périphérique.

#### Locomotion pendant le combat

- [x] Maintenir la direction de déplacement demandée par le joueur.
- [x] Orienter le buste vers l'ennemi.
- [x] Permettre le déplacement latéral.
- [x] Permettre le déplacement en arrière.
- [x] Adapter les animations de marche latérale.
- [x] Adapter les animations de recul.
- [x] Éviter que Pete glisse avec les jambes orientées à l'opposé.
- [x] Revenir naturellement à la locomotion standard après le combat.

### LOT 13 — Personnalité et animations de pistolero

#### Rangement stylisé

- [x] Pete relâche sa posture de combat.
- [x] Il fait tourner brièvement son revolver autour de son doigt.
- [x] Il l'accompagne vers son étui.
- [x] Il le range avec précision.
- [x] Il reprend sa pose habituelle.

#### Animations spécifiques rares

- [x] Pete souffle sur la fumée du canon après un combat.
- [x] Pete réajuste son sombrero.
- [x] Pete regarde son revolver après un tir particulièrement réussi.
- [x] Pete réalise une rotation supplémentaire de son arme.
- [x] Pete inspecte brièvement son barillet après un combat.

#### Six coups, six victimes

- [x] Suivre les six tirs du barillet.
- [x] Identifier les six éliminations distinctes.
- [x] Vérifier qu'aucun coup n'a été manqué.
- [x] Déclencher une animation spéciale de fin de séquence.
- [x] Ajouter un accent sonore subtil.
- [x] Afficher brièvement une mention discrète si cela fonctionne avec la direction artistique.

### LOT 14 — Tests, validation visuelle et performances

#### Tests fonctionnels

- [x] Tir simple depuis l'étui.
- [x] Tir simple depuis la pose prête.
- [x] Pression très courte entre deux images.
- [x] Maintien du bouton.
- [x] Rafale complète de six coups.
- [x] Rechargement automatique.
- [x] Deux barillets consécutifs.
- [x] Relâchement pendant le rechargement.
- [x] Interruption par une entrée en véhicule.
- [x] Interruption par le menu.
- [x] Interruption par une transformation en boule.
- [x] Interruption par le planeur.
- [x] Absence de cible.
- [x] Cible derrière un mur.
- [x] Cible derrière un véhicule.
- [x] Cible derrière une dune.
- [x] Cible en mouvement.
- [x] Cible recyclée entre deux tirs.
- [x] Six ennemis alignés.
- [x] Six ennemis disposés en éventail.
- [x] Ennemi arrivant derrière Pete.
- [x] Horde de zombies.
- [x] Groupe d'Uruk-hai.
- [x] Élimination simultanée par un véhicule et le revolver.
- [x] Interactions avec les caisses de Gilbert.
- [x] Zombies désactivés.
- [x] Changement de monde.
- [x] Retour au volant.
- [x] Manette.
- [~] Smartphone. *(cinq tailles d’écran avec de vrais événements tactiles, mais aucun vrai téléphone)*

#### Contrôle visuel obligatoire

- [x] Revolver dans l'étui.
- [x] Main droite saisissant le revolver.
- [x] Dégainé.
- [x] Pose de tir.
- [x] Préparation de la main gauche.
- [x] Contact de la main gauche.
- [x] Flash de départ du coup.
- [x] Recul.
- [x] Retour de la main gauche.
- [x] Changement de cible.
- [x] Rechargement.
- [x] Rotation du revolver.
- [x] Rangement.
- [x] Tir en courant.
- [x] Tir en sautant.
- [x] Tir de nuit.
- [x] HUD mobile.

#### Performances

- [x] Mesurer les performances avant modification.
- [x] Mesurer les performances au volant.
- [x] Mesurer les performances à pied avec arme rangée.
- [x] Mesurer les performances avec arme dégainée.
- [x] Mesurer les performances pendant une rafale.
- [x] Mesurer les performances face à une horde complète.
- [x] Mesurer le coût de sélection des cibles.
- [x] Mesurer les raycasts supplémentaires.
- [x] Mesurer le coût des animations de bras.
- [x] Mesurer les draw calls supplémentaires.
- [x] Vérifier la stabilité mémoire après 1 000 tirs.
- [x] Vérifier la libération des ressources.
- [x] Vérifier l'absence de fuite de ragdolls.
- [x] Vérifier l'absence d'accumulation de particules.

#### Régressions

- [x] npm run build
- [x] Tests existants de Pete à pied.
- [x] Tests de changements de véhicules.
- [x] Tests des commandes tactiles.
- [x] Tests de conduite.
- [x] Tests des zombies et collisions concernés.
- [x] Tests des événements concernés.
- [x] Mise à jour du README.
- [x] Mise à jour des crédits.
- [x] Mise à jour de docs/plan-pete-revolver.md.

## Vérifié, et pas vérifié

### Par une machine, dans le vrai jeu

| Outil | Ce qu’il joue |
|---|---|
| `tools/test-revolver.mjs` | Les règles seules, sans navigateur : 14 situations (cadence, mémoire d’un appui, interruptions, cartouches) |
| `tools/check-revolver.mjs` | 27 situations de combat : étui, rafale à 20, 30, 60 et 120 images par seconde, recharge, menu, boule, planeur, volant, mur, dune, véhicule, cible qui bouge, cible remplacée entre deux tirs, six ennemis en ligne et en éventail, attaque dans le dos, horde de 24, Uruk-hai, caisses, Gilbert, manette, souris, changement de désert, tronc d’arbre, gâchette gardée enfoncée derrière un menu, l’aide, la carte ou un vol |
| `tools/check-revolver-animation.mjs` | La paume à 4 à 7,5 cm du chien sur l’image du tir, moins de 1 cm au plus près juste avant ; planches 1 à 12 regardées une par une |
| `tools/check-revolver-touch.mjs` | Tir, marche et caméra avec trois doigts, sur sept tailles d’écran de 667 × 300 à 1024 × 768, debout et couché |
| `tools/check-revolver-perf.mjs` | Le coût, voir plus bas |

Régressions repassées : `check-foot` (21 parties, 18 véhicules), `check-foot-touch`, `check-touch`, `check-help`, `check-gamepad`, `check-garage`,
`check-carousel`, `check-switch`, `check-map`, `check-travel`, `check-loading`, `check-departure`, `check-events`, `check-drive` (six mondes),
tous les `test-*.mjs`, `npm run build`.

Échouaient déjà avant le revolver, de la même façon : `check-zombies` et `check-uruks` (séparation du corps d’environ 9 m, dessin par lots),
l’événement `storm-walkers` (jamais trouvé), et deux parties de `check-foot` selon l’ordre où on les
enchaîne (`out` après `sand`, `zombie` après `walls`).

### Ce que ça coûte, sur la tour

JavaScript d’une image, 1280 × 720, `check-revolver-perf.mjs`, le 25/12/2026. « 99 % » : 99 images sur 100 sont sous cette valeur.

| Situation | Avant : médiane / 99 % / dessins | Avec le revolver |
|---|---|---|
| À pied, à l’arrêt, arme rangée | 2,9 / 4,1 ms / 224 | 3,0 / 4,2 ms / 232 |
| À pied, en courant | 2,4 / 3,7 ms / 94 | 2,6 / 3,6 ms / 102 |
| Au volant | 3,3 / 4,8 ms / 265 | 3,5 / 5,1 ms / 266 |
| Arme sortie, personne | | 3,1 / 4,6 ms / 227 |
| Tir continu, personne | | 3,2 / 4,3 ms / 224 |
| 24 zombies, arme rangée | | 3,1 / 8,2 ms / 110 |
| 24 zombies renouvelés sans fin, tir continu | | **6,0 / 8,8 ms / 247** |

- Un dixième de milliseconde d’écart entre deux passages est du bruit : rien ne montre un coût au volant, où l’arme ne calcule rien.
- **La horde en tir continu dépasse le budget de 4 ms.** Ce n’est pas le revolver (0,14 ms par image, bras, visée et effets compris) mais ce
  qu’il provoque : jusqu’à douze corps qui tombent en même temps, dessinés un par un, et leur physique. Pour alléger : baisser `MAX_BODIES`
  dans `src/zombies.ts`.
- Choisir une cible parmi 22 : 5,4 µs ; 0,23 rayon par image en tirant. Arme rangée : 1,5 µs et aucun rayon.
- Huit dessins de plus à pied : l’arme, l’étui et la ceinture, ombres comprises.
- De 200 à 1 000 tirs : autant de corps physiques, de collisions et de shaders, aucun cadavre de trop, 2 à 4 Mo de mémoire en plus. Les
  quelques géométries en plus viennent du désert, qui continue de vivre pendant la mesure.

### Ce que personne n’a vérifié

- **Le portable (Intel UHD 620)** : aucune mesure. La tour est trois à cinq fois plus rapide ; une horde complète en tir continu est le cas à
  essayer en premier.
- **L’oreille** : les niveaux sont calculés et les sons partent au bon moment, mais personne n’a écouté le mélange avec la radio et un moteur.
- **Un vrai téléphone et une vraie manette** : tout est passé par des événements simulés, vibrations comprises.
- **Le plaisir** : cadence, force des balles et générosité de la visée sont des choix à éprouver. Tout est dans `GUN`, `SIGHT` et `BLOW`.

### Trouvé par une relecture critique, et corrigé

- Un bouton de tir gardé enfoncé derrière la carte, l’aide ou le menu faisait dégainer Pete à la fermeture. `Combat.control` attend maintenant
  d’avoir vu le vrai bouton remonter.
- Même chose après un vol sous le poncho terminé en roulade. Seule une chute subie garde le droit de tirer sans relâcher.
- Les troncs laissaient passer les balles : les arbres n’ont pas de corps physique, `Props.trunk` répond pour eux jusqu’à 24 m.
- Un navigateur qui refuse la capture de la souris sans le dire par une promesse empêchait tout tir au clic.

## Corrigé en passant, et déjà publié avant le revolver

- Le bras droit de Pete n’avait pas de coude et son gant se détachait (poids des os calculés du mauvais côté).
- Un appui très court sur le bouton porte, au doigt, pouvait être perdu.
- Pete, renversé, roulait une dizaine de secondes sans rien pouvoir faire, puis sa propre boule le percutait quand il se relevait. Le bouton
  de tir le relève maintenant.
- Debout ou couché sur un petit téléphone, « Monter dans… » passait sous un bouton.

## Limites connues

- Une balle s’arrête au premier obstacle : elle ne traverse pas un ennemi, et une vitre l’arrête comme de la tôle.
- L’arme ne tire ni en boule, ni sous le poncho, ni enraciné, ni au volant : elle revient à la hanche avec ses cartouches.
- La résonance des tirs est la même partout.
- Gilbert : une balle fait bouger la pièce touchée, celles qui la touchent et celles qui reposent dessus. Une grosse pile ne s’écroule donc pas
  d’un coup, c’est voulu.
