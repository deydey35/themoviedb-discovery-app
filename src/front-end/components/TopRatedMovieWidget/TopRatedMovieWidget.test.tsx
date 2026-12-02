// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import TopRatedMovieWidget from './TopRatedMovieWidget';

afterEach(() => {
  cleanup();
});

describe('TopRatedMovieWidget', () => {
  // The nominal card displays the selected movie and its one-decimal rating.
  it('renders the movie details and rating out of ten', () => {
    // Arrange: provide the highest-rated movie.
    const props = {
      status: 'success',
      movie: {
        title: 'Le Voyage extraordinaire',
        release_date: '2024-06-15',
        vote_average: 9.1,
        poster_path: '/example-poster.jpg',
      },
    } as const;

    // Act: render the widget.
    render(<TopRatedMovieWidget {...props} />);

    // Assert: the poster, title, year, and rating are accessible.
    expect(
      screen.getByRole('heading', {
        name: 'Film le mieux noté',
        level: 2,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Affiche de Le Voyage extraordinaire' })
        .getAttribute('src'),
    ).toBe('https://image.tmdb.org/t/p/w185/example-poster.jpg');
    expect(
      screen.getByRole('heading', {
        name: 'Le Voyage extraordinaire',
        level: 3,
      }),
    ).toBeTruthy();
    expect(screen.getByText('2024')).toBeTruthy();
    expect(screen.getByText('9,1 / 10')).toBeTruthy();
  });

  // Missing posters and release years receive explicit, readable fallbacks.
  it('renders fallbacks for a missing poster and unknown year', () => {
    // Arrange: provide a long title with incomplete movie metadata.
    const props = {
      status: 'success',
      movie: {
        title:
          'Un titre particulièrement long qui doit rester lisible sur petit écran',
        release_date: '',
        vote_average: 8.7,
        poster_path: null,
      },
    } as const;

    // Act: render the widget.
    render(<TopRatedMovieWidget {...props} />);

    // Assert: the fallback image, title, and unknown-year label are visible.
    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour Un titre particulièrement long qui doit rester lisible sur petit écran',
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        name: props.movie.title,
        level: 3,
      }),
    ).toBeTruthy();
    expect(screen.getByText('Année inconnue')).toBeTruthy();
  });

  // An image that fails to load is replaced by the same accessible fallback.
  it('replaces an inaccessible poster', () => {
    // Arrange: render a movie with a poster that will fail to load.
    const props = {
      status: 'success',
      movie: {
        title: 'Film avec affiche indisponible',
        release_date: '2023-01-01',
        vote_average: 8.5,
        poster_path: '/unavailable-poster.jpg',
      },
    } as const;
    render(<TopRatedMovieWidget {...props} />);

    // Act: simulate the browser's image loading error.
    fireEvent.error(
      screen.getByRole('img', {
        name: 'Affiche de Film avec affiche indisponible',
      }),
    );

    // Assert: the accessible placeholder replaces the failed image.
    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour Film avec affiche indisponible',
      }),
    ).toBeTruthy();
  });

  // Loading exposes progress to assistive technology.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<TopRatedMovieWidget {...props} />);

    // Assert: the live status is shown and the article is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Chargement du film le mieux noté...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Film le mieux noté' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // No rated movie is distinct from a movie whose score is zero.
  it('renders the empty state without inventing a movie or rating', () => {
    // Arrange: prepare the empty state.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<TopRatedMovieWidget {...props} />);

    // Assert: the status is announced and no rating is shown.
    expect(screen.getByRole('status').textContent).toBe(
      'Aucun film noté disponible.',
    );
    expect(screen.queryByText(/\/ 10/)).toBeNull();
  });

  // Errors are announced with a useful default or caller-supplied message.
  it('renders the error state', () => {
    // Arrange: prepare the default and custom errors.
    const defaultError = { status: 'error' } as const;
    const customError = {
      status: 'error',
      message: 'Le classement est indisponible.',
    } as const;

    // Act: render and check each error state separately.
    const { unmount } = render(<TopRatedMovieWidget {...defaultError} />);
    const defaultMessage = screen.getByRole('alert').textContent;
    unmount();
    render(<TopRatedMovieWidget {...customError} />);

    // Assert: both accessible error messages are displayed.
    expect(defaultMessage).toBe(
      'Impossible de charger le film le mieux noté.',
    );
    expect(screen.getByRole('alert').textContent).toBe(
      'Le classement est indisponible.',
    );
  });
});
