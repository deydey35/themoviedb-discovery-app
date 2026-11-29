import type { Express } from 'express';
import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { syncMovieProductionCountries } from '../database/movie-country-repository';
import { createMovieQueryParams } from '../utils/movie-query-params';
import { toSupportedMovie, toSupportedMovieDetails } from '../utils/converter';
import { tmdbAccessToken } from '../utils/config';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_PAGE,
  DEFAULT_REGION,
} from '../utils/constants';
import type {
  MovieDetails,
  MoviesApiResponse,
  TmdbMovieDetails,
  TmdbMoviesRawResponse,
} from '../types/MoviesTypes';

export { createMovieQueryParams } from '../utils/movie-query-params';

/**
 * Registers the movies API routes (popular movies and movie details) on the given Express application instance.
 * @param app - The Express application instance to register the movies API routes on.
 */
export function registerMoviesApi(app: Express, database: DatabaseSync): void {
  app.get(
    '/api/discover/movies',
    async (req: express.Request, res: express.Response) => {
      const { year } = req.query;
      const releaseYear =
        typeof year === 'string' && /^\d{4}$/.test(year)
          ? Number(year)
          : Number.NaN;

      if (!Number.isInteger(releaseYear) || releaseYear < 1000) {
        res.status(400).json({
          error: 'year must be a four-digit year between 1000 and 9999',
        });
        return;
      }

      const optionalString = (value: unknown, fallback: string): string =>
        typeof value === 'string' && value.length > 0 ? value : fallback;
      const queryParams = new URLSearchParams({
        primary_release_year: String(releaseYear),
        language: optionalString(req.query.language, DEFAULT_LANGUAGE),
        page: optionalString(req.query.page, String(DEFAULT_PAGE)),
        region: optionalString(req.query.region, DEFAULT_REGION),
      });

      try {
        const response = await fetch(
          `https://api.themoviedb.org/3/discover/movie?${queryParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${tmdbAccessToken}`,
              'Content-Type': 'application/json;charset=utf-8',
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `TMDB API request failed with status ${response.status}`,
          );
        }

        const rawData = (await response.json()) as TmdbMoviesRawResponse;
        const data: MoviesApiResponse = {
          page: rawData.page,
          results: rawData.results.map(toSupportedMovie),
          total_pages: rawData.total_pages,
          total_results: rawData.total_results,
        };

        res.json(data);
      } catch (error) {
        console.error('Error discovering movies:', error);
        res.status(500).json({ error: 'Failed to discover movies' });
      }
    },
  );

  // Define a route handler for fetching popular movies from TMDB API
  app.get(
    '/api/movies/popular',
    async (_req: express.Request, res: express.Response) => {
      try {
        // Create the query parameters for the TMDB API request
        const queryParams = createMovieQueryParams(_req.query);

        // log the query parameters for debugging purposes
        console.log('Query Params:', queryParams.toString());

        const response = await fetch(
          `https://api.themoviedb.org/3/movie/popular?${queryParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${tmdbAccessToken}`,
              'Content-Type': 'application/json;charset=utf-8',
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `TMDB API request failed with status ${response.status}`,
          );
        }

        // Parse the raw response from the TMDB API
        const rawData = (await response.json()) as TmdbMoviesRawResponse;

        // Transform the raw data into the supported format for our application
        const data: MoviesApiResponse = {
          page: rawData.page,
          results: rawData.results.map(toSupportedMovie),
          total_pages: rawData.total_pages,
          total_results: rawData.total_results,
        };

        res.json(data);
      } catch (error) {
        console.error('Error fetching popular movies:', error);
        res.status(500).json({ error: 'Failed to fetch popular movies' });
      }
    },
  );

  // Define a route handler for fetching movie details by ID from TMDB API
  app.get(
    '/api/movies/:id',
    async (_req: express.Request, res: express.Response) => {
      // Extract the movie ID from the request parameters
      const movieId = _req.params.id;

      // Create the query parameters for the TMDB API request
      const queryParams = createMovieQueryParams(_req.query);

      // log the query parameters for debugging purposes
      console.log('Query Params:', queryParams.toString());

      try {
        const response = await fetch(
          `https://api.themoviedb.org/3/movie/${movieId}?${queryParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${tmdbAccessToken}`,
              'Content-Type': 'application/json;charset=utf-8',
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `TMDB API request failed with status ${response.status}`,
          );
        }

        // Parse the raw response from the TMDB API
        const rawData = (await response.json()) as TmdbMovieDetails;

        // Transform the raw data into the supported format for our application
        const data: MovieDetails = toSupportedMovieDetails(rawData);
        syncMovieProductionCountries(database, data);

        // Send the transformed data as a JSON response
        res.json(data);
      } catch (error) {
        console.error(`Error fetching movie with ID ${movieId}:`, error);
        res
          .status(500)
          .json({ error: `Failed to fetch movie with ID ${movieId}` });
      }
    },
  );
}
