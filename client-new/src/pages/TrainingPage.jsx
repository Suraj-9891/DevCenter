import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAward, FiPlus, FiTrash2 } from "react-icons/fi";

function TrainingPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    staffName: "",
    staffRole: "Delivery Partner",
    moduleTitle: "",
    scorePct: "90",
    expiresAt: "",
    trainerName: "Hub QA Lead",
  });

  const loadItems = useCallback(() => {
    API.get("/training")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Training load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/training", form);
      setForm({
        staffName: "",
        staffRole: "Delivery Partner",
        moduleTitle: "",
        scorePct: "90",
        expiresAt: "",
        trainerName: "Hub QA Lead",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Training Score Recorded",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not log training record",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/training/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete training error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiAward className="text-violet-400" /> Staff SOP &amp; Cold-Chain Training Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Certify riders, pharmacists, and handlers on WHO-GDP excursion handling and delivery drills.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            required
            placeholder="Staff / Rider Name"
            value={form.staffName}
            onChange={(e) => setForm({ ...form, staffName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.staffRole}
            onChange={(e) => setForm({ ...form, staffRole: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Delivery Partner">Delivery Partner</option>
            <option value="Pharmacist">Pharmacist</option>
            <option value="Cold-Chain Handler">Cold-Chain Handler</option>
            <option value="Hub Supervisor">Hub Supervisor</option>
          </select>
          <input
            required
            placeholder="SOP Module Title"
            value={form.moduleTitle}
            onChange={(e) => setForm({ ...form, moduleTitle: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            max="100"
            required
            placeholder="Assessment Score %"
            value={form.scorePct}
            onChange={(e) => setForm({ ...form, scorePct: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="date"
            aria-label="Certification Expiry"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Record Score
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiAward}
            title="No SOP assessments recorded"
            description="Log cold-chain training drills and pass scores above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {items.map((t) => (
              <div
                key={t._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-violet-300">
                    {t.recordCode}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        t.passed ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {t.scorePct}% • {t.passed ? "Certified" : "Retake Needed"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(t._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${t.recordCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-black text-white">{t.staffName}</h3>
                <p className="text-slate-300 font-semibold">
                  {t.moduleTitle} ({t.staffRole})
                </p>
                <p className="text-[11px] text-slate-400">
                  Trainer: {t.trainerName} • Certified {new Date(t.certifiedAt).toLocaleDateString()}
                  {t.expiresAt ? ` • Exp ${new Date(t.expiresAt).toLocaleDateString()}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default TrainingPage;
