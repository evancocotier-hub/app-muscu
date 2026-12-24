# Brancher les rappels AUDAX (10 minutes, gratuit)

Tu crées le compte, je m'occupe du reste. Tout se fait sur PC.

## 1. Créer le compte
1. Va sur https://dash.cloudflare.com/sign-up
2. Ton e-mail + un mot de passe, puis valide le mail reçu. Aucune carte bancaire demandée.

## 2. Créer le serveur (Worker)
1. Menu de gauche : **Compute (Workers)** puis **Workers & Pages**, bouton **Create**.
2. Choisis **Start with Hello World!**.
3. Nom : `audax-rappels`, puis **Deploy**.
4. Clique **Edit code**. Efface tout le code affiché.
5. Ouvre https://github.com/evancocotier-hub/app-muscu/blob/claude/project-thread-ddyltr/serveur/worker.js, bouton **Copy raw file** (icône copier en haut à droite du code), colle-le dans l'éditeur Cloudflare.
6. **Deploy** (en haut à droite).

## 3. La mémoire du serveur (KV)
1. Menu de gauche : **Storage & Databases** puis **Workers KV**, bouton **Create instance**.
2. Nom : `audax`, puis **Create**.
3. Retourne sur ton Worker `audax-rappels`, onglet **Bindings**, **Add binding**, choisis **KV namespace**.
4. Variable name : `KV` (en majuscules), namespace : `audax`, puis **Add binding** / **Deploy**.

## 4. Le réveil toutes les 15 minutes
1. Toujours dans le Worker : onglet **Settings**, section **Trigger events**, **Add**, puis **Cron triggers**.
2. Choisis **Custom** et colle : `*/15 * * * *`, puis **Add**.

## 5. M'envoyer l'adresse
En haut de la page du Worker, il y a une adresse du type `https://audax-rappels.TON-NOM.workers.dev`.
Ouvre-la : tu dois lire « AUDAX rappels : en ligne. ». Envoie-moi cette adresse, je la branche dans l'app.

Si un écran ne ressemble pas à ce qui est écrit, fais une capture et envoie-la, je t'oriente.


# Ajouter la notif de fin de repos (gratuit)

Le Worker doit déjà tourner (étapes ci-dessus). Dans l'ordre :

1. **La file d'attente** : menu **Storage & Databases** puis **Queues**, **Create queue**, nom `repos`.
2. **Le lien** : Worker `muscu-rappels`, onglet **Bindings**, **Add binding**, **Queue**. Variable name : `REPOS` (majuscules), queue : `repos`.
3. **Le code** : **Edit code**, tout remplacer par `serveur/worker.js` (branche main), **Deploy**.
4. **Le réveil** : retour dans **Queues**, file `repos`, **Settings**, **Consumers**, **Add consumer**, type Worker, choisir `muscu-rappels`.
5. Vérifier : https://muscu-rappels.evancocotier.workers.dev affiche « Fin du repos : branchée ».
