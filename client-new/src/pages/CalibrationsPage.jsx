import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiSliders, FiTrash2 } from "react-icons/fi";

function CalibrationsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    deviceName: "",
    serialNo: "",
    branchCode: "MAIN",
    lastCalibratedAt: "",
    nextDueDate: "",
    certificateNo: "",
    agencyName: "ISO Metrology Lab",
  });

  const loadDocs = useCallback(() => {
    API.get("/calibrations")
      .then(({ data }) => setDocs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Calibrations load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/calibrations", form);
      setForm({
        deviceName: "",
        serialNo: "",
        branchCode: "MAIN",
        lastCalibratedAt: "",
        nextDueDate: "",
        certificateNo: "",
        agencyName: "ISO Metrology Lab",
      });
      loadDocs();
      Swal.fire({
        icon: "success",
        title: "Calibration Certificate Registered",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not register equipment",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/calibrations/${id}`);
      loadDocs();
    } catch (err) {
      console.error(err);
    }
  };

  const nowTs = new Date().getTime();

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiSliders className="text-cyan-400" /> Hub Equipment Calibration Registry
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            ISO/GDP compliance ledger tracking calibration certificates for thermometer probes, IR guns, and digital scales.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.deviceName}
            onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
            placeholder="Instrument Name (e.g. IR Temp Gun #2)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.serialNo}
            onChange={(e) => setForm({ ...form, serialNo: e.target.value })}
            placeholder="Serial Number"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.certificateNo}
            onChange={(e) => setForm({ ...form, certificateNo: e.target.value })}
            placeholder="Certificate No."
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.agencyName}
            onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
            placeholder="Testing Lab / Agency"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400">Calibrated On</label>
            <input
              type="date"
              required
              value={form.lastCalibratedAt}
              onChange={(e) => setForm({ ...form, lastCalibratedAt: e.target.value })}
              className="w-full mt-1 bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-sm text-white [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400">Next Due Date</label>
            <input
              type="date"
              required
              value={form.nextDueDate}
              onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })}
              className="w-full mt-1 bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-sm text-white [color-scheme:dark]"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <FiPlus /> Register Instrument Calibration
            </button>
          </div>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : docs.length === 0 ? (
          <EmptyState
            icon={FiSliders}
            title="No calibration certificates registered"
            description="Add weighing scales, cold-chain loggers, or thermometers above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map((c) => {
              const daysLeft = Math.ceil((new Date(c.nextDueDate).getTime() - nowTs) / 86400000);
              const badge =
                daysLeft < 0
                  ? { cls: "bg-rose-500/20 text-rose-300", label: "OVERDUE" }
                  : daysLeft <= 30
                    ? { cls: "bg-amber-500/20 text-amber-300", label: `DUE IN ${daysLeft}D` }
                    : { cls: "bg-emerald-500/20 text-emerald-300", label: "VALID" };
              return (
                <div
                  key={c._id}
                  className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-300">{c.serialNo}</span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <h3 className="font-black text-white text-base mt-1">{c.deviceName}</h3>
                    <p className="text-xs text-slate-400">
                      Cert: {c.certificateNo || "N/A"} ({c.agencyName}) • Due:{" "}
                      {new Date(c.nextDueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiCheckCircle className="text-emerald-400" size={16} />
                    <button
                      type="button"
                      onClick={() => remove(c._id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                      aria-label="Delete calibration"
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

export default CalibrationsPage;
