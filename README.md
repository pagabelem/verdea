# VERDÉA – Système de gestion des commandes des packs (CEVAA 2026/2027)

Application web (monolithe modulaire) pour centraliser les commandes de packs VERDÉA, suivre et valider les
paiements, et produire les récapitulatifs fournisseurs (Excel / PDF).

| Couche | Technologie |
|---|---|
| Framework | **Next.js 15** (App Router, Server Actions, API Routes) + React 19 + TypeScript |
| Interface | Tailwind CSS (composants maison, responsive mobile-first) |
| Base de données | **PostgreSQL** (Supabase) via **Prisma 6** |
| Validation | Zod (client **et** serveur) + React Hook Form |
| Authentification | Sessions JWT (cookie `httpOnly`) + mots de passe bcrypt, rôles gérés côté serveur |
| E-mails | Nodemailer (SMTP) + file d'attente en base, quota mensuel, nouvelles tentatives |
| Exports | ExcelJS (Excel) · jsPDF + autotable (PDF) |
| Hébergement | **Vercel** (application) + **Supabase** (base de données) |

---

## Sommaire
1. [Écarts assumés par rapport au cahier des charges](#1-écarts-assumés-par-rapport-au-cahier-des-charges)
2. [Prérequis](#2-prérequis)
3. [Étape 1 – Créer le projet Supabase](#3-étape-1--créer-le-projet-supabase)
4. [Étape 2 – Installer et lancer en local](#4-étape-2--installer-et-lancer-en-local)
5. [Étape 3 – Configurer le SMTP (e-mails)](#5-étape-3--configurer-le-smtp-e-mails)
6. [Étape 4 – Déployer sur Vercel](#6-étape-4--déployer-sur-vercel)
7. [Étape 5 – Mise en service (premiers pas)](#7-étape-5--mise-en-service-premiers-pas)
8. [Référence des variables d'environnement](#8-référence-des-variables-denvironnement)
9. [Règles métier implémentées](#9-règles-métier-implémentées)
10. [Routes de l'application](#10-routes-de-lapplication)
11. [Sécurité](#11-sécurité)
12. [Recette – tests de validation (§17 du cahier des charges)](#12-recette--tests-de-validation)
13. [Sauvegardes et évolutions de la base](#13-sauvegardes-et-évolutions-de-la-base)
14. [Dépannage](#14-dépannage)
15. [Structure du projet](#15-structure-du-projet)
16. [Design, logo et visuels](#16-design-logo-et-visuels)

---

## 1. Écarts assumés par rapport au cahier des charges

Le cahier des charges prévoyait *Supabase Auth + RLS + accès direct à Supabase*. Vous avez demandé d'utiliser
**Prisma**. Prisma se connecte à PostgreSQL avec le rôle `postgres` (qui contourne la RLS) ; l'architecture a donc été adaptée,
sans perdre en sécurité :

| Cahier des charges | Réalisation |
|---|---|
| Supabase Auth | **Authentification propre** (email + mot de passe bcrypt, cookie de session signé `httpOnly`). Le compte est relu en base à chaque requête : une désactivation est **immédiate**. |
| Politiques RLS | La RLS est **activée sur toutes les tables sans aucune politique** (`prisma/rls.sql`) : l'API REST publique de Supabase ne peut donc **rien** lire ni écrire, même avec la clé `anon`. L'**isolation par ville** est garantie **côté serveur** (voir `cityWhere()` / `assertCityAccess()` dans `src/lib/auth.ts`) : un président ne peut jamais accéder à une autre ville, même en manipulant les URL. |
| shadcn/ui | Composants Tailwind équivalents écrits dans le projet (aucune dépendance CLI à installer). |
| Justificatif de paiement | Saisi sous forme de **lien** (Drive, photo hébergée…). L'envoi de fichiers (Supabase Storage) peut être ajouté plus tard sans changer le schéma. |
| File d'attente d'e-mails | Table `email_logs` + envoi immédiat + **reprise automatique** par une tâche planifiée Vercel (1×/jour, limite du plan gratuit) et un bouton « Relancer » pour le SUPER_ADMIN. |

---

## 2. Prérequis

* **Node.js 20 ou plus** (`node -v`) et npm
* Un compte **GitHub** (pour déployer sur Vercel)
* Un compte **Supabase** (https://supabase.com) – gratuit
* Un compte **Vercel** (https://vercel.com) – gratuit (plan « Hobby », usage non commercial)
* Un compte e-mail / fournisseur **SMTP** (voir étape 3)

---

## 3. Étape 1 – Créer le projet Supabase

1. Sur https://supabase.com → **New project**.
   * **Name** : `verdea`
   * **Database Password** : choisissez un mot de passe fort et **notez-le** (idéalement sans caractères spéciaux comme `@ : / ? # %`, sinon il faudra les encoder dans l'URL).
   * **Region** : la plus proche de vos utilisateurs (ex. *Frankfurt* ou *Paris*).
2. Attendez la fin de la création (≈ 2 min).
3. Cliquez sur **Connect** (en haut de la page du projet) ou allez dans **Project Settings → Database → Connection string**. Il faut **deux** chaînes :

| Variable | Mode à choisir dans Supabase | Port | Usage |
|---|---|---|---|
| `DATABASE_URL` | **Transaction pooler** | `6543` | L'application sur Vercel. Ajoutez à la fin : `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | **Session pooler** (ou *Direct connection* si votre réseau est en IPv6) | `5432` | Prisma, pour créer les tables |

Exemples (remplacez `[PROJECT-REF]`, `[REGION]` et `[MOT_DE_PASSE]`) :

```
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[MOT_DE_PASSE]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[MOT_DE_PASSE]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
```

> ⚠️ La connexion « directe » (`db.xxxx.supabase.co`) est en **IPv6 uniquement** : si elle échoue chez vous (erreur `P1001`), utilisez le **Session pooler**, compatible IPv4.

---

## 4. Étape 2 – Installer et lancer en local

```bash
# 1. Dépendances (génère aussi le client Prisma)
npm install

# 2. Fichier d'environnement
cp .env.example .env
#    → ouvrez .env et renseignez DATABASE_URL, DIRECT_URL, AUTH_SECRET, CRON_SECRET, APP_URL, SMTP_*, SEED_*
#    Générer des secrets :
#       openssl rand -base64 32     (pour AUTH_SECRET)
#       openssl rand -hex 24        (pour CRON_SECRET)

# 3. Créer les tables dans Supabase
npx prisma db push

# 4. Données initiales : compte SUPER_ADMIN, villes d'exemple, packs, couleurs, tailles, modes de paiement
npm run db:seed

# 5. Lancer
npm run dev          # http://localhost:3000
```

**5. Activer la RLS (une seule fois)** : dans Supabase → **SQL Editor → New query**, collez le contenu de
`prisma/rls.sql` puis **Run**. Vérifiez ensuite avec :
```sql
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
```
Toutes les lignes doivent afficher `rowsecurity = true`.

> Les villes (Meknès, Rabat, Casablanca), les **prix** (Pull 150 MAD / T-shirt 100 MAD) et les **minimums** (100 / 70 MAD)
> créés par le seed sont des **valeurs d'exemple** : modifiez-les dans l'interface (`Paramètres`, `Villes`) avant l'ouverture.

Connexion : `http://localhost:3000/login` avec `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. **Changez ce mot de passe** après la première connexion
(passez par *Utilisateurs → Renvoyer le lien* pour votre propre compte, ou créez un nouveau SUPER_ADMIN avec un mot de passe de votre choix).

---

## 5. Étape 3 – Configurer le SMTP (e-mails)

Renseignez dans `.env` (local) puis dans Vercel (production) :

```
SMTP_HOST="smtp.exemple.com"
SMTP_PORT="587"          # 587 (STARTTLS) ou 465 (SSL)
SMTP_SECURE="false"      # "true" uniquement pour le port 465
SMTP_USER="votre-identifiant"
SMTP_PASS="mot-de-passe-ou-cle-smtp"
SMTP_FROM="adresse-expediteur@votre-domaine.com"
```

Exemples courants (vérifiez les conditions et quotas **actuels** chez le fournisseur) :

| Fournisseur | Hôte | Port | Identifiants |
|---|---|---|---|
| Gmail | `smtp.gmail.com` | 587 | Adresse Gmail + **mot de passe d'application** (validation en 2 étapes obligatoire) |
| Brevo | `smtp-relay.brevo.com` | 587 | Identifiant SMTP + clé SMTP générée dans *SMTP & API* |
| Mailjet | `in-v3.mailjet.com` | 587 | Clé API + clé secrète |

* Le **nom d'expéditeur** et le **quota mensuel** (500 par défaut, cf. cahier des charges) se règlent dans l'interface
  (`Paramètres` → nom ; `Configuration` → quota, réservé SUPER_ADMIN).
* Les identifiants SMTP ne sont **jamais** envoyés au navigateur : ils ne vivent que dans les variables d'environnement.
* **Test** : créez un compte président → l'e-mail d'invitation part. Suivez les envois dans **Super-admin → E-mails** (statut, nombre d'essais, erreur éventuelle, compteur mensuel).
* En cas d'échec, l'envoi est retenté avec un délai croissant (15 min, 30 min, 1 h…, 5 essais max). Quota atteint : les e-mails restent en attente jusqu'au mois suivant.

---

## 6. Étape 4 – Déployer sur Vercel

1. **Poussez le projet sur GitHub** (le fichier `.env` est ignoré par `.gitignore`, ne le publiez jamais) :
   ```bash
   git init && git add . && git commit -m "VERDEA initial"
   git branch -M main
   git remote add origin https://github.com/<vous>/verdea.git
   git push -u origin main
   ```
2. Sur https://vercel.com → **Add New… → Project** → importez le dépôt. Framework détecté : **Next.js** (laissez les commandes par défaut ; `npm run build` exécute déjà `prisma generate`).
3. **Avant** de cliquer sur *Deploy*, ouvrez **Environment Variables** et ajoutez (cf. [§8](#8-référence-des-variables-denvironnement)) :
   `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `CRON_SECRET`, `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
   * `APP_URL` = l'URL finale (ex. `https://verdea-commandes.vercel.app`). Si vous ne la connaissez pas encore, mettez une valeur provisoire, déployez, puis corrigez-la et **redéployez** (*Deployments → ⋯ → Redeploy*).
   * Utilisez des secrets **différents** de ceux du développement pour `AUTH_SECRET` et `CRON_SECRET`.
4. Cliquez sur **Deploy**.
5. **Région des fonctions** : *Project Settings → Functions → Function Region* → choisissez la région **la plus proche de votre base Supabase** (ex. `fra1` Frankfurt) pour de meilleures performances.
6. **Nom de domaine** : *Project Settings → Domains* (le cahier des charges cite `verdea-commandes.vercel.app` : renommez le projet Vercel en `verdea-commandes` si le nom est libre).
7. **Tâche planifiée (Cron)** : déjà déclarée dans `vercel.json` (tous les jours à 07:00 UTC → `/api/cron/emails`). Elle relance les e-mails en échec et envoie le **rappel de fermeture** des commandes (48 h avant la date limite). Vercel envoie automatiquement `Authorization: Bearer $CRON_SECRET` : la variable `CRON_SECRET` doit donc exister. Vérification : *Project → Settings → Cron Jobs*.
8. Si les tables n'existent pas encore côté Supabase (jamais fait en local), lancez **depuis votre ordinateur** (avec le `.env` de production) : `npx prisma db push` puis `npm run db:seed`, puis le SQL de `prisma/rls.sql`.

> 💡 Le lien public pour les jeunes est : **`https://<votre-domaine>/commander`**

---

## 7. Étape 5 – Mise en service (premiers pas)

1. Connectez-vous avec le SUPER_ADMIN (`/login`).
2. **Utilisateurs → Ajouter un compte** → créez le **responsable national** (rôle *Responsable national*). Il reçoit un e-mail d'activation (lien valable 7 jours ; *Renvoyer le lien* sert aussi à réinitialiser un mot de passe).
3. Le responsable national complète (§19 du cahier des charges, « points à confirmer ») :
   * **Villes** : liste définitive des villes (désactiver/renommer les villes d'exemple).
   * **Paramètres** : types de packs, **prix**, **montant minimum par pack**, couleurs, tailles, moyens de paiement, **date limite**, ouverture/fermeture des commandes, e-mail de notification supplémentaire.
4. Créer les **présidents** : soit directement (*Utilisateurs → Ajouter un président*), soit via les **demandes d'inscription** (`/inscription` → `Demandes` → approuver/rejeter).
5. Diffusez le lien **`/commander`** aux jeunes.
6. Contrôlez régulièrement **Paiements → À valider** (validation nationale) puis **Rapports** pour le récapitulatif fournisseur.

---

## 8. Référence des variables d'environnement

| Variable | Obligatoire | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Supabase **Transaction pooler** (6543) + `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | ✅ | Supabase **Session pooler / Direct** (5432), utilisée par Prisma pour `db push` / `migrate` |
| `AUTH_SECRET` | ✅ | Clé de signature des sessions (≥ 32 caractères aléatoires). *Changer cette valeur déconnecte tout le monde.* |
| `CRON_SECRET` | ✅ | Protège `/api/cron/emails` |
| `APP_URL` | ✅ | URL publique, sans `/` final (utilisée dans les liens des e-mails) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | ✅ pour les e-mails | Voir étape 3. Sans SMTP, l'application fonctionne mais les e-mails restent « en échec » dans le journal. |
| `SEED_ADMIN_EMAIL` `SEED_ADMIN_NAME` `SEED_ADMIN_PASSWORD` | seed | Premier compte SUPER_ADMIN (uniquement pour `npm run db:seed`) |
| `SEED_NATIONAL_*` | optionnel | Crée aussi le responsable national au seed |

---

## 9. Règles métier implémentées

* **Commande publique** : ville d'abord, nom, téléphone, e-mail facultatif, plusieurs packs (type / couleur / taille / quantité), récapitulatif avant validation, numéro unique `VRD-00001`, statut initial *En attente de paiement*, message de confirmation.
* **Commande par un président** : ville imposée par le compte, origine `PRESIDENT` + identité du président conservée, mêmes règles que la commande publique.
* **Doublons** : alerte si, pour la **même ville et le même téléphone** dans les 72 h, une commande **identique** existe (ou une autre commande < 10 min). Le doublon **n'est pas bloquant** : l'utilisateur peut « Confirmer quand même ».
* **Paiements** : plusieurs versements par commande ; un président **enregistre** (statut `PENDING`) mais **ne peut ni confirmer ni rejeter**. Le national / SUPER_ADMIN **confirme** ou **rejette** (commentaire obligatoire au rejet). Un paiement rejeté ou en attente **n'est jamais compté**. Un paiement qui ferait dépasser le montant dû ne peut pas être confirmé.
* **Statuts** : commande `PENDING_PAYMENT` → `VALIDATED` automatiquement quand les paiements **confirmés** atteignent le **seuil minimum** (*minimum par pack × quantités*) ; `CANCELLED` sur annulation. Situation financière calculée : `UNPAID` / `PARTIALLY_PAID` / `PAID`.
* **Annulation** : motif obligatoire ; un président ne peut pas annuler une commande qui a des paiements confirmés (le national, si).
* **Tarifs** : le prix et le seuil sont **figés sur chaque ligne de commande** → modifier les tarifs ne change pas les commandes existantes.
* **Récapitulatifs fournisseur** : uniquement les commandes **validées**, regroupées par type / couleur / taille ; global (national) ou par ville ; affichage, **Excel**, **PDF**, **copie texte**, date de génération.
* **Historique** : chaque création / modification / annulation / paiement / décision / tarif / ville / compte / paramètre est journalisé (utilisateur, date, ancienne et nouvelle valeur, motif) – visible dans le détail de chaque commande et dans *Super-admin → Journaux*.
* **Ouverture / fermeture** : commandes fermées manuellement ou après la date limite → le formulaire public et les commandes des présidents sont bloqués.
* **Anti-abus** : champ piège anti-robots, limitation de débit (commandes par IP, connexions, demandes d'inscription), validation Zod côté client **et** serveur.

---

## 10. Routes de l'application

| Zone | Routes |
|---|---|
| Public | `/commander` · `/confirmation` · `/inscription` · `/login` · `/activer?token=…` |
| Président | `/president/dashboard` · `/commandes` · `/commandes/nouvelle` · `/commandes/[id]` · `/paiements` · `/rapports` · `/profil` |
| Responsable national | `/admin/dashboard` · `/commandes` · `/commandes/[id]` · `/paiements` · `/villes` · `/utilisateurs` · `/demandes` · `/rapports` · `/parametres` |
| Administrateur technique | `/super-admin/…` : mêmes écrans que le national **+** `/configuration` · `/journaux` · `/emails` (et gestion de **tous** les comptes) |
| API | `/api/reports/excel` · `/api/reports/pdf` (`?kind=recap|payments&cityId=…`) · `/api/cron/emails` |

---

## 11. Sécurité

* Routes protégées à **trois niveaux** : middleware (jeton signé) → layouts (compte actif + rôle relus en base) → chaque Server Action / route API (`requireUserAction`).
* **Isolation par ville** appliquée dans le code serveur pour les pages, actions et exports : un président reçoit une erreur / 404 pour toute ressource d'une autre ville, même avec un identifiant deviné.
* Validation des paiements réservée à `SUPER_ADMIN` et `NATIONAL_MANAGER` (contrôlée côté serveur, pas seulement masquée dans l'interface).
* Mots de passe hashés (bcrypt) ; jetons d'invitation stockés **hashés** (SHA-256), à usage unique, valables 7 jours.
* Cookies `httpOnly`, `sameSite=lax`, `secure` en production ; en-têtes de sécurité (`X-Frame-Options`, `nosniff`, `Referrer-Policy`…).
* RLS activée sur toutes les tables (API REST Supabase fermée) ; secrets uniquement en variables d'environnement.
* Données personnelles (nom, téléphone, e-mail) limitées aux personnes autorisées. Prévoyez de **supprimer ou anonymiser** les données à la fin du projet, conformément à la loi 09-08 (CNDP, Maroc) – vous pouvez le faire depuis Supabase (*Table Editor*) ou avec `npx prisma studio`.

---

## 12. Recette – tests de validation

Reprenez le tableau du §17 du cahier des charges :

| Test | À faire | Attendu |
|---|---|---|
| Commande publique | `/commander`, 1 ville + 2 packs | Page de confirmation + n° `VRD-xxxxx` |
| Plusieurs packs | Ajouter 3 lignes | 3 lignes en base / dans le détail |
| Commande par président | Connecté président → *Nouvelle commande* | Ville = celle du compte, origine « Président » |
| Commande sans paiement | Regarder le récapitulatif | Non comptée |
| Paiement déclaré | Président → détail commande → *Enregistrer un paiement* | Statut « En attente de validation » |
| Validation par le président | Chercher un bouton Confirmer côté président | Aucun ; l'appel direct à l'action est refusé |
| Validation nationale | National → *Paiements* → Confirmer | « Confirmé » ; la commande passe à « Validée » si le seuil est atteint |
| Paiement rejeté | Rejeter avec motif | Exclu des sommes reçues, motif visible du président |
| Modification de commande | Modifier un article | Entrée dans *Historique* (avant/après) |
| Annulation | Annuler avec motif | Exclue du récapitulatif |
| Accès à une autre ville | Président A ouvre l'URL d'une commande de la ville B | 404 |
| Récapitulatifs | *Rapports* (global et ville) | Quantités conformes, données de la ville seulement pour le président |
| Exports | Boutons Excel / PDF | Fichiers lisibles |
| SMTP | Créer un président | E-mail reçu ; ligne « SENT » dans *E-mails* |
| Fermeture des commandes | *Paramètres* → Fermées | Formulaire public bloqué |
| Création d'un président | Directement + via demande | Invitation reçue, compte activable |
| Super Admin | Accès `/super-admin/*` | Accès global et technique |

---

## 13. Sauvegardes et évolutions de la base

**Sauvegardes** (exigence §12) :
* Plan Supabase **Pro** : sauvegardes quotidiennes automatiques (recommandé pendant l'opération).
* Plan **gratuit** : pas de sauvegarde automatique restaurable → faites un export régulier (ex. chaque semaine et avant l'ouverture/fermeture) :
  ```bash
  pg_dump "<DIRECT_URL>" --no-owner -F c -f verdea-$(date +%F).dump
  ```
* ⚠️ Un projet Supabase gratuit est **mis en pause après ~1 semaine d'inactivité** : vérifiez qu'il est actif avant l'ouverture des commandes.

**Modifier le schéma plus tard** : modifiez `prisma/schema.prisma`, puis `npx prisma db push` (simple, adapté à ce projet).
Pour un historique de migrations versionné : en local avec une base PostgreSQL de développement, `npx prisma migrate dev --name <nom>`, committez le dossier `prisma/migrations`, puis `npx prisma migrate deploy` contre Supabase.

---

## 14. Dépannage

| Symptôme | Cause / solution |
|---|---|
| `P1001: Can't reach database server` | Utilisez le **Session pooler** pour `DIRECT_URL` (IPv4) ; vérifiez le mot de passe (caractères spéciaux à encoder : `@` → `%40`). |
| `prepared statement "s0" already exists` | `DATABASE_URL` sans `?pgbouncer=true`. |
| `Can't reach … :5432` depuis Vercel | `DATABASE_URL` doit utiliser le pooler **6543**. |
| Build Vercel : `Environment variable not found: DIRECT_URL` | Ajoutez `DIRECT_URL` dans Vercel (même si seule `DATABASE_URL` sert à l'exécution). |
| Connexion impossible / redirection en boucle | `AUTH_SECRET` absent ou < 16 caractères. |
| Liens des e-mails pointant vers `localhost` | Corrigez `APP_URL` dans Vercel puis redéployez. |
| E-mails « FAILED – SMTP non configuré » | Variables `SMTP_*` manquantes ; *Super-admin → E-mails → Relancer* après correction. |
| Erreur d'authentification SMTP (Gmail) | Utilisez un **mot de passe d'application**, pas le mot de passe du compte. |
| `Unauthorized` sur `/api/cron/emails` | Appel manuel sans l'en-tête `Authorization: Bearer <CRON_SECRET>` (normal). |
| Mot de passe oublié | National/SUPER_ADMIN → *Utilisateurs → Renvoyer le lien*. |

---

## 15. Structure du projet

```
prisma/
  schema.prisma        Modèle de données (13 tables + enums)
  seed.ts              Compte SUPER_ADMIN + catalogue d'exemple (idempotent)
  rls.sql              Activation de la RLS (à exécuter dans Supabase)
src/
  middleware.ts        Barrière d'accès par rôle
  lib/
    auth.ts session.ts token.ts   Authentification, rôles, isolation par ville
    orders.ts finance.ts          Création / modification / annulation, calcul des montants et statuts
    reports.ts stats.ts           Récapitulatifs (Excel, PDF), statistiques
    email.ts notify.ts            SMTP, file d'attente, quota, modèles d'e-mails
    audit.ts settings.ts ratelimit.ts validators.ts utils.ts
  actions/             Server Actions : auth, orders, payments, admin
  components/          Formulaires, tableaux, tableau de bord, détail de commande…
  app/                 Pages (public, president, admin, super-admin) et API
vercel.json            Tâche planifiée (Cron)
```

### Commandes utiles
```bash
npm run dev          # développement
npm run build        # génère Prisma + build de production
npm run typecheck    # vérification TypeScript
npm run db:push      # synchroniser le schéma avec la base
npm run db:seed      # données initiales
npm run db:studio    # interface graphique de la base
```

---

## 16. Design, logo et visuels

* **Page d'accueil visiteur** (`/`) : héro avec collage des kits, boutons **Commander mon pack**, **Connexion** et **Créer un compte**, présentation du pack, étapes, galerie, espace présidents. L'état des commandes (ouvertes / fermées + date limite) y est affiché en direct.
* **Identité** : palette issue du logo JEEAM (rouge, turquoise) et de la campagne CEVAA (vert, bleu). Les couleurs sont définies dans `tailwind.config.ts` (`jeeam`, `lagoon`, `ink`, `cream`, `brand`) et les styles communs (boutons, cartes, tableaux, animations) dans `src/app/globals.css`.
* **Fichiers visuels** (à remplacer librement en gardant les mêmes noms) :
  * `public/logo.png` – logo JEEAM (fond transparent)
  * `public/kits/carnet.png`, `tshirt.png`, `stylo.png`, `sac.png` – visuels des kits
  * `src/app/icon.png` et `apple-icon.png` – icône d'onglet / écran d'accueil mobile
  Pour une meilleure netteté sur grands écrans, fournissez des images de plus haute résolution (≥ 900 px de large).
* **Espace connecté** : menu latéral sur ordinateur, barre de navigation défilante sur mobile, page active mise en évidence.
* **Formulaires** : `ActionForm` n'accepte que des éléments JSX (pas de fonction en `children`, incompatible avec les composants serveur). Les formulaires qui doivent relire leur état (connexion, demande de compte) sont des composants clients dédiés dans `src/components/auth-forms.tsx`.
* Les animations respectent `prefers-reduced-motion` (désactivées si l'utilisateur le demande).
