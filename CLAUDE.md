# Raptor Drive

## Versions

Une nouveauté visible en jouant s’ajoute en tête de `CHANGELOG.md` avant de publier, sous un nouveau numéro (entier suivant, date du jour). Le jeu lit ce fichier : numéro sur l’accueil, liste derrière. Rien pour un changement que le joueur ne remarque pas.

## Performances

Avant d’ajouter ou de modifier ce qui tourne à chaque image ou en roulant (modèle, événement, effet, shader, interface, terrain, worker), lis le skill `performance` (`.claude/skills/performance/SKILL.md`) : budgets, pièges mesurés, façon de comparer. Ce qui reste à faire est dans `docs/suite-perf.md`.

## Recherche d’assets

Quand la tâche nécessite des modèles, animations, sons, images ou textures, mène la recherche de façon autonome. Vérifie d’abord les ressources existantes dans `assets/`, `public/models/`, `public/sounds/` et les crédits du README. Consulte [le guide MCP](docs/mcp-assets.md) pour les requêtes exactes, les licences, les limites et les procédures de connexion.

Les dix serveurs sont configurés dans Claude Code sur le poste de développement, pour ce projet. Utilise `/mcp` pour voir leur état. Cherche en anglais avec des termes concrets et compare d’abord 3 à 5 résultats. Si une source échoue, demande une connexion ou limite les téléchargements, essaie les autres avant de solliciter l’utilisateur.

| Besoin | Outils à privilégier |
|---|---|
| Modèles GLB, véhicules, décor | `assetgate.search_assets` avec `{"licence":"cc0","glb_only":true}` en plus de `query`, puis `assetgate.get_asset`. Compléter avec `shep3d`, `threenative.sketchfab_search_models` et `3dvalley` si authentifié. |
| Textures PBR et HDRI | `threenative.polyhaven_search_assets`, `threenative.ambientcg_search_assets`, puis `polyhaven.get_asset_files` pour les variantes Poly Haven. |
| Animations et packs VFX | `threenative.itch_list_downloads` pour Quaternius, KayKit et Brackeys. Voir les identifiants dans le guide. |
| Sons, musique et ambiances | `threenative.audio_search_assets`, `raptormedia.openverse_search` avec `kind: "audio"`, puis `sfxmint.search_sounds`. |
| Photos et références | `raptormedia.openverse_search` avec `kind: "images"` ou `raptormedia.nasa_search`. |
| Sprites, décals et icônes | `raptormedia.opengameart_search`, `gfxmint.search_assets`, `svgrepo.search_icons`. |

### Sélection et intégration

- Privilégie CC0. Vérifie sur la fiche originale la licence, l’auteur, les obligations de crédit et les droits de redistribution dans le dépôt public et dans le jeu. Conserve la provenance et les modifications. Pour Sketchfab, utilise `tools/sketchfab.mjs`, qui gère le jeton et les crédits.
- Compare les aperçus et les fichiers réellement accessibles. Pour la 3D, vérifie les dimensions, le pivot, les triangles, les matériaux et les décodeurs. Pour les textures, regarde la résolution, l’alpha et les normales OpenGL. Pour les sons, vérifie le codec avec `ffprobe`, la durée et la boucle.
- Pour inspecter une copie de confiance sans interface, utilise `blenderlab.get_blendfile_summary_datablocks_for_cli` avec un chemin Windows obtenu via `wslpath -w`.
- Une recherche seule ne justifie aucun achat, aucune génération payante ni l’envoi de fichiers privés. Garde les secrets dans leur configuration locale.
- Si l’intégration est demandée, optimise les fichiers hors ligne, réutilise les matériaux et vérifie les performances sur une scène représentative. Le jeu doit rester indépendant des MCP à l’exécution.
