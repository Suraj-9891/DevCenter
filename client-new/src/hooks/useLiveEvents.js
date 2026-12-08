import { useEffect, useRef } from "react";

export function useLiveEvents(onEvent, enabled = true) {
  const cbRef = useRef(onEvent);

  useEffect(() => {
    cbRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") return;

    const apiBase = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
    const es = new EventSource(`${apiBase}/events/stream`);
    const handler = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        cbRef.current?.(parsed);
      } catch {
        // ignore malformed frames
      }
    };

    es.addEventListener("hubcenter", handler);
    return () => {
      es.removeEventListener("hubcenter", handler);
      es.close();
    };
  }, [enabled]);
}
