# Sondes de la refonte graphique

Petits scripts de travail, gardés pour la reprise (voir `docs/passation-refonte-codex.md`). Ce ne sont pas des tests :
ils interrogent le générateur du monde ou la scène à travers le vrai jeu, sur le **serveur de développement au
port 5180** (`npx vite --port 5180 --strictPort --host 127.0.0.1`), le plus souvent dans le monde 177, génération 5.
L'usage de chacun est écrit sur sa première ligne. À supprimer quand la refonte sera close.

| Sonde | Ce qu'elle dit |
|---|---|
| `eval.mjs` | évalue une expression sur `world` (`SEED=42` pour un autre monde) ; sert à vérifier `offsetX` / `offsetZ` |
| `gen-same.mjs` | les générations 1 à 4 donnent-elles le même sol que `main` ? (deux serveurs : 5173 = `main`, 5180 = branche) |
| `probe.mjs`, `road.mjs`, `shapes.mjs`, `places.mjs`, `giants.mjs`, `find.mjs`, `crops.mjs`, `scan5.mjs` | relief le long d'une ligne, routes, grandes formes, lieux construits, géants, objets, rochers, mesas autour d'un point |
| `ridgemap.mjs`, `ridgewhy.mjs`, `ridgekeep.mjs`, `seam.mjs` | carte des crêtes, raison de leur absence, continuité aux frontières de district |
| `count.mjs`, `items2.mjs`, `wood.mjs`, `cover.mjs`, `cover2.mjs` | objets, triangles et couverture du sol autour d'un point |
| `pick.mjs` | vue au sol d'un lieu, et objets dessinés sous les points blancs |
| `cold.mjs`, `draft.mjs` | temps de calcul des feuilles de terrain |
