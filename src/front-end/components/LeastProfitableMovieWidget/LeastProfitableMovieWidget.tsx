import { useState } from 'react';
import './LeastProfitableMovieWidget.css';

/** Movie data needed to display the caller-selected lowest ROI. */
export interface LeastProfitableMovie {
  title: string;
  release_date: string | null;
  poster_path: string | null;
  /** ROI percentage supplied by the caller; this widget does not calculate it. */
  roiPercentage: number | null;
}

/** Status and selected movie supplied to the least-profitable widget. */
export type LeastProfitableMovieWidgetProps =
  | { status: 'loading' }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    }
  | {
      status: 'success';
      /** Lowest-ROI movie selected by the caller. */
      movie: LeastProfitableMovie;
    };

function LeastProfitableMovieCard({ movie }: { movie: LeastProfitableMovie }) {
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);
  const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w185${movie.poster_path}`
    : null;
  const yearCandidate = movie.release_date?.slice(0, 4) ?? '';
  const releaseYear = /^\d{4}$/.test(yearCandidate)
    ? yearCandidate
    : 'Année inconnue';
  const roi =
    movie.roiPercentage !== null && Number.isFinite(movie.roiPercentage)
      ? new Intl.NumberFormat('fr-FR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(movie.roiPercentage)
      : null;

  return (
    <div className="least-profitable-movie">
      {posterUrl && failedPosterUrl !== posterUrl ? (
        <img
          className="least-profitable-movie__poster"
          src={posterUrl}
          alt={`Affiche de ${movie.title}`}
          onError={() => setFailedPosterUrl(posterUrl)}
        />
      ) : (
        <div
          className="least-profitable-movie__poster least-profitable-movie__poster--fallback"
          role="img"
          aria-label={`Affiche indisponible pour ${movie.title}`}
        >
          <span aria-hidden="true">Affiche indisponible</span>
        </div>
      )}
      <div className="least-profitable-movie__details">
        <h3 className="least-profitable-movie__title">{movie.title}</h3>
        <p className="least-profitable-movie__year">{releaseYear}</p>
        <p className="least-profitable-movie__roi">
          {roi === null ? (
            <span>ROI inconnu</span>
          ) : (
            <>
              <span>{roi}</span>
              <span className="least-profitable-movie__unit">%</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default function LeastProfitableMovieWidget(
  props: LeastProfitableMovieWidgetProps,
) {
  const content =
    props.status === 'loading' ? (
      <p className="least-profitable-movie-widget__message" role="status">
        Chargement du film le moins rentable...
      </p>
    ) : props.status === 'empty' ? (
      <p className="least-profitable-movie-widget__message" role="status">
        Aucun film éligible au calcul du ROI.
      </p>
    ) : props.status === 'error' ? (
      <p className="least-profitable-movie-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le film le moins rentable.'}
      </p>
    ) : (
      <LeastProfitableMovieCard movie={props.movie} />
    );

  return (
    <article
      className={`least-profitable-movie-widget least-profitable-movie-widget--${props.status}`}
      aria-label="Film le moins rentable"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="least-profitable-movie-widget__heading">
        Film le moins rentable
      </h2>
      {content}
    </article>
  );
}
