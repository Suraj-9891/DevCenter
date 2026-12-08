import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiPlus, FiThermometer } from "react-icons/fi";

const PACK_TYPES = ["PCM-2to8", "Frozen-Gel-Pack", "Dry-Ice-Sleeves"];
const STAGES = ["Conditioning", "Ready", "Issued", "Needs Replacement"];

function CoolingPrepPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    unitCode: "",
    packType: "PCM-2to8",
    freezerZone: "Freezer-A",
    tempAtIssueC: "",
  });

  const loadUnits = useCallback(() => {
    API.get("/cooling-prep")
      .then(({ data }) => setUnits(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Cooling prep load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/cooling-prep", form);
      setForm({
        unitCode: "",
        packType: "PCM-2to8",
        freezerZone: "Freezer-A",
        tempAtIssueC: "",
      });
      loadUnits();
      Swal.fire({
        icon: "success",
        title: "Cooling Unit Registered",
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not register unit",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const advanceStage = async (id, status) => {
    try {
      await API.put(`/cooling-prep/${id}/stage`, { status });
      loadUnits();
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
            <FiThermometer className="text-cyan-400" /> Gel-Pack &amp; PCM Conditioning Log
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor pre-conditioning cycles for PCM ice bricks and gel packs before dispatch loading into insulated cold boxes.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            value={form.unitCode}
            onChange={(e) => setForm({ ...form, unitCode: e.target.value })}
            placeholder="Unit Code (e.g. PCM-104)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <select
            value={form.packType}
            onChange={(e) => setForm({ ...form, packType: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {PACK_TYPES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            value={form.freezerZone}
            onChange={(e) => setForm({ ...form, freezerZone: e.target.value })}
            placeholder="Freezer Bay (e.g. Freezer-A)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            step="0.1"
            value={form.tempAtIssueC}
            onChange={(e) => setForm({ ...form, tempAtIssueC: e.target.value })}
            placeholder="Probe Temp °C (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Log Pack
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : units.length === 0 ? (
          <EmptyState
            title="No Cooling Units Conditioned"
            description="Register PCM or frozen gel packs above to track pre-cool readiness and reuse cycles."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {units.map((u) => (
              <div
                key={u._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black font-mono text-cyan-300">
                    {u.unitCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      u.status === "Ready"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : u.status === "Issued"
                        ? "bg-violet-500/15 text-violet-300"
                        : u.status === "Needs Replacement"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Type: <span className="font-bold text-white">{u.packType}</span> &bull; Bay:{" "}
                  {u.freezerZone}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Cycles Used: {u.cycleCount}</span>
                  <span>
                    {u.tempAtIssueC !== null && u.tempAtIssueC !== undefined
                      ? `Temp: ${u.tempAtIssueC}°C`
                      : "Pending Probe"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => advanceStage(u._id, st)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer border ${
                        u.status === st
                          ? "bg-cyan-500 text-slate-950 border-cyan-400"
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

export default CoolingPrepPage;
