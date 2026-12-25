# Pete à pied : plan et suivi

Première phase du passage au jeu d'aventure : Prickly Pete descend du véhicule, se promène dans le désert, y remonte.
La conduite reste au centre du jeu.

**Légende** : `[x]` = écrit et compilé ; `[ ]` = pas fait. Une case cochée ne veut **pas** dire « vérifié en jeu » :
la consigne était d'enchaîner les lots sans campagne de tests. Ce qui reste à éprouver est listé à la fin.

## Architecture retenue

Quatre choses à ne pas confondre :

| Quoi | Où | Rôle |
|---|---|---|
| Le joueur | `src/player/player.ts` (`Hero`) | Sait dans quel état on est, et où. Le reste du jeu lui demande une position, sans savoir s'il conduit ou s'il marche |
| Le personnage à pied | `src/player/character.ts` | Un corps physique : une capsule dans le monde Rapier existant |
| Le véhicule | `src/vehicle.ts`, inchangé | Moteur, pneus, suspension, traces : tout ce qui est automobile continue de le lire directement |
| Le dessin | `src/player/figure.ts`, `animation.ts` | Pete debout, ses os, ses poses. `src/rider.ts` garde le Pete assis |

- **Un seul état à la fois** (`src/player/states.ts`) : `driving`, `exiting`, `walking`, `entering`, `thrown`, `gliding`, `ball`,
  `rooted`. Pas de suite de booléens qui pourraient se contredire.
