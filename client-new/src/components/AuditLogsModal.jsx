import React, { useEffect, useState } from "react";
import API from "../services/api";
import { FiShield, FiX } from "react-icons/fi";

function AuditLogsModal({ isOpen, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoading(true);
    });
    API.get("/dashboard/audit?limit=40")
      .then(({ data }) => {
        if (active) setLogs(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error("Audit load error:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0b1120] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <FiShield className="text-emerald-400" size={18} />
            <h3 className="text-lg font-black text-white">Security &amp; Activity Audit Feed</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <p className="text-xs text-slate-400">Loading recent activity...</p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-slate-400">No audit events logged yet.</p>
          ) : (
            logs.map((log) => (
              <div
                key={log._id}
                className="p-3 rounded-2xl bg-slate-900/80 border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span
                    className={`px-2 py-0.5 rounded font-mono font-bold mr-2 ${
                      log.action.includes("FAILED") || log.action.includes("CANCEL")
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-white font-semibold">{log.target}</span>
                  {log.details && <span className="text-slate-400"> — {log.details}</span>}
                  <p className="text-[11px] text-slate-500 mt-1">
                    Actor: {log.actorName} ({log.actorRole})
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default AuditLogsModal;
