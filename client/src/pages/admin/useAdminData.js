import { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';

export const hasMovie = (show) => Boolean(show?.movie?.title);

export default function useAdminData(endpoint, field) {
  const { axios, token } = useAppContext();
  const [result, setResult] = useState({ loading: true });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult({ loading: true });
    axios.get('/api/admin/' + endpoint, {
      signal,
      headers: { Authorization: 'Bearer ' + token },
    }).then(({ data }) => {
      if (signal.aborted) return;
      const value = data?.[field];
      const rows = field === 'dashBoardData' ? value?.activeShows : value;
      if (!data?.success || !Array.isArray(rows)) {
        setResult({ error: true });
        return;
      }
      setResult({ value });
    }).catch(() => {
      if (!signal.aborted) setResult({ error: true });
    });
    return () => controller.abort();
  }, [axios, token, endpoint, field]);

  return result;
}
