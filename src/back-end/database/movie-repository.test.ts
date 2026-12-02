import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  findMovieById,
  listMovies,
  type MovieRecord,
  upsertMovies,
} from './movie-repository';
import { initializeSchema } from './schema';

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
});
