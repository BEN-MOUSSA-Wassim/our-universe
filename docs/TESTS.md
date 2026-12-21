# Rapport de tests — OUR UNIVERSE

## Chiffres de 0 à 9 dans l’interface arabe

Les tests `node tests/numbers.mjs` et `node tests/dayletters.mjs` vérifient les dix chiffres, les zéros des compteurs, les durées et les dates comme « 31 ديسمبر 2027 ». Le contrôle des textes couvre aussi le titre HTML et le manifeste. Le parcours de Noël vérifie les quatre nombres du compte à rebours, les années 2027 et 2028 et le sens de lecture du compteur « 0 / 8 ». Le test du cadeau contrôle les pistes 01, 02 et 03 et la position initiale 0:00.

## Édition Noël et réveillon 2027, vérifiée le 21 décembre 2026

- Compilation TypeScript et construction Vite en production réussies. Le serveur de test écoute uniquement sur l’adresse de boucle locale.
- `node tests/winter.mjs --preview` a réussi dans Chrome aux formats 1440 × 900, 390 × 844, 320 × 568 et 844 × 390. Contrôles du cadrage selon l’orientation, de l’accès aux huit boules de Noël et du retour depuis les réglages. Le menu compact à 320 × 568 affiche les quatre rangées et la progression.
- Le test avance l’heure de l’onglet de 23 h 59 min 58 s le 31 décembre 2027 à minuit le 1ᵉʳ janvier 2028 dans le fuseau Africa/Tunis, sans changer l’heure du système. Le décompte bascule vers la nouvelle année, les trois vœux donnent des lettres distinctes, la touche Échap referme la fenêtre et aucun monde n’est marqué comme visité. Le canevas des feux d’artifice est absent dans les modes léger et mouvement réduit.
- `node tests/browser.mjs --mobile-only` a parcouru les huit modules et déverrouillé la lettre finale. `node tests/news.mjs --mobile-only` a validé les filtres, les 22 images, les deux vidéos et le film complet. Ces contrôles tactiles sont des simulations Chrome.
- Un contrôle ciblé supplémentaire à 1160 × 750 a activé et arrêté la musique, testé le clavier et ouvert les scènes WebGL du menu, du musée avec changement de salle et de la maison avec entrée dans une pièce. Aucun appel distant ni erreur JavaScript constaté durant ce parcours.
- Les deux illustrations WebP mesurent 1672 × 941 et 941 × 1672. Les catalogues, les copies des photos et vidéos ainsi que les pistes de dédicace sont identiques à ceux du ZIP du 20 décembre. Les données privées sont exclues du cache du service worker.
- Les 13 tests Python du serveur, des imports et de la passerelle ont réussi. Le parcours d’administration sur une copie temporaire a validé les sauvegardes et la restauration, les fichiers audio et photo, les prises de son synthétiques, les lieux, les surprises et le service worker local.
- `node tests/gifts.mjs` a validé les neuf pistes, la synchronisation des poèmes, les commandes de lecture, les cinq fleurs et les quatre lettres en mode bureau et tactile. Le cas à 320 px sans photographie ni quatrième piste audio est également passé.
- `tests/portable.py` a validé l’extraction du ZIP, le démarrage en Python sans paquets tiers, le contenu compilé, les 75 photographies, les deux vidéos, les requêtes de lecture partielle et l’exclusion des sources privées.
- La validation de cette édition ne comprend pas de test sur téléphone physique ni d’installation PWA sur iOS. Les parcours datés ci-dessous se rapportent aux éditions antérieures.

## Mise à jour du 20 décembre 2026

