import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import { FiBarChart2, FiPrinter, FiTrendingUp } from "react-icons/fi";

function AdminPnlPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pnl, setPnl] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPnl = useCallback((f = "", t = "") => {
    API.get("/dashboard/pnl-summary", { params: { from: f || undefined, to: t || undefined } })
      .then(({ data }) => setPnl(data))
      .catch((err) => console.error("P&L load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPnl();
  }, [loadPnl]);

  const handleFilter = (e) => {
    e.preventDefault();
    loadPnl(from, to);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiBarChart2 className="text-emerald-400" /> Executive Net P&amp;L &amp; Margin Desk
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time unit economics across Delivered Revenue, GST, Vendor Bills, Rider Ledger, and Spoilage Losses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer print:hidden"
          >
            <FiPrinter size={14} /> Print P&amp;L Sheet
          </button>
        </div>

        <form
          onSubmit={handleFilter}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-4 flex flex-wrap items-end gap-3 text-xs print:hidden"
        >
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              From Date
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              To Date
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase cursor-pointer"
          >
            Recalculate
          </button>
        </form>

        {loading || !pnl ? (
          <PageSkeleton cards={4} rows={4} />
        ) : (
          <div id="printable-executive-report" className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl bg-slate-900/70 border border-white/10">
                <p className="text-[10px] font-black uppercase text-slate-400">
                  Delivered Gross Revenue ({pnl.deliveredOrdersCount})
                </p>
                <p className="text-2xl sm:text-3xl font-black text-white mt-1">
                  ₹{Number(pnl.grossRevenue || 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Incl. GST ₹{Number(pnl.totalGstCollected || 0).toLocaleString()}
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-slate-900/70 border border-white/10">
                <p className="text-[10px] font-black uppercase text-slate-400">Vendor Bills AP</p>
                <p className="text-2xl sm:text-3xl font-black text-rose-300 mt-1">
                  ₹{Number(pnl.vendorPayables || 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">Supplier invoices recorded</p>
              </div>
              <div className="p-5 rounded-3xl bg-slate-900/70 border border-white/10">
                <p className="text-[10px] font-black uppercase text-slate-400">
                  Fleet Expenses &amp; Net Spoilage
                </p>
                <p className="text-2xl sm:text-3xl font-black text-amber-300 mt-1">
                  ₹
                  {(
                    Number(pnl.approvedExpenses || 0) +
                    Number(pnl.netSpoilageCost || 0) +
                    Number(pnl.riderBonuses || 0)
                  ).toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Recoveries: +₹{Number(pnl.riderRecoveries || 0).toLocaleString()}
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-500/30">
                <p className="text-[10px] font-black uppercase text-emerald-300 flex items-center gap-1.5">
                  <FiTrendingUp /> Net Operating Margin
                </p>
                <p
                  className={`text-2xl sm:text-3xl font-black mt-1 ${
                    pnl.netOperatingMargin >= 0 ? "text-emerald-300" : "text-rose-400"
                  }`}
                >
                  ₹{Number(pnl.netOperatingMargin || 0).toLocaleString()}
                </p>
                <p className="text-xs text-emerald-200/80 mt-1">{pnl.marginPct}% Margin</p>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-3 text-xs">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Unit Economics Waterfall Breakdown
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { label: "Gross Order Collections", val: `₹${Number(pnl.grossRevenue || 0).toLocaleString()}`, tone: "text-white" },
                  { label: "GST Tax Liability", val: `-₹${Number(pnl.totalGstCollected || 0).toLocaleString()}`, tone: "text-slate-300" },
                  { label: "Customer Promo Discounts", val: `₹${Number(pnl.totalDiscounts || 0).toLocaleString()}`, tone: "text-slate-400" },
                  { label: "Supplier Vendor Invoices", val: `-₹${Number(pnl.vendorPayables || 0).toLocaleString()}`, tone: "text-rose-300" },
                  { label: "Approved Rider Expenses", val: `-₹${Number(pnl.approvedExpenses || 0).toLocaleString()}`, tone: "text-amber-300" },
                  { label: "Rider Bonuses & Incentives", val: `-₹${Number(pnl.riderBonuses || 0).toLocaleString()}`, tone: "text-amber-300" },
                  { label: "Rider SLA / Damage Recoveries", val: `+₹${Number(pnl.riderRecoveries || 0).toLocaleString()}`, tone: "text-emerald-300" },
                  { label: "Transit Spoilage Gross Loss", val: `-₹${Number(pnl.spoilageGrossLoss || 0).toLocaleString()}`, tone: "text-rose-300" },
                  { label: "Insurer Spoilage Settled", val: `+₹${Number(pnl.spoilageRecovered || 0).toLocaleString()}`, tone: "text-emerald-300" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 flex items-center justify-between"
                  >
                    <span className="text-slate-400 font-semibold">{row.label}</span>
                    <span className={`font-black ${row.tone}`}>{row.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPnlPage;
