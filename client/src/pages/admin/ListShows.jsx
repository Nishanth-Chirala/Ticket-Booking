import useAdminData, { hasMovie } from './useAdminData';
import Loading from '../../components/Loading';
import Title from '../../components/admin/Title';
import { dateFormat } from '../../lib/dateFormat';

const ListShows = () => {
  const currency = import.meta.env.VITE_CURRENCY || '$';
  const { loading, error, value } = useAdminData('all-shows', 'shows');
  if (loading) return <Loading />;
  if (error) return <p role="alert">Unable to load shows. Please try again.</p>;

  const shows = value.filter(hasMovie);
  return (
    <>
      <Title text1="List" text2="Shows" />

      <div className="mt-8 max-w-4xl overflow-hidden rounded-xl border border-primary/20">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-nowrap">
            <thead>
              <tr className="bg-primary/20 text-left text-sm text-white">
                <th className="p-3 pl-5 font-semibold">Movie Name</th>
                <th className="p-3 font-semibold">Show Time</th>
                <th className="p-3 font-semibold">Total Bookings</th>
                <th className="p-3 font-semibold">Earnings</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {!shows.length && (
                <tr><td className="p-4" colSpan={4}>No shows to display.</td></tr>
              )}
              {shows.map((show, index) => (
                <tr
                  key={index}
                  className="border-t border-primary/15 bg-primary/5 even:bg-primary/10"
                >
                  <td className="min-w-45 p-3 pl-5 font-medium">
                    {show.movie.title}
                    <span className="block whitespace-normal text-xs text-zinc-400">
                      {show.venue}
                    </span>
                  </td>
                  <td className="p-3 text-zinc-300">{dateFormat(show.showDateTime)}</td>
                  <td className="p-3 text-zinc-300">
                    {Object.keys(show.occupiedSeats ?? {}).length}
                  </td>
                  <td className="p-3 font-medium">
                    {currency}
                    {Object.keys(show.occupiedSeats ?? {}).length * (show.showPrice ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
export default ListShows;
