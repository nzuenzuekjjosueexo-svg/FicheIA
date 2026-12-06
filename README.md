# FicheIA — V2.2

> Transforme n'importe quel cours (PDF, photo, slides) en **fiche de révision + flashcards + quiz** en 30 secondes grâce à Claude.

App web Next.js prête à l'emploi pour démarrer un micro-SaaS étudiant.

> 🚀 **Tu veux déployer ?** → tout est expliqué pas-à-pas dans
> [`DEPLOY.md`](./DEPLOY.md).

---

## Ce qui est codé

### Côté utilisateur
- Landing page moderne avec animations au scroll
- **Authentification** Supabase complète : email + mot de passe, Google OAuth, magic link
- **Navbar à onglets** : Accueil, Rédaction, Génération PDF, Tarifs, Paramètres (responsive, burger mobile)
- Page `/generate` : upload (drag & drop) → Claude → Fiche / Flashcards / Quiz (+ onglet Réussir pour collège/lycée)
- Page `/redaction` : éditeur Markdown manuel + flashcards perso, sauvegarde Supabase
- Page `/tarifs` : 3 plans (Gratuit / Étudiant 4,99 € / Premium 9,99 €) avec checkout Stripe
- Page `/parametres` : profil, thème, préférences, suppression de compte
- **6 thèmes** au choix : Clair, Sombre, Violet, Océanique, Forêt, Coucher de soleil
- **Avatars** Google + initiales en fallback, badges Premium/Étudiant/Admin
- Quota gratuit 3 fiches/mois — affiché en direct dans la navbar
- Modèle Claude **automatiquement choisi** selon le plan (Haiku / Sonnet / Opus)
- **Préférence de modèle Premium** : les Premium peuvent forcer leur modèle préféré (sauvegardé sur le compte)
- **Export Anki / Quizlet** : télécharge tes flashcards en TSV ou CSV
- **Suppression de compte propre** : annule automatiquement l'abonnement Stripe
- **Bandeau cookies RGPD** + page `/legal/cookies` pour gérer son consentement
- **Open Graph dynamique** : belle preview quand on partage le lien
- Animations subtiles (framer-motion) respectant `prefers-reduced-motion`

### Collège & lycée (11-18 ans)

- Niveau **Collège** ou **Lycée** sur `/generate` et dans **Paramètres → Profil étudiant** (classe optionnelle : 6e → Terminale).
- Types d'épreuve dédiés : **Brevet**, **Bac**, **Contrôle/DS**, **Oral de français**, en plus des modes supérieur (partiel, annales…).
- Génération enrichie pour ces niveaux : onglet **Réussir** (conseils méthodo, bien-être avant examen, outils numériques) + ton encourageant au quiz.

### Mode invité (sans compte)

- **Pages accessibles** : `/generate`, `/redaction`, `/historique`, `/dossiers`, `/tarifs`, landing.
- **Génération** : `POST /api/generate` et `POST /api/generate/outline` via `resolveGenerateAuth` — quota **3 fiches / mois / IP** (même compteur pour plan + fiche complète).
- **Brouillon local** : `sessionStorage` (`ficheia:guest-draft`, `ficheia:guest-redaction`) pour reprendre dans l’onglet courant ; perdu si l’onglet est fermé.
- **Non disponible sans login** : historique persisté, dossiers UE, partage, sauvegarde rédaction (`/api/manual-fiches/save`), Stripe, paramètres (`/parametres` → redirect login).
- **APIs protégées (401)** : partage, dossiers, checkout Stripe, suppression compte, etc. — voir `requireUser` dans `lib/fiche/auth-api.ts`.

### Côté admin
- Dashboard caché `/admin` avec 6 KPI, MRR, courbe d'inscriptions, derniers inscrits
- Temps réel via Supabase Realtime (Stripe → plan utilisateur mis à jour live)

## Stack utilisée

- **Next.js 16** (App Router, Turbopack) + **React 19**
- **TypeScript strict** + **Tailwind CSS v4**
- **Anthropic SDK** (Haiku / Sonnet / Opus selon plan)
- **Supabase** (Auth + Postgres + Realtime + RLS)
- **Stripe** (Checkout + Webhooks + Customer Portal)
- **framer-motion** pour les animations
- **react-dropzone** pour l'upload, **lucide-react** pour les icônes

---

## Démarrer en local

### 1. Clé API Anthropic

1. Crée un compte sur https://console.anthropic.com/
2. Ajoute 5 ou 10 $ de crédit (suffisant pour des centaines de fiches)
3. **Settings → API Keys** → crée une clé (commence par `sk-ant-…`)

### 2. Projet Supabase

