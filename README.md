# 🐟 Splash Fish

Jeu mobile : un poisson volant saute au-dessus des vagues et évite les obstacles à travers 5 chapitres (Caraïbes, Californie, Hawaï, Bretagne, Banquise), puis en mode nuit.

| Fichier | Rôle |
|---|---|
| `index.html` | Le jeu (tout le code est dans ce fichier) |
| `stats.html` | Tableau de bord des statistiques, réservé à l'administrateur |
| `supabase.js` | Bibliothèque Supabase (comptes et base de données) |
| `supabase/schema.sql` | Création de la base de données, à copier une fois dans Supabase |

Le jeu fonctionne aussi **sans** Supabase. Tant que `SUPA_URL` est vide, il n'y a pas de compte et la progression reste sur le téléphone.

## 🏍️ Interfile (dossier `interfile/`)

Deuxième jeu, indépendant de Splash Fish : une moto remonte en interfile un périphérique à 3 voies. Une fois le site en ligne, il se trouve à l'adresse `…/interfile/`.

| Fichier | Rôle |
|---|---|
| `interfile/index.html` | Page, menus et affichage |
| `interfile/art.js` | Le style du jeu (« Ligne claire ») et les modèles 3D ; trois autres styles restent dans `STYLES` |
| `interfile/sim.js` | Règles : trafic, collisions, radars, score |
| `interfile/game.js` | Commandes, son, boucle de jeu |
| `interfile/three.min.js` | Bibliothèque 3D three.js r160 (licence MIT) |

---

## Mise en route (≈ 20 minutes, une seule fois)

### 1. Créer la base de données Supabase (gratuit)

1. Créez un compte sur **supabase.com**, puis **New project**.
   - Nom : `poisson-volant`.
   - Choisissez un mot de passe de base de données et gardez-le de côté.
   - Région : **West EU (Paris)** ou **Central EU (Frankfurt)**.
2. Une fois le projet prêt, ouvrez **SQL Editor** → **New query**.
3. Collez **tout** le contenu de `supabase/schema.sql`, puis cliquez sur **Run**. Le message attendu est « Success. No rows returned ».
   - Vous pouvez relancer ce script plus tard sans risque : il ne supprime pas les données.

### 2. Régler la connexion des joueurs

Ouvrez **Authentication** → **Sign In / Providers** → **Email** :

- **Enable Email provider** : activé ;
- **Confirm email** : **désactivé** ;
- puis **Save**.

Pourquoi désactiver la confirmation ? Le service d'e-mails gratuit de Supabase n'envoie des messages qu'aux membres de votre équipe Supabase, et seulement quelques-uns par heure. Si la confirmation reste activée, vos joueurs ne pourront jamais finir leur inscription. Les joueurs se connectent donc avec **e-mail + mot de passe**, sans recevoir de mail.

### 3. Relier le jeu à la base

Dans **Project Settings** → **API Keys** (ou **API**), récupérez :

- la **Project URL**, qui ressemble à `https://abcdefgh.supabase.co` ;
- la clé **publishable** (`sb_publishable_…`) ou, sur les anciens projets, la clé **anon public**.

Ces deux valeurs sont **publiques par nature** : elles se trouvent dans le jeu et n'importe qui peut les voir. Les règles de sécurité de la base (RLS) empêchent chaque joueur de lire ou modifier les données des autres.
⚠️ Ne copiez **jamais** la clé `service_role` / `secret` dans le jeu.

Collez ces deux valeurs en haut de la partie script de **`index.html` et de `stats.html`** :

```js
const SUPA_URL='https://abcdefgh.supabase.co';
const SUPA_KEY='sb_publishable_xxxxxxxx';
```

(Ou envoyez-les à Claude, qui fera la modification.)

### 4. Mettre le jeu en ligne (GitHub Pages, gratuit)

Sur la page du dépôt GitHub :

1. Allez dans **Settings** → **Pages**.
2. Dans **Source**, choisissez **Deploy from a branch**. Branche **main**, dossier **/ (root)**, puis **Save**.
3. Après 1 à 2 minutes, l'adresse du jeu s'affiche, par exemple `https://votre-nom.github.io/poisson-volant/`.
4. Les statistiques sont à la même adresse, avec `stats.html` à la fin.

Sur téléphone, les joueurs peuvent l'ajouter à leur écran d'accueil :

- iPhone : bouton **Partager**, puis **Sur l'écran d'accueil** ;
- Android : menu **⋮**, puis **Ajouter à l'écran d'accueil**.

### 5. Devenir administrateur (pour voir les statistiques)

1. Ouvrez le jeu en ligne et créez **votre** compte joueur, comme n'importe quel joueur.
2. Dans Supabase, ouvrez **SQL Editor** et lancez la commande suivante, en mettant votre propre e-mail :

```sql
insert into public.admins
select id from auth.users where email = 'VOTRE-EMAIL@exemple.fr';
```

