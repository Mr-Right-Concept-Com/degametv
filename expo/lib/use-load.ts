import { useCallback, useEffect, useRef, useState } from "react";

import { loadFailure } from "./format";

export type Load<T> = { state: "loading" } | { state: "failed"; message: string } | { state: "ready"; data: T };

/**
 * Runs a read when `enabled`, and again on `retry` or `refresh`. `what` names the content in the failure
 * message ("your passes"). A refresh keeps the current content on screen while it runs.
 */
export function useLoad<T>(fetcher: () => Promise<T>, what: string, enabled = true) {
  const [load, setLoad] = useState<Load<T>>({ state: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const run = useCallback(async () => {
    const id = ++latest.current;
    try {
      const data = await fetcher();
      if (id === latest.current) setLoad({ state: "ready", data });
    } catch (error) {
      if (id === latest.current) setLoad({ state: "failed", message: loadFailure(error, what) });
    }
  }, [fetcher, what]);

  useEffect(() => {
    if (!enabled) return;
    setLoad({ state: "loading" });
    void run();
  }, [enabled, run]);

  const retry = useCallback(() => {
    setLoad({ state: "loading" });
    void run();
  }, [run]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  return { load, refreshing, retry, refresh };
}
