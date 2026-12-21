# Accès privé depuis un téléphone

Le lancement habituel reste sur `127.0.0.1`. Le téléphone peut rejoindre le PC via une passerelle HTTPS distincte, démarrée à la demande. Elle convient à une consultation sur un réseau privé de confiance, avec un seul compte ayant aussi accès aux fonctions d’administration. Toute personne qui connaît le secret peut donc modifier les souvenirs.

## Préparer la connexion

1. Utiliser le même Wi-Fi privé sur le téléphone et le PC, sans redirection de port sur le routeur. Relever l’IPv4 du PC avec `ipconfig`. Si le pare-feu demande une autorisation, limiter le port TCP choisi au profil privé et à l’adresse du téléphone.
2. Préparer une chaîne de certificats TLS au format PEM et sa clé privée. Le certificat doit être valide pour l’adresse IP utilisée ou pour un nom DNS que le téléphone résout vers le PC. L’autorité qui l’a délivré doit déjà être reconnue par le téléphone. En cas d’alerte du navigateur, vérifier le nom, la chaîne et la date du certificat avant de continuer. Conserver la clé sur le PC, hors du dossier du projet et de ses sauvegardes transférables.
3. Exécuter l’installation de l’application et mettre à jour le catalogue. Arrêter les autres instances avant de démarrer la passerelle pour éviter les écritures simultanées sur la même configuration.

## Démarrer

Dans PowerShell, depuis le dossier du projet, utiliser les **valeurs de son propre réseau** à la place des exemples.

```powershell
.\.venv\Scripts\python.exe .\gateway.py --bind 192.168.1.20 --host univers.example --port 8443 --user album --cert C:\Prive\chaine.pem --key C:\Prive\cle.pem
```

Si le certificat couvre directement l’IPv4, omettre `--host`. Si Python et les dépendances sont installés ailleurs, remplacer le chemin de l’interpréteur. Le serveur accepte une IPv4 privée explicite ou une adresse de boucle locale.

Saisir au clavier un secret unique généré par un gestionnaire de mots de passe. Le programme exige au moins 16 caractères dont huit distincts. Il ne l’enregistre dans aucun fichier. Sur le téléphone, ouvrir l’URL HTTPS exacte affichée dans la console, puis saisir le nom de compte et le secret. Après une erreur, le délai de nouvelle tentative augmente par adresse IP, jusqu’à 32 secondes.

Dans un navigateur compatible, choisir « Installer » ou « Ajouter à l’écran d’accueil ». [Les critères d’installation PWA de MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) précisent les prérequis HTTPS. Selon le navigateur et sa gestion de l’authentification, l’ajout à l’écran d’accueil peut se limiter à un raccourci. Garder le PC et la passerelle en activité pour consulter le contenu privé. La progression stockée dans le navigateur reste propre à ce dernier et à l’adresse utilisée.

## Fermer et protéger la session

Arrêter la passerelle avec **Ctrl+C**. Relancer avec un nouveau secret pour révoquer l’ancien. [L’authentification HTTP Basic](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) s’appuie ici sur TLS et sur une vérification du secret côté serveur pour chaque ressource, y compris les images et l’API. Le navigateur peut retenir l’identifiant et le mot de passe. Sur un appareil partagé, fermer la session du navigateur, supprimer les identifiants enregistrés et effacer les données du site. Cette dernière opération peut aussi effacer la progression locale.

Les réponses HTTPS demandent aux caches de ne rien conserver. Les photos exportées, captures, sauvegardes JSON et médias copiés volontairement restent sous la responsabilité du détenteur de l’appareil. Aucune date de déverrouillage affichée dans l’interface ne chiffre le contenu des surprises.

## Hébergement distant

Ce serveur local et sa passerelle appartiennent à une édition privée. [La documentation Python de http.server](https://docs.python.org/3/library/http.server.html) en déconseille l’exposition directe en production. Pour accéder à distance, privilégier un VPN privé contrôlé et filtré. Garder les ports de l’application fermés sur Internet.

Avant tout hébergement public, prévoir une architecture de production avec serveur applicatif maintenu, terminaison TLS, comptes nominatifs, authentification multifacteur, autorisations séparées en lecture et administration, limitation de débit et sauvegardes chiffrées. Vérifier les droits sur **chaque** route, y compris les ressources statiques et les flux audio. Garder les originaux, fichiers privés, certificats et sauvegardes en dehors de la racine web. Déployer uniquement avec l’accord des personnes concernées. Aucun déploiement distant n’est effectué par les scripts fournis.
