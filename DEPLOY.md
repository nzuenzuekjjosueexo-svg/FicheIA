# 🚀 Déploiement FicheIA — Guide pas à pas

Ce document décrit **tout** ce qu'il y a à faire **demain** pour mettre
FicheIA en ligne. Suis-le dans l'ordre, ne saute pas d'étape.

> ⏱️ Temps total : **environ 1 h 30** (sans les comptes externes à créer).
> Si tu pars de zéro pour Stripe / Supabase / Resend / Plausible, prévois
> **3 h** pour faire le tour proprement.

---

## ✅ Avant de commencer : ta checklist en local

Lance ces deux commandes pour vérifier que tout va bien **avant** de toucher
à Vercel :

```bash
npm run build        # → doit terminer avec 0 erreur
npm audit            # → vérifie qu'il n'y a pas de vulnérabilité critique
```

Si `npm run build` plante, **arrête tout** et regarde l'erreur. Demande-moi
si besoin avant de continuer.

---

## 1. Pousser le code sur GitHub

### 1.1 Crée un nouveau repo sur GitHub

1. Va sur [https://github.com/new](https://github.com/new)
2. Nom du repo : `ficheia` (ou ce que tu veux)
3. **Visibilité : Private** (c'est important — il y a ta vie privée et tes
   commentaires dedans)
4. **Ne coche pas** "Initialize with README" (on a déjà tout)
5. Clique **Create repository**

### 1.2 Pousse depuis ton terminal local

Depuis le dossier `D:\Projet App\ficheia` :

```bash
git init
git add .
git commit -m "Initial commit — FicheIA v2.2 (prêt pour la prod)"
git branch -M main
git remote add origin https://github.com/<ton-username>/ficheia.git
git push -u origin main
```

> ⚠️ Vérifie avant de pusher : `.env.local` ne doit **JAMAIS** être dans
> le commit. Lance `git status` avant `git push` — tu ne dois voir que
> du code, pas de `.env.local`. Le `.gitignore` est déjà bon, mais
> double-check au cas où.

---

## 2. Importer sur Vercel

### 2.1 Crée le projet

1. Va sur [https://vercel.com/new](https://vercel.com/new) (compte gratuit
   suffisant pour démarrer).
2. Clique **Continue with GitHub**, autorise l'accès au repo `ficheia`.
3. Sélectionne `ficheia` dans la liste.
4. **Framework Preset** : `Next.js` (auto-détecté).
5. **Root Directory** : laisse vide (`.`).
6. **Build / Output settings** : ne touche à rien — la `vercel.json` gère
   déjà la région (`fra1` = Paris).
7. **Environment Variables** : **NE CLIQUE PAS ENCORE SUR DEPLOY**. Va
   directement dans la section 2.2 ci-dessous, c'est ici qu'il faut tout
   coller.

### 2.2 Variables d'environnement — toutes à coller dans Vercel

Dans le formulaire **Environment Variables**, ajoute UNE PAR UNE les
variables ci-dessous (Name + Value, puis "Add another"). Coche **les 3
environnements** (Production, Preview, Development) sauf indication
contraire.

#### 🌐 Site URL (à remplir après la création du domaine — provisoirement, tu peux mettre l'URL `*.vercel.app` que Vercel te donnera)

| Name                   | Value                                |
|------------------------|--------------------------------------|
| `NEXT_PUBLIC_SITE_URL` | `https://ton-app.vercel.app` (provisoire) |

> ⚠️ Après le premier déploiement, reviens ici et mets ton vrai domaine
> (ex: `https://ficheia.com`). Redéploie en cliquant "Redeploy" pour que
> les Open Graph et les emails utilisent la bonne URL.

#### 🤖 Anthropic

| Name                | Value                          |
|---------------------|--------------------------------|
| `ANTHROPIC_API_KEY` | `sk-ant-xxxxx` (la même qu'en local) |

#### 🗄️ Supabase

| Name                              | Value                                |
|-----------------------------------|--------------------------------------|
| `NEXT_PUBLIC_SUPABASE_URL`        | `https://xxxx.supabase.co`           |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | `eyJhbGciOi...` (anon public)        |
| `SUPABASE_SERVICE_ROLE_KEY`       | `eyJhbGciOi...` (service_role) ⚠️ secret ! |
| `SUPABASE_WEBHOOK_SECRET`         | Une longue chaîne aléatoire (ex: `openssl rand -hex 32`) |

#### 💳 Stripe

| Name                                  | Value                                  |
|---------------------------------------|----------------------------------------|
| `STRIPE_SECRET_KEY`                   | `sk_test_...` (ou `sk_live_...` si Stripe activé) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`  | `pk_test_...` ou `pk_live_...`         |
| `NEXT_PUBLIC_STRIPE_PRICE_STUDENT`    | `price_xxx` (le price ID Étudiant)     |
| `NEXT_PUBLIC_STRIPE_PRICE_PREMIUM`    | `price_xxx` (le price ID Premium)      |
| `STRIPE_WEBHOOK_SECRET`               | À remplir **après** étape 4 (webhook)  |

#### 👤 Admin

| Name                       | Value                          |
|----------------------------|--------------------------------|
| `ADMIN_EMAIL`              | `ton.email@example.com`        |
| `NEXT_PUBLIC_ADMIN_EMAIL`  | `ton.email@example.com`        |

#### 📧 Resend (welcome email — optionnel)

| Name                | Value                                       |
|---------------------|---------------------------------------------|
| `RESEND_API_KEY`    | `re_xxxxx` (vide = mode stub OK)            |
| `RESEND_FROM_EMAIL` | `FicheIA <hello@ton-domaine.com>` (ou laisse vide) |

> Si tu n'as pas encore créé de compte Resend, laisse `RESEND_API_KEY` vide.
> Le welcome email sera juste loggé dans Vercel (mode stub). Tu pourras
> activer Resend plus tard sans toucher au code.

#### 📊 Plausible (analytics — optionnel)

| Name                            | Value                  |
|---------------------------------|------------------------|
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`  | `ficheia.com` (vide = désactivé) |

#### 🐛 Sentry (error tracking — optionnel)

| Name                    | Value                                  |
|-------------------------|----------------------------------------|
| `NEXT_PUBLIC_SENTRY_DSN`| `https://xxxxx@oXXX.ingest.sentry.io/YYY` (vide = désactivé) |

### 2.3 Déploiement

Clique **Deploy** en bas du formulaire. Vercel compile l'app (≈ 2–3 min).
Tu vas obtenir une URL du type `https://ficheia-xxx.vercel.app`.

**Notes importantes** :
- Si le build échoue, regarde les logs Vercel (en haut à droite). Le plus
  probable : une variable env oubliée ou mal collée.
- À ce stade, l'app marche **partiellement** : connexion + génération, mais
  les paiements Stripe + welcome email + auth confirm ne sont pas encore
  câblés à la prod. On corrige ça dans les étapes suivantes.

---

## 3. Configurer Supabase pour la prod

### 3.1 Site URL + redirect URLs

Va sur [https://supabase.com](https://supabase.com) → ton projet :

1. **Authentication → URL Configuration**
2. **Site URL** : `https://ton-app.vercel.app` (ou ton domaine custom dès
   que tu l'as).
3. **Redirect URLs** (ajoute ces lignes une par une) :
   - `https://ton-app.vercel.app/**`
   - `https://*.vercel.app/**` (pour que les previews fonctionnent)
   - `http://localhost:3000/**` (pour continuer à tester en local)
4. Clique **Save**.

### 3.2 Exécute la migration 004

1. **SQL Editor → New query**
2. Copie/colle le contenu de `supabase/migrations/004_preferred_model.sql`
3. **Run**

### 3.3 Coller les templates d'email en français

(Si tu ne l'as pas encore fait en local.)

1. **Authentication → Email Templates**
2. Pour chaque template (Confirm signup, Magic Link, Reset Password,
   Invite user), copie/colle le HTML correspondant depuis
   `supabase/email-templates/*.html` et le sujet indiqué dans le commentaire
   en haut du fichier.
3. **Save** à chaque fois.

> ✅ Détails complets : `supabase/email-templates/README.md`.

### 3.4 (Optionnel) Activer la confirmation d'email à l'inscription

Si tu veux que chaque utilisateur doive cliquer un lien pour valider son
email :

1. **Authentication → Settings → User Signups**
2. Coche **Enable email confirmations**
3. Save

> ℹ️ Si tu laisses cette option OFF, les users peuvent se connecter dès
> l'inscription (plus simple pour le démarrage). Tu pourras toujours
> l'activer plus tard.

### 3.5 (Optionnel mais recommandé) Database Webhook pour le welcome email

1. **Database → Webhooks → Create a new hook**
2. Champs :
   - **Name** : `welcome-email`
   - **Schema** : `auth`
   - **Table** : `users`
   - **Events** : ☑ Insert (uniquement)
   - **Type** : HTTP Request
   - **HTTP method** : POST
   - **URL** : `https://ton-app.vercel.app/api/email/welcome`
   - **HTTP Headers** :
     - Key : `x-webhook-secret`
     - Value : la **même valeur** que `SUPABASE_WEBHOOK_SECRET` dans Vercel.
3. **Save**.

Pour tester : crée un nouveau compte sur ton app en prod, puis vérifie
dans Vercel → Logs que tu vois `[email/welcome] STUB (non envoyé) → ...`
(ou `Envoyé` si Resend est configuré).

---

## 4. Configurer le webhook Stripe en production

1. Va sur [https://dashboard.stripe.com](https://dashboard.stripe.com) →
   **Developers → Webhooks → Add endpoint**.
2. **Endpoint URL** : `https://ton-app.vercel.app/api/stripe/webhook`
3. **Description** : `FicheIA prod webhook`
4. **Events to send** : sélectionne ces 4 événements
   - ☑ `checkout.session.completed`
   - ☑ `customer.subscription.created`
   - ☑ `customer.subscription.updated`
   - ☑ `customer.subscription.deleted`
5. **Add endpoint**.
6. Sur la page du webhook, clique **Reveal** sous "Signing secret" et copie
   la valeur (`whsec_...`).
7. Retourne sur Vercel → Settings → Environment Variables → édite
   `STRIPE_WEBHOOK_SECRET` et colle la valeur.
8. **Redeploy** depuis Vercel (Deployments → menu "..." sur le dernier
   déploiement → Redeploy) pour que la variable soit prise en compte.

### 4.1 Activer le Customer Portal (Stripe)

Sinon, le bouton "Gérer mon abonnement" plante :

1. **Settings → Billing → Customer Portal**
2. Clique **Activate**.

---

## 5. Domaine personnalisé (optionnel mais recommandé)

Si tu as un domaine à toi (ex: `ficheia.com`) :

1. Vercel → ton projet → **Settings → Domains → Add**
2. Tape `ficheia.com` (et/ou `www.ficheia.com`)
3. Vercel te donne les enregistrements DNS à ajouter chez ton registrar
   (OVH, Gandi, etc.) — c'est généralement un CNAME ou un A record.
4. Une fois la propagation faite (15 min à 24 h), Vercel auto-génère le
   certificat HTTPS.
5. Retourne dans tes variables d'env Vercel et **mets à jour `NEXT_PUBLIC_SITE_URL`**
   avec ton vrai domaine (ex: `https://ficheia.com`). Redeploy.

### 5.1 Mettre à jour les services externes avec le nouveau domaine

- Supabase → Authentication → URL Configuration → ajoute `https://ficheia.com/**`
- Stripe → Webhooks → édite l'endpoint pour utiliser le nouveau domaine
- Plausible / Sentry / Resend → idem si pertinent

---

## 6. Comptes externes — quand t'inscrire à quoi

| Service     | Indispensable ? | Plan gratuit suffisant ? | URL                          |
|-------------|-----------------|--------------------------|------------------------------|
| GitHub      | ✅ Oui           | ✅                       | [github.com](https://github.com) |
| Vercel      | ✅ Oui           | ✅                       | [vercel.com](https://vercel.com) |
| Supabase    | ✅ Oui           | ✅ (500 MB DB)           | [supabase.com](https://supabase.com) |
| Stripe      | ✅ Oui           | ✅ (mode test)           | [stripe.com](https://stripe.com) |
| Anthropic   | ✅ Oui           | ⚠️ Paie à l'usage (5 $ suffisent) | [console.anthropic.com](https://console.anthropic.com) |
| Resend      | ⛔ Optionnel     | ✅ (3000 emails/mois)    | [resend.com](https://resend.com) |
| Plausible   | ⛔ Optionnel     | ⚠️ Payant (9 $/mois)     | [plausible.io](https://plausible.io) |
| Sentry      | ⛔ Optionnel     | ✅ (5000 events/mois)    | [sentry.io](https://sentry.io) |

> Tu peux **lancer l'app sans Resend / Plausible / Sentry** — l'app
> fonctionne, juste sans welcome email, sans analytics, sans error tracking.
> Tu activeras ça plus tard quand tu auras tes premiers users.

### 6.1 Pour activer Sentry plus tard

Suis les instructions dans `sentry.client.config.ts`, `sentry.server.config.ts`,
`sentry.edge.config.ts` :

1. `npm install @sentry/nextjs`
2. Décommente les blocs `Sentry.init(...)` dans les 3 fichiers
3. Décommente le bloc `withSentryConfig` dans `next.config.ts`
4. Ajoute `NEXT_PUBLIC_SENTRY_DSN` dans Vercel
5. Redeploy

### 6.2 Pour activer Resend plus tard

1. Inscris-toi sur [resend.com](https://resend.com)
2. **Domains → Add Domain** → valide ton domaine en ajoutant les DNS
   indiqués chez ton registrar (3 records DKIM + 1 SPF).
3. **API Keys → Create API Key** → copie la valeur.
4. Dans Vercel → Environment Variables :
   - `RESEND_API_KEY` = la clé
   - `RESEND_FROM_EMAIL` = `FicheIA <hello@ton-domaine.com>`
5. Redeploy. Le welcome email partira automatiquement à chaque inscription.

---

## 7. Vérifications post-déploiement (15 min)

À faire sur ton app en prod **après le premier déploiement** :

- [ ] La page d'accueil charge sans erreur sur mobile et desktop
- [ ] `/login` → tu reçois un code OTP par email
- [ ] Connexion Google fonctionne (si configurée dans Supabase)
- [ ] `/generate` → upload + génération d'une fiche test (utilise un PDF court)
- [ ] La fiche s'enregistre dans `generations` (vérifie sur Supabase)
- [ ] Export TSV des flashcards télécharge un fichier
- [ ] `/tarifs` → checkout Stripe en mode test (`4242 4242 4242 4242`)
- [ ] Après checkout, `profiles.plan` devient `student` ou `premium`
- [ ] `/parametres` → bouton "Gérer mon abonnement" ouvre Stripe Portal
- [ ] `/parametres` → suppression de compte → vérifie sur Stripe que
      l'abonnement est annulé + le customer effacé
- [ ] `/admin` accessible avec ton email admin, refuse les autres
- [ ] Bandeau cookies apparaît à la première visite
- [ ] Partage du lien sur WhatsApp → preview Open Graph s'affiche
      (test : [https://www.opengraph.xyz/](https://www.opengraph.xyz/))

---

## 8. SI ÇA PLANTE — où regarder

- **Build qui échoue sur Vercel** : Deployments → clique sur le déploiement →
  Build Logs. La plupart du temps c'est une env var manquante.
- **API qui renvoie 500 en prod** : Vercel → Functions → Logs. Tu verras
  `console.error(...)` côté serveur.
- **Webhook Stripe qui ne déclenche rien** : Stripe Dashboard → Developers →
  Webhooks → ton endpoint → "Recent deliveries". Si 401 → ton
  `STRIPE_WEBHOOK_SECRET` est mauvais. Si 500 → regarde Vercel Logs.
- **Email Supabase pas reçu** : vérifie tes spams. Si rien, le rate limit
  Supabase peut être actif (max 4 emails/heure sur le plan gratuit) —
  attends 1 h ou upgrade Supabase.

---

## 9. Premiers users : tu fais quoi ?

Une fois en prod et tout marche :

1. **Promotion modeste** : partage à 5–10 amis pour avoir un retour avant
   de blaster sur les réseaux. Les premiers users vont trouver les bugs
   et te dire ce qui manque.
2. **Stripe en mode live** : quand tu es sûr de ton coup, switche
   Stripe de "Test mode" à "Live mode" (toggle en haut à gauche du
   dashboard Stripe). Régénère les clés et price IDs et mets-les
   dans Vercel.
3. **Monitoring** : vérifie Vercel Logs et Supabase Logs régulièrement
   les 2 premières semaines.
4. **Backup** : Supabase fait des backups auto sur le plan gratuit (7
   jours). Pour plus, upgrade au plan Pro.

---

## 10. Pour plus tard (V2.3+)

Idées dans le carton, pour quand tu auras du temps :

- Migrer le rate limiter en mémoire vers **Upstash Redis** (KV global)
- Ajouter un mode "exam" qui re-pose les questions ratées
- Synchronisation entre plusieurs appareils (déjà presque ok via Supabase)
- App mobile React Native via Expo
- Refonte du dashboard admin avec plus de graphiques

Bon déploiement, ne stresse pas — t'as déjà fait le plus dur (le code).
À demain. 💪
