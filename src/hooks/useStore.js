import { useState, useEffect } from "react";
import { watchProducts, watchSocial } from "../services/firebase";

function useFeed(watch, initial) {
  const [feed, setFeed] = useState({ status: "loading", data: initial });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const timer = setTimeout(
      () => setFeed((prev) => (prev.status === "loading" ? { ...prev, status: "error" } : prev)),
      10000,
    );
    let received = false;
    const stop = watch(
      (data, cached) => {
        // Firestore puede emitir primero una copia local mientras conecta.
        if (cached && !received) return;
        received = true;
        clearTimeout(timer);
        setFeed({ data, status: cached ? "offline" : "ready" });
      },
      () => {
        clearTimeout(timer);
        setFeed((prev) => ({ ...prev, status: "error" }));
      },
    );
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [watch, attempt]);
  function retry() {
    setFeed((prev) => ({ ...prev, status: "loading" }));
    setAttempt((n) => n + 1);
  }
  return { ...feed, retry };
}

export function useStore() {
  const catalog = useFeed(watchProducts, []);
  const social = useFeed(watchSocial, {});
  return { catalog, social };
}
