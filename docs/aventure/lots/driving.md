# Conduite du mode Histoire

`labs.html?driving-lab`, avec `&round=canyon|dunes|salt`, `&boost=sober|generous|earned|free`, `&car=…`.

## Fait

- **Boost limité** (`src/adventure/boost/`), prêt à être repris ailleurs : `limitBoost(stage, settingsOf('sober'))`. Une seconde de réserve = une seconde de boost. À sec, le moteur continue de tirer mais plus rien ne pousse. Réserve, recharge, gains et vitesses maximales se règlent dans le panneau.

| Style | Réserve | Recharge seule | Saut, par s en l’air | Dérapage, par s | Frôlement | Arche | Figure |
|---|---|---|---|---|---|---|---|
| Sobre | 5 s | 0,12 s/s | 0,4 s | 0,35 s | 0,4 s | 3 s | 3 s |
| Généreux | 8 s | 0,3 s/s | 0,9 s | 0,8 s | 0,9 s | 8 s | 8 s |
| Au mérite | 6 s | 0,05 s/s | 1,2 s | 1 s | 1,2 s | 6 s | 6 s |

- **Trois tournées** (`src/adventure/rounds/`) : colis sur le toit, chrono, temps par arrêt, record gardé. Un canyon à sauter, des dunes, un lac salé avec une grande arche à 666 km/h.
- **Tailles de monde** : tableau dans le panneau, six véhicules.

## Vérifié

Par `node tools/check-driving-lab.mjs`, qui conduit au clavier simulé, sans image. Les trois tournées se finissent des deux façons, sans remise sur roues, avec trois véhicules. Réserve sobre :

| Tournée, route puis raccourcis | Land Cruiser | 2CV | SV650 |
|---|---|---|---|
| Le courrier du canyon | 4 min 15, 3 min 38 | 4 min 42, 4 min 04 | 3 min 28, 3 min 02 |
| Du pain sur les dunes | 3 min 38, 2 min 07 | 4 min 03, 2 min 30 | 2 min 59, 1 min 35 |
| La tournée du sel | 4 min 18, 2 min 30 | 4 min 42, 2 min 43 | 3 min 50, 1 min 57 |

- Réserve de 5 s : 5,02 s de boost. Recharge seule : 1,2 s en 10 s. Arche, figure, dérapage, saut et frôlement rendent ce qui est annoncé. Un saut mal reçu ne rend rien.
- Le saut du canyon passe à partir de 180 km/h en Land Cruiser, 160 en Ranger. En dessous, on finit au fond, d’où une piste ressort.
- Mode Libre : `src/vehicle.ts` n’a pas changé. Le laboratoire règle une copie propre à son véhicule, et la rend telle quelle.
- Boutons tactiles, écran de fin et tableau, en 1180 × 820 dans un navigateur qui imite une tablette.

## Tailles de monde

Vitesses moyennes mesurées sur grande route, réserve sobre : 2CV 135 km/h, Land Cruiser 155, Ranger 207. Durées en Land Cruiser, avec 25 % de détour par la route :

| Monde | D’un bord à l’autre | Entre 2 lieux, 21 lieux | 61 lieux | 181 lieux |
|---|---|---|---|---|
| 24 km | 11 min 36 | 2 min 32 | 1 min 29 | 52 s |
| 36 km | 17 min 24 | 3 min 48 | 2 min 14 | 1 min 18 |
| 48 km | 23 min 12 | 5 min 04 | 2 min 58 | 1 min 43 |
| 60 km | 29 min 00 | 6 min 20 | 3 min 43 | 2 min 09 |

**Recommandation** : 36 km comme cadre, mais n’en ouvrir qu’environ 12 km au début. Les tournées d’ici ont un arrêt toutes les 25 à 95 secondes. Avec 21 lieux, un carré de 12 km donne 1 min 16 entre deux ; 36 km demandent 181 lieux pour le même rythme. 48 et 60 km allongent surtout les trajets vides.

## Limites

- Les 25 % de détour sont une hypothèse, et les lieux sont supposés répartis également.
- Le pilote automatique voit la route mais pas les obstacles : ils sont retirés pour mesurer les vitesses, pas pendant les tournées.
- 210 à 300 appels de dessin et environ 770 000 triangles : fluide sur la tour, jamais essayé sur un portable ni une vraie tablette.
- Personne n’a encore joué : le plaisir des tournées et la difficulté du boost restent à juger.

## Attend l’avis de Guillaume

- Le style de boost à garder. Sobre est celui par défaut.
- Les raccourcis font gagner de 13 à 49 % du temps : est-ce trop dans les dunes et sur le sel ?
- L’arche à 666 km/h comme déplacement exceptionnel, ou seulement comme recharge.
- La taille du monde.
