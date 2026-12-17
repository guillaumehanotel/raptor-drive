# Raptor Drive

Prototype de conduite : le Ford F150 Raptor dans un désert de dunes sans fin, avec quelques arbres, rochers et objets abandonnés à percuter.
three.js pour l'affichage, Rapier pour la physique (véhicule à rayons : une suspension par roue).

```bash
npm install
npm run dev      # http://localhost:5173
```

En ligne : https://guillaumehanotel.github.io/raptor-drive/. Chaque push sur `main` republie le jeu (`.github/workflows/pages.yml`).

Commandes : Z/↑ accélérer · S/↓ freiner puis reculer · Q/D ou ←/→ tourner · Espace frein à main · R remettre sur ses roues.

Caméra (comme dans Blender) : clic molette orbiter · Maj + clic molette déplacer · molette zoomer · C recentrer · V (ou B à la manette) vue conducteur.

## Désert

Monde infini généré par morceaux de 128 m, à partir d'une graine (`?seed=42` dans l'adresse). Recharger garde le même
désert, `N` en tire un nouveau sans recharger la page : une tempête de sable cache la vue (`src/sandstorm.ts`), le terrain et
l'heure changent derrière, et le pick-up ressort à la même vitesse dans un autre désert.

`src/worldgen.ts` suit la méthode de Minecraft 1.18 :

1. **Cinq cartes de bruit lentes et indépendantes** décrivent un lieu : altitude, érosion, quantité de sable,
   étrangeté (son zéro dessine les lits de rivière), chaleur (sable pâle ou rouge).
2. **Des courbes** (`ALTITUDE`, `RUGGED`, `WORN`, `SAND`, `MESA`) les traduisent en relief. Pour changer le caractère du
   monde, c'est là qu'il faut toucher.
3. **Les régions ne sont jamais choisies, elles sont dosées** : dunes, gravier, sel et roche sont quatre poids, donc tout
   se fond sans frontière nette.

