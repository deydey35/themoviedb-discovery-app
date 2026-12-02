// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MovieCountWidget from './MovieCountWidget';

afterEach(() => {
  cleanup();
});

describe('MovieCountWidget', () => {
  // Loading communicates progress and marks the widget as busy.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<MovieCountWidget {...props} />);

    // Assert: the status message is visible and the widget is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement des films...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Films en base' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // A successful load displays the localized count.
  it('renders the available movie count', () => {
    // Arrange: provide a successful count.
    const props = { status: 'success', count: 128 } as const;

    // Act: render the widget.
    render(<MovieCountWidget {...props} />);

    // Assert: the heading and count are displayed.
    expect(
      screen.getByRole('heading', { name: 'Films en base', level: 2 }),
    ).toBeTruthy();
    expect(screen.getByText('128')).toBeTruthy();
    expect(screen.getByText('films disponibles')).toBeTruthy();
  });

  // An empty catalogue has a distinct status message.
  it('renders the empty state', () => {
    // Arrange: prepare an empty catalogue.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<MovieCountWidget {...props} />);

    // Assert: the empty-state message is announced as a status.
    expect(screen.getByRole('status').textContent).toBe(
      'Aucun film disponible pour le moment.',
    );
  });

  // A failed load displays the default alert when no message is provided.
  it('renders the default error message', () => {
    // Arrange: prepare an error without a custom message.
    const props = { status: 'error' } as const;

    // Act: render the widget.
    render(<MovieCountWidget {...props} />);

    // Assert: the default error is announced.
    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger le nombre de films.',
    );
  });

  // A supplied error message replaces the default alert text.
  it('renders a custom error message', () => {
    // Arrange: provide the error returned by the caller.
    const props = {
      status: 'error',
      message: 'La base de données est indisponible.',
    } as const;

    // Act: render the widget.
    render(<MovieCountWidget {...props} />);

    // Assert: the caller's message is announced.
    expect(screen.getByRole('alert').textContent).toBe(
      'La base de données est indisponible.',
    );
  });
});
