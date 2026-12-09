import React, { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { FiAward, FiCheckCircle, FiShield, FiStar, FiTrendingUp } from "react-icons/fi";

function DeliveryPerformancePage() {
  const [perf, setPerf] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/delivery/my-performance")
      .then(({ data }) => setPerf(data || null))
      .catch((err) => console.error("Performance load error:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiTrendingUp className="text-violet-400" /> My Performance &amp; Compliance Insights
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track your on-time SLA percentage, 2–8°C cold-chain integrity streak, and verified customer ratings.
          </p>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : !perf ? (
          <EmptyState
            icon={FiAward}
            title="No Performance Data Available"
            description="Complete deliveries to see your live SLA and cold-chain compliance metrics."
          />
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FiCheckCircle className="text-emerald-400" /> SLA On-Time Rate
                </p>
                <p className="text-3xl sm:text-4xl font-black text-emerald-300">
                  {perf.slaOnTimePct}%
                </p>
                <p className="text-xs text-slate-400">
                  {perf.deliveredCount} Delivered / {perf.failedCount} Failed
                </p>
              </div>

              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FiShield className="text-cyan-400" /> Cold-Chain Streak
                </p>
                <p className="text-3xl sm:text-4xl font-black text-cyan-300">
                  {perf.coldChainCompliancePct}%
                </p>
                <p className="text-xs text-slate-400">Excursion-Free 2–8°C Handoffs</p>
              </div>

              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FiStar className="text-amber-400" /> Customer Rating
                </p>
                <p className="text-3xl sm:text-4xl font-black text-amber-300">
                  {perf.avgRating !== null ? `${perf.avgRating} ★` : "—"}
                </p>
                <p className="text-xs text-slate-400">{perf.ratingCount} Verified Ratings</p>
              </div>

              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FiAward className="text-violet-400" /> Total Assigned
                </p>
                <p className="text-3xl sm:text-4xl font-black text-white">
                  {perf.totalAssigned}
                </p>
                <p className="text-xs text-slate-400">Cumulative Lifetime Tasks</p>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-base sm:text-lg font-black text-white">
                Recent Patient &amp; Clinic Feedback
              </h2>
              {perf.recentFeedback?.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No customer rating comments submitted yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {perf.recentFeedback.map((fb) => (
                    <div
                      key={fb.orderId}
                      className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-violet-300">
                          {fb.orderId}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-black">
                          {fb.score} / 5 ★
                        </span>
                      </div>
                      <p className="text-xs text-slate-200">
                        {fb.feedback || "Positive delivery rating recorded."}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DeliveryPerformancePage;
