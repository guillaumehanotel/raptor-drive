# Idée : de vraies grandes villes

État : idée notée le 23/12/2026, rien n'est commencé. La `gen=4` est sortie sans elles le 25/12/2026.

## Le manque

Dans la réalité, ce sont les villes qui créent les routes. Ici, le désert est plein de petits lieux, mais les grands axes ne
mènent à rien de grand.

Le réseau de routes (`src/network.ts`, mondes `gen=3`) place déjà des **pôles** tous les 18 km environ et trace les grands axes
pour les relier. Rien n'est construit à ces pôles : l'autoroute arrive à un carrefour ordinaire. Le plus proche d'une ville est
la « ville en ruine » (`ruin` dans `src/sites.ts`) : seize immeubles au plus autour de deux rues, sans lien avec les pôles.

## Proposition

Bâtir une ville à chaque pôle.

- **Taille** : environ 1 km de large, visible de loin, avec un centre d'immeubles hauts et des bords plus bas.
- **Rues** : le grand axe devient l'avenue principale, avec un réseau de rues autour. Là, un quadrillage est normal.
- **Abords** : stations-service, casses et entrepôts se resserrent à l'approche ; des panneaux annoncent la ville et sa distance.
- **Variété** : des villes d'importance différente, chacune avec un nom, affiché sur la carte et proposé comme destination.
- **Style** : abandonnée et à moitié ensablée, pour aller avec les zombies et les ruines.

## Points délicats

- **Fluidité** : des centaines d'immeubles d'un coup, bien plus que ce que le jeu affiche aujourd'hui. Commencer par une seule
  ville et mesurer avant de généraliser.
- **Place** : une ville dépasse la portée actuelle d'un lieu (`margin` dans `src/network-atlas.ts` : 512 m). Il faut aussi
  écarter les voies ferrées, les grandes formes, les boucles et les autres lieux.
- **Relief** : un pôle peut tomber en montagne ou dans un canyon. Le choisir sur un sol assez plat, ou adapter la ville.
- **Anciens liens** : les mondes `gen=3` et `gen=4` sont publiés et figés, les villes demandent donc une nouvelle version (`gen=5`),
  pour que les liens partagés ne changent pas.

## À décider

- Ville abandonnée partout, ou quelques villes encore habitées ?
- Une ville à chaque pôle, ou seulement aux plus importants ?
