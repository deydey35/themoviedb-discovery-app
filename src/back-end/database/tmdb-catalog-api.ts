import type { Genre } from './genre-repository';
import type {
  MovieDetails,
  TmdbMovieDetails,
  TmdbMoviesRawResponse,
} from '../types/MoviesTypes';
import { toSupportedMovieDetails } from '../utils/converter';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_PAGE,
  DEFAULT_REGION,
} from '../utils/constants';

const tmdbBaseUrl = 'https://api.themoviedb.org/3';

async function fetchTmdbJson<T>(
  url: string,
  accessToken: string,
  resource: string,
): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json;charset=utf-8',
    },
  });

  if (!response.ok) {
    throw new Error(
      `TMDB ${resource} request failed with status ${response.status}`,
    );
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    throw new Error(`TMDB ${resource} response was not valid JSON`, {
      cause: error,
    });
  }
}

export async function fetchTmdbGenres(accessToken: string): Promise<Genre[]> {
  const query = new URLSearchParams({ language: DEFAULT_LANGUAGE });
  const response = await fetchTmdbJson<{ genres: Genre[] }>(
    `${tmdbBaseUrl}/genre/movie/list?${query.toString()}`,
    accessToken,
    'genres',
  );
  return response.genres;
}

export async function fetchTmdbPopularMovies(
  accessToken: string,
  page: number = DEFAULT_PAGE,
): Promise<TmdbMoviesRawResponse> {
  const query = new URLSearchParams({
    language: DEFAULT_LANGUAGE,
    page: String(page),
    region: DEFAULT_REGION,
  });
  return fetchTmdbJson<TmdbMoviesRawResponse>(
    `${tmdbBaseUrl}/movie/popular?${query.toString()}`,
    accessToken,
    'popular movies',
  );
}

export async function fetchTmdbMovieDetails(
  accessToken: string,
  movieId: number,
): Promise<MovieDetails> {
  const query = new URLSearchParams({ language: DEFAULT_LANGUAGE });
  const response = await fetchTmdbJson<TmdbMovieDetails>(
    `${tmdbBaseUrl}/movie/${movieId}?${query.toString()}`,
    accessToken,
    `movie ${movieId}`,
  );
  return toSupportedMovieDetails(response);
}
