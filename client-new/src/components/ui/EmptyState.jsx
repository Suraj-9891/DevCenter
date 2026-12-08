import React from "react";
import { FiInbox } from "react-icons/fi";

function EmptyState({
  icon,
  title = "No Records Found",
  description = "Nothing matches your current view or filters yet.",
  action = null,
}) {
  const IconComp = icon || FiInbox;
  return (
    <div className="p-8 sm:p-12 text-center bg-white/[0.025] border border-white/10 rounded-3xl space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center mx-auto text-violet-400">
        <IconComp size={26} />
      </div>
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-black text-white">{title}</h3>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export default EmptyState;
