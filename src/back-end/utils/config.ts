import dotenv from 'dotenv';

// Charger les variables d'environnement depuis le fichier .env
dotenv.config();

// Récupérer le token d'accès à l'API TMDB depuis les variables d'environnement
const configuredAccessToken = process.env.TMDB_ACCESS_TOKEN;

if (
  typeof configuredAccessToken !== 'string' ||
  configuredAccessToken.length === 0
) {
  throw new Error(
    'TMDB_ACCESS_TOKEN is not defined in the environment variables.',
  );
}

const tmdbAccessToken: string = configuredAccessToken;

export { tmdbAccessToken };
