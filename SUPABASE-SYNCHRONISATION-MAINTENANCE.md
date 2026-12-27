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
- `MAINTENANCE_SETUP_KEY` : une clé initiale longue et aléatoire que tu choisis.
- `ORIGIN` : `https://wyxx775.github.io`.

Ne jamais mettre la clé service_role dans le code de l'application ni la communiquer.

## 4. Configurer le mot de passe administrateur

Après déploiement, ouvrir l'application > Discussion > Paramètres. Dans « Mode maintenance », saisir la clé initiale `MAINTENANCE_SETUP_KEY` et choisir un mot de passe administrateur d'au moins 10 caractères. Ensuite, cette clé initiale ne sert plus : le mot de passe peut être changé dans les paramètres.

Pour activer la maintenance, saisir le mot de passe administrateur et cliquer sur « Activer / désactiver ». Les visiteurs voient alors l'écran de maintenance ; l'administrateur peut entrer son mot de passe pour accéder à l'application.

## 5. Synchroniser les discussions

Créer un compte dans Discussion > Paramètres > Compte et synchronisation. Se connecter avec ce même compte sur le téléphone et l'ordinateur. À la première connexion, les discussions déjà présentes sur chaque appareil sont importées et fusionnées dans le compte. Ne pas effacer les données du navigateur avant cette première synchronisation.
