import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAlertOctagon, FiPlus, FiShield, FiTrash2 } from "react-icons/fi";

function RecallsPage() {
  const [recalls, setRecalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    drugName: "",
    batchNumber: "",
    manufacturer: "",
    severity: "Class I",
    reason: "",
    autoQuarantine: true,
  });

  const loadRecalls = useCallback(() => {
    API.get("/recalls")
      .then(({ data }) => setRecalls(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Recalls load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRecalls();
  }, [loadRecalls]);

  const createRecall = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post("/recalls", form);
      setForm({
        drugName: "",
        batchNumber: "",
        manufacturer: "",
        severity: "Class I",
        reason: "",
        autoQuarantine: true,
      });
      loadRecalls();
      Swal.fire({
        icon: "warning",
        title: `Recall Logged (${data.recallCode})`,
        text: `${data.quarantinedSkuCount} matching inventory SKU(s) automatically locked in quarantine.`,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create recall notice",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const setStatus = async (id, status) => {
    try {
      await API.put(`/recalls/${id}/status`, { status });
      loadRecalls();
    } catch (err) {
      console.error(err);
    }
  };

  const removeRecall = async (id) => {
    try {
      await API.delete(`/recalls/${id}`);
      loadRecalls();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiAlertOctagon className="text-rose-400" /> Product Recall &amp; Batch Quarantine Desk
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue FDA/manufacturer batch recall notices and automatically lock matching inventory batches in quarantine.
          </p>
        </div>

        <form
          onSubmit={createRecall}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.drugName}
            onChange={(e) => setForm({ ...form, drugName: e.target.value })}
            placeholder="Recalled Drug Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.batchNumber}
            onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
            placeholder="Affected Batch Number"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.manufacturer}
            onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
            placeholder="Manufacturer / Agency"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.severity}
            onChange={(e) => setForm({ ...form, severity: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="Class I">Class I (Urgent / Life Safety)</option>
            <option value="Class II">Class II (Temporary Harm)</option>
            <option value="Class III">Class III (Labeling / Packaging)</option>
          </select>
          <input
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Official Recall Reason (e.g. Sub-potent lot / Seal defect)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none sm:col-span-2 lg:col-span-3"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300 px-2">
            <input
              type="checkbox"
              checked={form.autoQuarantine}
              onChange={(e) => setForm({ ...form, autoQuarantine: e.target.checked })}
            />
            Auto-Quarantine Matching Batch SKUs
          </label>
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <FiPlus /> Initiate Batch Recall &amp; Lock Stock
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : recalls.length === 0 ? (
          <EmptyState
            icon={FiShield}
            title="Zero active batch recalls"
            description="All current pharmacy inventory batches are cleared."
          />
        ) : (
          <div className="space-y-3">
            {recalls.map((r) => (
              <div
                key={r._id}
                className="bg-slate-900/60 border border-rose-500/25 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-rose-300">{r.recallCode}</span>
                    <span className="text-sm font-black text-white">
                      {r.drugName} • Batch {r.batchNumber}
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                      {r.severity}
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-amber-300">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{r.reason}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Quarantined SKUs: {r.quarantinedSkuCount} • Logged by {r.initiatedBy}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.status !== "Closed" && (
                    <button
                      type="button"
                      onClick={() => setStatus(r._id, r.status === "Open" ? "Contained" : "Closed")}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                    >
                      Mark {r.status === "Open" ? "Contained" : "Closed"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeRecall(r._id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                    aria-label="Delete recall notice"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RecallsPage;
