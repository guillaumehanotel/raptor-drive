# Raptor Drive

Explorez un désert sans fin au volant, à moto ou à vélo, entre dunes, routes ensablées et installations abandonnées.
three.js pour l'affichage, Rapier pour la physique (véhicule à rayons : une suspension par roue).

```bash
npm install
npm run dev      # http://localhost:5173
```

En ligne : https://guillaumehanotel.github.io/raptor-drive/. Chaque push sur `main` republie le jeu (`.github/workflows/pages.yml`).

En bas de l'accueil, un bandeau montre les 18 véhicules sur deux lignes : clic, ← →, molette, croix, LB/RB ou LT/RT (`src/carousel.ts`). Le dernier choix gagne : le véhicule affiché reste en place jusqu'à ce que le nouveau soit prêt, et **Jouer** attend ce dernier. Il arrive alors en roulant (`src/entrance.ts`, image seulement, la physique est déjà garée), la caméra tourne et se règle sur sa taille, et son moteur se fait entendre deux secondes. Le jeu mémorise ce choix et garde la position et la mission en cours.

`node tools/build-thumbnails.mjs [véhicule…]` (Vite lancé) refait les miniatures de `public/thumbnails`, photographiées dans le jeu ; à relancer après un changement de modèle. `node tools/check-carousel.mjs` vérifie le bandeau.

Chaque véhicule est chargé une seule fois par session. Après la première image du menu, le jeu prépare les autres véhicules dans l’ordre du sélecteur. La préparation se met en pause en conduite et reste désactivée si le navigateur demande une économie de données.

