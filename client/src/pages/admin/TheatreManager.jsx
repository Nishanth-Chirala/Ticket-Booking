import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import Title from '../../components/admin/Title';

const button =
  'rounded-full bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
export default function TheatreManager() {
  const { axios, token, isOwner } = useAppContext();
  const [mine, setMine] = useState([]);
  const [pending, setPending] = useState([]);
  const [busy, setBusy] = useState(false);
  const api = useCallback(
    async (path, method = 'get', data) => {
      const response = await axios({
        method,
        url: '/api/theatres' + path,
        data,
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!response.data.success) throw new Error(response.data.message);
      return response.data.theatres;
    },
    [axios, token],
  );
  const load = useCallback(async () => {
    try {
      setMine(await api('/mine'));
      if (isOwner) setPending(await api('/requests'));
    } catch (e) {
      toast.error(e.message);
    }
  }, [api, isOwner]);
  useEffect(() => {
    load();
  }, [load]);
  async function save(path, method, data, form) {
    setBusy(true);
    try {
      await api(path, method, data);
      form?.reset();
      toast.success(form && !isOwner ? 'Request sent to owner' : 'Theatre updated');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || e.message);
    } finally {
      setBusy(false);
    }
  }
  const card = (t, review = false) => (
    <article key={t._id} className="my-3 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="font-semibold">
          {t.name} · {t.city}
        </h3>
        <span className="text-sm text-primary capitalize">
          {t.isActive ? t.status : 'Inactive'}
        </span>
      </div>
      <p className="my-2 text-sm text-zinc-400">
        {t.address} · {t.pincode}{' '}
        {t.mapsUrl && (
          <a className="underline" href={t.mapsUrl} target="_blank" rel="noreferrer">
            Map
          </a>
        )}
      </p>
      {review ? (
        <>
          <p className="mb-3 text-sm">
            {t.createdBy?.name} · {t.createdBy?.email}
          </p>
          {['approved', 'rejected'].map((status, i) => (
            <button
              className={button + ' mr-2'}
              key={status}
              disabled={busy}
              onClick={() => save('/' + t._id + '/review', 'patch', { status })}
            >
              {i ? 'Reject' : 'Approve'}
            </button>
          ))}
        </>
      ) : (
        t.status === 'approved' && (
          <div className="flex items-center gap-4 flex-wrap text-sm">
            <span>{t.screenCount} screens</span>
            {t.isActive && (
              <button
                disabled={busy}
                className={button}
                onClick={() => save('/' + t._id + '/screens', 'post')}
              >
                + Add Screen {t.screenCount + 1}
              </button>
            )}
            <button
              disabled={busy}
              className="underline"
              onClick={() => {
                if (
                  !t.isActive ||
                  window.confirm(
                    'Hide this theatre and stop new bookings? Existing tickets remain valid.',
                  )
                )
                  save('/' + t._id + '/active', 'patch', { isActive: !t.isActive });
              }}
            >
              {t.isActive ? 'Deactivate' : 'Reactivate'}
            </button>
          </div>
        )
      )}
    </article>
  );
  return (
    <section className="max-w-4xl">
      <Title text1="Manage" text2="Theatres" />
      {isOwner && (
        <>
          <h2 className="mt-7 font-semibold">Pending requests ({pending.length})</h2>
          {pending.map((t) => card(t, true))}
        </>
      )}
      <form
        className="my-7 grid gap-4 rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save('', 'post', Object.fromEntries(new FormData(e.currentTarget)), e.currentTarget);
        }}
      >
        <p className="sm:col-span-2 text-sm">
          {isOwner
            ? 'Create a theatre and add numbered screens.'
            : 'Request each theatre separately. Add screens after owner approval.'}
        </p>
        {Object.entries({
          name: 'Theatre name',
          city: 'City',
          address: 'Full address',
          pincode: 'Pincode',
          mapsUrl: 'Google Maps link (optional)',
        }).map(([name, label]) => (
          <label key={name} className="text-sm">
            {label}
            <input
              className="mt-1 w-full rounded-lg border border-white/15 bg-zinc-950 p-3"
              name={name}
              required={name !== 'mapsUrl'}
              type={name === 'mapsUrl' ? 'url' : 'text'}
              pattern={name === 'pincode' ? '[1-9][0-9]{5}' : undefined}
            />
          </label>
        ))}
        <button disabled={busy} className={button + ' self-end justify-self-start'}>
          {isOwner ? 'Create theatre' : 'Request approval'}
        </button>
      </form>
      <h2 className="font-semibold">My theatres ({mine.length})</h2>
      {mine.map((t) => card(t))}
    </section>
  );
}
