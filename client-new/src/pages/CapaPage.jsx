import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckSquare, FiPlus } from "react-icons/fi";

const SOURCES = [
  "Temp Excursion",
  "Late SLA",
  "Seal Tamper",
  "Customer Complaint",
  "Internal Audit",
];
const STATUSES = ["Open", "In Progress", "Verified Closed"];

function CapaPage() {
  const [capas, setCapas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    source: "Temp Excursion",
    linkedRef: "",
    rootCause: "",
    correctiveAction: "",
    preventiveAction: "",
    ownerName: "",
    dueDate: "",
  });

  const loadCapas = useCallback(() => {
    API.get("/capa")
      .then(({ data }) => setCapas(Array.isArray(data) ? data : []))
      .catch((err) => console.error("CAPA load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCapas();
  }, [loadCapas]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/capa", form);
      setForm({
        source: "Temp Excursion",
        linkedRef: "",
        rootCause: "",
        correctiveAction: "",
        preventiveAction: "",
        ownerName: "",
        dueDate: "",
      });
      loadCapas();
      Swal.fire({
        icon: "success",
        title: "Quality CAPA Created",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create CAPA ticket",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const updateStage = async (id, status) => {
    try {
      await API.put(`/capa/${id}`, { status });
      loadCapas();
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
            <FiCheckSquare className="text-fuchsia-400" /> Quality &amp; GDP CAPA Desk
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Document non-conformance root causes, corrective fixes, and long-term preventive actions for audit sign-off.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <select
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            value={form.linkedRef}
            onChange={(e) => setForm({ ...form, linkedRef: e.target.value })}
            placeholder="Linked Order / Unit Ref"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            placeholder="Action Owner Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Target Due Date
            </label>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <input
            value={form.rootCause}
            onChange={(e) => setForm({ ...form, rootCause: e.target.value })}
            placeholder="Identified Root Cause"
            required
            className="sm:col-span-2 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.correctiveAction}
            onChange={(e) => setForm({ ...form, correctiveAction: e.target.value })}
            placeholder="Immediate Corrective Action"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.preventiveAction}
            onChange={(e) => setForm({ ...form, preventiveAction: e.target.value })}
            placeholder="Preventive Control"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="lg:col-span-4 sm:justify-self-start inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Open CAPA Ticket
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : capas.length === 0 ? (
          <EmptyState
            title="No CAPA Tickets Opened"
            description="Open a root-cause CAPA ticket above for temperature excursions or audit findings."
          />
        ) : (
          <div className="space-y-3">
            {capas.map((c) => (
              <div
                key={c._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black font-mono text-fuchsia-300">
                      {c.capaCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-slate-300 text-[10px] font-bold uppercase">
                      {c.source}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        c.status === "Verified Closed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.linkedRef && (
                      <span className="text-[11px] text-cyan-300">Ref: {c.linkedRef}</span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Root Cause: {c.rootCause}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Owner: {c.ownerName} &bull; Due:{" "}
                    {new Date(c.dueDate).toLocaleDateString()}
                  </p>
                  {c.correctiveAction && (
                    <p className="text-xs text-slate-300">
                      Corrective: {c.correctiveAction}
                    </p>
                  )}
                  {c.preventiveAction && (
                    <p className="text-xs text-emerald-300">
                      Preventive: {c.preventiveAction}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateStage(c._id, st)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer border ${
                        c.status === st
                          ? "bg-fuchsia-600 text-white border-fuchsia-500"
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

export default CapaPage;
