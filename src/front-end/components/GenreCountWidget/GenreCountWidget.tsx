import './GenreCountWidget.css';

/** Describes the display state and distinct genre count for this widget. */
export type GenreCountWidgetProps =
  | { status: 'loading' }
  | {
      status: 'success';
      /** Number of distinct genres, calculated by the caller. */
      genreCount: number;
    }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    };

export default function GenreCountWidget(props: GenreCountWidgetProps) {
  const content =
    props.status === 'loading' ? (
      <p className="genre-count-widget__message" role="status">
        Chargement des genres...
      </p>
    ) : props.status === 'success' ? (
      <p className="genre-count-widget__value">
        <span>{props.genreCount}</span>
        <span className="genre-count-widget__unit">genres</span>
      </p>
    ) : props.status === 'empty' ? (
      <p className="genre-count-widget__message" role="status">
        Nombre de genres inconnu.
      </p>
    ) : (
      <p className="genre-count-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le nombre de genres.'}
      </p>
    );

  return (
    <article
      className={`genre-count-widget genre-count-widget--${props.status}`}
      aria-label="Genres représentés"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="genre-count-widget__title">Genres représentés</h2>
      <p className="genre-count-widget__subtitle">Diversité du catalogue</p>
      {content}
    </article>
  );
}
