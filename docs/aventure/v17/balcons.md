# Les Balcons

Laboratoire : `?lab=cliff-lab` (l’heure et le mode se règlent dans le panneau, « Voir depuis » donne douze points de vue).
Planches : `tools/art/cliff.sh <nom> [heure] '["arrival","morning"]'` → `bench-results/cliff-<nom>/sheet.png`.

## Plan

Repère de la ville : x vers l’est, z vers le sud, y = 0 sur la corniche devant le Porche. La gorge court d’est en ouest ; la rivière coule 62 m sous la route, le plateau est 38 m au-dessus. La ville a besoin de 330 m autour de son origine : sa route y rejoint le plateau des deux côtés.

- **Rive du Soir (sud)** : la route de la corniche, au soleil l’après-midi.
- **Rive du Matin (nord)** : huit terrasses reliées par neuf escaliers, du quai de la roue jusqu’à la rue du pont.
- **Le pont** : six piles, une rue habitée, un canal percé d’une brèche.
- **L’aiguille** : un rocher seul dans le vide, entre les deux rives.

À pied, tout se tient : corniche → passerelle → café de l’aiguille → grande passerelle → troisième terrasse → escaliers → serre → rue du pont.

## Lieux

| Lieu | Où (x, y, z) | Ce qu’on y voit |
|---|---|---|
| Le Porche | −23, 0, 7 | maison à cheval sur la route, clé de voûte rouge, balcon, manche à air |
| Le primeur | −13, 0, 8 | trois caves, bastion citron aux tomates, conduite et volant |
| La nacelle | −10, 0, −4 | cage du passeur, treuil, poutre au-dessus de la route |
| Le café de l’aiguille | −6, 1, −12 | terrasse sous le rocher, chambre et potence au-dessus |
| La maison à deux adresses | −36, 4, −35 et −39, −24, −16 | une porte en haut, une cave en bas, un demi-tapis devant chacune |
| Le Niveau | sur le pont, 53 m du bout sud | taverne, deux horloges, balcon sur le vide |
| La roue à seaux | −32, −11, −12 | roue, chéneau un peu trop court, bassin |
| La serre du plateau | −49, 25, −40 | verre et cuivre sous le rebord, ouverte par l’escalier du pont |
| La poste à palan | −77, 16, −30 | cabine rouge, quarante mètres de corde, facteur enraciné |
| Le quai du Fond | −86, −59, −27 | trois maisons, lanternes allumées en plein jour, barque |
| Les maisons pendues | 15, 1, −48 | trois maisons tenues par de vieux câbles, galeries |
| Le cantonnier, la ravaudeuse, le guetteur | x = 31, −40, −84 | maisons à demi creusées le long de la route |

S’y ajoutent vingt logis creusés dans la paroi, la lessive entre deux piles, un hameau et un petit viaduc au loin.

## Pour les capacités de Pete

`src/cliff/moves.ts` : `HOOKS` (huit anneaux, contrôlés un par un en image), `UPDRAFTS` (quatre colonnes d’air) et `LEDGES` (treize replats). Ce sont des données : rien ne les utilise encore.

## Ce qui est faible

- La vue de l’arrivée demande 370 à 410 appels de dessin (2,1 M de triangles) pour un but de 350 ; le camion et Pete en prennent à eux seuls près de 140.
- La rue du pont est la plus nue : peu d’objets au sol, peu de passants.
- Le lit de la gorge est simple vu de près, et la rivière n’a pas de rives travaillées hors du quai.
- Aucun chemin à pied ne descend au Fond ; la nacelle et la roue ne bougent pas.
- Les murs lointains, au-delà de 100 m de la ville, restent de grands blocs sans détail.
- Les vitres de la serre sont opaques : c’est leur absence qui laisse voir les plantes.
