import { useEffect, useRef } from "react";
import { API_BASE_URL } from "../utils/apiBase";

export function useLiveEvents(onEvent, enabled = true) {
  const cbRef = useRef(onEvent);

  useEffect(() => {
    cbRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") return;

    const es = new EventSource(`${API_BASE_URL}/events/stream`);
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
