import React, { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { FiMapPin } from "react-icons/fi";

function ZoneSlaPage() {
  const [matrix, setMatrix] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/dashboard/zone-sla")
      .then(({ data }) => setMatrix(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Zone SLA error:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiMapPin className="text-cyan-400" /> Delivery Zone SLA &amp; Excursion Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            PIN-code level delivery SLA adherence, average turnaround minutes, failures, and cold-chain excursions.
          </p>
        </div>

        {loading ? (
          <PageSkeleton />
        ) : matrix.length === 0 ? (
          <EmptyState
            title="No Zone Telemetry Available"
            description="Complete or dispatch orders across service PIN codes to populate SLA analytics."
          />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {matrix.map((z) => (
                <div
                  key={z.zipCode}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-sm text-white">
                      {z.zipCode} ({z.city})
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                        z.onTimePct >= 85
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {z.onTimePct}% On-Time
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Orders: {z.totalOrders} &bull; Delivered: {z.deliveredCount} &bull; Failed:{" "}
                    {z.failedCount}
                  </p>
                  <p className="text-xs text-slate-400">
                    Avg Time: {z.avgDeliveryMins}m &bull; Excursions: {z.excursionCount}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3.5">PIN / Zone</th>
                    <th className="px-5 py-3.5">City</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Delivered</th>
                    <th className="px-5 py-3.5">Failed</th>
                    <th className="px-5 py-3.5">Excursions</th>
                    <th className="px-5 py-3.5">Avg Mins</th>
                    <th className="px-5 py-3.5 text-right">SLA %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {matrix.map((z) => (
                    <tr key={z.zipCode} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-mono font-bold text-cyan-300">{z.zipCode}</td>
                      <td className="px-5 py-4 text-white">{z.city}</td>
                      <td className="px-5 py-4">{z.totalOrders}</td>
                      <td className="px-5 py-4 text-emerald-300">{z.deliveredCount}</td>
                      <td className="px-5 py-4 text-rose-300">{z.failedCount}</td>
                      <td className="px-5 py-4 text-amber-300">{z.excursionCount}</td>
                      <td className="px-5 py-4">{z.avgDeliveryMins}m</td>
                      <td className="px-5 py-4 text-right font-black text-white">
                        {z.onTimePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ZoneSlaPage;
