import { useEffect, useState } from 'react';
import type { DashboardSummary } from '../../../back-end/types/DashboardTypes';
import AverageDurationWidget from '../../components/AverageDurationWidget/AverageDurationWidget';
import DominantGenreWidget from '../../components/DominantGenreWidget/DominantGenreWidget';
import GenreCountWidget from '../../components/GenreCountWidget/GenreCountWidget';
import MovieCountWidget from '../../components/MovieCountWidget/MovieCountWidget';
import TopRatedMovieWidget from '../../components/TopRatedMovieWidget/TopRatedMovieWidget';
import './DashboardPage.css';

type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; summary: DashboardSummary };

function renderWidgets(state: DashboardState) {
  if (state.status === 'loading') {
    return (
      <>
        <MovieCountWidget status="loading" />
        <AverageDurationWidget status="loading" />
        <TopRatedMovieWidget status="loading" />
        <GenreCountWidget status="loading" />
        <DominantGenreWidget status="loading" />
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        <MovieCountWidget status="error" />
        <AverageDurationWidget status="error" />
        <TopRatedMovieWidget status="error" />
        <GenreCountWidget status="error" />
        <DominantGenreWidget status="error" />
      </>
    );
  }

  const { summary } = state;
  return (
    <>
      <MovieCountWidget status="success" count={summary.movieCount} />
      {summary.averageDurationMinutes === null ? (
        <AverageDurationWidget status="empty" />
      ) : (
        <AverageDurationWidget
          status="success"
          averageDurationMinutes={summary.averageDurationMinutes}
        />
      )}
      {summary.topRatedMovie === null ? (
        <TopRatedMovieWidget status="empty" />
      ) : (
        <TopRatedMovieWidget
          status="success"
          movie={summary.topRatedMovie}
        />
      )}
      <GenreCountWidget status="success" genreCount={summary.genreCount} />
      {summary.dominantGenre === null ? (
        <DominantGenreWidget status="empty" />
      ) : (
        <DominantGenreWidget
          status="success"
          genreName={summary.dominantGenre.genreName}
          movieCount={summary.dominantGenre.movieCount}
        />
      )}
    </>
  );
}

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>({ status: 'loading' });

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await fetch('/api/dashboard');
        if (!response.ok) {
          throw new Error(
            `Dashboard API returned status ${response.status}`,
          );
        }

        const summary: DashboardSummary = await response.json();
        setState({ status: 'success', summary });
      } catch (error) {
        console.error('Failed to load dashboard summary:', error);
        setState({ status: 'error' });
      }
    };

    void loadDashboard();
  }, []);

  return (
    <main className="app-shell dashboard-page">
      <header className="app-header">
        <h1>Tableau de bord des films</h1>
        <h2>Indicateurs du catalogue synchronisé.</h2>
      </header>
      <section
        className="dashboard-widget-grid"
        aria-label="Indicateurs du catalogue"
      >
        {renderWidgets(state)}
      </section>
    </main>
  );
}
