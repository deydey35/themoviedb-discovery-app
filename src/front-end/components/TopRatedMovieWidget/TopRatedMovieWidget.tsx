import { useState } from 'react';
import type { Movie } from '../../../back-end/types/MoviesTypes';
import './TopRatedMovieWidget.css';

/** Movie fields needed to display the top-rated film. */
export type TopRatedMovie = Pick<
  Movie,
  'title' | 'vote_average'
> & {
  /** Release date, or null when TMDB has no known date. */
  release_date: string | null;
  /** TMDB poster path, or null when no poster is available. */
  poster_path: string | null;
};

/** Status and selected movie supplied to the top-rated movie widget. */
export type TopRatedMovieWidgetProps =
  | { status: 'loading' }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    }
  | {
      status: 'success';
      /** Highest-rated movie selected by the caller. */
      movie: TopRatedMovie;
    };

function TopRatedMovieCard({ movie }: { movie: TopRatedMovie }) {
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);
  const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w185${movie.poster_path}`
    : null;
  const yearCandidate = movie.release_date?.slice(0, 4) ?? '';
  const releaseYear = /^\d{4}$/.test(yearCandidate)
    ? yearCandidate
    : 'Année inconnue';
  const rating = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(movie.vote_average);

  return (
    <div className="top-rated-movie">
      {posterUrl && failedPosterUrl !== posterUrl ? (
        <img
          className="top-rated-movie__poster"
          src={posterUrl}
          alt={`Affiche de ${movie.title}`}
          onError={() => setFailedPosterUrl(posterUrl)}
        />
      ) : (
        <div
          className="top-rated-movie__poster top-rated-movie__poster--fallback"
          role="img"
          aria-label={`Affiche indisponible pour ${movie.title}`}
        >
          <span aria-hidden="true">Affiche indisponible</span>
        </div>
      )}
      <div className="top-rated-movie__details">
        <h3 className="top-rated-movie__title">{movie.title}</h3>
        <p className="top-rated-movie__year">{releaseYear}</p>
        <p
          className="top-rated-movie__rating"
          aria-label={`Note ${rating} sur 10`}
        >
          {rating} / 10
        </p>
      </div>
    </div>
  );
}

export default function TopRatedMovieWidget(props: TopRatedMovieWidgetProps) {
  const content =
    props.status === 'loading' ? (
      <p className="top-rated-movie-widget__message" role="status">
        Chargement du film le mieux noté...
      </p>
    ) : props.status === 'empty' ? (
      <p className="top-rated-movie-widget__message" role="status">
        Aucun film noté disponible.
      </p>
    ) : props.status === 'error' ? (
      <p className="top-rated-movie-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le film le mieux noté.'}
      </p>
    ) : (
      <TopRatedMovieCard movie={props.movie} />
    );

  return (
    <article
      className={`top-rated-movie-widget top-rated-movie-widget--${props.status}`}
      aria-label="Film le mieux noté"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="top-rated-movie-widget__heading">Film le mieux noté</h2>
      {content}
    </article>
  );
}
