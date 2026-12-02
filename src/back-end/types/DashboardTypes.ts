export type DashboardSummary = {
  movieCount: number;
  averageDurationMinutes: number | null;
  topRatedMovie: {
    title: string;
    release_date: string | null;
    poster_path: string | null;
    vote_average: number;
  } | null;
  genreCount: number;
  dominantGenre: {
    genreName: string;
    movieCount: number;
  } | null;
};
