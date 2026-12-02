import type { Express, Request, RequestHandler, Response } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DashboardSummary } from '../types/DashboardTypes';
import { registerDashboardApi } from './dashboard-api';

const { getDashboardSummaryMock } = vi.hoisted(() => ({
  getDashboardSummaryMock: vi.fn(),
}));

vi.mock('../database/dashboard-repository', () => ({
  getDashboardSummary: getDashboardSummaryMock,
}));

type RouteHandler = (
  request: Request,
  response: Response,
  next: (error?: unknown) => void,
) => void;

const handlers = new Map<string, RequestHandler>();
const app = {
  get: (path: string, handler: RequestHandler) => handlers.set(path, handler),
} as unknown as Express;
let database: DatabaseSync;

function getHandler(path: string): RouteHandler {
  const handler = handlers.get(path);
  if (!handler) throw new Error(`No handler registered for ${path}`);
  return handler as RouteHandler;
}

function createResponse() {
  const response = { json: vi.fn(), status: vi.fn() };
  response.status.mockReturnValue(response);
  return response as unknown as Response & {
    json: ReturnType<typeof vi.fn>;
    status: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  handlers.clear();
  getDashboardSummaryMock.mockReset();
  database = new DatabaseSync(':memory:');
  registerDashboardApi(app, database);
});

afterEach(() => {
  vi.restoreAllMocks();
  database.close();
});

describe('dashboard API', () => {
  // The endpoint returns the calculated catalogue summary.
  it('returns the dashboard summary as JSON', () => {
    // Arrange: provide a complete summary from the repository.
    const summary: DashboardSummary = {
      movieCount: 2,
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
    };
    getDashboardSummaryMock.mockReturnValue(summary);
    const response = createResponse();

    // Act: invoke the dashboard route.
    getHandler('/api/dashboard')(
      {} as Request,
      response,
      vi.fn(),
    );

    // Assert: the repository result is returned without alteration.
    expect(getDashboardSummaryMock).toHaveBeenCalledWith(database);
    expect(response.json).toHaveBeenCalledWith(summary);
    expect(response.status).not.toHaveBeenCalled();
  });

  // A database failure is logged and returned as an explicit server error.
  it('returns an error response when the repository fails', () => {
    // Arrange: make the repository fail and observe server logging.
    const error = new Error('database unavailable');
    getDashboardSummaryMock.mockImplementation(() => {
      throw error;
    });
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = createResponse();

    // Act: invoke the dashboard route.
    getHandler('/api/dashboard')(
      {} as Request,
      response,
      vi.fn(),
    );

    // Assert: failure is logged and does not produce a success response.
    expect(logError).toHaveBeenCalledWith(
      'Error fetching dashboard summary:',
      error,
    );
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Failed to fetch dashboard summary',
    });
  });
});
