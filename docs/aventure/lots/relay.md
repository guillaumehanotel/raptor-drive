# Les Trois-Gouttes, et la première livraison

Lots G et N. Code : `src/relay/` (le lieu), `src/pilot/` (la tranche), `src/labs/restoration/` et `src/labs/pilot/` (leurs pages).

## Le relais (`?restoration-lab`)

Un seul lieu, dessiné par le code avec le kit de `src/architecture/`. Il se pose n'importe où : `new Relay(arena, { site: { at, heading }, … })`.

| État | Ce qui change |
|---|---|
| 0 À sec | Sable jusqu'aux vitrines, rouille, store déchiré, enseigne tombée, conduite éclatée, arbre mort, Fernand endormi, seau vide |
| 1 Sécurisé | Citerne dégagée, pompe libre de ses racines, un peu moins de sable |
| 2 Raccordé | L'eau descend le canal à 2,6 m/s, premières pousses depuis la source, moitié des lampes, Fernand se réveille |
| 3 Réhabilité | Plus de sable, façades nettes, prairie, stores neufs, enseignes, guirlandes, étal, potagers, pick-up, Josette, Gilbert, four qui fume, soir qui tombe |

L'état est déduit du travail fait, il n'est jamais posé à la main : quatre gestes dans n'importe quel ordre (citerne au treuil, racines, vanne du toit au grappin, raccord), puis le bocal. Le travail est enregistré à chaque geste, position de la citerne comprise.

« Avant / après » prend deux images du même œil et les superpose sous un curseur ; la partie en cours est rendue intacte.

## La première livraison (`?first-delivery`)

Le relais, le garage de Pete, la carte finie, les outils et le boost limité, réunis. `src/pilot/way.ts` trouve sur la carte la route goudronnée qui passe devant `relay.trois-gouttes`, y tourne le relais, puis choisit un terrain plat pour le garage entre 2,3 et 3,3 km de route.

Téléphone → route et poteaux → La Corolle au loin → relais → eau → bocal → retour au véhicule → tournée chronométrée « La fournée de Fernand ». Quatre points de reprise dans le panneau ; la partie reprend où on l'a laissée.

## Ce qui est triché

- La Corolle vue du relais est une maquette posée à 1,5 km : la vraie place sur la carte est à plus de 4 km, au-delà de ce que la page dessine.
- La vue s'arrête à 2,6 km et rien n'est construit hors du couloir de la route : on peut quitter la route, il n'y a rien à y trouver.
- Les habitants sont des silhouettes sans animation de marche.

## À reprendre

- Répliques jamais relues par Guillaume, voir `docs/univers/tranche-jouable.md`.
- `relay_notice` (l'affiche de la mairie) et les deux répliques de Gilbert ne sont pas jouées.
