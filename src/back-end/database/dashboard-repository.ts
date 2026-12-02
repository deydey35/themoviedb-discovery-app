import { DatabaseSync } from 'node:sqlite';
import type { DashboardSummary } from '../types/DashboardTypes';

type DashboardRow = Record<string, unknown>;

function requireRow(
  row: DashboardRow | undefined,
  description: string,
): DashboardRow {
  if (row === undefined) {
    throw new TypeError(`Missing dashboard row: ${description}`);
  }
  return row;
}

function readNumber(row: DashboardRow, key: string): number {
  const value = row[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`Invalid dashboard value: ${key}`);
  }
  return value;
}

function readString(row: DashboardRow, key: string): string {
  const value = row[key];
  if (typeof value !== 'string') {
    throw new TypeError(`Invalid dashboard value: ${key}`);
  }
  return value;
}

function readNullableNumber(row: DashboardRow, key: string): number | null {
  const value = row[key];
  return value === null ? null : readNumber(row, key);
}

function readNullableString(row: DashboardRow, key: string): string | null {
  const value = row[key];
  if (value === null || typeof value === 'string') {
    return value;
  }
  throw new TypeError(`Invalid dashboard value: ${key}`);
}

/** Returns catalogue metrics using each movie's latest valid observation. */
export function getDashboardSummary(
  database: DatabaseSync,
): DashboardSummary {
  const movieCountRow = requireRow(
    database.prepare('SELECT COUNT(*) AS movie_count FROM films').get(),
    'movie count',
  );
  const averageDurationRow = requireRow(
    database
      .prepare(`
        SELECT AVG(observation.runtime) AS average_duration_minutes
        FROM movie_observations AS observation
        WHERE observation.runtime > 0
          AND observation.observed_at = (
            SELECT MAX(latest.observed_at)
            FROM movie_observations AS latest
            WHERE latest.film_id = observation.film_id
              AND latest.runtime IS NOT NULL
          )
      `)
      .get(),
    'average duration',
  );
  const topRatedMovieRow = database
    .prepare(`
      SELECT film.title, film.release_date, film.poster_path,
             observation.vote_average
      FROM films AS film
      JOIN movie_observations AS observation
        ON observation.film_id = film.id
      WHERE observation.vote_average IS NOT NULL
        AND observation.vote_count > 0
        AND observation.observed_at = (
          SELECT MAX(latest.observed_at)
          FROM movie_observations AS latest
          WHERE latest.film_id = film.id
            AND latest.vote_average IS NOT NULL
            AND latest.vote_count > 0
        )
      ORDER BY observation.vote_average DESC,
               observation.vote_count DESC,
               film.id ASC
      LIMIT 1
    `)
    .get();
  const genreCountRow = requireRow(
    database
      .prepare(
        'SELECT COUNT(DISTINCT genre_id) AS genre_count FROM movie_genres',
      )
      .get(),
    'genre count',
  );
  const dominantGenreRow = database
    .prepare(`
      SELECT genre.name AS genre_name,
             COUNT(DISTINCT association.movie_id) AS movie_count
      FROM movie_genres AS association
      JOIN genres AS genre ON genre.id = association.genre_id
      GROUP BY genre.id, genre.name
      ORDER BY movie_count DESC, genre.id ASC
      LIMIT 1
    `)
    .get();

  return {
    movieCount: readNumber(movieCountRow, 'movie_count'),
    averageDurationMinutes: readNullableNumber(
      averageDurationRow,
      'average_duration_minutes',
    ),
    topRatedMovie:
      topRatedMovieRow === undefined
        ? null
        : {
            title: readString(topRatedMovieRow, 'title'),
            release_date: readNullableString(topRatedMovieRow, 'release_date'),
            poster_path: readNullableString(topRatedMovieRow, 'poster_path'),
            vote_average: readNumber(topRatedMovieRow, 'vote_average'),
          },
    genreCount: readNumber(genreCountRow, 'genre_count'),
    dominantGenre:
      dominantGenreRow === undefined
        ? null
        : {
            genreName: readString(dominantGenreRow, 'genre_name'),
            movieCount: readNumber(dominantGenreRow, 'movie_count'),
          },
  };
}
