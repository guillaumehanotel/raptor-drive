# Pete à pied : gestes, eau, combat, boost

Laboratoire : `labs.html?adventure-lab`, avec `&at=` :

| `at` | Parcours | But |
|---|---|---|
| `saut` | Le saut du convoyeur | Lancer le véhicule au-dessus du canyon, s’éjecter, grappin, poncho, citerne, disque, pont, siffler, repartir |
| `auvents` | Les auvents | Ouvrir la citerne du toit haut. Deux solutions : coffre poussé, toit bas et rebond sur l’auvent ; ou corde tirée au lasso, qui déplie une passerelle |
| `pompe` | La pompe | Reprendre une pompe à trois créatures, puis la rouvrir et boire |
| `course`, `winch`, `range`, `water` | L’ancienne cour | Les outils un par un (voir `docs/aventure/lots/tools.md`) |

« Recommencer » remet le parcours à zéro. Chaque réglage du panneau reste dans l’adresse : deux liens comparent deux sensations.

## Commandes

| Geste | Clavier et souris | Manette | Doigt |
|---|---|---|---|
| Marcher, regarder | ZQSD ou WASD selon le clavier, souris | Sticks | Stick, glisser sur l’image |
| Courir | Maj | X maintenu | Stick poussé hors du cercle |
| Sauter ; poncho en l’air ; lâcher la corde | Espace | A | Bouton de saut |
| Esquiver (bref), boule (maintenu) ; s’enraciner à l’arrêt | Ctrl ou touche A (Q en QWERTY) | B | Bouton du cactus |
| Gâchette : ce que montre le repère | Clic ou J | RT | Grand bouton |
| Épines | Clic droit ou K | LT | La gâchette, en l’air seulement |
| Agir : prendre, poser, ouvrir | E | X, appui bref | Bouton qui apparaît |
| Monter, descendre ; s’éjecter en roulant | X | Y, maintenu 0,35 s pour s’éjecter | Bouton de la porte |
| Siffler le véhicule | G | Croix droite | Klaxon |
| Boost, au volant | Maj | X | Pédale glissée vers la flamme |

La gâchette n’a qu’une règle : elle fait ce que le repère montre. Anneau jaune : grappin. Boucle jaune : lasso. Coins orange, ou rien : revolver. Dès qu’une créature a vu Pete, le revolver passe devant le lasso.

À la manette, X court et agit. En courant, seul un appui de moins de 0,3 s agit : passer en courant près d’un tonneau ne le ramasse plus.

## Eau

- Six compartiments. Le temps qui passe et la marche ne coûtent rien.
- Un coup en prend un, repousse Pete, puis le protège 1,2 s. Une chute à plus de 21 m/s en prend un aussi. En boule, le coup glisse ; une explosion, non.
- L’état se lit sur lui : peau qui jaunit, dos qui se courbe. Sur la jauge, la fleur ne s’ouvre que pleine.
- Il boit à une source, dans une jarre cassée, à ce que rend une créature, ou enraciné en terre humide.
- À sec, il tombe 1,7 s et revient au dernier endroit sûr, à moitié plein, la vue tournée comme avant. Ce qui était fait reste fait : une créature battue ne se relève pas.

## Combat

Poireau, piment et citrouille de Bestiarium, sans nouvelle créature. Elles voient à 15 m, se préviennent, chargent, puis se ramassent : un cercle orange se referme au sol, c’est le moment de rouler. Une seule frappe à la fois.

Une balle arrête une créature une fois, puis plus pendant 1,5 s : on ne cloue pas trois créatures avec six balles. Le décor aide : poudre, charge suspendue, muret, auvent, véhicule.

Pete immobile perd ses six compartiments en 12 s environ après le premier coup.

## Boost

Panneau « Boost », ou `&boost=`. Gains en secondes de boost : par seconde pour le saut, le dérapage et le sol accidenté, en une fois pour le reste. Vitesses mesurées sur le même départ, boost maintenu.

| | Joueur `toy` | Sobre `sober` | Généreux `generous` | Au mérite `earned` | Sans limite `free` |
|---|---|---|---|---|---|
| Réserve | 3,2 s | 5 s | 8 s | 6 s | infinie |
| Retour tout seul, par seconde | 0,16 | 0,12 | 0,3 | 0,05 | |
| Saut | 1,6 | 0,4 | 0,9 | 1,2 | |
| Dérapage | 1,1 | 0,35 | 0,8 | 1 | |
| Frôlement | 1 | 0,4 | 0,9 | 1,2 | |
| Sol accidenté | 0,35 | 0,1 | 0,25 | 0,3 | |
| Arche, figure | 3,2 | 3 | 8 | 6 | |
| Vitesse à 2 s | 149 km/h | 148 | 148 | 148 | 148 |
| Vitesse à 3,8 s | 180 km/h | 199 | 199 | 199 | 199 |
| Reste à 3,8 s | 0 s | 1,2 s | 4,2 s | 2,2 s | |

