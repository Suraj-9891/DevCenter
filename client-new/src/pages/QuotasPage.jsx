import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiLock, FiPlus, FiTrash2 } from "react-icons/fi";

function QuotasPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    clinicName: "",
    doctorName: "",
    drugName: "",
    periodMonth: new Date().toISOString().slice(0, 7),
    monthlyCapUnits: "50",
  });

  const loadItems = useCallback(() => {
    API.get("/quotas")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Quotas load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/quotas", form);
      setForm({
        clinicName: "",
        doctorName: "",
        drugName: "",
        periodMonth: new Date().toISOString().slice(0, 7),
        monthlyCapUnits: "50",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Clinic Quota Set",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create quota",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleConsume = async (id, units = 5) => {
    try {
      await API.patch(`/quotas/${id}/consume`, { units });
      loadItems();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Cap Reached",
        text: err.response?.data?.message || "Cannot exceed monthly cap",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await API.put(`/quotas/${id}`, { status });
      loadItems();
    } catch (err) {
      console.error("Update quota error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/quotas/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete quota error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiLock className="text-amber-400" /> Clinic &amp; ICU Controlled-Drug Quotas
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Enforce monthly narcotic and schedule-X dispense ceilings per authorized institution.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            required
            placeholder="Clinic / ICU Name"
            value={form.clinicName}
            onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Authorizing Doctor"
            value={form.doctorName}
            onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            required
            placeholder="Controlled Drug Name"
            value={form.drugName}
            onChange={(e) => setForm({ ...form, drugName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="month"
            value={form.periodMonth}
            onChange={(e) => setForm({ ...form, periodMonth: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="1"
            required
            placeholder="Monthly Cap Units"
            value={form.monthlyCapUnits}
            onChange={(e) => setForm({ ...form, monthlyCapUnits: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Set Quota
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiLock}
            title="No clinic quotas configured"
            description="Create monthly controlled-substance caps per clinic above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {items.map((q) => {
              const pct = Math.min(
                100,
                Math.round(((q.consumedUnits || 0) / (q.monthlyCapUnits || 1)) * 100)
              );
              return (
                <div
                  key={q._id}
                  className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        {q.quotaCode} • {q.periodMonth}
                      </span>
                      <h3 className="text-base font-black text-white">
                        {q.clinicName} — {q.drugName}
                      </h3>
                      {q.doctorName && (
                        <p className="text-[11px] text-slate-400">Prescriber: {q.doctorName}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status for ${q.quotaCode}`}
                        value={q.status}
                        onChange={(e) => handleStatus(q._id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-white font-bold"
                      >
                        <option value="Active">Active</option>
                        <option value="Exhausted">Exhausted</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(q._id)}
                        className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                        aria-label={`Delete ${q.quotaCode}`}
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="text-slate-300">
                        Used: {q.consumedUnits} / {q.monthlyCapUnits} units
                      </span>
                      <span className={pct >= 90 ? "text-rose-300" : "text-emerald-300"}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90 ? "bg-rose-500" : "bg-amber-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleConsume(q._id, 1)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-bold text-slate-200 cursor-pointer"
                    >
                      +1 Unit Dispensed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConsume(q._id, 5)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-bold text-slate-200 cursor-pointer"
                    >
                      +5 Units Dispensed
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default QuotasPage;
