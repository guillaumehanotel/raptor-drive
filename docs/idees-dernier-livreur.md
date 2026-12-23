# Le dernier livreur de boulangerie-pâtisserie

Proposition du 23 décembre 2026 · Mode solo à imaginer · Rien de ce scénario n’est encore codé.

Ça fait deux jours que personne n’a croisé de voiture. À la station, un type attend à côté
d’une pompe sèche. Il reste trois personnes dans les environs. Pete leur apporte de quoi tenir
jusqu’au prochain ravitaillement.

> — T’as les trois rations ? Merci. Dis, sur le carton, « à partager », c’est pour le flan
> ou c’est pour les trois rations ? Parce qu’ici ça commence à gueuler.

Prickly Pete est le dernier livreur de boulangerie-pâtisserie du désert. Les entrepôts où un four
marche encore préparent les rations des abris isolés. Avec l’eau et les conserves, on livre
ce qui est sorti du four ce matin. Hier, c’était des miches de campagne. Aujourd’hui, quelqu’un
a retrouvé du beurre. Pour la première fois depuis six mois, ça sent le croissant dans la voiture.

**Tout se joue au volant.** Rouler, choisir une direction, s’arrêter, repartir. Le personnage non
joueur (PNJ) est une silhouette fixe près du point de livraison. Une ligne sur le bon se coche,
une voix remercie Pete. C’est toute la scène. Les appels, les messages et la radio racontent le reste.

La survie, c’est d’abord celle des gens qui attendent. Le joueur la comprend en lisant ce qui manque,
en décidant qui ravitailler en premier et en entendant des nouvelles après son passage. Je garderais
la conduite actuelle, sans jauges de faim, de soif ou d’essence à surveiller.

## Ce que le jeu permet déjà

De la [première piste de convoyage](idees-objectifs.md), garder le choix entre piste et dunes.
Dans ce mode, raréfier les événements de circulation. Croiser un autre moteur en marche devrait
être assez inhabituel pour que le joueur se retourne. Aucune mission ne dépend de ce trafic.

| Aujourd’hui | Ce qu’on peut en faire |
| --- | --- |
| Le jeu cherche une destination à 10–14 km et en tire une autre dès qu’on entre dans son périmètre. La boussole et la mini-carte la montrent déjà (`src/mission.ts`, `src/hud.ts`). | Garder une seule flèche. Répartir cette distance entre plusieurs clients pour éviter de faire 40 km avant le premier bilan. |
| Le désert est généré par quartiers d’environ 3 km de côté. Il contient des relais routiers, gares de fret, camps et aérodromes. Le « dépôt » est un dépôt de carburant (`src/atlas.ts`). | Utiliser un site existant comme entrepôt de départ ou d’arrivée. Son nom sur le bon et le repère suffisent. |
| Le désert connaît déjà des tempêtes et des hordes. Les événements peuvent être coupés. | Réagir à ce qui arrive réellement sur la piste. Les trois livraisons restent faisables par temps clair et sans zombies. |
| Les bulletins parlent par-dessus la musique, même radio coupée. Le jeu détecte déjà les zombies renversés (`src/radio/bulletins.ts`, `src/zombies.ts`). | Faire passer des appels courts et compter les victimes d’un défi. Il reste à écrire les commandes, les personnages et le suivi de la tournée. |

## La fournée du jour

Le pain fait le gros des livraisons. Le reste dépend des réserves du fournil et de ce qu’on fête,
répare ou essaie de tenir éveillé à l’autre bout de la piste.

| Rayon | Ce que Pete peut charger | Qui en a besoin aujourd’hui ? |
| --- | --- | --- |
| Pains du quotidien | Baguette classique ou tradition, ficelle, flûte, boule, pain de mie | Un abri vient d’accueillir six personnes de plus. |
| Pains spéciaux | Miche au levain, pain complet, de campagne, de seigle, aux céréales, aux noix, aux figues | Un poste isolé attend plusieurs jours avant la prochaine tournée. |
| Viennoiseries | Croissant, chocolatine, pain aux raisins, chausson aux pommes, brioche, pain suisse, torsade au chocolat, chouquettes | La relève des guetteurs, au petit matin. |
| Salé | Jambon-beurre, sandwich poulet-crudités, pan bagnat, quiche lorraine, part de pizza, croque-monsieur, feuilleté au fromage, fougasse | L’équipe qui remet la pompe en état n’a plus de quoi cuisiner. |
| Pâtisseries individuelles | Éclair, religieuse, mille-feuille, flan, Paris-Brest, tartelette au citron, baba au rhum, chou à la crème | Un survivant a troqué deux piles contre le droit de choisir son dessert. |
| Gâteaux à partager | Fraisier, opéra, forêt-noire, saint-honoré, tarte aux pommes, aux fraises ou aux poires, tropézienne | Premier anniversaire depuis la réouverture de l’abri. |
| Biscuits et petits gâteaux | Canelés, financiers, madeleines, palmiers, sablés, cookies, macarons, cake marbré | Les derniers opérateurs radio font durer le café. |
| Fêtes | Galette des rois, couronne briochée, crêpes, bûche de Noël | Un camp tient encore un calendrier. Il a trois semaines d’avance sur les autres. |

