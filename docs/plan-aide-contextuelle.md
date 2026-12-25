# Aide contextuelle : plan et suivi

Le gros bouton « Comment jouer ? » laisse la place à une petite liste, en bas à gauche : les commandes utiles **ici et maintenant**,
jamais les évidentes (avancer, tourner, regarder), puis `H` « Toutes les commandes ».

**Légende** : `[x]` = fait et vérifié (règle testée, ou capture regardée) ; `[ ]` = pas fait, ou pas vérifié.

## Audit : ce que le jeu permet vraiment

| Commande | Quand elle répond | Geste |
|---|---|---|
| `X` Descendre | Moins de 2,2 m/s, roues au sol. Jusqu'à 9 m/s, un appui fait freiner puis descendre | Appui (manette : maintien de 0,35 s, car un appui bref sur Y replace le véhicule) |
| `X` S'éjecter | Au-delà de 2,2 m/s, ou en l'air | Maintien de 0,4 s (`EJECT.hold`) |
| `R` Redresser | Sur le toit, ou bloqué. Le plus souvent le véhicule se redresse seul avant | Appui |
| `E` Radio, choisir la radio | S'il y a des stations | Appui, ou maintien de 0,2 s |
| `Espace` Déployer le poncho | En l'air, à plus de 1,2 m du sol | Appui |
| `Ctrl` Prendre racine | Immobile, sol meuble et à peu près plat | Appui |
| `Ctrl` Se mettre en boule | Le reste du temps, en l'air compris | Appui |
| `Ctrl` Rebondir | Appui dans les 0,25 s avant l'impact, si la chute dépasse 4,5 m/s | Appui |
| `G` Siffler | Toujours, mais le véhicule ne vient que de plus de 26 m s'il est hors de vue, ou de plus de 78 m | Appui |

## Architecture

| Fichier | Rôle |
|---|---|
| `src/help-actions.ts` | Le seul endroit où une action est associée à ses touches. L'écran `H` et la liste le lisent tous les deux |
| `src/control-hints.ts` | Les règles : situation, priorités, stabilité, atténuation, ce qui est déjà connu. Ni DOM ni Three.js : testable seul |
| `src/hint-list.ts` | Le dessin. N'écrit dans la page que ce qui change |
| `src/player/player.ts` (`inform`) | Les faits, calculés avec les mêmes conditions que les touches elles-mêmes |
| `src/player/prompt.ts` | La ligne près de Pete |

**Une action n'est écrite qu'à un endroit à la fois**, par ordre de priorité :

1. L'aide complète, la carte et le menu cachent tout le reste.
2. Le tutoriel de la première partie : pas de liste tant qu'une leçon est en cours (40 s au plus).
3. Le bandeau « Replacer le véhicule », 6 s, puis la liste prend le relais avec `R`.
4. Près de Pete, ce qui n'attend pas : « Monter dans… » pendant 4 s, le poncho les deux premières fois, le rebond tant qu'il n'a
   jamais été fait, le sifflet quand le véhicule est à plus de 60 m (deux fois).
5. La liste, pour tout ce qui n'est pas déjà écrit ailleurs.

**Stabilité** : on passe en « conduite » au-dessus de 6 m/s et on n'en sort qu'en dessous de 3 ; un ennemi compte après 0,15 s et
s'oublie après 2,5 s ; la portière a 35 cm de marge. L'urgent (poncho, rebond, tir) n'attend jamais. Les lignes qui vont et viennent
sont en haut : le reste ne bouge pas.

**Ennemis** : la menace vient de la valeur déjà calculée pour le revolver, relue quatre fois par seconde. Aucun rayon de plus.

## Lots

### 1. Audit
- [x] Commandes, conditions, durées, périphériques et risques de doublons relevés (tableau ci-dessus)

### 2. Architecture
- [x] Système de suggestions, types, priorités, conditions
- [x] Touches partagées avec l'aide complète
- [x] Quatre lignes au plus, `H` toujours en dernier, ordre stable
- [x] Hystérésis et temporisations, urgences immédiates
- [x] Pas d'écriture dans la page quand rien ne change

### 3. Direction artistique
- [x] 24 px des bords, touches ivoire et graphite, libellés alignés, colonne élargie pour « Espace »
- [x] Souris dessinée pour le clic gauche
- [x] Lisible sur le sable à midi, la nuit, à l'aube et dans la tempête, sur un dégradé localisé
- [x] Ligne `H` secondaire, cliquable sur toute sa largeur

### 4. Suggestions
- [x] À l'arrêt, en conduite, véhicule coincé sur le toit
- [x] À pied, immobile sur le sable, près du véhicule, face aux ennemis
- [x] En chute, sous le poncho, avant l'impact, en boule, enraciné

### 5. Appuis et maintiens
- [x] Touche orange et enfoncée, appuis très courts compris (0,14 s au moins)
- [x] Remplissage de bas en haut avec la vraie progression du jeu, remis à zéro si on lâche
- [x] Confirmation au déclenchement
- [x] Seuil, continu et répété distingués

### 6. Transitions
- [x] Fondus de 0,12 à 0,14 s, 4 px de décalage, liste qui grandit vers le haut
- [x] Atténuation après 5 s, sans réveil à chaque pas

### 7. Coordination
- [x] Aucun doublon avec la ligne près de Pete, le bandeau et le tutoriel
- [x] Masquée pendant le menu, la carte et l'aide
- [x] « Maintenir pour s'éjecter » n'apparaît plus que si on a lâché trop tôt

### 8. Périphériques
- [x] Clavier AZERTY et QWERTY (sur QWERTY, `Q` remplace `Ctrl`, qui fermerait l'onglet avec `W`)
- [x] Manette simulée : boutons, maintiens, bascule immédiate et sans va-et-vient
- [x] Téléphone et tablette simulés : liste masquée, boutons intacts, ligne courte pour le poncho et le rebond
- [ ] Vraie manette, vrai téléphone

### 9. Réglage
- [x] « Aide des commandes » : contextuelle, toujours visible, minimaliste ; mémorisé, immédiat
- [x] Anciennes préférences, absentes ou abîmées, acceptées

### 10. Validation
Captures regardées, 1920 × 1080 sauf mention :

- [x] À l'arrêt, à grande vitesse, `X` à mi-progression, éjection
- [x] Chute libre, poncho ouvert, rebond annoncé 0,8 à 0,9 s avant l'instant d'appuyer (trois hauteurs de chute, trois rebonds réussis)
- [x] Marche, immobile sur le sable, boule, enraciné
- [x] Ennemis, combat au revolver
- [x] Près du véhicule, véhicule coincé sur le toit
- [x] Midi sur sable clair, nuit, aube, tempête de sable
- [x] Clavier, manette simulée, téléphone et tablette simulés
- [x] 1366 × 768
- [x] `npm run build`
- [x] Coût sur la tour : 0,02 ms par image en moyenne, 0,2 ms au pire (budget d'une image : 4 ms)
- [ ] Coût sur le portable

Corrigé en regardant les captures : libellés urgents d'abord orange, illisibles sur le sable (c'est maintenant la touche qui est cerclée) ;
liste atténuée trop pâle sur la ligne blanche de la route ; onglet « À pied » de l'aide qui débordait de l'écran avec le rebond.

## Écran « Comment jouer ? »

- [x] « S'éjecter » dans l'onglet Conduire, juste après « Descendre du véhicule »
- [x] « Rebondir à l'impact » sorti des commandes avancées, à côté de « Se mettre en boule »
- [x] « Accélérer davantage » devient « Boost »
