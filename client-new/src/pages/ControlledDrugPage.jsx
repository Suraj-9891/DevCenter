import React, { useCallback, useEffect, useMemo, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiLock, FiPlus, FiPrinter, FiSearch, FiTrash2 } from "react-icons/fi";

function ControlledDrugPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [scheduleFilter, setScheduleFilter] = useState("ALL");
  const [form, setForm] = useState({
    drugName: "",
    scheduleClass: "Schedule X",
    batchNumber: "",
    qtyDispensed: 1,
    balanceAfter: 0,
    orderId: "",
    prescriptionRef: "",
    patientName: "",
    pharmacistName: "",
    witnessName: "",
  });

  const loadLogs = useCallback(() => {
    API.get("/controlled")
      .then(({ data }) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Controlled drug logs error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/controlled", {
        ...form,
        qtyDispensed: Number(form.qtyDispensed) || 1,
        balanceAfter: Number(form.balanceAfter) || 0,
      });
      setForm({
        drugName: "",
        scheduleClass: "Schedule X",
        batchNumber: "",
        qtyDispensed: 1,
        balanceAfter: 0,
        orderId: "",
        prescriptionRef: "",
        patientName: "",
        pharmacistName: "",
        witnessName: "",
      });
      loadLogs();
      Swal.fire({
        icon: "success",
        title: "Custody Entry Logged",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not record entry",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/controlled/${id}`);
      loadLogs();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (scheduleFilter !== "ALL" && l.scheduleClass !== scheduleFilter) return false;
      if (!q) return true;
      return (
        (l.drugName || "").toLowerCase().includes(q) ||
        (l.batchNumber || "").toLowerCase().includes(q) ||
        (l.patientName || "").toLowerCase().includes(q) ||
        (l.entryCode || "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, scheduleFilter]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiLock className="text-rose-400" /> Controlled Substance Custody Register
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Dual-witness Schedule-X, Narcotic &amp; Psychotropic dispensing ledger for regulatory inspection.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-2"
          >
            <FiPrinter /> Print Schedule-X Register
          </button>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            value={form.drugName}
            onChange={(e) => setForm({ ...form, drugName: e.target.value })}
            placeholder="Controlled Drug Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none lg:col-span-2"
          />
          <select
            value={form.scheduleClass}
            onChange={(e) => setForm({ ...form, scheduleClass: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="Schedule X">Schedule X</option>
            <option value="Narcotic">Narcotic</option>
            <option value="Psychotropic">Psychotropic</option>
          </select>
          <input
            value={form.batchNumber}
            onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
            placeholder="Batch No."
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="1"
              value={form.qtyDispensed}
              onChange={(e) => setForm({ ...form, qtyDispensed: e.target.value })}
              placeholder="Qty"
              className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
            />
            <input
              type="number"
              min="0"
              value={form.balanceAfter}
              onChange={(e) => setForm({ ...form, balanceAfter: e.target.value })}
              placeholder="Bal."
              className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <input
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            placeholder="Patient Full Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.prescriptionRef}
            onChange={(e) => setForm({ ...form, prescriptionRef: e.target.value })}
            placeholder="Rx Reference / Order ID"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.pharmacistName}
            onChange={(e) => setForm({ ...form, pharmacistName: e.target.value })}
            placeholder="Dispenser Pharmacist"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.witnessName}
            onChange={(e) => setForm({ ...form, witnessName: e.target.value })}
            placeholder="Co-Signing Witness Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Sign Custody Entry
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search drug, batch, patient, entry code..."
              className="w-full bg-slate-900/70 border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["ALL", "Schedule X", "Narcotic", "Psychotropic"].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScheduleFilter(sc)}
                className={`px-3 py-2 rounded-xl text-xs font-bold ${
                  scheduleFilter === sc
                    ? "bg-rose-600 text-white"
                    : "bg-slate-900/70 border border-white/10 text-slate-300"
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiLock}
            title="No controlled drug records found"
            description="Dual-witness Schedule-X and narcotic dispensations logged above appear here."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filtered.map((l) => (
                <div key={l._id} className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-rose-300 font-bold">{l.entryCode}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                      {l.scheduleClass}
                    </span>
                  </div>
                  <h3 className="font-black text-white text-sm">{l.drugName} ({l.batchNumber})</h3>
                  <p className="text-xs text-slate-300">
                    Patient: {l.patientName} • Qty: {l.qtyDispensed} (Bal: {l.balanceAfter})
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Dispenser: {l.pharmacistName} | Witness: {l.witnessName}
                  </p>
                </div>
              ))}
            </div>

            <div className="hidden md:block bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3.5">Entry</th>
                    <th className="px-4 py-3.5">Drug / Batch</th>
                    <th className="px-4 py-3.5">Class</th>
                    <th className="px-4 py-3.5">Patient / Rx</th>
                    <th className="px-4 py-3.5">Qty / Bal</th>
                    <th className="px-4 py-3.5">Dispenser &amp; Witness</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((l) => (
                    <tr key={l._id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-xs text-rose-300 font-bold">{l.entryCode}</td>
                      <td className="px-4 py-3 font-bold text-white">
                        {l.drugName} <span className="text-xs font-mono text-slate-400">({l.batchNumber})</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-rose-300">{l.scheduleClass}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {l.patientName} {l.prescriptionRef ? `(${l.prescriptionRef})` : ""}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono">
                        -{l.qtyDispensed} / {l.balanceAfter}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {l.pharmacistName} + <strong>{l.witnessName}</strong>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(l._id)}
                          className="p-2 rounded-lg bg-rose-500/15 text-rose-300"
                          aria-label="Delete controlled entry"
                        >
                          <FiTrash2 size={14} />
                        </button>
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

export default ControlledDrugPage;
