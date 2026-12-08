import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { FiAlertTriangle, FiPlus, FiThermometer, FiTrash2 } from "react-icons/fi";

function ColdStoragePage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    unitName: "Walk-In Cooler A",
    unitCode: "CLR-01",
    branchCode: "MAIN",
    targetMinC: 2,
    targetMaxC: 8,
    recordedTempC: "",
    note: "",
  });

  const loadLogs = useCallback(() => {
    API.get("/cold-storage")
      .then(({ data }) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Cold storage error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post("/cold-storage", {
        ...form,
        targetMinC: Number(form.targetMinC),
        targetMaxC: Number(form.targetMaxC),
        recordedTempC: Number(form.recordedTempC),
      });
      setForm({ ...form, recordedTempC: "", note: "" });
      loadLogs();
      Swal.fire({
        icon: data.excursionDetected ? "warning" : "success",
        title: data.excursionDetected ? "Temperature Excursion Alert!" : "Temp Reading Logged",
        timer: 1500,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Failed to log temperature",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/cold-storage/${id}`);
      loadLogs();
    } catch (err) {
      console.error(err);
    }
  };

  const chartData = [...logs]
    .slice(0, 20)
    .reverse()
    .map((l) => ({
      time: new Date(l.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      temp: l.recordedTempC,
      unit: l.unitCode,
    }));

  const excursionsCount = logs.filter((l) => l.excursionDetected).length;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiThermometer className="text-cyan-400" /> Cold-Chain Storage &amp; Fridge Monitor
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Log hub refrigerator &amp; freezer telemetry with automated 2–8°C thermal excursion alerts.
            </p>
          </div>
          {excursionsCount > 0 && (
            <span className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-black flex items-center gap-2">
              <FiAlertTriangle /> {excursionsCount} Excursions Detected
            </span>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.unitName}
            onChange={(e) => setForm({ ...form, unitName: e.target.value })}
            placeholder="Cooler / Freezer Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={form.unitCode}
              onChange={(e) => setForm({ ...form, unitCode: e.target.value })}
              placeholder="Code (CLR-01)"
              className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white uppercase outline-none"
            />
            <input
              value={form.branchCode}
              onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
              placeholder="Branch"
              className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white uppercase outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.1"
              value={form.targetMinC}
              onChange={(e) => setForm({ ...form, targetMinC: e.target.value })}
              placeholder="Min °C"
              className="bg-slate-950/70 border border-white/10 rounded-xl px-2.5 py-2.5 text-sm text-white outline-none"
            />
            <input
              type="number"
              step="0.1"
              value={form.targetMaxC}
              onChange={(e) => setForm({ ...form, targetMaxC: e.target.value })}
              placeholder="Max °C"
              className="bg-slate-950/70 border border-white/10 rounded-xl px-2.5 py-2.5 text-sm text-white outline-none"
            />
            <input
              type="number"
              step="0.1"
              required
              value={form.recordedTempC}
              onChange={(e) => setForm({ ...form, recordedTempC: e.target.value })}
              placeholder="Actual °C"
              className="bg-slate-950/70 border border-cyan-500/40 rounded-xl px-2.5 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Inspection Note"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Record Fridge Telemetry Reading
          </button>
        </form>

        {chartData.length > 0 && (
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
              Recent Temperature Trend (°C)
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", borderRadius: 12 }}
                  />
                  <Line type="monotone" dataKey="temp" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {loading ? (
          <PageSkeleton count={4} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={FiThermometer}
            title="No fridge telemetry logged yet"
            description="Record refrigerator checks above to track 2–8°C compliance."
          />
        ) : (
          <div className="space-y-3">
            {logs.map((l) => (
              <div
                key={l._id}
                className={`bg-slate-900/60 border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${
                  l.excursionDetected ? "border-rose-500/40" : "border-white/10"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-300">
                      [{l.unitCode} • {l.branchCode}]
                    </span>
                    <h3 className="font-black text-white text-sm">{l.unitName}</h3>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        l.excursionDetected
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {l.recordedTempC}°C {l.excursionDetected ? "EXCURSION" : "SAFE"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Range: {l.targetMinC}–{l.targetMaxC}°C • Logged by {l.recordedBy} on{" "}
                    {new Date(l.createdAt).toLocaleString()} {l.note ? `• "${l.note}"` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(l._id)}
                  className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                  aria-label="Delete reading"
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

export default ColdStoragePage;
