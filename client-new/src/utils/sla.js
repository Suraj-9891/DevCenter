export function getSlaStatus(order, nowMs = Date.now()) {
  if (!order) return { state: "none", label: "", isOverdue: false, badgeClass: "" };

  const status = order.orderStatus;
  if (status === "Cancelled") {
    return {
      state: "cancelled",
      label: "Cancelled",
      isOverdue: false,
      badgeClass: "bg-slate-800 text-slate-400 border-slate-700",
    };
  }

  if (status === "Delivered") {
    if (order.promisedBy && order.deliveredAt) {
      const met = new Date(order.deliveredAt).getTime() <= new Date(order.promisedBy).getTime();
      return met
        ? {
            state: "met",
            label: "Delivered On Time",
            isOverdue: false,
            badgeClass: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
          }
        : {
            state: "late",
            label: "Delivered Late",
            isOverdue: false,
            badgeClass: "bg-amber-500/10 text-amber-300 border-amber-500/20",
          };
    }
    return {
      state: "delivered",
      label: "Completed",
      isOverdue: false,
      badgeClass: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    };
  }

  if (!order.promisedBy) {
    return { state: "none", label: "", isOverdue: false, badgeClass: "" };
  }

  const diffMs = new Date(order.promisedBy).getTime() - nowMs;
  const absMin = Math.round(Math.abs(diffMs) / 60000);

  const formatDuration = (mins) => {
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  };

  if (diffMs < 0) {
    return {
      state: "overdue",
      label: `SLA Overdue ${formatDuration(absMin)}`,
      isOverdue: true,
      badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/35",
    };
  }

  if (diffMs <= 45 * 60 * 1000) {
    return {
      state: "warning",
      label: `Due in ${formatDuration(absMin)}`,
      isOverdue: false,
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    };
  }

  return {
    state: "ok",
    label: `SLA ${formatDuration(absMin)}`,
    isOverdue: false,
    badgeClass: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  };
}