- **Un seul monde physique, un seul pas de temps.** Pete avance dans `step()`, juste avant le `world.step()` existant. À pied, il
  est « cinématique » (on lui dit où aller, Rapier l'arrête contre les murs) ; en boule, il devient un vrai corps lancé, que Rapier
  fait rouler seul. En conduite, ses deux corps sont désactivés et rien de lui n'est calculé.
- **Le point suivi** (`hero.position`) remplace la position du véhicule pour le terrain, le décor, les débris, les événements, la
  boussole, la minicarte, les découvertes, la lumière et la caméra.
- **Le véhicule laissé derrière** continue sa course commandes relâchées, puis s'endort au-delà de 85 m : le sol n'a de collisions
  qu'à moins de 100 m du joueur, il tomberait au travers. Il se réveille quand on revient.
- **Le modèle** : `tools/build-pete-walking.mjs` redresse les pièces d'origine et leur donne 25 os. Aucune animation dans le
  fichier : la marche est calculée, pied par pied, à partir de la vitesse réelle.

| Fichier de `src/player/` | Contenu |
|---|---|
| `states.ts` | Les états |
| `character.ts` | Capsule, sol, murs, plateformes, dernier endroit sûr |
| `locomotion.ts` | Vitesses, accélérations, saut, glissade |
| `ball.ts` | Pete roulé en boule |
| `glider.ts` | Vol sous le poncho, et la voile |
| `figure.ts` | Pete debout : squelette, matières, ombre |
| `animation.ts` | Cycle de marche, poses, mouvements secondaires, inactivité |
| `camera.ts` | Caméra à pied, passage de relais avec celle du véhicule |
| `pointer.ts` | Souris capturée à pied, rendue par Échap |
| `doors.ts` | Où descendre, où monter, où faire revenir le véhicule |
| `parked.ts` | Le véhicule sans conducteur |
| `effects.ts` | Pas, sable, traces, sons |
| `prompt.ts` | La ligne « Monter dans… » |
| `player.ts` | L'ensemble, et ce que les autres systèmes lisent |

## Lots

### Lot 0 : audit
- [x] Instructions du dépôt, boucle principale, chargement de Pete, `Rider`, garage
- [x] Caméras, clavier, manette, tactile, conflits de commandes
- [x] Collisions, génération du monde, coordonnées lointaines
- [x] Événements, zombies, missions, carte, son, dépendances à la position du véhicule
- [x] Architecture documentée avant le code
- [x] Mesure de référence des performances (faite après coup, contre `main`)

### Lot 1 : Pete debout
- [x] Modèle d'origine analysé, pistolet et décor écartés, matières et style gardés
- [x] Squelette hors ligne (le fichier d'origine n'en a pas d'utilisable), proportions en mètres, pieds au sol
- [x] Jambes, bras, chapeau, poncho, sourcils et moustache articulés
- [x] Racine indépendante du dessin, pose neutre, ombre de contact
- [x] Un seul Pete visible à la fois

### Lot 2 : corps physique
- [x] Capsule dans le monde Rapier existant, au pas fixe
- [x] Sol, pentes, marches, bordures, murs, angles, plafonds
- [x] Véhicules, caisses, objets mobiles, toits, ponts, tunnels
- [x] Troncs et buissons
- [x] Plateforme mobile, vitesse héritée au départ
- [x] Chute sous le monde, dernier endroit sûr, Pete coincé, terrain pas encore chargé
- [x] Corps désactivé en conduite

### Lot 3 : déplacement
- [x] Marche, course, sprint, stick analogique, relatif à la caméra, diagonales
- [x] Accélération, freinage, rotation, demi-tour, contrôle en l'air
- [x] Saut à hauteur variable, saut tardif (100 ms), saut anticipé (120 ms), élan gardé
- [x] Montée, descente, pentes trop raides, sable, sol mouillé, vent

### Lot 4 : animations
- [x] Attente, marche, course, sprint, départ, arrêt, demi-tour
- [x] Saut, montée, chute, réception légère, réception lourde, glissade
- [x] Entrée et sortie du véhicule
- [x] Appui, propulsion, passage et réception du pied ; cadence tirée de la vitesse réelle ; pieds posés sur la pente
- [x] Inerties du chapeau, du poncho, de la moustache et des bras
- [x] Huit gestes d'inactivité

### Lot 5 : descendre et monter
- [x] Côté conducteur, puis passager, puis arrière ; refus propre s'il n'y a pas de place
- [x] Place, sol, pente et obstacle vérifiés par la physique
- [x] Freinage, transfert des commandes, de la caméra et de l'affichage
- [x] Invitation, pas de montée à travers un mur, transition courte
- [x] Véhicule retourné : le redresser d'abord
- [x] Les 18 véhicules, deux-roues, podracer et nacelle compris
- [ ] Portières animées (aucune n'est séparée proprement sur l'ensemble des modèles)

### Lot 6 : caméra à pied
- [x] Orbite, zoom, épaule, recentrage manuel et discret
- [x] Murs et sol, rapprochement rapide, retour lent
- [x] Champ de vision qui s'ouvre en sprint et en vol
- [x] Transitions depuis et vers la conduite, l'habitacle et le menu
- [x] Souris, stick droit, doigt ; curseur rendu par Échap

### Lot 7 : commandes et affichage
- [x] Clavier, manette, tactile ; touches maintenues ignorées après une transition
- [x] Aide à jour
- [x] Compteur masqué, boussole et carte gardées, véhicule repéré avec sa distance
- [x] Invitations selon le périphérique

### Lot 8 : monde
- [x] Terrain, décor, débris, événements, météo, sons et lumière suivent Pete
- [x] Véhicule abandonné gardé tel quel, endormi au loin, réveillé à l'approche
- [x] Carte et minicarte
- [x] Zombies, Gilbert, tempêtes, explosions, trains
- [x] Menu, changement de véhicule, changement de désert, voyage par la carte

### Lot 9 : sons et particules
- [x] Pas selon le sol, saut, réceptions, tissu, portière, moteur entendu de l'extérieur
- [x] Sable, poussière, traces de pas, éclaboussures
- [x] Aucune accumulation

### Lot 10 : capacités
- [x] Boule : élan, pentes, rebonds, objets renversés, retour debout vérifié
- [x] S'enraciner : immobile, tient au vent, trompe les zombies qui ne l'ont pas vu faire
- [x] Réception en cactus : fenêtre de 250 ms, vitesse gardée, rebond

### Lot 11 : éjection, poncho, rappel
- [x] Éjection volontaire à toute vitesse, en l'air et en tonneau, jamais à travers un plafond
- [x] Le véhicule poursuit sa course
- [x] Poncho planeur : ouvrir, tourner, piquer, cabrer, décrocher, refermer
- [x] Atterrissages : sol, toit, caisse, véhicule, plateforme ; en course ou en boule
- [x] Rappel du véhicule hors du champ de vision

### Lot 12 : finitions
- [x] README, commandes, crédits, pipeline du modèle, réglages
- [x] `npm run build`
- [x] Tests automatisés, captures regardées, mesures sur la tour

## Vérifié, et pas vérifié

**Vérifié en jeu** (25/12/2026), par `tools/check-foot.mjs` au clavier, à la souris et à la manette, et `tools/check-foot-touch.mjs` avec trois doigts :

- descendre et remonter dans les 18 véhicules, depuis l'habitacle, d'un véhicule muré d'un côté (il sort de l'autre) ou de partout (il refuse) ;
- marcher, courir, sauter, rouler en boule, prendre racine, siffler, recevoir le coup d'un zombie et se relever ;
- la caméra dos à un mur et sous un plafond ;
- s'éloigner de 2 km et revenir : le véhicule n'a pas bougé d'un centimètre ;
- s'éjecter vers 90 puis 175 km/h, ouvrir le poncho, atterrir ;
- l'aide, la carte, le menu, un autre véhicule et un autre désert pendant qu'il est à pied ;
- les boutons tactiles sur huit tailles d'écran, en réglage normal, puis en grand et pour gaucher (`tools/check-touch.mjs`).

**Corrigé grâce à ces essais** : la boule ne se dépliait jamais (Pete se gênait lui-même) ; un clic pouvait lever une erreur en prenant le
curseur ; sur petit écran, l'étiquette « Descendre » recouvrait les pédales et réagissait au doigt.

**Mesuré sur la tour** (1280 × 720, JavaScript d'une image, deux passages) : 2,6 ms à pied comme au volant ; à pied, 99 % des images sous 4 ms et 176 à 232 appels
de dessin contre 266 au volant. À l'arrêt au volant, même coût que `main`.

**Pas vérifié** :

1. Le ressenti : aucun humain n'y a encore joué. Vitesse, saut, caméra et poncho sont à régler manette en main.
2. Un vrai téléphone : les doigts étaient simulés.
3. Les images par seconde sur un PC banal (`docs/suite-perf.md`).
4. Le curseur que Chrome rend et reprend après Échap.
5. Les sons, à l'oreille.

## Limites connues

- Les portières ne s'ouvrent pas : sur la plupart des modèles, elles ne sont pas séparées de la carrosserie. Pete enjambe.
- Voyager par la carte ou changer de désert remet Pete au volant.
- Le véhicule endormi au loin s'arrête en ligne droite, sans ses collisions : trop loin pour être vu.
- Sur un clavier QWERTY, `Ctrl` est ignoré (avec `W`, il fermerait l'onglet) : la boule est sur la touche à gauche de `W`.