**Pour générer le bon**, choisir un pain de base et deux ou trois spécialités disponibles dans
cet entrepôt. Répartir la fournée entre les abris selon leurs besoins. Afficher le produit et sa
quantité à chaque ligne. L’eau, les médicaments ou les piles peuvent compléter la livraison.
Changer de spécialités au prochain entrepôt et éviter celles des deux derniers bons quand le choix
le permet. Tout tient dans le texte et les voix, sans modèle à fabriquer pour chaque gâteau.

Certains messages préparent la fournée suivante. Si Pete livre du sucre à un entrepôt, il retrouve
des chouquettes sur le bon du lendemain. Si le courant revient, un fraisier apparaît enfin.
Le joueur découvre ainsi qu’un endroit reprend vie à travers ce qu’il est capable de produire.

## Une tournée possible · La part en plus

Le jeu choisit un entrepôt dans le désert généré. Pete démarre sur place. Un bip, puis le bon
s’affiche quelques secondes. Les quantités sont déjà réparties. Aucun inventaire à gérer.

```text
RAVITAILLEMENT 017   •   12 rations   •   Pain de campagne
□ Station-service     3 jambon-beurre + eau        2,1 km
□ Parc éolien         2 croissants + piles
□ Camp                7 parts de flan + lait en poudre
→ Entrepôt suivant    Gare de fret
```

Sous l’heure reste **1/3 · Station · 3 jambon-beurre + eau · 2,1 km**. On s’arrête une seconde dans
le repère. La livraison se valide même si la voix manque. On peut repartir dès le premier mot.
Passer à pleine vitesse ne suffit pas. Le klaxon reste facultatif et sans effet sur la mission.

**À la station**, un inconnu à côté de la pompe.

> — La citerne a crevé cette nuit. Avec tes bidons, on tient jusqu’à demain. Merci, vieux.

**Au parc éolien**, une femme au pied du mât.

> — Merci pour les piles. Si vous avez encore la boîte, je la veux bien aussi.
> Y a le dessin qui dit dans quel sens elles vont.

**Au camp**, un homme à l’entrée. Le bon indique automatiquement « 7 parts prévues · 8 livrées ».

> — C’est toi qui t’es souvenu de son anniversaire ? … Même moi j’avais oublié.

Plus loin, Dédé appelle.

> — Bon, je sais que t’as déjà livré, mais j’avais planqué mon flan dans la caisse du fond.
> Tu me le mets de côté, hein ?

Laisser un long moment de route vide après ça. Au prochain entrepôt, le nouveau bon remplace
l’ancien. La part en plus est une petite histoire à jouer une seule fois. La plupart des
tournées ont juste trois ou quatre arrêts, des inconnus et le bruit du moteur.

## Les trois voix qui reviennent

Réserver au moins trois livraisons par tournée à des inconnus. Les habitués peuvent rester
des voix pendant toute la partie. Leurs histoires avancent au fil des trajets, quel que soit le désert.

### Dédé · Le seul qui appelle pour rien

Au premier appel, le téléphone affiche **Garage**. On prend la phrase en cours.

> — … enfin bref, ils ont retrouvé la caravane.
>
> *Un bruit de vaisselle.*
>
> — Je te rappelle. Dis rien à ma mère.

Dédé raconte une connerie surtout pour entendre Pete se marrer. Il lui arrive de rire avant
d’avoir fini et de reprendre trois fois le même mot. Lui laisser de la place quand il attend
une réponse. Pete reste muet à l’écran.

**La caravane, quelques tournées plus tard**

> — Tu te rappelles le « À vendre » qu’on avait peint sur le toit ? Ben ils l’ont vue d’avion.
> Le mec m’a demandé combien j’en voulais.
>
> *Il aspire de l’air entre ses dents.*
>
> — J’ai dit huit cents, hein. J’sais pas si t’avais une idée, toi.

**Le calendrier du garage · Premier passage à une casse**

> — Oh, j’ai retrouvé le calendrier qu’on avait fait pour payer les maillots du club.
> Juillet, c’est toi à poil avec les deux enjoliveurs.
>
> *Il feuillette.*
>
> — Ah non, c’est moi. Toi t’avais pris les petits de la remorque.

