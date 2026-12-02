import './DominantGenreWidget.css';

/** Describes the state and precomputed result shown by this widget. */
export type DominantGenreWidgetProps =
  | { status: 'loading' }
  | {
      status: 'success';
      /** Genre name selected by the caller as the catalogue's most common. */
      genreName: string;
      /** Number of films already associated with the selected genre. */
      movieCount: number;
    }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    };

export default function DominantGenreWidget(
  props: DominantGenreWidgetProps,
) {
  const content =
    props.status === 'loading' ? (
      <p className="dominant-genre-widget__message" role="status">
        Chargement du genre dominant...
      </p>
    ) : props.status === 'success' ? (
      <>
        <h3 className="dominant-genre-widget__genre">{props.genreName}</h3>
        <p className="dominant-genre-widget__count">
          <span>{props.movieCount}</span>
          <span className="dominant-genre-widget__unit">films</span>
        </p>
      </>
    ) : props.status === 'empty' ? (
      <p className="dominant-genre-widget__message" role="status">
        Aucun genre connu.
      </p>
    ) : (
      <p className="dominant-genre-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le genre dominant.'}
      </p>
    );

  return (
    <article
      className={`dominant-genre-widget dominant-genre-widget--${props.status}`}
      aria-label="Genre dominant"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="dominant-genre-widget__title">Genre dominant</h2>
      {content}
    </article>
  );
}
