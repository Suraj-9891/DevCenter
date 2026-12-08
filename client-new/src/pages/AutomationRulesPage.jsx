import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCpu, FiPause, FiPlay, FiPlus, FiTrash2 } from "react-icons/fi";

function AutomationRulesPage() {
  const [rules, setRules] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    priorityOrder: 10,
    matchZipPrefix: "",
    matchColdChain: "any",
    matchUrgent: "any",
    preferredVehicleType: "",
    preferredRider: "",
  });

  const loadData = useCallback(() => {
    Promise.all([API.get("/rules"), API.get("/users/delivery-boys")])
      .then(([rulesRes, ridersRes]) => {
        setRules(Array.isArray(rulesRes.data) ? rulesRes.data : []);
        setRiders(Array.isArray(ridersRes.data) ? ridersRes.data : []);
      })
      .catch((err) => console.error("Automation rules load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await API.post("/rules", {
        name: form.name.trim(),
        priorityOrder: Number(form.priorityOrder) || 10,
        matchZipPrefix: form.matchZipPrefix.trim(),
        matchColdChain:
          form.matchColdChain === "yes" ? true : form.matchColdChain === "no" ? false : null,
        matchUrgent: form.matchUrgent === "yes" ? true : form.matchUrgent === "no" ? false : null,
        preferredVehicleType: form.preferredVehicleType,
        preferredRider: form.preferredRider || null,
      });
      setForm({
        name: "",
        priorityOrder: 10,
        matchZipPrefix: "",
        matchColdChain: "any",
        matchUrgent: "any",
        preferredVehicleType: "",
        preferredRider: "",
      });
      loadData();
      Swal.fire({
        icon: "success",
        title: "Dispatch Rule Added",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create rule",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggleRule = async (id) => {
    try {
      await API.put(`/rules/${id}/toggle`);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const removeRule = async (id) => {
    try {
      await API.delete(`/rules/${id}`);
      loadData();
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
            <FiCpu className="text-violet-400" /> Smart Dispatch Auto-Routing Rules
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure priority routing evaluated during Auto-Dispatch before standard load-balancing fallback.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Rule Name (e.g. Cold-Chain Van Priority)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none sm:col-span-2"
          />
          <input
            type="number"
            min="1"
            value={form.priorityOrder}
            onChange={(e) => setForm({ ...form, priorityOrder: e.target.value })}
            placeholder="Priority (1 = highest)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.matchZipPrefix}
            onChange={(e) => setForm({ ...form, matchZipPrefix: e.target.value })}
            placeholder="ZIP Prefix (optional e.g. 560)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.matchColdChain}
            onChange={(e) => setForm({ ...form, matchColdChain: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="any">Cold-Chain: Any</option>
            <option value="yes">Cold-Chain Required</option>
            <option value="no">Ambient Only</option>
          </select>
          <select
            value={form.matchUrgent}
            onChange={(e) => setForm({ ...form, matchUrgent: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="any">Priority: Any</option>
            <option value="yes">Urgent Only</option>
            <option value="no">Normal Only</option>
          </select>
          <select
            value={form.preferredVehicleType}
            onChange={(e) => setForm({ ...form, preferredVehicleType: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">Preferred Vehicle: Any</option>
            <option value="Bike">Bike</option>
            <option value="Scooter">Scooter</option>
            <option value="EV">EV</option>
            <option value="Van">Van</option>
          </select>
          <select
            value={form.preferredRider}
            onChange={(e) => setForm({ ...form, preferredRider: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">Preferred Rider: Any Online</option>
            {riders.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name} ({r.vehicleType || "Rider"})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Save Routing Rule
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : rules.length === 0 ? (
          <EmptyState
            icon={FiCpu}
            title="No custom dispatch rules configured"
            description="Auto-dispatch currently uses standard zone matching and load balancing."
          />
        ) : (
          <div className="space-y-3">
            {rules.map((r) => (
              <div
                key={r._id}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-300 text-xs font-mono font-bold">
                      P{r.priorityOrder}
                    </span>
                    <h3 className="font-black text-white text-sm sm:text-base">{r.name}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.isActive
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-700/40 text-slate-400"
                      }`}
                    >
                      {r.isActive ? "ACTIVE" : "PAUSED"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    ZIP: {r.matchZipPrefix || "Any"} • Cold-Chain:{" "}
                    {r.matchColdChain === null ? "Any" : r.matchColdChain ? "Yes" : "No"} • Urgent:{" "}
                    {r.matchUrgent === null ? "Any" : r.matchUrgent ? "Yes" : "No"} → Target:{" "}
                    <span className="text-cyan-300 font-semibold">
                      {r.preferredRider?.name || r.preferredVehicleType || "Load Balanced"}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRule(r._id)}
                    className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-1.5"
                  >
                    {r.isActive ? <FiPause size={13} /> : <FiPlay size={13} />}
                    {r.isActive ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRule(r._id)}
                    className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25"
                    aria-label="Delete rule"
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

export default AutomationRulesPage;
