import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  recordMovieObservations,
  type MovieRecord,
  upsertMovies,
} from './movie-repository';
import { syncMovieGenres } from './movie-genre-repository';
import { initializeSchema } from './schema';
import { getDashboardSummary } from './dashboard-repository';
import type { MovieDetails } from '../types/MoviesTypes';

let database: DatabaseSync;

function movie(
  id: number,
  title: string,
  release_date: string | null = null,
  poster_path: string | null = null,
): MovieRecord {
  return {
    id,
    title,
    original_title: title,
    overview: null,
    release_date,
    original_language: null,
    poster_path,
    backdrop_path: null,
    tagline: null,
  };
}

function movieDetails(
  id: number,
  runtime: number | null,
  vote_average: number,
  vote_count: number,
): MovieDetails {
  return {
    id,
    title: `Film ${id}`,
    original_title: `Film original ${id}`,
    overview: '',
    release_date: '2024-01-01',
    original_language: '',
    poster_path: null,
    backdrop_path: null,
    popularity: 1,
    runtime,
    vote_average,
    vote_count,
    genres: [],
    production_countries: [],
    tagline: null,
  };
}

function databaseWithRows(
  rows: Array<Record<string, unknown> | undefined>,
): DatabaseSync {
  let index = 0;
  const statement = {
    get: vi.fn(() => rows[index++]),
  };
  return {
    prepare: vi.fn(() => statement),
  } as unknown as DatabaseSync;
}

beforeEach(() => {
  database = new DatabaseSync(':memory:');
  initializeSchema(database);
});

afterEach(() => {
  database.close();
});

describe('dashboard repository', () => {
  // An empty catalogue has real zero counts and no available averages.
  it('returns zero counts and null values for an empty database', () => {
    // Arrange: initialize an empty catalogue.

    // Act: fetch the dashboard summary.
    const summary = getDashboardSummary(database);

    // Assert: empty aggregates are represented explicitly.
    expect(summary).toEqual({
      movieCount: 0,
      averageDurationMinutes: null,
      topRatedMovie: null,
      genreCount: 0,
      dominantGenre: null,
    });
  });

  // Metrics use the latest valid observations and distinct genre memberships.
  it('aggregates catalogue metrics without counting genre associations as genres', () => {
    // Arrange: create films and multiple observations for the first film.
    upsertMovies(database, [
      movie(1, 'Film mieux noté', '2024-02-01', '/best.jpg'),
      movie(2, 'Autre film'),
      movie(3, 'Film sans note'),
    ]);
    recordMovieObservations(
      database,
      [
        movieDetails(1, 100, 8.2, 100),
        movieDetails(1, 107, 9.1, 250),
        movieDetails(2, 90, 8.5, 80),
        movieDetails(3, null, 0, 0),
      ],
      '2026-01-01T00:00:00.000Z',
    );
    recordMovieObservations(
      database,
      [movieDetails(1, 100, 8.2, 100)],
      '2025-01-01T00:00:00.000Z',
    );
    syncMovieGenres(database, 1, [
      { id: 18, name: 'Drame' },
      { id: 53, name: 'Thriller' },
    ]);
    syncMovieGenres(database, 2, [{ id: 18, name: 'Drame' }]);

    // Act: calculate the dashboard summary.
    const summary = getDashboardSummary(database);

    // Assert: the latest valid values and distinct genre totals are returned.
    expect(summary).toEqual({
      movieCount: 3,
      averageDurationMinutes: 98.5,
      topRatedMovie: {
        title: 'Film mieux noté',
        release_date: '2024-02-01',
        poster_path: '/best.jpg',
        vote_average: 9.1,
      },
      genreCount: 2,
      dominantGenre: {
        genreName: 'Drame',
        movieCount: 2,
      },
    });
  });

  // Null poster and release dates remain null instead of being fabricated.
  it('preserves nullable movie metadata in the top-rated result', () => {
    // Arrange: add one rated movie without an available poster or release date.
    upsertMovies(database, [movie(1, 'Film sans métadonnées')]);
    recordMovieObservations(
      database,
      [movieDetails(1, 100, 6.3, 10)],
      '2026-01-01T00:00:00.000Z',
    );

    // Act: calculate the dashboard summary.
    const summary = getDashboardSummary(database);

    // Assert: missing movie metadata remains explicit.
    expect(summary.topRatedMovie).toEqual({
      title: 'Film sans métadonnées',
      release_date: null,
      poster_path: null,
      vote_average: 6.3,
    });
  });

  // Malformed database values fail explicitly rather than becoming metrics.
  it('rejects missing and malformed aggregate rows', () => {
    // Arrange: prepare rows that violate the repository's expected schema.
    const malformedRows = [
      [undefined],
      [{ movie_count: '3' }],
      [{ movie_count: Number.NaN }],
      [{ movie_count: 1 }, undefined],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        {
          title: 1,
          release_date: null,
          poster_path: null,
          vote_average: 8,
        },
        { genre_count: 0 },
        undefined,
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        {
          title: 'Film',
          release_date: 4,
          poster_path: null,
          vote_average: 8,
        },
        { genre_count: 0 },
        undefined,
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        {
          title: 'Film',
          release_date: null,
          poster_path: 4,
          vote_average: 8,
        },
        { genre_count: 0 },
        undefined,
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        {
          title: 'Film',
          release_date: null,
          poster_path: null,
          vote_average: '8',
        },
        { genre_count: 0 },
        undefined,
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        undefined,
        undefined,
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        undefined,
        { genre_count: '2' },
      ],
      [
        { movie_count: 1 },
        { average_duration_minutes: null },
        undefined,
        { genre_count: 2 },
        { genre_name: 'Drame', movie_count: '2' },
      ],
    ];

    // Act and assert: every malformed response is rejected.
    for (const rows of malformedRows) {
      expect(() => getDashboardSummary(databaseWithRows(rows))).toThrow(
        TypeError,
      );
    }
  });
});
