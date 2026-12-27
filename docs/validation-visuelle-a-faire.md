# Validations visuelles à faire

Ce qui est codé et contrôlé techniquement, mais que personne n'a encore jugé à l'œil. À parcourir en une seule campagne.
Une image prise pour vérifier qu'un système marche ne vaut pas validation artistique.

## Préparer

```sh
npm run build
node tools/check-refonte.mjs      # chargement, shaders, erreurs ; doit finir par « Refonte OK »
npm run preview                   # puis ouvrir l'adresse affichée
```

Adresse de travail : `?seed=177&gen=5&look=contrast&event=none`. Ajouter `&hour=16.6` pour l'heure, `&render=no-…` pour couper un
effet. Une photo par lieu, vue de conduite :

```sh
node tools/reference-scenes.mjs /tmp/vues --gen 5 --size 1280x720 --query "look=contrast" --drive "x,z,cap x,z,cap"
```

Ne garder une image que si le journal de l'outil ne contient pas `Shader Error`.

## 1. Les neuf paysages composés (monde 177)

`node tools/test-tableaux.mjs` redonne ces positions si le relief a bougé.

| Paysage | Désert | `--drive` | À juger |
|---|---|---|---|
| Puits du Chiendent | Sahara | `-4901,-457,109` | Lèvre en côtes recourbées, racines tournées vers le puits, teinte violacée du sol |
| Aiguilles | Arizona | `7645,-6496,19` | Tours de part et d'autre du passage ; pied des tours sans marche |
| Balcon | Arizona | `7592,-1835,120` | Corniches : jonction avec la paroi, ombre dessous |
| Dos de baleine | Outback | `10561,6178,80` | La vue par défaut est trop près et dans l'ombre : reculer |
| Delta | Sahara | `-10729,-2021,153` | Lisible seulement d'en haut ? Peut-être trop discret depuis la route |
| Oasis morte | Namib | `-3649,5143,-172` | Bornes d'irrigation turquoise : couleur assumée ou trop vive ? |
| Avenue des géants | Namib | `-2198,4679,35` | Alignement des arbres pétrifiés |
| Couloir du vent | Namib | `415,1854,32` | Hauteur des murs de sable, panaches |
| Dune en étoile | Namib | `-756,-929,20` | Silhouette de loin ; de près c'est une simple pente |

## 2. Relief et routes

| Quoi | Où | À juger |
|---|---|---|
| Parois des vallées, sans marche nue | `--roads 30`, Mojave et Arizona surtout | La paroi rocheuse se lit-elle, le fond est-il trop plat ? |
| Terre-plein des routes à deux voies | `267,-14349,188` et `-3693,-16505,89` | Largeur et netteté, au loin et à 300 km/h |
| Chaussée ensablée | `14787,10449,8`, `-9938,190,226`, `10526,8685,118` | Voulu, mais la route disparaît sur 50 m et plus : trop ? |
| Routes qui cadrent un relief | `--roads 30` | Voit-on arriver un but à l'horizon ? |

## 3. Matières, objets, ciel

| Quoi | Comparer avec | À juger |
|---|---|---|
| Poussière du lieu sur les bâtiments et les épaves | `render=no-dust` | Toits et bas de murs à la couleur du désert ; pas de voile uniforme |
| Nuages propres à chaque désert | six déserts à 10 h et 17 h | Tours de mousson en Arizona, nappes minces au Namib ; pas d'effet « pile d'assiettes » |
| Masques de surface (crêtes, creux) | `render=no-surface` | Creux plus sombres, arêtes plus claires |
| Rides du sable selon la vitesse | en roulant, 30 puis 300 km/h | Aucun scintillement |
| Panaches, tourbillons, feuilles emportées | `render=no-plumes`, `no-wind` | Même direction de vent partout ; arrêt sous la pluie |
| Voie lactée, météores, lune | `hour=0`, `render=no-night-sky` | Étoiles trop nombreuses ? Lisibilité en roulant |
| Aube et couchant | `hour=6`, `6.8`, `19`, `19.8` | Est plus froid que l'ouest |
| Fleurs du Chiendent la nuit | `-4901,-457,109` à 22 h | Lueur, pas néon |
| Ombres d'objets au-delà de 25 m | pentes du Sahara, `hour=17.5` | Plaquées sur la pente |
| Lumière sur Pete et les Flétris | à pied (touche X), midi, contre-jour, nuit ; `render=no-character-light` | Pete reste lisible |
| Traces de pneus et de pas | sable, sel, pluie ; `render=no-track-wear` | Effacement progressif |
| Bascule du sol léger au sol complet | en roulant vers une rive, au crépuscule, sous une averse ; `render=full-ground` | Rien ne doit se voir. À arrêt sur image, 6 lieux sur 6 identiques au pixel près (`tools/check-lean-ground.mjs`) |
| Arbustes | `render=no-cover` | Relais à 70 m, forme de près (plutôt agave que buisson) |

## 4. Passes facultatives (coupées par défaut)

| Passe | Adresse | À juger |
|---|---|---|
| Reconstruction dans le temps | `render=temporal` | Traînées derrière le véhicule, câbles, herbes ; à comparer au lissage normal et à `render=no-aa` |
| Diffusion des lumières fortes | `render=glow` | Phares, soleil, vitres ; le sable au soleil ne doit pas baver |
| Les deux | `render=temporal,glow` | Netteté à 60 % de résolution interne |

## 5. Machines et conditions

- Écran réel du portable de référence, en roulant, avec le réglage « Auto » : les détails doivent partir avant la netteté.
- Vrai téléphone.
- Mur de sable, pluie, orage : lumière et particules ensemble (`&event=…`, liste dans `src/events/`).
- Vue cabine, vue à pied, vol.
- Mondes anciens : ouvrir un lien partagé (`?seed=42&gen=4`). Leur relief est prouvé identique, leur rendu ne l'est pas.

## 6. Après la publication du 27/12/2026

1. Critique d'ensemble sur les 40 scènes de référence et 30 routes, par quelqu'un qui n'a pas fait le travail.
2. Style par défaut : `contrast`. L'ancien se revoit avec `look=legacy`, et se remet en changeant `USUAL` dans `src/look.ts`.
3. Le relief de la génération 5 est figé : le corriger demande `gen=6`. Couleurs, matières et ciel restent libres.
