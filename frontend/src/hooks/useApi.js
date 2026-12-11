import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/axios";

/**
 * GET `url` on mount and whenever `url` changes.
 * Returns { data, loading, error, reload, setData }. `reload()` refetches without
 * blanking the current data; `setData` allows optimistic local updates.
 * Pass url = null to skip fetching.
 */
export function useApi(url, initialData = null) {
  const [state, setState] = useState({ data: initialData, loading: Boolean(url), error: null });
  const [version, setVersion] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(url);

  // A different URL is a different resource: drop the old data instead of showing it while loading.
  if (url !== currentUrl) {
    setCurrentUrl(url);
    setState({ data: initialData, loading: Boolean(url), error: null });
  }

  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    api
      .get(url)
      .then((res) => alive && setState({ data: res.data, loading: false, error: null }))
      .catch((err) => alive && setState((s) => ({ ...s, loading: false, error: getErrorMessage(err, "Could not load data") })));
    return () => {
      alive = false;
    };
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater) => setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater })),
    []
  );

  return { ...state, reload, setData };
}
