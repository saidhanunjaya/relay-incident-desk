import { useEffect, useRef, useState } from 'react';

export default function useDesk(api) {
  const [data, setData] = useState({ services: [], incidents: [] });
  const [updated, setUpdated] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, notify] = useState('');
  const channel = useRef(null);
  const request = useRef(0);

  async function refresh(silent = false) {
    const current = ++request.current;
    if (!silent) setLoading(true);
    try {
      const snapshot = await api('desk');
      if (current !== request.current) return;
      setData(snapshot);
      setUpdated(new Date());
      setError('');
    } catch {
      if (current === request.current)
        setError(
          'Refresh failed. Check the server and try again. Displayed data may be out of date.',
        );
    } finally {
      if (current === request.current) setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
    const background = () => {
      if (!document.hidden) refresh(true);
    };
    const timer = setInterval(background, 30000);
    document.addEventListener('visibilitychange', background);
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('relay-desk');
      channel.current.onmessage = () => refresh(true);
    }
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', background);
      channel.current?.close();
      request.current++;
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  function saved(message) {
    notify(message);
    channel.current?.postMessage('changed');
    return refresh();
  }
  return { data, updated, error, loading, refresh, saved, toast, notify };
}
