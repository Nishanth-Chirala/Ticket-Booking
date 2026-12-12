import useAdminData, { hasMovie } from './useAdminData';
import Loading from '../../components/Loading';
import Title from '../../components/admin/Title';
import { dateFormat } from '../../lib/dateFormat';

const ListBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY || '$';
  const { loading, error, value } = useAdminData('all-bookings', 'bookings');
  if (loading) return <Loading />;
  if (error) return <p role="alert">Unable to load bookings. Please try again.</p>;

  const bookings = value.filter((item) => hasMovie(item?.show));
  return (
    <>
      <Title text1="List" text2="Bookings" />

      <div className="mt-8 max-w-4xl overflow-hidden rounded-xl border border-primary/20">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-nowrap">
            <thead>
              <tr className="bg-primary/20 text-left text-sm text-white">
                <th className="p-3 pl-5 font-semibold">User Name</th>
                <th className="p-3 font-semibold">Movie Name</th>
                <th className="p-3 font-semibold">Show Time</th>
                <th className="p-3 font-semibold">Seats</th>
                <th className="p-3 font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {!bookings.length && (
                <tr><td className="p-4" colSpan={5}>No bookings to display.</td></tr>
              )}
              {bookings.map((item, index) => (
                <tr
                  key={index}
                  className="border-t border-primary/15 bg-primary/5 even:bg-primary/10"
                >
                  <td className="min-w-45 p-3 pl-5 font-medium">{item.user?.name || 'Unknown user'}</td>
                  <td className="p-3">
                    {item.show.movie.title}
                    <span className="block whitespace-normal text-xs text-zinc-400">
                      {item.show.venue}
                    </span>
                  </td>
                  <td className="p-3 text-zinc-300">{dateFormat(item.show.showDateTime)}</td>
                  <td className="p-3 text-zinc-300">
                    {Array.isArray(item.bookedSeats) ? item.bookedSeats.join(', ') : '—'}
                  </td>
                  <td className="p-3 font-medium">
                    {currency} {item.amount}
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
export default ListBookings;