**Les pains aux raisins · Message laissé très tôt le matin**

> — Dis donc, les deux escargots que tu m’as laissés hier, là. J’en ai bouffé un aux chiottes
> cette nuit, dans le noir. Ce matin j’y retourne, y avait encore les deux.
>
> *Un temps.*
>
> — Rappelle-moi.

**Le fraisier · Une commande pour un anniversaire de mariage**

> — Mets « À ma Josiane, vingt-cinq ans de bonheur ». Vingt-cinq en chiffres, ça prend moins
> de place. Et dessous, en tout petit, tu mets « sur trente-deux ».
>
> *Deuxième message, beaucoup plus tard.*
>
> — T’as pas fait écrire la fin, hein ?

**Les trois coups · Une tournée entière**

Dédé a reconnu la fréquence du camp où sa mère s’était réfugiée. Au premier arrêt, après le
merci du client, on entend du souffle. Au deuxième, trois coups. Dédé coupe court à son histoire.

> — Chut. Remets.
>
> *Les trois coups reviennent.*
>
> — C’est elle. Elle tape avec sa bague.

Au dernier arrêt, la liaison tient quelques secondes.

> **Une femme** — André ?
>
> **Dédé** — Ouais, maman.
>
> **La femme** — T’es avec le petit ?
>
> **Dédé** — Ouais. Il conduit.

Laisser la route en silence. Plus tard, une commande de deux rations peut reprendre cette voix
dans n’importe quel abri. La jouer après les trois coups et le message où Dédé fixe le prix de la caravane.

> — Merci, mon petit. Dis à André que j’en veux mille deux.

**Une nuit de tempête · Sans autre message jusqu’au retour du calme**

> — C’est moi. J’vais laisser le poste allumé à côté du lit. Si tu te plantes quelque part,
> tu m’appelles. Même si c’est juste pour me dire où t’es.
>
> — Bon. Je bouge pas.

### Gaspard, dit « le Cousin » · Tout ce qui vous manque

Partout où Pete s’arrête, quelqu’un a un cousin qui peut lui trouver ça. Au bout d’un moment,
Pete s’aperçoit que c’est toujours le même mec.

Voix de vieux routier, débit lent. Il connaît les réserves de tous les abris et sait exactement
ce que vaut une pile neuve depuis que les nuits se passent à écouter la radio.

