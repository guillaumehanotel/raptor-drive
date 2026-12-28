# Lot L : le garage de Pete

> **Remplacé en V17** par le garage de `src/home/` (fiche : `docs/aventure/v17/`). Ce bâtiment n’est plus dans le jeu ; de `src/garage/` il ne reste que `underLamps`.

Adresse : `labs.html?garage-lab`. Le bâtiment est un portrait de Pete : sombrero en tôle, deux hublots mi-clos, moustache au-dessus de la porte, et la porte est son poncho.

## Fait

- **Entrée en voiture** par une porte à six panneaux sur rail, qui arrête vraiment véhicules et piétons, et se rouvre si quelqu’un est dessous. Deux butées marquent la bonne place.
- **Pont élévateur** qui prend le vrai véhicule par ses bas de caisse et le lève de 1,62 m. Il redescend seul si Pete remonte à bord.
- **Atelier, bureau, étagères de colis, six souvenirs** (un par désert), **coin à vivre** avec hamac, poêle et plantes. Petite porte pour entrer à pied.
- **Carte murale** : `wallMap(realm)` peint relief, routes, villes et noms du monde fini. Sans royaume, une carte simplifiée la remplace.
- **Dormir** jusqu’au soir ou au matin, en accéléré. **Lampes**, **radio** (morceau original calculé par le code).
- **Réutilisable** : `buildGarage(arena, { at, heading, ground })` dans `src/garage/index.ts` rend les positions utiles et `openDoor()`, `raise()`, `park()`, `dispose()`… La tranche jouable s’en sert déjà.

## Vérifié en jouant (clavier simulé, écran 1200 × 720)

Ouvrir depuis le volant, entrer, fermer, descendre, lever, reposer, lire la carte, dormir ; puis entrer à pied la nuit, radio, lampes, porte retenue par Pete, remonter, sortir en marche arrière, refermer. Levage essayé aussi avec le Ranger. Second garage construit ailleurs avec un autre cap. Retrait du garage véhicule levé : le véhicule retombe, aucun corps physique ni action ne reste.

Mesures sur la tour : environ 100 000 triangles, 16 objets dessinés, 186 ms pour construire, 2 s pour la lumière (sur un autre fil).

## Limites

- **La construction bloque 186 ms** : à faire pendant un chargement, jamais en roulant.
- Son de la radio, de la porte et du pont : vérifié par les valeurs, **jamais écouté**.
- Tactile, manette et PC modeste : non essayés.
- Phares allumés dans la travée la nuit : ils éblouissent la carte murale.
- Pete et le véhicule ne reçoivent la lumière des lampes que si l’appelant utilise `underLamps`. Leurs matières ne suivent alors qu’un seul lieu à la fois.
- Terrain supposé plat autour du garage. Le vrai terrain du jeu n’a pas encore de `decks` : le sol du garage n’y est pas déclaré.
- La carte complète n’est visible ici qu’avec `&realm=7` (quelques secondes de calcul), tant que `public/realms/` n’existe pas.

## À l’avis de Guillaume

- Le portrait (moustache, paupières) : assez drôle, ou trop ?
- La plaisanterie « Livreur du mois », gagnée six fois par Pete, et l’enseigne « Chez Pete ».
- La personnalisation : trois propositions dans `docs/aventure/personnalisation.md`. Le labo contient un essai de peinture sur le Land Cruiser et un bouton vers le labo audio pour les échappements ; aucune autre pièce n’est essayée.
