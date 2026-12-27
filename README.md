# Code civil, consultation libre (PWA)
## Mettre en ligne
1. Envoie ces fichiers dans un dépôt GitHub, puis Settings > Pages > branche main.
## Brancher l'IA NVIDIA
1. Cloudflare > Workers : crée un Worker et colle `worker/worker.js`.
2. Dans ses variables : `NVIDIA_API_KEY` (en **Secret**), `MODEL` (identifiant d'un modèle de chat pris sur build.nvidia.com), `ORIGIN` (`https://TONPSEUDO.github.io`, sans chemin ni / final).
3. Colle l'URL du Worker dans `PROXY`, en haut de `app.js`.

Ne mets JAMAIS la clé dans le dépôt. Ajoute une limite de requêtes dans Cloudflare : l'en-tête Origin peut être imité.
## Données
Jeu louisbrulenaudet/code-civil (Hugging Face), issu de Légifrance. Vérifie sa fraîcheur.
Pour recharger : vider les données du site dans le navigateur.

## Mises à jour
Modifie le code et envoie-le sur GitHub : la PWA affiche « Mettre à jour » (parfois après une dizaine de minutes). Rien à désinstaller.
