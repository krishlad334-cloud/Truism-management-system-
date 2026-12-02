import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api';

/**
 * Shared async resource loader that avoids synchronous setState inside effects.
 */
export function useAsyncData(loadFn, fallbackMessage = 'Unable to load data') {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCounter, setReloadCounter] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCounter((count) => count + 1);
  }, []);

  useEffect(() => {
    let active = true;

    Promise.resolve()
      .then(() => loadFn())
      .then((result) => {
        if (active) {
          setData(result);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, fallbackMessage));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadFn, fallbackMessage, reloadCounter]);

  return { data, setData, loading, error, setError, reload };
}
