import './MovieCountWidget.css';

export type MovieCountWidgetProps =
  | { status: 'loading' }
  | { status: 'success'; count: number }
  | { status: 'empty' }
  | { status: 'error'; message?: string };

export default function MovieCountWidget(props: MovieCountWidgetProps) {
  const content =
    props.status === 'loading' ? (
      <p className="movie-count-widget__message" role="status">
        Chargement des films...
      </p>
    ) : props.status === 'success' ? (
      <>
        <p className="movie-count-widget__count">
          {new Intl.NumberFormat('fr-FR').format(props.count)}
        </p>
        <p className="movie-count-widget__message">films disponibles</p>
      </>
    ) : props.status === 'empty' ? (
      <p className="movie-count-widget__message" role="status">
        Aucun film disponible pour le moment.
      </p>
    ) : (
      <p className="movie-count-widget__message" role="alert">
        {props.message ?? 'Impossible de charger le nombre de films.'}
      </p>
    );

  return (
    <article
      className={`movie-count-widget movie-count-widget--${props.status}`}
      aria-label="Films en base"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="movie-count-widget__title">Films en base</h2>
      {content}
    </article>
  );
}
