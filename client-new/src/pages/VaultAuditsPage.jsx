import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiLock, FiPlus, FiTrash2 } from "react-icons/fi";

function VaultAuditsPage() {
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    auditorName: "",
    witnessName: "",
    sealCondition: "Intact",
    physicalCountMatched: true,
    cameraCheckOk: true,
    discrepancyNote: "",
  });

  const loadAudits = useCallback(() => {
    API.get("/vault-audits")
      .then(({ data }) => setAudits(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Vault audit load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAudits();
  }, [loadAudits]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/vault-audits", form);
      setForm({
        auditorName: "",
        witnessName: "",
        sealCondition: "Intact",
        physicalCountMatched: true,
        cameraCheckOk: true,
        discrepancyNote: "",
      });
      loadAudits();
      Swal.fire({
        icon: "success",
        title: "Vault Inspection Logged",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not record vault audit",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/vault-audits/${id}`);
      loadAudits();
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
            <FiLock className="text-rose-400" /> Narcotics Safe &amp; Hub Vault Inspections
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Conduct surprise double-lock safe inspections with witness sign-off, seal checks, and CCTV continuity verification.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.auditorName}
            onChange={(e) => setForm({ ...form, auditorName: e.target.value })}
            placeholder="Lead Auditor Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.witnessName}
            onChange={(e) => setForm({ ...form, witnessName: e.target.value })}
            placeholder="Dual Witness Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.sealCondition}
            onChange={(e) => setForm({ ...form, sealCondition: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {["Intact", "Replaced", "Tampered"].map((s) => (
              <option key={s} value={s}>
                Seal: {s}
              </option>
            ))}
          </select>
          <input
            value={form.discrepancyNote}
            onChange={(e) => setForm({ ...form, discrepancyNote: e.target.value })}
            placeholder="Observation / Discrepancy Note"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer px-2">
            <input
              type="checkbox"
              checked={form.physicalCountMatched}
              onChange={(e) => setForm({ ...form, physicalCountMatched: e.target.checked })}
            />
            Physical Stock Count Matched
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer px-2">
            <input
              type="checkbox"
              checked={form.cameraCheckOk}
              onChange={(e) => setForm({ ...form, cameraCheckOk: e.target.checked })}
            />
            Vault CCTV Recording OK
          </label>
          <button
            type="submit"
            className="lg:col-span-2 sm:justify-self-end inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
          >
            <FiPlus /> Sign Off Inspection
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : audits.length === 0 ? (
          <EmptyState
            title="No Vault Inspections Logged"
            description="Record dual-witness narcotics vault checks above."
          />
        ) : (
          <div className="space-y-3">
            {audits.map((a) => (
              <div
                key={a._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-rose-300">
                      {a.auditCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        a.sealCondition === "Tampered"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      Seal {a.sealCondition}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(a.inspectedAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Auditor: {a.auditorName} &bull; Witness: {a.witnessName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Physical Count: {a.physicalCountMatched ? "Matched ✓" : "Mismatch ✕"} &bull;
                    CCTV: {a.cameraCheckOk ? "OK ✓" : "Issue ✕"}
                    {a.discrepancyNote ? ` • ${a.discrepancyNote}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete vault audit"
                  onClick={() => remove(a._id)}
                  className="p-2 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer self-start sm:self-center"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default VaultAuditsPage;