- L’import de `media/news/` ajoute 22 JPEG uniques sans date EXIF et deux vidéos MP4. Les 53 entrées antérieures du catalogue sont identiques. Les empreintes SHA-256 et les horodatages des 77 sources ont été comparés avant et après l’import. Un second passage a réutilisé les 154 dérivés.
- Les deux MP4 nettoyés ont été décodés en entier avec leur piste AAC. Les affiches WebP sont en portrait et en paysage. Les durées lues sont 12,50 et 35,17 secondes. Les copies de lecture comportent un en-tête MP4 adapté à la lecture progressive et aucune balise GPS détectée.
- Les 13 tests Python du serveur, de la photothèque et de la passerelle HTTPS ont réussi. Les 24 URL des originaux du nouvel album ont également été testées sur le serveur local. Toutes répondent HTTP 404.
- Le parcours des huit planètes a réussi sur Chrome bureau et en simulation tactile. Le passage à 75 images avait révélé un chevauchement des boutons de la galaxie. Après correction, les 75 centres de vignettes ont été contrôlés à 1440 × 900, 1080 × 765, 390 × 844, 320 × 568 et 844 × 390. La découverte de toutes les étoiles forme bien le cœur.

- Le test de l’album a réussi dans Chrome à 1440 × 900 et en simulation tactile à 390 × 844. Il couvre les filtres, la navigation circulaire sur les 22 photos, la lecture et la recherche dans les deux vidéos, le retour et la conservation de la progression. Les requêtes du parcours étaient toutes locales et en lecture seule.
- Le film a été ouvert depuis OUR FLIX et depuis l’album. Le parcours automatisé accélère la lecture pour vérifier successivement les 22 photos, les trois musiques, les deux clips, la pause, le changement de scène, la coupure du son, la fin, la relecture et le passage au livre. Un premier essai simultané avec le test 3D avait dépassé le délai de lecture. Le test dédié utilise le décodage logiciel de Chrome.

## Historique de la version initiale

Contrôles exécutés sous Windows les 16 et 17 décembre 2026. Le catalogue de référence initial contient 53 fichiers JPEG distincts. Les essais d’écriture ont utilisé un répertoire temporaire et un profil de navigateur éphémère.

## Environnement

- Node.js 24.22.1, npm 10.9.2, React 19.3.1, TypeScript 5.9 et Vite 7.3.8.
- Python 3.12.5, Pillow 12.3.0 et pillow-heif 1.8.1 dans un environnement virtuel local.
- Chrome 159 piloté avec Playwright. Le parcours 3D utilise WebGL 2 avec rendu logiciel SwiftShader. Le profil tactile utilise une fenêtre de 390 × 844 pixels CSS et un facteur de densité de 2.
- Serveurs de test limités à 127.0.0.1. Les essais HTTPS utilisent un certificat éphémère et un secret aléatoire de test.

## Résultats

