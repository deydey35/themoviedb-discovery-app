import { DatabaseSync } from 'node:sqlite';
import type { MovieDetails } from '../types/MoviesTypes';

export interface MovieRecord {
  id: number;
  title: string;
  original_title: string;
  overview: string | null;
  release_date: string | null;
  original_language: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  tagline: string | null;
}

function nullableString(
  row: Record<string, unknown>,
  key: string,
): string | null {
  const value = row[key];
  if (value !== null && typeof value !== 'string') {
    throw new TypeError(`Invalid movie row: ${key}`);
  }
  return value;
}

function toMovieRecord(row: Record<string, unknown>): MovieRecord {
  if (
    typeof row.id !== 'number' ||
    typeof row.title !== 'string' ||
    typeof row.original_title !== 'string'
  ) {
    throw new TypeError('Invalid movie row');
  }

  return {
    id: row.id,
    title: row.title,
    original_title: row.original_title,
    overview: nullableString(row, 'overview'),
    release_date: nullableString(row, 'release_date'),
    original_language: nullableString(row, 'original_language'),
    poster_path: nullableString(row, 'poster_path'),
    backdrop_path: nullableString(row, 'backdrop_path'),
    tagline: nullableString(row, 'tagline'),
  };
}

export function findMovieById(
  database: DatabaseSync,
  id: number,
): MovieRecord | undefined {
  const row = database
    .prepare(`
      SELECT id, title, original_title, overview, release_date,
             original_language, poster_path, backdrop_path, tagline
      FROM films
      WHERE id = ?
    `)
    .get(id);
  return row === undefined ? undefined : toMovieRecord(row);
}

export function listMovies(database: DatabaseSync): MovieRecord[] {
  const rows = database
    .prepare(`
      SELECT id, title, original_title, overview, release_date,
             original_language, poster_path, backdrop_path, tagline
      FROM films
      ORDER BY id ASC
    `)
    .all();
  return rows.map(toMovieRecord);
}

export function upsertMovies(
  database: DatabaseSync,
  movies: Iterable<MovieRecord>,
): void {
  database.exec('BEGIN');
  try {
    const statement = database.prepare(`
      INSERT INTO films (
        id, title, original_title, overview, release_date,
        original_language, poster_path, backdrop_path, tagline
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET
        title = excluded.title,
        original_title = excluded.original_title,
        overview = excluded.overview,
        release_date = excluded.release_date,
        original_language = excluded.original_language,
        poster_path = excluded.poster_path,
        backdrop_path = excluded.backdrop_path,
        tagline = excluded.tagline
    `);

    for (const movie of movies) {
      statement.run(
        movie.id,
        movie.title,
        movie.original_title,
        movie.overview,
        movie.release_date,
        movie.original_language,
        movie.poster_path,
        movie.backdrop_path,
        movie.tagline,
      );
    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function recordMovieObservations(
  database: DatabaseSync,
  movies: Iterable<MovieDetails>,
  observedAt: string,
): void {
  database.exec('BEGIN');
  try {
    const statement = database.prepare(`
      INSERT INTO movie_observations (
        film_id, observed_at, popularity, vote_average, vote_count,
        runtime, budget, revenue
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (film_id, observed_at) DO UPDATE SET
        popularity = excluded.popularity,
        vote_average = excluded.vote_average,
        vote_count = excluded.vote_count,
        runtime = excluded.runtime,
        budget = excluded.budget,
        revenue = excluded.revenue
    `);

    for (const movie of movies) {
      statement.run(
        movie.id,
        observedAt,
        movie.popularity,
        movie.vote_average,
        movie.vote_count,
        positiveOrNull(movie.runtime),
        positiveOrNull(movie.budget),
        positiveOrNull(movie.revenue),
      );
    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function positiveOrNull(value: number | null | undefined): number | null {
  return value !== undefined && value !== null && value > 0 ? value : null;
}
