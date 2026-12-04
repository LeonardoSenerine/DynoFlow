import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './api';

// Cache em memória: ao voltar para uma tela, os dados anteriores aparecem na
// hora e a tela se atualiza em segundo plano (sem piscar o carregamento).
const cache = new Map<string, unknown>();

export function clearResourceCache() {
  cache.clear();
}

/**
 * Carrega dados da API com estado de carregando/erro e recarga manual.
 * Com `key`, reaproveita o último resultado enquanto busca o novo.
 */
export function useResource<T>(
  load: () => Promise<T>,
  deps: unknown[] = [],
  key?: string,
) {
  const cached = key !== undefined ? (cache.get(key) as T | undefined) : undefined;
  const [data, setDataState] = useState<T | null>(cached ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(cached === undefined);
  const loadRef = useRef(load);
  loadRef.current = load;
  const keyRef = useRef(key);
  keyRef.current = key;
  const requestId = useRef(0);

  const setData = useCallback((update: T | null | ((current: T | null) => T | null)) => {
    setDataState((current) => {
      const next =
        typeof update === 'function'
          ? (update as (current: T | null) => T | null)(current)
          : update;
      if (keyRef.current !== undefined && next !== null) cache.set(keyRef.current, next);
      return next;
    });
  }, []);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    const currentKey = keyRef.current;
    const hasCache = currentKey !== undefined && cache.has(currentKey);
    if (hasCache) setDataState(cache.get(currentKey!) as T);
    setLoading(!hasCache);
    setError(null);
    try {
      const result = await loadRef.current();
      if (id !== requestId.current) return;
      if (currentKey !== undefined) cache.set(currentKey, result);
      setDataState(result);
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof ApiError ? err.message : 'Erro inesperado.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, error, loading, reload };
}
