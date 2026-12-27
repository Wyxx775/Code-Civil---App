# Code civil, consultation libre (PWA)
## Mettre en ligne
1. Envoie ces fichiers dans un dépôt GitHub, puis Settings > Pages > branche main.
## Brancher l'IA avec Supabase
1. Projet Supabase > Edge Functions : crée la fonction `ia`, colle `supabase/functions/ia/index.ts`, déploie.
2. Désactive « Verify JWT » pour cette fonction.
3. Secrets : `NVIDIA_API_KEY`, `MODEL` (modèle de texte), `VISION_MODEL` (modèle qui lit les images), `ORIGIN` (`https://TONPSEUDO.github.io`). Identifiants à prendre sur build.nvidia.com.
4. Colle l'URL de la fonction dans `PROXY`, en haut de `app.js`.

La clé reste dans Supabase. L'URL est publique et l'en-tête Origin peut être imité : surveille ton quota.
## Données
Jeu louisbrulenaudet/code-civil (Hugging Face), issu de Légifrance. Vérifie sa fraîcheur.
Pour recharger : vider les données du site dans le navigateur.

## Mises à jour
Modifie le code et envoie-le sur GitHub : la PWA affiche « Mettre à jour » (parfois après une dizaine de minutes). Rien à désinstaller.
