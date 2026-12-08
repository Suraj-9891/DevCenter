import React from "react";
import { FiDownload, FiSmartphone } from "react-icons/fi";
import { usePwa } from "../context/pwaContextValue";

function InstallAppButton({ variant = "navbar", className = "", onAfterClick }) {
  const pwa = usePwa();

  if (!pwa || !pwa.showInstallButton) {
    return null;
  }

  const handleClick = async () => {
    if (onAfterClick) onAfterClick();
    await pwa.triggerInstall();
  };

  if (variant === "floating-left") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Download HubCenter App"
        title="Download HubCenter App"
        className={`fixed left-3.5 bottom-4 sm:left-6 sm:bottom-6 z-40 group flex items-center gap-2.5 sm:gap-3 pl-2.5 pr-4 sm:pl-3 sm:pr-5 py-2.5 rounded-full bg-[#0b1120]/95 backdrop-blur-xl border border-violet-500/40 shadow-[0_12px_35px_rgba(139,92,246,0.35)] hover:shadow-[0_14px_40px_rgba(139,92,246,0.55)] hover:border-violet-400 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer safe-bottom ${className}`}
      >
        <span className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-[#8b5cf6] via-[#d946ef] to-[#3b82f6] text-white shadow-md shrink-0">
          <FiDownload size={18} />
          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border border-[#0b1120]"></span>
          </span>
        </span>
        <span className="flex flex-col text-left leading-tight">
          <span className="text-[11px] sm:text-xs font-black text-white tracking-wide">
            Download App
          </span>
          <span className="text-[9px] text-violet-300 font-semibold uppercase tracking-wider">
            One-Click Install
          </span>
        </span>
      </button>
    );
  }

  if (variant === "hero") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-200 hover:text-white text-xs font-extrabold uppercase tracking-[0.16em] transition-all duration-300 shadow-lg shadow-violet-500/10 cursor-pointer ${className}`}
      >
        <FiDownload className="text-violet-400" size={16} />
        <span>Download HubCenter App</span>
      </button>
    );
  }

  if (variant === "mobile-menu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-violet-200 bg-violet-500/15 border border-violet-500/30 hover:bg-violet-500/25 transition-all cursor-pointer ${className}`}
      >
        <FiSmartphone size={16} />
        <span>Download App</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Download HubCenter App"
      className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs font-bold text-violet-200 bg-violet-500/15 border border-violet-500/30 hover:bg-violet-500/25 hover:text-white transition-all cursor-pointer shrink-0 ${className}`}
    >
      <FiDownload size={15} className="text-violet-400" />
      <span className="hidden sm:inline">Download App</span>
    </button>
  );
}

export default InstallAppButton;
