# RateAtay.

Le BeReal du atay entre potes. Tu prends ton kas en photo, ton selfie part
juste après, tu notes, et tu mates les atays de tes potes.

- **Session = 3 kas.** Tu ouvres une session avec le 1er kas, puis tu ajoutes
  le 2e et le 3e quand ils sont servis. Autant de sessions que tu veux, quand
  tu veux.
- **Double photo** : caméra arrière pour le kas, puis selfie automatique.
  Touche la vignette pour inverser les deux photos.
- **Ton atay** : type de thé (Mqerqeb, Cha3ra, Autre), note globale, Rghwa,
  Sokkar, M9as7, « Chkoun wjjdo ? » et un petit mot.
- **Fil** : toutes les sessions, la plus récente en haut.
- **Atay dyal simana** : classement des sessions complètes des 7 derniers
  jours, à la moyenne des 3 kas. Filtre Tous / Mqerqeb / Cha3ra.
- **Profil** : tes sessions, ton nombre d'atays et de kas, ta moyenne. Tu peux
  modifier ou supprimer tes sessions.

Tout est gratuit : **Supabase** (base de données, connexion, photos) et
**Vercel** (hébergement). Tout se fait **depuis ton téléphone**.

---

## Avant de commencer

Il te faut :

- ce dépôt GitHub (c'est fait) ;
- un compte **Supabase** et un compte **Vercel** (on les crée plus bas, avec
  ton compte GitHub) ;
- une adresse **Gmail** pour envoyer les mails de connexion (ou un compte
  Brevo gratuit).

> **Astuce téléphone** : si un bouton n'apparaît pas sur Supabase ou Vercel,
> affiche la version ordinateur du site.
> Safari : bouton **aA** dans la barre d'adresse → **Site pour ordinateur**.
> Chrome Android : **⋮** → **Version pour ordinateur**.

Compte environ 30 minutes la première fois.

---

## Étape 1 — Créer le projet Supabase

1. Va sur **supabase.com** → **Start your project** → connecte-toi avec
   **GitHub**.
2. **New project** :
   - Name : `rateatay`
   - Database Password : touche **Generate a password** et garde-le dans tes
     notes (tu n'en auras normalement plus besoin) ;
   - Region : **West EU (Paris)** ;
   - plan **Free**.
3. **Create new project**, puis attends 1 à 2 minutes que le projet soit prêt.

## Étape 2 — Créer la base de données (copier-coller)

1. Sur GitHub, dans ce dépôt, ouvre le fichier
   `supabase/migrations/20261212000000_rateatay.sql`.
2. Touche l'icône **Copier** (« Copy raw file ») en haut à droite du fichier.
   Si tu ne la vois pas : touche **Raw**, puis sélectionne tout et copie.
3. Dans Supabase : menu de gauche → **SQL Editor** → **New query**.
4. Colle tout, puis touche **Run**. Si Supabase te prévient que la requête
   contient des opérations « destructive », confirme : le fichier ne supprime
   aucune donnée, il remplace juste les règles d'accès.
5. Tu dois voir **Success. No rows returned**.

Pour vérifier : **Table Editor** doit montrer les tables `profiles`,
`sessions` et `kas`, et **Storage** doit montrer un bucket `photos` marqué
**Private**.

> Le fichier peut être relancé sans risque (après une mise à jour du dépôt
> par exemple).

## Étape 3 — Noter l'adresse et la clé publique du projet

Dans Supabase, touche le bouton **Connect** en haut de la page du projet, ou
va dans **Project Settings** (roue dentée) → **API Keys** et **Data API**.
Note dans tes notes :

- **Project URL** : ça ressemble à `https://abcdefghijkl.supabase.co`.
- **La clé publique** : soit la **Publishable key** (commence par
  `sb_publishable_`), soit, dans **Legacy API keys**, la clé **anon public**
  (un long texte qui commence par `eyJ`). Les deux marchent.

> ⚠️ Ne prends **jamais** la clé **secret** ou **service_role** : elle donne
> tous les droits sur ta base. L'app n'en a pas besoin.

## Étape 4 — Brancher un service d'e-mail gratuit (obligatoire)

Le service d'e-mail de base de Supabase n'envoie qu'aux membres de ton équipe
Supabase : tes potes ne recevraient jamais leur mail de connexion. On branche
donc Gmail (gratuit, jusqu'à environ 500 mails par jour).

**A. Créer un mot de passe d'application Gmail**

1. Va sur **myaccount.google.com** → **Sécurité** → active la **Validation en
   deux étapes** si ce n'est pas déjà fait.
2. Va sur **myaccount.google.com/apppasswords**, donne le nom `RateAtay`,
   touche **Créer**.
3. Copie le mot de passe de 16 lettres affiché (sans les espaces).

**B. Le mettre dans Supabase**

Supabase → **Authentication** → **Emails** → onglet **SMTP Settings** →
active **Enable custom SMTP** et remplis :

| Champ | Valeur |
| --- | --- |
| Sender email | ton adresse Gmail |
| Sender name | `RateAtay` |
| Host | `smtp.gmail.com` |
| Port number | `465` |
| Username | ton adresse Gmail |
| Password | le mot de passe d'application (16 lettres) |

Touche **Save changes**.

> **Alternative Brevo** (300 mails par jour, sans Gmail) : crée un compte sur
> brevo.com, valide ton adresse d'expéditeur, puis va dans **SMTP & API** pour
> obtenir l'identifiant et la clé SMTP. Host `smtp-relay.brevo.com`,
> port `587`.

## Étape 5 — Mettre le code de connexion dans les mails

Sur iPhone, un lien reçu par mail s'ouvre dans Safari, **pas** dans l'app
installée sur l'écran d'accueil. Le mail contiendra donc aussi un **code** à
taper dans l'app.

Supabase → **Authentication** → **Emails** → onglet **Templates**. Modifie
**deux** modèles : **Confirm signup** (pour la première connexion) et
**Magic Link** (pour les suivantes). Pour chacun :

- **Subject** : `Ton code RateAtay`
- **Body** (remplace tout par ceci) :

```html
<h2>Wqt atay !</h2>
<p>Ton code RateAtay :</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Avec l'app installée sur l'écran d'accueil : tape ce code dans l'app.</p>
<p>Sinon, touche ce lien : <a href="{{ .ConfirmationURL }}">Se connecter à RateAtay</a></p>
<p>Si ce n'est pas toi, ignore ce mail.</p>
```

Touche **Save changes** pour chaque modèle.

## Étape 6 — Mettre l'app en ligne avec Vercel

1. Va sur **vercel.com** → **Sign Up** → choisis **Hobby** (gratuit) →
   **Continue with GitHub**.
2. **Add New…** → **Project**. Dans la liste de tes dépôts GitHub, touche
   **Import** à côté de ce dépôt. S'il n'apparaît pas, touche **Adjust GitHub
   App Permissions** et donne accès au dépôt.
3. **Project Name** : `rateatay` (ton app sera sur `rateatay.vercel.app` si le
   nom est libre). **Framework Preset** : `Vite` (détecté tout seul). Ne
   touche à rien d'autre.
4. Ouvre **Environment Variables** et ajoute les deux valeurs de l'étape 3 :

   | Key | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | ton Project URL |
   | `VITE_SUPABASE_ANON_KEY` | ta clé publique (publishable ou anon) |

5. Touche **Deploy**. Après environ 1 minute, Vercel te donne l'adresse de ton
   app, par exemple `https://rateatay.vercel.app`. Note-la.

> Si tu changes une variable plus tard : **Deployments** → **⋯** à côté du
> dernier déploiement → **Redeploy**.
>
> Ensuite, chaque modification poussée sur la branche `main` du dépôt est
> mise en ligne automatiquement.

## Étape 7 — Donner l'adresse de l'app à Supabase

Supabase → **Authentication** → **URL Configuration** :

- **Site URL** : l'adresse Vercel, par exemple `https://rateatay.vercel.app` ;
- **Redirect URLs** → **Add URL** : `https://rateatay.vercel.app/**`.

Touche **Save**. Sans ça, le lien du mail t'enverrait vers une mauvaise
adresse.

## Étape 8 — Installer l'app sur ton téléphone

### iPhone (Safari obligatoire)

1. Ouvre l'adresse de l'app dans **Safari**.
2. Touche **Partager** (le carré avec la flèche) → **Sur l'écran d'accueil** →
   **Ajouter**.
3. Ouvre RateAtay **depuis l'icône** de l'écran d'accueil.
4. Tape ton e-mail → **Envoie-moi le lien** → ouvre le mail → **tape le code**
   dans l'app. Ne touche pas le lien : il s'ouvrirait dans Safari et pas dans
   l'app.
5. Choisis ton pseudo, une photo si tu veux, et c'est parti.

À la première photo, l'iPhone demande l'accès à la caméra : touche
**Autoriser**. Dans une app ajoutée à l'écran d'accueil, iOS peut redemander
l'autorisation de temps en temps : c'est normal. Un iPhone à jour
(iOS 16.4 ou plus récent) est conseillé.

### Android (Chrome)

1. Ouvre l'adresse de l'app dans **Chrome**.
2. Touche **Installer** dans l'encart en haut du fil, ou **⋮** →
   **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
3. Connecte-toi avec le code ou le lien du mail (sur Android, les deux
   marchent).

## Étape 9 — Inviter les potes

Envoie-leur simplement l'adresse de l'app : tous ceux qui ont le lien peuvent
s'inscrire.

- **Fermer les inscriptions** une fois tout le monde inscrit : Supabase →
  **Authentication** → **Sign In / Providers** → désactive **Allow new users
  to sign up**. Les inscrits pourront toujours se connecter.
- **Retirer quelqu'un** : Supabase → **Authentication** → **Users** → **⋯** →
  **Delete user**. Son profil et ses sessions sont supprimés. Ses photos
  restent dans **Storage → photos**, dans le dossier qui porte son identifiant
  (tu peux le supprimer à la main).

---

## Bon à savoir

### Limites du gratuit

- **Supabase Free** : environ 1 Go de photos. Une session complète (3 kas ×
  2 photos compressées) pèse à peu près 1 Mo, donc environ 1 000 sessions. Tu
  vois la place utilisée dans **Project Settings → Usage**. Les photos sont
  gardées en cache sur les téléphones pour consommer moins de données.
- Un projet Supabase gratuit **se met en pause après 7 jours sans
  activité**. Si ça arrive : ouvre le dashboard Supabase et touche
  **Restore project**.
- **Vercel Hobby** : gratuit pour un usage perso, non commercial. C'est
  exactement le cas ici.

### Sécurité

- **Row Level Security** sur toutes les tables. Seuls les utilisateurs
  connectés lisent les sessions et les profils, et chacun ne modifie ou ne
  supprime que ce qui est à lui.
- Les visiteurs non connectés n'ont accès à rien.
- Certaines colonnes sont **verrouillées** : impossible de changer les photos
  d'un kas après coup, de tricher sur la moyenne d'une session ou de poster un
  4e kas.
- Le bucket `photos` est **privé**. Chacun n'envoie que dans son propre
  dossier, et les photos s'affichent avec des **URL signées valables 1 h**,
  que seuls les utilisateurs connectés peuvent obtenir.
- Le site ne contient **aucune clé secrète** : seulement l'URL Supabase et la
  clé publique, qui ne donne aucun droit sans compte connecté.

### Pas de notifications

Il n'y a ni notification ni chrono : on poste quand on veut. Il n'y a donc
pas d'Edge Function ni de clés VAPID à configurer.

### Dépannage

| Problème | Solution |
| --- | --- |
| « Email address not authorized » ou aucun mail reçu | L'étape 4 (Gmail ou Brevo) n'est pas faite ou contient une erreur. Regarde aussi dans les spams. |
| « Trop de demandes » | Limite d'envoi de mails atteinte : attends quelques minutes. Tu peux la monter dans **Authentication → Rate Limits**. |
| Le lien du mail ouvre une page d'erreur ou `localhost` | Refais l'étape 7. |
| L'app affiche « Config manquante » | Les variables de l'étape 6 sont absentes ou mal écrites : corrige-les puis **Redeploy**. |
| Code refusé | Le code expire au bout d'une heure, et seul le dernier mail compte : redemande un mail. |
| Caméra noire ou refusée | iPhone : **Réglages → Safari → Caméra → Autoriser**. Sinon, l'app te propose de choisir tes photos à la place. |
| « Nouvelle version dispo » | Touche **Mettre à jour** : l'app se recharge avec la dernière version. |

---

## Pour les curieux : comment c'est rangé

```
├─ README.md                 ce guide
├─ index.html                page de départ
├─ package.json              dépendances (Vite, React, Supabase…)
├─ vite.config.ts            config Vite + PWA (manifest, service worker)
├─ vercel.json / netlify.toml  hébergement (Vercel conseillé)
├─ .env.example              modèle des 2 variables d'environnement
├─ public/                   icônes de l'app
├─ supabase/migrations/      LE fichier SQL (tables, sécurité, bucket)
└─ src/
   ├─ main.tsx, App.tsx      démarrage et navigation
   ├─ sw.ts                  service worker (hors ligne + cache des photos)
   ├─ index.css              couleurs et thème
   ├─ lib/                   Supabase, photos, compression, textes
   ├─ hooks/                 connexion et chargement des données
   ├─ components/            caméra, carte de session, étoiles…
   └─ screens/               les écrans (connexion, fil, classement…)
```

**Technos** : Vite, React, TypeScript, Tailwind CSS, vite-plugin-pwa,
Supabase (Auth par e-mail, Postgres, Storage), TanStack Query, police
Archivo Black (intégrée à l'app).

**Sur un ordinateur (facultatif)** :

```bash
npm install
cp .env.example .env   # puis remplis les 2 valeurs
npm run dev
```
