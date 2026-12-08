import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAlertTriangle, FiPlus } from "react-icons/fi";

const SEVERITIES = ["Mild", "Moderate", "Severe", "Critical"];
const STATUSES = ["Open", "Under Clinical Review", "Escalated to Manufacturer", "Closed"];

function AdrReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    orderId: "",
    patientName: "",
    patientPhone: "",
    medicineName: "",
    batchNumber: "",
    severity: "Mild",
    symptoms: "",
    reportedBy: "Pharmacist",
  });

  const loadReports = useCallback(() => {
    API.get("/adr")
      .then(({ data }) => setReports(Array.isArray(data) ? data : []))
      .catch((err) => console.error("ADR load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/adr", form);
      setForm({
        orderId: "",
        patientName: "",
        patientPhone: "",
        medicineName: "",
        batchNumber: "",
        severity: "Mild",
        symptoms: "",
        reportedBy: "Pharmacist",
      });
      loadReports();
      Swal.fire({
        icon: "success",
        title: "ADR Case Logged",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: err.response?.data?.message || "Could not create ADR case",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const updateStatus = async (id, status, existingAction) => {
    const { value: actionTaken } = await Swal.fire({
      title: `Update ADR Status (${status})`,
      input: "text",
      inputLabel: "Clinical Action / Follow-up Note",
      inputValue: existingAction || "",
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
    });
    if (actionTaken === undefined) return;
    try {
      await API.put(`/adr/${id}`, { status, actionTaken });
      loadReports();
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
            <FiAlertTriangle className="text-rose-400" /> Pharmacovigilance &amp; ADR Desk
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor patient adverse drug reactions, severity triage, batch correlation, and manufacturer escalations.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.orderId}
            onChange={(e) => setForm({ ...form, orderId: e.target.value })}
            placeholder="Order ID (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            placeholder="Patient Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.patientPhone}
            onChange={(e) => setForm({ ...form, patientPhone: e.target.value })}
            placeholder="Patient Phone"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
            placeholder="Suspected Medicine Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.batchNumber}
            onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
            placeholder="Batch No. (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <select
            value={form.severity}
            onChange={(e) => setForm({ ...form, severity: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                Severity: {s}
              </option>
            ))}
          </select>
          <input
            value={form.symptoms}
            onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
            placeholder="Observed Symptoms / Reaction"
            required
            className="sm:col-span-2 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="lg:col-span-4 sm:justify-self-start inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Log ADR Case
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : reports.length === 0 ? (
          <EmptyState
            title="No Adverse Reactions Logged"
            description="ADR submissions from staff or patients on /track appear here for clinical review."
          />
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black font-mono text-rose-300">
                      {rep.reportCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 text-[10px] font-bold uppercase">
                      {rep.severity}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-slate-300 text-[10px] font-bold uppercase">
                      {rep.status}
                    </span>
                    {rep.orderId && (
                      <span className="text-[11px] text-cyan-300 font-bold">
                        Order: {rep.orderId}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    {rep.medicineName}{" "}
                    {rep.batchNumber ? `(${rep.batchNumber})` : ""} — {rep.patientName} (
                    {rep.patientPhone})
                  </h3>
                  <p className="text-xs text-slate-300">{rep.symptoms}</p>
                  {rep.actionTaken && (
                    <p className="text-xs text-emerald-300 font-semibold">
                      Clinical Action: {rep.actionTaken}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateStatus(rep._id, st, rep.actionTaken)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer border transition-colors ${
                        rep.status === st
                          ? "bg-violet-600 text-white border-violet-500"
                          : "bg-white/5 text-slate-300 border-white/10 hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdrReportsPage;
