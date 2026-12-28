# Le monde fini

Lots B, C et D. Code : `src/realm/` (le monde), `src/labs/world/` (la page `?world-lab`), `tools/realm-*.mjs` et `tools/search-realms.mjs`. Cartes : `public/realms/`, comparées dans [cartes](../cartes/README.md).

## Le choix de départ

Le générateur actuel du jeu, avec trois choses en plus : une seule tache de chaque désert (le jeu normal n’en montrerait que trois ou quatre sur 42 km), un bord, et des lieux inscrits dans un registre. Les routes sont celles du générateur ; je n’en ajoute que là où un lieu n’en avait pas. `RealmWorld` est un vrai `World` du jeu : le terrain du mode Histoire pourra le recevoir tel quel (pas encore essayé).

Une carte est un fichier JSON d’environ 30 ko, retouchable à la main. L’interface est décrite en tête de `src/realm/index.ts`.

## Fait

- **La carte** : relief ombré, routes par importance, neuf calques, zoom à la souris, aux doigts et au clavier, fiche d’un point, mesure d’un trajet (route, hors piste, boost, vitesses réglables), ajout, déplacement et retrait d’un lieu, export, import, adresse à partager.
- **Le registre** : 1 capitale, 2 grandes villes, 6 petites, 12 villages, 40 relais, et une centaine d’autres lieux. Chacun a un identifiant stable et dit s’il est décrit, s’il n’est qu’un décor, ou si c’est un emplacement libre. Presque tous sont libres ou de décor : rien n’a été gonflé.
- **L’atlas** : inconnu, découvert, exploré, accompli, par région et en tout. Il se remplit en visitant, a sa propre remise à zéro et ne touche pas au mode Libre.
- **« Visiter ici »** : Pete et le Ranger au même endroit, vraies hauteurs, routes, repères, et les six limites : massif, faille, mer de sable, tempête, zone contaminée, mur de racines. Au-delà, on est ramené dans le monde.

## Vérifié

- Les mondes 1 à 5 sont identiques au bit près à ceux de `main` ; carte, 3D et fils de calcul lisent les mêmes hauteurs, régions et lieux ; tout s’atteint depuis La Corolle, sur les douze cartes (`node tools/realm-check.mjs`).
- Dans le navigateur : souris, molette, clavier, et doigts simulés sur une page de tablette. Véhicule lancé contre les six limites : chacune ramène le joueur dans le monde. Dans quatre essais sur neuf contre la faille, les racines et le massif, le relief l’avait arrêté avant la ligne. Remise à zéro de l’atlas, import et refus d’un mauvais fichier essayés aussi.
- Vitesses mesurées avec la vraie physique : autoroute 229 km/h, route 224, piste 197, hors piste 158 (de 81 à 225 selon le terrain). Au boost : 298, 288, 273 et 160. La carte compte quatre cinquièmes des vitesses sans boost.
- Sur la tour, au boost : image médiane 6 ms, 99 % sous 12 ms, **la pire à 49 ms** quand le sol se construit. 235 appels de dessin.

## Limites

- Jamais essayé sur le portable ni sur une vraie tablette. Le sol 3D se calcule sur le fil principal : des à-coups y sont probables.
- Sur la tour, ouvrir une graine nouvelle prend environ 10 s, une carte gardée environ 5 s, chargement compris. La page reste utilisable.
- Les racines n’ont pas de collision propre : on peut en traverser une avant d’être ramené.
- Le bouton « Copier le lien » n’a pas été essayé.
- Déplacer un lieu à la main sur un sol très pentu le nivelle sans regarder si c’est beau.
- L’hydrographie est un dessin tiré du relief (trois sources, des rigoles vers chaque ville) : rien n’existe encore sur le terrain.
- Le type de frontière affiché est celui du côté vers lequel on regarde depuis le centre : près d’un angle, ce n’est pas toujours la ligne la plus proche.

## Attend l’avis de Guillaume

- La carte : Le Carrefour, Le Lac Blanc ou La Compacte.
- La taille : 42 × 32 km se traverse en une dizaine de minutes pied au plancher.
- Les noms de villages, relais et zones : des propositions, sauf Les Trois-Gouttes et ceux des documents.
- Quelle limite de quel côté. Aujourd’hui la graine les tire au sort.
