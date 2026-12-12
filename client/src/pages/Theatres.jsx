import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
export default function Theatres() {
  const { city, axios } = useAppContext();
  const [list, setList] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    axios
      .get('/api/theatres', { params: { city, schedule: 1 } })
      .then(({ data }) => {
        if (live) setList(data.theatres);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [axios, city]);
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 pt-32">
      <h1 className="mb-8 text-3xl font-semibold">Theatres · {city || 'All cities'}</h1>
      {error
        ? 'Unable to load theatres.'
        : !list
          ? 'Loading…'
          : !list.length
            ? 'No active theatres here. Try another city.'
            : list.map((t) => (
                <article
                  className="mb-5 rounded-2xl border border-white/10 bg-white/5 p-6"
                  key={t._id}
                >
                  <h2 className="text-xl font-semibold">{t.name}</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {t.address}, {t.city} {t.pincode}{' '}
                    {t.mapsUrl && (
                      <a
                        className="ml-2 underline"
                        href={t.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Directions
                      </a>
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {!t.movies.length
                      ? 'No upcoming shows'
                      : t.movies.map((m) => (
                          <Link
                            className="rounded-full border border-primary/50 px-4 py-2 text-sm hover:bg-primary"
                            key={m._id}
                            to={'/movies/' + m._id + '?theatre=' + t._id}
                          >
                            {m.title} →
                          </Link>
                        ))}
                  </div>
                </article>
              ))}
    </main>
  );
}
