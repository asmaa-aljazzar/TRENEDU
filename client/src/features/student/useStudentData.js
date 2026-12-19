import { useEffect, useState } from "react";

export default function useStudentData(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure);
    });

    return () => controller.abort();
  }, [load, attempt]);

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  return { data, setData, error, retry };
}