Du [Smuggler](https://ratchetandclank.fandom.com/wiki/Smuggler), je garderais surtout son sens
particulier de la parole donnée. Il peut vous vendre la solution à un problème qu’il a lui-même
créé. Une fois la main serrée, il livre exactement ce qu’il a promis, même à perte. Et si vous
le roulez à votre tour, vous lui devenez franchement sympathique.

> **Première rencontre** — C’est vous, Pete ? J’ai une courroie pour vous. Gardez-la.
> Le jour où la vôtre pète, vous me devez une course.

Quelques tournées plus tard, il rappelle. Ni menace ni insistance. Il a tout son temps.

> — Vous l’avez toujours, ma courroie ? Bien. J’ai deux sacs de farine à monter.
> Un pour le fournil. L’autre, vous verrez, y a un monsieur qui attend.

Au second arrêt, un inconnu au milieu des carcasses d’avions.

> **Le destinataire** — Dites au Cousin que la prochaine fois, c’est moi qui pèse.

**Si la tournée comporte aussi du pain pour cet abri**

> **Le destinataire** — Le pain, vous pouvez le laisser là. La farine, attendez que mon frère soit parti.
>
> *Sur la route, le téléphone sonne.*
>
> **Le Cousin** — Il vous a parlé de son frère ? … C’est lui, le frère.

Jouer une seule des deux versions. La remise se valide dans les deux cas dès l’arrêt.

**Sa mission · Le prix du détour.** Après les trois livraisons, deux repères. L’entrepôt suivant
ou un abri à l’écart qui attend la farine. Le Cousin promet une caisse de piles pour une station plus loin
si Pete fait le détour. Proposer cette course seulement si la prochaine tournée passe par une station. S’arrêter à l’abri ajoute « Piles pour la station » au prochain bon.
Aller directement à l’entrepôt clôt la proposition. Les rations ordinaires partent dans les deux cas.

Si Pete a pris le marché, il apprend à la livraison que le Cousin a tenu parole.

> **La survivante** — Ah ben tiens. Y a encore mon nom dessus.

**Un appel où il n’a rien à vendre · Après une livraison de lait en poudre**

> — Les deux boîtes, vous les avez bien laissées là-bas ?
>
> *Il attend.*
>
> — Bon. Si la dame vous demande, vous les avez trouvées dans le camion.

### Véra · Les avis de décès de Radio Désert

Véra tient la rubrique la plus écoutée de la région. Dans un désert où les morts reviennent,
les familles veulent savoir **dans quel sens ils sont partis**. Elle donne le nom, les derniers
vêtements connus et, quand elle l’a, la direction prise par le défunt. Voix chaude et impeccable à l’antenne.
Au téléphone, elle parle très vite et on entend son briquet qui rate.

On l’entend d’abord entre deux bulletins. Puis, en pleine livraison…

> **À l’antenne** — Nous apprenons la disparition de Pete, livreur de son état. Selon ses dernières
> volontés, ses rations seront réparties entre les abris encore joignables.

Le téléphone sonne.

> **Véra** — Vous êtes où, là ? … Ah merde. Vous pouvez me passer quelqu’un de vivant qui le confirme ?

**Droit de réponse.** À l’arrêt suivant, la réplique habituelle du survivant sert de preuve de vie.
Un peu plus tard, Véra en rediffuse deux secondes et rétablit Pete sur la liste des vivants.
L’annonce est gratuite. Le démenti coûte quatre piles. Sur le reçu, le solde est déjà à zéro.

> **Véra, en privé** — Pour les rations j’ai pu les récupérer. Pour les éclairs, j’ai été prévenue trop tard.

#### Comment la jouer

Véra est excellente à son métier. Elle articule les noms, laisse le temps de noter un itinéraire
et lit la liste des abris qui répondent encore. Elle émet depuis un local sur batteries. Certains
soirs, elle n’a que quelques minutes d’antenne. Quand un abri est réellement en difficulté,
elle donne l’information clairement et garde ses commentaires pour plus tard.

Son premier souci est que le message arrive à la bonne personne. Si elle doit recommencer
un avis de décès pour corriger l’orthographe d’un nom, elle le recommence en entier. Garder
la même voix jusque dans les détails les plus incongrus. Réserver les apartés au travail de régie.

#### Les petits communiqués · En choisir un quand la route est calme

**Après une horde**

> Les occupants de la citerne peuvent sortir. Il en reste un contre la porte, côté charnières.
> Ouvrez vers vous.

**Une rectification**

> Dans l’avis de décès de dix-huit heures, il fallait entendre « le plus ancien occupant
> de l’abri » et non « le dernier ».
>
> Madame Lopes, je vous renouvelle nos excuses pour le passage des ferrailleurs.

**Distribution de pain**

> Vous êtes plusieurs à me demander quel jour on est.
> Pour les distributions de pain, on conserve le jeudi de la station de pompage.
> Pour les anniversaires, vous faites comme vous faisiez.

**Le recensement**

> On me demande ce qu’il faut inscrire dans la case « nombre de personnes à charge » pour un
> proche décédé qu’on garde attaché à l’extérieur.
>
> Est-ce que vous lui donnez toujours à manger ?
>
> *Elle attend la réponse dans son casque.*
>
> Alors deux. Vous vous comptez aussi, monsieur.

**La galette · Deux bulletins espacés sur le même trajet**

> Le guetteur qui trouvera la fève sera dispensé de garde cette nuit.
>
> *Plus tard, à l’heure de la relève.*
>
> Le poste de garde est vide. J’ai les six gagnants en ligne.
> On va procéder par ordre d’arrivée. Gérard, décrivez-moi votre fève.

**Une nuit sans nouvelles**

> Ce soir, huit abris ont répondu à l’appel. Hier, ils étaient sept.
> Pour ceux qui se souviennent de sa voix, c’est Marcel.

**Le courrier des familles**

> Un message pour Lucie, qui nous écoute peut-être au poste de pompage.
> Ta sœur est arrivée ce matin. Elle a le chien.
>
> *Du papier qu’on déplie.*
>
> Elle a les deux chiens.

**Après le grand nettoyage**

> Les trois familles du réservoir ont de nouveau accès au puits.
> L’eau remonte claire depuis ce matin. Vous pouvez reprendre la tournée habituelle.

**La brioche · À la fin d’un bulletin de rationnement**

> L’abri des éoliennes demande une brioche tressée pour dimanche. Je lis la suite.
>
> « Même si vous n’avez de quoi faire qu’un tout petit bout, faites la tresse. »

#### Le micro reste ouvert

**Les objets trouvés**

> **Antenne** — Une alliance a été retrouvée dans un pain de campagne.
>
> **À mi-voix** — On a prévenu sa femme ? … Non, pour le doigt.
>
> **Antenne** — Le fournil rappelle que tous les autres pains peuvent être consommés.

**La minute de silence**

> **Antenne** — À la demande des familles, nous observerons une minute de silence.
>
> *Deux secondes de blanc. Un grésillement.*
>
> **Véra, à mi-voix** — Remets un peu de souffle, Gérard. Ils vont tous changer les piles.

**Les dernières piles**

> **Antenne** — Pour économiser les batteries, nous écourterons désormais nos émissions de nuit.
>
> **À mi-voix** — Combien il reste ? … Ah.
>
> *Coupure nette. Laisser quelques secondes de silence avant la reprise de la musique.*

**L’avis de recherche**

> **Antenne** — René, soixante-huit ans, chemise à carreaux, a quitté l’abri ce matin.
> Si vous le croisez…
>
> **Loin du micro** — Papa, ferme la trappe. Tu fais rentrer le sable.
>
> **Antenne** — … remerciez-le de sa fidélité à nos programmes.

**La première pluie**

> **Antenne** — On nous signale les premières précipitations depuis onze mois.
>
> **Tout près du micro** — Ouvre la fenêtre, s’il te plaît.
>
> *On entend la pluie quelques secondes. Elle laisse filer le jingle.*

#### En ligne · Des gens qui ont besoin de quelque chose

**La preuve de vie · Variante du démenti après une livraison en cagettes**

> **Véra** — Et vous êtes certain qu’il s’agissait de Pete ?
>
> **Le témoin** — Il m’a engueulé pour les cagettes.
>
> **Véra** — Vous les lui avez rendues ?
>
> **Le témoin** — Qu’est-ce que ça vient foutre là ?
>
> **Véra** — Il me le demande sur l’autre ligne.

**Dédé achète un hommage à Pete · Enregistrement diffusé après le démenti**

> **Dédé** — Vous pouvez passer un petit mot pour mon copain ?
>
> **Véra** — Oui, je vous écoute.
>
> **Dédé** — « À Pete. On a retrouvé ton slip dans la boîte à gants. Josiane et moi,
> on aurait bien aimé en discuter avec toi. »
>
> **Véra** — Je mets ça dans les hommages ou dans les objets trouvés ?
>
> **Dédé** — Oh, dans les deux, si vous pouvez.

**Le Cousin réserve du temps d’antenne**

> **Le Cousin** — Combien ça me coûterait pour que vous passiez trente secondes de musique,
> demain à huit heures ?
>
> **Véra** — Le matin, c’est gratuit. Vous voulez entendre quoi ?
>
> **Le Cousin** — Le bulletin des stocks, il tombe bien à huit heures ?
>
> **Véra** — Oui.
>
> **Le Cousin** — Ce que vous voulez.

**La nuit, en privé · Après plusieurs tournées**

> — Pete ? Je coupe dans deux minutes. Vous avez encore combien de route ?
>
> *Un tiroir coulisse. Des pochettes en carton frottent les unes contre les autres.*
>
> — Bon. J’ai un disque qui fait quarante minutes. Ça vous ira, de l’accordéon ?
> Vous me dites quand vous êtes arrivé ?

### Les gens de passage

Tirer une silhouette fixe et une voix compatibles avec le lieu et la commande. Une station à sec
peut abriter un ancien pompiste, une guetteuse ou le dernier occupant d’une citerne souterraine.
Éviter deux fois la même voix sur un bon. Les survivants racontent les autres à travers une phrase.

> **Pain de mie** — Vous pouvez nous le trancher plus fin, la prochaine fois ? Mon père,
> quand il a fini sa tranche, il croit qu’il a plus droit à rien.
>
> **Croissants, relève de nuit** — Posez ça là. J’ai encore les mains pleines de gasoil. Merci.
>
> **Jambon-beurre** — Celui sans beurre, c’est lequel ? … Bon. Je vais lui dire que c’est celui-là.
>
> **Pain aux noix** — C’est le premier truc depuis le mois de mars que je mange parce que j’en ai envie.
>
> **Chouquettes** — Vous en aviez mis combien au départ ? … Non, c’est pour savoir si je réveille mon fils.
>
> **Deuxième livraison de piles dans la partie** — Merci. Vous direz à la dame de la radio que
> le gars qui tousse derrière elle, on l’entend beaucoup mieux qu’elle.

#### Ceux qui ont autre chose à faire que remercier Pete

Donner à chaque inconnu un souci précis qui existait avant que la voiture arrive. Une phrase
suffit pour qu’on puisse imaginer la dispute qui va reprendre dès que Pete sera parti.

**La gardienne de la citerne · Après une tempête**

> — L’eau, c’est bon, on a récupéré la pluie. Par contre, si vous voyez passer une porte bleue,
> y a mon pantalon derrière.

**Un ancien boucher · Livraison de sandwichs**

> — Il vous en reste un au jambon ? Je voudrais voir l’épaisseur qu’il coupe, maintenant qu’il est tout seul.

**Un homme à la gare de fret · Deux cafés et deux croissants**

> — Vous auriez l’heure exacte ? Merci. Si mon frère demande, vous êtes arrivé avant lui.

**La responsable des rations · Une brioche pour six**

> — Faudra leur dire d’arrêter de les tresser. Y en a un qui a compris comment la défaire
> par en dessous.

**Une femme au camp · Livraison d’une tarte entière**

> — Vous pouvez marquer « abîmée » sur le bon ? Sinon faut que je la garde pour quand on aura du monde.
>
> *Elle reprend, plus bas.*
>
> — Ça fait deux ans que je mets la table dehors dès que j’entends une bagnole.

**Un guetteur · Première livraison de nuit**

> — Quand vous repartirez, vous pourrez laisser les phares sur le mur un petit peu ?
> J’ai presque fini mon chapitre.

**Au pied d’une antenne · Du pain frais**

> — Attendez, dites-moi juste… quand vous êtes parti de là-bas, ça sentait dans toute la rue
> ou seulement devant ?

**Rythme en jeu.** Une seule prise par arrêt. Sur une tournée avec un appel long, garder les autres
remises courtes. Laisser finir la voix du client avant le téléphone. Si un message sérieux vient de
passer, attendre au moins l’arrêt suivant pour relancer une histoire comique. Garder le son du moteur
et de la piste dans les blancs.

## Comment raconter une histoire sur n’importe quelle carte

Écrire des scènes courtes avec une condition de départ et une conséquence que le jeu retient.
Au chargement, le jeu prépare d’abord une tournée ordinaire. Il regarde ensuite si une des histoires
en cours peut avancer sur ce trajet. Une scène importante au maximum, parfois aucune. Si plusieurs
sont possibles, favoriser celle dont on attend des nouvelles depuis le plus longtemps.

### Une histoire en trois voix · La doublette

Après un défi zombie réussi, retenir qu’un terrain de boules a été dégagé dans le secteur.
Jouer ces trois fragments dans l’ordre, sur des tournées différentes. Le terrain existe dans
leurs souvenirs. Le joueur n’a besoin de voir que la piste, la horde et le prochain abri.

**Au prochain arrêt · Un des finalistes**

> — Celui en marcel bleu que vous avez couché, là… Vous avez vu s’il avait les deux pieds dans le rond ?
>
> *Un temps.*
>
> — C’est pour la réclamation.

**Plus tard · Dédé a eu sa version**

> — Oh, j’ai eu le gros Lulu. Il paraît que t’as traversé la finale avec la bagnole.
> Tu sais qui c’était, le mort, au milieu du jeu ? Bébert.
>
> *Il commence à rire.*
>
> — Il a fallu qu’il morde le gros Lulu pour qu’ils arrêtent la partie.
> Et encore, Lulu, il avait le point. Il voulait finir.

**Un autre matin · Véra lit les résultats**

> — La réclamation concernant la finale de dimanche a été rejetée.
> Sur les deux photos fournies par la famille, les pieds de Bernard Laffitte sont dans le rond.
>
> *Elle tourne une page.*
>
> La commission demande une photo où l’on voit également Bernard.

Laisser l’affaire là. Si le joueur coupe les zombies, écarter cette histoire dès le départ.
Une fois le défi réussi, la suite peut se jouer sur n’importe quelle carte.

### Une histoire sans chute · Le pain du lundi

À glisser sur deux bons éloignés. Un seul client à l’écran à chaque fois. Aucun retour imposé
au premier abri.

**Une femme commande deux miches bien cuites.**

> — J’en prends toujours deux depuis qu’ils ont fermé la route. Mon frère était au poste de pompage.
> Si vous passez par là, c’est Lucien. Vous lui dites qu’elle est de lundi.

**Plusieurs tournées après**, dès qu’un poste isolé se trouve naturellement sur le trajet,
le bon comporte une miche bien cuite pour Lucien. Le fournil en a refait une.

> — De lundi ?
>
> *Il souffle par le nez.*
>
> — Elle faisait ça quand on était gosses. Elle disait qu’il était de lundi pour qu’on mange
> d’abord le vieux.
>
> — Elle est où, maintenant ?

Au départ du quai suivant, un message de deux mots apparaît sur le téléphone. « Adresse transmise. »
La première voix reste celle d’une inconnue rencontrée une fois sur la route.

### Quand deux histoires se croisent

Une fois le démenti diffusé, le jeu peut révéler qui a réglé la facture en fonction des rencontres
déjà faites. Choisir une seule version et la conserver.

- Si le joueur a entendu « André », celui-ci laisse un vocal. « J’ai repris le forfait qu’on avait pris
  pour ta belle-mère. Il nous reste deux décès chacun. »
- Si Pete travaille régulièrement pour le Cousin, Véra précise que les piles viennent de lui.
  « Il a dit de les mettre sur le compte de la farine. »
- Si on ne connaît encore aucun des deux, Véra rappelle. « C’est votre premier démenti ?
  Alors c’est offert. Gardez bien mon numéro. »

### Deux parties, le même démenti

| | Dans le Mojave | Dans le Namib |
| --- | --- | --- |
| Tournée tirée | Station, casse, camp | Parc éolien, aérodrome, relais, gare de fret |
| Témoin | « Pete, t’as oublié un bidon. » | « Merci, Pete. Les piles, c’est pour la balise. » |
| Plus tard | Dédé appelle au sujet du forfait. | Véra remercie le Cousin pour les piles. |

Ces exemples illustrent deux tirages possibles. Chaque scène peut tomber dans les deux déserts.
Si le prochain client n’a aucune réplique de témoin prévue, prendre la voix du prochain abri qui en a une.
Garder les appels de Véra accessibles même sans musique ni événements aléatoires.

## Les zombies · Combien en aurait-on écrasé sans faire exprès ?

Si on en renverse déjà des dizaines en allant chercher le pain, le défi commence quand on doit
**changer sa façon de conduire**. Je testerais deux formats.

**Le chasse-neige.** Un abri ne peut plus accéder au puits. Trois concentrations de zombies barrent une
piste secondaire. Viser **100 zombies en 90 secondes, dont au moins 20 dans chaque secteur**.
Les compteurs apparaissent en entrant sur la piste. Il faut choisir entre refaire une passe dans
un groupe dense et garder assez de temps pour atteindre le dernier. En cas de réussite, un message confirme que les familles
peuvent retourner au puits. En restant sur l’itinéraire normal, on décline sans ouvrir de menu.

**Le grand nettoyage.** Les familles du réservoir demandent de dégager les environs. Mesurer combien de
zombies Pete renverse par kilomètre sur ses dernières tournées ordinaires et viser environ le double
sur la distance annoncée. À 6 par kilomètre sur un bon de 12 km, ça donne **144 zombies**. Le quota
est fixé au départ, les détours ne le font jamais grimper. En cas de succès, Véra diffuse le bulletin du réservoir.

Ces chiffres sont des hypothèses d’essai. Le jeu limite actuellement la population à 60 marcheurs
simultanés, dont certains peuvent être des Uruk-hai. Pour le chasse-neige, faire venir les groupes
successivement et vérifier en conduite qu’il y a assez de cibles avec une marge pour les ratés.
Compter chaque zombie une seule fois quand le véhicule le renverse. Exclure les corps et les
Uruk-hai. Tant qu’on manque d’historique pour le quota ou de cibles pour un défi, proposer une
autre mission. Les livraisons restent valides quel que soit le résultat.

## Quand la survie change le trajet

Une seule contrainte spéciale à la fois. Chaque décision se prend en conduisant.

| Mission | Au volant | Ce qu’on entend ensuite |
| --- | --- | --- |
| **Le dernier bidon** | Deux abris sur le bon, un seul bidon supplémentaire. Le premier servi le garde. Les deux reçoivent leurs rations. | L’un peut remettre la soupe au menu. L’autre rappelle « Si tu croises un autre abri, dis-leur de garder la flotte. » Le prochain bon donne la priorité à une demande d’eau. |
| **Le silence radio** | Sur le trajet vers l’entrepôt, un quatrième abri cesse de répondre. Faire le détour jusqu’au repère ou continuer. | Sur place, une voix remercie Pete pour les piles. Si on passe son chemin, le prochain bulletin signale que l’abri reste injoignable. |
| **La relève** | Servir le poste de garde avant l’abri voisin pour que les veilleurs aient leurs croissants avant d’aller dormir. | Si on les livre en second, « Ils dorment déjà. Je leur dirai que c’était du pain complet. » |
| **La dernière caisse de levure** | Faire un détour par un dépôt qui a encore de la levure avant de rejoindre le fournil. | Sur le bon suivant, « Reprise de la production de brioches ». Dédé demande si la route est ouverte aux familles. |
| **Le mille-feuille** | Livrer la pâtisserie sans tonneau. | Si Pete s’est retourné, « Ça tombe bien, j’avais qu’une cuillère. » |
| **La réserve** | Le prochain entrepôt est à sec. Passer par une cache de rations sur un site existant avant de le rejoindre. | « Ça nous fait trois jours. Quatre si Gilbert dort tard. » |

Pour les choix entre deux destinations, afficher les deux repères et la conséquence en une ligne.
Le premier arrêt tranche. Si on commence par une version à flèche unique, garder les tournées
ordinaires, les trois coups de Dédé et le faux décès. Ces histoires n’exigent aucun embranchement.

## Comment avancer sans revoir les mêmes clients

- Choisir d’abord le prochain fournil, dans une direction qui prolonge le trajet précédent. Viser
  8 à 12 km à vol d’oiseau entre quais. Garder les clients dans un couloir entre les deux, classés
  du départ vers l’arrivée. Montrer les distances à vol d’oiseau comme aujourd’hui.
- Préférer trois abris différents et un quatrième arrêt seulement s’il tombe sur le chemin.
  Écarter les coordonnées des deux dernières tournées, même si on y revient par une autre route.
  Le quai d’arrivée devient naturellement le seul lieu commun avec le départ suivant.
- Si le secteur est pauvre, élargir le couloir puis placer une silhouette fixe sur une aire dégagée.
  Une mécanicienne peut travailler à la gare comme à la casse. Pour l’histoire, garder le personnage
  et adapter le décor. Vérifier les accès avant d’envoyer le bon. Éviter de calculer tous les quartiers
  d’un coup, ce qui pourrait figer la conduite.
- Figer la liste dès l’appel. Mémoriser le désert, les étapes, les choix et les répliques déjà jouées.
  Changer de véhicule conserve le bon. Avec `N`, prévenir que les adresses vont changer, puis replacer
  les clients restants dans le nouveau désert en gardant les livraisons acquises.
- Le téléphone ne bloque jamais la conduite. Un appel ignoré devient un message lisible au menu.
  Un détour, une tempête ou une remise sur roues ne font perdre aucune commande.

## Donner une voix aux habitants avec ElevenLabs

Les bulletins actuels sont fabriqués avec Piper (`tools/build-radio-voices.py`). Pour les dialogues,
générer les prises avec ElevenLabs en amont et livrer les fichiers audio avec le jeu. On peut ainsi
réécouter chaque blague en contexte, sans appel au service pendant la partie ni clé dans le navigateur.

**Essai de voix pour Véra.** Les [balises audio d’ElevenLabs](https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/how-do-audio-tags-work-with-eleven-v3-and-v4)
permettent de demander un changement de jeu au milieu du texte avec Eleven v3 ou v4. Essayer cette
prise avec une voix française naturellement posée. Les indications entre crochets sont des consignes
à tester, leur effet dépend de la voix choisie.

```text
Une alliance a été retrouvée dans un pain de campagne.
[whispers] On a prévenu sa femme ? … Non, pour le doigt.
[formal] Le fournil rappelle que tous les autres pains peuvent être consommés.
```

Comparer avec un montage en trois morceaux enregistrés avec la même voix. Garder les deux phrases
d’antenne dans une seule prise pour retrouver exactement le même débit. Insérer entre elles
l’aparté enregistré séparément, un peu plus bas, comme si elle s’était tournée sur sa chaise.
Pour la minute de silence, régler le blanc au montage. Écouter en roulant avec le moteur et la
musique avant de valider. Si on perd un mot de l’aparté, remonter la voix. Sous-titrer sans balises.

Réserver une voix à chacun des trois habitués. Pour les inconnus, enregistrer par exemple huit voix
avec six répliques chacune. Associer à chaque prise ses conditions d’emploi (métier, produit, nuit,
casse éventuelle). Tirer ensemble la voix et le texte pour conserver le rythme de la blague.
Garder les quantités et distances variables à l’écran. Quand les prises compatibles sont épuisées,
laisser quelques livraisons se terminer sur un simple « Merci » ou le bip du bon.

Afficher le prénom et les sous-titres même si le son manque. Baisser la musique pendant les voix,
attendre la fin d’un bulletin déjà lancé et différer le suivant. Filtrer légèrement les appels,
laisser les voix des survivants naturelles. La validation de la livraison reste indépendante du son.

## Le premier essai que je construirais

Générer plusieurs tournées consécutives sur des déserts tirés au hasard. Commencer par le faux décès,
avec des silhouettes entièrement fixes et aucune circulation. Essayer avec et sans zombies, puis changer de désert entre
l’annonce et le démenti.

- Est-ce que le témoin parle de la marchandise réellement livrée ? Le second bulletin sur la fève doit attendre le premier.
- Est-ce que le démenti a un seul payeur, même si on connaît déjà Dédé et le Cousin ?
- Peut-on livrer partout en se garant, sans autre commande et sans attendre la fin d’une phrase ?
- Sur le même trajet, comparer une conduite ordinaire et une tentative volontaire du chasse-neige.
  Si les deux réussissent aussi souvent, revoir le tracé et les objectifs avant d’ajouter des hordes.