3. Ouvrez `…/stats.html` et connectez-vous avec ce même compte.

Un compte qui n'est pas dans la table `admins` ne peut pas voir les statistiques, même s'il connaît l'adresse de la page.

---

## Ce que montrent les statistiques

Choisissez la période en haut de la page : 7 jours, 30 jours, 90 jours ou 1 an.

- **À retenir** : les constats principaux, calculés automatiquement :
  - le chapitre le plus dur ;
  - l'obstacle qui fait le plus perdre ;
  - le niveau où l'on perd le plus ;
  - l'heure et le jour les plus joués ;
  - le taux de retour des joueurs ;
  - la part des parties abandonnées.
- **Joueurs** :
  - le nombre d'inscrits, de nouveaux joueurs et de joueurs actifs ;
  - la rétention : part des joueurs revenus un autre jour, le lendemain (J+1), dans la semaine, et à J+7 ;
  - le nombre moyen de jours de jeu par joueur.
- **Parties** : le nombre de parties, le temps de jeu total, la durée moyenne et la durée médiane d'une partie, la durée d'une visite et le nombre de parties par joueur.
- **Quand joue-t-on ?** :
  - l'activité jour par jour (joueurs, parties, minutes, nouveaux) ;
  - les heures de la journée et les jours de la semaine les plus joués, à l'heure de Paris.
- **Difficulté**, filtrable par chapitre et par jour/nuit :
  - la progression par chapitre : niveau moyen, part des parties qui atteignent les niveaux 10, 15 et 20, temps pour atteindre le niveau 10 ;
  - ce qui fait perdre ;
  - les vies perdues par obstacle ;
  - le niveau atteint au moment de perdre. Un pic sur ce graphique montre un niveau trop dur.
- **Appareils** : iPhone, Android ou ordinateur, et si le jeu a été ajouté à l'écran d'accueil. On y voit aussi l'issue des parties : perdues, gagnées ou abandonnées.
- **Liste des joueurs** : pour chaque joueur, sa date d'inscription, sa dernière visite, ses jours joués, ses parties, son temps de jeu, son record et ses étoiles.

Chaque graphique a un bouton **Tableau** qui affiche les chiffres exacts.

### Comment les données sont collectées

- Chaque partie est enregistrée à sa fin, y compris quand le joueur revient au menu ou ferme l'application. Pour chaque partie, on garde :
  - le chapitre, le niveau, le score, les perles et la meilleure série ;
  - les vies perdues, avec l'obstacle responsable de chacune ;
  - le temps pour atteindre chaque niveau.
- Une **visite** commence à l'ouverture du jeu. Elle se termine après 30 minutes sans jouer.
- **Hors connexion**, les parties sont gardées sur le téléphone et envoyées dès que le réseau revient.
- Un joueur qui choisit « Jouer sans compte » n'est pas compté. Ses parties seront envoyées s'il se connecte plus tard sur ce téléphone.

---

## Tâches d'administration courantes

Toutes ces tâches se font dans Supabase, rubrique **SQL Editor**.

**Un joueur a oublié son mot de passe.** Comme aucun e-mail n'est envoyé, c'est vous qui le changez, puis vous communiquez le nouveau mot de passe au joueur :

```sql
update auth.users
set encrypted_password = extensions.crypt('nouveau-mot-de-passe', extensions.gen_salt('bf'))
where email = 'email-du-joueur@exemple.fr';
```

**Supprimer un joueur** (pseudo inapproprié, demande de suppression des données) : **Authentication** → **Users** → le joueur → **Delete user**. Ses parties, son pseudo et sa progression sont supprimés avec lui.

**Renommer un pseudo :**

```sql
update public.profiles set pseudo = 'NouveauPseudo' where pseudo = 'AncienPseudo';
```

---

## Bon à savoir

- **Mise en veille** : un projet Supabase gratuit se met en pause après 7 jours sans aucune visite. Pour le relancer, cliquez sur **Restore** dans Supabase. Le jeu reste jouable pendant la pause, mais sans compte ni classement.
- **Limites gratuites** : 500 Mo de base de données et 50 000 joueurs actifs par mois. C'est très largement suffisant : une partie occupe environ 1 Ko.
- **Triche** : les scores sont envoyés par le téléphone du joueur. Une personne déterminée et qui s'y connaît pourrait envoyer un faux score. Si cela arrive, supprimez la partie concernée dans **Table Editor** → `runs`.
- **Vie privée** : l'e-mail sert uniquement à se connecter. Il n'est jamais affiché aux autres joueurs, qui ne voient que les pseudos. Les statistiques ne contiennent ni position ni contacts.

## Mettre à jour le jeu

Modifiez les fichiers dans GitHub (ou demandez à Claude de le faire). GitHub Pages republie la nouvelle version en 1 à 2 minutes. Les joueurs gardent leur progression, car elle est enregistrée dans Supabase.
