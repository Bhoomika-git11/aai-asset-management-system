import { useState, useEffect } from 'react';
import api from '../services/api';

export default function useFetch(url, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(url);
      setData(res.success ? res.data : res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (url) fetchData(); }, [url, ...deps]);

  return { data, loading, error, refetch: fetchData };
}
