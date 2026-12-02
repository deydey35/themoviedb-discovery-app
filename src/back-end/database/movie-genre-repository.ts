import { DatabaseSync } from 'node:sqlite';
import type { MovieDetails } from '../types/MoviesTypes';

export function syncMovieGenres(
  database: DatabaseSync,
  movieId: number,
  genres: MovieDetails['genres'],
): void {
  database.exec('BEGIN');
  try {
    const upsertGenre = database.prepare(`
      INSERT INTO genres (id, name)
      VALUES (?, ?)
      ON CONFLICT (id) DO UPDATE SET name = excluded.name
    `);
    const insertAssociation = database.prepare(`
      INSERT INTO movie_genres (movie_id, genre_id)
      VALUES (?, ?)
    `);

    database
      .prepare('DELETE FROM movie_genres WHERE movie_id = ?')
      .run(movieId);

    for (const genre of genres) {
      upsertGenre.run(genre.id, genre.name);
      insertAssociation.run(movieId, genre.id);
    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
