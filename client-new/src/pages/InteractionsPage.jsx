import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAlertTriangle, FiCheckCircle, FiPlus, FiShield, FiTrash2 } from "react-icons/fi";

function InteractionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    drugA: "",
    drugB: "",
    severity: "Major",
    clinicalEffect: "",
    recommendation: "",
  });
  const [screenInput, setScreenInput] = useState("");
  const [screenResult, setScreenResult] = useState(null);

  const loadItems = useCallback(() => {
    API.get("/interactions")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Interactions load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/interactions", form);
      setForm({ drugA: "", drugB: "", severity: "Major", clinicalEffect: "", recommendation: "" });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Interaction Rule Added",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create interaction rule",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleScreen = async (e) => {
    e.preventDefault();
    const medicines = screenInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const { data } = await API.post("/interactions/check", { medicines });
      setScreenResult(data);
    } catch (err) {
      console.error("Screen check error:", err);
    }
  };

  const handleToggle = async (item) => {
    try {
      await API.put(`/interactions/${item._id}`, { isActive: !item.isActive });
      loadItems();
    } catch (err) {
      console.error("Toggle interaction error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/interactions/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete interaction error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiShield className="text-rose-400" /> Clinical Drug Interaction Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Define contraindicated &amp; major medicine pairs and screen multi-drug prescriptions before dispatch.
          </p>
        </div>

        {/* Live Medicine List Screener */}
        <form
          onSubmit={handleScreen}
          className="bg-slate-900/70 border border-violet-500/30 rounded-3xl p-5 space-y-3"
        >
          <p className="text-xs font-black uppercase tracking-wider text-violet-300">
            Quick Prescription Interaction Screener
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={screenInput}
              onChange={(e) => setScreenInput(e.target.value)}
              placeholder="Enter comma-separated medicine names (e.g. Warfarin, Aspirin, Paracetamol)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              Screen Order Drugs
            </button>
          </div>
          {screenResult && (
            <div className="pt-1 text-xs">
              {screenResult.matches?.length === 0 ? (
                <p className="text-emerald-300 font-bold inline-flex items-center gap-1.5">
                  <FiCheckCircle /> No dangerous interaction pairs detected across {screenResult.checkedCount} drug(s).
                </p>
              ) : (
                <div className="space-y-2">
                  {screenResult.matches.map((m) => (
                    <div
                      key={m._id}
                      className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 flex items-start gap-2"
                    >
                      <FiAlertTriangle className="shrink-0 mt-0.5 text-rose-400" />
                      <div>
                        <span className="font-black">
                          [{m.severity}] {m.drugA} + {m.drugB}:
                        </span>{" "}
                        {m.clinicalEffect} — {m.recommendation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>

        {/* Add Interaction Pair */}
        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            required
            placeholder="Drug A (e.g. Warfarin)"
            value={form.drugA}
            onChange={(e) => setForm({ ...form, drugA: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            required
            placeholder="Drug B (e.g. Aspirin)"
            value={form.drugB}
            onChange={(e) => setForm({ ...form, drugB: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.severity}
            onChange={(e) => setForm({ ...form, severity: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Contraindicated">Contraindicated</option>
            <option value="Major">Major</option>
            <option value="Moderate">Moderate</option>
          </select>
          <input
            required
            placeholder="Clinical Risk / Effect"
            value={form.clinicalEffect}
            onChange={(e) => setForm({ ...form, clinicalEffect: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Pharmacist Action Guidance"
            value={form.recommendation}
            onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Add Rule
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiShield}
            title="No clinical interaction rules yet"
            description="Add drug-pair safety alerts above to screen multi-item prescriptions."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {items.map((it) => (
              <div
                key={it._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-400">{it.pairCode}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        it.severity === "Contraindicated"
                          ? "bg-rose-500/20 text-rose-300"
                          : it.severity === "Major"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-cyan-500/20 text-cyan-300"
                      }`}
                    >
                      {it.severity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(it)}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                        it.isActive
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {it.isActive ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(it._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-slate-700 cursor-pointer"
                      aria-label={`Delete ${it.pairCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-black text-white">
                  {it.drugA} <span className="text-rose-400">+</span> {it.drugB}
                </p>
                <p className="text-slate-300">{it.clinicalEffect}</p>
                <p className="text-slate-400">Guidance: {it.recommendation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default InteractionsPage;
