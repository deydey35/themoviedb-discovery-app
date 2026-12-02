// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DominantGenreWidget from './DominantGenreWidget';

afterEach(() => {
  cleanup();
});

describe('DominantGenreWidget', () => {
  // The nominal state displays the supplied genre, count, and unit.
  it('renders the dominant genre and its movie count', () => {
    // Arrange: provide the precomputed dominant genre.
    const props = {
      status: 'success',
      genreName: 'Drame',
      movieCount: 322,
    } as const;

    // Act: render the widget.
    render(<DominantGenreWidget {...props} />);

    // Assert: the heading, genre, count, and unit are accessible.
    expect(
      screen.getByRole('heading', { name: 'Genre dominant', level: 2 }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Drame', level: 3 }),
    ).toBeTruthy();
    expect(screen.getByText('322')).toBeTruthy();
    expect(screen.getByText('films')).toBeTruthy();
  });

  // Long genre names remain present instead of being clipped.
  it('renders a long genre name in full', () => {
    // Arrange: prepare a long genre name.
    const genreName =
      'Science-fiction historique et aventures intergalactiques';
    const props = {
      status: 'success',
      genreName,
      movieCount: 322,
    } as const;

    // Act: render the widget.
    render(<DominantGenreWidget {...props} />);

    // Assert: the complete genre name is available to the user.
    expect(
      screen.getByRole('heading', { name: genreName, level: 3 }),
    ).toBeTruthy();
  });

  // Missing genre data does not produce a made-up genre or count.
  it('renders the no-genre state without a fallback count', () => {
    // Arrange: prepare a result with no known genre.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<DominantGenreWidget {...props} />);

    // Assert: the state is announced and no movie count is displayed.
    expect(screen.getByRole('status').textContent).toBe('Aucun genre connu.');
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('films')).toBeNull();
  });

  // Loading announces progress and marks the widget as busy.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<DominantGenreWidget {...props} />);

    // Assert: progress is visible and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement du genre dominant...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Genre dominant' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // Errors are accessible and allow a caller-provided explanation.
  it('renders default and custom error messages', () => {
    // Arrange: prepare both error variants.
    const defaultError = { status: 'error' } as const;
    const customError = {
      status: 'error',
      message: 'Le classement est indisponible.',
    } as const;

    // Act: render and check each error variant.
    const { unmount } = render(<DominantGenreWidget {...defaultError} />);
    const defaultMessage = screen.getByRole('alert').textContent;
    unmount();
    render(<DominantGenreWidget {...customError} />);

    // Assert: both variants expose the expected alert text.
    expect(defaultMessage).toBe('Impossible de charger le genre dominant.');
    expect(screen.getByRole('alert').textContent).toBe(
      'Le classement est indisponible.',
    );
  });
});
