// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GenreCountWidget from './GenreCountWidget';

afterEach(() => {
  cleanup();
});

describe('GenreCountWidget', () => {
  // The nominal state displays the supplied distinct count and both labels.
  it('renders the number of represented genres', () => {
    // Arrange: provide the precomputed number of distinct genres.
    const props = { status: 'success', genreCount: 19 } as const;

    // Act: render the widget.
    render(<GenreCountWidget {...props} />);

    // Assert: the heading, subtitle, count, and unit are visible.
    expect(
      screen.getByRole('heading', {
        name: 'Genres représentés',
        level: 2,
      }),
    ).toBeTruthy();
    expect(screen.getByText('Diversité du catalogue')).toBeTruthy();
    expect(screen.getByText('19')).toBeTruthy();
    expect(screen.getByText('genres')).toBeTruthy();
  });

  // Zero is a valid count and must not be presented as unavailable data.
  it('renders a valid zero distinctly from missing data', () => {
    // Arrange: provide an actual count of zero.
    const props = { status: 'success', genreCount: 0 } as const;

    // Act: render the widget.
    render(<GenreCountWidget {...props} />);

    // Assert: zero and its unit appear without the unknown-data message.
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getByText('genres')).toBeTruthy();
    expect(screen.queryByText('Nombre de genres inconnu.')).toBeNull();
  });

  // Missing data is not silently converted to a zero count.
  it('renders the unknown state without a numeric fallback', () => {
    // Arrange: prepare a response that has no count.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<GenreCountWidget {...props} />);

    // Assert: the unknown state is announced and no count is displayed.
    expect(screen.getByRole('status').textContent).toBe(
      'Nombre de genres inconnu.',
    );
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('genres')).toBeNull();
  });

  // Loading announces progress and marks the widget as busy.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<GenreCountWidget {...props} />);

    // Assert: progress is visible and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement des genres...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Genres représentés' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // Errors are accessible and allow a caller-provided explanation.
  it('renders default and custom error messages', () => {
    // Arrange: prepare both error variants.
    const defaultError = { status: 'error' } as const;
    const customError = {
      status: 'error',
      message: 'Le catalogue est indisponible.',
    } as const;

    // Act: render and check each error variant.
    const { unmount } = render(<GenreCountWidget {...defaultError} />);
    const defaultMessage = screen.getByRole('alert').textContent;
    unmount();
    render(<GenreCountWidget {...customError} />);

    // Assert: both variants expose the expected alert text.
    expect(defaultMessage).toBe('Impossible de charger le nombre de genres.');
    expect(screen.getByRole('alert').textContent).toBe(
      'Le catalogue est indisponible.',
    );
  });
});
