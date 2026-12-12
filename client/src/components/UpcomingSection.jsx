import MovieRail from './MovieRail';
import { useAppContext } from '../context/AppContext';

export default function UpcomingSection() {
  const { upcomingMovies } = useAppContext();
  return <MovieRail movies={upcomingMovies} upcoming />;
}
