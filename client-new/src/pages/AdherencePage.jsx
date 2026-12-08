import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FaWhatsapp } from "react-icons/fa";
import { FiBell, FiCheckCircle, FiPlus, FiTrash2 } from "react-icons/fi";

function AdherencePage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [form, setForm] = useState({
    patientName: "",
    contact: "",
    medicineName: "",
    dosageSchedule: "1 tab morning & night",
    daysSupply: 30,
  });

  const loadPlans = useCallback(() => {
    API.get("/adherence")
      .then(({ data }) => setPlans(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Adherence load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const createPlan = async (e) => {
    e.preventDefault();
    try {
      await API.post("/adherence", {
        ...form,
        daysSupply: Number(form.daysSupply) || 30,
      });
      setForm({
        patientName: "",
        contact: "",
        medicineName: "",
        dosageSchedule: "1 tab morning & night",
        daysSupply: 30,
      });
      loadPlans();
      Swal.fire({
        icon: "success",
        title: "Adherence Regimen Saved",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create plan",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const markReminded = async (id) => {
    try {
      await API.put(`/adherence/${id}/remind`);
      loadPlans();
    } catch (err) {
      console.error(err);
    }
  };

  const removePlan = async (id) => {
    try {
      await API.delete(`/adherence/${id}`);
      loadPlans();
    } catch (err) {
      console.error(err);
    }
  };

  const nowTs = new Date().getTime();
  const filtered = plans.filter((p) => {
    if (filter === "DUE") return new Date(p.nextReminderAt).getTime() <= nowTs;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiBell className="text-emerald-400" /> Patient Medication Adherence &amp; Reminders
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Track chronic-care dosage schedules and trigger timely WhatsApp refill follow-ups.
            </p>
          </div>
          <div className="flex gap-2">
            {["ALL", "DUE"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                  filter === f
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900/70 border border-white/10 text-slate-300"
                }`}
              >
                {f === "ALL" ? "All Regimens" : "Due / Overdue Calls"}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={createPlan}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            placeholder="Patient Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            placeholder="Phone / WhatsApp"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
            placeholder="Chronic Medicine Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.dosageSchedule}
            onChange={(e) => setForm({ ...form, dosageSchedule: e.target.value })}
            placeholder="Dosage Schedule"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              value={form.daysSupply}
              onChange={(e) => setForm({ ...form, daysSupply: e.target.value })}
              placeholder="Days"
              className="w-24 bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
            />
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <FiPlus /> Add
            </button>
          </div>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiBell}
            title="No adherence plans queued"
            description="Register chronic therapy patients above to track refill reminders."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => {
              const waPhone = (p.contact || "").replace(/\D/g, "").slice(-10);
              const waText = encodeURIComponent(
                `Hello ${p.patientName}, friendly HubCenter reminder: your ${p.medicineName} (${p.dosageSchedule}) refill is scheduled. Reply YES to dispatch!`
              );
              const dueSoon = new Date(p.nextReminderAt).getTime() <= nowTs;
              return (
                <div
                  key={p._id}
                  className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black text-white text-sm">
                        {p.patientName} — {p.medicineName}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          dueSoon
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        Next: {new Date(p.nextReminderAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {p.dosageSchedule} • {p.daysSupply}d cycle • Reminded {p.reminderCount || 0} times
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {waPhone && (
                      <a
                        href={`https://wa.me/91${waPhone}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/35 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <FaWhatsapp size={14} /> WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => markReminded(p._id)}
                      className="px-3 py-2 rounded-xl bg-violet-600/20 border border-violet-500/35 text-violet-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <FiCheckCircle size={13} /> Mark Reminded
                    </button>
                    <button
                      type="button"
                      onClick={() => removePlan(p._id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                      aria-label="Delete adherence plan"
                    >
                      <FiTrash2 size={14} />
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

export default AdherencePage;
