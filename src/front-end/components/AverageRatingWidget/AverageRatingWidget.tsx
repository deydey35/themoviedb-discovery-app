import './AverageRatingWidget.css';

/** Describes the state and supplied simple average displayed by the widget. */
export type AverageRatingWidgetProps =
  | { status: 'loading' }
  | {
      status: 'success';
      /** Simple average supplied by the caller; this component does not compute it. */
      averageRating: number;
    }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    };

export default function AverageRatingWidget(props: AverageRatingWidgetProps) {
  const formattedRating =
    props.status === 'success'
      ? new Intl.NumberFormat('fr-FR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(props.averageRating)
      : null;

  const content =
    props.status === 'loading' ? (
      <p className="average-rating-widget__message" role="status">
        Chargement de la note moyenne...
      </p>
    ) : props.status === 'success' ? (
      <p className="average-rating-widget__value">
        <span>{formattedRating}</span>
        <span className="average-rating-widget__scale">/ 10</span>
      </p>
    ) : props.status === 'empty' ? (
      <p className="average-rating-widget__message" role="status">
        Aucune note disponible.
      </p>
    ) : (
      <p className="average-rating-widget__message" role="alert">
        {props.message ?? 'Impossible de charger la note moyenne.'}
      </p>
    );

  return (
    <article
      className={`average-rating-widget average-rating-widget--${props.status}`}
      aria-label="Note moyenne"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="average-rating-widget__title">Note moyenne</h2>
      {content}
    </article>
  );
}
