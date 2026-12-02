import type { DatabaseSync } from 'node:sqlite';
import { upsertCountries } from './country-repository';
import { upsertGenres } from './genre-repository';
import {
  fetchTmdbGenres,
  fetchTmdbMovieDetails,
  fetchTmdbPopularMovies,
} from './tmdb-catalog-api';
import { fetchTmdbCountries } from './tmdb-countries';
import { syncMovieProductionCountries } from './movie-country-repository';
import { syncMovieGenres } from './movie-genre-repository';
import {
  recordMovieObservations,
  upsertMovies,
  type MovieRecord,
} from './movie-repository';
import type { MovieDetails } from '../types/MoviesTypes';

export interface CatalogSyncResult {
  countries: number;
  genres: number;
  movies: number;
  page: number;
}

export async function syncMovieCatalog(
  database: DatabaseSync,
  accessToken: string,
  page: number = 1,
  observedAt: string = new Date().toISOString(),
): Promise<CatalogSyncResult> {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError('page must be a positive integer');
  }

  const [genres, countries, popularMovies] = await Promise.all([
    fetchTmdbGenres(accessToken),
    fetchTmdbCountries(accessToken),
    fetchTmdbPopularMovies(accessToken, page),
  ]);
  const details: MovieDetails[] = [];
  for (const movie of popularMovies.results) {
    details.push(await fetchTmdbMovieDetails(accessToken, movie.id));
  }

  upsertGenres(database, genres);
  upsertCountries(database, countries);
  upsertMovies(
    database,
    details.map((movie): MovieRecord => ({
      id: movie.id,
      title: movie.title,
      original_title: movie.original_title,
      overview: movie.overview,
      release_date: movie.release_date,
      original_language: movie.original_language,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      tagline: movie.tagline,
    })),
  );
  for (const movie of details) {
    syncMovieGenres(database, movie.id, movie.genres);
    syncMovieProductionCountries(database, movie);
  }
  recordMovieObservations(database, details, observedAt);

  return {
    countries: countries.length,
    genres: genres.length,
    movies: details.length,
    page,
  };
}
