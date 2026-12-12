import { useCallback, useEffect, useState } from 'react';
import { Check, X, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import Title from '../../components/admin/Title';

export default function TheatreRequests() {
  const { axios, token } = useAppContext();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const { data } = await axios.get('/api/theatres/requests', {
          headers: { Authorization: 'Bearer ' + token },
          signal,
        });
        if (!data.success || !Array.isArray(data.theatres))
          throw new Error(data.message || 'Could not load requests');
        if (!signal?.aborted) setRequests(data.theatres);
      } catch (e) {
        if (!signal?.aborted) setError(e.response?.data?.message || e.message);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [axios, token],
  );
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);
  async function review(t, status) {
    if (status === 'rejected' && !window.confirm('Reject the request for ' + t.name + '?'))
      return;
    setBusy(t._id);
    try {
      const { data } = await axios.patch(
        '/api/theatres/' + t._id + '/review',
        { status },
        { headers: { Authorization: 'Bearer ' + token } },
      );
      if (!data.success) throw new Error(data.message);
      setRequests((list) => list.filter((item) => item._id !== t._id));
      toast.success(t.name + ' ' + status);
    } catch (e) {
      toast.error(e.response?.data?.message || e.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <section className="max-w-4xl">
      <Title text1="Theatre" text2="Requests" />
      <div className="my-6 flex items-center justify-between gap-3">
        <h2 className="text-sm text-zinc-300">
          Pending approval {!loading && !error && '(' + requests.length + ')'}
        </h2>
        <button
          disabled={loading || !!busy}
          onClick={() => load()}
          className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-sm"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>
      {loading ? (
        <p role="status">Loading requests…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : requests.length === 0 ? (
        <p className="rounded-xl border border-white/10 p-6 text-zinc-400">
          No pending theatre requests.
        </p>
      ) : (
        requests.map((t) => (
          <article
            key={t._id}
            className="mb-4 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            <div className="min-w-0 break-words">
              <h3 className="font-semibold">
                {t.name} · {t.city}
              </h3>
              <p className="my-2 text-sm text-zinc-300">
                {t.address} · {t.pincode}{' '}
                {t.mapsUrl && (
                  <a className="underline" href={t.mapsUrl} target="_blank" rel="noreferrer">
                    Map
                  </a>
                )}
              </p>
              <p className="text-sm text-zinc-400">
                Requested by {t.createdBy?.name || 'Unknown admin'} · {t.createdBy?.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <button
                disabled={!!busy}
                onClick={() => review(t, 'approved')}
                className="flex items-center gap-1 rounded-full bg-primary px-4 py-2 disabled:opacity-50"
              >
                <Check size={16} />
                Approve
              </button>
              <button
                disabled={!!busy}
                onClick={() => review(t, 'rejected')}
                className="flex items-center gap-1 rounded-full border border-white/20 px-4 py-2 disabled:opacity-50"
              >
                <X size={16} />
                Reject
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
