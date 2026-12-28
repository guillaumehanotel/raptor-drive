# Douze cartes pour le monde fini

À comparer dans `labs.html?world-lab&gallery=1`. Les notes viennent de `src/realm/score.ts`, les fichiers sont dans `public/realms/`. 410 cartes ont été notées (260 en 42 × 32 km, 90 en 36 × 36, 60 en 48 × 36), les 23 meilleures regardées une à une, douze gardées. **Rien n’est choisi : c’est à Guillaume de trancher.**

Durées : par la route, à un rythme soutenu sans boost (environ 180 km/h de moyenne).

## Les trois que je recommande

**1. Le Carrefour** (graine 15, 42 × 32 km, 94/100). La Corolle est à la rencontre de trois régions, toutes à moins de cinq minutes. Port-à-Sec, à neuf minutes, ouvre sur une mer de sel de 60 km² : c’est le vrai grand voyage. Les Balcons ont deux falaises face à face, comme dans le document des villes.
Ses défauts : deux liaisons sur neuf n’ont qu’une seule bonne route, et Poste 9 est à une minute et demie de la capitale, trop près pour une étape.

**2. Le Lac Blanc** (graine 170, 42 × 32 km, 93/100). La Corolle est au milieu d’un grand lac pâle : la fleur se verra de très loin, de tous les côtés. Les Balcons ont le site le plus rocheux de toutes les cartes retenues.
Ses défauts : Port-à-Sec est à onze minutes, donc tard dans l’histoire ; le tour du lac est plat ; une région n’a que neuf installations, épaves ou relais.

**3. La Compacte** (graine 14, 36 × 36 km, 95/100). Même contenu dans un monde plus ramassé : aucune ville à plus de dix minutes, et une côte de sel continue de la capitale au port.
Ses défauts : Port-à-Sec et Tribord arrivent très tôt, et la sensation de grand voyage est plus faible.

Elle a la meilleure note des trois et n’est pourtant que troisième : la note mesure la répartition, pas la grandeur. Au volant, le monde se traverse vite (voir plus bas), et c’est ce qui m’a fait préférer les deux plus larges.

## La taille se juge au volant

Un pilote automatique sans erreur, pied au plancher dans le Ranger, tient 225 km/h sur route et 290 au boost (mesuré avec la vraie physique, `tools/realm-ride.mjs`). À ce rythme, 42 km en ligne droite se traversent en neuf à onze minutes. Le laboratoire de conduite trouve 155 km/h de moyenne en Land Cruiser : les véhicules changent beaucoup la taille ressentie. Si cela paraît court, deux leviers : le boost limité du mode Histoire, ou un monde de 48 × 36 km (« Le Carrefour, en grand », même géographie, mais un lieu tous les 1,4 km au lieu de 1,2 : il paraît plus vide).

## Ce que les notes ne disent pas

- Les six déserts, les panoramas et le bassin sont presque toujours à 100 : le placement les garantit. Ce qui sépare vraiment les cartes, ce sont les routes, les itinéraires de rechange, les distances et la répartition.
- 5 à 9 % des routes ne rejoignent pas le grand réseau, surtout près des bords, où la limite les coupe. Aucun lieu habité n’en dépend.
- Les limites sont tirées au sort par la graine. Elles ne suivent pas encore la proposition de `docs/univers/regions.md` (tempête à l’est, poste-frontière au sud…) ; elles se changent côté par côté dans le laboratoire.

## Chercher d’autres cartes

```sh
node tools/search-realms.mjs scan 261 500          # note les graines 261 à 500
node tools/search-realms.mjs list 20
node tools/search-realms.mjs keep docs/aventure/cartes/choice.json
```
