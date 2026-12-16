# ECO KIT de la JEEAM – Gestion des commandes (CEVAA 2026/2027)

Application web (monolithe modulaire) pour centraliser les commandes de packs ECO KIT, suivre et valider les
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
   * **Name** : `eco-kit`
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
   git init && git add . && git commit -m "ECO KIT initial"
   git branch -M main
   git remote add origin https://github.com/<vous>/eco-kit.git
   git push -u origin main
   ```
2. Sur https://vercel.com → **Add New… → Project** → importez le dépôt. Framework détecté : **Next.js** (laissez les commandes par défaut ; `npm run build` exécute déjà `prisma generate`).
3. **Avant** de cliquer sur *Deploy*, ouvrez **Environment Variables** et ajoutez (cf. [§8](#8-référence-des-variables-denvironnement)) :
   `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `CRON_SECRET`, `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
   * `APP_URL` = l'URL finale (ex. `https://eco-kit-commandes.vercel.app`). Si vous ne la connaissez pas encore, mettez une valeur provisoire, déployez, puis corrigez-la et **redéployez** (*Deployments → ⋯ → Redeploy*).
   * Utilisez des secrets **différents** de ceux du développement pour `AUTH_SECRET` et `CRON_SECRET`.
4. Cliquez sur **Deploy**.
5. **Région des fonctions** : *Project Settings → Functions → Function Region* → choisissez la région **la plus proche de votre base Supabase** (ex. `fra1` Frankfurt) pour de meilleures performances.
6. **Nom de domaine** : *Project Settings → Domains* (le cahier des charges cite `eco-kit-commandes.vercel.app` : renommez le projet Vercel en `eco-kit-commandes` si le nom est libre).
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

**Produits (4)** : *Carnet + Stylo* (un seul produit, sans couleur ni taille, **obligatoire** dans toute commande), *Polo*, *T-shirt*, *Pull* (couleur + taille, facultatifs, quantité précise). Prix, caractère obligatoire et « couleur + taille » se règlent dans **Paramètres**.

**Parcours d'une commande**

| Étape | Qui | Statut |
|---|---|---|
| 1. Le jeune commande (ville, nom, **WhatsApp avec indicatif pays**, **e-mail**, produits) | Jeune | En attente de paiement |
| 2. Une fenêtre lui indique le **nom de son président** et le montant à régler : **100 MAD si son total dépasse 100 MAD, sinon le prix réel** (montant modifiable dans Paramètres) | Jeune → Président | |
| 3. Le président enregistre l'argent reçu puis **valide** la commande | Président | Validée par le président |
| 4. Le responsable national **valide définitivement** (ou **rejette avec un motif**) | National | Validée / Rejetée |
| 5. Le national marque la commande **livrée** (par commande ou par ville) | National | Livrée |

* Le jeune est prévenu **par e-mail** à chaque étape (enregistrement, validation, rejet **avec le motif** – rupture de stock, etc. –, livraison auprès de son président).
* Le **président** est notifié **dans la plateforme (cloche) et par e-mail** : nouvelle commande d'un de ses jeunes, validation, rejet + motif, livraison.
* Le **national** est notifié quand un président valide une commande.
* **Profil obligatoire** : un président sans numéro WhatsApp est redirigé vers son profil et ne peut rien gérer tant qu'il ne l'a pas renseigné.
* **Doublons** : alerte si, pour la même ville et le même numéro, une commande identique existe dans les 72 h (non bloquant).
* **Récapitulatifs fournisseur** : uniquement les commandes **validées ou livrées** (annulées, rejetées, en attente exclues).
* **Prix figés** sur chaque ligne : changer un tarif ne modifie pas les commandes existantes.
* **Historique complet** de chaque action (qui, quand, avant/après, motif).
* **Anti-abus** : champ piège, limitation de débit, validation côté client et serveur.

---

## 10. Routes de l'application

| Zone | Routes |
|---|---|
| Public | `/commander` · `/confirmation` · `/inscription` · `/login` · `/activer?token=…` |
| Président | `/president/dashboard` · `/commandes` · `/commandes/nouvelle` · `/commandes/[id]` · `/paiements` · `/notifications` · `/rapports` · `/profil` |
| Responsable national | `/admin/dashboard` · `/commandes` · `/commandes/[id]` · `/paiements` · `/notifications` · `/communication` · `/villes` · `/utilisateurs` · `/demandes` · `/rapports` · `/parametres` |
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