« Joueur » est le choix par défaut : une bouffée courte, qu’un saut ou un dérapage rend presque aussitôt. Il suffit pour le canyon.

## Joué

`node tools/check-foot-chain.mjs` : touches, manette ou doigts simulés, sans téléportation ni état forcé pendant l’essai. Vrai Chrome, vraie carte graphique.

| Parcours | Clavier | Manette | Doigt |
|---|---|---|---|
| Le saut du convoyeur | 6 sur 7 (+1), 30 à 39 s | 5 sur 6, 29 à 48 s | 5 sur 5 (+4), 31 à 52 s |
| Les auvents, par l’auvent | 6 sur 6, 11,5 à 12,5 s | 5 sur 5 (+2), 12 s | 4 sur 5, 13 à 16 s |
| Les auvents, par la passerelle | 8 sur 8, 14 à 18 s | 5 sur 5 (+1), 15 à 22 s | 5 sur 5, 15 à 34 s |
| La pompe | 5 sur 5 (+1), 23 à 31 s | 8 sur 8, 22 à 30 s | 6 sur 6, 28 à 40 s |

(+n) : essais ratés en plus, mis de côté parce que l’image ou la main simulée s’était figée dans les 4 s précédentes, la machine étant partagée. À lire avec prudence : un vrai défaut s’y est caché une fois (X qui ramassait en courant). Sans cette règle, le saut au doigt faisait 4 sur 8.

- **PC lent** : processeur bridé cinq fois, 23 à 31 images par seconde, le saut du convoyeur passe 5 fois sur 5 (32 à 42 s).
- **Échecs restants** : tombé dans le canyon après un lâcher trop tôt ou trop tard (clavier et manette), toit bas manqué (doigt).
- **Ancienne cour** : `check-adventure` passe en entier. Sa partie `carry` échoue si on la lance seule : sa première touche part avant que la page soit prête.
- **Mode Libre** : `check-foot` (véhicules 0 à 3) et `check-foot-touch` passent sur cette branche.

## Chiffres

| Vue de départ | Appels | Triangles | Image médiane | 95 % des images sous |
|---|---|---|---|---|
| `saut` | 263 | 622 077 | 6,2 ms | 12,2 ms |
| `auvents` | 197 | 545 642 | 6,1 ms | 7,7 ms |
| `pompe` | 185 | 503 935 | 6,1 ms | 7,5 ms |

De 110 à 165 images par seconde en jouant, sur la tour. Aucun portable ni téléphone réel n’a été mesuré.

## Reprendre ailleurs

Chaque pièce tient en une ligne en tête de `src/adventure/index.ts` : anneaux, auvents, courants d’air, objets, disques, charges suspendues, ponts pliants, route d’appel du véhicule, créatures, sources, boost.

- Un pont sur la route d’appel se déclare dans `through` : le véhicule sifflé ne s’y arrête pas.
- Une passerelle de 4 m de large ou moins a un bord qui retient Pete.
- `health.near` choisit les endroits où il peut revenir ; sans lui, il revient à `health.home`.
- `controls.fluid`, posé par `outfit()`, garde la direction tenue pendant l’éjection. Le mode Libre ne le pose pas.

## Faible

- **À-coups au premier combat** : 100 à 300 ms, quand un son est fabriqué ou un matériau préparé pour la première fois. Rien n’est encore préparé d’avance.
- **Combat facile** : les mains simulées perdent au plus un compartiment.
- **Lâcher du grappin** : c’est le geste qui fait échouer le saut.
- **Coups qui éloignent** : à force d’être repoussé, Pete sort de la zone des créatures ; elles l’abandonnent et rentrent.

## À juger par Guillaume

- La sensation du grappin, du rebond et de l’esquive.
- Le confort des pouces sur une vraie tablette et un vrai téléphone ; une vraie manette.
- Les sons : aucun n’a été écouté.
- Le boost : « Joueur », ou l’un des quatre autres ?
- La difficulté de la pompe.