Autres techniques : bruit fractal et déformation de domaine (`src/noise.ts`), bruit de Worley pour fendre les mesas et
craqueler le sel, érosion thermique (le sable trop raide glisse jusqu'à environ 33°), densité 3D pour les arches et les
rochers-champignons (`src/landmarks.ts`), impossibles avec une simple carte de hauteurs. Pas d'érosion hydraulique : elle
demande de simuler l'eau sur toute une région, ce qui ne se découpe pas en morceaux indépendants.

- `src/worldgen.worker.ts`, `src/terrain.ts` : calcul en arrière-plan jusqu'à la distance de vue (`VIEW_DISTANCES` : 1 200 m par défaut, de 600 à 2 000 m dans « Paramètres »), sol simplifié au loin (`DETAIL`), brume qui cache ce qui charge encore, recyclage derrière le camion,
  collisions créées seulement à moins de 100 m.
- `src/ground.ts` : aspect des sols, ombres précalculées, relief des ornières.
- `src/sun.ts` : place du soleil par calcul astronomique (latitude, jour, heure ; nord = -Z).
- `src/daylight.ts` : l'heure avance (`PACE` : environ 29 min pour un jour complet, ralenti autour du lever et du coucher : `GOLDEN`) et entraîne le ciel, la
  lumière, la brume, les reflets, la lune et les phares. Départ à une heure au hasard, ou `?hour=19` dans l'adresse.
- Ombres du relief : chaque point du sol garde l'heure où le soleil l'atteint et celle où il le quitte (`bakeLight` dans
  `src/worldgen.ts`). Les ombres tournent ainsi toute la journée sans rien recalculer.
- `src/tracks.ts` : traces de pneus sur 160 m, visuelles seulement. `src/spray.ts` : projections. `src/sky.ts` : ciel
  dont les couleurs dépendent du côté du soleil (palettes par hauteur du soleil : `MOODS` dans `daylight.ts`), nuages
  d'altitude, et brume de la même couleur que le ciel derrière elle (`linkSky` sur chaque matière du décor).
  Le ciel est dessiné après le sol, sur le plan du fond : la carte graphique saute ses nuages, coûteux, partout où le
  sol les cache.
  `src/glare.ts` : éblouissement du soleil bas, coupé par le relief et le camion.
- Effet du sol sur la conduite : `sandDrag*`, `firmGroundDrag`, `sideGrip*`, `climbSlope` et `wallSlope` dans `TUNING`.

## Décor

Plantes, rochers et objets viennent de Poly Haven. Ils sont placés à partir de la graine : un même désert a toujours
les mêmes arbres aux mêmes endroits. Le désert reste volontairement presque vide.

- `src/scatter.ts` décide où pousse quoi. `DENSITY` règle la quantité (0.12 ; 1 est très encombré), `CAMPS` la part des
  morceaux de 128 m où traînent des objets abandonnés.
- `src/props.ts` dessine, en deux niveaux de détail, et gère les chocs : un rocher de plus de 60 cm arrête le pick-up,
  un arbre est arraché, un buisson est écrasé.
- `src/debris.ts` fait bouger tout ce qui est libre (caisses, barils, pneus, arbres arrachés).

`node tools/build-props.mjs [dossier de cache]` retélécharge les modèles, les allège et réécrit `public/models/props.glb`.

## Manette

Manette Xbox (ou toute manette reconnue « standard » par le navigateur), en même temps que le clavier : `src/gamepad.ts`.
Appuyer sur un bouton suffit pour que le navigateur la voie. RT/LT et le stick gauche sont progressifs, A ou RB = frein à
main, stick droit = regarder autour, Y = replacer, Menu = aide, Affichage = autre désert, croix droite = son. Elle vibre
aux chocs, en glisse et sur le gravier (pas dans Firefox). L'aide affiche les boutons de l'appareil utilisé.

## Interface

`src/hud.ts` pilote le HUD (`index.html`, `src/style.css`), toujours avec des données réelles du jeu.

- `src/compass.ts` : boussole avec le soleil, le départ (drapeau), les arches et les rochers-champignons, et leur distance.
- `src/speedometer.ts` : compte-tours rond, vitesse et rapport.
- `src/offroad.ts` : silhouettes qui penchent avec le pick-up, roues au sol, adhérence ; visible en pente, en glisse, en l'air
  ou quand le sol change (seuils en tête de fichier).
- `src/minimap.ts` : carte topographique orientée vers l'avant, qui montre plus loin quand on va vite, une courbe tous les 7 m, lits de rivière en clair.
- `src/menu.ts` et `src/menu-camera.ts` : menu d'accueil posé sur le vrai désert. La caméra tourne lentement autour du
  Raptor garé (angle de départ au hasard), puis « Jouer » démarre le moteur et l'emmène sans coupure jusqu'à la vue de
  conduite (par la portière en vue conducteur). Les commandes sont rendues à 2,1 s, la caméra arrive à 3 s.
  « Paramètres » règle les volumes, la vue, la distance de vue et la résolution (mémorisées).
- `src/regions.ts` : découpe le désert en régions nommées d'après leur terrain (erg, reg, sebkha, canyon…).
- L'aide s'affiche au départ, se cache après 9 s de conduite et revient avec `H`.
- Polices Barlow et Barlow Condensed (licence OFL), servies par le projet.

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

Tout est calculé en direct, sans aucun enregistrement (`src/audio/`).

- `drivetrain.ts` calcule le régime, la charge et le rapport de la boîte automatique à 10 vitesses pour le son
  et le tableau de bord. La physique arcade garde sa propre poussée.
- `engine.ts` configure le V6 biturbo de 3,5 l et mélange les pistes de RawCommit selon la position de la caméra.
  Le réglage `V6` définit l'ordre d'allumage (1-4-2-5-3-6), l'échappement et les turbos. Le synthétiseur
  distingue la coupure de couple pendant un changement de rapport du lever de pied qui décharge les turbos.
- `synth.ts` : roulement et dérapage selon le sol, cailloux, vent, amortisseurs, freins, frottements et chocs.
  Niveaux et timbres des chocs : `MODES` et `THUMP`.
- `ears.ts` : lit la physique et en tire les mesures envoyées au synthétiseur. Les chocs viennent des forces de contact
  de Rapier.
- `synth.worklet.ts`, `index.ts` : exécution sur le fil audio du navigateur, volume général (`VOLUME`).

## Radio

`E` (ou `LB`) passe à la station suivante ; maintenu, il ouvre la roue des stations et ralentit le temps. La souris ou le
stick droit choisit, la molette ou la croix ↑ ↓ règle le volume, la radio se coupe en bas de la roue.

- Chaque station diffuse en continu, calée sur l'horloge : on arrive au milieu d'un morceau, et il a avancé quand on revient.
- `src/radio/player.ts` : lecture, grésillement au changement. `wheel.ts` : roue et fiche du morceau.
- Les morceaux et les logos ne nous appartiennent pas : ils restent dans `radio/`, **ni dans git, ni dans `dist/`**, et sont
  servis par `vite.config.mjs`. Sans ce dossier, le jeu tourne sans radio. Pour le recréer :

```bash
rsync -a rasp:Workspaces/raspberry/selfhosted/data/gta6/ radio/source/ && node tools/build-radio.mjs
```

En ligne, le jeu ne peut pas embarquer les morceaux : il les lit sur le Pi, à `https://radio.guiguihub.ovh/`
(`VITE_RADIO_URL` dans `.env.production` ; en local, rien ne change). Le conteneur `gta6-radio` du Pi sert
`stations.json` et `source/<station>/…` en lecture seule, avec CORS ouvert à `https://guillaumehanotel.github.io` seulement
(à changer dans `selfhosted/media/gta6-radio/conf/default.conf` si le jeu est publié ailleurs). Après un
`build-radio.mjs`, recopier la liste :

```bash
rsync -a radio/stations.json rasp:Workspaces/raspberry/selfhosted/data/gta6-radio/
```

Un sous-dossier de `radio/source/` = une station, un fichier `01 - Artiste - Titre.mp3` = un morceau, `cover.jpg` = son logo. Le script mesure la
durée et le volume de chacun pour qu'ils sonnent tous aussi fort.

## Modèle

- `public/models/raptor.glb` : le modèle du jeu. Carrosserie `body` + quatre roues `wheel_FL`, `wheel_FR`,
  `wheel_RL`, `wheel_RR` (avant/arrière, gauche/droite), pivot au centre du moyeu. Avant = +Z, gauche = +X, sol à Y = 0.
- `assets/raptor-game.blend` : la scène Blender qui produit ce .glb (roues découpées par coin).
- `assets/raptor-source.blend` : l'import Sketchfab d'origine, mis à l'échelle réelle (5,9 m), avant découpe.

Pour réexporter : ouvrir `raptor-game.blend`, sélectionner `body` et les quatre `wheel_*` avec leurs enfants,
File → Export → glTF 2.0, format .glb, « Selected Objects » coché.

Au chargement, `src/vehicle.ts` détache de la caisse les étriers (ils suivent la suspension et le braquage, sans tourner
avec la jante) ainsi que le cache-moyeu, le badge et la valve (ils tournent avec la roue). `src/lights.ts` allume les feux stop au freinage
et au frein à main, et les feux de recul en marche arrière.

## Réglages

Tout le comportement du camion est dans l'objet `TUNING` de `src/vehicle.ts` (masse, suspension, adhérence, puissance, braquage).

- **Dérapage** : Espace + une direction au-dessus de 25 km/h le lance, l'accélérateur le tient. L'adhérence
  lâche peu à peu (`driftIn`) et l'angle grandit avec elle. La direction choisit
  l'angle (`driftAngle*`) et le rayon (`driftCurve*`) ; contre-braquer ou lâcher l'accélérateur en sort. L'angle est
  asservi (`holdSlide`) : le camion ne part pas en tête-à-queue.
- **Sauts** : `GRAVITY` vaut 14 au lieu de 9,81. En vol, le camion se remet à plat et les touches l'inclinent d'un angle
  limité (`air*`). `bumpStop` retient les grosses réceptions, sinon les ressorts laissent le camion passer sous le sol.
- **Vitesse** : environ 190 km/h sur le sable et 205 sur sol dur à plat, plus en descente. C'est l'équilibre entre
  `engineForce` et `sandDrag*` ; `topSpeed` est seulement la vitesse où le moteur ne pousse plus. Le champ de vision
  s'élargit avec la vitesse (`FOV` dans `src/camera.ts`).
- **Direction** : le braquage maximal est calculé pour demander toujours la même force en virage (`cornering`).

## Performances

Sur une puce graphique intégrée (Intel UHD 620, écran 1080p), le jeu est limité par le nombre de pixels à colorier,
pas par les triangles. `src/resolution.ts` règle donc la part de pixels dessinés : en « Auto » (par défaut), elle
descend par crans de 100 à 50 % tant qu'une image prend plus de 22 ms en moyenne, et remonte quand il reste de la marge
(de plus en plus prudemment si le cran du dessus a déjà été trop lent). L'interface HTML reste nette.

`?perf` dans l'adresse affiche les images par seconde, le temps réel de la carte graphique par image (extension
`EXT_disjoint_timer_query_webgl2`, quand le navigateur la donne), la résolution en cours et le temps JS par poste
(`src/perf.ts`) ; le même relevé est dans `window.__perf` pour les tests automatisés.

## Crédits

Synthèse du moteur adaptée de [Engine Sound Synth](https://github.com/rawcommit-dev/engine-sound-synth)
dans `src/audio/vendor/rawcommit.js`, © 2026 RawCommit, [licence MIT](public/licenses/rawcommit.txt).

« Ford F150 Raptor » par David_Holiday, Sketchfab, licence CC BY 4.0 (crédit obligatoire, affiché dans le jeu).

Arbres, buissons, rochers et objets : [Poly Haven](https://polyhaven.com), licence CC0 (aucun crédit exigé).

Icône « radio coupée » : [Tabler Icons](https://tabler.io/icons), [licence MIT](public/licenses/tabler-icons.txt).
