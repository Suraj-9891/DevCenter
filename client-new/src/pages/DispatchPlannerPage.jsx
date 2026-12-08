import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCalendar, FiPlay } from "react-icons/fi";

function DispatchPlannerPage() {
  const [days, setDays] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadPlanner = useCallback(() => {
    API.get("/dashboard/dispatch-planner?days=7")
      .then(({ data }) => setDays(Array.isArray(data?.days) ? data.days : []))
      .catch((err) => console.error("Dispatch planner error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPlanner();
  }, [loadPlanner]);

  const activeDay = days[selectedIdx] || null;

  const generateRefillNow = async (subId) => {
    try {
      const { data } = await API.post(`/subscriptions/${subId}/run`);
      Swal.fire({
        icon: "success",
        title: `Refill Created: ${data.order?.orderId || "Order"}`,
        timer: 1500,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadPlanner();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not generate refill.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiCalendar className="text-violet-400" /> 7-Day Dispatch Capacity Planner
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Visual forecast of active orders, time-slot congestion, and upcoming chronic refill runs.
            </p>
          </div>
          <Link
            to="/admin/create"
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase"
          >
            + Schedule Order
          </Link>
        </div>

        {loading ? (
          <PageSkeleton cards={4} rows={4} />
        ) : days.length === 0 ? (
          <EmptyState
            icon={FiCalendar}
            title="No Forecast Data Available"
            description="Scheduled orders and recurring subscription runs appear here automatically."
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {days.map((d, idx) => (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedIdx === idx
                      ? "bg-violet-600/20 border-violet-400 shadow-lg"
                      : "bg-white/[0.03] border-white/10 hover:border-white/25"
                  }`}
                >
                  <p className="text-[11px] font-black uppercase text-violet-300">{d.label}</p>
                  <p className="text-[10px] font-mono text-slate-500">{d.date}</p>
                  <p className="text-2xl font-black text-white mt-2">{d.ordersCount}</p>
                  <p className="text-[10px] text-slate-400">
                    {d.dueSubscriptionsCount > 0 ? `+${d.dueSubscriptionsCount} Refills` : "Orders"}
                  </p>
                </button>
              ))}
            </div>

            {activeDay && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3 text-xs">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-300">
                    Slot Distribution — {activeDay.label}
                  </h3>
                  {Object.entries(activeDay.slots).map(([slot, cnt]) => (
                    <div key={slot} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{slot}</span>
                        <span className="font-mono font-bold text-white">{cnt}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full bg-violet-500 rounded-full"
                          style={{
                            width: `${activeDay.ordersCount ? Math.round((cnt / activeDay.ordersCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-white/10 flex gap-3 text-[11px]">
                    <span className="text-cyan-300 font-bold">Cold: {activeDay.coldChainCount}</span>
                    <span className="text-rose-300 font-bold">Urgent: {activeDay.urgentCount}</span>
                  </div>
                </div>

                <div className="lg:col-span-2 p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-300">
                    Scheduled Orders ({activeDay.orders.length}) &amp; Due Refills (
                    {activeDay.subscriptions.length})
                  </h3>

                  {activeDay.subscriptions.length > 0 && (
                    <div className="space-y-2">
                      {activeDay.subscriptions.map((s) => (
                        <div
                          key={s._id}
                          className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-white">
                              Refill Plan: {s.customerName} ({s.frequency})
                            </p>
                            <p className="text-[11px] text-slate-400">
                              ₹{s.totalAmount} • {s.city} {s.zipCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => generateRefillNow(s._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                          >
                            <FiPlay size={11} /> Generate Now
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeDay.orders.length === 0 ? (
                    <p className="text-xs text-slate-400">No active orders scheduled for this day.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeDay.orders.slice(0, 12).map((o) => (
                        <div
                          key={o.orderId}
                          className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs"
                        >
                          <div className="flex justify-between">
                            <span className="font-mono font-bold text-violet-300">#{o.orderId}</span>
                            <span className="text-[10px] uppercase font-bold text-slate-400">
                              {o.orderStatus}
                            </span>
                          </div>
                          <p className="font-semibold text-white mt-0.5 truncate">
                            {o.customerName}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {o.deliverySlot || "Anytime"} • {o.zipCode}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DispatchPlannerPage;
