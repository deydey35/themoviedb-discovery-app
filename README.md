# themoviedb-discovery-app

Application web de découverte de films qui s'appuie sur l'API de [The Movie Database (TMDB)](https://www.themoviedb.org/). Elle affiche les films populaires en France et permet de consulter leur fiche détaillée.

## Fonctionnalités

- Liste des films populaires, avec pagination et paramètres de langue et de région.
- Fiche détaillée pour chaque film.
- Tableau de bord des métriques du catalogue local synchronisé.
- Pages « À propos » et « Page introuvable ».
- Thème clair ou sombre, conservé dans le navigateur.
- API Express intermédiaire pour appeler TMDB sans exposer le jeton dans le navigateur.

Les paramètres par défaut sont la langue `fr-FR`, la région `FR` et la première page.

## Prérequis

- Node.js 24 (version indiquée dans `.nvmrc`).
- npm.
- Un jeton d'accès à l'API TMDB. Vous pouvez en obtenir un depuis les paramètres de votre compte TMDB, dans la section API.

## Installation et démarrage

1. Installez les dépendances :

   ```sh
   npm install
   ```

2. Créez un fichier `.env` à la racine du projet et ajoutez votre jeton d'accès :

   ```dotenv
   TMDB_ACCESS_TOKEN=votre_jeton_d_acces_tmdb
   ```

   Gardez ce jeton privé et ne le publiez pas dans le dépôt.

3. Démarrez le serveur et l'application :

   ```sh
   npm run dev
   ```

4. Ouvrez [http://localhost:5173](http://localhost:5173).

Le serveur Express écoute sur le port `3000`. Vite sert l'interface sur le port `5173` et transmet les requêtes `/api` au serveur Express.

## Storybook

Lancez Storybook pour explorer le widget « Films en base » et ses différents états :

```sh
npm run storybook
```

Ouvrez [http://localhost:6006](http://localhost:6006). Pour générer une version statique, exécutez
`npm run build-storybook` ; les fichiers sont créés dans `storybook-static`.

## Gestion des genres

Initialisez la base puis importez les genres depuis un fichier CSV contenant les colonnes `id` et `name` :

```sh
npx tsx src/back-end/backend-cli.ts add-genres ./data/genres.csv
npx tsx src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite add-genres ./data/genres.csv
npx tsx src/back-end/backend-cli.ts clean-genres
```

La commande `clean-genres` supprime uniquement les genres qui ne sont associés à aucun film.

## Gestion des pays

Importez ou actualisez le référentiel `countries` depuis un fichier CSV contenant exactement les colonnes `code` et `name` :

```sh
npx tsx src/back-end/backend-cli.ts add-countries ./data/countries.csv
npx tsx src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite add-countries ./data/countries.csv
npx tsx src/back-end/backend-cli.ts clean-countries
npx tsx src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite clean-countries
```

`clean-countries` supprime uniquement les pays qui ne sont associés à aucun film dans la table de liaison `production_countries`. Vous pouvez également synchroniser le référentiel depuis TMDB :

```sh
npx tsx src/back-end/backend-cli.ts sync-countries
npx tsx src/back-end/backend-cli.ts --path ./data/custom-movies.sqlite sync-countries
```

La synchronisation TMDB utilise le jeton du fichier `.env`.

Pour synchroniser une page de films populaires et leurs genres et pays associés :

```sh
npx tsx src/back-end/backend-cli.ts sync-catalog --page 1
```

La commande récupère les genres, les pays, puis les détails de chaque film de la
page demandée. Elle met à jour le catalogue SQLite et enregistre une observation
des statistiques de chaque film. La page est limitée à un appel par exécution ;
`--page` permet de synchroniser une autre page.

## API locale

| Méthode | Route                  | Description                                                       |
| ------- | ---------------------- | ----------------------------------------------------------------- |
| `GET`   | `/api/health`          | Vérifie que le serveur répond.                                    |
| `GET`   | `/api/discover/movies` | Recherche une page de films TMDB par année de sortie principale.  |
| `GET`   | `/api/movies/popular`  | Renvoie les films populaires.                                     |
| `GET`   | `/api/movies/:id`      | Renvoie les détails du film correspondant à son identifiant TMDB. |
| `GET`   | `/api/dashboard`       | Renvoie les métriques du catalogue SQLite local.                   |

Les routes des films acceptent les paramètres `language`, `page` et `region`. Exemple :

```text
/api/movies/popular?language=fr-FR&page=1&region=FR
```

La route Discover exige une année `year` composée de quatre chiffres entre `1000` et `9999`. Elle accepte également `language`, `page` et `region`, avec les valeurs par défaut `fr-FR`, `1` et `FR` :

```text
/api/discover/movies?year=2020
/api/discover/movies?year=2020&language=en-US&page=2&region=US
```

Chaque appel Discover récupère uniquement la page demandée ; utilisez `page` pour parcourir les résultats. Les films sont convertis au format de l’application, sans les champs `adult` et `video`. Une année absente ou invalide renvoie HTTP `400` sans appeler TMDB. Les erreurs HTTP, réseau ou JSON de TMDB sont journalisées côté serveur et renvoient HTTP `500` avec `Failed to discover movies`.

## Vérifications

```sh
npm test          # Lance les tests avec la couverture
npm run test:verbose
npm run lint      # Vérifie le code
npm run fmt:check # Vérifie le formatage
```

La configuration de couverture des tests exige 100 % pour les instructions, branches, fonctions et lignes.