| Périmètre | Résultat observé |
| --- | --- |
| Import initial et intégrité | 53 JPEG, 53 identifiants SHA-256 distincts et 53 empreintes des originaux inchangées à la revérification. Les heures EXIF vont du 20 juin 2026 à 20 h 16 min 13 s au même jour à 21 h 51 min 28 s. |
| Dérivés | 53 miniatures et 53 copies d’affichage WebP sans EXIF. 13 632 228 octets au total pour 1 238 655 058 octets de sources. |
| Construction | Contrôle TypeScript strict et compilation de production réussis. Chargement différé des modules, dont Three.js et Leaflet. Fichier JS d’entrée d’environ 85 ko gzip mesuré par Vite. |
| Serveur Python | 10 tests réussis, aucun échec ni test ignoré. Import récursif, doublons, HEIC, réindexation portable, accès aux fichiers privés, sauvegarde, refus des écritures invalides, audio par plages, HTTPS et limitation des échecs de connexion. |
| Accueil et navigation | Introduction, commandes audio, clavier et huit boutons de planètes en WebGL validés à 1 440 × 900. Entrée et sortie du plein écran contrôlées séparément. |
| Galaxie | Ouverture des 53 étoiles, navigation au clavier, grille, compteur et constellation finale en cœur. Zoom sur un fichier de 7 952 pixels de large et retour à la définition d’écran vérifiés. |
| Musée | Déplacement, changement de salle, visite guidée avec changement automatique de tableau, agrandissement et galerie. Vérification du mode léger tactile. |
| Carte | Fond vectoriel local, zoom, recentrage et accès direct à l’éditeur. Regroupement de trois entrées de test sur deux points, destination future, lancement du parcours et ouverture de galerie sur serveur isolé. |
| Cinéma et livre | Six épisodes disponibles, pause, changement de photo et d’épisode, sous-titres et vitesse. Feuilletage RTL, enveloppe, dernière page et ouverture du Polaroid. |
| Surprises et avenir | Coffre, lecture, ajout et validation d’un rêve, capsule future verrouillée et décompte. Contrôle d’une surprise datée avec configuration temporaire. |
| Défis | Puzzle de neuf pièces, six paires, quiz, trois photos masquées et six fragments du cœur résolus. Cinq récompenses obtenues. |
| Finale | Accès déverrouillé après huit visites. Présence des huit planètes, du cœur de 180 étoiles, des photos et de la lettre. Visites, cœur de la galaxie et gains restaurés après rechargement. |
| Mobile | Les huit modules et la lettre finale sont accessibles avec les commandes tactiles, les animations réduites et le mode léger. Aucun débordement horizontal de la page ou de la barre de navigation dans ce parcours. |
| Administration | Import d’une image de test, priorité, légende, dédicace WAV et musique. Validation de coordonnées, édition, export JSON et restauration après modification. Le service worker s’active sur l’origine locale. |
| هديّتي لياسمين | Lien depuis l’introduction et depuis les planètes, rechargement direct de `/#yesmine`, coupure de la musique d’ambiance et retour aux huit mondes. Validé dans Chrome à 1 366 × 768 et en simulation tactile à 390 × 844. |
| Lecture musicale | Les neuf pistes démarrent sur les deux formats. Tests de recherche, toucher d’un vers, surlignage, répétition, coupure du son, sélection du morceau, enchaînement automatique, photo, accès à la piste à télécharger et poursuite de l’écoute pendant le bouquet. |
| Fleurs et lettres | Cinq textes distincts, bouquet complet, persistance au rechargement et réinitialisation. Quatre enveloppes, quatre textes cachés distincts, ouverture du Polaroid et retour aux enveloppes. Aucun débordement horizontal de la page. À 320 × 568, essai complémentaire sans images et avec dédicace écrite seule. |
| Enregistrement facultatif | Serveur isolé et source audio synthétique de Chrome. Aucun envoi à la préécoute ou après abandon. Un envoi après acceptation. Vérification du refus d’une URL externe à la restauration, sauvegarde JSON, rechargement et lecture effective de la quatrième piste. Aucun micro réel utilisé. |
| Album | Douze fichiers MP3 décodés, dont la version continue de 105,47 s et les deux prises de synthèse. Contrôle des niveaux et des silences des voix. Vérification des paroles et de la pochette intégrées au MP3. Échantillons PCM identiques avant et après ajout des métadonnées. Les 14 entrées du coffret audio ont passé le contrôle CRC. |
| Confidentialité du parcours | Les parcours ordinateur et tactile n’ont déclenché ni requête externe détectée, ni erreur HTTP, JavaScript ou console. Les requêtes privées passent par le serveur local. |
| Lancement Windows | Installation en environnement isolé et démarrage via `start.bat` réussis. Réindexation de 53 photos, aucune ignorée. Port local 4173. |
| Transfert | Contrôle CRC et extraction réussis. La version extraite a servi tous les fichiers compilés et les 53 images avec leurs miniatures sur un port de boucle locale, sous Python sans paquets externes. Aucun original ni chemin source privé dans l’archive. |

## Contrôles visuels et corrections

Inspection des cadrages d’accueil aux formats paysage, portrait et tablette. Le fond de l’univers a été recadré pour dégager les planètes interactives. Le contour cliquable des fragments de cœur reste stable pendant la pulsation de l’icône. L’identité visuelle utilise les trois décors originaux et les polices embarquées. L’ordre des images par défaut est cohérent entre les chapitres du livre et les épisodes. La vérification visuelle du cadeau utilise une illustration de substitution. La commande de lecture secondaire est passée dans la barre du haut pour libérer la fin des lettres sur petit écran.

## Deuxième chapitre

Contrôles complémentaires sur la version du 17 décembre. Les essais de capture utilisent uniquement les périphériques de test synthétiques de Chromium. Les textes saisis lors de la vérification et les enregistrements de test restent dans des profils ou serveurs temporaires.

