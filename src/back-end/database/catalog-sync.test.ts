import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  TmdbMovieDetails,
  TmdbMoviesRawResponse,
} from '../types/MoviesTypes';
import { initializeSchema } from './schema';
import { syncMovieCatalog } from './catalog-sync';

afterEach(() => {
  vi.unstubAllGlobals();
});

function createDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  initializeSchema(database);
  return database;
}

function movieDetails(): TmdbMovieDetails {
  return {
    adult: false,
    backdrop_path: '/backdrop.jpg',
    budget: 1000,
    genres: [{ id: 18, name: 'Drame' }],
    id: 42,
    original_language: 'fr',
    original_title: 'Film original',
    overview: 'Résumé',
    popularity: 12.5,
    poster_path: '/poster.jpg',
    production_companies: [],
    production_countries: [{ iso_3166_1: 'FR', name: 'France' }],
    release_date: '2024-01-02',
    revenue: 2000,
    runtime: 107,
    tagline: 'Accroche',
    title: 'Film',
    video: false,
    vote_average: 7.5,
    vote_count: 40,
  };
}

type MockResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

function mockResponse(
  data: unknown,
  ok: boolean = true,
  status: number = 200,
): MockResponse {
  return { ok, status, json: async () => data };
}

function createFetchMock(
  popularResponse: TmdbMoviesRawResponse = {
    page: 2,
    results: [{ id: 42 } as TmdbMoviesRawResponse['results'][number]],
    total_pages: 4,
    total_results: 80,
  },
) {
  return vi.fn((input: string | URL) => {
    const url = String(input);
    if (url.includes('/genre/movie/list')) {
      return Promise.resolve(
        mockResponse({ genres: [{ id: 18, name: 'Drame' }] }),
      );
    }
    if (url.includes('/configuration/countries')) {
      return Promise.resolve(
        mockResponse([{ iso_3166_1: 'FR', english_name: 'France' }]),
      );
    }
    if (url.includes('/movie/popular')) {
      return Promise.resolve(mockResponse(popularResponse));
    }
    if (url.includes('/movie/42')) {
      return Promise.resolve(mockResponse(movieDetails()));
    }
    throw new Error(`Unexpected TMDB URL: ${url}`);
  });
}

describe('syncMovieCatalog', () => {
  it('updates genres, countries, movie details, relations, and observations', async () => {
    const database = createDatabase();
    const fetchMock = createFetchMock();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      syncMovieCatalog(database, 'test-token', 2, '2026-12-01T10:00:00.000Z'),
    ).resolves.toEqual({
      countries: 1,
      genres: 1,
      movies: 1,
      page: 2,
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(database.prepare('SELECT id, title FROM films').all()).toEqual([
      { id: 42, title: 'Film' },
    ]);
    expect(database.prepare('SELECT id, name FROM genres').all()).toEqual([
      { id: 18, name: 'Drame' },
    ]);
    expect(database.prepare('SELECT code, name FROM countries').all()).toEqual([
      { code: 'FR', name: 'France' },
    ]);
    expect(database.prepare('SELECT genre_id FROM movie_genres').all()).toEqual(
      [{ genre_id: 18 }],
    );
    expect(
      database.prepare('SELECT country_code FROM production_countries').all(),
    ).toEqual([{ country_code: 'FR' }]);
    expect(
      database
        .prepare(`
          SELECT observed_at, runtime, budget, revenue
          FROM movie_observations
        `)
        .all(),
    ).toEqual([
      {
        observed_at: '2026-12-01T10:00:00.000Z',
        runtime: 107,
        budget: 1000,
        revenue: 2000,
      },
    ]);
    database.close();
  });

  it('handles an empty popular page and defaults to page one', async () => {
    const database = createDatabase();
    const fetchMock = createFetchMock({
      page: 1,
      results: [],
      total_pages: 1,
      total_results: 0,
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(syncMovieCatalog(database, 'test-token')).resolves.toEqual({
      countries: 1,
      genres: 1,
      movies: 0,
      page: 1,
    });
    expect(
      fetchMock.mock.calls.find(([input]) =>
        String(input).includes('/movie/popular'),
      )?.[0],
    ).toContain('page=1');
    expect(database.prepare('SELECT id FROM films').all()).toEqual([]);
    database.close();
  });

  it('rejects invalid pages without making API requests', async () => {
    const database = createDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(syncMovieCatalog(database, 'test-token', 0)).rejects.toThrow(
      'page must be a positive integer',
    );
    expect(fetchMock).not.toHaveBeenCalled();
    database.close();
  });

  it('does not alter the database when TMDB fails before synchronization', async () => {
    const database = createDatabase();
    const fetchMock = createFetchMock();
    fetchMock.mockImplementation((input) => {
      if (String(input).includes('/movie/42')) {
        return Promise.resolve(mockResponse({}, false, 503));
      }
      return createFetchMock()(input);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(syncMovieCatalog(database, 'test-token', 2)).rejects.toThrow(
      'TMDB movie 42 request failed with status 503',
    );
    expect(database.prepare('SELECT id FROM films').all()).toEqual([]);
    expect(database.prepare('SELECT id FROM genres').all()).toEqual([]);
    expect(database.prepare('SELECT code FROM countries').all()).toEqual([]);
    database.close();
  });
});
