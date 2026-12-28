# Mise en place de la synchronisation et du mode maintenance

Projet Supabase : `kusvezfhaioqvnevjfrw`.

## 1. Créer les tables

Dans Supabase > SQL Editor > New query, copier et exécuter le contenu du fichier `supabase/schema-synchronisation-maintenance.sql`.

## 2. Activer les comptes e-mail

Dans Supabase > Authentication > Providers > Email, activer Email. Pour simplifier les premiers tests, tu peux désactiver temporairement la confirmation d'adresse e-mail dans Authentication > Settings. Les utilisateurs doivent ensuite créer un compte dans les paramètres de l'application et utiliser le même compte sur chaque appareil.

## 3. Déployer la fonction maintenance

Dans Supabase > Edge Functions, créer une fonction nommée exactement `maintenance` avec le code de `supabase/functions/maintenance/index.ts`. Déployer la fonction avec la vérification JWT désactivée, comme l'endpoint IA actuel.

Dans Edge Functions > Secrets, vérifier/ajouter :
- `SUPABASE_URL` : URL du projet (normalement fournie automatiquement).
- `SUPABASE_SERVICE_ROLE_KEY` : clé service_role du projet, à garder secrète.
- `ORIGIN` : `https://wyxx775.github.io`.

Ne jamais mettre la clé service_role dans le code de l'application ni la communiquer.

## 4. Configurer le mot de passe administrateur

Après déploiement, connecte-toi à un compte dans l'application puis ouvre Paramètres. Le bloc « Mode maintenance » n'est visible que lorsque tu es connecté. À la première configuration, choisis directement un mot de passe administrateur (aucune clé initiale, aucune longueur minimale). Les actions d'administration vérifient également la session Supabase.

Pour activer la maintenance, saisir le mot de passe administrateur et cliquer sur « Activer / désactiver ». Les visiteurs voient alors l'écran de maintenance. Pour administrer la maintenance ou passer cet écran, connecte-toi avec ton compte puis utilise le mot de passe administrateur.

## 5. Synchroniser les discussions

Créer un compte dans Discussion > Paramètres > Compte et synchronisation. Se connecter avec ce même compte sur le téléphone et l'ordinateur. À la première connexion, les discussions déjà présentes sur chaque appareil sont importées et fusionnées dans le compte. Ne pas effacer les données du navigateur avant cette première synchronisation.