| Test | À faire | Attendu |
|---|---|---|
| Commande publique | `/commander` : ville, nom, WhatsApp (pays + numéro), e-mail, Carnet + Stylo + 1 polo | Fenêtre avec le **nom du président** et **100 MAD** (total > 100) ; e-mail reçu |
| Total ≤ 100 MAD | Commander uniquement un carnet + stylo à 100 MAD ou moins | La fenêtre affiche le prix réel |
| Produit obligatoire | Retirer le Carnet + Stylo | Refus : « obligatoire dans toute commande » |
| Alerte président | Connecté président | Notification (cloche + e-mail) pour la nouvelle commande |
| Profil obligatoire | Président sans WhatsApp | Redirigé vers *Profil*, actions refusées |
| Encaissement | Président → commande → *Enregistrer un paiement reçu* | Paiement « Encaissé » |
| Validation président | Bouton *Valider* | Statut « Validée par le président » ; le national est notifié |
| Validation nationale | National → commande → *Valider définitivement* | « Validée » ; e-mail au jeune + notification au président |
| Rejet | National → *Rejeter* (rupture de stock…) | Motif obligatoire ; e-mail au jeune avec le motif ; président notifié |
| Livraison | *Marquer comme livrée* (ou livraison groupée par ville) | « Livrée » ; e-mail au jeune |
| WhatsApp en un clic | Détail d'une commande → boutons verts | WhatsApp s'ouvre avec le message prêt |
| Relance | National → *Communication* → relance d'une ville | Président notifié (plateforme + e-mail) + lien WhatsApp |
| Message commun | *Communication* → message avec `{nom}` `{ville}` | Chaque président reçoit sa version personnalisée |
| Isolation | Président A ouvre une commande de la ville B | 404 |
| Récapitulatifs | *Rapports* | Seulement validées + livrées ; exports Excel / PDF OK |

---

## 13. Sauvegardes et évolutions de la base

**Sauvegardes** (exigence §12) :
* Plan Supabase **Pro** : sauvegardes quotidiennes automatiques (recommandé pendant l'opération).
* Plan **gratuit** : pas de sauvegarde automatique restaurable → faites un export régulier (ex. chaque semaine et avant l'ouverture/fermeture) :
  ```bash
  pg_dump "<DIRECT_URL>" --no-owner -F c -f eco-kit-$(date +%F).dump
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

---

## 17. Mettre à jour une installation existante (version précédente → ECO KIT)

Le schéma de base de données a changé (nouveaux statuts, notifications, produits). **Dans l'ordre**, depuis votre ordinateur avec le `.env` de production :

```bash
npm install
npx prisma db push          # ajoute les nouveaux champs/tables (aucune donnée supprimée)
npm run db:seed             # crée « Carnet + Stylo » et « Polo » + le montant de confirmation (100 MAD). N'écrase rien.
```

1. **RLS** : dans Supabase → SQL Editor, exécutez `ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;`
2. **Anciens paiements « en attente »** (ancien fonctionnement) : pour qu'ils comptent comme encaissés, exécutez dans le SQL Editor :
   `UPDATE payments SET status = 'CONFIRMED' WHERE status = 'PENDING';`
3. **Nom de l'expéditeur des e-mails** : *Paramètres → Nom de l'expéditeur* (remplacez l'ancien nom par « ECO KIT – JEEAM »).
4. **Produits** : *Paramètres → Produits et prix* : fixez les **vrais prix** de Carnet + Stylo, Polo, T-shirt, Pull. Désactivez « Pull / T-shirt » en doublon si besoin et vérifiez que seul « Carnet + Stylo » est coché **Obligatoire** et **sans** « Couleur + taille ».
5. Les anciennes commandes gardent leur numéro (`VRD-…`) ; les nouvelles sont numérotées `EK-00001`…
6. Redéployez sur Vercel (`git push`). Les sessions sont réinitialisées : chacun doit se reconnecter une fois.

---

## 18. WhatsApp et e-mails : ce qui est automatique et ce qui est en un clic

| | Solution | Coût |
|---|---|---|
| **E-mails automatiques** (jeune, président, national) | SMTP, historisés, avec reprise en cas d'échec | Gratuit dans le quota de votre fournisseur |
| **Notifications dans la plateforme** (cloche) | Intégrées | Gratuit |
| **WhatsApp en un clic** | Boutons verts : ouvrent **votre** WhatsApp (téléphone ou WhatsApp Web) avec le message **déjà rédigé et personnalisé** ; il reste à appuyer sur « Envoyer » | **Gratuit** |
| WhatsApp 100 % automatique (envoi sans clic) | Non inclus : l'API officielle WhatsApp Business est **payante** pour les messages envoyés à des personnes qui ne vous ont pas écrit d'abord, et les solutions gratuites non officielles (QR code) violent les conditions de WhatsApp (risque de bannissement du numéro) et ne tournent pas sur Vercel | — |

➡️ Il n'y a **rien à associer** : le responsable national reste connecté à son WhatsApp habituel. Comme le **jeune fournit aussi son e-mail**, il reçoit **automatiquement** tous ses messages par e-mail (confirmation, validation, rejet + motif, livraison).

**Quota d'e-mails** : chaque étape envoie des e-mails (jeune + présidents). Avec 500 e-mails/mois (valeur par défaut), le quota peut être atteint vite : augmentez-le dans *Super-admin → Configuration* et choisissez un fournisseur SMTP adapté (vérifiez ses limites actuelles).

**Si un jour vous voulez l'envoi WhatsApp automatique** : le code est organisé pour brancher l'API officielle (WhatsApp Cloud API) au même endroit que les e-mails (`src/lib/notify.ts`) ; cela demande un compte Meta Business vérifié et des modèles de messages approuvés.
