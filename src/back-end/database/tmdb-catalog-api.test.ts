import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchTmdbGenres,
  fetchTmdbMovieDetails,
  fetchTmdbPopularMovies,
} from './tmdb-catalog-api';
import type { TmdbMovieDetails } from '../types/MoviesTypes';

afterEach(() => {
  vi.unstubAllGlobals();
});

function tmdbDetails(): TmdbMovieDetails {
  return {
    adult: false,
    backdrop_path: '/backdrop.jpg',
    budget: 1000,
    genres: [{ id: 18, name: 'Drama' }],
    id: 42,
    original_language: 'fr',
    original_title: 'Film original',
    overview: 'Résumé',
    popularity: 10,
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

describe('TMDB catalog API', () => {
  it('fetches localized genres with the configured server token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ genres: [{ id: 18, name: 'Drame' }] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTmdbGenres('test-token')).resolves.toEqual([
      { id: 18, name: 'Drame' },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/genre/movie/list?language=fr-FR',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
      }),
    );
  });

  it('fetches a single requested popular movies page and defaults to page one', async () => {
    const response = {
      page: 2,
      results: [{ id: 42 }],
      total_pages: 3,
      total_results: 41,
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => response,
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTmdbPopularMovies('test-token', 2)).resolves.toEqual(
      response,
    );
    await fetchTmdbPopularMovies('test-token');

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://api.themoviedb.org/3/movie/popular?language=fr-FR&page=2&region=FR',
    );
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      'https://api.themoviedb.org/3/movie/popular?language=fr-FR&page=1&region=FR',
    );
  });

  it('fetches and converts movie details without exposing adult or video fields', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => tmdbDetails(),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchTmdbMovieDetails('test-token', 42);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/movie/42?language=fr-FR',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
      }),
    );
    expect(result).toMatchObject({
      id: 42,
      title: 'Film',
      genres: [{ id: 18, name: 'Drama' }],
      production_countries: [{ iso_3166_1: 'FR', name: 'France' }],
      runtime: 107,
      budget: 1000,
      revenue: 2000,
    });
    expect(result).not.toHaveProperty('adult');
    expect(result).not.toHaveProperty('video');
  });

  it('reports HTTP, JSON, and network failures explicitly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );
    await expect(fetchTmdbGenres('test-token')).rejects.toThrow(
      'TMDB genres request failed with status 503',
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('invalid JSON');
        },
      }),
    );
    await expect(fetchTmdbPopularMovies('test-token')).rejects.toThrow(
      'TMDB popular movies response was not valid JSON',
    );

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(fetchTmdbMovieDetails('test-token', 42)).rejects.toThrow(
      'offline',
    );
  });
});
