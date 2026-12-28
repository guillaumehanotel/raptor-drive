# Suivi

Mis à jour à la fin de chaque lot. « Vérifié » veut dire joué ou mesuré dans le vrai navigateur, sur la vraie carte graphique.

## 27/12/2026 — Socle

- Réalisé et vérifié : la scène commune. Pete marche, le véhicule roule, la caméra libre survole ; 86 appels de dessin et moins de 1 ms de calcul par image sur la tour.

## 28/12/2026 — Les lots de la nuit

Le détail de chaque lot est dans sa fiche, sous [`lots/`](lots/).

- **La première livraison** (`?first-delivery`), sur la carte recommandée. Vérifiée d’une traite au clavier simulé par `tools/check-delivery.mjs` : téléphone, 3 km de route, citerne au treuil, racines, toit au grappin, vanne, raccord, eau, bocal, premier colis de la tournée. Pete y est posé à côté de chaque chose à faire ; ses trajets à pied dans le relais ne sont pas joués.
- **Le relais** (`?restoration-lab`) : quatre états, avant et après au curseur, sauvegarde et remise à zéro vérifiées.
- **Les bâtiments** (`?architecture-lab`) : la gamme demandée, réglable. Pas de niveaux de détail : ce qui est trop loin n’est simplement plus dessiné.
- **Les outils de Pete**, **la conduite** et **le garage** : chacun avec ses contrôles, voir leurs fiches.
- **La carte du monde fini** (`?world-lab`) : 410 cartes notées, 12 gardées, 3 recommandées, visite en 3D. Le branchement sur le terrain du jeu n’a pas été essayé, et l’eau n’est qu’un dessin.
- **Les trois villes** (`?city-lab`) : la rue de l’Horloge est le quartier abouti ; de 1,2 à 2,5 millions de triangles selon la vue.
- **Mode Libre** : les mondes des générations 1 à 5 sont identiques à ceux de `main`, au bit près.

### Limites communes

- Rien n’a été essayé sur une vraie tablette, un vrai téléphone ni un PC modeste : seulement un navigateur qui les imite, sur la tour.
- Aucun son n’a été jugé à l’oreille.
- L’ouverture prend de 1 à 15 secondes sur la tour selon le laboratoire. La première livraison est la plus longue.
- Sur la route de la première livraison, 300 à 500 appels de dessin et plus d’un million de triangles : au-dessus du budget du jeu.
- Les habitants ne marchent pas. La Corolle, à l’horizon de la première livraison, est une maquette rapprochée.
