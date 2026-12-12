import MovieRail from './MovieRail';
import { useAppContext } from '../context/AppContext';

export default function FeaturedSection() {
  const { shows } = useAppContext();
  return <MovieRail movies={shows} />;
}
