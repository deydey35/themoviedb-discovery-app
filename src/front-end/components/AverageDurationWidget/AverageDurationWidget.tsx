import './AverageDurationWidget.css';

/** Describes the display state and value of the average-duration widget. */
export type AverageDurationWidgetProps =
  | { status: 'loading' }
  | {
      status: 'success';
      /** Average of valid movie runtimes, expressed in minutes. */
      averageDurationMinutes: number;
    }
  | { status: 'empty' }
  | {
      status: 'error';
      /** Optional user-facing explanation of the loading failure. */
      message?: string;
    };

export default function AverageDurationWidget(
  props: AverageDurationWidgetProps,
) {
  const formattedDuration =
    props.status === 'success'
      ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(
          props.averageDurationMinutes,
        )
      : null;
  const content =
    props.status === 'loading' ? (
      <p className="average-duration-widget__message" role="status">
        Calcul de la durée moyenne...
      </p>
    ) : props.status === 'success' ? (
      <p className="average-duration-widget__value">
        <span>{formattedDuration}</span>
        <span className="average-duration-widget__unit">min</span>
      </p>
    ) : props.status === 'empty' ? (
      <p className="average-duration-widget__message" role="status">
        Aucune durée de film disponible.
      </p>
    ) : (
      <p className="average-duration-widget__message" role="alert">
        {props.message ?? 'Impossible de charger la durée moyenne.'}
      </p>
    );

  return (
    <article
      className={`average-duration-widget average-duration-widget--${props.status}`}
      aria-label="Durée moyenne"
      aria-busy={props.status === 'loading'}
    >
      <h2 className="average-duration-widget__title">Durée moyenne</h2>
      {content}
    </article>
  );
}