**Prickly Pete** conduit tous les véhicules sauf le podracer, et reste visible dans le menu : selle des deux-roues, banquette du tuk-tuk, place du conducteur des voitures, mains au guidon ou sur le volant (`SEATS` dans `src/rider.ts`). Seuls son buste, son chapeau et son poncho viennent du modèle de [firaira](https://sketchfab.com/3d-models/prickly-pete-0bee556d2f6a45169854ba4fa344f24c) (CC BY 4.0) ; ses bras en tige et ses jambes sont dessinés par le jeu pour suivre le guidon et le pédalage. À pied, c'est un autre fichier, avec des jambes et des os (voir « À pied »). `node tools/build-pete.mjs` refait `public/models/pete.glb` depuis la source : redresse le cactus, détord les vêtements, retire le pistolet, les jambes debout et le décor, et enregistre les épaules. Sans ce fichier, le motard d'origine reprend sa place.

Après un nouvel export des véhicules, lancer `node --experimental-strip-types tools/pack-cars.mjs` : il retire les triangles qui ne se voient pas (1 mm d’écart au plus, vitres intactes), puis compresse les fichiers GLB de `public/models` avec Meshopt et WebP. Les véhicules déjà traités sont ignorés.

Commandes : Z/↑ accélérer · S/↓ freiner puis reculer · Q/D ou ←/→ tourner · Espace frein à main · Maj ou Alt gauche boost (X à la manette) · M carte · R remettre sur ses roues · P photo · B couper le son · Échap pause.

À pied : X descendre ou monter · Z/Q/S/D marcher · Maj courir · clic gauche ou J tirer · Espace sauter, puis ouvrir le poncho · Ctrl boule, ou racines à l'arrêt · G siffler le véhicule.

Caméra (comme dans Blender) : clic molette orbiter · Maj + clic molette déplacer · molette zoomer · C recentrer · V (ou B à la manette) vue conducteur.

## Journal de performance

**F** affiche ou cache les images par seconde et la plus longue des deux dernières secondes (`src/frame-rate.ts`).

Toujours actif et léger : **F8** télécharge `raptor-perf-<date>.json`. Il contient les deux dernières minutes de temps d'image, chaque à-coup (au moins 25 ms et deux fois le temps habituel), et **toutes** les images des 5 s qui suivent « Jouer » (`departures`). Pour chacune : les sections de la boucle (`physics`, `terrain`, `props`, `hud`, `render`…), le temps passé hors de ces sections (`other`), le temps de la carte graphique quand le navigateur le donne (`gpu`) ; pour les à-coups, l'état du jeu (menu, départ ou conduite, véhicule, vitesse, terrain et sites installés, échelle de résolution) et les événements proches. S'y ajoutent les tâches longues signalées par le navigateur et un résumé seconde par seconde. Code : `src/journal.ts`, alimenté par `Perf.onFrame` (`src/perf.ts`).

`node tools/check-departure.mjs [url]` mesure les images entre « Mode Libre » et les premières secondes de conduite, sur la vraie carte graphique (depuis WSL, par le Chrome de Windows, voir `tools/gpu.mjs` ; le script refuse le rendu logiciel). Le temps d'image dépend de ce qui tourne à côté : comparer deux versions en alternant les passages.

### Visites

Le jeu en ligne envoie un résumé anonyme de chaque visite au Raspberry Pi (`src/visits.ts`) : au menu, au départ, toutes les 2 min et quand l'onglet se cache. Pays, date, version, déjà venu ou non, chargement, véhicules et durée de conduite, images par seconde, carte graphique, cœurs, mémoire, taille d'écran ; ni adresse IP ni identifiant. Paramètres → Confidentialité coupe l'envoi sur ce navigateur. Rien ne part d'une copie locale ni d'un navigateur piloté. Le service et sa page privée sont dans le dépôt du Pi (`selfhosted/web/raptor-stats`). `node tools/check-visits.mjs [url]` vérifie l'envoi.

### Chargement

Une seule progression pour toutes les étapes (`src/loading-screen.ts`) : octets reçus (tailles connues à la construction, `MODELS` dans `vite.config.mjs`), zones de terrain, matières compilées, objets affichés. Chaque étape pèse selon sa durée mesurée, avec d'autres poids quand les modèles sont déjà dans le navigateur (`SHARES`). Le détail des étapes s'affiche avec `?perf`. Phrases : `src/loading-lines.ts`. Courbes de niveau : `node --experimental-strip-types tools/build-contours.mjs` écrit `src/contours.svg`. Les trois parallélogrammes (`.chevrons`) servent à toutes les attentes : véhicule, bouton « Mode Libre », changement de désert. `node tools/check-loading.mjs [url] [shots=dossier]` vérifie l'écran.

Les modèles sont gardés dans le navigateur (Cache API) sous l'empreinte de leur contenu : ils ne sont retéléchargés que s'ils changent. `src/warmup.ts` compile puis dessine une fois tout ce que le jeu peut montrer, et l'affichage de conduite est tracé une fois sous l'écran de chargement : sans cela, la première apparition de chaque chose gèle l'image de 50 à 350 ms. Une nouvelle matière doit donc être présente dans la scène ou dans les échantillons (`siteSamples`, `Props.samples`, `Zombies.samples`). Les autres véhicules se préparent dans le menu, un peu par image (`src/dressing.ts`). Un véhicule choisi avant d'être prêt apparaît aussitôt dans des matières simples, ses vraies matières les remplacent une à une ; le journal F8 donne la durée de chacune (« matière prête »). Tous portent le même nombre de lumières, même éteintes : une de plus ferait recompiler tout le décor. Le journal F8 indique le commit du jeu (`version`).

## Événements

Le désert vit sans le joueur (`src/events/`) : animaux, avions, trains, circulation, accidents, hordes, éboulements, tempêtes et quatorze
mystères rares. La liste complète et l'état de chaque idée : [`docs/archive/evenements-suivi.md`](docs/archive/evenements-suivi.md). Réglage « Événements » dans le menu, klaxon sur `G`.

- `director.ts` décide quoi, où et quand. Tout vient de la graine et du temps de conduite : même désert, mêmes scènes. Fréquences dans `RULES`,
  plafonds dans `BUDGET`.
- `kinds/*.ts` : une fiche par événement (poids selon le relief, l'heure et la météo, délai, durée) et la fonction qui le joue.
- `field.ts` : ce qu'un événement peut demander à chaque image (objets, fumées, sons, obstacles, météo). Ce qui n'est plus demandé disparaît.
- `rain.ts` : gouttes placées par la carte graphique dans un volume autour de la caméra, étirées et inclinées par la vitesse **relative** (vent, chute,
  véhicule), absentes sous un tunnel et dans l'habitacle ; impacts au sol, flaques qui éclaboussent, chaussée qui glisse. `src/audio/rain.ts` mélange
  les enregistrements (toit, vitres, dehors, pneus mouillés) selon la cabine de chaque véhicule (`CABINS`). `src/dirt.ts` lave la carrosserie et
  dessine l'eau sur les vitres, `src/ground.ts` les flaques (`PUDDLE`).
- `weather.ts`, `front.ts` : météo locale et murs de sable. `band.ts`, `herd.ts` : foules et troupeaux.
- `src/radio/bulletins.ts` : messages radio liés à ce qui se passe vraiment, audibles musique coupée. Textes dans `tools/radio-voices.json`,
  voix fabriquées une fois hors ligne par `tools/build-radio-voices.py` ; le jeu ne lit que les fichiers de `public/sounds/radio/`.

Contrôles : `node tools/test-events.mjs` (sans image), puis, après `npm run build`, `node tools/check-paths.mjs` (on peut toujours passer),
`node tools/check-radio.mjs`, `node tools/check-worlds.mjs` (changer de désert), `node tools/check-drive.mjs` (dix minutes de route accélérées par désert, `EVENT=<type>` pour n'en jouer qu'un),
`node tools/check-lamps.mjs` (chaque lampe est posée sur quelque chose), et avec la carte graphique `node tools/check-events.mjs <dossier> <type…>` (captures) et `node tools/check-glare.mjs <image.jpg>` (éblouissement la nuit).
Bancs d'essai : sans événements, sauf avec `&events` dans l'adresse ; `&event=<type>` en force un.

## Les caisses de Gilbert

À droite de chaque départ, Gilbert, employé municipal, a monté quelque chose : 21 installations (pyramide de caisses, château de
cartes, bowling, dominos, tour Eiffel, buffet de mariage…) et 8 surprises rares (506 caisses, or massif, caisses qui s'enfuient,
arrêt maladie…). Rien n'oblige à foncer dedans. Le jeu compte les destructions et Gilbert y répond : un mot différent devant chaque
construction, des sangles après cinq d'affilée, du béton à la 25ᵉ, et à la 50ᵉ il prend le volant.

- `src/gilbert/catalogue.ts` : textes, tirage sans répétition, raretés, mémoire (`raptor-drive:gilbert` dans le navigateur). Le tirage
  est hors de la graine : un même lien donne le même désert, jamais le même Gilbert.
- `src/gilbert/sets.ts` : les constructions. `src/gilbert/pile.ts` : leurs pièces, dessinées en lots, figées tant que rien ne va les
  toucher (une pile de Rapier laissée libre s'écroule seule). `src/gilbert/index.ts` : l'emplacement (à plat, loin des poteaux) et la suite.
- `?gilbert=<nom>` force une installation (`dominoes`, `five-hundred`, `sick`…). Les bancs d'essai montrent toujours les caisses.
- `node tools/test-gilbert.mjs [nom…]` (après `npm run build`) : règles, puis chaque construction laissée seule et percutée à 100 km/h.
- `node tools/build-light-props.mjs` : caisse et pneu allégés pour les grosses piles, ajoutés à `public/models/props.glb`.

## Mode Aventure (laboratoires)

Le premier canton se joue à part du mode Libre, depuis **Paramètres → Laboratoires** ou l’adresse [`labs.html`](https://guillaumehanotel.github.io/raptor-drive/labs.html). Le mode Libre n’en charge aucun fichier.

| Adresse | Ce qu’on y trouve |
|---|---|
| `labs.html?first-delivery` | la première livraison, du garage de Pete aux Trois-Gouttes, puis La Corolle |
| `labs.html?canton-lab&free` | le canton entier, sans histoire ; « Aller à » dépose devant chaque lieu |
| `labs.html?quarter-lab`, `cliff-lab`, `harbour-lab` | la rue de l’Horloge à La Corolle, Les Balcons, Port-à-Sec |
| `labs.html?garage-lab`, `restoration-lab` | le garage de Pete en trois états, le relais des Trois-Gouttes avant et après |
| `labs.html?architecture-lab` | les dix-huit types de bâtiments |
| `labs.html?gallery-lab` | chaque vue en V16, en V17 et sur l’illustration d’origine |

**Rien n’est une boîte.** Murs, rochers et coques sont sculptés par une distance (`src/architecture/clay/`), puis préparés hors ligne : `node tools/build-quarter.mjs [noms|'cliff.*'|--all]` écrit `public/models/quarter/<nom>.bin`, `.far.bin` et parfois `.low.bin` (de près, de loin, de très loin). À relancer après un changement dans `src/quarter`, `src/cliff`, `src/harbour`, `src/home`, `src/relay` ou `src/stories`. Le relief et les routes du canton : `node tools/build-canton.mjs`.

- Direction artistique : [`bible.md`](docs/aventure/v17/bible.md) ; monde et personnages : [`histoire.md`](docs/aventure/v17/histoire.md), [`dialogues.md`](docs/aventure/v17/dialogues.md)
- Le canton, ses mesures et la façon d’y poser un lieu : [`canton.md`](docs/aventure/v17/canton.md) ; les villes : [`balcons.md`](docs/aventure/v17/balcons.md), [`port.md`](docs/aventure/v17/port.md)
- À pied, santé et boost : [`a-pied.md`](docs/aventure/v17/a-pied.md) ; atlas et sauvegarde : [`atlas.md`](docs/aventure/v17/atlas.md) ; une fiche par histoire dans [`situations/`](docs/aventure/v17/situations/)
- État de chaque lot et ce qui reste faible : [`suivi.md`](docs/aventure/v17/suivi.md)

Essais au clavier, du départ à la fin, sans téléportation : `node tools/play/<histoire>.mjs` (`first`, `mill`, `train`, `post`, `dam`, `bistro`) ; la route, au volant : `node tools/check-canton.mjs`. Galerie : `node tools/shoot-gallery.mjs v17` (cadres dans `tools/gallery-shots.json`, images dans `public/gallery/`).

## Le Chiendent

Les créatures hostiles du désert sont des plantes qui marchent. Aucune n'a de fichier de modèle : le navigateur les fabrique au
chargement à partir d'un **génome**, une fiche de nombres (taille, pattes, palette, démarche…). Quatre familles, quatre squelettes :

| Famille | Corps | Dans le jeu |
|---|---|---|
| **Flétri** | bipède voûté, bras longs, 18 os | le plus commun, erre en groupes de 3 à 7 et se regroupe, une balle |
| **Betterave de combat** | quadrupède massif à défenses de sanglier, cinq visages, 23 os | en bandes de 2 à 4, rugit puis charge droit au galop, trois balles |
| **Mygale racinaire** | six pattes de racine, corps porté haut ou bas, 24 os | en bandes de 3 à 6, marche en trépied et contourne avant de frapper, deux balles |
| **Chardon roulant** | boule ajourée de tiges sèches et d'épines, de 0,6 à 1,2 m, qui roule autour d'un cœur sombre resté droit ; fleurs violettes ou magenta, 17 à 22 os | en meutes de 5 à 9, roule vite derrière le véhicule, plus vite en descente qu'en montée ; une balle, 4 à 11 kg : au choc il part comme un ballon |

**Paramètres → Créatures** choisit entre **Chiendent et Flétris** (par défaut), **Zombies et Uruk-hai** (les anciens modèles, intacts)
et **Aucune**. Le choix est mémorisé sous la même clé qu'avant (`raptor-drive:zombies` : `on` ou rien, `classic`, `off`) : qui avait
coupé les zombies reste sans créature. Le temps d'une visite : [`?chiendent`](https://guillaumehanotel.github.io/raptor-drive/?chiendent)
amène les quatre familles devant le véhicule dès le départ, `?hostiles=classic` force les anciens modèles, `?hostiles=chiendent` le Chiendent seul (pour les outils).

- **Du génome à la créature** (`src/chiendent/`) : `genome.ts` décrit les gènes et leurs bornes, chaque famille (`species/`) en tire
  un squelette et des volumes (`design`), puis un maillage en trois niveaux de détail avec ses poids de peau (`grow`, au plus 4 500,
  1 800 et 700 triangles), peint par sommet et par une petite texture générée. Une graine redonne toujours la même créature.
- **La marche est calculée, pas enregistrée** (`pose`) : le pied posé recule exactement à la vitesse du corps, donc il ne glisse
  pas ; chaque patte est résolue en cinématique inverse à deux os. Les créatures lointaines et les hordes relisent la même marche
  dans une texture de poses, un seul appel de dessin par génome (`herd.ts`). Rien n'est simulé tant qu'elle est debout : la
  physique ne prend la main qu'au choc.
- **Le Chardon roule sans glisser** : il n'a pas de pied, c'est sa cage qui touche le sol. Elle n'est pas ronde, donc l'espèce
  mesure une fois pour toutes, sur 48 angles, à quelle hauteur se tient le moyeu et quelle distance a été parcourue ; la pose
  relit cette table, si bien que la cage tourne exactement d'autant qu'elle avance et qu'une foulée est un tour complet. Le
  cœur ne tourne pas : il reste droit, regarde où il va et se penche dans les virages. En poursuite la boule rebondit, pour
  frapper elle prend son élan et bondit, pour menacer elle hérisse ses épines. Sur une pente elle s'appuie comme une roue,
  penchée par le dévers.
- **Chacune ses manières** : quatre gènes de comportement passent au jeu (`breed.ts` → `breeds.ts`). `temper` : la part d'une
  bande de Betteraves qui s'arrête pour rugir avant de charger. `strafe` : de combien une Mygale se déporte au lieu de venir
  droit. `pack` : l'envie d'un Flétri isolé de rejoindre les siens. `slope` : de combien un Chardon accélère en descente et
  ralentit en montée (la pente est celle qui incline déjà sa tache de contact).
- **Chocs et balles** : le corps articulé est construit depuis la description anatomique (`carcass.ts`), quel que soit le nombre de
  pattes. Deux chocs ne se ressemblent pas : chaque corps part un peu de côté, plus ou moins loin, et ce qui est léger et pris
  bas passe parfois par-dessus le capot. Un corps tombé finit toujours par se poser : lent depuis 1,2 s il est freiné, depuis
  3 s ses articulations lâchent, depuis 6 s il est épinglé jusqu'à ce qu'on le bouscule (`SETTLE`) ; une pièce ne monte jamais
  plus vite que 0,7 fois la vitesse du choc (`RISE`), et un corps embouti dont les articulations cèdent est remis où il était
  dessiné (`recall`). On n'endort jamais de force un corps qui bouge : Rapier en laisse alors tomber des pièces à travers le sol. Pas de sang : chaque famille a sa sève (olive, magenta, ambre) sur le sol, les pneus
  et la carrosserie, et perd feuilles, pelures ou écorces dans des bouffées de poussière ; le Chardon, sec, ne laisse que de la
  paille et quelques pétales. Sa cage est une seule pièce ronde qui rebondit et roule loin, pendant que ses fleurs et ce qu'il
  avait pris dans ses épines se détachent. Les voix sont synthétisées (`src/audio/vegetal.ts`).
- **Posées sur le sol** (`src/patches.ts`) : sous chaque créature à moins de 75 m, une tache sombre aux bords fondus qui suit
  la pente, en un seul appel de dessin pour toutes. Elle tient la créature au sol là où l'ombre du soleil ne porte pas (au-delà
  de 25 m, ombres coupées, hordes).
- **Foule** (`src/zombies.ts`) : parmi les créatures que l'image montre de près, les 10 plus proches ont tout (maillage fin,
  ombre, pieds posés sur la pente), les 16 suivantes leur squelette et le maillage moyen sans ombre, les autres deviennent des
  figurines parmi leurs semblables, comme au loin. Chaque seuil a deux bords pour que personne ne clignote, celles qui sont sur
  la trajectoire d'un véhicule rapide passent devant les autres (à 300 km/h, ce qui est à 26 m est percuté un tiers de seconde
  plus tard), et les figurines d'une horde hors de l'image ne sont plus envoyées à la carte graphique, sauf quand les
  rétroviseurs les montrent. Les corps au sol sont limités à 12 créatures et 120 pièces physiques.
- **Ce qu'elles ont ramassé** (`gear.ts`) : une créature sur deux porte un objet trouvé dans le désert, rarement deux : casque
  de chantier, seau, pot de fleurs cassé, pneu, cône, lunettes, gilet, sac de farine, carton, panneau, bidon, tôle, bottes
  dépareillées, fût. L'objet est modelé dans le maillage de la créature (aucun appel de dessin en plus) et vient du désert où on
  la croise : cônes, panneaux et pneus dans le Mojave, sacs et bidons au Sahara, casques et lunettes de soudeur dans l'Outback
  (`habitats.ts`). Un chapeau, un panneau, un pneu ou un carton **s'envole au choc** : il a son propre os et, dès que le coup
  est assez fort, sa propre pièce physique. Les gènes d'accessoires sont facultatifs : un génome écrit avant eux reste valable
  et donne la même créature, nue.
- **La banque** : `src/chiendent/bank.json` contient 144 génomes (36 par famille, 6 par palette) choisis loin les uns des autres
  par une recherche MAP-Elites, et qui passent tous des contrôles mesurés : pose finie, pieds qui ne glissent ni ne s'enfoncent,
  y compris sur une pente de 14° et sur des bosses, pattes qui ne s'étirent pas, maillage sain, budget de triangles. Pour le
  Chardon, qui n'a pas de pied, les mêmes contrôles portent sur sa cage : elle tourne autant qu'elle avance, ne s'enfonce pas
  de plus de 3 cm, ne flotte pas, ne décolle pas de plus de 25 cm en poursuite, et suit pentes, dévers et bosses. La
  recherche porte sur les corps nus ; les visages des Betteraves et ce qui pousse au collet des Mygales sont ensuite répartis à
  parts égales, puis les créatures sont habillées, aussi souvent que des nouveau-nés le seraient, et recontrôlées. Toute créature
  du jeu en sort telle quelle. `node tools/chiendent/bank.mjs --count 36` la refait à l'identique (deux minutes et demie),
  `--check --count 36` la revérifie.
- **D'où vient chaque génome** : la recherche est une évolution hors ligne. Elle part de 3 000 graines par famille, garde le
  meilleur de chaque case d'une grille de formes, puis essaie 4 000 enfants nés d'une mutation (7 sur 10) ou d'un croisement.
  `tools/chiendent/bank.report.json` dit pour chaque génome gardé sa lignée (graine, mutation ou croisement, de quels parents,
  après combien de générations), sa note et ce qui la compose, sa case, son coût, la tenue de ses pieds en pente. Un génome
  jugé raté à l'œil s'écarte depuis le labo (« Écarter de la banque », puis « Copier la sélection » dans
  `tools/chiendent/selection.json`) : le suivant du choix prend sa place sans déplacer les autres.
  `node tools/chiendent/trials.mjs`, après `npm run build`, percute chacun des 144 dans le labo (de face à 80 km/h, de flanc à
  150, de dos à 300, puis une chute) et ajoute au rapport ce que la physique en fait ; code 1 si un corps ne se brise pas en
  ses pièces, traverse le sol ou ne s'immobilise pas.
- **Un peuple par désert** (`roster.ts`) : selon la graine du monde, chacun des six déserts reçoit ses dix créatures, avec une
  famille plus nombreuse, une couleur dominante qui n'appartient qu'à lui (dorée au Sahara, blanchie dans l'Atacama, rouille dans
  l'Outback…), des formes qui lui vont et un ou deux étrangers. Une horde garde les créatures du désert où elle est née. Le
  peuple d'un désert pousse quand le véhicule s'en approche, par tranches de 1,5 ms pour ne pas faire sauter d'image ; tant
  qu'il n'a pas fini, ce désert reste vide plutôt que d'emprunter les créatures d'un autre.
- **Laboratoire** : [`?creature-lab`](https://guillaumehanotel.github.io/raptor-drive/?creature-lab) ouvre une page à part, sans
  charger le jeu : une créature à côté de Pete, autour de laquelle on tourne à la souris ou au doigt (`src/chiendent/lab/`).
  - *Créature* : famille, graine, tirage au hasard, n'importe lequel des 144 génomes de la banque, le peuple d'un désert pour
    une graine de monde, douze nouveau-nés ou toute la banque d'une famille côte à côte (un clic sur l'une d'elles la met sur
    l'établi). Sur un génome de la banque, « Écarter de la banque » et « Reprendre dans la banque » tiennent la sélection
    faite à l'œil ; « Copier la sélection » la donne à coller dans `tools/chiendent/selection.json`.
  - *Gènes* : un curseur ou une liste par gène, rangés par chapitre (anatomie, morphologie, démarche, physique, apparence,
    comportement, accessoires) ; la créature repousse à chaque réglage, corrigée comme le ferait le générateur, et ses défauts éventuels
    s'affichent en rouge.
  - *Animation* : repos, marche, poursuite, menace, attaque ; pause, image par image, ralenti jusqu'à × 0,05, allure imposée ;
    « Avance » la fait vraiment marcher sur une piste et mesure de combien ses pieds glissent (pour un Chardon, de combien sa
    cage glisse).
  - *Affichage* : squelette, pièces physiques (les capsules du corps articulé), articulations (bleu : rotule, orange :
    charnière), appuis (anneau : où le pied se pose au repos ; pastille verte au sol, rouge en l'air), pose de repos,
    silhouette, fil de fer, les trois niveaux de détail, Pete.
  - *Essais* : choc d'un pick-up de 5 à 300 km/h de face, de flanc ou de dos, chute, tir sur l'endroit cliqué. C'est le même
    corps articulé que dans le jeu, sur un sol plat ; les mesures donnent le nombre de pièces, les objets détachés, la distance
    et la hauteur de projection, le temps avant l'immobilité.
  - *Génome* : le JSON de la créature, à copier, télécharger ou coller pour la retrouver.
  - Par l'adresse : `?creature-lab&plan=beet&seed=17`, `&bank=spider:4` (comme la liste les numérote), `&plan=wilted&seeds=1,2,3`
    (plusieurs côte à côte). `&bare&still` retire le pupitre : la page ne fait plus que les planches pilotées par script
    (`window.lab`).
- **Tests** : `node tools/test-chiendent.mjs` (145 contrôles sans navigateur : génomes, marche, roulement, maillages, banque, peuplement, garde-robes) et,
  serveur de développement démarré, `node tools/check-chiendent.mjs` (le vrai jeu : chocs de 30 à 300 km/h avec chaque famille,
  balles, coups portés à Pete, manières de chaque famille, hordes, réglage, peuplement par désert, changement de monde ;
  `--shots <dossier>` ajoute des captures).
  `node tools/check-lab.mjs [adresse]` se sert du labo comme quelqu'un à son pupitre (45 s) : chaque commande, les quatre
  familles percutées à 80, 150 et 300 km/h, lâchées, visées d'un vrai clic, les pieds qui ne glissent pas, la cage du Chardon qui roule sans glisser, le génome relu, la
  galerie, l'écran d'un téléphone ; ses captures vont dans `bench-results/lab`.
  Après `npm run build`, `node tools/check-online.mjs [adresse]` joue le jeu tel qu'il est servi, à l'heure de l'horloge et sur
  la carte graphique : ouverture, partie, traversée vers un autre monde, rencontre avec les quatre familles, préférences gardées,
  labo. Sans adresse c'est le build local ; avec `https://guillaumehanotel.github.io/raptor-drive/`, le jeu publié.

Tout est écrit dans ce dépôt, sans modèle, texture ni son venus d'ailleurs.


## Les Flétris de Bestiarium

Huit créatures dessinées d'après des illustrations dans [Bestiarium](https://github.com/guillaumehanotel/bestiarium) vivent **avec
le Chiendent, dans les mêmes groupes et les mêmes hordes**, dans tous les déserts (`Zombies.mix`) : poireau et maïs parmi les communs,
aubergine, oignon et piment avec les Araignées, citrouille, pastèque et artichaut avec les Betteraves. [`?bestiary`](https://guillaumehanotel.github.io/raptor-drive/?bestiary)
les amène devant le véhicule dès le départ, le temps d'une visite ; `?hostiles=bestiary` les laisse seuls (pour les outils).

- **Des fichiers, aucun lien entre les deux programmes** : `public/models/bestiary/<id>.glb` porte trois maillages (4 400, 1 700 et
  680 triangles), un squelette, cinq animations et une fiche (taille, foulées, pièces, ce qui se détache). 1,5 Mo en tout,
  téléchargés au chargement du jeu, sauf si les créatures sont coupées ou anciennes. Sans eux, le Chiendent marche seul.
- **Refaire les fichiers** : dans Bestiarium `node scripts/export-game.mjs <dossier>`, puis ici `node tools/build-bestiary.mjs <dossier>`.
- **Caractères de jeu** (`src/bestiary/characters.ts`) : bande, vitesse de course, balles encaissées, sève. Ajouter une créature =
  un fichier et une ligne ici.
- **Le reste est celui du Chiendent** : `src/bestiary/creature.ts` lit un fichier et rend le même `Blueprint`, dont la pose vient des
  animations au lieu d'être calculée. Corps, foule, chocs et revolver sont communs. De près, les pieds suivent la pente.
- **Contrôles** : `node tools/check-bestiary.mjs` (serveur de développement démarré ; `--only=life|slow|fast|foot|menu|mix` pour une partie,
  `--shots <dossier>` pour des images). `npm run build && node tools/measure-horde.mjs` compare 20, 50 et 100 créatures au Chiendent.
  Mesuré le 27/12/2026 sur la puce AMD Radeon intégrée de la tour, en 1280 × 720 : 100 créatures ajoutent 5,5 ms par image,
  contre 4,5 ms pour 100 du Chiendent.

## Zombies et Uruk-hai

**Paramètres → Créatures → Zombies et Uruk-hai** ramène les deux anciennes populations et leurs effets. Les groupes de 3 à 7 errent près des routes et des installations. À moins de 35 m, ils se rapprochent du véhicule sans infliger de dégâts. Les missions restent inchangées.

Des bandes d'Uruk-hai se mêlent aux zombies, les deux variantes ensemble : deux épées, ou casque et bouclier. Ils trottent d'un lieu à l'autre, voient le véhicule à 50 m, rugissent parfois, puis chargent à 19-22 km/h. Autour d'un véhicule arrêté, ils se répartissent et le frappent, sans dégâts non plus. Tout le reste (chocs, corps articulés, sang) est commun aux zombies ; ce qui distingue une espèce tient dans `src/breeds.ts`.

Sous 10 km/h, un contact repousse le zombie. Au-delà, le membre touché, le profil du véhicule et la vitesse déterminent la projection. Onze capsules articulées, aux masses d'un vrai corps, réagissent à la carrosserie et aux roues (`src/ragdoll.ts`). La partie touchée part avec le véhicule, le reste suit avec un retard : le corps se plie à la taille. Coudes et genoux ont des butées, taille, cou, épaules et hanches des limites d'écart et de torsion. Après 0,2 s de choc subi, des muscles simulés jettent les bras vers le sol, battent des jambes et rentrent la tête (`MUSCLE`), puis lâchent au sol en gardant un reste de mouvement pendant 2,4 s. Plus le choc est fort, plus le corps est mou ; il est parfois assommé net, et un membre frappé pend. Sous 29 km/h, le zombie lutte pour rester debout. Les jets de sang varient à chaque choc. Les retombées produisent de nouvelles éclaboussures et les membres qui glissent laissent des traînées. Les pneus laissent des empreintes en traversant une flaque. **R** nettoie le véhicule actif. Sur la carrosserie, le sang s'accumule choc après choc, du côté touché, puis brunit et devient mat en une minute (`src/dirt.ts`). Changer de véhicule conserve les taches de chacun. Changer de désert ou désactiver l’option efface tout.

- Le [Zombie Hazmat de LxNazarov](https://sketchfab.com/3d-models/zombie-hazmat-49b3b4307f6a4d2386fdb02354158d04) est sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `node tools/build-zombie.mjs` produit le GLB du jeu depuis la source de `assets/sketchfab/`, avec marche sur place, textures réduites et maillage simplifié au loin.
- L'[Uruk-hai d'Ulrik Langvandsbråten](https://sketchfab.com/3d-models/uruk-hai-lotr-c86d316b3f314d11bf3234771b2cc212) est sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les deux GLB viennent du projet voisin `uruk-hai` (`game/`, produits par son `tools/build-game.mjs`) : un seul maillage, un seul matériau, cinq animations sur place, maillage simplifié au loin. Sans ces fichiers, les zombies occupent tout le désert.
- `Zombies.count()` compte chaque monstre percuté, marcheur ou silhouette de horde. Le total ne repart jamais à zéro : il est gardé dans le navigateur (`raptor-drive:kills`).
- Le jeu limite la population à 60 marcheurs, dont 24 Uruk-hai, et 12 corps articulés (120 pièces physiques au plus). Au-delà de 26 m de la caméra, ou au-delà des 26 plus proches quand une foule se presse (voir « Foule » plus haut), les marcheurs hors de portée du véhicule partagent quatre appels de rendu : deux pour les zombies, un par variante d'Uruk-hai. Les corps immobiles et éloignés passent en veille et se réveillent à moins de 12 m du véhicule. Un corps reste au maximum 20 secondes et les traces au sol 90 secondes. Les lots de particules et de taches recyclent les plus anciennes en cas de saturation.
- `node tools/check-uruks.mjs` vérifie de même la cohabitation, la poursuite, les coups, les chocs avec chaque véhicule et les sons des Uruk-hai (`--shots <dossier>` ajoute des captures).
- Avec le serveur de développement démarré, `node tools/check-zombies.mjs` vérifie les sept véhicules, les projections, les surfaces superposées, les traces et le nettoyage. Pour comparer le coût CPU et les appels de rendu avec 30 ou 60 marcheurs et jusqu’à 12 corps, utiliser `node tools/check-zombies.mjs --profile`. Pour mesurer une scène de 30 marcheurs et 4 corps dans Chromium sans ombres, utiliser `node tools/check-zombies.mjs --perf`. Pour comparer les performances, ajouter `&zombies` aux scénarios `?bench=drive` qui les désactivent par défaut.

## Désert

Monde infini généré par morceaux de 128 m, à partir d'une graine (`?seed=42&gen=4` dans l'adresse). Recharger garde le même
monde, `N` en tire un nouveau sans recharger la page : une tempête de sable cache la vue (`src/sandstorm.ts`), le terrain et
l'heure changent derrière, et le pick-up ressort à la même vitesse dans un autre désert.

Chaque monde contient les six déserts, et c'est la position qui décide : on passe de l'un à l'autre en roulant, sans
chargement, et un demi-tour ramène aux mêmes dunes. `src/biome-map.ts` pose un centre tous les 18 km environ, six déserts
différents par bloc de 3 × 2, et donne pour chaque point la part de chacun. Ces parts mélangent les couleurs, les plantes et
la brume sur les frontières.

`gen` est la version du générateur : un ancien lien garde son ancien monde. Sans `gen`, un seul désert (reste de la division
de la graine par 6) ; `gen=2`, les six déserts mais des routes en quadrillage ; `gen=3`, le réseau de routes actuel ;
`gen=4`, la curiosité (voir plus bas).
`node tools/test-links.mjs` vérifie que les anciens mondes ne changent pas.

![Un monde de 50 km de côté, avec ses routes](docs/multi-biomes-carte.png)

Le relief se décide ensuite du plus grand au plus petit :

1. **Les régions** (`src/geography.ts`) : le monde est découpé en zones d'environ 3 km. Chacune a un genre (mer de dunes,
   lac de sel, chaîne de montagnes, plateau…), et des voisines ont souvent le même, d'où des chaînes et des ergs de 5 à
   10 km. Les bords se fondent sur environ 800 m.
2. **La recette de chaque genre** (`src/biomes.ts`) : hauteur des dunes, des chaînes et des mesas, part de sable, de sel, de
   basalte. Ce fichier contient aussi les couleurs et la densité de plantes de chaque désert. **Pour changer le caractère
   d'un désert, c'est là qu'il faut toucher.**
3. **Cinq cartes de bruit lentes** (altitude, érosion, sable, étrangeté, chaleur) font varier la recette d'un endroit à
   l'autre, comme dans Minecraft 1.18. Des courbes (`ALTITUDE`, `RUGGED`, `WORN`, `SAND`, `MESA` dans `src/worldgen.ts`)
   les traduisent en relief. Une forme absente de la recette n'est pas calculée.

| Désert | Ce qui le fait reconnaître |
|---|---|
| Sahara | grandes vagues de dunes blondes, bassins entre elles, rares massifs sombres |
| Mojave | plaine de gravier gris-beige entre de longues chaînes, lacs secs |
| Outback | plaine rouge presque plate, falaises basses |
| Atacama | grands salars blancs, plateaux de lave noire, cordillères |
| Namib | dunes orange de 60 à 110 m alignées sur le vent, cuvettes blanches |
| Arizona | buttes rayées de couches rouges, grands plateaux coupés de canyons |

`node tools/map-deserts.mjs` dessine la carte des six déserts et chiffre leur relief (`--only 0,5 --no-times` pour aller
vite). `node tools/test-deserts.mjs` vérifie que chacun garde sa signature. `node tools/shoot-deserts.mjs` les photographie
dans le jeu, sur la vraie carte graphique. Ces outils utilisent d'anciens mondes, où rien ne se mélange.

Pour un monde complet : `node tools/map-biomes.mjs 42 --relief --roads` dessine sa carte, `node tools/test-biomes.mjs` vérifie
les frontières (raccords, routes, destinations, noms), et `node tools/check-border.mjs` en traverse une dans le jeu en
mesurant les à-coups.

![Les six déserts, 12 km de côté](docs/deserts-comparaison.png)

**Canyons** (`canyon` dans `src/worldgen.ts`) : deux réseaux de lignes sinueuses entaillent les plateaux d'Arizona sur
84 m. Comme ils se croisent, on ne reste jamais enfermé ; par endroits, la paroi s'adoucit en rampe. Le fond fait 15 à 60 m
de large, davantage aux croisements. `test-deserts.mjs` vérifie qu'on y entre depuis la plaine, et que le sol n'a nulle
part de marche.

**Grandes formes** (`src/features.ts`) : monolithe (Outback), volcan (Atacama), cratère (Mojave), cirque à une seule porte et
« portes » (Arizona). Au plus une par triangle de carrefours, au milieu, à l'écart de la chaussée ; le départ en montre une
quand sa région le permet.

Autres techniques : bruit fractal et déformation de domaine (`src/noise.ts`), bruit de Worley pour fendre les mesas et
craqueler le sel, érosion thermique (le sable trop raide glisse jusqu'à environ 33°), densité 3D pour les arches et les
rochers-champignons (`src/landmarks.ts`), impossibles avec une simple carte de hauteurs. Pas d'érosion hydraulique : elle
demande de simuler l'eau sur toute une région, ce qui ne se découpe pas en morceaux indépendants.

- `src/survey.ts`, `src/survey.worker.ts`, `src/terrain.ts` : calcul en arrière-plan jusqu'à la distance de vue (`VIEW_DISTANCES` : 1 200 m par défaut, de 600 à 2 000 m dans « Paramètres »), sol plus grossier au loin (`LEVELS`), brume qui cache ce qui charge encore, recyclage derrière le camion,
  collisions activées à 100 m avec une marge adaptée à la taille des ouvrages.
- `src/skyline.ts` : silhouettes du relief jusqu'à 6 km, au-delà du sol calculé. Un point tous les 64 m, demandé au worker
  seulement quand il n'a rien d'autre à faire, et un seul appel de dessin derrière le vrai terrain. La brume est une couche
  posée au sol : une plaine y disparaît, un volcan ou une mesa en dépasse. Elles pâlissent sous la pluie et s'effacent dans une tempête.
  `?render=no-skyline` les retire.
- `src/ground.ts` : aspect des sols, ombres précalculées, relief des ornières. Les couleurs des six déserts
  sont chargées ensemble, et chaque point du sol porte la part de chacun : plusieurs déserts tiennent dans la même image.
- `src/settled-sand.ts` : couleur du sable posé sur les bâtiments et les épaves, lue à l'endroit de chaque objet.
- `src/sun.ts` : place du soleil par calcul astronomique (latitude, jour, heure ; nord = -Z).
- `src/daylight.ts` : l'heure avance (`PACE` : environ 29 min pour un jour complet, ralenti autour du lever et du coucher : `GOLDEN`) et entraîne le ciel, la
  lumière, la brume, les reflets, la lune et les phares. Départ à une heure au hasard, ou `?hour=19` dans l'adresse.
- Ombres du relief : chaque point du sol garde l'heure où le soleil l'atteint et celle où il le quitte (`light` dans
  `src/survey.ts`). Les ombres tournent ainsi toute la journée sans rien recalculer.
- `src/tracks.ts` : traces de pneus sur 160 m, visuelles seulement. `src/spray.ts` : projections. `src/sky.ts` : ciel
  dont les couleurs dépendent du côté du soleil (palettes par hauteur du soleil : `MOODS` dans `daylight.ts`), nuages
  d'altitude, et brume de la même couleur que le ciel derrière elle (`linkSky` sur chaque matière du décor).
  Le ciel est dessiné après le sol, sur le plan du fond : la carte graphique saute ses nuages, coûteux, partout où le
  sol les cache.
  `src/glare.ts` : éblouissement du soleil bas, coupé par le relief et le camion.
- Effet du sol sur la conduite : `sandDrag*`, `firmGroundDrag`, `sideGrip*`, `climbSlope` et `wallSlope` dans `TUNING`.

## Routes et lieux à explorer

Les routes traversent les frontières des déserts, et une destination reste la même jusqu’à l’arrivée.
Chaque départ se fait sur une
portion droite de nationale, plate sur 128 m puis ondulée. Les plaques de sable changent l’adhérence et masquent les marquages.
Le bitume conserve un profil régulier, avec quelques creux de quelques centimètres. Les pistes en terre
gardent des ornières plus marquées.

- **Le réseau** (`src/network.ts`) décide qui est relié à qui. Un carrefour est posé au hasard dans chaque case de 3 km, puis
  relié à ses voisins naturels (triangulation de Delaunay, réduite au graphe de Gabriel). Une liaison disparaît quand
  d'autres, moins coûteuses, mènent au même endroit : le réseau reste donc connecté. Pas de cul-de-sac, et une route de plus
  là où deux routes seules feraient une épingle. Aux carrefours, les routes les mieux alignées continuent sans cassure, les
  autres arrivent en T ou en Y.
- **Les grands axes** relient des pôles espacés d'environ 18 km par le chemin le plus facile, qui évite les virages. **Voies
  ferrées et oléoducs** suivent les lignes de niveau d'un champ lent : ils ne s'arrêtent jamais et ne se croisent pas.
- **Les tracés** (`src/network-atlas.ts`) : `src/routes.ts` cherche le trajet le plus doux entre deux carrefours (`findWay`),
  à l'intérieur du losange propre à chaque liaison, si bien que deux routes ne se croisent qu'aux carrefours. Le profil ne
  dépasse jamais 8 % de pente (`gradeWay`). Environ 12 % des routes goudronnées passent à plus de 12 m du sol naturel.
- **Pas de couture** : chaque route, carrefour, ligne ou triangle est construit entier à partir de sa seule clé, puis gardé en
  cache. Les morceaux de terrain ne font que le lire. `prepare` avance ce travail par tranches de 1 ms à chaque image.
- **Familles de routes** (`FAMILIES` dans `src/network.ts`), tirées selon le relief : double chaussée, route simple, ensablée,
  abandonnée (des tronçons ont disparu), piste de rallye, piste de terre. L'ouvrage suit aussi le relief : tunnel sous une
  crête, viaduc au-dessus d'un creux, dans l'axe de la route. La voie ferrée traverse les montagnes en tunnel, l'oléoduc
  épouse les pentes.
- `src/atlas.ts` contient ce que tous les mondes partagent : l'aplanissement du sol sous les routes, les lignes électriques.
  `src/grid-atlas.ts` est l'ancien quadrillage, gardé pour les anciens liens. Des pistes desservent les installations à
  l'écart. Certaines mènent à des boucles de terre ou de bitume de plusieurs kilomètres.
- `node tools/test-network.mjs` vérifie tout cela sur six graines, et mesure ce qui reste d'un quadrillage : environ 38 % des
  routes dans la même direction à angle droit près, contre 78 % avant (un tirage au hasard donnerait autour de 33 %).
- **Thèmes** (`src/themes.ts`) : les districts voisins vont par groupes d'environ 8 km qui racontent la même chose,
  industriel, asséché, militaire, village fantôme ou presque vide. Le thème décide de la halte au bord de la route, du
  lieu principal et de l'ouvrage (`programmeOf`, le seul endroit où un site est choisi). Chaque désert a ses proportions
  (`themes` dans `src/biomes.ts`), et le relief pèse aussi : un lac de sel attire les bateaux échoués.
- **Pistes entre lieux** (famille `link`) : une liaison retirée du réseau dont les deux bouts ont le même thème revient
  parfois en piste, le plus souvent avec une ligne électrique.
- `node tools/test-sites.mjs` mesure la fréquence de chaque lieu et la ressemblance entre voisins.
- **La curiosité** (à partir de `gen=4`) compose ce que le hasard laissait faire :
  - `src/start-scenarios.ts` : huit débuts de partie (crête, descente, sortie de canyon, arche, village fantôme, route
    ensablée…), choisis parmi ceux que le relief permet ;
  - `src/experience.ts` : chaque zone entre les routes a un rôle (repère, secret, terrain de jeu, belvédère, histoire, raccourci…
    ou rien, pour respirer), différent de ses voisines. `STORIES` raconte la même histoire en trois scènes le long d'une piste ;
  - `src/formations.ts` : dix formations où l'on entre ou sur lesquelles on monte (cratère de météorite, montagne fendue,
    rampe naturelle, serpentine, cascade à sec, amphithéâtre…), et ce qui attend au bout (`visitOf`) ;
  - `src/place-variants.ts` : plusieurs versions de chaque lieu, choisies selon le terrain, et ce qu'on y fait au volant (`VERBS`) ;
  - `CHAINS` dans `src/themes.ts` : des lieux qui se suivent (puits, oléoduc, dépôt).
- `node tools/test-exploration.mjs` parcourt 40 mondes avec une caméra virtuelle et compare `gen=3` à `gen=4` : temps entre deux
  curiosités, répétitions, lieux où il y a quelque chose à faire, découvertes d'abord cachées par le relief.
  `node tools/check-places.mjs` roule dans les lieux et les formations du vrai jeu.
- `src/sites.ts` assemble les ouvrages et leur géométrie de collision. Les petits détails disparaissent
  au loin. Les nappes d’eau des oasis recouvrent un fond boueux peu profond.
- La mini-carte indique les routes, les pistes et les sites, avec une icône par type de lieu (`src/site-icons.ts`, icônes
  Tabler). Le nom du lieu s’affiche à l’approche.
- **M** (clic du stick gauche à la manette, ou clic sur la mini-carte) ouvre la **carte du monde** (`src/world-map.ts`) et met
  le jeu en pause. Glisser ou ZQSD pour se déplacer, molette pour zoomer, C pour revenir au véhicule. **Clic gauche** (A à la
  manette) : le véhicule est téléporté là, à l'arrêt, à l'endroit libre le plus proche (`travel` dans `src/main.ts`).
  **Clic droit** sur un lieu (X à la manette) : il devient la destination, ou cesse de l'être. `src/map.worker.ts` calcule d’abord les lieux et les routes, puis le relief. Contrôle :
  `node tools/check-map.mjs [dossier]`, et
  `node tools/check-travel.mjs [dossier]` pour les arrivées (ponts, tunnel, ruines, base…).
- **Décors en modèles 3D** : station-service, poteaux électriques, immeubles en ruine et wagons-citernes viennent de quatre
  packs Sketchfab. `node tools/build-sites.mjs [station|poles|ruins|train]` les allège et écrit `public/models/sites/`, avec
  jusqu’à trois niveaux de détail selon la distance (`PACKS` dans `src/site-models.ts`). Au loin, un immeuble est une boîte
  avec la photo de ses façades. Les collisions restent des boîtes simples, dans `src/sites.ts` : on bute contre les
  immeubles, on n’y entre pas. Les sources de la station (57 Mo) et du wagon (98 Mo) ne sont pas dans git : la commande
  pour les récupérer est en tête du script.
- **Lieux composés** (`src/places.ts`) : dépôt de carburant, casse, relais routier, barrage, camp, base, silo à missiles,
  radar, aérodrome, cimetière d'avions, avion écrasé, gare de fret, champ pétrolier, parc éolien, bateaux échoués,
  ossements, chantier de buses, usine de minerai, oasis. Chaque lieu est une liste de modèles du **kit** (`src/kit.ts`),
  dessinés par groupes avec trois niveaux de détail. Les objets légers (fûts, cônes, pneus, tôles) reçoivent un corps
  physique à moins de 150 m du véhicule (`src/kit-debris.ts`).
- `node tools/build-kit.mjs [props|places|vehicles|sky]` fabrique le kit depuis `assets/cc0/` (hors git, liste avec
  adresses et empreintes dans `assets/cc0/sources.json`). `node tools/shoot-kit.mjs planche.jpg [noms]` en fait une planche.
- **Ville en ruine** : environ un lieu principal sur treize, dans les groupes « village fantôme ».
  Jusqu’à seize immeubles de 32 à 78 m autour de deux rues en croix, dont un peu plus de la moitié
  penchent de 2 à 9°, avec des dalles tombées au pied (`ruin` dans `src/sites.ts`).
- **Lignes électriques** : le long des routes, un poteau tous les 50 m environ, jamais moins de six d’affilée
  (`POLES` et `poles` dans `src/atlas.ts`). Chaque poteau connaît le suivant et tend les câbles jusqu’à lui.
- `node tools/test-maps.mjs` vérifie les raccords du relief, le profil des routes
  et les collisions des structures. `node tools/test-roads.mjs` mesure l'écart entre les routes et le sol naturel, et leur
  pente.

## Décor

Plantes, rochers et objets viennent de Poly Haven. Ils sont placés à partir de la graine : un même désert a toujours
les mêmes arbres aux mêmes endroits. Le générateur réserve les routes et les sites avant de répartir ces objets.

- `src/scatter.ts` décide où pousse quoi, par ensembles : éboulis qui se raréfient en s'éloignant des falaises, buissons
  en file sur les berges des rivières à sec, arbres morts au fond des cuvettes, pneu et bidon près d'une épave. Les grandes
  plaines restent vides sur un kilomètre ou deux. `node tools/test-scatter.mjs` vérifie le nombre d'objets. `DENSITY` règle la quantité (0.12 ; 1 est très encombré), `CAMPS` la part des
  morceaux de 128 m où traînent des objets abandonnés.
- `src/props.ts` dessine, en deux niveaux de détail, et gère les chocs : un rocher de plus de 60 cm arrête le pick-up,
  un arbre est arraché, un buisson est écrasé.
- Les rochers prennent la teinte du désert où ils sont posés. Les cailloux de quelques centimètres sont dessinés dans la
  texture du sol (`stonesAt` dans `src/ground.ts`), jusqu'à 40 m : aucun objet en plus.
- `src/debris.ts` fait bouger tout ce qui est libre (caisses, barils, pneus, arbres arrachés).

`node tools/build-props.mjs [dossier de cache]` retélécharge les modèles, les allège et réécrit `public/models/props.glb`.

## À pied

Prickly Pete descend de son véhicule (`X`), marche, et y remonte. Tout est dans `src/player/` ; `player.ts` (`Hero`) sait dans quel état il est,
et le reste du jeu lui demande où est le joueur. Architecture, suivi et points à éprouver : [docs/plan-pete-a-pied.md](docs/plan-pete-a-pied.md).

| Action | Clavier et souris | Manette | Tactile |
|---|---|---|---|
| Descendre (sous 8 km/h), monter | X | Y maintenu, puis Y | porte |
| Sauter en marche | X maintenu | Y maintenu | porte maintenue |
| Marcher, courir | Z/Q/S/D, Maj | stick gauche, X | rond, pouce poussé dehors |
| Tirer ; maintenir pour enchaîner | clic gauche ou J | RT | barillet |
| Marcher lentement | Alt gauche | stick à peine penché | pouce à peine glissé |
| Regarder, zoomer | souris, molette | stick droit | un doigt, deux doigts |
| Sauter ; en l'air, ouvrir ou fermer le poncho | Espace | A | flèche |
| Se rouler en boule en marchant ou en l'air ; à l'arrêt sur du sable, prendre racine | Ctrl gauche ou A | B | cactus |
| Siffler le véhicule | G | croix droite | klaxon |
| Dernier endroit sûr | R | | pause |

- **Boule** : roulée par la physique, elle dévale les pentes et renverse ce qui est léger. Déclenchée moins de 250 ms avant le sol, elle
  rebondit sans perdre de vitesse.
- **Racines** : le vent ne le déplace plus, et les zombies l'oublient, sauf ceux qui l'ont vu faire à moins de 7 m.
- **Poncho** : avancer pique, reculer cabre. La hauteur est une réserve de vitesse ; sous 7 m/s, il décroche.
- **Véhicule laissé** : il finit sa course, puis s'endort à 85 m du joueur, parce que le sol n'a de collisions que près de lui. Sifflé de trop loin
  pour être vu, il revient derrière la caméra. Retourné, `X` le redresse.
- **Réglages** : `PACE` et `JUMP` (`locomotion.ts`), `ROLL` (`ball.ts`), `FLIGHT` (`glider.ts`), `EJECT`, `LANDING` et `ROOTS` (`player.ts`), `DOOR` et
  `RECALL` (`doors.ts`), `VIEW` (`camera.ts`), `STYLE` (`animation.ts`).
- **Modèle** : `node tools/build-pete-walking.mjs` redresse les pièces du Pete de firaira et leur donne 25 os (`public/models/pete-walking.glb`, 212 Ko ;
  les textures communes viennent de `pete.glb`). La marche n'est pas dans le fichier : elle est calculée à partir de la vitesse réelle.
- **Limites** : les portières ne s'ouvrent pas ; voyager par la carte ou changer de désert le remet au volant.

Vite lancé, `node tools/check-foot.mjs [partie…]` joue tout cela au clavier et à la manette (`OUT=dossier` garde les images, `CARS=0-8` choisit les
véhicules de la partie `cars`), et `SIZE=390x780 node tools/check-foot-touch.mjs` avec trois doigts.

### Le revolver

Un seul bouton : Pete dégaine, tire, enchaîne, recharge et range tout seul, et choisit qui viser. Six coups par barillet, des munitions sans
fin. Une balle abat un zombie, un Uruk-hai ou un Flétri ; il en faut deux pour une Mygale et trois pour une Betterave. Tout est dans `src/player/combat/` ; architecture, suivi et mesures :
[docs/plan-pete-revolver.md](docs/plan-pete-revolver.md).

- **Le geste** (*fanning*) : la détente reste enfoncée, et la main gauche arme le chien d'un revers à chaque coup. Le tir est décidé dans le
  pas de la physique, la main part avant lui : six coups en 0,97 s, à 20 comme à 120 images par seconde.
- **La visée** : distance, angle, menace, puis une ligne de vue pour les trois meilleurs. Rien n'est visé à travers un mur, une dune ou un
  véhicule. Sans ennemi, la balle part où regarde la caméra.
- **Pas de tir** au volant, en boule, sous le poncho, enraciné ou dans un menu. L'arme revient alors à la hanche avec ses cartouches.
- **Les décors** : caisses et objets légers bougent, et une construction de Gilbert touchée au bon endroit s'écroule en partie.
- **Réglages** : `GUN` (cadence, recharge : `revolver.ts`), `SIGHT` (portée, choix : `targeting.ts`), `FAN` et `DUEL` (gestes :
  `gun-animation.ts`), `BLOW` (force des balles : `combat.ts`), `hits` (résistance : `src/breeds.ts`).
- **Modèle** : `node tools/build-pete-revolver.mjs` découpe l'arme et le poing dans le Pete d'origine, et fabrique l'étui et la ceinture.
- **Scène d'essai** : Vite lancé, `http://localhost:5173/tools/lab/revolver.html` ralentit, fige, rejoue chaque geste et dit pourquoi un
  ennemi est choisi ou écarté.

`node tools/test-revolver.mjs` vérifie les règles sans navigateur. Vite lancé, `node tools/check-revolver.mjs [first|second|third|partie…]` joue
les situations de combat, `check-revolver-animation.mjs` mesure la main et dessine les planches, `check-revolver-touch.mjs` tire au doigt, et
`check-revolver-perf.mjs [images|parts|thousand]` donne le coût.

## Manette

Manette Xbox (ou toute manette reconnue « standard » par le navigateur), en même temps que le clavier : `src/gamepad.ts`.
Appuyer sur un bouton suffit pour que le navigateur la voie. RT/LT et le stick gauche sont progressifs, A ou RB = frein à
main, stick droit = regarder autour, Y = replacer (maintenu : descendre), Menu (☰) = pause, croix gauche = aide, Affichage = autre désert, croix droite = son. Elle vibre
aux chocs, en glisse et sur le gravier (pas dans Firefox). L'aide affiche les boutons de l'appareil utilisé.

## Tablette et téléphone

Sur un écran tactile, les commandes apparaissent d'elles-mêmes (`src/touch.ts`) : la direction sous un pouce, les pédales sous
l'autre. Un appui sur une touche du clavier ou de la manette les cache, un doigt sur l'écran les ramène.

- **Le décor d'abord** : commandes petites et transparentes, posées sur des zones d'appui plus larges qu'elles. Ce qui sert peu
  (changer de vue, replacer le véhicule) est dans la pause, les crédits du véhicule dans l'écran Crédits.
- **Direction** : progressive. Le rond reste en place ; un pouce qui déborde garde la direction à fond. Ou en inclinant l'appareil
  (`src/tilt.ts`) : 28° pour braquer à fond ; sans capteur, le rond reste affiché.
- **Pédales** : le pouce glisse de l'une à l'autre. En partant de l'accélérateur vers le boost ou le frein à main, il reste enfoncé.
  L'anneau du boost montre ce qu'il reste du méga boost : le boost normal n'a pas de réserve.
- **Compteur** : un seul bloc, compte-tours en bande. Le nombre de monstres éclatés n'apparaît que lorsqu'il change.
- **Paramètres** : direction, côté des pédales, taille et opacité (`src/touch-settings.ts`), visibles pendant le réglage.
- **Tailles** : tout part de `--fit` (écran) et `--control-size` (réglage), sur `body.touch` dans `src/style.css`.
- **Paysage** : un doigt regarde autour, deux doigts rapprochent ou éloignent. **Mini-carte** : ouvre la carte du monde, où un appui
  téléporte, un appui long choisit la destination et deux doigts zooment.
- Sur Android, « Mode Libre » et « Reprendre la partie » passent en plein écran, et couchent l'image sur un téléphone. Pas sur iPad : y glisser un doigt vers le bas quitte le plein écran.
- **Installer le jeu** : menu du navigateur → « Ajouter à l'écran d'accueil » (sur iPhone et iPad : Partager → « Sur l'écran d'accueil »). Il s'ouvre alors
  sans barre d'adresse (`public/manifest.webmanifest`). Icônes : `node tools/build-icons.mjs`. Pas de mode hors ligne.
  Sans bouton « recharger », c'est l'accueil qui propose « Mettre à jour » (`src/update.ts`) : le script d'entrée de la page en ligne n'a plus le même nom.
  Regardé à l'affichage de l'accueil et au retour dans l'application. Test : `npx vite preview`, puis `node tools/check-versions.mjs http://localhost:4173/`.
- Petits écrans : fin de `src/style.css`. Debout, le menu place le véhicule entre le titre et les boutons (`covered` dans `src/menu-camera.ts`).
- Les boutons réagissent au doigt posé (`onTap`), jamais à `click` : un navigateur n'en produit pas quand un autre doigt tient déjà Gaz.

`node tools/check-touch.mjs` pose de vrais doigts, plusieurs à la fois, sur une tablette simulée, et vérifie le menu et la conduite sur huit
tailles d'écran, au volant puis à pied (`OUT=dossier` garde les images, `CARD=1` passe par la carte graphique).

## Interface

`src/hud.ts` pilote le HUD (`index.html`, `src/style.css`), toujours avec des données réelles du jeu.

- `src/discovery.ts` : un lieu reste un « ? » sur la boussole, la mini-carte et la carte du monde tant qu'on ne s'en est pas
  approché (120 m de son bord). Son nom s'affiche alors, et il est retenu dans le navigateur, monde par monde (les 30
  derniers). Ce qui fait partie de la route (ponts, tunnels, échangeurs…) n'est jamais caché.
- `src/mission.ts` : la destination est facultative. On la choisit sur la carte du monde, et la choisir de nouveau la retire.
  Elle est écrite sous l'heure, épinglée sur la boussole (collée au bord quand elle est hors du bandeau) et sur la mini-carte
  (collée au bord du cercle). Entrer dans le lieu affiche « Arrivé ». Avec **Paramètres → Jeu → Suggérer une destination** (désactivé au
  départ), le jeu en tire toujours une, à 10 km au moins (14 au plus). `node tools/test-mission.mjs` vérifie l'ensemble.
- `src/journeys.ts` : les **virées**, de deux à cinq lieux à la suite, choisies sur la carte du monde (boutons, touches 1 à 3, Y à
  la manette). **Balade** fait une boucle par ce qui vaut le coup d'œil, **Vitesse** file le long des routes goudronnées,
  **Exploration** va d'un lieu inconnu à l'autre par les pistes (`RULES` : distance entre deux étapes, virage, goûts). La
  même demande au même endroit donne toujours les mêmes étapes, la suivante part ailleurs. La recherche, comme celle de la
  destination proposée, se fait dans `src/map.worker.ts` : elle prend une seconde au pire et ne bloque pas l'image.
- `src/compass.ts` : boussole avec le soleil, le départ (drapeau) et les lieux à moins de 2,5 km, avec leur icône de la carte et leur distance ;
  celui qu'on a en face dit son nom, s'il est découvert. `src/surroundings.ts` les demande à `src/map.worker.ts`, hors de la boucle du jeu.
- `src/speedometer.ts` : compte-tours rond, vitesse et rapport.
- `src/minimap.ts` : carte topographique orientée vers l'avant, qui montre plus loin quand on va vite, une courbe tous les 7 m, lits de rivière en clair.
- `src/menu.ts` et `src/menu-camera.ts` : menu d'accueil posé sur le vrai désert. La caméra tourne lentement autour du
  Raptor garé (angle de départ au hasard), puis « Mode Libre » démarre le moteur et l'emmène sans coupure jusqu'à la vue de
  conduite (par la portière en vue conducteur). Les commandes sont rendues à 2,1 s, la caméra arrive à 3 s.
  Depuis l'accueil, Échap reprend la route.
- **Paramètres** (`src/settings.ts`, `src/settings.css`) : sept catégories, tout est mémorisé. Une ligne (`.row`) est faite de vrais boutons radio
  (`toggle` : interrupteur, `choice` : flèches) ou d'un curseur (`slide`) ; le module qui possède le réglage écoute `input[name=…]`, l'habillage est
  en CSS. `data-help` : l'explication en bas du panneau, `data-default` : ce que remet « Réinitialiser ». Les profils graphiques (`PROFILES`)
  posent résolution, distance, décor et flou ; un autre mélange s'affiche « Personnalisé ». Les images par seconde affichées sont mesurées en
  conduite (`src/session.ts`). Vignettes des créatures : `node tools/build-creature-cards.mjs`.
  **Laboratoires** : une carte par entrée de `src/labs/list.ts`, la même liste que le portail `?labs` (images dans `public/labs/`, `node tools/build-lab-cards.mjs` pour celles qui ne sont pas dans `labs.html`).
- **Pause** : Échap (☰ à la manette, bouton Pause au doigt) fige tout sur place. P, R, H, V et B y font ce qui est écrit à côté des lignes.
  Quitter ne demande rien : « Mode Libre » reprend au même endroit. C'est un panneau de plus de `src/menu.ts` : les réglages sont les mêmes et se voient derrière. `settle()` (`src/main.ts`)
  est le seul endroit qui arrête et relance le jeu, que ce soit pour la carte, l'aide, la pause ou la photo. `drawStill()` redessine l'image figée
  quand un réglage change, puis plus rien n'est calculé.
- **Son coupé** (`src/mute.ts`) : touche B, pause ou Paramètres. Un dernier gain coupe tout, radio comprise, sans toucher aux volumes. Gardé d'une
  visite à l'autre (`raptor-drive:muted`) ; une icône le rappelle.
- **Mode photo** (`src/photo.ts`) : touche P ou pause, au volant comme à pied. Caméra libre à 60 m au plus, heure, zoom et inclinaison. L'image est
  un PNG d'au moins 2 560 points de long, sans interface et avec tous les effets, quel que soit le réglage de résolution ; sur téléphone, elle
  passe par le partage du système. Idées pour la suite : `docs/suite-photo.md`.
  `node tools/check-pause.mjs [url] [shots=dossier] [pause settings sizes foot sound photo pad touch]` vérifie la pause, les paramètres (six tailles d'écran), le son coupé et la photo.
- `src/regions.ts` : découpe le désert en régions nommées d'après leur terrain (erg, reg, sebkha, canyon…).
- **Commandes du moment**, en bas à gauche : quatre lignes au plus, choisies selon la situation, puis `H` « Toutes les commandes ».
  `src/control-hints.ts` décide quoi montrer (il ne lit que des faits, remplis dans `main.ts` et `player.ts`), `src/hint-list.ts` dessine.
  Réglage « Aide des commandes » : contextuelle, toujours visible ou minimaliste. Rien au doigt : les boutons suffisent.
  `node tools/test-hints.mjs` vérifie les règles sans navigateur ; Vite lancé, `node tools/check-hints.mjs [partie…]` les vérifie en jeu
  (`OUT=dossier` pour les captures, `SIZE=1366x768` pour l'écran). Conception et suivi : `docs/plan-aide-contextuelle.md`.
- « Comment jouer ? » (`src/help.ts`, touche `H`, ligne en bas à gauche ou accueil) met le jeu en pause et occupe tout l'écran. Les
  touches y allument le clavier, la souris ou la manette dessinés (`src/help-drawings.ts`) sans faire bouger le véhicule. Toutes les
  actions sont dans `src/help-actions.ts`. `node tools/check-help.mjs [url] [shots=dossier]` vérifie l'ensemble.
- Première partie (`src/tutorial.ts`) : quatre consignes, une à la fois, montrées une seule fois par navigateur (`raptor-drive:tutorial`).
- Polices Barlow, Barlow Condensed et Atkinson Hyperlegible (licence OFL), servies par le projet.

## Caisse

`src/body-lean.ts` fait pencher la caisse seule sur ses ressorts (roulis, plongée, cabrage), au-dessus de roues qui restent au
sol. Purement visuel : la physique garde son centre de gravité bas, donc le pick-up ne se retourne pas plus facilement.

À l'atterrissage, la caisse continue de tomber sur ses ressorts puis rebondit, et le choc s'entend. Les deux dépendent de la
vitesse de chute au contact du sol (`LANDING` dans `body-lean.ts`, `FALL` dans `audio/ears.ts`) et des roues qui touchent en premier.

Le volant est détaché du modèle au chargement et tourne avec la direction. L'œil du conducteur est `SEAT` dans `src/camera.ts`.

## Habitacle

- `src/cabin.ts` : compte-tours, vitesse et rapport sur les cadrans, station, morceau et heure sur l'écran central (dessinés sur les
  textures du modèle).
- `src/mirrors.ts` : les trois rétroviseurs filment l'arrière en basse définition, un seul redessiné par image. Orientation : `VIEWS`.
- `src/head.ts` : la tête du conducteur retarde sur le siège, plonge aux réceptions et tremble avec le sol. Coupé si le système
  demande moins d'animations.
- Dans cette vue, le HUD ne garde que la boussole, la carte et la vitesse en petit (règles `.cockpit` de `src/style.css`).

## Poussière

`src/dirt.ts` peint la poussière par calcul sur le pick-up, sans texture : bas de caisse, derrière les roues, hayon. Elle monte
en roulant et surtout en glissant, prend la couleur du sol traversé et ternit la peinture. `R` nettoie. Rythme : `ROLLING` et
`SLIDING` en tête de fichier.

## Son

Moteurs, pneus, vent, atterrissages et turbo sont calculés en direct (`src/audio/`). Les chocs et les zombies sont des enregistrements de
[Soundza](https://soundza.com), coupés et mis au même niveau par `node tools/build-sounds.mjs` dans `public/sounds/`. Ces fichiers ne sont pas sous la
licence du dépôt : ils ne servent que dans ce jeu (`public/sounds/SOUNDZA-LICENSE.txt`). Les trois sons de pneu ont été créés par IA.
Les voix des Uruk-hai (`uruk-*.mp3`) ne viennent pas de Soundza : le même script les tire du dossier `sounds/` du projet `uruk-hai`, 22 prises sur 89. Leur origine et leur licence ne sont pas notées.

Le revolver (`public/sounds/gun/`) est mixé par `node tools/build-gun-sounds.mjs` à partir de sons CC0 de Freesound et de sons de Soundza, sans IA : liste dans `public/sounds/gun/CREDITS.txt`.

- `motors.ts` : ralenti, zone rouge, boîte et rapports de chaque véhicule (la SV650 monte à 10 500 tr/min, le chariot à 2 800). Le compte-tours s'y adapte.
- `effort.ts` : à quel point le moteur force. La pédale demande, la route décide : côte, sable, glisse et vent l'alourdissent, la descente et les roues en l'air le soulagent.
- `drivetrain.ts` calcule le régime et le rapport engagé, pour le son et le tableau de bord. La physique arcade garde sa propre poussée.
  Cinq boîtes (`BOXES`) : automatique rapide, vieille automatique qui patine, manuelle (pied levé, coup de gaz au rétrogradage), séquentielle (allumage coupé 60 ms)
  et engins à régime régulé. La démultiplication finale se déduit de la vitesse de boost : le dernier rapport y est à 93 % de la zone rouge.
  Test sans navigateur : `node tools/test-drivetrain.mjs`. Dans le vrai jeu, après `npm run build` : `node tools/check-sound.mjs [véhicule…]`.
- `engine.ts` choisit comment est fabriqué le son du moteur et fond 25 ms d'un véhicule à l'autre. Trois façons :
  - `simulated.ts` : le **moteur simulé**, celui qu'on entend d'ordinaire. Cylindres, soupapes et ondes de pression dans les tuyaux sont calculés 96 000 fois par
    seconde, à partir de la fiche mécanique du véhicule : cylindrée, ordre d'allumage, longueur des collecteurs, silencieux, turbo. Le cœur est du C++ (`native/engine/`,
    adapté de FIRING ORDER) compilé en WebAssembly, un format que le navigateur exécute presque aussi vite qu'un programme natif.
    Les 17 véhicules à moteur thermique ont leur fiche dans `motors.hpp`. Chacun a aussi sa façon de s'emballer pendant le boost (`frenzyOf`) : pression du turbo,
    échappement ouvert avant le silencieux, admission, claquements, ratés.
  - `rawcommit.ts` : l'**ancien moteur**, un assemblage de sons de synthèse. Il prend le relais si le fichier ne se charge pas, si le navigateur ne sait pas l'exécuter, si la
    machine est trop lente à l'essai fait pendant le chargement (`simulator.ts`) ou si le son prend trop de retard en jeu (`synth.worklet.ts`). Il sert aussi les véhicules
    qui n'ont pas de fiche, ou `voice: 'raw'` dans `motors.ts`.
  - `turbine.ts` : les deux réacteurs du podracer. Le vélo n'a pas de moteur, seulement une chaîne et une roue libre (`chain.ts`), et des jambes qui s'emballent au boost.

  `?engine=raw` ou `?engine=simulated` dans l'adresse impose l'une ou l'autre synthèse. Le journal F8 dit laquelle joue, et pourquoi.
  Après `npm run build` : `node tools/check-engines.mjs` contrôle tous les moteurs (hauteur du son à 1 % près, niveau proche de l'ancien, plus fort en tirant que pied levé, changé par le boost, juste de toutes les places, aucun clic), `node tools/check-sound.mjs` les écoute dans le vrai jeu et provoque chaque retour à l'ancien moteur.

  **Changer un moteur simulé** : modifier sa fiche dans `native/engine/motors.hpp`, puis `node tools/build-engine.mjs` (Docker ; il l'étalonne et réécrit `src/audio/engine.wasm`, gardé dans git
  pour que la publication n'ait pas besoin du compilateur) et `node tools/level-engines.mjs` (le met au même niveau que l'ancien). `--reference` compare en plus le cœur à FIRING ORDER, échantillon par échantillon (une minute).
  Le ralenti et la zone rouge viennent de `motors.ts` : les changer demande aussi de reconstruire.

  **Préparation**, dans le labo seulement, rien dans le jeu : `fitted` (`motors.ts`) met le moteur d'un véhicule dans un autre, avec ses régimes ; la boîte et les roues restent.
  `Exhaust` et `native/engine/exhaust.hpp` changent l'échappement : silencieux, longueur des tuyaux, collecteurs inégaux, une ou deux sorties. Les niveaux restent ceux de l'échappement
  d'origine, pour qu'un pot libre soit vraiment plus fort : +2 dB sur la 308, +10 dB sur la DeLorean.
- `acoustics.ts` place l'oreille, pour les deux synthèses : derrière (l'échappement et l'écho du sol), devant (l'admission et le turbo), au volant (sourd, avec la
  résonance de la caisse, selon la cabine : rien sur une moto, presque tout dans le Raptor), à pied (à gauche ou à droite, plus faible au loin, étouffé
  derrière une dune ou un mur). Les pneus et le vent s'étouffent aussi dans l'habitacle.
- `synth.ts` : roulement et dérapage selon le sol, cailloux, vent, amortisseurs, freins, frottements et atterrissages.
  Niveaux et timbres des atterrissages : `MODES` et `THUMP`.
- `samples.ts`, `impacts.ts` : chargement et lecture des chocs enregistrés. Niveau de chaque matière : `LEVEL`.
- `ears.ts` : lit la physique et en tire les mesures envoyées au synthétiseur. Les chocs viennent des forces de contact
  de Rapier.
- `synth.worklet.ts`, `index.ts` : exécution sur le fil audio du navigateur, volume général (`VOLUME`).
- `scenarios.ts` : treize trajets types (démarrage, 0 → 100, dune, saut, rupteur…), les mêmes pour les outils et pour comparer deux versions.
  Après `npm run build`, `node tools/render-engines.mjs [véhicule…]` les joue sans navigateur et écrit WAV, spectrogrammes et niveaux dans
  `bench-results/audio/` ; `node tools/bench-audio.mjs` mesure le temps de calcul par bloc de 2,67 ms. Valeurs d'avant le nouveau moteur :
  `tools/lab/engines-before.json` et `audio-cost-before.json`.

**Labo audio** : [`?audio-lab`](https://guillaumehanotel.github.io/raptor-drive/?audio-lab) ouvre une page à part, sans charger le jeu (`audio-lab.html`,
`src/audio/lab/`). On y écoute chaque véhicule sur les mêmes trajets que les outils, ou régime, charge et rapport réglés à la main, de cinq places : derrière, devant, au volant, à pied, derrière une dune.
- « Simulé » et « Ancien » basculent d'une synthèse à l'autre pendant la lecture, sur le même trajet et à volume perçu égal (sinon le plus fort paraît toujours meilleur).
- « À l'aveugle » fait passer chaque véhicule dans les deux versions, appelées 1 et 2 sans dire laquelle est laquelle, puis donne les préférences, à copier.
- « Moteur » monte celui d'un autre véhicule, « Échappement » règle le silencieux, la longueur, les collecteurs et les sorties.
- « Mesurer » donne le temps de calcul de chaque moteur sur la machine, téléphone compris.

Test : `node tools/check-audio-lab.mjs`.

## Radio

`E` (ou `LB`) passe à la station suivante ; maintenu, il ouvre la roue des stations et ralentit le temps. La souris ou le
stick droit choisit, la molette ou la croix ↑ ↓ règle le volume, la radio se coupe en bas de la roue.

- Chaque station diffuse en continu, calée sur l'horloge : on arrive au milieu d'un morceau, et il a avancé quand on revient.
- `src/radio/player.ts` : lecture, grésillement au changement. `wheel.ts` : roue et fiche du morceau.
- Les morceaux et les logos ne nous appartiennent pas : ils restent dans `radio/`, **ni dans git, ni dans `dist/`**, et sont
  servis par `vite.config.mjs`. Sans ce dossier, le jeu tourne sans radio. Pour le recréer :

```bash
rsync -a rasp:Workspaces/raspberry/selfhosted/data/gta6/ radio/source/
rsync -a rasp:Workspaces/raspberry/selfhosted/data/gta6-radio/stations.json radio/
```

En ligne, le jeu ne peut pas embarquer les morceaux : il les lit sur le Pi, à `https://radio.guiguihub.ovh/`
(`VITE_RADIO_URL` dans `.env.production` ; en local, rien ne change). Le conteneur `gta6-radio` du Pi sert
`stations.json` et `source/<station>/…` en lecture seule, avec CORS ouvert à `https://guillaumehanotel.github.io` seulement
(à changer dans `selfhosted/media/gta6-radio/conf/files.inc` si le jeu est publié ailleurs).

**Ajouter une station ne demande rien ici** : déposer son dossier sur le Pi, dans `Workspaces/raspberry/selfhosted/data/gta6/`.
Un fichier `01 - Artiste - Titre.mp3` = un morceau, `cover.jpg` = le logo, `station.json` (facultatif) = la fréquence,
`{ "frequency": 105.9 }`. Le Pi refait `stations.json` toutes les 5 minutes (`build-stations.mjs`, dans le dossier du
conteneur) ; il y mesure la durée et le volume de chaque morceau pour qu'ils sonnent tous aussi fort.

**Retirer une station du jeu** : bouton en forme d'œil barré sur sa pochette, dans la page web ci-dessous. Elle passe dans
« Retirées de Raptor Drive », où elle s'écoute toujours et d'où on la remet. Le Pi l'enlève aussitôt de `stations.json` ; le jeu
en ligne la perd à son prochain chargement, cinq minutes plus tard au pire (cache). En local, relancer le second `rsync` ci-dessus.

### Page web

La radio s'écoute aussi sans le jeu, sur le réseau privé : https://radio.home.guiguihub.ovh (Tailscale) ou
`http://192.168.1.36:8800`. `radio.html` et `src/radio/web.ts` réutilisent `player.ts` : la page et le jeu jouent le même
morceau au même instant. Pour la modifier, `npx vite -c vite.radio.config.mjs` puis `/radio.html` (tout est lu sur le Pi,
et une station retirée l'est pour de bon). Elle lit `all-stations.json`, la liste complète, et `set-aside/`, les stations retirées (`set-aside.ts`).

La page s'appelle DEAD AIR et imite un autoradio : `tuner.ts` (bande FM), `display.ts` (afficheur), `knob.ts` (volume). Les
fréquences sont fictives et viennent du `station.json` de chaque station ; elles donnent l'ordre des stations sur la page. Une nouvelle station
sans fréquence se place seule dans le plus grand trou. `node tools/test-dial.mjs` vérifie le tout. Le vumètre lit le vrai son ; il
reste éteint sur les directs, car YouTube n'y donne pas accès.

L'onglet « Titres » (`details.ts`, adresse `/#titres`) liste les morceaux de chaque station, avec celui qui passe et ses vues YouTube.
La musique continue d'un onglet à l'autre. Les vues viennent de `views.json`, refait par le Pi chaque nuit (`build-views.mjs`, dans le
dossier du conteneur) ; si une vidéo est mal choisie, écrire la bonne dans `videos.json`, à côté de ce script.

Les six directs Lofi Girl viennent du lecteur YouTube intégré (`src/radio/live.ts`) : rien n'est téléchargé, et ils n'existent
pas dans le jeu. YouTube impose que sa vidéo reste visible. Si un direct devient « indisponible », la chaîne l'a relancé sous un
autre identifiant : le reprendre sur https://www.youtube.com/@LofiGirl/streams, puis republier.

Pour la publier :

```bash
npm run build:radio && rsync -a --delete dist-radio/ rasp:Workspaces/raspberry/selfhosted/data/gta6-radio/web/
```

## Modèles

`node tools/build-fleet.mjs` reconstruit les trois modèles suivants à partir des fichiers originaux de `assets/sketchfab/`. Les trois auteurs les ont publiés sous [licence CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- Le [tuk-tuk](https://sketchfab.com/3d-models/hw-xyz-school-detailed-draft-of-tuk-tuk-916b76665fb9458cac7473bd446cdd98) d’iraida a une roue directrice centrale et deux roues arrière indépendantes.
- L’[Ardis Verona](https://sketchfab.com/3d-models/bike-ardis-verona-28-99d6dce2e49e4ba185ac108ab044524d) d’oksana_grym a une fourche et un pédalier animés. Le cycliste accompagne le mouvement des pédales et du guidon.
- Le [Teemto Pagalies’ Podracer](https://sketchfab.com/3d-models/teemto-pagalies-podracer-4eff45899ada40bb920c5c744663db90) de Rafael Fernández Calvo (CC BY 4.0) garde ses hélices animées, l'arc entre les réacteurs est redessiné en éclairs (`src/lightning.ts`) et le reste suit la conduite (`src/pod.ts`) : les deux réacteurs tirent la cabine au bout de ses câbles, penchent dans les virages, s'écartent ou se resserrent, suivent chacun leur sol et ouvrent leurs volets au freinage. Visuel seulement, réglages en tête du fichier. Quatre rayons de suspension simulent la lévitation et deux turbines de synthèse légèrement désaccordées le sonorisent (`src/audio/turbine.ts`), réglées sur des mesures des podracers du film, sans aucun extrait. `node tools/render-podracer.mjs sortie.f32` les fait entendre sans lancer le jeu.
- Le [VW Van](https://sketchfab.com/3d-models/vw-van-718f8f0185bb4ce1b34242796b19418c) de jesseroberts a une carrosserie orange et blanche, des vitres transparentes et des roues séparées.

Les trois premiers modèles ont été redimensionnés et réorientés. La poussée et la vitesse maximale hors boost sont réglées par véhicule. La masse de simulation reste commune.

`node tools/build-cars.mjs [nom]` puis `node --experimental-strip-types tools/pack-cars.mjs` reconstruisent les voitures suivantes. Chaque morceau du fichier d’origine est reconnu à sa place, puis rangé dans une roue, le volant ou la carrosserie.

- La [Fiat Multipla 1998](https://sketchfab.com/3d-models/fiat-multipla-1998-3d-model-53cb07fa6a264cca811952c7ff3f3b38) de Betier Models (CC BY 4.0) a le volant à droite, comme le modèle. Elle passe de 1,2 million à 232 000 triangles.
- La [Chevrolet Impala 1967](https://sketchfab.com/3d-models/chevrolet-impala-1967-supernatural-cb03ce730658410499f084c493f142bd) de Negrin (CC BY 4.0) garde sa texture ; ses vitres sont retrouvées par la transparence de l’image.
- Le Sandshark de Little Pancake (CC0 d’après l’attribution jointe à son fichier) vient de `assets/private/sandshark_v2.glb`. `node tools/build-sandshark.mjs` puis `node --experimental-strip-types tools/pack-cars.mjs` le reconstruisent : remis à l’échelle et d’aplomb, roues avant redressées, volant gauche mobile autour de son propre axe, vitres des phares et des feux séparées. Pete est assis à gauche.
- La Nissan 200SX S13 vient de `assets/private/nissan-200sx-s13.glb`, gardé hors de git. Le fichier annonce « Little Pancake, CC0 », mais c’est le modèle
  de [LOWpolyMartin](https://sketchfab.com/3d-models/nissan-200sx-s13-151053ad7e0a4fcf944a7b523722dad6) (payant, licence « Editorial »), aussi republié en
  [CC BY 4.0](https://sketchfab.com/3d-models/nissan-200sx-s13-8e22aab8689e45f5b587cbb393986905) par Dakta.Grower.Nzl. Livrée tout ouverte, elle est refermée
  par le script (portières, capot, hayon) et perd son moteur : 711 000 → 104 000 triangles. Ses phares escamotables (nœud `popups`, angle dans ses `extras`) se
  lèvent à la nuit tombée (`src/lights.ts`).
- Le Dune Hopper n’est plus au garage : son modèle et sa vignette attendent dans `assets/parked/`. Les remettre dans `public/models/` et `public/thumbnails/` suffit
  à le ramener, avec ses réglages restés dans le code.
- La DeLorean est publiée, mais l’auteur et la licence de son fichier sont inconnus. Le modèle est en vol : ses roues sont redressées pour rouler et se recouchent pendant les sauts.

- La [2CV Charleston](https://sketchfab.com/3d-models/free-2cv-charleston-1986-abdb2d11268b405c90b117e0992693ee) de MaximePages (CC BY 4.0) garde ses textures. `node tools/build-citroen.mjs` la retourne, la ramène à son empattement réel (2,40 m), redresse les roues avant, sépare le volant et rend la carrosserie opaque (`--list` affiche les pièces du fichier).
- La Peugeot 205 GTI, le chariot élévateur et la nacelle Manitou de Little Pancake (CC0 d’après l’attribution jointe aux fichiers) viennent de `assets/private/`, sans couleurs : `node tools/build-workshop.mjs` peint chaque pièce (`PAINTS`), puis `node --experimental-strip-types tools/pack-cars.mjs` les compresse. La 205 est ramenée à son empattement réel (2,42 m), roues avant redressées. Le chariot braque à l’image avec ses roues arrière (`REAR_STEER` dans `src/vehicle.ts`), la physique restant celle des autres. La nacelle est réduite à 80 %, reçoit les roues du chariot et des feux, et son pilote conduit debout dans le panier ; sa flèche et les fourches n’arrêtent pas les obstacles.
- La [Suzuki SV650](https://sketchfab.com/3d-models/2020-suzuki-sv650-motorcycle-f087d91981284d118e433aab36c6bccd) de johnnokomis (CC BY 4.0) est le scan d’une vraie moto sur sa béquille : une seule peau d’un million de triangles. `node tools/build-sv650.mjs` la redresse, découpe la fourche, retire la béquille et refait chaque roue en répétant cinq fois le cinquième que rien ne cachait. Sa fourche tourne autour de l’axe incliné de la vraie (`axis` dans les `extras` du nœud `fork`, lu par `src/vehicle.ts`) ; sans cette valeur, une fourche tourne à la verticale.

- `public/models/landcruiser.glb` est un Toyota Land Cruiser J78 Troop Carrier de voyage entièrement modélisé pour ce projet, d’après des photos : aucun modèle d’origine. `node tools/build-landcruiser.mjs` puis `node --experimental-strip-types tools/pack-cars.mjs` le reconstruisent dans Blender : `tools/blender/troopy.py` (la voiture), `expedition.py` (tente de toit, auvents, snorkel, élargisseurs, plaques de désensablage, roues de secours), `landcruiser.py` (peinture, ombres douces, export), `kit.py` (les outils). Autocollants, compteurs et plaques sont des dessins originaux ou fictifs (`landcruiser-decals.svg`, `landcruiser-dials.svg`) ; TR-000-PY n’est pas une immatriculation attribuable. Toyota et Land Cruiser sont des marques de Toyota, sans lien avec ce projet. Options : un dossier pour les images de contrôle, `draft` pour voir les formes seules (`assets/landcruiser-draft.glb`), `only=left,nose` pour choisir les vues. La scène est gardée dans `assets/landcruiser.blend` (hors git).

- `public/models/barbie.glb` est une décapotable Barbie rose chromée, un jouet, entièrement modélisée pour ce projet d’après six photos : aucun modèle d’origine. `node tools/build-barbie.mjs` puis `node --experimental-strip-types tools/pack-cars.mjs barbie` la reconstruisent dans Blender : `tools/blender/barbie_body.py` (les formes et leurs cotes), `barbie.py` (peinture, ombres douces, export), `barbie-decals.svg` (autocollants, tracés sur les photos), `kit.py` (les outils). Mêmes options que le Land Cruiser : un dossier pour les images de contrôle, `draft`, `only=`. Les photos restent hors du dépôt ; quand elles sont là avec la place de chaque prise de vue (`assets/private/barbie/cameras.json`), les images `A` à `F` se superposent à elles. Le côté droit est le reflet du gauche ; dessous, plancher et tableau de bord, que les photos ne montrent pas, sont inventés. Barbie est une marque de Mattel, sans lien avec ce projet.

- `public/models/peugeot.glb` est une adaptation de [2022 | Peugeot 308](https://sketchfab.com/3d-models/2022-peugeot-308-0d9c9c265bec42678bfc269c1a8cebc3) de kevin (sohyalebret), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Lancez `node tools/build-peugeot.mjs` pour reconstruire le modèle depuis le GLB original. Le script ajuste l’échelle, sépare les roues et le volant, adapte les matériaux et réduit les textures.
  La 308 partage la force motrice du Ford. Sa caméra, ses roues et son volume de collision suivent ses propres dimensions.

- `public/models/ranger.glb` : le modèle du jeu, un Ranger Raptor avec l'intérieur du F-150 Raptor mis à ses dimensions.
  Carrosserie `body` + quatre roues `wheel_FL`, `wheel_FR`, `wheel_RL`, `wheel_RR` (avant/arrière, gauche/droite),
  pivot au centre du moyeu. Avant = +Z, gauche = +X, sol à Y = 0.
- `assets/ranger-game.blend` : la scène Blender qui produit ce .glb.
- `assets/ranger-detailed.blend` : la même avant allègement (1,54 million de triangles au lieu de 0,7).
- `assets/ranger-source.blend` : l'import d'origine à l'échelle réelle, avant découpe.
- `assets/raptor-*.blend` : le F-150 d'origine, d'où vient l'intérieur.

Pour réexporter : ouvrir `ranger-game.blend`, sélectionner `body` et les quatre `wheel_*` avec leurs enfants,
File → Export → glTF 2.0, format .glb, « Selected Objects » coché.

Le jeu retrouve les pièces par le nom de leur matériau : `Feux_red_light` et `Feux_stop` (freins), `Feux_blanc` (recul),
`Phare_blanc` et `Phare_optique` (phares), `Miroir` (les trois rétroviseurs), `Vitres`, `Interieur_speed` (compteurs),
`Interieur_consol` (écran). Au chargement, `src/vehicle.ts` détache le volant, repéré par sa position (`STEERING`).

## Réglages

Tout est dans `src/profiles.ts`. `TUNING` décrit la conduite du Ranger (masse, suspension, adhérence, puissance, braquage), et
`PROFILES` ce qui change pour chacun des dix-sept autres : la 2CV se couche et rebondit, l'Impala glisse sans fin, la 200SX part en
travers au moindre coup de volant, le chariot élévateur tourne avec ses roues arrière.

- **Forces et masse** : les forces sont écrites pour 2 200 kg et suivent la masse. Alléger un véhicule ne le rend pas plus rapide, il
  est seulement plus secoué par les chocs.
- **Roulis** (`lean*`) : pour l'œil seulement, la physique ne penche pas. Au-delà de 15°, la caisse se décolle des roues.
- **Méga boost** : calculé d'après le boost du véhicule, sans dépasser celui du Ranger.
- **Banc d'essai** : `node tools/test-vehicles.mjs` mesure les dix-huit en quelques secondes (accélération, freinage, virages, dérapage,
  bosses, côte, figures) sur une page vide, sans charger le désert. `CAR=citroen TUNING='{"leanRoll":2}'` essaie une valeur,
  `AGAINST=avant.json` montre ce qui a changé. Il échoue si deux véhicules se conduisent presque pareil.
- **Notes du garage** : `RATINGS=1 node tools/test-vehicles.mjs` les recalcule dans `src/ratings.ts`. À relancer après un réglage.

Les valeurs qui suivent sont celles du Ranger.


- **Dérapage** : Espace + une direction au-dessus de 25 km/h le lance, l'accélérateur le tient. L'adhérence
  lâche peu à peu (`driftIn`) et l'angle grandit avec elle. La direction choisit
  l'angle (`driftAngle*`) et le rayon (`driftCurve*`) ; contre-braquer ou lâcher l'accélérateur en sort. L'angle est
  asservi (`holdSlide`) : le camion ne part pas en tête-à-queue.
- **Sauts** : `GRAVITY` vaut 14 au lieu de 9,81. En vol, le camion se remet à plat et les touches l'inclinent d'un angle
  limité (`air*`). `bumpStop` retient les grosses réceptions, sinon les ressorts laissent le camion passer sous le sol.
- **Vitesse** : environ 190 km/h sur le sable et 205 sur sol dur à plat, plus en descente. C'est l'équilibre entre
  `engineForce` et `sandDrag*` ; `topSpeed` est seulement la vitesse où le moteur ne pousse plus. Le champ de vision
  s'élargit avec la vitesse (`FOV` dans `src/camera.ts`).
- **Boost** : illimité, tant que la touche est tenue ; environ 295 km/h. Il pousse tout le pick-up dans le sens de sa trajectoire
  (`boostPush`), sans dépendre de l'adhérence, avec un coup au départ (`boostKick*`). Il ne pousse ni contre une
  falaise, ni pendant un freinage. En l'air il pousse aussi, à plat dans le sens de la trajectoire : le saut va plus loin
  (148 m au lieu de 80 sur le saut du test), sans monter ni piquer. Effets : `src/flames.ts` (flammes), `src/speed-blur.ts` (flou des bords, vue extérieure
  seulement, réglable dans les paramètres), `BOOST` dans `src/camera.ts`, `BOOST_LEVEL` dans `src/audio/synth.ts`.
- **Direction** : le braquage maximal est calculé pour demander toujours la même force en virage (`cornering`). Au-delà de 40 m/s, `fastAssist` ajoute de la force avec la vitesse, sinon un véhicule très rapide ne tournerait presque plus.
- **Chocs** (`src/audio/impacts.ts`) : chaque matière a deux ou trois enregistrements (caisse, arbre, buisson, bidon, jerrycan, pneu, roche, tôle), jamais
  le même deux fois de suite, à une hauteur un peu différente ; un coup faible est plus sourd et plus court. Un gros choc de tôle casse aussi du verre. `node tools/render-impacts.mjs sortie.f32` les fait entendre sans lancer le jeu.
- **Tenue au sol** : à grande vitesse, une force plaque le véhicule au relief après une petite bosse (`hug*`), les vrais sauts sont plus
  lourds (`leapPull`, sauf pendant une figure) et la direction fait tourner en l'air au lieu de rouler sur le côté (`airTurn*`).
  Le podracer suit le relief de bien plus haut (`pod*`). `node tools/measure-bumps.mjs` mesure le temps passé en l'air.
- **Touches tenues** : S tenue depuis le tremplin lance le salto arrière ; Z et Q/D seulement si le vol dure assez pour un tour
  complet (`FREE.wholeTurn`) et sans boost.

### Arches

Passer sous une arche, au volant et dans n'importe quel véhicule, le lance à 666 km/h pendant 6,6 s (`RUSH` dans `src/vehicle.ts`).
On ne garde que la direction ; le temps restant s'affiche avec les figures. Une autre arche relance le compte, un choc
frontal ou un tonneau l'arrête. Ensuite le véhicule revient doucement à sa vitesse. `node tools/check-arches.mjs [véhicules…]` le vérifie en jeu.

### Physique « Libre »

Deux physiques au choix dans « Paramètres ». **Libre** est celle de départ (tant que « Default » n'a pas été choisie). Elle
partage la conduite au sol de **Default**, décrite ci-dessus, et change le reste ; ses réglages sont dans `FREE` de
`src/handling.ts`.

- **Méga boost** : un salto complet (avant ou arrière, à 30° près) posé sur les roues donne 15 s pendant lesquelles le boost
  pousse plus fort et jusqu'à 500 km/h (`megaBoost*` dans `TUNING`, `src/profiles.ts`). Le temps restant s'affiche avec les figures. Retomber sur
  le toit ou le flanc ne donne rien, un tonneau non plus. Le tour complet demande environ 3,6 s en l'air.

- **Figures en l'air** : S salto arrière, Z salto avant, Q/D tonneau, Espace + Q/D vrille à plat. Une pression courte incline
  un peu (`spinUpTap`), maintenir fait tourner de plus en plus vite, le tour complet demande un très grand saut (`spinUpHeld`, `spinUpTime`, `flipRate`, `rollRate`). L'accélérateur
  ou la direction déjà tenus sur la bosse ne comptent pas : il faut les relâcher puis rappuyer.
- **Touches relâchées** : à moins de `assistAngle` de la pente, le pick-up s'aligne seul pour se poser ; au-delà, il continue de tourner.
- **Retombé sur le toit ou le flanc** : il glisse un instant (`rightingDelay`, `bodyFriction`) puis roule sur ses roues, nez dans le
  sens de la marche (`Righting`).

`node tools/test-physics.mjs` joue une série de sauts et de retournements dans les deux physiques, sans affichage, et donne les
angles parcourus. `FREE='{"flipRate":6}' node tools/test-physics.mjs` essaie d'autres valeurs.

## Performances

Les mesures initiales sur Intel UHD 620 en 1080p indiquaient un coût élevé par pixel.
En mode Auto, le jeu réduit la résolution interne de 100 à 50 % sur chaque axe au-delà
de 22 ms par image en moyenne, mais seulement si la carte graphique en est la cause
(plus de 17 ms à elle seule) : une image plus floue n’aide pas un processeur en retard. Il
remonte dès qu’elle a de la marge. Si le navigateur ne donne pas ses temps, la durée des
images décide. Contrôle : `node tools/test-resolution.mjs`.
L’interface HTML garde sa résolution native.

Le jeu calcule une fois au démarrage le masque des nuages et deux textures du sol.
Le vent déplace le masque et la lumière continue d’évoluer avec l’heure. Les reliefs
fins des falaises s’estompent entre 160 et 300 m, les strates restent visibles.
Les traces utilisent les deux canaux d’une texture RG8 et le shader ignore les
lectures hors de leur zone. Le véhicule conserve son matériau PBR.

Chaque caméra filtre les instances lointaines et les ombres au sol selon son
champ de vision. Les objets proches restent disponibles pour le calcul des ombres
du soleil, même derrière le véhicule. Le jeu vérifie aussi la boîte englobante
des parcelles et des formations rocheuses pour éliminer celles qui sortent du cadre.

Le sol a trois niveaux emboîtés de feuilles de 65 × 65 points : 128 m à 2 m par carré
autour du véhicule, 256 m à 4 m, puis 512 m à 8 m. Un seul worker (`src/survey.ts`)
calcule chaque point du monde une fois, dans l’ordre des plus en retard ; ce qui est posé
sur le sol arrive à part, par carrés de 128 m. Un niveau se fond dans le suivant avant
de disparaître, et des jupes cachent les raccords (`src/ground.ts`, `src/terrain.ts`).
Dans chaque feuille, `src/facets.ts` ne garde que les triangles dont l’absence se verrait
à cette distance : tous à moins de 32 m, puis de moins en moins sur ce qui est plat.
Le véhicule perd de même les triangles plus petits qu’un point (`src/lighten.ts`).
Le menu ne prépare d’avance que le véhicule suivant, le précédent et celui que vise la souris, une matière à la fois. Les
fichiers des autres se téléchargent un par un et restent sur le disque (`stock` dans `src/loading.ts`).

Le terrain partage trois shaders entre toutes les parcelles. Au-delà de 130 m
de profondeur, le shader intermédiaire omet le grain, les cailloux et les fissures
du sel. Au-delà de 300 m, le shader lointain omet aussi les rides du sable et le
microrelief des falaises. La profondeur du point le plus proche détermine le shader
de la parcelle entière. La zone des traces de pneus conserve le shader détaillé.

Règles à suivre pour tout ajout : `.claude/skills/performance/SKILL.md`. Suite prévue : `docs/suite-perf.md`. Toutes les idées, faites ou non : [`docs/idees.md`](docs/idees.md).

### Mesurer une partie

Ajouter `?perf` à l’adresse pour afficher les temps d’image en millisecondes,
les percentiles p50, p95 et p99, la résolution interne, les appels de dessin et les
triangles de toutes les passes. Le p95 indique le temps sous lequel se situent 95 %
des images. Le relevé est aussi disponible dans `window.__perf`.

Les temps GPU utilisent `EXT_disjoint_timer_query_webgl2`. La passe `daylight` inclut
les mises à jour ponctuelles des reflets, `scene` inclut les ombres. Consulter
`passMs` pour voir les pics et `gpuSamples` pour connaître le nombre de mesures valides.
Sans extension, le temps GPU vaut `null`. Les compteurs de géométries et textures
indiquent le nombre de ressources suivies par Three.js, sans estimation des octets de VRAM.

### Rouler à 300 km/h

`?bench=ride` joue le vrai jeu à l’heure de l’horloge, sur dix kilomètres toujours
identiques : du désert ouvert, une frontière entre deux déserts, puis une zone dense
en lieux. Le véhicule est là où il doit être à chaque instant, même quand les images
sont en retard. C’est donc ce parcours qui dit si une machine tient le rythme, alors
que les scènes ci-dessous comparent des images. Le relevé se télécharge à l’arrivée
et reste dans `window.__ride`.

| Paramètre | Effet |
|---|---|
| `length`, `speed`, `still` | Mètres à parcourir, km/h, secondes à l’arrêt avant le départ (10 000, 300 et 5) |
| `view`, `scale`, `hour`, `seed` | Distance de vue, résolution interne (fixe, ou `auto`), heure et désert (1 200, 0.5, 16 et 177) |
| `car` | Véhicule (`landcruiser`) |
| `workers` | Nombre de workers du terrain |
| `slow=4` | Chaque morceau de terrain prend quatre fois plus de temps |
| `terrain=ready` | Tout le terrain est calculé avant le départ : ce qui reste quand il ne coûte plus rien |
| `render=no-ground` | Retire une famille : `no-ground`, `no-props`, `no-sites`, `no-vehicle`, `no-sky`, `no-spray`, `no-zombies`, `no-events` |
| `hostiles=classic` | Zombies et Uruk-hai à la place du Chiendent, qui est la population du parcours depuis le 26/12/2026 : à ajouter pour comparer avec une version plus ancienne |

`npm run ride` alterne plusieurs versions ou réglages et compare leurs passages :

```sh
VARIANTS="avant@/chemin/vers/un/autre/dist apres apres-1-worker?workers=1" RUNS=3 npm run ride
```

Un passage pendant lequel d’autres programmes ont pris plus de 25 % du processeur est refait.
Un écart n’est affiché que si les passages ne se recouvrent pas, sinon le rapport
indique `≈`. Il note aussi la part du processeur prise par les autres programmes.

`npm run measure` lance toute la série de mesures sur un PC, depuis un terminal de son
bureau et branché sur le secteur, et écrit un seul fichier dans `bench-results/measure/`.
Les séries qui comptent le plus passent en premier ; elle s’interrompt et se reprend avec
la même commande.

Depuis WSL, `INTEGRATED=1` prend la petite puce graphique du processeur à la place de la
carte, et `CORES=2` ne laisse que deux processeurs logiques à Chrome : de quoi comparer
deux versions sur un PC modeste, pas prédire ses images par seconde.

### Rejouer une scène

Ouvrir par exemple `?bench=cliffs&scale=0.75` puis télécharger le JSON à la fin.
Les scènes sont `dunes`, `cliffs`, `salt`, `drive`, `cabin`, `sunset`, `night` et `storm`.
Les deux scènes de conduite accélèrent en ligne droite. La tempête revient sur
le même terrain. La distance est fixée à 1 200 m et le ratio de pixels de l’écran à 1.
Les paramètres `seed` et `hour` permettent de changer le désert et l’heure de départ.

Chaque image avance la simulation de 1/60 s pour comparer les mêmes instants.
Par défaut, 180 images de chauffe précèdent 1 800 images mesurées, soit 30 secondes
simulées. La durée réelle dépend de la machine. Utiliser `warmup` et `frames` pour
raccourcir la séquence. Revenir à une adresse sans `bench` pour reprendre le jeu.

| Paramètre `render` | Effet |
|---|---|
| `reference` | Nuages et sol procéduraux, détails complets, traces RGBA, ancien filtrage des objets |
| `all-props` | Envoie toutes les instances du décor à chaque caméra |
| `wide-bounds` | Utilise uniquement les sphères englobantes des parcelles |
| `single-ground` | Utilise le shader de proximité partout en conservant les transitions existantes |
| `live-clouds`, `live-ground`, `full-detail`, `old-tracks` | Désactive séparément chaque optimisation |
| `no-clouds`, `flat`, `no-tracks`, `no-shadows`, `no-mirrors` | Isole le coût de chaque effet |
| `diffuse` | Essaie un éclairage Lambert sur le terrain |
| `small-shadows`, `small-reflections`, `linear` | Ombres en 1 024², capture des reflets en 128² ou traces sans anisotropie |
| `no-aa`, `sharp` | Désactive le MSAA ou le remplace par une reconstruction avec accentuation adaptative |

Combiner les options avec une virgule, par exemple `?bench=cabin&scale=0.75&render=sharp,diffuse`.
Ces options fonctionnent aussi en conduite libre. Pour isoler le filtrage et les
trois shaders, comparer `VARIANTS="all-props,wide-bounds,single-ground default"`.
La commande `node tools/test-render.mjs` vérifie les changements de caméra,
la réutilisation des parcelles et les seuils des shaders sans lancer de navigateur.

### Comparer les variantes dans Chromium

Installer le navigateur de Playwright une fois avec `npx playwright install chromium`.
Construire le jeu avec `npm run build` avant chaque série. Exemple court sous Linux ou macOS

```sh
SCENES=cliffs SCALES=1 RUNS=1 WARMUP=30 FRAMES=120 HEADED=1 npm run bench
```

La commande `npm run bench` lance le serveur de prévisualisation local et compare
`reference` puis `default` en 1080p sur les huit scènes aux échelles 1, 0.75 et 0.5,
trois fois chacune. Prévoir au minimum 79 minutes à 60 images/s pour les 144 passages.
Pour cibler un effet, utiliser par exemple `VARIANTS="default live-clouds live-ground"`.
Les listes de scènes, variantes et échelles sont séparées par des espaces.
`WIDTH`, `HEIGHT` et `OUT` changent les dimensions et le dossier des résultats.
`CARD=1` utilise la vraie carte graphique depuis WSL (Chrome et Node doivent être installés sous Windows : passer par `/dev/dxg` a fait tomber WSL plusieurs fois), `DIST` un autre build à comparer, `SEED` un autre désert.

Le dossier `bench-results/` contient les captures sans interface du premier passage,
les mesures JSON et un rapport Markdown. Les percentiles du rapport sont les moyennes
des percentiles par passage. L’écart RVB compare la dernière image à celle de la
première variante. Contrôler aussi les transitions, les traces et le scintillement
en mouvement. Vérifier le périphérique indiqué dans le rapport avant d’interpréter
les gains. SwiftShader et llvmpipe effectuent le rendu sur le processeur.

## Crédits

Moteurs simulés (`native/engine/`, `src/audio/engine.wasm`) adaptés de [FIRING ORDER](https://github.com/Meenic/firing-order), © 2026 Meenic, [licence MIT](public/licenses/firing-order.txt).
Moteurs de secours adaptés de [Engine Sound Synth](https://github.com/rawcommit-dev/engine-sound-synth)
dans `src/audio/vendor/rawcommit.js`, © 2026 RawCommit, [licence MIT](public/licenses/rawcommit.txt).

Intérieur du camion : « Ford F150 Raptor » par David_Holiday, Sketchfab, licence CC BY 4.0, modifié (crédit obligatoire, affiché dans le jeu).

Carrosserie du Ranger Raptor (`assets/ford-ranger-raptor-blue.glb`) : auteur et licence à compléter, le fichier ne les contient pas.

Épaves de pick-up (`assets/sites/wreck/`) : « Rusty Abandoned Truck with Interior » et « Crashed Abandoned Truck » par [Rashad Ibrahimli](https://sketchfab.com/rashad-brahimli), Sketchfab, licence [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/), mises à l'échelle, allégées et recuites (crédit obligatoire, à afficher dans le jeu). Détail dans `assets/sketchfab/CREDITS.md`.

Décors, tous Sketchfab, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), allégés et adaptés : [Abandoned Gas Station](https://sketchfab.com/3d-models/abandoned-gas-station-723841490e264be39b2e3ca8e0a1df87) de Mondels, [Abandoned street lights pack](https://sketchfab.com/3d-models/abandoned-street-lights-pack-c853eca300e8435d8fe9206bcb524eda) de sergeilihandristov, [Pyramid of Menkaure](https://sketchfab.com/3d-models/pyramid-of-menkaure-giza-pyramid-complex-egypt-b03835b1723c4395a50d0a8c54861c6b) de PolarNick239 (relevé 3D : sol et ciel numérisés retirés, lumière égalisée), [Ruined buildings pack](https://sketchfab.com/3d-models/ruined-buildings-pack-free-download-690edb7d64b84df7bfeee3b54746d6eb) de tobiasherbers, [Abandoned Train Car](https://sketchfab.com/3d-models/abandoned-train-car-free-raw-scan-920706502b7b4bdf8641c02d453d9fb1) de Renafox.

Arbres, buissons, rochers et objets : [Poly Haven](https://polyhaven.com), licence CC0 (aucun crédit exigé).

Matières des villes du mode Aventure (`public/textures/architecture/`, préparées par `tools/build-skins.mjs`) : dalles, briques, bois, toile, métal, éclats d’enduit et sable sont dessinés par le script ; la croûte de l’enduit, la pierre, la falaise et la terre partent de quatre relevés de [Poly Haven](https://polyhaven.com), licence CC0, dont le grain a été repeint : [Sandstone Cracks](https://polyhaven.com/a/sandstone_cracks) (Rob Tuytel), [Rock Face 03](https://polyhaven.com/a/rock_face_03) (Dario Barresi, Rico Cilliers), [Cliff Side](https://polyhaven.com/a/cliff_side) (James Ray Cock, Jenelle van Heerden, Dario Barresi), [Dry Ground Rocks](https://polyhaven.com/a/dry_ground_rocks) (Rob Tuytel).

Véhicules abandonnés, trains, avions, bâtiments et objets des lieux, tous CC0 : [3DAssets.dev](https://3dassets.dev) (**modèles générés par IA** par ce catalogue), [Grab3D](https://grab3d.com), [3D Valley](https://3dvalley.com) (décors du film « Charge » de Blender Studio) et [Poly Haven](https://polyhaven.com). Liste complète, adresses et modifications : [docs/assets-evenements.md](docs/assets-evenements.md).

Voix de la radio, fabriquées par synthèse avec [Piper](https://github.com/OHF-Voice/piper1-gpl) puis filtrées : bulletins avec la voix « siwis », entraînée sur [The SIWIS French Speech Synthesis Database](https://datashare.is.ed.ac.uk/handle/10283/2353) (Université d'Édimbourg), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), crédit affiché dans le jeu ; appels avec la voix « gilles », CC0.

Trains, avions et hélicoptère : enregistrements de [Freesound](https://freesound.org), CC0, liste dans `public/sounds/world/CREDITS.txt`.

Revolver : le modèle vient du Prickly Pete de firaira ; les sons viennent de [Freesound](https://freesound.org) (CC0) et de [Soundza](https://soundza.com), liste dans `public/sounds/gun/CREDITS.txt`.

Icône « radio coupée » : [Tabler Icons](https://tabler.io/icons), [licence MIT](public/licenses/tabler-icons.txt).
