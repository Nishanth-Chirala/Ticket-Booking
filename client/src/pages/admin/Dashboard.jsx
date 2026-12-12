import {
  ChartLineIcon,
  CircleDollarSignIcon,
  PlayCircleIcon,
  StarIcon,
  UsersIcon,
} from 'lucide-react';
import useAdminData, { hasMovie } from './useAdminData';
import Loading from '../../components/Loading';
import Title from '../../components/admin/Title';
import BlurCircle from '../../components/BlurCircle';
import { dateFormat } from '../../lib/dateFormat';
import { useAppContext } from '../../context/AppContext';

const Dashboard = () => {
  const currency = import.meta.env.VITE_CURRENCY || '$';
  const { loading, error, value } = useAdminData('dashboard', 'dashBoardData');
  const { image_base_url } = useAppContext();
  if (loading) return <Loading />;
  if (error) return <p role="alert">Unable to load dashboard. Please try again.</p>;

  const dashBoardData = { ...value, activeShows: value.activeShows.filter(hasMovie) };
  const dashBoardCards = [
    {
      title: 'Total Bookings',
      value: dashBoardData.totalBookings || '0',
      icon: ChartLineIcon,
    },
    {
      title: 'Total Revenue',
      value: currency + (dashBoardData.totalRevenue ?? 0),
      icon: CircleDollarSignIcon,
    },
    {
      title: 'Active Shows',
      value: dashBoardData.activeShows.length || '0',
      icon: PlayCircleIcon,
    },
    {
      title: 'Total Users',
      value: dashBoardData.totalUser || '0',
      icon: UsersIcon,
    },
  ];

  return (
    <>
      <Title text1="Admin" text2="Dashboard" />

      <div className="relative mt-8 flex flex-wrap gap-4">
        <BlurCircle top="-100px" left="0px" />
        <div className="flex w-full flex-wrap gap-4">
          {dashBoardCards.map((card, index) => (
            <div
              key={index}
              className="flex w-full max-w-50 items-center justify-between rounded-xl border border-primary/20 bg-primary/10 px-4 py-4"
            >
              <div>
                <h1 className="text-xs font-medium text-zinc-400">{card.title}</h1>
                <p className="mt-1 text-xl font-semibold">{card.value}</p>
              </div>
              <div className="rounded-lg bg-primary/15 p-2">
                <card.icon className="size-5 text-primary" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-12 text-lg font-semibold">Active Shows</p>
      <div className="relative mt-5 flex max-w-5xl flex-wrap gap-5">
        <BlurCircle top="100px" left="-10%" />
        {!dashBoardData.activeShows.length && <p>No active shows.</p>}
        {dashBoardData.activeShows.map((show) => (
          <div
            key={show._id}
            className="w-55 overflow-hidden rounded-xl border border-primary/20 bg-primary/10 pb-3 transition duration-300 hover:-translate-y-1 hover:border-primary/40"
          >
            <img
              src={
                show.movie.poster_path?.startsWith('http')
                  ? show.movie.poster_path
                  : image_base_url + show.movie.poster_path
              }
              alt={show.movie.title}
              className="h-60 w-full object-cover"
            />

            <p className="truncate p-3 pb-1 font-medium">
              {show.movie.title}
              <span className="block whitespace-normal text-xs text-zinc-400">
                {show.venue}
              </span>
            </p>
            <div className="flex items-center justify-between px-3">
              <p className="text-lg font-semibold">
                {currency} {show.showPrice}
              </p>
              <p className="flex items-center gap-1 text-sm text-zinc-400">
                <StarIcon className="size-4 fill-primary text-primary" />
                {Number.isFinite(show.movie.vote_average) ? show.movie.vote_average.toFixed(1) : '—'}
              </p>
            </div>

            <p className="px-3 pt-2 text-sm text-zinc-500">{dateFormat(show.showDateTime)}</p>
          </div>
        ))}
      </div>
    </>
  );
};

export default Dashboard;
