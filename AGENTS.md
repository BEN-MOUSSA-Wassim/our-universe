# OUR UNIVERSE — guide de maintenance

## Invariants

- Préserver les originaux, y compris les fichiers image à la racine. Les traiter localement, ne pas les ajouter au dépôt ni les envoyer à un service externe. Le dossier de travail peut contenir des données personnelles.
- Garder les médias privés en dehors de `public/` et `dist/`. Ne jamais rendre tout le dossier du projet accessible sur le réseau. Les chemins locaux bruts ne doivent pas atteindre le catalogue distribué.
- Préserver le sens RTL, l’arabe, la navigation au clavier, l’option de réduction des mouvements et le mode léger. Ne pas inventer d’événements, de dates ni de lieux.
- Les pages sont montées à la demande. Libérer les écouteurs, minuteries, textures et contextes lors du démontage. Les nouveaux modules doivent se conformer à `ModuleProps` et employer des classes CSS spécifiques.
- Les réglages éditoriaux sont dans `src/copy.ts`, `src/narration.ts` et les fichiers `*Text.ts`. La configuration de l’administration surcharge les valeurs intégrées. Toute nouvelle propriété persistée doit être contrôlée par `readConfig` et rester compatible avec les sauvegardes anciennes.

## Répartition des dix missions

| Mission | Périmètre de maintenance |
| --- | --- |
| 01 Architecture et intégration | `src/main.tsx`, `types.ts`, `state.ts`, routage des vues et contrats d’API |
| 02 Direction artistique | `base.css`, `Sky.tsx`, `Future.tsx`, décors et typographies locales |
| 03 Univers et étoiles | `Home.tsx`, `orbits.ts`, `Galaxy.tsx`, `Finale.tsx`, `audio.ts` |
| 04 Musée | `Museum.tsx`, navigation, rendu Three.js et repli en galerie |
| 05 Carte | `Map.tsx`, `public/world.json`, `docs/MAP.md` |
| 06 Cinéma et livre | `Cinema.tsx`, `Book.tsx`, `stories.css` |
| 07 Surprises et jeux | `Games.tsx`, `Secrets.tsx`, `gameText.ts` |
| 08 Écriture arabe | Textes communs, légendes, chapitres, messages et relecture RTL |
| 09 Données et confidentialité | `Admin.tsx`, `tools/import_photos.py`, `server.py`, `gateway.py`, scripts Windows et distribution |
| 10 Contrôle qualité | `tests/`, compilation, parcours réels et `docs/TESTS.md` |

## Flux de données

Pour afficher les chiffres de 0 à 9 dans l’interface arabe, utiliser les fonctions de `src/numbers.ts` et `numericLocale` pour les calendriers. Les fractions de progression et durées numériques sont isolées dans des balises `bdi` de gauche à droite. Vérifier avec `node tests/numbers.mjs` et `node tests/dayletters.mjs`.

Le serveur Python expose le catalogue et la configuration en GET, écrit un objet JSON en PUT sur `/api/config` et accepte les octets bruts sur `POST /api/photo` et `POST /api/audio`. Les transferts sont limités à 80 Mio par média et 6 Mio pour la configuration. La définition native est demandée à `/api/full/{id}`. Les écritures vérifient l’origine. L’instance ordinaire est liée à 127.0.0.1 et réservée aux utilisateurs de confiance de ce poste. Ne lancer qu’une instance d’écriture sur le même dossier.

Les clés de progression et préférences sont `our.progress` et `our.settings`. Les identifiants de photos dérivent du contenu. Les surprises lues sont repérées par rang et les victoires par identifiant de jeu. Prévoir une migration si ces repères changent.

## Noël et réveillon 2027

- Garder la saison et les trois vœux dans `src/winterText.ts`. La date cible est le 1ᵉʳ janvier de l’année suivante, à minuit selon l’appareil. Le dialogue `Midnight.tsx` n’écrit ni préférence ni progression. Le mode léger et la réduction des mouvements coupent les feux d’artifice.
- Le décor utilise deux fichiers publics `winter-2027.webp` et `winter-portrait.webp`. Aligner le préchargement de `index.html`, les règles de `src/winter.css`, le cache de `public/sw.js` et la liste `ART` de `tools/package_zip.py` si les chemins changent. Incrémenter le cache si le contenu change sous le même nom.
- La navigation des boules reste fondée sur les huit identifiants des planètes. Les symboles et les reflets sont indépendants pour garder le menu accessible sans WebGL. Les illustrations des modules se trouvent notamment dans `src/holly.css`.
- Après compilation, lancer `node tests/winter.mjs` avec le serveur local. L’option `--preview` enregistre dans `.runtime` uniquement l’accueil, le cadran et le menu sous les prénoms par défaut.

## Cadeau musical

La page `gift` du lien `/#yesmine` est indépendante des huit identifiants de progression. `src/Gift.tsx` gère un seul élément audio et place les commandes secondaires dans la barre du haut. `src/giftText.ts` regroupe les poèmes et leurs repères en secondes pour la voix seule. Le mixage ajoute 2,4 secondes d’introduction. Les fleurs de `Jasmine.tsx` sont mémorisées sous `our.jasmine.blooms`. La lettre personnelle facultative `dedication` associe un texte et une URL audio locale selon les mêmes règles que les photos.

