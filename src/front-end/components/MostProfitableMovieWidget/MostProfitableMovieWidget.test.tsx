// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MostProfitableMovieWidget from './MostProfitableMovieWidget';

afterEach(() => {
  cleanup();
});

describe('MostProfitableMovieWidget', () => {
  // The card displays the caller-supplied ROI as a French percentage.
  it('renders the movie and its ROI with two decimal places', () => {
    // Arrange: provide the selected movie and precomputed ROI.
    const props = {
      status: 'success',
      movie: {
        title: 'Le Retour du roi',
        release_date: '2003-12-17',
        poster_path: '/return-of-the-king.jpg',
        roiPercentage: 69667.36,
      },
    } as const;

    // Act: render the widget.
    render(<MostProfitableMovieWidget {...props} />);

    // Assert: movie metadata and the localized percentage are displayed.
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Film le plus rentable',
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Affiche de Le Retour du roi' }),
    ).toBeTruthy();
    expect(screen.getByText('Le Retour du roi')).toBeTruthy();
    expect(screen.getByText('2003')).toBeTruthy();
    expect(screen.getByText(/69\s667,36/)).toBeTruthy();
    expect(screen.getByText('%')).toBeTruthy();
  });

  // Unknown ROI and movie metadata are not displayed as zero or fabricated values.
  it('renders fallbacks for unknown ROI, poster, and release year', () => {
    // Arrange: provide a long-titled movie with unavailable metadata.
    const props = {
      status: 'success',
      movie: {
        title:
          'Un film au titre particulièrement long qui doit rester lisible sur mobile',
        release_date: null,
        poster_path: null,
        roiPercentage: null,
      },
    } as const;

    // Act: render the widget.
    render(<MostProfitableMovieWidget {...props} />);

    // Assert: unknown values have explicit fallbacks instead of zero.
    expect(
      screen.getByRole('img', {
        name: `Affiche indisponible pour ${props.movie.title}`,
      }),
    ).toBeTruthy();
    expect(screen.getByText('Année inconnue')).toBeTruthy();
    expect(screen.getByText('ROI inconnu')).toBeTruthy();
    expect(screen.queryByText('0,00')).toBeNull();
  });

  // Invalid non-finite values are treated as unknown, not displayed as numbers.
  it('does not display a non-finite ROI value', () => {
    // Arrange: provide a selected movie with an invalid ROI value.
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
    render(<MostProfitableMovieWidget {...props} />);

    // Assert: the invalid value uses the unknown state rather than NaN.
    expect(screen.getByText('ROI inconnu')).toBeTruthy();
    expect(screen.queryByText('NaN')).toBeNull();
  });

  // A poster that fails to load is replaced by an accessible fallback.
  it('replaces an unavailable poster after an image loading failure', () => {
    // Arrange: provide a movie with a poster URL.
    const props = {
      status: 'success',
      movie: {
        title: 'Film avec affiche en erreur',
        release_date: '2020-03-04',
        poster_path: '/unavailable.jpg',
        roiPercentage: 10,
      },
    } as const;
    render(<MostProfitableMovieWidget {...props} />);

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

  // No eligible movie is distinct from a movie whose ROI is unknown.
  it('renders the no-eligible-movie state', () => {
    // Arrange: prepare a catalogue without eligible movies.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<MostProfitableMovieWidget {...props} />);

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
    render(<MostProfitableMovieWidget {...props} />);

    // Assert: the status is visible and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement du film le plus rentable...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Film le plus rentable' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // A failed request is exposed as an accessible alert.
  it('renders default and custom error messages', () => {
    // Arrange: prepare the default and custom error states.
    const defaultError = { status: 'error' } as const;
    const customError = {
      status: 'error',
      message: 'Le classement de rentabilité est indisponible.',
    } as const;

    // Act: render each error state.
    const { unmount } = render(<MostProfitableMovieWidget {...defaultError} />);
    const defaultMessage = screen.getByRole('alert').textContent;
    unmount();
    render(<MostProfitableMovieWidget {...customError} />);

    // Assert: both messages are announced to assistive technology.
    expect(defaultMessage).toBe(
      'Impossible de charger le film le plus rentable.',
    );
    expect(screen.getByRole('alert').textContent).toBe(
      'Le classement de rentabilité est indisponible.',
    );
  });
});