1. Va sur https://supabase.com → crée un nouveau projet (région Europe)
2. **Settings → API**, copie :
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public** key (`eyJ…`)
   - **service_role** key (cf. section sécurité ci-dessous)
3. Active Google OAuth si voulu (voir section dédiée plus bas). Pour la **connexion par email** (code à 6 chiffres + lien magique) : dans **Authentication → URL Configuration**, règle la **Site URL** et ajoute des **Redirect URLs** (`http://localhost:3000/**`, `https://ton-domaine.com/**`, etc.) ; dans **Authentication → Email Templates → Magic Link**, le corps HTML doit inclure `{{ .Token }}` (voir `supabase/email-templates/magic-link.html` et le guide `supabase/email-templates/README.md`). Un rappel utilisateur est aussi sur `/login` (section repliable).
4. **SQL Editor → New query** → copie/colle le contenu de :
   - `supabase/migrations/001_initial_schema.sql` (tables `profiles`, `generations`, `app_config`, `admin_stats`)
   - `supabase/migrations/002_manual_fiches.sql` (table `manual_fiches` pour la page Rédaction)

### 3. Stripe (paiements)

1. Crée un compte sur https://dashboard.stripe.com (mode **test** suffit pour le dev)
2. **Developers → API keys** : copie la **Secret key** et la **Publishable key** (mode test)
3. **Products → Create product** :
   - Produit 1 : `FicheIA Étudiant`, prix **4,99 €** récurrent mensuel → note le `price_id`
   - Produit 2 : `FicheIA Premium`, prix **9,99 €** récurrent mensuel → note le `price_id`
4. **Settings → Customer Portal** : clique **Activate** (sinon `/api/stripe/portal` plantera)
5. **Webhook** :
   - **En prod** : Developers → Webhooks → Add endpoint
     - URL : `https://ton-domaine.com/api/stripe/webhook`
     - Events à cocher : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
     - Copie le **Signing secret** (`whsec_…`)
   - **En local** : installe Stripe CLI puis dans un terminal séparé :
     ```bash
     stripe listen --forward-to localhost:3000/api/stripe/webhook
     ```
     Copie le `whsec_…` affiché.

### 4. Fichier `.env.local`

Copie `.env.example` et remplis :

```
# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...

# Stripe
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PRICE_STUDENT=price_...
NEXT_PUBLIC_STRIPE_PRICE_PREMIUM=price_...

# Admin
ADMIN_EMAIL=ton.email@example.com
NEXT_PUBLIC_ADMIN_EMAIL=ton.email@example.com
```

### 5. Lancer

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

> Si Stripe webhook : lance aussi `stripe listen` en parallèle.

---

## ⚠️ Service Role Key Supabase

La **Service Role Key** (`SUPABASE_SERVICE_ROLE_KEY`) contourne TOUTES les Row Level Security policies. Elle est utilisée côté serveur uniquement par :
- `/api/stripe/webhook` (pour mettre à jour `profiles.plan` au nom d'un user qui n'est pas connecté à ce moment-là)
- `/api/account/delete` (pour supprimer un user via `auth.admin.deleteUser`)

**Règles strictes** :
- 🚫 **NE JAMAIS** la mettre dans une variable `NEXT_PUBLIC_…` (elle finirait dans le JS du navigateur)
- 🚫 **NE JAMAIS** la committer sur GitHub (le `.gitignore` exclut déjà `.env.local`, vérifie quand même)
- ✅ La récupérer dans Supabase → **Settings → API → service_role**

Si tu déploies sur Vercel, ajoute-la dans **Project Settings → Environment Variables** sans cocher "expose to browser".

---

## Modèles Claude — choix automatique par plan

`app/api/generate/route.ts` choisit le modèle Claude en fonction du plan du user connecté :

| Plan      | Modèle                          | Vitesse / qualité      |
|-----------|---------------------------------|------------------------|
| `free`    | `claude-haiku-4-5-20251001`     | ⚡ Très rapide, économique |
| `student` | `claude-sonnet-4-5-20250929`    | ⚖️ Équilibré (défaut)     |
| `premium` | `claude-opus-4-1-20250805`      | 🏆 Qualité maximale       |

**Override** : si la variable d'env `ANTHROPIC_MODEL` est définie, elle remplace le choix automatique (utile pour debug). Laisse-la commentée en prod.

Le modèle effectivement utilisé est renvoyé dans la réponse JSON (`model_used`, `model_label`) et affiché discrètement sous la fiche.

---

## Thèmes visuels

6 thèmes sont fournis dans `app/globals.css` :
- `clair`, `sombre`, `violet`, `oceanic`, `forest`, `sunset`

Ils sont sélectionnables dans **Paramètres → Thème**. Le choix est stocké dans `localStorage` (clé `ficheia:theme`) et appliqué via l'attribut `data-theme="…"` sur `<html>`.

