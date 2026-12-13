Site tribu-immo.com - deploiement automatique via Cloudflare Workers Builds.

Performance : `node scripts/prepare-static-assets.mjs` prépare les copies immuables des ressources avant le déploiement Cloudflare, à partir de leur contenu. Les pages utilisent la feuille CSS partagée. Les images versionnées sous `assets/optimized` doivent changer de nom si leur contenu évolue.

## Indexation multilingue

Après la génération des pages, exécuter dans l’ordre les commandes de `wrangler.toml`. Le script `scripts/update-indexing.mjs` indexe les pages publiques françaises et les seuls fichiers traduits inscrits par langue dans `i18n/reviewed-pages.json`. Vérifier le texte complet, les chiffres et les liens avant d’ajouter une traduction. En cas de retour à une traduction abrégée, retirer sa ligne. Les pages techniques, les redirections et les contenus migrés restent exclus.

Les variantes indexables d’un même fichier reçoivent des liens hreflang réciproques. Le français sert de x-default. La date de modification provient des données éditoriales et ne dépend pas de la date de compilation. Les pages de présentation et d’accueil filtrent les sessions passées à la requête. Le simulateur intégré et les profils restent hors index. Une ancienne URL de séance redirige vers l’ancre de la page principale.

Contrôle après compilation depuis la racine du projet

```sh
node --test tests/seo.test.mjs
```

## Données et aperçus de partage

Les indicateurs d’équipe sont datés du 13 décembre 2026 et proviennent des cinq niveaux de la généalogie Playiad. L’effectif est indiqué sur les accueils et les pages de profil. Pour actualiser les conditions de rémunération, vérifier la période sur Playiad et les conditions publiques, puis mettre à jour ensemble les guides de rémunération, les dispositifs et les hypothèses du simulateur. Ne pas utiliser un plafond de commission comme prévision de revenu.

La construction des plans de site génère aussi un visuel de partage JPEG de 1 200 × 630 pixels pour chaque titre. Elle utilise le portrait, le logo et la police du site. Le module de dessin @napi-rs/canvas 0.1.100 est réservé à la compilation et installé sous scripts si nécessaire. En cas d’indisponibilité, le visuel de secours de l’équipe conserve le format attendu. Le contrôle des images distinctes signale ce cas. Le robot vérifie également les liens internes et le consentement avant chargement de Google Analytics.

## Contrôle des guides, langues et séances

Le nom principal est Tribu Immo. Les variantes historiques sont des alias dans le graphe. Les accueils anglais, allemand, espagnol, italien et portugais figurent dans la liste de révision. Les versions abrégées des guides sur les revenus, les délais et le profil renvoient à leur version longue française. Le guide français de reconversion de 2026 rejoint le parcours de reconversion et sa simulation de trésorerie.

La date de vérification des créneaux concerne uniquement l’agenda. Les révisions d’une page proviennent de son contenu, indépendamment de la date de compilation. La clôture normale est automatique une heure avant le début de la séance, sur les cartes, le formulaire et les offres. Pour une annulation anticipée, retirer la carte, l’option et l’événement correspondant dans les six langues et dans l’agenda source. Ne pas déduire une date d’ouverture de la date de construction.

Après les commandes de compilation déclarées dans wrangler.toml, exécuter `node --test tests/*.test.mjs` pour vérifier aussi les pages locales et comparatives, le calendrier, les langues et les liens d’inscription.

## Guides et médias

À partir d’une copie propre, exécuter la commande de construction de wrangler.toml puis node --test tests/*.test.mjs. Le générateur prépare les guides de i18n/guides-2026-12.json, les parcours de i18n/reconversion.json et les pages éditoriales avant la génération des sitemaps. Pour une prochaine révision, mettre à jour les dates des contenus concernés dans scripts/editorial.mjs. Les entrées non vérifiées ne doivent pas recevoir de date de compilation.

Les dérivés AVIF sont servis si l’empreinte de leur fichier WebP correspond à i18n/images.json. En cas de remplacement, mettre à jour le dérivé, son nom versionné et cette empreinte. Les liens personnels, y compris Google, appartiennent à Guillaume. Ne pas ajouter de localisation professionnelle ou de témoignages sans confirmation.
