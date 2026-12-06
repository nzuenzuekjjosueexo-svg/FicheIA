# Templates d'email Supabase — FicheIA (français)

Ce dossier contient les 4 templates HTML à coller dans le dashboard Supabase
pour que tes emails d'authentification soient en français et stylés FicheIA.

## Comment les installer (5 minutes)

1. Ouvre ton projet sur [https://supabase.com](https://supabase.com).
2. Clique sur **Authentication** dans le menu de gauche.
3. Sous-onglet **Email Templates** (ou **URL Configuration → Email Templates**
   selon la version du dashboard).
4. Pour chaque template ci-dessous :
   - Sélectionne le template dans la liste.
   - **Subject** : copie/colle la valeur indiquée.
   - **Message body (HTML)** : copie/colle le HTML correspondant.
   - Clique **Save**.
5. Termine en cliquant **Save** sur chaque template.

> ✅ Les templates fonctionnent **autant en dev qu'en prod** : pas besoin de
> les refaire après le déploiement Vercel.

## Templates disponibles

| Template Supabase   | Fichier dans ce dossier         | Quand est-il envoyé ? |
|---------------------|---------------------------------|------------------------|
| **Confirm signup**  | `confirm-signup.html`           | À l'inscription si "Confirm email" est activé dans Auth → Settings |
| **Magic Link**      | `magic-link.html` *(déjà fait)* | Connexion par OTP / lien magique |
| **Reset Password**  | `reset-password.html`           | Quand l'user clique "Mot de passe oublié ?" |
| **Invite user**     | `invite.html`                   | Quand l'admin invite quelqu'un (rarement utilisé) |

## Variables Supabase utilisées

Dans les templates HTML, ces variables sont remplacées par Supabase au moment
de l'envoi :

| Variable                  | Contenu                                                    |
|---------------------------|------------------------------------------------------------|
| `{{ .ConfirmationURL }}`  | Lien magique cliquable (déjà signé)                        |
| `{{ .Token }}`            | Code à 6 chiffres (OTP) à saisir manuellement              |
| `{{ .SiteURL }}`          | URL de base configurée dans **URL Configuration**          |
| `{{ .Email }}`            | Email du destinataire                                      |

## Notes

- Tu n'as pas besoin d'inclure d'image hébergée : le logo FicheIA est un
  **gradient + texte CSS** directement embedded (pas de dépendance externe).
- Les templates marchent bien sur Gmail, Apple Mail, Outlook (le HTML est
  volontairement minimaliste, avec des styles inline).
- Si tu veux changer un texte (ex: "Bienvenue"), édite directement le HTML
  dans le dashboard Supabase et clique Save.
- Sentry / Resend / Plausible : voir `../../DEPLOY.md` pour le reste.

---

## Checklist manuelle Supabase (à cocher une fois)

1. **Authentication → URL Configuration**
   - **Site URL** : `http://localhost:3000` en local, `https://ton-domaine.com` en production.
   - **Redirect URLs** : ajoute au minimum `http://localhost:3000/**`, `https://ton-domaine.com/**`, et si besoin `https://*.vercel.app/**` pour les previews Vercel.
2. **Authentication → Email Templates → Magic Link**
   - Sujet + corps : copie depuis `magic-link.html` dans ce dossier.
   - Vérifie que le HTML contient bien **`{{ .Token }}`** (code à 6 chiffres). Sans cette variable, l’email ne montrera qu’un lien — alors que l’app affiche « code ».
3. **Authentication → Providers → Email** (libellés variables selon le dashboard) : laisse l’email activé ; si une option du type **« Secure email change »** ou confirmations est activée, aligne le message utilisateur (inscription mot de passe = email **Confirm signup**, pas le template Magic Link).
4. **Lien magique vs OTP** : l’app utilise `signInWithOtp` + `verifyOtp` côté client. Le **lien** « Se connecter en un clic » repose sur le flux PKCE : il marche surtout si l’utilisateur ouvre le mail **sur le même appareil / navigateur** que celui où il a demandé le code ; sinon il doit saisir le **code** `{{ .Token }}`.

## Configuration recommandée dans Authentication → Settings

- **Site URL** : `http://localhost:3000` en dev, `https://ton-domaine.com` en prod.
- **Additional redirect URLs** : ajoute les deux + `https://*.vercel.app` si tu
  veux que les previews Vercel fonctionnent.
- **Enable email confirmations** : si tu veux que chaque inscription doive
  être confirmée avant de pouvoir se connecter, active cette option. **Confirm
  signup** sera alors envoyé. Sinon, les users peuvent se connecter direct.
