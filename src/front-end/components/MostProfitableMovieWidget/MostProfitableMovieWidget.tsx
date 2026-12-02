import { useState } from 'react';
import './MostProfitableMovieWidget.css';

/** Movie data needed to display the caller-selected highest ROI. */
export interface MostProfitableMovie {
  title: string;
  release_date: string | null;
  poster_path: string | null;
  /** ROI percentage supplied by the caller; this widget does not calculate it. */
  roiPercentage: number | null;
}

/** Status and selected movie supplied to the most-profitable widget. */
export type MostProfitableMovieWidgetProps =
  | { status: 'loading' }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    }
  | {
      status: 'success';
      /** Highest-ROI movie selected by the caller. */
      movie: MostProfitableMovie;
    };

function MostProfitableMovieCard({ movie }: { movie: MostProfitableMovie }) {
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
    <div className="most-profitable-movie">
      {posterUrl && failedPosterUrl !== posterUrl ? (
        <img
          className="most-profitable-movie__poster"
          src={posterUrl}
          alt={`Affiche de ${movie.title}`}
          onError={() => setFailedPosterUrl(posterUrl)}
        />
      ) : (
        <div
          className="most-profitable-movie__poster most-profitable-movie__poster--fallback"
          role="img"
          aria-label={`Affiche indisponible pour ${movie.title}`}
        >
          <span aria-hidden="true">Affiche indisponible</span>
        </div>
      )}
      <div className="most-profitable-movie__details">
        <h3 className="most-profitable-movie__title">{movie.title}</h3>
        <p className="most-profitable-movie__year">{releaseYear}</p>
        <p className="most-profitable-movie__roi">
          {roi === null ? (
            <span>ROI inconnu</span>
          ) : (
            <>
              <span>{roi}</span>
              <span className="most-profitable-movie__unit">%</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default function MostProfitableMovieWidget(
  props: MostProfitableMovieWidgetProps,
) {
  const content =
    props.status === 'loading' ? (
      <p className="most-profitable-movie-widget__message" role="status">
        Chargement du film le plus rentable...
      </p>
    ) : props.status === 'empty' ? (
      <p className="most-profitable-movie-widget__message" role="status">
        Aucun film éligible au calcul du ROI.
      </p>
    ) : props.status === 'error' ? (
      <p className="most-profitable-movie-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le film le plus rentable.'}
      </p>
    ) : (
      <MostProfitableMovieCard movie={props.movie} />
    );

  return (
    <article
      className={`most-profitable-movie-widget most-profitable-movie-widget--${props.status}`}
      aria-label="Film le plus rentable"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="most-profitable-movie-widget__heading">
        Film le plus rentable
      </h2>
      {content}
    </article>
  );
}
