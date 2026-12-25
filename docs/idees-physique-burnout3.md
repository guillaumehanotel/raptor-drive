# Idées de physique tirées de Burnout 3

Analyse du 18/12/2026 du portage natif [u0rhs/burnout3-native](https://github.com/u0rhs/burnout3-native)
(clone local : `~/Workspaces/burnout3-native`). Question : peut-on reprendre sa physique dans raptor-drive ?

## Copier le code : non

- La physique est dans `gen/` : le code d'EA traduit en C++. D'après `LICENSING.md`, il « remains the property of its
  owners » et le projet ne donne aucune licence dessus. Seuls le code du portage et sa documentation sont sous MIT.
- raptor-drive est un dépôt **public**, republié à chaque push : y mettre ce code, même traduit en TypeScript, reviendrait
  à publier le code d'EA. Les réglages par voiture (`DATA/VDB.XML`) viennent du disque du jeu : ne pas reprendre leurs
  valeurs non plus.
- Ce qui est permis : s'inspirer des **comportements** décrits en clair dans leur doc MIT
  (`docs/modding/tuning-options.md`, sections HANDLING et ENGINE & SPEED), puis les écrire avec notre code et nos valeurs.

## Et ce serait une mauvaise affaire de toute façon

- Environ 5 500 lignes de C issu de la décompilation (`func_001C7880`…) rien que pour les classes de voiture, sans
  compter le gestionnaire physique et le moteur de collision.
- Leur propre monde de collision, fait pour des circuits découpés à l'avance, et un code de remise en piste qui dépend
  du tracé. Chez nous : Rapier et un désert généré à la volée.
- Conçu pour une voiture de course sur bitume. Dans Burnout, le type de sol ne change que le son et les vibrations de la
  manette, jamais l'adhérence : on perdrait le sable, la boue, le sel et les débattements de suspension du Raptor.

## Ce qui vaut la peine d'être repris

État au 25/12/2026 : le point 1 existe déjà sous une autre forme (`updateSteering` dans `src/vehicle.ts` réduit l'angle des roues quand la
vitesse monte). Le point 7 n'existe que pour le son. Les points 2 à 6 ne sont pas faits. Ils toucheraient les 18 véhicules, chacun réglé à
part depuis le 24/12/2026 : tout serait à revérifier avec `test-vehicles`.

À écrire dans `src/vehicle.ts`, avec les réglages de `src/profiles.ts`. Classé du plus rentable au moins rentable :

1. **Braquage qui diminue avec la vitesse** (~½ journée avec le 2) : angle max = `A - 1,4° × (vitesse en m/s - V0)`,
   borné entre un minimum et un maximum. Le volant suit la manette d'au plus X par image.
2. **Freinage en virage** : traînée = `v² × (Cd + braquage² × k)`. Tenir le braquage à fond coûte de la vitesse.
3. **Façons de lancer une dérive** (~1 journée), en plus du frein à main :
   - un coup de frein en braquant, la pression nécessaire diminuant avec la vitesse ;
   - le braquage tenu à fond à haute vitesse, qui finit par la déclencher tout seul ;
   - un atterrissage de travers au-delà d'un certain angle, qui part directement en dérive.
4. **Dérive dosée** (~2 jours, refonte de `drift*`) : la force latérale mélange une poussée scénarisée et l'adhérence
   normale. La part de glisse diminue quand l'angle s'ouvre ; au-delà d'un angle maximal, une poussée fixe ramène droit.
   La vitesse de rotation est plafonnée selon la vitesse.
5. **En l'air** (~1 journée) : gravité en plus = `masse × (10 + vitesse en mph × coef / 10)`, et le tonneau perd une
   part de sa vitesse de rotation à chaque pas. À doser : les sauts sur les dunes font partie du plaisir.
6. **Points d'application des forces** : freinage, accélération et virage appliqués à une hauteur donnée, pour faire
   plonger, cabrer et pencher la caisse par la physique (aujourd'hui en partie simulé visuellement par `body-lean.ts`).
7. **Moteur et boîte** : couple qui monte de 50 % à 100 % avec le régime puis retombe à 75 % au rupteur, rétrogradage
   selon le régime et l'accélérateur, rupteur qui « bégaie ». Utile surtout pour le son du V6.

Par où commencer : le point 2, qui rapporte beaucoup pour peu de risque.
