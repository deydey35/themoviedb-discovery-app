// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DashboardSummary } from '../../../back-end/types/DashboardTypes';
import DashboardPage from './DashboardPage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockDashboardResponse(
  summary: DashboardSummary,
  ok = true,
  status = 200,
) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: vi.fn().mockResolvedValue(summary),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('DashboardPage', () => {
  // The page begins loading, then displays each widget with API data.
  it('renders the catalogue dashboard and all populated widgets', async () => {
    // Arrange: prepare a complete catalogue summary.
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
    const fetchMock = mockDashboardResponse(summary);

    // Act: render the page and wait for its catalogue result.
    render(<DashboardPage />);

    expect(screen.getAllByRole('status')).toHaveLength(5);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tableau de bord des films',
      }),
    ).toBeTruthy();
    await screen.findByText('98,5');

    // Assert: all five widgets display the values from the same API response.
    expect(fetchMock).toHaveBeenCalledWith('/api/dashboard');
    expect(
      screen.getByRole('region', { name: 'Indicateurs du catalogue' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('article', { name: 'Films en base' }).textContent,
    ).toContain('2');
    expect(screen.getByText('98,5')).toBeTruthy();
    expect(screen.getByText('Film mieux noté')).toBeTruthy();
    expect(screen.getByText('Drame')).toBeTruthy();
    expect(screen.getByText('9,1 / 10')).toBeTruthy();
  });

  // Zero counts remain visible while absent aggregate values use empty states.
  it('distinguishes zero counts from unavailable dashboard metrics', async () => {
    // Arrange: provide a valid empty-catalogue summary.
    mockDashboardResponse({
      movieCount: 0,
      averageDurationMinutes: null,
      topRatedMovie: null,
      genreCount: 0,
      dominantGenre: null,
    });

    // Act: render the dashboard and wait for the metrics.
    render(<DashboardPage />);
    await screen.findByText('films disponibles');

    // Assert: zeroes are shown only for valid counts; missing metrics stay empty.
    expect(
      screen.getByRole('article', { name: 'Films en base' }).textContent,
    ).toContain('0');
    expect(
      screen.getByRole('article', { name: 'Genres représentés' }).textContent,
    ).toContain('0');
    expect(screen.getByText('Aucune durée de film disponible.')).toBeTruthy();
    expect(screen.getByText('Aucun film noté disponible.')).toBeTruthy();
    expect(screen.getByText('Aucun genre connu.')).toBeTruthy();
  });

  // Failed API responses expose errors in every widget and log the cause.
  it('renders accessible error states when the dashboard API fails', async () => {
    // Arrange: simulate a server error.
    mockDashboardResponse(
      {
        movieCount: 0,
        averageDurationMinutes: null,
        topRatedMovie: null,
        genreCount: 0,
        dominantGenre: null,
      },
      false,
      500,
    );
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Act: render the page and wait for the failed request state.
    render(<DashboardPage />);
    const alerts = await screen.findAllByRole('alert');

    // Assert: each widget exposes an error and the failure is logged.
    expect(alerts).toHaveLength(5);
    expect(errorLog).toHaveBeenCalledWith(
      'Failed to load dashboard summary:',
      new Error('Dashboard API returned status 500'),
    );
  });
});
