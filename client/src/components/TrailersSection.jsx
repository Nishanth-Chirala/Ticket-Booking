import { useEffect, useMemo, useState } from 'react';
import { dummyTrailers } from '../assets/assets';
import BlurCircle from './BlurCircle';
import ReactPlayer from 'react-player';
import { PlayCircleIcon } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const getYouTubeId = (url = '') => {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1);
    }
    if (parsed.searchParams.get('v')) {
      return parsed.searchParams.get('v');
    }
    const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
    return embedMatch?.[1] || '';
  } catch {
    return '';
  }
};

const TrailersSection = () => {
  const { shows, image_base_url } = useAppContext();
  const trailers = useMemo(() => {
    const movieTrailers = shows
      .filter((movie) => movie.trailer_url)
      .slice(0, 5)
      .map((movie) => ({
        title: movie.title,
        image:
          getYouTubeId(movie.trailer_url)
            ? `https://img.youtube.com/vi/${getYouTubeId(movie.trailer_url)}/maxresdefault.jpg`
            : movie.backdrop_path?.startsWith('http')
              ? movie.backdrop_path
              : `${image_base_url}${movie.backdrop_path}`,
        videoUrl: movie.trailer_url,
      }));

    if (movieTrailers.length >= 5) return movieTrailers;

    const existingUrls = new Set(movieTrailers.map((trailer) => trailer.videoUrl));
    const fallbackTrailers = dummyTrailers
      .filter((trailer) => !existingUrls.has(trailer.videoUrl))
      .map((trailer) => ({ ...trailer, title: 'Movie Trailer' }));

    return [...movieTrailers, ...fallbackTrailers].slice(0, 5);
  }, [shows, image_base_url]);

  const [currentTrailer, setCurrentTrailer] = useState(trailers[0]);

  useEffect(() => {
    setCurrentTrailer(trailers[0]);
  }, [trailers]);

  if (!currentTrailer) return null;

  return (
    <section className="overflow-hidden px-6 py-16 md:px-16 md:py-20 lg:px-24 xl:px-44">
      <div className="mx-auto max-w-[960px]">
        <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
          Watch
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-3xl">
          Latest Trailers
        </h2>
      </div>

      <div className="relative mx-auto mt-8 max-w-[960px] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-black/40">
        <BlurCircle top="-100px" right="-100px" />
        <div className="relative aspect-video w-full">
          <ReactPlayer
            url={currentTrailer.videoUrl}
            controls={false}
            width="100%"
            height="100%"
            style={{ position: 'absolute', top: 0, left: 0 }}
          />
        </div>
      </div>

      <div className="group mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-5 md:gap-5">
        {trailers.map((trailer) => (
          <button
            key={`${trailer.title}-${trailer.videoUrl}`}
            type="button"
            className={`relative cursor-pointer overflow-hidden rounded-xl border transition duration-300 ${
              currentTrailer.image === trailer.image
                ? 'border-primary shadow-lg shadow-primary/20'
                : 'border-white/10 opacity-70 hover:opacity-100 hover:-translate-y-0.5 group-hover:opacity-50 hover:!opacity-100'
            }`}
            onClick={() => setCurrentTrailer(trailer)}
          >
            <img
              src={trailer.image}
              alt={`${trailer.title} trailer thumbnail`}
              className="aspect-video h-full w-full object-cover brightness-75"
            />
            <PlayCircleIcon
              strokeWidth={1.6}
              className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow md:size-10"
            />
          </button>
        ))}
      </div>
    </section>
  );
};

export default TrailersSection;
