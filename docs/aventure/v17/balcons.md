# Les Balcons

Laboratoire : `labs.html?cliff-lab` (l’heure et le mode se règlent dans le panneau, « Voir depuis » donne douze points de vue).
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

- **La corniche entre les lieux** (`wayside.ts`) : abreuvoir, bancs de guet, réserves creusées dans la roche, petits autels d’enjoliveurs, bâches, palans, rochers tombés, brèches encordées.
- **La rue du pont** (`street.ts`) : passage couvert, dallage, réverbères, étal, charrettes, lessive, taverne, habitants.
- **Les terrasses** (`yards.ts`) : huit usages, un par terrasse. La roche est évidée là où sont les maisons (`HOUSES` dans `plan.ts`, à tenir à jour avec `morning.ts`).
- **Vers l’aval** (`rock.ts`, `far.ts`) : quatre éperons qui s’emboîtent ; sur les trois premiers, sentier muletier, logis, buissons, fenêtres allumées la nuit.

## Contrôler

`PART=corniche|cafe|down|up|bridge|road|deck node tools/lab-shots.mjs bench-results/cliff-play tools/art/cliff-play.mjs` : Pete marche ou conduit aux touches le long d’un trajet ; le rapport dit où il bloque, la plus grande marche et la cadence. À rejouer après tout changement de la roche, des escaliers ou du mobilier.

| Trajet | Résultat (28/12/2026) |
|---|---|
| Corniche à pied | 12 points sur 12 |
| Café et les deux passerelles | 13 sur 13, quatre fois de suite |
| Troisième terrasse → terrasse la plus basse | 27 sur 27, deux fois de suite |
| Quatrième terrasse → rue du pont | 17 sur 17 |
| Rue du pont à pied | 10 sur 10 |
| Route de la corniche au volant | 14 sur 14 |
| Pont au volant, passage couvert compris | 16 sur 16 |

Cadence sur la tour : 95 à 127 images par seconde selon le trajet.

## Pour les capacités de Pete

`src/cliff/moves.ts` : `HOOKS` (huit anneaux), `UPDRAFTS` (quatre colonnes d’air) et `LEDGES` (treize replats). Contrôlés le 28/12/2026 : chaque anneau est dessiné là où il est dit, le milieu de chaque replat est libre (du mobilier en occupe parfois le bord). Ce sont des données : rien ne les utilise encore.

## Ce qui est faible

- La vue de l’arrivée demande 407 appels de dessin (2,7 M de triangles) pour un but de 350, ombres comprises ; les vues de l’entrée est sont au même niveau.
- Le vide est moins ouvert que sur l’illustration : la paroi des terrasses est plus proche et plus sombre l’après-midi, le pont paraît plus bas.
- À l’arrivée, on lit mal les habitants : ils sont dans l’ombre et petits, le chapeau de Pete se devine à peine dans la cabine.
- La corniche garde presque partout la même largeur.
- Les chutes tombent sans bassin et ne mouillent pas la roche ; le lit de la gorge est simple vu de près.
- Aucun chemin à pied ne descend au Fond ; la nacelle et la roue ne bougent pas.
- La porte de la serre et le quai n’ont pas été essayés à pied.
- Les vitres de la serre sont opaques : c’est leur absence qui laisse voir les plantes.
