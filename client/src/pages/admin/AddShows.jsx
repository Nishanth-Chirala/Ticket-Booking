import { useEffect, useState } from 'react';
import Loading from '../../components/Loading';
import Title from '../../components/admin/Title';
import { CheckIcon, DeleteIcon, StarIcon } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';
import { getZonedDateTimeInputValue } from '../../lib/timezone';

const AddShows = () => {
  const { axios, token, getToken, user, image_base_url } = useAppContext();

  const [theatres, setTheatres] = useState([]);
  const [theatreId, setTheatreId] = useState('');
  const [screen, setScreen] = useState('');
  const venue = theatres.find((t) => t._id === theatreId);
  useEffect(() => {
    axios
      .get('/api/theatres/mine', { headers: { Authorization: 'Bearer ' + token } })
      .then(({ data }) => {
        if (data.success)
          setTheatres(
            data.theatres.filter((t) => t.isActive && t.status === 'approved' && t.screenCount),
          );
        else toast.error(data.message);
      })
      .catch(() => toast.error('Could not load theatres'));
  }, [axios, token]);
  const currency = import.meta.env.VITE_CURRENCY;

  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [selectedMovies, setSelectedMovies] = useState(null);
  const [dateTimeSelection, setDateTimeSelection] = useState({});
  const [dateTimeInput, setDateTimeInput] = useState('');
  const [showPrice, setShowPrice] = useState('');

  const [addingShow, setAddingShow] = useState(false);
  const minDateTime = getZonedDateTimeInputValue();

  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return;

    const [date, time] = dateTimeInput.split('T');
    if (!date || !time) return;

    if (dateTimeInput < minDateTime) {
      return toast.error('Show date and time cannot be in the past');
    }

    setDateTimeSelection((prev) => {
      const times = prev[date] || [];
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time] };
      }
      return prev;
    });
  };

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time);
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [date]: filteredTimes,
      };
    });
  };

  const handleSubmit = async () => {
    try {
      setAddingShow(true);

      if (
        !venue ||
        !screen ||
        !selectedMovies ||
        Object.keys(dateTimeSelection).length === 0 ||
        !showPrice
      ) {
        return toast('Missing Required Fields');
      }

      const showsInput = Object.entries(dateTimeSelection).flatMap(([date, times]) =>
        times.map((time) => ({
          date,
          time,
        })),
      );

      const payload = {
        theatreId,
        screen: Number(screen),
        movieId: selectedMovies,
        showsInput,
        showPrice: Number(showPrice),
      };

      const { data } = await axios.post('/api/show/add', payload, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        toast.success(data.message);
        setSelectedMovies(null);
        setDateTimeSelection({});
        setShowPrice('');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Submission Error: ', error);
      toast.error(error.response?.data?.message || 'Unable to schedule');
    } finally {
      setAddingShow(false);
    }
  };
  useEffect(() => {
    if (user) {
      fetchNowPlayingMovies();
    }
  }, [user]);

  const fetchNowPlayingMovies = async () => {
    try {
      const { data } = await axios.get('/api/show/now-playing', {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setNowPlayingMovies(data.movies);
      }
    } catch (error) {
      console.error('Error Fetching Movies: ', error);
    }
  };

  return (
    <>
      <Title text1="Add" text2="Shows" />
      <div className="mt-6 flex flex-wrap gap-4">
        <select
          aria-label="Theatre"
          className="max-w-full rounded-lg border border-white/20 bg-zinc-900 p-3"
          value={theatreId}
          onChange={(e) => {
            setTheatreId(e.target.value);
            setScreen('');
          }}
        >
          <option value="">Select theatre</option>
          {theatres.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name} · {t.city} · {t.address}
            </option>
          ))}
        </select>
        <select
          aria-label="Screen"
          disabled={!venue}
          className="rounded-lg border border-white/20 bg-zinc-900 p-3"
          value={screen}
          onChange={(e) => setScreen(e.target.value)}
        >
          <option value="">Select screen</option>
          {Array.from({ length: venue?.screenCount || 0 }, (_, i) => (
            <option key={i} value={i + 1}>
              Screen {i + 1}
            </option>
          ))}
        </select>
      </div>
      {!theatres.length && (
        <p className="mt-3 text-sm text-zinc-400">
          Add a screen to an approved theatre under Theatres first.
        </p>
      )}
      <p className="mt-3 text-sm text-zinc-400">
        Times are in IST. Each selected time uses the same price. Submit separately for
        different prices.
      </p>

      <p className="mt-10 text-lg font-semibold">Now Playing Movies</p>

      {nowPlayingMovies.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-400">
          No now-playing movies are available yet. Add movies from the Movies section first.
        </p>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="mt-4 flex w-max flex-wrap gap-4">
            {nowPlayingMovies.map((movie) => {
              const posterUrl = movie.poster_path?.startsWith('http')
                ? movie.poster_path
                : image_base_url + movie.poster_path;

              return (
                <div
                  key={movie._id}
                  className={`relative max-w-40 cursor-pointer transition ${
                    selectedMovies === movie._id
                      ? 'opacity-100'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                  onClick={() => setSelectedMovies(movie._id)}
                >
                  <div
                    className={`relative overflow-hidden rounded-xl border ${
                      selectedMovies === movie._id
                        ? 'border-primary shadow-lg shadow-primary/20'
                        : 'border-white/10'
                    }`}
                  >
                    <img
                      src={posterUrl}
                      alt={movie.title}
                      className="w-full object-cover brightness-90"
                    />
                    <div className="absolute bottom-0 left-0 flex w-full items-center justify-between bg-black/80 p-2 text-sm backdrop-blur-sm">
                      <p className="flex items-center gap-1 text-zinc-300">
                        <StarIcon className="size-4 fill-primary text-primary" />
                        {Number(movie.vote_average || 0).toFixed(1)}
                      </p>
                      <p className="text-zinc-300">{movie.runtime}m</p>
                    </div>
                  </div>
                  {selectedMovies === movie._id && (
                    <div className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-md bg-primary">
                      <CheckIcon className="size-4 text-white" strokeWidth={2.5} />
                    </div>
                  )}

                  <p className="mt-2 truncate font-medium">{movie.title}</p>
                  <p className="text-sm text-zinc-400">{movie.release_date}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8">
        <label className="mb-2 block text-sm font-medium">Show Price</label>
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface px-3.5 py-2.5">
          <p className="text-sm text-zinc-400">{currency}</p>
          <input
            type="number"
            min={0}
            value={showPrice}
            onChange={(e) => setShowPrice(e.target.value)}
            placeholder="Enter Show Price"
            className="bg-transparent outline-none"
          />
        </div>
      </div>

      <div className="mt-6">
        <label className="mb-2 block text-sm font-medium">Select Date and Time</label>
        <div className="inline-flex gap-3 rounded-xl border border-white/10 bg-surface p-1 pl-3">
          <input
            type="datetime-local"
            min={minDateTime}
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className="rounded-md bg-transparent outline-none"
          />
          <button
            onClick={handleDateTimeAdd}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-dull"
          >
            Add Time
          </button>
        </div>
      </div>

      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 font-semibold">Selected Date-Time</h2>
          <ul className="space-y-3">
            {Object.entries(dateTimeSelection).map(([date, times]) => (
              <li key={date}>
                <div className="font-medium">{date}</div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-sm">
                  {times.map((time) => (
                    <div
                      key={`${date}-${time}`}
                      className="inline-flex items-center rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1"
                    >
                      <span>{time}</span>
                      <DeleteIcon
                        className="ml-2 cursor-pointer text-red-400 transition hover:text-red-300"
                        width={15}
                        onClick={() => handleRemoveTime(date, time)}
                      />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={addingShow}
        className="mt-8 cursor-pointer rounded-full bg-primary px-8 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dull disabled:opacity-60"
      >
        Add Show
      </button>
    </>
  );
};
export default AddShows;
