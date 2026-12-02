import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { syncMovieGenres } from './movie-genre-repository';
import { initializeSchema } from './schema';

function createDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  initializeSchema(database);
  database.exec(
    "INSERT INTO films (id, title, original_title) VALUES (42, 'Film', 'Movie')",
  );
  return database;
}

describe('movie genre repository', () => {
  it('replaces genre associations and removes them when none are provided', () => {
    const database = createDatabase();
    syncMovieGenres(database, 42, [
      { id: 10, name: 'Drama' },
      { id: 20, name: 'Comedy' },
    ]);

    syncMovieGenres(database, 42, [
      { id: 20, name: 'Comédie' },
      { id: 30, name: 'Action' },
    ]);

    expect(
      database
        .prepare('SELECT genre_id FROM movie_genres ORDER BY genre_id')
        .all(),
    ).toEqual([{ genre_id: 20 }, { genre_id: 30 }]);
    expect(
      database.prepare('SELECT id, name FROM genres WHERE id = 20').get(),
    ).toEqual({ id: 20, name: 'Comédie' });

    syncMovieGenres(database, 42, []);
    expect(database.prepare('SELECT genre_id FROM movie_genres').all()).toEqual(
      [],
    );
    database.close();
  });

  it('rolls back genre updates when an association fails', () => {
    const database = createDatabase();
    syncMovieGenres(database, 42, [{ id: 10, name: 'Drama' }]);
    database.exec(`
      CREATE TRIGGER reject_genre_association
      BEFORE INSERT ON movie_genres
      BEGIN
        SELECT RAISE(ABORT, 'genre association rejected');
      END;
    `);

    expect(() =>
      syncMovieGenres(database, 42, [{ id: 20, name: 'Action' }]),
    ).toThrow('genre association rejected');
    expect(database.prepare('SELECT id, name FROM genres').all()).toEqual([
      { id: 10, name: 'Drama' },
    ]);
    expect(database.prepare('SELECT genre_id FROM movie_genres').all()).toEqual(
      [{ genre_id: 10 }],
    );
    database.close();
  });
});
