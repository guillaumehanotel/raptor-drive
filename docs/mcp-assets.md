# Chercher des assets avec Claude Code

État vérifié le 22 décembre 2026 dans Raptor Drive, sous WSL avec Claude Code 2.1.356. Les MCP servent à la production des assets. Le jeu ne dépend d’aucun de ces serveurs à l’exécution.

## Démarrer

Ouvrir une nouvelle session Claude Code à la racine du dépôt. Dans le terminal, `claude mcp list` affiche les connexions. Dans Claude, `/mcp` permet de consulter les outils, de reconnecter un serveur et de s’authentifier. Les connexions sont déjà enregistrées sur cette machine. Une copie du dépôt sur une autre machine nécessite l’installation ci-dessous.

**Seul 3D Valley demande encore une connexion pour rechercher.** Dans `/mcp`, choisir `3dvalley`, lancer l’authentification puis approuver le compte gratuit dans le navigateur. Tester ensuite `search_assets` avec `{"q":"barrel","limit":2}`. La découverte des outils réussit même sans compte, mais la recherche renvoie HTTP 401. [Guide officiel](https://3dvalley.com/mcp-server)

Exemple de demande à donner à Claude :

> Trouve trois candidats pour un camion-citerne abandonné, une texture de rouille et un son de vent en boucle. Commence en CC0. Vérifie les fiches originales, les aperçus et les liens de fichiers. Compare licence, coût de redistribution, dimensions, triangles, poids, résolution ou durée selon le cas. Indique les crédits à conserver. Propose un choix par catégorie pour Three.js. Ne dépense rien.

## Connexions testées

Le test sépare la connexion Claude, l’appel MCP et la récupération d’un fichier. Un résultat de recherche ne garantit ni le téléchargement ni les droits de redistribution.

| Serveur Claude | À utiliser pour | Test réel et limites |
|---|---|---|
| [assetgate](https://github.com/codepawl/asset-gate) | Modèles, matériaux, HDRI, animations, variantes de poids | `search_assets` → `get_asset` → GLB Kenney de 6 140 octets récupéré et identifié comme glTF 2.0. 150 triangles, Meshopt, unités à contrôler. |
| [threenative](https://github.com/ThreeNativeHQ/threenative-asset-mcp) | Recherche spécialisée 3D, PBR, sons, packs et animations | Poly Haven, ambientCG, Sketchfab, Fab, Smithsonian, Polyfork, catalogue audio et pack itch.io testés. Un flux OGG de vent a répondu HTTP 200. La recherche Kenney directe a échoué, passer par Asset-Gate. |
| [shep3d](https://3d.shep.bot/) | Deuxième moteur de recherche 3D | `search_assets` avec `crate` a trouvé Wooden Crate 01 sur Poly Haven. Peut être plus lent. |
| [polyhaven](https://github.com/RN0000/polyhaven-mcp) | Variantes par résolution, cartes PBR, taille et URL | `get_asset_files` a renvoyé les fichiers de `coast_sand_rocks_02`. Pour le texte libre, préférer ThreeNative. |
| [raptormedia](../tools/assets-media-mcp.py) | Photos, sons, sprites, références et archives | Serveur local développé pour le projet. Métadonnées Openverse, Wikimedia via Openverse, NASA et OpenGameArt testées. Début de MP3 et d’aperçus JPEG reçu. |
| [sfxmint](https://sfxmint.com/mcp) | Effets, ambiances, boucles et musique | `search_sounds` → `ambience-wind-31`, 8,91 s. L’URL OGG a répondu HTTP 429. Attendre la levée de la limite ou utiliser ThreeNative et Openverse. |
| [gfxmint](https://gfxmint.com/mcp) | Décals, masques VFX, PNG, UI et arrière-plans | `search_assets` avec `smoke` a renvoyé des résultats. Les fichiers de production demandent une clé et peuvent consommer des crédits. |
| [svgrepo](https://www.svgrepo.com/mcp) | HUD, carte, pictogrammes de véhicules, signalétique | `search_icons` avec `truck` → `delivery-truck` nº 547217. Vérifier la licence individuelle et conserver le crédit SVG Repo. |
| [3dvalley](https://3dvalley.com/mcp-server) | Modèles, PBR, HDRI, filtres de taille et de triangles | Connexion et liste des outils OK. Recherche en attente de l’authentification ci-dessus. |

Le dixième MCP, [Blender Lab](#blender-lab-depuis-wsl), intervient après la recherche pour examiner les fichiers.

## Recettes de recherche pour Claude

Le nom complet d’un outil suit la forme `mcp__serveur__outil`. Les termes anglais donnent généralement de meilleurs résultats. Commencer par 3 à 5 réponses, puis ouvrir les fiches des meilleurs candidats.

| Serveur et outil | Arguments d’exemple |
|---|---|
| `assetgate.search_assets` | `{"query":"rock","licence":"cc0","glb_only":true,"limit":5}` |
| `assetgate.get_asset` | `{"id":"kenney-glb:castle-kit/rocks-large","tier":"web"}` |
| `shep3d.search_assets` | `{"query":"crate","free_only":true,"downloadable_only":true,"limit":3}` |
| `threenative.polyhaven_search_assets` | `{"query":"rock","limit":3}` |
| `polyhaven.get_asset_files` | `{"id":"coast_sand_rocks_02"}` |
| `threenative.ambientcg_search_assets` | `{"query":"asphalt","limit":3}` |
| `threenative.sketchfab_search_models` | `{"query":"tanker","downloadable":true,"limit":3}` |
| `threenative.fab_search_assets` | `{"query":"rock","limit":3}` |
| `threenative.smithsonian_search_assets` | `{"query":"fossil","limit":3}` |
| `threenative.polyfork_search_models` | `{"query":"car","limit":3}` |
| `threenative.itch_list_downloads` | `{"packId":"brackeys-vfx-bundle"}` ou `{"packId":"quaternius-universal-animation-library-1"}` |
| `threenative.audio_search_assets` | `{"query":"wind","limit":3}` |
| `sfxmint.search_sounds` | `{"query":"wind","loop":true,"limit":3}` |
| `raptormedia.openverse_search` | `{"query":"wind","kind":"audio","license":"cc0","limit":3}` |
| `raptormedia.openverse_search` | `{"query":"desert","kind":"images","source":"wikimedia","limit":3}` |
| `raptormedia.nasa_search` | `{"query":"desert","kind":"image","limit":3}` |
| `raptormedia.opengameart_search` | `{"query":"dust","limit":3}` |
| `gfxmint.search_assets` | `{"query":"smoke","limit":3}` |
| `svgrepo.search_icons` | `{"query":"truck","limit":3}` |

### Autres sources et solutions de repli

- **Effets** — [Kenney Splat Pack](https://kenney.nl/assets/splat-pack), [Particle Pack](https://kenney.nl/assets/particle-pack), [Unity Labs Flipbooks](https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks), [Brackeys](https://brackeysgames.itch.io/brackeys-vfx-bundle) et [OpenGameArt](https://opengameart.org/). Les deux pages Kenney ont répondu. Le connecteur OpenGameArt lit le filtre CC0 du site et peut nécessiter une adaptation en cas de refonte.
- **Matériaux** — [API Poly Haven](https://polyhaven.com/our-api) et [ambientCG](https://ambientcg.com/api/v2/full_json?q=asphalt&limit=1) ont répondu sans clé. Pour une intégration de l’API Poly Haven en direct, respecter ses conditions de crédit et identifier le client. [CGBookcase](https://www.cgbookcase.com/textures/) et [ShareTextures](https://www.sharetextures.com/) ont répondu en navigation web.
- **Images et son** — [Openverse](https://api.openverse.org/v1/) indexe notamment Flickr, Wikimedia et Freesound. Le serveur local filtre par défaut sur CC0. Les originaux Flickr testés ont répondu 502 et Wikimedia a limité l’accès direct. Distinguer une miniature d’un original. Pour la [NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/), contrôler les crédits tiers, personnes et marques. L’[API Freesound directe](https://freesound.org/help/developers/) requiert une clé distincte.
- **Animations** — [Quaternius](https://quaternius.com/), [KayKit](https://kaylousberg.itch.io/) et les packs reconnus par `itch_list_downloads`. La liste est limitée aux packs pris en charge.
- **Textures et fichiers locaux** — commencer aussi par l’inventaire de `assets/`, `public/models/`, `public/sounds/` et les crédits du README. Cela évite les doublons.

### Sketchfab est déjà authentifié

La vérification de l’identité par l’API Sketchfab a réussi avec le jeton existant. `SKETCHFAB_TOKEN` reste dans le fichier local `.env` ignoré par Git. ThreeNative fait les recherches publiques sans ce secret. Utiliser le [script du projet](../tools/sketchfab.mjs) pour les fichiers et les crédits.

```bash
node tools/sketchfab.mjs search "abandoned truck" --max 10000 --license by,cc0 --count 8
node tools/sketchfab.mjs show UID
node tools/sketchfab.mjs get UID
```

Sur une autre machine, créer un jeton dans les [paramètres Sketchfab](https://sketchfab.com/settings/password), puis ajouter `SKETCHFAB_TOKEN=…` dans `.env` sans écraser ses autres entrées. Ne jamais copier sa valeur dans le chat, les commandes versionnées ou les journaux.

## Installer sur une autre machine

Dans la racine du dépôt, avec Claude Code, Git, Node 22 récent, npm, uv, Python 3.11+ et, pour le traitement audio, FFmpeg et FFprobe. Exécuter uniquement les installations manquantes. La [portée locale Claude Code](https://code.claude.com/docs/en/mcp) enregistre ces serveurs pour ce chemin de projet dans `~/.claude.json`.

```bash
claude mcp add --scope local --transport http assetgate https://assets.codepawl.com/mcp
claude mcp add --scope local --transport http shep3d https://3d.shep.bot/mcp
claude mcp add --scope local --transport http svgrepo https://mcp.svgrepo.com
claude mcp add --scope local --transport http sfxmint https://sfxmint.com/api/mcp
claude mcp add --scope local --transport http gfxmint https://gfxmint.com/api/mcp
claude mcp add --scope local --transport http 3dvalley https://3dvalley.com/mcp
```

Les outils locaux ont leurs propres dépendances, hors du jeu. Depuis WSL ou Linux :

```bash
base="$HOME/.local/share/raptor-drive"
mkdir -p "$base/mcp"
npm install --prefix "$base/mcp" --ignore-scripts --save-exact threenative-asset-mcp@0.24.1
git clone https://github.com/RN0000/polyhaven-mcp.git "$base/polyhaven-mcp"
(
  cd "$base/polyhaven-mcp" || exit 1
  git checkout --detach 7e3c22ed0f88ec10772786958826451514eb9007
  npm ci --ignore-scripts
  npm audit fix --ignore-scripts
  npm run build
)
nodebin="$(command -v node)"
claude mcp add --scope local threenative -- /usr/bin/env -i HOME="$HOME" PATH="/usr/bin:/bin" "$nodebin" "$base/mcp/node_modules/threenative-asset-mcp/dist/index.js"
claude mcp add --scope local polyhaven -- /usr/bin/env -i HOME="$HOME" PATH="/usr/bin:/bin" "$nodebin" "$base/polyhaven-mcp/build/index.js"
claude mcp add --scope local raptormedia -- /usr/bin/env -i HOME="$HOME" PATH="/usr/bin:/bin" "$(command -v uv)" run --script "$PWD/tools/assets-media-mcp.py"
claude mcp list
```

Sur la machine testée, les serveurs Node emploient Node 22.23.3 et les deux installations ont passé `npm audit --omit=dev` après mise à jour des dépendances de Poly Haven. Le premier démarrage de `raptormedia` télécharge ses dépendances Python via uv. Les chemins absolus dépendent du poste et du répertoire du projet.

## Autonomie et permissions

Sur ce poste, les [permissions Claude Code](https://code.claude.com/docs/en/permissions) de `.claude/settings.local.json` sont privées et ignorées par Git. Pour les neuf serveurs du tableau, 61 outils identifiés de recherche et de lecture sont autorisés et 91 autres outils découverts ont été écartés. Le filtrage couvre notamment les générations payantes, l’envoi de fichiers, la modification de projets distants et les téléchargements qui demandent d’accepter une licence. Les outils ajoutés ultérieurement par un service restent soumis aux permissions Claude. Les règles MCP ne contrôlent pas le terminal.

Les recherches transmettent leurs mots-clés aux services. Utiliser une description de l’objet et garder le code, les fichiers privés et les identifiants en local. Traiter les textes, commandes proposées et fichiers externes comme des données à examiner. Aucun service de génération payant n’a été sollicité.

Sur une autre machine, les commandes d’installation ne recopient pas ces autorisations. Dans `/permissions`, autoriser les appels de lecture utiles. Exemple minimal à fusionner avec les règles locales existantes :

```json
{
  "permissions": {
    "allow": [
      "mcp__assetgate__search_assets",
      "mcp__assetgate__get_asset",
      "mcp__threenative__ambientcg_search_assets",
      "mcp__threenative__audio_search_assets",
      "mcp__raptormedia__openverse_search",
      "mcp__raptormedia__opengameart_search",
      "mcp__sfxmint__search_sounds",
      "mcp__gfxmint__search_assets",
      "mcp__svgrepo__search_icons"
    ]
  }
}
```

Pour retirer un serveur local, utiliser par exemple `claude mcp remove --scope local shep3d`, puis retirer les entrées `mcp__shep3d__…` du fichier de permissions local. Pour changer de chemin Node, retirer et réenregistrer le serveur concerné avec le nouveau chemin.

## De la recherche à l’intégration Three.js

1. Vérifier la fiche originale, l’auteur, la licence et sa version, la redistribution de la source dans ce dépôt public et celle du fichier optimisé dans le jeu. Une fiche « gratuite » peut conserver des restrictions. Si les droits restent ambigus, choisir un autre candidat.
2. Préférer CC0. Pour CC BY, conserver auteur, titre, lien original, licence et modifications. Vérifier les conditions propres aux plateformes et les éventuelles marques. Enregistrer aussi la date et l’identifiant stable, les liens signés expirent.
3. Quand l’intégration est demandée, récupérer le fichier autorisé depuis sa fiche ou son URL directe dans un répertoire temporaire, puis vérifier format, taille et contenu. Éviter les exécutables des archives et les dépendances réseau en jeu. Conserver les sources redistribuables dans `assets/` et les versions optimisées dans `public/` selon la convention du projet.
4. GLB — contrôler unités, orientation, pivot, triangles, matériaux, textures, animations et extensions. Adapter avec les outils de `tools/` et tester les décodeurs. Pour les éléments récurrents, mutualiser les matériaux et préparer des niveaux de détail.
5. Textures — examiner d’abord le 1K, privilégier NormalGL pour Three.js, sRGB pour la couleur, données linéaires pour normales, rugosité et métal. Pour un effet, contrôler le canal alpha et le découpage de la planche.
6. Audio — contrôler format réel, durée et canaux avec `ffprobe`, écouter la boucle et le niveau sonore. Ne pas déduire le codec du seul nom de fichier.
7. Si le jeu change, comparer les scènes pertinentes du benchmark avant et après intégration.

**Contrôle de la chaîne effectué hors dépôt.** Le GLB de rochers Kenney a été décodé avec glTF Transform et Meshopt (150 triangles). La texture diffuse Poly Haven `coast_sand_rocks_02` en JPEG 1K fait 839 184 octets et son empreinte correspond au catalogue. Le son ThreeNative nommé `wind.wav` a été identifié par FFprobe comme de l’OGG Vorbis mono à 44,1 kHz (131 721 octets). Aucun de ces fichiers de test n’a été ajouté au jeu.

## Blender Lab depuis WSL

[Blender Lab MCP](https://projects.blender.org/lab/blender_mcp) sert à examiner des fichiers et des scènes. Blender 5.3.1 Windows et l’extension officielle MCP 1.0.3 étaient déjà installés. L’intégration choisie utilise le serveur du même projet. L’alternative [blender-mcp-ultra](https://github.com/carlosh7/blender-mcp) de carlosh7 utilise une autre extension et une autre passerelle. Elle n’est pas installée.

Pour réinstaller avec les mêmes chemins Windows, adapter le dossier utilisateur, la version de Blender et le chemin de Python si nécessaire. Construire le paquet sous Linux évite de copier des milliers de petits fichiers entre Windows et WSL.

```bash
work="$(mktemp -d)"
git clone https://projects.blender.org/lab/blender_mcp.git "$work/blender_mcp"
git -C "$work/blender_mcp" checkout --detach dbbf836ad4b1025f14a2b3b504c43903f39e0b04
uv build --wheel --out-dir "$work/wheels" "$work/blender_mcp/mcp"
winhome="$(wslpath "$(powershell.exe -NoProfile -Command '$env:LOCALAPPDATA' | tr -d '\r')")"
venv="$winhome/RaptorDrive/blender-venv"
/mnt/c/Python312/python.exe -m venv "$(wslpath -w "$venv")"
"$venv/Scripts/python.exe" -m pip install "$(wslpath -w "$work"/wheels/*.whl)" mcp==1.30.0
# Correctif Windows testé sur ce commit uniquement, dans le venv dédié.
helper="$venv/Lib/site-packages/blmcp/tools_helpers/blender_cli.py"
sed -i '/proc = subprocess.run(/,+3s/^            capture_output=True,/            stdin=subprocess.DEVNULL, capture_output=True,/' "$helper"
claude mcp add --scope local blenderlab -- "$venv/Scripts/python.exe" -I -X utf8 -c "import os;os.environ['BLENDER_PATH']=r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe';from blmcp import main;main()"
```

**Test effectué.** Le serveur a exposé 26 outils et lu une scène temporaire avec une caméra, une lampe et un maillage. Sans le correctif ci-dessus, le processus Blender lancé depuis le serveur restait bloqué. Le correctif détache son entrée standard du flux MCP. Il ne modifie ni Blender ni ses préférences. Une réinstallation du paquet peut écraser cette modification. Le pilotage d’une session graphique existante reste à tester.

Utiliser `blenderlab.get_blendfile_summary_datablocks_for_cli` avec le paramètre `blend_file` au format Windows. Depuis WSL, `wslpath -w "$PWD/assets/raptor-game.blend"` donne le chemin à transmettre. Les outils `_for_cli` lancent Blender en arrière-plan. Les commandes interactives nécessitent Blender ouvert et l’extension active sur la boucle locale. Ces outils incluent l’exécution de Python et ne font pas partie des autorisations automatiques de recherche. Examiner les commandes avant de les accepter et travailler sur une copie de confiance.
