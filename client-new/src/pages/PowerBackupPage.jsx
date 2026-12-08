import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiZap } from "react-icons/fi";

const EVENT_TYPES = [
  "Grid Outage",
  "DG Auto-Start",
  "UPS Switchover",
  "Grid Restored",
  "Weekly Load Drill",
];

function PowerBackupPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    eventType: "Grid Outage",
    generatorUnit: "DG-Set-01",
    fuelConsumedLiters: "",
    fridgeTempImpactC: "",
    notes: "",
  });

  const loadLogs = useCallback(() => {
    API.get("/power-log")
      .then(({ data }) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Power log error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/power-log", form);
      setForm({
        eventType: "Grid Outage",
        generatorUnit: "DG-Set-01",
        fuelConsumedLiters: "",
        fridgeTempImpactC: "",
        notes: "",
      });
      loadLogs();
      Swal.fire({
        icon: "success",
        title: "Power Event Logged",
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not log power event",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const markRestored = async (id) => {
    try {
      await API.put(`/power-log/${id}/restore`, { notes: "Grid power restored safely" });
      loadLogs();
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
            <FiZap className="text-amber-400" /> Hub Power Backup &amp; Generator Monitor
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit power outages, DG generator run-hours, UPS cutovers, diesel usage, and cold-room temperature drift.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <select
            value={form.eventType}
            onChange={(e) => setForm({ ...form, eventType: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {EVENT_TYPES.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
          <input
            value={form.generatorUnit}
            onChange={(e) => setForm({ ...form, generatorUnit: e.target.value })}
            placeholder="Generator / UPS Unit"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.1"
            value={form.fuelConsumedLiters}
            onChange={(e) => setForm({ ...form, fuelConsumedLiters: e.target.value })}
            placeholder="Fuel Used (L)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            step="0.1"
            value={form.fridgeTempImpactC}
            onChange={(e) => setForm({ ...form, fridgeTempImpactC: e.target.value })}
            placeholder="Cold-Room Temp °C"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Log Event
          </button>
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Outage / Load Drill Notes"
            className="sm:col-span-2 lg:col-span-5 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
        </form>

        {loading ? (
          <PageSkeleton />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No Power Events Logged"
            description="Record outages, generator auto-starts, or load-test drills above."
          />
        ) : (
          <div className="space-y-3">
            {logs.map((l) => (
              <div
                key={l._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {l.eventType} — {l.generatorUnit}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        l.isResolved
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {l.isResolved ? "Restored / Closed" : "On Backup Power"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Started: {new Date(l.startedAt).toLocaleString()} &bull; Fuel:{" "}
                    {l.fuelConsumedLiters}L
                    {l.fridgeTempImpactC !== null && l.fridgeTempImpactC !== undefined
                      ? ` • Fridge: ${l.fridgeTempImpactC}°C`
                      : ""}
                  </p>
                  {l.notes && <p className="text-xs text-slate-300">{l.notes}</p>}
                </div>

                {!l.isResolved && (
                  <button
                    type="button"
                    onClick={() => markRestored(l._id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer shrink-0"
                  >
                    <FiCheckCircle size={14} /> Mark Grid Restored
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PowerBackupPage;
