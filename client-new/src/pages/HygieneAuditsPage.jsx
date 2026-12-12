import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiTrash2 } from "react-icons/fi";

function HygieneAuditsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    areaName: "Cold Room",
    tempC: "5",
    humidityPct: "45",
    scorePct: "98",
    inspectorName: "",
    findings: "",
    pestCheckOk: true,
    sanitizerRestocked: true,
  });

  const loadItems = useCallback(() => {
    API.get("/hygiene-audits")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Hygiene audit load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/hygiene-audits", form);
      setForm({
        areaName: "Cold Room",
        tempC: "5",
        humidityPct: "45",
        scorePct: "98",
        inspectorName: "",
        findings: "",
        pestCheckOk: true,
        sanitizerRestocked: true,
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Hygiene Inspection Logged",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not record audit",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/hygiene-audits/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete hygiene audit error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiCheckCircle className="text-emerald-400" /> WHO-GDP Hub Hygiene &amp; Sanitation Audits
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Verify store temperature, relative humidity, pest checks, and sanitation readiness across hub zones.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
        >
          <select
            value={form.areaName}
            onChange={(e) => setForm({ ...form, areaName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Cold Room">Cold Room</option>
            <option value="Dispensing Counter">Dispensing Counter</option>
            <option value="Narcotics Cage">Narcotics Cage</option>
            <option value="Loading Bay">Loading Bay</option>
            <option value="Packing Zone">Packing Zone</option>
          </select>
          <input
            type="number"
            step="0.1"
            required
            placeholder="Zone Temp (°C)"
            value={form.tempC}
            onChange={(e) => setForm({ ...form, tempC: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            max="100"
            required
            placeholder="Humidity (% RH)"
            value={form.humidityPct}
            onChange={(e) => setForm({ ...form, humidityPct: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            max="100"
            placeholder="Hygiene Score %"
            value={form.scorePct}
            onChange={(e) => setForm({ ...form, scorePct: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            required
            placeholder="Inspector Name"
            value={form.inspectorName}
            onChange={(e) => setForm({ ...form, inspectorName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Sanitation / Pest Findings"
            value={form.findings}
            onChange={(e) => setForm({ ...form, findings: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <div className="flex flex-wrap items-center gap-4 px-2">
            <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pestCheckOk}
                onChange={(e) => setForm({ ...form, pestCheckOk: e.target.checked })}
              />
              Pest-Free
            </label>
            <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.sanitizerRestocked}
                onChange={(e) => setForm({ ...form, sanitizerRestocked: e.target.checked })}
              />
              Sanitized
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Log Audit
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiCheckCircle}
            title="No hygiene audits logged"
            description="Record daily WHO-GDP store temperature and hygiene checks above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {items.map((a) => (
              <div
                key={a._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-emerald-300">
                    {a.auditCode}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black">
                      {a.scorePct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(a._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${a.auditCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-black text-white">{a.areaName}</h3>
                <p className="text-slate-300">
                  {a.tempC}°C • {a.humidityPct}% RH • Pest Check:{" "}
                  {a.pestCheckOk ? "OK" : "Alert"} • Sanitized:{" "}
                  {a.sanitizerRestocked ? "Yes" : "Pending"}
                </p>
                <p className="text-[11px] text-slate-400">
                  Inspector: {a.inspectorName} • {new Date(a.auditedAt).toLocaleString()}
                </p>
                {a.findings && <p className="text-slate-300 italic">{a.findings}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default HygieneAuditsPage;
