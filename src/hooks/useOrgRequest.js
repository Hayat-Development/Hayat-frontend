import { useEffect, useState } from "react";

export default function useOrgRequest(request) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [coldStart, setColdStart] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let retried = false;
    const slowTimer = setTimeout(() => {
      if (!controller.signal.aborted) setColdStart(true);
    }, 5000);

    function run() {
      request(controller.signal).then(
        (data) => {
          clearTimeout(slowTimer);
          if (!controller.signal.aborted) {
            setColdStart(false);
            setResult({ request, attempt, data });
          }
        },
        (error) => {
          const isTransient = !error?.status && (error?.name === "TimeoutError" || error?.message === "Failed to fetch");
          if (!controller.signal.aborted && isTransient && !retried) {
            retried = true;
            run();
            return;
          }
          clearTimeout(slowTimer);
          if (!controller.signal.aborted) {
            setColdStart(false);
            setResult({ request, attempt, error });
          }
        },
      );
    }

    run();
    return () => {
      clearTimeout(slowTimer);
      controller.abort();
    };
  }, [request, attempt]);

  const current = result?.request === request && result.attempt === attempt ? result : null;
  const loading = !current;
  return {
    ...current,
    loading,
    coldStart: loading && coldStart,
    reload: () => {
      setColdStart(false);
      setAttempt((value) => value + 1);
    },
  };
}
