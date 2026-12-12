import { useEffect, useMemo, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import MovieCard from './MovieCard';
import BlurCircle from './BlurCircle';
import { Link } from 'react-router-dom';

const control =
  'grid size-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 transition hover:bg-primary focus-visible:ring-2 focus-visible:ring-primary';
export default function MovieRail({ movies, upcoming = false }) {
  const title = upcoming ? 'Upcoming Movies' : 'Featured Movies';
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const looping = movies.length > 1;
  const autoplay = useMemo(
    () =>
      Autoplay({
        delay: 4500,
        playOnInit: false,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
        stopOnFocusIn: true,
      }),
    [],
  );
  const [ref, api] = useEmblaCarousel(
    { align: 'start', loop: true, slidesToScroll: 1 },
    looping && !paused ? [autoplay] : [],
  );
  useEffect(() => {
    if (!api || !looping || paused) return;
    autoplay.play();
    return () => autoplay.stop();
  }, [api, autoplay, looping, paused, movies]);
  if (!movies.length) return null;
  // Keep at least five slides for a seamless loop with four visible cards.
  const count = looping ? Math.ceil(5 / movies.length) : 1;
  return (
    <section
      aria-label={title}
      aria-roledescription="carousel"
      className="relative overflow-hidden px-5 py-9 md:px-16 md:py-12 lg:px-24 xl:px-36"
    >
      <BlurCircle top="-40px" right="-80px" />
      <div className="relative mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            {upcoming ? 'Coming Soon' : 'Now Playing'}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {!upcoming && (
            <Link
              className="mr-3 hidden text-sm text-zinc-300 hover:text-white sm:block"
              to="/movies"
            >
              View all
            </Link>
          )}
          {looping && (
            <>
              <button
                className={control}
                aria-label="Previous movie"
                onClick={() => api?.scrollPrev()}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className={control}
                aria-label={paused ? 'Play carousel' : 'Pause carousel'}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>
              <button
                className={control}
                aria-label="Next movie"
                onClick={() => api?.scrollNext()}
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="overflow-hidden py-2" ref={ref}>
        <div className="-ml-4 flex touch-pan-y">
          {Array.from({ length: count }, (_, copy) =>
            movies.map((movie) => (
              <div
                className="flex min-w-0 shrink-0 grow-0 basis-[78%] pl-4 min-[460px]:basis-1/2 md:basis-1/3 lg:basis-1/4 [&>article]:max-w-none"
                key={copy + '-' + movie._id}
              >
                <MovieCard
                  movie={movie}
                  actionLabel={upcoming ? 'View Details' : 'Buy Tickets'}
                />
              </div>
            )),
          )}
        </div>
      </div>
    </section>
  );
}