### Ajouter un nouveau thème

1. Dans `app/globals.css`, ajoute un nouveau bloc `[data-theme="monnom"] { … }` en copiant les variables d'un thème existant et en changeant les couleurs.
2. Dans `app/components/ThemeProvider.tsx`, ajoute une entrée dans le tableau `THEMES` (id + label + 3 couleurs d'aperçu).
3. C'est tout — le sélecteur de la page Paramètres et tout le reste de l'app prennent en compte le nouveau thème automatiquement.

### Variables disponibles

`--c-bg`, `--c-bg-subtle`, `--c-surface`, `--c-surface-2`, `--c-text`, `--c-text-muted`, `--c-text-soft`, `--c-border`, `--c-border-strong`, `--c-primary`, `--c-primary-hover`, `--c-primary-soft`, `--c-primary-from`, `--c-primary-to`, `--c-accent`, `--c-hero-bg`, `--c-blob-1`, `--c-blob-2`, `--c-premium-from`, `--c-premium-to`.

---

## Dashboard admin caché

Une page `/admin` (invisible dans la navbar pour le grand public) te montre en temps réel : utilisateurs total, inscrits ce mois, payants, MRR, taux de conversion, fiches générées, graphique d'inscriptions, 20 derniers inscrits.

### Activation

1. Exécute la migration `001_initial_schema.sql` (créé l'admin_stats et les RLS).
2. Dans `.env.local`, mets `ADMIN_EMAIL` et `NEXT_PUBLIC_ADMIN_EMAIL` à TON email.
3. Dans Supabase → SQL Editor :
   ```sql
   update public.app_config set value = 'ton.email@example.com' where key = 'admin_email';
   ```
4. Redémarre le serveur, connecte-toi avec cet email, ouvre `/admin`.

> Tout user qui n'est pas l'admin est silencieusement redirigé vers `/` — la page semble inexistante.

---

## Quota gratuit

Plan `free` : **3 fiches/mois** civil. Au-delà → erreur 402 + écran d'upgrade. Pour ajuster, modifie `FREE_MONTHLY_QUOTA` dans `app/api/generate/route.ts`.

---

## Tester chaque grande fonctionnalité

| Quoi                         | Étapes                                                                                       |
|------------------------------|----------------------------------------------------------------------------------------------|
| Connexion email/Google       | `/login` → choisis l'onglet, teste les 3 méthodes (email+pw, Google, magic link)             |
| Génération de fiche          | Login → `/generate` → drop un PDF/photo de cours → bouton "Générer"                          |
| Quota gratuit                | Génère 3 fiches puis tente une 4e en plan free → écran upgrade                               |
| Stripe checkout              | `/tarifs` → "S'abonner" → checkout en mode test (carte `4242 4242 4242 4242`)                |
| Stripe portal                | Après abonnement → `/parametres` → "Gérer mon abonnement"                                    |
| Webhook live                 | Avec `stripe listen` actif → après checkout, `profiles.plan` passe à `student`/`premium`     |
| Switch modèle Claude         | Passe un user en `premium` → génère → footer affiche "Généré avec Claude Opus"               |
| Rédaction manuelle           | `/redaction` → écris, ajoute des flashcards, "Sauvegarder" → réouvre la fiche via le picker  |
| Thèmes                       | `/parametres` → clique sur les 6 thèmes, vérifie qu'ils s'appliquent partout                 |
| Avatars / Premium badge      | UserMenu : badge doré Crown pour Premium, bordure violette pour Étudiant                     |
| Admin                        | Connecte-toi avec l'email admin → `/admin`                                                   |
| Suppression de compte        | `/parametres` → zone rouge → tape `SUPPRIMER` → compte supprimé                              |

---

## Structure du projet (V2)

```
ficheia/
├── app/
│   ├── layout.tsx                  → Navbar + ThemeProvider + PageTransition
│   ├── page.tsx                    → Landing (animations scroll)
│   ├── loading.tsx                 → Skeleton root
│   ├── globals.css                 → Tailwind + variables de thème
│   ├── components/
│   │   ├── Navbar.tsx              → Navbar à onglets (responsive)
│   │   ├── UserMenu.tsx            → Avatar + dropdown (Premium badge, etc.)
│   │   ├── ThemeProvider.tsx       → Thèmes (localStorage + CSS vars)
│   │   ├── PageTransition.tsx      → Fade-in entre pages
│   │   ├── MarkdownLite.tsx        → Mini-rendu Markdown (utilisé /generate + /redaction)
│   │   └── Skeleton.tsx            → Bloc shimmer pour loading.tsx
│   ├── login/page.tsx              → Connexion (3 méthodes)
│   ├── auth/{callback,signout}/    → Routes Auth Supabase
│   ├── generate/                   → Génération IA (+ loading.tsx)
│   ├── redaction/                  → Éditeur manuel Markdown + flashcards
│   ├── tarifs/                     → 3 plans + checkout Stripe
│   ├── parametres/                 → Profil, thème, préférences, danger
│   ├── admin/                      → Dashboard caché (KPI temps réel)
│   └── api/
│       ├── generate/route.ts       → Claude (choix de modèle par plan)
│       ├── manual-fiches/save/     → Sauvegarde Rédaction
│       ├── account/delete/         → Suppression de compte (service_role)
│       └── stripe/
│           ├── checkout/route.ts   → Crée la session Stripe Checkout
│           ├── portal/route.ts     → Customer Portal
│           └── webhook/route.ts    → Reçoit les événements Stripe → maj profiles.plan
├── lib/
│   ├── usePlan.ts                  → Hook React : { plan, isFree, isStudent, isPremium }
│   ├── supabase/{client,server,middleware,admin}.ts
│   └── stripe/{server,plans}.ts
├── supabase/migrations/
│   ├── 001_initial_schema.sql      → profiles, generations, app_config, admin_stats
│   └── 002_manual_fiches.sql       → manual_fiches (page Rédaction)
├── proxy.ts                        → Refresh session Next.js 16
└── .env.example / .env.local
```

---

## Anki / Quizlet — comment importer

Sur `/generate`, après une génération, va dans l'onglet **Flashcards** et clique
**"Exporter pour Anki (TSV)"**. Tu obtiens un fichier `.tsv` avec une ligne par
carte (recto / verso séparés par tabulation).

### Anki Desktop

1. Ouvre **Anki Desktop**.
2. **File → Import**.
3. Sélectionne le fichier `.tsv`.
4. **Field separator** : `Tab`.
5. Choisis ton **deck** de destination.
6. Clique **Import**. ✅

### Quizlet / Excel / Google Sheets

Clique plutôt sur **"Exporter en CSV"** : un fichier `.csv` standard avec
en-tête `Question, Réponse` que tu peux importer partout.

---

## V2.2 — services optionnels (peuvent rester désactivés)

| Service     | Variable d'env                  | Effet si vide     |
|-------------|---------------------------------|-------------------|
| Resend      | `RESEND_API_KEY`                | Welcome email loggé en mode stub (pas envoyé) |
| Plausible   | `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`  | Pas d'analytics (rien chargé côté client) |
| Sentry      | `NEXT_PUBLIC_SENTRY_DSN`        | Pas d'error tracking (no-op silencieux) |

L'app **fonctionne parfaitement** sans aucun de ces services. Tu peux les
activer plus tard sans toucher au code, juste en remplissant les variables
dans Vercel. Détails complets dans [`DEPLOY.md`](./DEPLOY.md).

---

## V3 — Fonctionnalités différenciantes (mai 2026)

| Fonction | Où |
|----------|-----|
| **Mode examen** (partiel, oral, QCM, dissertation, annales) | `/generate` avant l'analyse |
| **Pièges, grille correcteur, oral, veille 24h, mindmap** | Onglets après génération |
| **Professeur fantôme** (chat sur le cours) | Onglet Tuteur |
| **Modes pédagogiques** (storytelling, Feynman, bilingue…) | Barre d'outils fiche (abonnés) |
| **Quiz adaptatif + heatmap** | Onglet Quiz |
| **Partage privé** (lien 7 j) | Bouton Partager |
| **Dossiers UE + synthèse** | `/dossiers` (synthèse Premium) |
| **Profil filière & dates d'exam** | `/parametres` |
| **Parrainage** | `/parametres` |
| **Comparateur Haiku vs Opus** | Premium, onglet Fiche |

**Migration Supabase requise** : exécute aussi
`supabase/migrations/005_v3_features.sql` dans le SQL Editor (après 001–004).

---

## Limites connues

- **Notifications email** dans `/parametres` : le toggle est purement visuel pour l'instant.
- **Rate limit en mémoire** : fonctionne par instance Vercel. À migrer vers Upstash Redis ou KV Vercel pour avoir un compteur vraiment global quand tu auras des centaines d'users.
- **Welcome email** : si tu n'as pas configuré Resend, le webhook Supabase appelle bien la route mais on logue seulement (mode stub) — l'user est créé, le compte marche, mais il ne reçoit pas le mail de bienvenue.

---

## Astuce Cursor

Pour ajouter une nouvelle fonctionnalité, ouvre Cursor et écris en français :

> "Ajoute un bouton 'Exporter en PDF' sur /generate qui télécharge la fiche au format PDF"

Cursor + Claude font le boulot. Ton job : tester, ajuster, polir.

Bonne chance pour ton projet !
