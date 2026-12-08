import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import { useLiveEvents } from "../hooks/useLiveEvents";
import { FiVolume2, FiX } from "react-icons/fi";

function BroadcastBanner() {
  const [notices, setNotices] = useState([]);
  const [dismissedIds, setDismissedIds] = useState([]);

  const fetchNotices = useCallback(() => {
    API.get("/notices/active")
      .then(({ data }) => {
        setNotices(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  useLiveEvents((ev) => {
    if (ev?.type === "notice:updated") fetchNotices();
  }, true);

  const visible = notices.filter((n) => !dismissedIds.includes(n._id));
  if (visible.length === 0) return null;

  return (
    <div className="print:hidden border-b border-white/10 bg-slate-950/90 px-4 py-2 space-y-1.5">
      {visible.slice(0, 2).map((n) => {
        const cls =
          n.severity === "urgent"
            ? "bg-rose-500/15 border-rose-500/35 text-rose-200"
            : n.severity === "warning"
              ? "bg-amber-500/15 border-amber-500/35 text-amber-200"
              : "bg-indigo-500/15 border-indigo-500/35 text-indigo-200";
        return (
          <div
            key={n._id}
            className={`max-w-[1600px] mx-auto px-4 py-2 rounded-xl border flex items-center justify-between gap-3 text-xs ${cls}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FiVolume2 size={14} className="shrink-0" />
              <span className="truncate">
                <strong className="font-black">{n.title}:</strong> {n.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedIds((prev) => [...prev, n._id])}
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <FiX size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default BroadcastBanner;
