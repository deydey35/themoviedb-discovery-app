// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import AverageRatingWidget from './AverageRatingWidget';

afterEach(() => {
  cleanup();
});

describe('AverageRatingWidget', () => {
  // The nominal state displays the supplied two-decimal score on a ten-point scale.
  it('formats the supplied simple average in French notation', () => {
    // Arrange: provide the simple average from the caller.
    const props = { status: 'success', averageRating: 6.78 } as const;

    // Act: render the rating widget.
    render(<AverageRatingWidget {...props} />);

    // Assert: the value, scale, and accessible widget label are present.
    expect(screen.getByRole('article', { name: 'Note moyenne' })).toBeTruthy();
    expect(screen.getByText('6,78')).toBeTruthy();
    expect(screen.getByText('/ 10')).toBeTruthy();
  });

  // Loading progress is announced accessibly.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<AverageRatingWidget {...props} />);

    // Assert: the loading message is visible and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement de la note moyenne...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Note moyenne' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // No ratings are distinct from a valid zero average.
  it('renders an empty state without inventing a zero rating', () => {
    // Arrange: prepare a catalogue without available ratings.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<AverageRatingWidget {...props} />);

    // Assert: the empty state is announced and no score is displayed.
    expect(screen.getByRole('status').textContent).toBe(
      'Aucune note disponible.',
    );
    expect(screen.queryByText('0,00')).toBeNull();
    expect(screen.queryByText('/ 10')).toBeNull();
  });

  // A failed request is exposed as an accessible alert.
  it('renders the default error state', () => {
    // Arrange: prepare an error without a custom message.
    const props = { status: 'error' } as const;

    // Act: render the widget.
    render(<AverageRatingWidget {...props} />);

    // Assert: the default error is announced to assistive technology.
    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger la note moyenne.',
    );
  });
});
