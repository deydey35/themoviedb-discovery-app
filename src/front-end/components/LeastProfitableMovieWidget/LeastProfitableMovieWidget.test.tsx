// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import LeastProfitableMovieWidget from './LeastProfitableMovieWidget';

afterEach(() => {
  cleanup();
});

describe('LeastProfitableMovieWidget', () => {
  // The card preserves the negative sign and formats ROI on a 100-point scale.
  it('renders a negative ROI percentage with two decimals', () => {
    // Arrange: provide the selected movie and precomputed negative ROI.
    const props = {
      status: 'success',
      movie: {
        title: 'Film à perte totale',
        release_date: '2022-10-07',
        poster_path: '/film-loss.jpg',
        roiPercentage: -100,
      },
    } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: movie metadata and the negative percentage are displayed.
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Film le moins rentable',
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Affiche de Film à perte totale' }),
    ).toBeTruthy();
    expect(screen.getByText('Film à perte totale')).toBeTruthy();
    expect(screen.getByText('2022')).toBeTruthy();
    expect(screen.getByText('-100,00')).toBeTruthy();
    expect(screen.getByText('%')).toBeTruthy();
  });

  // Zero is a valid known ROI and remains distinct from an unknown ROI.
  it('displays a zero ROI as a valid percentage', () => {
    // Arrange: provide a movie whose supplied ROI is exactly zero.
    const props = {
      status: 'success',
      movie: {
        title: 'Film à ROI nul',
        release_date: '2020-03-13',
        poster_path: null,
        roiPercentage: 0,
      },
    } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: zero has two decimals and is not rendered as unknown.
    expect(screen.getByText('0,00')).toBeTruthy();
    expect(screen.getByText('%')).toBeTruthy();
    expect(screen.queryByText('ROI inconnu')).toBeNull();
  });

  // Missing values and non-finite numbers are shown as unknown, never as zero.
  it('renders fallbacks for unknown ROI, poster, and year', () => {
    // Arrange: provide a movie with unavailable metadata and ROI.
    const props = {
      status: 'success',
      movie: {
        title: 'Film sans données',
        release_date: null,
        poster_path: null,
        roiPercentage: null,
      },
    } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: all missing values receive explicit fallbacks.
    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour Film sans données',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Année inconnue')).toBeTruthy();
    expect(screen.getByText('ROI inconnu')).toBeTruthy();
    expect(screen.queryByText('0,00')).toBeNull();
  });

  // A non-finite numeric ROI is treated as unknown instead of being displayed.
  it('does not display a non-finite ROI value', () => {
    // Arrange: provide a movie with an invalid ROI value.
    const props = {
      status: 'success',
      movie: {
        title: 'Film avec ROI invalide',
        release_date: '2022-01-01',
        poster_path: null,
        roiPercentage: Number.NaN,
      },
    } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: the invalid value uses the unknown state rather than NaN.
    expect(screen.getByText('ROI inconnu')).toBeTruthy();
    expect(screen.queryByText('NaN')).toBeNull();
  });

  // An inaccessible poster is replaced by a labeled image fallback.
  it('replaces an unavailable poster after an image loading failure', () => {
    // Arrange: provide a movie with a poster URL.
    const props = {
      status: 'success',
      movie: {
        title: 'Film avec affiche en erreur',
        release_date: '2020-03-04',
        poster_path: '/unavailable.jpg',
        roiPercentage: -10,
      },
    } as const;
    render(<LeastProfitableMovieWidget {...props} />);

    // Act: simulate the browser reporting a poster loading error.
    fireEvent.error(
      screen.getByRole('img', {
        name: 'Affiche de Film avec affiche en erreur',
      }),
    );

    // Assert: the image is replaced with an accessible placeholder.
    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour Film avec affiche en erreur',
      }),
    ).toBeTruthy();
  });

  // The empty state communicates that no movie meets the eligibility rules.
  it('renders the no-eligible-movie state', () => {
    // Arrange: prepare a catalogue without eligible movies.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: the empty result is announced accessibly.
    expect(screen.getByRole('status').textContent).toBe(
      'Aucun film éligible au calcul du ROI.',
    );
  });

  // Loading progress is announced accessibly.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<LeastProfitableMovieWidget {...props} />);

    // Assert: the status is visible and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement du film le moins rentable...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Film le moins rentable' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // Default and caller-provided errors are announced accessibly.
  it('renders default and custom error messages', () => {
    // Arrange: prepare the default and custom error states.
    const defaultError = { status: 'error' } as const;
    const customError = {
      status: 'error',
      message: 'Le classement des pertes est indisponible.',
    } as const;

    // Act: render each error state.
    const { unmount } = render(
      <LeastProfitableMovieWidget {...defaultError} />,
    );
    const defaultMessage = screen.getByRole('alert').textContent;
    unmount();
    render(<LeastProfitableMovieWidget {...customError} />);

    // Assert: both messages are announced to assistive technology.
    expect(defaultMessage).toBe(
      'Impossible de charger le film le moins rentable.',
    );
    expect(screen.getByRole('alert').textContent).toBe(
      'Le classement des pertes est indisponible.',
    );
  });
});
