import { useEffect, useState } from 'react';
import { messageOf } from '../core/http';

interface Snapshot<T> {
  scope: string;
  value: T;
}
interface Result<T> {
  last?: Snapshot<T>;
  error?: string;
  request?: object;
  revision?: number;
}

// Use a stable read callback per query. Keep a previous page only inside that filter scope.
export function useRead<T>(
  scope: string,
  read: (signal: AbortSignal) => Promise<T>,
  enabled = true,
  revision = 0,
) {
  const [result, setResult] = useState<Result<T>>({});
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    read(signal)
      .then((value) => {
        if (!signal.aborted) setResult({ last: { scope, value }, request: read, revision });
      })
      .catch((error) => {
        if (!signal.aborted)
          setResult((previous) => ({
            ...previous,
            request: read,
            revision,
            error: messageOf(error),
          }));
      });
    return () => controller.abort();
  }, [scope, read, enabled, revision]);
  const loading = enabled && (result.request !== read || result.revision !== revision);
  return {
    loading,
    error: loading ? '' : result.error,
    data: enabled && result.last?.scope === scope ? result.last.value : undefined,
  };
}
