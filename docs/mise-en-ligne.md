# Mettre Crafty en ligne sur le VPS

Adresse prévue : `https://crafty.remymoro.com`. À faire dans l'ordre. Rien n'est visible avant l'étape 5.

Aucun mot de passe ne passe par Git, par le Drive ou par une conversation.

## Comment c'est organisé

```mermaid
flowchart LR
  navigateur["navigateur"] -- "HTTPS" --> nginx["Nginx du VPS<br/>certificat, mot de passe,<br/>limite d'essais"]
  nginx -- "127.0.0.1:18580" --> web["conteneur web<br/>le site Angular"]
  web -- "/api" --> api["conteneur api<br/>NestJS"]
  api --> postgres[("conteneur postgres")]
```

Seul le conteneur `web` ouvre un port, et seulement pour Nginx. L'API et la base n'ont pas accès à Internet.

**Le site est privé au départ.** Nginx demande un mot de passe avant d'afficher quoi que ce soit, comme sur le staging du portfolio. Sans lui, n'importe qui pourrait s'inscrire et publier sur ton domaine.

## 1. Fusionner

Après la fusion, la CI publie deux images privées, nommées par le commit de `main` : `ghcr.io/remymoro/crafty-api` et `crafty-web`. Attendre que « Publication des images » soit vert.

## 2. L'adresse (Hostinger, zone DNS de remymoro.com)

Ajouter un enregistrement `A`, nom `crafty`, avec l'adresse IP du VPS. Ne pas ajouter de ligne `AAAA` : Nginx n'écoute ici qu'en IPv4.

Contrôle : `getent ahostsv4 crafty.remymoro.com` affiche l'IP du VPS.

## 3. Les fichiers

Depuis le PC, dans le dépôt à jour, en remplaçant `IP_DU_VPS` :

```bash
git switch main && git pull
ssh -i ~/.ssh/portfolio_admin_ed25519 portfolio-admin@IP_DU_VPS 'sudo install -d -m 755 /opt/crafty'
tar -cf - infra | ssh -i ~/.ssh/portfolio_admin_ed25519 portfolio-admin@IP_DU_VPS \
  'sudo tar -xf - -C /opt/crafty --strip-components=1 --no-same-owner'
git rev-parse HEAD   # l'identifiant de la version
```

## 4. Lancer, sans rien exposer

Sur le VPS. Le jeton GitHub qui lit les images de Remyhub sert aussi ici.

```bash
sudo ss -ltn | grep 18580   # ne doit rien afficher : le port est libre
sudo cp -r /opt/remyhub/.docker /opt/crafty/.docker
sudo bash /opt/crafty/deploy/mettre-a-jour.sh IDENTIFIANT
```

Le script crée le mot de passe de la base, les tables, puis lance Crafty. Il doit finir par « Crafty est à jour ». Sinon, s'arrêter ici.

## 5. Le mot de passe, le certificat et l'ouverture

```bash
# Demande un mot de passe deux fois, sans l'afficher.
printf 'remy:%s\n' "$(openssl passwd -apr1)" | sudo tee /etc/nginx/crafty.htpasswd > /dev/null
sudo chown root:www-data /etc/nginx/crafty.htpasswd && sudo chmod 640 /etc/nginx/crafty.htpasswd

sudo bash /opt/crafty/deploy/installer-nginx.sh
sudo certbot certonly --webroot -w /var/www/acme -d crafty.remymoro.com
sudo bash /opt/crafty/deploy/installer-nginx.sh
```

Le script est lancé deux fois : pour demander le certificat, puis pour ouvrir le site. S'il y a une erreur, il remet l'état précédent et ne recharge pas Nginx : les autres sites continuent.

## 6. Les sauvegardes

```bash
sudo bash /opt/crafty/deploy/installer-sauvegarde.sh
```

Chaque nuit à 3 h 50, dans `/opt/crafty/backups`. Les 14 dernières sont gardées. Elles sont sur le même disque que la base : en garder aussi une copie ailleurs.

Pour revenir à une sauvegarde :

```bash
sudo ls -l /opt/crafty/backups
sudo bash /opt/crafty/deploy/restaurer.sh /opt/crafty/backups/crafty-….dump
```

## 7. Contrôles

- En navigation privée, le mot de passe est demandé avant tout.
- On peut s'inscrire, publier et rester connecté après avoir rechargé la page.
- Après 5 connexions ratées d'affilée, le site répond « Trop d'essais ».
- Le portfolio, le staging et Remyhub répondent toujours.

## Mettre à jour

Refaire l'étape 3 sur le PC, puis sur le VPS :

```bash
sudo bash /opt/crafty/deploy/mettre-a-jour.sh IDENTIFIANT
```

La base est sauvegardée d'abord. Si la nouvelle version ne répond pas bien, la précédente est relancée. Les tables, elles, ne reviennent pas en arrière : une migration doit rester compatible avec la version d'avant.

## Ouvrir à tout le monde

Avant : décider qui supprime un message déplacé, car il n'y a pas encore de rôle « modérateur ».

Ensuite : retirer les deux lignes `auth_basic` de `infra/nginx/crafty.conf`, refaire l'étape 3 et relancer `installer-nginx.sh`. L'en-tête `X-Robots-Tag` garde le site hors de Google ; le retirer aussi pour y apparaître.

## Limites connues

- La limite d'essais compte par adresse IP. Quelqu'un qui change souvent d'adresse peut essayer plus.

## Arrêter

`cd /opt/crafty && sudo docker compose down` arrête tout, sans perdre les données. **Ne jamais ajouter `-v`** : cette option efface la base.
