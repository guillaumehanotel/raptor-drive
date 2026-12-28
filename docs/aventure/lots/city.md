# Lot F : trois villes

Adresse : `labs.html?city-lab`, puis `&city=corolla|balcons|port`, `&view=…`, `&hour=`, `&state=ruin|alive`, `&seed=`.

## Fait

- **La Corolle** : la rue de l’Horloge très poussée (boutiques, galerie, canal, placette, racine qui a crevé l’avenue, habitants), le grand collecteur, puis la ville entière en anneaux sur 2,4 km et une route d’arrivée par la falaise.
- **Les Balcons** : un canyon de grès, la corniche et ses maisons, un pont habité sur de grandes arches, l’aqueduc, un ascenseur, des escaliers pour Pete, une route à deux lacets.
- **Port-à-Sec** : trois navires échoués et habités, une ville sur pilotis, grues, conteneurs, phare, éoliennes qui tournent, marché à l’ombre. La route traverse le sel, passe sous la ville et remonte dans sa rue.
- Panneau commun : ville, état, vue, heure, variante. Deux états partout, l’abandon retire habitants, eau et lumières et amène le sable.

## Vérifié (clavier simulé, vraie carte graphique)

- Corolle : marche, escalier de la placette, toute l’avenue au volant jusqu’à 60 km/h.
- Balcons : marche, un escalier, l’ascenseur dans les deux sens, la corniche et le pont à 58 km/h, le premier lacet à 20 km/h.
- Port-à-Sec : marche, l’escalier du sel jusqu’aux planches, 700 m de route jusqu’au bout de la rue à 76 km/h.
- Panneau : changement d’état, de vue, de ville et de variante sans erreur (essayé sur La Corolle et Les Balcons).

## Poids d’une image (1600 × 900)

| Vue | Triangles avant | Triangles après | Appels après |
|---|---|---|---|
| Corolle, rue | 3,6 M | 2,0 M | 212 |
| Corolle, vue aérienne | 3,2 M | 1,4 M | 121 |
| Corolle, au-dessus des toits | 4,3 M | 2,5 M | 216 |
| Corolle, placette | 3,1 M | 1,6 M | 144 |
| Balcons, corniche | 2,8 M | 1,4 M | 212 |
| Port-à-Sec, rue | 2,7 M | 1,4 M | 210 |

Le véhicule et Pete comptent pour 0,7 M dans la rue : la ville seule y est à 1,3 M. `src/cities/city.ts` range les triangles par cellule, retire les arêtes adoucies et les détails devenus trop petits à l’écran, et tient une liste à part, soudée, pour les ombres. En roulant dans l’avenue : 6 ms par image en médiane, 11 ms pour 99 % des images, une pointe isolée à 46 ms ; réécrire les listes coûte au plus 2 ms.

## Limites

- **Tablette, téléphone et PC modeste : jamais essayés.** Mesures prises sur la tour seulement.
- La rue de La Corolle reste au-dessus des 1,5 M visés. Descendre plus bas demande d’alléger le véhicule, ou d’abîmer les façades proches.
- La construction bloque la page : environ 4 à 8 s pour La Corolle, 3 à 4,5 s pour Les Balcons, 2 à 3 s pour Port-à-Sec. Les niveaux de détail s’y ajoutent.
- Le premier lacet des Balcons se prend au pas : à 36 km/h, mon pilote automatique a fini contre le parapet. Le second et les autres escaliers n’ont pas été essayés.
- Vues d’arrivée à 247 et 264 appels, au-dessus des 230 visés.
- À l’arrivée, La Corolle reste basse sur l’horizon. Vus de près, les cactus du jardin des Balcons sont anguleux.

## À l’avis de Guillaume

- Quelle ville pousser en premier au niveau de la rue de l’Horloge ?
- Élargir les lacets des Balcons, ou garder une route qui oblige à ralentir ?