| Scène | Contrôles |
| --- | --- |
| Sommaire et secret de la lettre | Accès depuis le portail, onze entrées, cinq fleurs, lettres dans l’ordre arabe, étoile, rechargement et réinitialisation. |
| Deux regards | Choix d’une photographie, placement à la souris puis au clavier, dissimulation du premier choix, révélation, rechargement de la page enregistrée et suppression confirmée. |
| Cœur, pluie, câlin | Début et fin d’un appui, lecture automatique de cinq battements, dessin sur la vitre, remise à zéro, variante au clavier, sélection d’une durée, lancement et interruption du câlin. Lecture de la musique et commandes audio. |
| Maison | Les six pièces, peinture et décoration, choix d’une photo favorite, ajout et retrait d’une recette et d’une lettre, musique du balcon, rêve ajouté puis marqué comme réalisé. Vue illustrée tactile et rendu 3D dans Chrome. |
| Voix et livre | Arrêt du troisième morceau à la question, réponse au choix, capture synthétique, abandon d’une prise, montage, lecture et vérification du fichier WAV. Pages de texte, souhait et voix, navigation, rechargement depuis IndexedDB, annulation et confirmation de suppression. |
| Administration | Configuration d’une récompense et de deux prises locales. Une tonalité à 1 540 Hz importée pour la réponse a été retrouvée dans le WAV produit en associant la prise du microphone simulé. |
| Lettres | Les quatre périodes ont été vérifiées de part et d’autre des changements d’heure. Pour chaque période, 365 jours consécutifs donnent 365 combinaisons de trois phrases distinctes. Un décor interceptait les sélections tactiles. Il a été rendu transparent aux gestes. |
| Mission et jeu | Trois parcours de lumière, orientation des tuiles, demande d’aide, quatre indices récupérés à travers le musée, le livre, la lettre et le jeu. Refus du mauvais mot, ouverture de la bonne combinaison puis restauration du cadeau. |

Les contrôles visuels aux formats 320 × 568, 390 × 844 et 1 360 × 810 utilisent le décor de l’application à la place des photographies du couple. Les tests d’interaction passent par les URL locales de production. Le navigateur éphémère refuse les écritures et les requêtes hors du poste lors de ces parcours.

## Reproduire les vérifications

Depuis la racine, avec l’environnement décrit dans [AGENTS.md](../AGENTS.md) et le serveur sur le port 4173 pour les scénarios navigateur.

```powershell
npm run build
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
.\.venv\Scripts\python.exe tests/admin_server.py
node tests/browser.mjs --desktop-only
node tests/browser.mjs --mobile-only
node tests/news.mjs
node tests/gifts.mjs
node tests/dayletters.mjs
node tests/chapter.mjs
.\.venv\Scripts\python.exe tools/package_zip.py --check
.\.venv\Scripts\python.exe tools/package_zip.py
.\.venv\Scripts\python.exe tests/portable.py
```

Le test portable vérifie le CRC, l’exclusion des originaux et des réglages privés, l’extraction dans un emplacement temporaire, le démarrage de Python sans ses paquets externes, les fichiers de production, les images, les affiches et les requêtes HTTP partielles au début et à la fin des MP4.

## Limites

Le chapitre repose sur les permissions micro du navigateur. La capture d’une voix humaine, les vibrations d’un vrai téléphone, les formats MediaRecorder de Safari et le fonctionnement des commandes de téléchargement sur iOS restent à vérifier sur les appareils concernés. Les sons du cœur sont des effets artistiques. Les pages locales du livre ne voyagent pas dans le ZIP.

La simulation tactile ne valide pas les politiques d’installation de Safari ou Android sur un appareil réel. Aucune installation physique sur téléphone, exposition sur Internet ni mesure du débit d’un réseau Wi-Fi réel n’a été réalisée. Le test audio vérifie les commandes, les fichiers et le lecteur, sans évaluation subjective de l’acoustique. La fluidité du rendu logiciel en test ne prédit pas la fréquence d’images d’un téléphone donné. Le fond mondial affiche les contours à petite échelle. Les délais de surprises et des capsules dépendent de l’horloge locale et ne constituent pas une protection cryptographique.
