import React from "react";
import {
  FiCheckCircle,
  FiDownload,
  FiPlusSquare,
  FiShare,
  FiSmartphone,
  FiMonitor,
  FiMoreVertical,
  FiX,
} from "react-icons/fi";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import { usePwa } from "../context/pwaContextValue";

const OS_LABELS = {
  ios: "iPhone (iOS Safari)",
  ipados: "iPad (iPadOS Safari)",
  android: "Android Device",
  windows: "Windows Desktop",
  macos: "macOS Desktop",
  linux: "Linux Desktop",
  other: "Supported Browser",
};

function InstallAppModal() {
  const pwa = usePwa();

  if (!pwa || !pwa.installModalOpen) {
    return null;
  }

  const {
    platformInfo,
    canNativePrompt,
    isInstalled,
    isStandalone,
    setInstallModalOpen,
    triggerInstall,
  } = pwa;

  const isApple = platformInfo.isAppleMobile;
  const isAndroid = platformInfo.os === "android";
  const isMacSafari = platformInfo.isMacSafari;
  const deviceLabel = OS_LABELS[platformInfo.os] || OS_LABELS.other;

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => setInstallModalOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-3xl p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.7)] relative overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-violet-600/20 blur-3xl rounded-full pointer-events-none"></div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl p-0.5 bg-gradient-to-tr from-violet-500 via-fuchsia-500 to-blue-500 shadow-lg shadow-violet-500/25 shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#070b18] p-1 flex items-center justify-center">
                <img
                  src={HubCenterLogo}
                  alt="HubCenter"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <div>
              <h3 className="text-xl font-black text-white tracking-tight">
                Download HubCenter
              </h3>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                {isApple || isAndroid ? (
                  <FiSmartphone className="text-violet-400" />
                ) : (
                  <FiMonitor className="text-violet-400" />
                )}
                {deviceLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close install modal"
            onClick={() => setInstallModalOpen(false)}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="mt-6 space-y-5 relative z-10">
          {isInstalled || isStandalone ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-300 text-sm font-semibold">
              <FiCheckCircle size={20} className="shrink-0" />
              <span>HubCenter is already installed on this device.</span>
            </div>
          ) : isApple ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-300 leading-relaxed">
                Install HubCenter on your{" "}
                {platformInfo.os === "ipados" ? "iPad" : "iPhone"} Home Screen for
                full-screen app mode:
              </p>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-white/10">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center font-black text-xs shrink-0">
                    1
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 flex items-center gap-1.5 flex-wrap">
                    Tap the <FiShare className="text-blue-400 inline" />{" "}
                    <strong className="text-white">Share</strong> button in
                    Safari&apos;s toolbar.
                  </p>
                </div>

                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-white/10">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center font-black text-xs shrink-0">
                    2
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 flex items-center gap-1.5 flex-wrap">
                    Scroll down and tap{" "}
                    <FiPlusSquare className="text-violet-400 inline" />{" "}
                    <strong className="text-white">Add to Home Screen</strong>.
                  </p>
                </div>

                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-white/10">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center font-black text-xs shrink-0">
                    3
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200">
                    Tap <strong className="text-white">Add</strong> in the top
                    right to create your HubCenter app icon.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">
                Install HubCenter as a standalone application for instant
                launch, dedicated window mode, and offline fallback support.
              </p>

              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-400 shrink-0" />
                  <span>Native Start Menu / Desktop / Home Screen icon</span>
                </li>
                <li className="flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-400 shrink-0" />
                  <span>Distraction-free standalone app experience</span>
                </li>
                <li className="flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-400 shrink-0" />
                  <span>Automatic app updates &amp; offline fallback</span>
                </li>
              </ul>

              {canNativePrompt ? (
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-[0.18em] shadow-lg shadow-violet-600/30 transition-all cursor-pointer"
                >
                  <FiDownload size={16} />
                  Install HubCenter Now
                </button>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                    Quick Browser Install Steps
                  </p>

                  {isMacSafari ? (
                    <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-xs text-slate-200">
                      Open Safari&apos;s top menu bar →{" "}
                      <strong className="text-white">File</strong> →{" "}
                      <strong className="text-white">Add to Dock…</strong> to
                      install HubCenter on macOS.
                    </div>
                  ) : isAndroid ? (
                    <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 flex items-center gap-2">
                      <FiMoreVertical className="text-violet-400 shrink-0" size={16} />
                      <span>
                        Tap your browser menu (<strong className="text-white">⋮</strong>) →{" "}
                        <strong className="text-white">Install app</strong> or{" "}
                        <strong className="text-white">Add to Home screen</strong>.
                      </span>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 space-y-1.5">
                      <p>
                        1. Click the <strong className="text-white">Install</strong>{" "}
                        icon on the right side of your browser&apos;s address bar.
                      </p>
                      <p>
                        2. Or open browser menu (<strong className="text-white">⋮ / ⋯</strong>) →{" "}
                        <strong className="text-white">Apps / Cast, save, and share</strong> →{" "}
                        <strong className="text-white">Install HubCenter</strong>.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setInstallModalOpen(false)}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default InstallAppModal;
