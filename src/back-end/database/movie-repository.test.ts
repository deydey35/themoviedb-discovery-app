import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  findMovieById,
  listMovies,
  recordMovieObservations,
  type MovieRecord,
  upsertMovies,
} from './movie-repository';
import { initializeSchema } from './schema';
import type { MovieDetails } from '../types/MoviesTypes';

function createDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  initializeSchema(database);
  return database;
}

function movie(id: number, title: string): MovieRecord {
  return {
    id,
    title,
    original_title: title,
    overview: null,
    release_date: null,
    original_language: null,
    poster_path: null,
    backdrop_path: null,
    tagline: null,
  };
}

function movieDetails(id: number): MovieDetails {
  return {
    id,
    title: `Movie ${id}`,
    original_title: `Original ${id}`,
    overview: 'A summary',
    release_date: '2024-01-01',
    original_language: 'en',
    poster_path: null,
    backdrop_path: null,
    popularity: 12.5,
    vote_average: 7.2,
    vote_count: 100,
    genres: [],
    production_countries: [],
    tagline: null,
  };
}

describe('movie repository', () => {
  it('finds a movie by id and returns undefined when it does not exist', () => {
    const database = createDatabase();
    const expected = movie(42, 'The Example');
    upsertMovies(database, [expected]);

    expect(findMovieById(database, 42)).toEqual(expected);
    expect(findMovieById(database, 99)).toBeUndefined();
    database.close();
  });

  it('returns an empty list and sorts movies by id', () => {
    const database = createDatabase();
    expect(listMovies(database)).toEqual([]);

    upsertMovies(database, [movie(20, 'Second'), movie(5, 'First')]);

    expect(listMovies(database)).toEqual([
      movie(5, 'First'),
      movie(20, 'Second'),
    ]);
    database.close();
  });

  it('inserts and updates movies without creating duplicates', () => {
    const database = createDatabase();
    upsertMovies(database, [movie(42, 'Original title')]);
    const updated = { ...movie(42, 'Updated title'), overview: 'A summary' };

    upsertMovies(database, [updated]);

    expect(findMovieById(database, 42)).toEqual(updated);
    expect(listMovies(database)).toHaveLength(1);
    database.close();
  });

  it('accepts iterables, keeps the last duplicate, and supports empty input', () => {
    const database = createDatabase();
    upsertMovies(database, new Set([movie(1, 'One'), movie(2, 'Two')]));
    upsertMovies(
      database,
      (function* () {
        yield movie(1, 'First update');
        yield movie(1, 'Last update');
      })(),
    );
    upsertMovies(database, []);

    expect(findMovieById(database, 1)?.title).toBe('Last update');
    expect(listMovies(database)).toHaveLength(2);
    database.close();
  });

  it('rejects malformed rows and rolls back an invalid movie batch', () => {
    const database = new DatabaseSync(':memory:');
    database.exec(`
      CREATE TABLE films (
        id,
        title,
        original_title,
        overview,
        release_date,
        original_language,
        poster_path,
        backdrop_path,
        tagline
      );
      INSERT INTO films (id, title, original_title)
      VALUES (1, 42, 'Original');
    `);

    expect(() => findMovieById(database, 1)).toThrow('Invalid movie row');
    database.exec(`
      DELETE FROM films;
      INSERT INTO films (id, title, original_title, overview)
      VALUES (1, 'Title', 'Original', 42);
    `);
    expect(() => listMovies(database)).toThrow('Invalid movie row: overview');
    database.close();

    const transactionalDatabase = createDatabase();
    transactionalDatabase.exec(`
      CREATE TRIGGER reject_movie
      BEFORE INSERT ON films
      WHEN NEW.id = 2
      BEGIN
        SELECT RAISE(ABORT, 'movie rejected');
      END;
    `);
    expect(() =>
      upsertMovies(transactionalDatabase, [movie(1, 'One'), movie(2, 'Two')]),
    ).toThrow('movie rejected');
    expect(listMovies(transactionalDatabase)).toEqual([]);
    transactionalDatabase.close();
  });

  it('records observations and stores non-positive runtime, budget, and revenue as unknown', () => {
    const database = createDatabase();
    const details = {
      ...movieDetails(42),
      runtime: null,
      budget: 0,
    };
    upsertMovies(database, [movie(42, 'The Example')]);

    recordMovieObservations(database, [details], '2026-12-01T10:00:00.000Z');

    expect(database.prepare('SELECT * FROM movie_observations').get()).toEqual({
      film_id: 42,
      observed_at: '2026-12-01T10:00:00.000Z',
      popularity: 12.5,
      vote_average: 7.2,
      vote_count: 100,
      runtime: null,
      budget: null,
      revenue: null,
    });
    database.close();
  });

  it('updates an observation with the same timestamp and rolls back a failed batch', () => {
    const database = createDatabase();
    upsertMovies(database, [movie(42, 'The Example')]);
    const details = {
      ...movieDetails(42),
      runtime: 100,
      budget: 2000,
      revenue: 3000,
    };
    recordMovieObservations(database, [details], '2026-12-01T10:00:00.000Z');
    recordMovieObservations(
      database,
      [{ ...details, popularity: 20 }],
      '2026-12-01T10:00:00.000Z',
    );

    expect(
      database.prepare('SELECT popularity FROM movie_observations').get(),
    ).toEqual({ popularity: 20 });

    database.exec(`
      CREATE TRIGGER reject_observation
      BEFORE INSERT ON movie_observations
      BEGIN
        SELECT RAISE(ABORT, 'observation rejected');
      END;
    `);
    expect(() =>
      recordMovieObservations(
        database,
        [movieDetails(42)],
        '2026-12-02T10:00:00.000Z',
      ),
    ).toThrow('observation rejected');
    expect(
      database.prepare('SELECT observed_at FROM movie_observations').all(),
    ).toEqual([{ observed_at: '2026-12-01T10:00:00.000Z' }]);
    database.close();
  });
});
