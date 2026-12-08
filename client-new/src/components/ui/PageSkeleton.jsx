import React from "react";

function PageSkeleton({ cards = 3, rows = 4 }) {
  return (
    <div className="space-y-5 animate-pulse" aria-label="Loading content">
      {cards > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: cards }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3"
            >
              <div className="h-3 w-24 rounded-full bg-white/10" />
              <div className="h-6 w-36 rounded-full bg-white/10" />
              <div className="h-2.5 w-1/2 rounded-full bg-white/5" />
            </div>
          ))}
        </div>
      )}

      {rows > 0 && (
        <div className="rounded-3xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-3">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-slate-950/60 border border-white/5"
            >
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-40 rounded-full bg-white/10" />
                <div className="h-2.5 w-3/4 rounded-full bg-white/5" />
              </div>
              <div className="h-7 w-20 rounded-xl bg-white/10 shrink-0" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PageSkeleton;
