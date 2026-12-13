Site tribu-immo.com - deploiement automatique via Cloudflare Workers Builds.

Performance : `node scripts/prepare-static-assets.mjs` prépare les copies immuables des ressources avant le déploiement Cloudflare, à partir de leur contenu. Les pages utilisent la feuille CSS partagée. Les images versionnées sous `assets/optimized` doivent changer de nom si leur contenu évolue.

## Indexation multilingue

Après la génération des pages, exécuter dans l’ordre les commandes de `wrangler.toml`. Le script `scripts/update-indexing.mjs` indexe les pages publiques françaises et les seuls fichiers traduits inscrits par langue dans `i18n/reviewed-pages.json`. Vérifier le texte complet, les chiffres et les liens avant d’ajouter une traduction. En cas de retour à une traduction abrégée, retirer sa ligne. Les pages techniques, les redirections et les contenus migrés restent exclus.

Les variantes indexables d’un même fichier reçoivent des liens hreflang réciproques. Le français sert de x-default. La date de modification provient des données éditoriales et ne dépend pas de la date de compilation. Les pages de présentation et d’accueil filtrent les sessions passées à la requête. Le simulateur intégré et les variantes session et profil restent hors index.

Contrôle après compilation depuis la racine du projet

```sh
node --test tests/seo.test.mjs
```
