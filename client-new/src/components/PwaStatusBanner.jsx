import React, { useCallback, useEffect, useState } from "react";
import { FiRefreshCw, FiUploadCloud, FiWifi, FiWifiOff, FiX } from "react-icons/fi";
import { usePwa } from "../context/pwaContextValue";
import API from "../services/api";
import {
  flushOfflineQueue,
  getOfflineQueue,
  subscribeOfflineQueue,
} from "../utils/offlineQueue";

function PwaStatusBanner() {
  const pwa = usePwa();
  const [queueCount, setQueueCount] = useState(() => getOfflineQueue().length);
  const [syncing, setSyncing] = useState(false);

  const isOnline = pwa?.isOnline ?? true;

  const syncNow = useCallback(async () => {
    if (!isOnline || getOfflineQueue().length === 0) return;
    setSyncing(true);
    try {
      await flushOfflineQueue(API);
    } finally {
      setSyncing(false);
    }
  }, [isOnline]);

  useEffect(() => {
    const unsub = subscribeOfflineQueue((q) => setQueueCount(q.length));
    return unsub;
  }, []);

  useEffect(() => {
    if (isOnline && queueCount > 0) {
      syncNow();
    }
  }, [isOnline, queueCount, syncNow]);

  if (!pwa) return null;

  const {
    justReconnected,
    needRefresh,
    updateApp,
    closeUpdatePrompt,
  } = pwa;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[220] flex flex-col gap-3 sm:max-w-sm pointer-events-none safe-bottom">
      {/* Offline Queue Banner */}
      {queueCount > 0 && (
        <div className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-indigo-950/95 backdrop-blur-xl border border-indigo-500/40 text-indigo-100 shadow-2xl">
          <div className="flex items-center gap-2.5 text-xs">
            <FiUploadCloud className="text-indigo-400 shrink-0" size={16} />
            <div>
              <p className="font-bold text-white">{queueCount} Pending Offline Action(s)</p>
              <p className="text-indigo-200/80">
                {isOnline ? "Ready to sync to server" : "Will auto-sync once online"}
              </p>
            </div>
          </div>
          {isOnline && (
            <button
              type="button"
              disabled={syncing}
              onClick={syncNow}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase cursor-pointer"
            >
              {syncing ? "Syncing..." : "Sync Now"}
            </button>
          )}
        </div>
      )}

      {/* Offline / Reconnected Banner */}
      {!isOnline && (
        <div className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-amber-950/90 backdrop-blur-xl border border-amber-500/40 text-amber-200 shadow-2xl">
          <FiWifiOff className="text-amber-400 shrink-0" size={18} />
          <div className="text-xs leading-snug">
            <p className="font-bold text-white">You&apos;re Offline</p>
            <p className="text-amber-200/80">
              Live server sync is paused until connection returns.
            </p>
          </div>
        </div>
      )}

      {isOnline && justReconnected && (
        <div className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-950/90 backdrop-blur-xl border border-emerald-500/40 text-emerald-200 shadow-2xl">
          <FiWifi className="text-emerald-400 shrink-0" size={18} />
          <p className="text-xs font-bold text-white">
            Back Online — Connection restored
          </p>
        </div>
      )}

      {/* Update Available Prompt */}
      {needRefresh && (
        <div className="pointer-events-auto p-4 rounded-2xl bg-[#0f172a]/95 backdrop-blur-xl border border-violet-500/40 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-violet-500/20 text-violet-300 shrink-0">
                <FiRefreshCw size={16} />
              </div>
              <div>
                <p className="text-xs font-black text-white uppercase tracking-wider">
                  Update Available
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  A new version of HubCenter is ready.
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Dismiss update prompt"
              onClick={closeUpdatePrompt}
              className="text-slate-400 hover:text-white p-1 cursor-pointer"
            >
              <FiX size={15} />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={updateApp}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
            >
              Update Now
            </button>
            <button
              type="button"
              onClick={closeUpdatePrompt}
              className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold cursor-pointer"
            >
              Later
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PwaStatusBanner;