Les MP3 déjà produits sont suffisants pour toute reconstruction web. Pour retravailler les morceaux, utiliser un environnement Python distinct avec numpy, scipy, soundfile compatible MP3, pyloudnorm et imageio-ffmpeg. Conserver une copie avant de lancer ces commandes, qui remplacent les pistes correspondantes.

```powershell
python tools/compose.py
python tools/mix_dedications.py --album Pour-Yesmine.mp3
python tools/gift_zip.py
```

Pour inclure la pochette et le livret dans les métadonnées ID3 du MP3 continu, lancer le serveur local, exécuter `node tools/cover.mjs` puis `python tools/gift_zip.py --cover` avec le paquet Python optionnel mutagen. Le rendu utilise un catalogue vide et les prénoms d’origine.

Le mixage réutilise les trois voix traitées. Seul `--take` recalcule les voix à partir de la prise originale. L’archive musicale inclut les prises initiales seulement si `.runtime/reading0.mp3` et `.runtime/reading1.mp3` sont présentes. Ne jamais stocker de voix utilisateur dans `public/dedications/`. Ce répertoire est copié par Vite dans la version compilée.

## Deuxième chapitre

- `/#chapter` ouvre le sommaire. Les onze valeurs de `scenes` dans `src/types.ts` ont leur URL `/#chapter/<scene>` et leur vue différée dans `src/main.tsx`. Ne pas les ajouter aux huit valeurs de `modules` qui conditionnent l’ouverture de la lettre finale.
- `config.chapter` contient les URL des six pistes facultatives, le texte de récompense et son éventuel identifiant de photo. L’administration les écrit sur le serveur et les contrôle à la restauration. Garder l’ordre des anciens onglets.
- `our.progress` ajoute les valeurs facultatives `caseOpen`, `clues`, `solved`, `explored` et la victoire `starlight`. La clé `our.noon` complète `our.jasmine.blooms`. La maison utilise `our.dreamHouse`, le jeu des deux regards `our.gaze.album`. Le livre utilise la base IndexedDB `our.next.chapter` et le magasin `pages`. Ces informations restent dans le navigateur. Les entrées photos sont des références au catalogue et les scènes respectent le masquage des images.
- `LocalTake.tsx` fournit les prises locales du duo et du livre. Ne pas les transmettre à l’API d’administration. `duetMix.ts` assemble le son avec OfflineAudioContext dans le navigateur, en mono à 24 kHz. `VoiceRecorder.tsx` est réservé à l’administration et nécessite une action explicite pour envoyer une prise au serveur local.
- Tester les scènes avec `node tests/chapter.mjs`. Ajouter `--mobile-only`, `--desktop-only` ou `--only-core` pour isoler un parcours. Les tests utilisent les périphériques de capture synthétiques de Chrome. L’intégration de la vraie piste de réponse est testée avec une tonalité sur le serveur temporaire via `tests/admin_server.py`.

## Album des nouveaux médias

- L’import récursif de `media/news/` est la seule exception pour les sources sous `media/`. Les photos portent le marqueur facultatif `news: true`. Garder les identifiants initiaux et conserver les fichiers traités des éditions portables.
- `tools/import_videos.py` utilise FFmpeg localement pour les MP4. L’API en lecture `/api/videos` sert `data/videos.json`. Seuls les dérivés vidéo et les affiches identifiés par leur empreinte de source sont servis sous `/media/videos/` et `/media/posters/`. Ne pas exposer `media/news/`.
- `/#news` ouvre `News.tsx`. `NewsFilm.tsx` assemble le film à la lecture avec les trois pistes instrumentales et les clips, en respectant les photos masquées. Les textes se trouvent dans `newsText.ts`. Ce parcours ne change pas les seuils de progression des huit planètes.
- Lancer `node tests/news.mjs` avec le serveur local et le catalogue de référence. Tester la lecture, les transitions musicales, la navigation tactile et le livre de fin.

## Vérifier et livrer

Depuis le dossier du projet avec Python, Node et Chrome installés, après `install.bat` et `npm ci` pour une installation neuve, exécuter les contrôles suivants.

```powershell
npm run build
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
.\.venv\Scripts\python.exe tests/admin_server.py
.\.venv\Scripts\python.exe server.py
```

Dans un autre terminal, exécuter `npm test` pour le catalogue et la configuration d’origine. Le test du navigateur attend le serveur sur le port 4173. Pour isoler un parcours, lancer `node tests/browser.mjs --mobile-only` ou `node tests/browser.mjs --desktop-only`. Utiliser `CHROME_PATH` pour un navigateur installé ailleurs. L’administration est testée dans un répertoire temporaire, sans écrire dans la photothèque du couple.

Mettre à jour les licences à chaque ajout de dépendance embarquée. Pour produire le ZIP, vérifier que toutes les photos du catalogue sont bien destinées à son bénéficiaire, y compris celles masquées. Le script remplace l’archive précédente après contrôle CRC. Ajouter explicitement les nouvelles ressources publiques à la liste `ART` du script.

```powershell
.\.venv\Scripts\python.exe tools/package_zip.py --check
.\.venv\Scripts\python.exe tools/package_zip.py
```

Vérifier ensuite l’extraction avec `python tests/portable.py` et le parcours cadeau avec `node tests/gifts.mjs` sur le serveur de production local.
