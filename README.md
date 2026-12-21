# OUR UNIVERSE — عالمنا الخاص

**ليلة الميلاد 2027 · كلّ عام وأنتِ عالمي يا ياسمين**

من «أمنية رأس السنة» اختاري بيتًا أو سفرًا أو وقتًا، واقرئي رسالتي لكِ. يَعُدّ العداد الثواني حتّى منتصف ليلة الحادي والثلاثين من ديسمبر 2027، لكنّ الأمنيات الثلاث في انتظاركِ من الآن. المسِي رمز الصوت في أعلى الشاشة لتسمعي موسيقى العيد.

اضغطي على «ادخلي عالمنا» لتظهَر كرات الزينة الثماني. خلف كلّ واحدة منها كوكب من حكايتنا. افتحي نجمة من مجرّة الذكريات لتشاهدي صورتها وتقرئي ما كتبتُ لكِ. إذا زرتِ كلّ كوكب مرّة، عودي إلى الشجرة وافتحي «الرسالة الأخيرة».

## Noël et réveillon 2027

Sur [la page d’accueil](http://127.0.0.1:4173/), **أمنية رأس السنة** ouvre le compte à rebours vers le 1ᵉʳ janvier 2028 selon l’heure de l’appareil. On retrouve aussi les trois vœux dans les réglages. Une lettre et un feu d’artifice accompagnent chaque choix. Les vœux sont accessibles dès aujourd’hui et la progression des huit mondes reste indépendante. La neige est fixe et les feux d’artifice sont désactivés en mode léger ou avec la réduction des animations.

Le bouton du son lance une valse de Noël originale si aucune piste personnelle n’est configurée. L’administration conserve les réglages et les textes personnalisés existants. Les deux [illustrations du village](docs/WINTER.md) sont installées localement.

## Démarrer depuis le dépôt privé

Le dépôt contient les sources, les décors, les textes intégrés et les neuf pistes musicales et vocales de synthèse. Les photographies et vidéos du couple, les enregistrements personnels, les catalogues, les réglages locaux et les archives restent sur le PC. Un nouveau clone démarre avec une photothèque vide.

Sous Windows, installer Git, Node.js 22.12 ou plus récent avec npm et Python 3.10 ou plus récent. Dans PowerShell, exécuter les commandes suivantes après connexion au compte autorisé.

```powershell
git clone https://github.com/BEN-MOUSSA-Wassim/our-universe.git
Set-Location our-universe
.\build.bat
.\install.bat
.\start.bat
```

Pour retrouver l’album sur un autre PC de confiance, transférer séparément les données privées par un canal sécurisé. Le ZIP portable contient les copies de consultation. Pour ajouter de nouveaux médias localement, utiliser `media/news/` puis relancer `start.bat`.

## Démarrer sous Windows depuis le ZIP ou le dossier de travail

1. Extraire entièrement `OUR-UNIVERSE.zip` dans un répertoire privé, ou utiliser directement le dossier de travail. Le conserver hors des dossiers publics ou synchronisés.
2. Python 3.10 ou plus récent doit être disponible avec `py -3` ou `python`. Pour importer des médias ou consulter la pleine définition, exécuter **install.bat** une fois. Il installe Pillow, pillow-heif et imageio-ffmpeg dans `.venv`. Une connexion sert à télécharger ces bibliothèques. L’environnement du poste de création est déjà préparé.
3. Double-cliquer sur **start.bat**. Le script actualise la photothèque, ouvre [l’application locale](http://127.0.0.1:4173/) et garde le serveur dans sa fenêtre. Si le serveur est déjà ouvert, suivre ce lien directement. Pour l’arrêter, utiliser Ctrl+C dans sa fenêtre.
4. La consultation des copies incluses fonctionne aussi avec Python seul. En l’absence de Pillow, la photothèque existante est ouverte sans nouvel import. La compilation livrée dans `dist/` utilise le serveur et ses routes `/api` et `/media`. L’ouverture directe d’index.html par double-clic ne suffit pas.

Aucun abonnement, accès au réseau extérieur ou compte en ligne n’est requis pour parcourir l’album. L’édition fournie est prévue pour un usage personnel sur un appareil de confiance.

## الفصل الثاني — ما بيني وبينكِ

Choisir **الفصل الثاني** sur la première page ou sous le titre des planètes. Depuis le PC où tourne `start.bat`, [ouvrir le deuxième chapitre](http://127.0.0.1:4173/#chapter). Les onze scènes sont accessibles immédiatement. La progression des huit planètes est conservée.

| Expérience | Accès et geste |
| --- | --- |
| سرّ النون | [Bouquet](http://127.0.0.1:4173/#chapter/noon). Ouvrir les cinq boutons de jasmin, puis faire glisser l’étoile sur la lettre ن ou activer l’étoile au clavier. Ce jeu de lettres est conçu pour le prénom ياسمين. |
| صوتي وصوتكِ | [Duo](http://127.0.0.1:4173/#chapter/duet). La troisième récitation s’arrête après sa question. Choisir une réponse ou enregistrer jusqu’à 15 secondes. Réécouter et télécharger le montage WAV produit sur l’appareil. On peut aussi y accéder depuis le troisième poème dans les cadeaux. |
| نبض قلبي | [Cœur](http://127.0.0.1:4173/#chapter/pulse). Tenir pendant cinq battements ou utiliser la découverte automatique. Le son est composé pour la scène. Les vibrations sont facultatives sur les appareils compatibles. |
| بعيني وعينيكِ | [Deux regards](http://127.0.0.1:4173/#chapter/gaze). Choisir une photo à deux. Chacun marque un détail et écrit quelques mots à tour de rôle, sur le même appareil. Le premier choix disparaît pendant le passage de main. Les deux étoiles et les deux textes se révèlent ensemble. |
| على زجاج قلبي | [Pluie](http://127.0.0.1:4173/#chapter/rain). Dessiner sur la buée pour dévoiler une photo et un message, ou activer le bouton de dévoilement. |
| بيتنا الذي نحلم به | [Maison](http://127.0.0.1:4173/#chapter/house). Faire tourner la maquette, choisir les couleurs et entrer dans les six pièces. Le salon alimente les favoris, la cuisine conserve les recettes, la bibliothèque les lettres. Les rêves du jardin sont communs au monde du futur. Une vue illustrée prend le relais en mode léger. |
| مهمّة سرّية | [Mission](http://127.0.0.1:4173/#chapter/mission). Accepter la transmission, suivre les indices, assembler le mot et ouvrir la récompense. Le bouton de retour ramène au dossier pendant la recherche. |
| رسالة هذه الساعة | [Lettre](http://127.0.0.1:4173/#chapter/letter). Ouvrir le courrier et parcourir les quatre moments du jour. Le texte par défaut suit l’horloge de l’appareil à minuit, 5 h, midi et 18 h. Les textes combinent des ouvertures, des pensées et des signatures selon le jour. |
| حضن من بعيد | [Câlin](http://127.0.0.1:4173/#chapter/hug). Sélectionner 10, 30 ou 60 secondes. Arrêter ou recommencer à volonté. |
| فصلٌ بقلمَين | [Livre commun](http://127.0.0.1:4173/#chapter/next). Choisir un auteur, écrire, enregistrer jusqu’à 45 secondes ou déposer un souhait dans une étoile. Accessible aussi depuis la lettre finale après les huit visites. |
| نجمتان وطريق | [Mini-jeu](http://127.0.0.1:4173/#chapter/stars). Tourner les pièces par quarts de tour pour relier les deux étoiles. Trois niveaux sans chronomètre. Un indice peut orienter une pièce à la fois. |

### Préparer les voix et la surprise avant la découverte

Dans **الإعدادات → إدارة عالمنا → الفصل الثاني**, écrire une invitation ou l’indice qui mène à un cadeau réel. La récompense intégrée est une proposition de rendez-vous sans téléphone. Une photo du catalogue peut l’accompagner. L’énigme et les deux regards sont des jeux de découverte. Les messages ne sont pas chiffrés.

Six sections repliables permettent d’importer ou d’enregistrer une prise pour le bouquet, le duo, le cœur, la pluie, le câlin et le livre. Des exemples de phrases sont proposés. Pour le duo, privilégier une réponse courte comme « أنا! خلّينا نختلفو فيها العمر الكلّ. ». Le montage prend une réponse de 60 secondes et 6 Mo maximum. Si le navigateur ne peut pas décoder une piste, il propose les écoutes séparées. En l’absence de voix fournie par Wassim, la réponse reste écrite. La récitation de départ est la voix de synthèse déjà présente dans le coffret.

Après chaque prise, choisir **استخدام التسجيل** pour l’importer sur le serveur local, puis **حفظ التغييرات** pour conserver le lien. Les prises de l’administration et la récompense modifiée restent hors de l’archive de distribution. La réponse vocale du duo est temporaire. Pour en garder une copie, télécharger le WAV avec l’accord des participants.

Les pages du livre commun, les favoris, les recettes, les lettres et les deux regards sont enregistrés dans ce navigateur sur cet appareil. Les données ne sont pas synchronisées entre deux téléphones. Effacer les données du site peut les supprimer. Les pages vocales du livre sont téléchargeables individuellement. Les sauvegardes JSON de l’administration ne contiennent pas ces ajouts.

## هديّتي لياسمين

يا ياسمين، المسِي «هديّتي لياسمين» في المقدّمة أو بين الكواكب. اختاري قصيدةً واسمعيها، والمسِي أيّ سطرٍ لتعودي إليه. وفي الباقة خمسُ زهراتٍ تتفتّح بلمستكِ، وفي كلّ زهرةٍ كلمة. أمّا رسائل «حين تحتاجينني»، فاختاري منها ما يشبه نهاركِ وافتحي الختم لتقرئي الهمسة الأخيرة.

Depuis ce PC, [ouvrir directement le cadeau](http://127.0.0.1:4173/#yesmine) après le démarrage. Il est accessible sans débloquer les huit planètes.

- **قصائد وألحان** propose trois poèmes écrits pour Yesmine. Écouter le mixage, la récitation seule ou la musique seule. Les morceaux s’enchaînent après la première lecture. On peut toucher un vers, répéter un morceau, le télécharger ou ouvrir la photo au centre du disque. La musique de fond s’arrête à l’entrée. Le prénom des poèmes et de leur narration synthétique reste ياسمين même si le nom affiché est changé dans les réglages.
- **باقة ياسمين** mémorise les cinq fleurs ouvertes sur cet appareil. Une phrase en tunisien apparaît après la dernière fleur. Le bouton **لنُزهر من جديد** réinitialise uniquement le bouquet.
- **حين تحتاجينني** ouvre quatre lettres selon l’humeur du moment. Appuyer sur le cachet de cire dans la lettre pour découvrir une phrase cachée. La lecture peut continuer pendant ces deux activités avec une commande dans la barre du haut.

### Ajouter sa voix

Ouvrir **الإعدادات → إدارة عالمنا → الصور والصوت** et descendre jusqu’à **إهداء شخصيّ في «قصائد وألحان»**. Saisir un texte, importer un fichier audio ou choisir **تسجيل صوتي**. La capture demande l’accès au micro du navigateur, uniquement après cette action. Le micro nécessite une origine locale ou HTTPS compatible. Un fichier déjà enregistré peut être importé si la capture est indisponible.

Choisir **إنهاء التسجيل**, réécouter, puis **تجاهل التسجيل** pour supprimer la préécoute ou **استخدام التسجيل** pour copier la prise sur le serveur local. Cliquer sur **حفظ التغييرات** pour faire apparaître la quatrième dédicace. Un texte seul fonctionne aussi. Retirer une association depuis l’administration conserve le fichier sur disque.

## Votre première personnalisation

Ouvrir l’icône des réglages en haut à gauche et choisir **إدارة عالمنا**. Enregistrer avec **حفظ التغييرات**. Les deux prénoms, وسيم et ياسمين, proviennent du nom du dossier parent. L’orthographe arabe, les légendes poétiques et les souhaits proposés sont modifiables. Le quiz initial porte sur l’univers de l’application pour éviter d’inventer des faits personnels.

| Rubrique | Actions |
| --- | --- |
| الأسماء والنصوص | Prénoms, phrase d’accueil, lettre finale, titres des planètes et légendes par défaut |
| الصور والصوت | Import multiple, dates, texte individuel, priorité, masquage, dédicace vocale et musique |
| الأماكن | Nom, coordonnées en degrés décimaux, date, texte, sélection des photos et destination future |
| الحلقات والكتاب | Titres et ouvertures des six chapitres |
| المفاجآت | Messages, images et dates d’ouverture |
| الألعاب | Photographie du puzzle et questions à choix multiple, dont la bonne réponse |
| المستقبل | Souhaits, projets, voyages, événements avec décompte et lettres datées |
| النسخ الاحتياطي | Export et restauration de la configuration JSON. Après import, vérifier les réglages puis les enregistrer |

Les fichiers envoyés dans l’administration sont déposés sur le serveur local. Les photos importées apparaissent immédiatement. Les modifications de texte et les liens audio demandent une sauvegarde. Les dates sans heure s’ouvrent à minuit selon l’horloge de l’appareil. Cette fonction est ludique et les messages restent accessibles dans la configuration. Aucun fichier audio personnel n’était fourni. Le bouton du son lance une composition instrumentale générée dans le navigateur. Un fichier audio compatible peut la remplacer.

## Parcourir les huit mondes

- Sur l’écran des planètes, utiliser la souris, le toucher ou les flèches puis Entrée. Échap permet de sortir d’une vue. La flèche de retour rejoint le ciel principal.
- Faire glisser la galaxie pour changer son orientation, toucher une étoile ou ouvrir l’album. Le prochain souvenir inédit possède son propre bouton. Les étoiles découvertes dessinent un cœur une fois le catalogue visible entièrement parcouru.
- Dans le musée, tourner la caméra en glissant, cliquer sur le sol pour marcher, utiliser les flèches ou WASD. Le sélecteur donne accès aux six salles. Un tableau ouvre la visionneuse. Utiliser le mode guidé pour avancer automatiquement.
- La carte Leaflet contient un [fond mondial local](docs/MAP.md). Aucun lieu du couple n’est présumé. Après la saisie de deux souvenirs datés, la lecture chronologique devient disponible.
- OUR FLIX propose six épisodes avec lecture, pause, sous-titres, durée des images, navigation et plein écran selon le navigateur. Les fichiers vocaux associés aux images servent de narration.
- Dans le livre, tourner la page vers la droite ou utiliser la flèche gauche du clavier pour avancer. Ouvrir le petit cœur des enveloppes pour lire les lettres.
- Dans le coffre, choisir une surprise. Les cinq défis donnent chacun un message. Pour la chasse au trésor, collecter les six petits cœurs brisés dans la galaxie, le musée, la carte, le cinéma, le livre et le futur.
- Dans le futur, cocher les rêves, ajouter ses propres projets et écrire une capsule. Les comptes à rebours apparaissent dès qu’une échéance existe.
- Visiter une fois chacun des huit modules suffit pour déverrouiller la lettre finale sous les planètes. Les jeux et le cœur des 75 étoiles ont leurs propres récompenses.

La progression, les souhaits et capsules ajoutés dans l’expérience et les préférences résident dans le stockage local de chaque navigateur, pour une adresse précise. La navigation privée, un changement de navigateur, d’adresse ou l’effacement des données du site peuvent faire perdre cette progression. Les réglages de l’administration sont communs aux appareils qui accèdent au même serveur.

## جديدنا · Les dernières images et le film

Ouvrir [أحدث ذكرياتنا](http://127.0.0.1:4173/#news) ou toucher **جديدنا** sur l’introduction ou l’écran des planètes. Les filtres séparent les vidéos des photos. La visionneuse reste dans cet album. Toucher une vidéo ouvre son lecteur avec le son original.

Le bouton **شاهدي فيلمنا** dans cet album et dans OUR FLIX lance **ما بين صورتين**. L’application alterne trois compositions locales illustrées par les nouvelles photos et les deux vidéos, avec une légende arabe par photo. On peut faire une pause, couper le son, se déplacer dans le film et le revoir. La dernière invitation ouvre le livre du deuxième chapitre. Le film est assemblé dans le navigateur et suit les changements d’ordre, de légendes et de visibilité enregistrés dans l’administration.

Pour compléter cet album, déposer les fichiers dans `media/news/` ou ses sous-dossiers et relancer `start.bat` après installation. Les photos rejoignent aussi le catalogue général. Les MP4 passent par FFmpeg localement. Le serveur distribue les copies de lecture dans `media/videos/` et leurs affiches dans `media/posters/`. Le catalogue `data/videos.json` conserve uniquement l’identifiant, les deux URL locales et la durée. Les vidéos restent consultables en l’absence des sources. Aucune vidéo n’est envoyée à un service distant.

## Photos et transferts

Le catalogue livré contient les 53 photographies datées du 20 juin 2026 et 22 photographies supplémentaires sans date EXIF. L’album comprend aussi deux vidéos. Les légendes sont des textes créatifs. Aucune coordonnée, date manquante ou description factuelle n’est extrapolée.

Pour ajouter des fichiers, utiliser l’administration ou créer un dossier tel que `photos/` à la racine et y placer les images, y compris dans des sous-dossiers. Relancer `start.bat` avec les bibliothèques installées. L’importeur lit JPEG, PNG, WebP et les fichiers HEIC/HEIF décodables. Il repère les doublons binaires par SHA-256, conserve les fichiers source et produit des WebP de 448 et 2 048 pixels maximum sur le plus grand côté. Les photos sans date sont placées en fin de série. Une priorité chiffrée personnalise l’ordre d’affichage. Le livre conserve l’ordre chronologique.

- `data/catalog.json` associe un identifiant à la date disponible, aux dimensions et aux URL locales. Les chemins source sont séparés dans `data/private/index.json`.
- `media/thumbs/` et `media/photos/` contiennent les copies sans EXIF. Les originaux déposés depuis l’administration sont conservés dans `data/private/uploads/`.
- La visionneuse demande une version JPEG réorientée à la définition d’origine lorsque le fichier source et le décodeur sont disponibles sur le poste. Dans l’archive portable elle agrandit la copie optimisée.
- Un original retiré du dossier ne supprime pas la copie du catalogue. Masquer une photo retire son affichage, sans supprimer son fichier ni le retirer des futures archives.
- Le JSON d’administration sauvegarde des réglages et des références. Pour une sauvegarde privée complète, conserver aussi `data/`, `media/` et les originaux. Les fichiers vocaux et musicaux résident dans `media/audio/`.
- L’archive de transfert issue de `tools/package_zip.py` contient le code, `dist/`, le catalogue, les miniatures, toutes les copies d’affichage et les neuf pistes fournies avec les poèmes. Elle exclut les originaux, les enregistrements personnels de l’administration, `data/private/`, `data/config.json` et les données du navigateur. En cas de personnalisation ultérieure, transférer séparément le JSON d’administration et les médias audio souhaités.
- Le coffret séparé `Cadeaux-Yesmine.zip` contient le livret arabe, la pochette illustrée, l’album continu `Pour-Yesmine.mp3`, les neuf pistes et les deux lectures synthétiques initiales. Il ne contient aucune photo du couple ni prise personnelle.

**Le ZIP contient des photos privées, leurs dates disponibles et les vidéos avec leur son. Il n’est pas chiffré.** Limiter le transfert aux destinataires autorisés, par un canal privé chiffré. Aucun hébergement public ni envoi de photo n’a été effectué.

## Téléphone et PWA

Le serveur ordinaire écoute exclusivement sur la boucle locale du PC. Pour ouvrir l’expérience depuis un téléphone, suivre [Accès HTTPS privé](docs/HTTPS.md). La passerelle facultative demande un certificat de confiance, un compte et un mot de passe saisi au lancement. Le navigateur compatible propose l’installation ou l’ajout à l’écran d’accueil. Le service worker évite d’archiver les photos et les réponses privées. Le PC doit rester accessible pour consulter l’album. Les paramètres proposent aussi le mode léger, la réduction des mouvements, le volume et le plein écran quand disponible.

## Développement

La version compilée est fournie. Pour la reconstruire, installer Node.js 22.12+ et npm puis lancer `build.bat`. Les dépendances sont verrouillées par `package-lock.json`. Les deux commandes équivalentes sont `npm ci` et `npm run build`. L’installation des dépendances ne nécessite aucune photo.

En développement, arrêter l’instance de production puis lancer les commandes suivantes dans deux terminaux depuis le projet.

```powershell
.\.venv\Scripts\python.exe server.py --dev
npm run dev
```

Ouvrir `http://127.0.0.1:5173/`. Le serveur de développement est réservé au poste local. Les contrôles et la commande de création de l’archive sont décrits dans [AGENTS.md](AGENTS.md). Consulter aussi le [rapport de tests](docs/TESTS.md) et les [crédits](docs/CREDITS.md).
