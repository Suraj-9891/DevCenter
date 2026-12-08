import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import Swal from "sweetalert2";
import { FiAward, FiBarChart2, FiClock, FiDownload, FiPrinter } from "react-icons/fi";

function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [slaBreaches, setSlaBreaches] = useState([]);
  const [loading, setLoading] = useState(true);

  const downloadCsvRows = (rows, filename) => {
    if (!rows || rows.length === 0) return;
    const keys = Object.keys(rows[0]);
    const csv = [
      keys.join(","),
      ...rows.map((r) =>
        keys.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const [repRes, lbRes, slaRes] = await Promise.all([
        API.get(`/dashboard/reports?${params.toString()}`),
        API.get("/delivery/leaderboard").catch(() => ({ data: [] })),
        API.get("/dashboard/sla-breaches").catch(() => ({ data: [] })),
      ]);
      setReport(repRes.data);
      setLeaderboard(Array.isArray(lbRes.data) ? lbRes.data : []);
      setSlaBreaches(Array.isArray(slaRes.data) ? slaRes.data : []);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div id="printable-executive-report" className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiBarChart2 className="text-violet-400" /> Executive SLA &amp; Finance Report
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Date-range revenue breakdown, medical compliance counts, failure Pareto &amp; SLA rate
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={async () => {
                try {
                  const { data } = await API.get("/dashboard/backup");
                  const blob = new Blob([JSON.stringify(data, null, 2)], {
                    type: "application/json",
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `hubcenter-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                } catch (err) {
                  console.error("Backup export failed:", err);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-black uppercase cursor-pointer"
            >
              <FiDownload size={15} /> JSON Backup
            </button>
            <button
              type="button"
              onClick={async () => {
                const params = new URLSearchParams();
                if (from) params.set("from", from);
                if (to) params.set("to", to);
                const { data } = await API.get(`/dashboard/compliance-exports?${params.toString()}`);
                downloadCsvRows(
                  data?.gstRows,
                  `hubcenter-gst-register-${new Date().toISOString().slice(0, 10)}.csv`
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-black uppercase cursor-pointer"
            >
              <FiDownload size={15} /> GST CSV
            </button>
            <button
              type="button"
              onClick={async () => {
                const params = new URLSearchParams();
                if (from) params.set("from", from);
                if (to) params.set("to", to);
                const { data } = await API.get(`/dashboard/compliance-exports?${params.toString()}`);
                downloadCsvRows(
                  data?.coldChainRows,
                  `hubcenter-coldchain-audit-${new Date().toISOString().slice(0, 10)}.csv`
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-black uppercase cursor-pointer"
            >
              <FiDownload size={15} /> Cold-Chain CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              <FiPrinter size={15} /> Print Report
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4 bg-slate-900/50 border border-white/10 p-4 rounded-2xl">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block">From Date</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm text-white [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block">To Date</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm text-white [color-scheme:dark]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
          >
            Reset Range
          </button>
        </div>

        {loading || !report ? (
          <PageSkeleton cards={4} rows={3} />
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10">
                <p className="text-[10px] uppercase text-slate-400 font-bold">Delivered Revenue</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  ₹{report.totalRevenue.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  COD ₹{report.codRevenue.toLocaleString()} • Online ₹{report.digitalRevenue.toLocaleString()}
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10">
                <p className="text-[10px] uppercase text-slate-400 font-bold">SLA Compliance</p>
                <p className="text-2xl font-black text-blue-400 mt-1">{report.slaComplianceRate}%</p>
                <p className="text-xs text-slate-400 mt-1">
                  {report.deliveredCount} / {report.totalOrders} delivered
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10">
                <p className="text-[10px] uppercase text-slate-400 font-bold">Medical Handling</p>
                <p className="text-2xl font-black text-cyan-300 mt-1">{report.coldChainCount} Cold</p>
                <p className="text-xs text-slate-400 mt-1">
                  {report.urgentCount} Urgent • {report.rxCount} Rx
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10">
                <p className="text-[10px] uppercase text-slate-400 font-bold">Unsettled COD &amp; Claims</p>
                <p className="text-2xl font-black text-amber-400 mt-1">
                  ₹{report.pendingCodSettlement.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Approved Claims: ₹{report.totalApprovedExpenses.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-slate-900/50 border border-white/10">
                <h3 className="text-base font-black text-white mb-4">Order Status Breakdown</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.statusBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-slate-900/50 border border-white/10 space-y-3">
                <h3 className="text-base font-black text-white">Failure Reasons Breakdown</h3>
                {report.failureBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-400">No delivery failure reasons logged in this range.</p>
                ) : (
                  report.failureBreakdown.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-white/5 text-sm"
                    >
                      <span className="text-rose-200">{item.reason}</span>
                      <span className="font-mono font-bold text-rose-400">{item.count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {leaderboard.length > 0 && (
              <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/50 border border-white/10 space-y-4">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <FiAward className="text-amber-400" /> Rider SLA Leaderboard &amp; Compliance Tiers
                </h3>

                {/* Mobile Leaderboard Cards */}
                <div className="md:hidden space-y-2.5">
                  {leaderboard.map((r, i) => (
                    <div
                      key={r.riderId}
                      className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">
                          <span className="font-mono text-slate-400 mr-1.5">#{i + 1}</span>
                          {r.name}
                        </p>
                        <p className="text-[11px] text-violet-300 font-bold mt-0.5">{r.badgeTier}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          SLA {r.slaOnTimePct}% • Cold {r.coldChainCleanPct}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-emerald-400">{r.deliveredCount} Drops</p>
                        <p className="text-amber-300 font-bold mt-0.5">{r.avgRating}/5 ★</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase text-slate-400 border-b border-white/10">
                      <tr>
                        <th className="py-2.5 pr-4">Rank</th>
                        <th className="py-2.5 pr-4">Rider</th>
                        <th className="py-2.5 pr-4">Tier Badge</th>
                        <th className="py-2.5 pr-4">Delivered</th>
                        <th className="py-2.5 pr-4">SLA On-Time</th>
                        <th className="py-2.5 pr-4">Cold-Chain Clean</th>
                        <th className="py-2.5">Avg Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {leaderboard.map((r, i) => (
                        <tr key={r.riderId}>
                          <td className="py-3 pr-4 font-mono font-bold text-slate-400">#{i + 1}</td>
                          <td className="py-3 pr-4 font-bold text-white">{r.name}</td>
                          <td className="py-3 pr-4">
                            <span className="px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-[10px] font-black uppercase">
                              {r.badgeTier}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-bold text-emerald-400">{r.deliveredCount}</td>
                          <td className="py-3 pr-4">{r.slaOnTimePct}%</td>
                          <td className="py-3 pr-4 text-cyan-300">{r.coldChainCleanPct}%</td>
                          <td className="py-3 text-amber-300 font-bold">{r.avgRating}/5</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/50 border border-white/10 space-y-4">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <FiClock className="text-rose-400" /> Late-SLA Breach &amp; Goodwill Wallet Credits ({slaBreaches.length})
              </h3>
              {slaBreaches.length === 0 ? (
                <p className="text-xs text-slate-500">Zero delivered SLA breaches recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {slaBreaches.map((b) => (
                    <div
                      key={b.orderId}
                      className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">
                          <span className="font-mono text-rose-300 mr-2">{b.orderId}</span>
                          {b.customerName} ({b.city || "Local"})
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Promised: {new Date(b.promisedBy).toLocaleString()} → Delivered:{" "}
                          {new Date(b.deliveredAt).toLocaleString()}
                        </p>
                      </div>
                      {b.slaCompensated ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                          SLA Credit Issued
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await API.post(`/dashboard/sla-breaches/${b.orderId}/compensate`, {
                                amount: 50,
                              });
                              loadReport();
                              Swal.fire({
                                icon: "success",
                                title: "₹50 SLA Credit Issued",
                                timer: 1300,
                                showConfirmButton: false,
                                background: "#0f172a",
                                color: "#fff",
                              });
                            } catch (err) {
                              Swal.fire({
                                icon: "error",
                                title: "Failed",
                                text: err.response?.data?.message || "Could not credit wallet",
                                background: "#0f172a",
                                color: "#fff",
                              });
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Issue ₹50 Credit
                        </button>
                      )}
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

export default ReportsPage;
