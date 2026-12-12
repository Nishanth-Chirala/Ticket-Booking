import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BlurCircle from './BlurCircle';
import MovieCard from './MovieCard';
import { useAppContext } from '../context/AppContext';

const UpcomingSection = () => {
  const navigate = useNavigate();
  const { upcomingMovies } = useAppContext();

  if (upcomingMovies.length === 0) return null;

  return (
    <section className="overflow-hidden px-6 py-16 md:px-16 md:py-24 lg:px-24 xl:px-44">
      <div className="relative flex items-end justify-between gap-4 pb-10">
        <BlurCircle top="-40px" right="-80px" />
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            Coming Soon
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-3xl">
            Upcoming Movies
          </h2>
        </div>
        <button
          onClick={() => {
            navigate('/movies');
            scrollTo(0, 0);
          }}
          className="group inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-white"
        >
          View All
          <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {upcomingMovies.slice(0, 4).map((movie) => (
          <MovieCard key={movie._id} movie={movie} actionLabel="View Details" />
        ))}
      </div>
    </section>
  );
};

export default UpcomingSection;
