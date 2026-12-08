import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import Swal from "sweetalert2";
import { FiCheckSquare, FiClipboard, FiPrinter } from "react-icons/fi";

function EodChecklistPage() {
  const [data, setData] = useState({ reportDate: "", liveMetrics: {}, history: [] });
  const [loading, setLoading] = useState(true);
  const [shiftName, setShiftName] = useState("Evening Shift");
  const [handoverNotes, setHandoverNotes] = useState("");
  const [checks, setChecks] = useState({
    coldChainChecked: true,
    vaultReconciled: true,
    incidentsReviewed: true,
  });

  const loadEod = useCallback(() => {
    API.get("/dashboard/eod")
      .then(({ data: res }) =>
        setData({
          reportDate: res?.reportDate || "",
          liveMetrics: res?.liveMetrics || {},
          history: Array.isArray(res?.history) ? res.history : [],
        })
      )
      .catch((err) => console.error("EOD load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadEod();
  }, [loadEod]);

  const handleSignOff = async (e) => {
    e.preventDefault();
    try {
      await API.post("/dashboard/eod", {
        shiftName,
        handoverNotes,
        checklistVerified: checks,
      });
      setHandoverNotes("");
      loadEod();
      Swal.fire({
        icon: "success",
        title: "Shift Handover Signed Off",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Sign-off failed",
        text: err.response?.data?.message || "Could not record EOD snapshot",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const m = data.liveMetrics || {};

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiClipboard className="text-fuchsia-400" /> Daily Shift Handover & EOD Sign-Off
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Permanent end-of-shift snapshot verifying cold-chain alerts, unsettled COD, vault cash balance, and open SOS incidents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-2"
          >
            <FiPrinter /> Print Shift Sheet
          </button>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Orders Created Today", val: m.totalOrdersToday ?? 0, tone: "text-white" },
                { label: "Delivered Today", val: m.deliveredToday ?? 0, tone: "text-emerald-300" },
                { label: "Active Open Orders", val: m.pendingActiveOrders ?? 0, tone: "text-amber-300" },
                { label: "Open SOS Incidents", val: m.openIncidents ?? 0, tone: "text-rose-300" },
                { label: "Pending Returns", val: m.pendingReturns ?? 0, tone: "text-cyan-300" },
                {
                  label: "Unsettled COD",
                  val: `₹${Number(m.unsettledCodAmount || 0).toLocaleString()}`,
                  tone: "text-amber-300",
                },
                {
                  label: "Vault Cash Drawer",
                  val: `₹${Number(m.vaultBalance || 0).toLocaleString()}`,
                  tone: "text-emerald-300",
                },
                { label: "Expiring SKUs (30d)", val: m.expiringSkuCount ?? 0, tone: "text-rose-300" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-slate-900/60 border border-white/10 rounded-2xl p-4"
                >
                  <p className="text-[11px] text-slate-400 font-semibold">{card.label}</p>
                  <p className={`text-xl font-black mt-1 ${card.tone}`}>{card.val}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSignOff}
              className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-4"
            >
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <FiCheckSquare className="text-violet-400" /> Supervisor Handover Sign-Off ({data.reportDate})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={shiftName}
                  onChange={(e) => setShiftName(e.target.value)}
                  className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="Morning Shift">Morning Shift</option>
                  <option value="Evening Shift">Evening Shift</option>
                  <option value="Night Duty">Night Duty</option>
                </select>
                <input
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  placeholder="Outgoing supervisor remarks (pending handovers, thermal alerts...)"
                  className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none sm:col-span-2"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                {[
                  { key: "coldChainChecked", label: "Cold-Chain Ice Packs & Fridges Checked" },
                  { key: "vaultReconciled", label: "COD Vault Cash Drawer Reconciled" },
                  { key: "incidentsReviewed", label: "Open SOS / Escalations Handed Over" },
                ].map((item) => (
                  <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(checks[item.key])}
                      onChange={(e) =>
                        setChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="rounded accent-violet-500"
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold text-xs shadow-lg hover:brightness-110 transition"
              >
                Sign Off Daily Handover Snapshot
              </button>
            </form>

            <div className="space-y-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
                Historical Shift Sign-Off Logs
              </h2>
              {data.history.length === 0 ? (
                <p className="text-xs text-slate-500">No shift snapshots signed off yet.</p>
              ) : (
                data.history.map((rep) => (
                  <div
                    key={rep._id}
                    className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-black text-white">
                        {rep.reportDate} • {rep.shiftName} — Signed by {rep.supervisorName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Delivered: {rep.metrics?.deliveredToday ?? 0} | Unsettled COD: ₹
                        {Number(rep.metrics?.unsettledCodAmount || 0).toLocaleString()} | Vault: ₹
                        {Number(rep.metrics?.vaultBalance || 0).toLocaleString()}
                      </p>
                      {rep.handoverNotes && (
                        <p className="text-xs text-violet-300 mt-1">“{rep.handoverNotes}”</p>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {new Date(rep.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default EodChecklistPage;
