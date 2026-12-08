import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiActivity, FiCheckCircle, FiPlus, FiTrash2, FiTruck } from "react-icons/fi";

function LabSamplesPage() {
  const [samples, setSamples] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    patientName: "",
    patientPhone: "",
    testType: "",
    biohazardSeal: "",
    pickupAddress: "",
    targetLabName: "Central Pathology Lab",
    carrierTempC: 4,
    assignedRider: "",
  });

  const loadAll = useCallback(() => {
    Promise.all([API.get("/lab-samples"), API.get("/users/delivery-boys")])
      .then(([sRes, rRes]) => {
        setSamples(Array.isArray(sRes.data) ? sRes.data : []);
        setRiders(Array.isArray(rRes.data) ? rRes.data : []);
      })
      .catch((err) => console.error("Lab samples error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/lab-samples", {
        ...form,
        assignedRider: form.assignedRider || null,
      });
      setForm({
        patientName: "",
        patientPhone: "",
        testType: "",
        biohazardSeal: "",
        pickupAddress: "",
        targetLabName: "Central Pathology Lab",
        carrierTempC: 4,
        assignedRider: "",
      });
      loadAll();
      Swal.fire({
        icon: "success",
        title: "Sample Pickup Scheduled",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not schedule pickup",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const advanceStatus = async (id, status) => {
    try {
      await API.put(`/lab-samples/${id}/status`, { status });
      loadAll();
    } catch (err) {
      console.error(err);
    }
  };

  const removeSample = async (id) => {
    try {
      await API.delete(`/lab-samples/${id}`);
      loadAll();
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
            <FiActivity className="text-emerald-400" /> Diagnostic Lab Specimen Pickups
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Reverse-chain logistics tracking patient specimen bags from doorstep collection to pathology labs.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            placeholder="Patient Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.patientPhone}
            onChange={(e) => setForm({ ...form, patientPhone: e.target.value })}
            placeholder="Phone"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.testType}
            onChange={(e) => setForm({ ...form, testType: e.target.value })}
            placeholder="Test Panel (e.g. HbA1c + CBC)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.biohazardSeal}
            onChange={(e) => setForm({ ...form, biohazardSeal: e.target.value })}
            placeholder="Biohazard Bag Seal (optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.pickupAddress}
            onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
            placeholder="Pickup Address / Clinic"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none sm:col-span-2"
          />
          <input
            value={form.targetLabName}
            onChange={(e) => setForm({ ...form, targetLabName: e.target.value })}
            placeholder="Destination Lab"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.assignedRider}
            onChange={(e) => setForm({ ...form, assignedRider: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">Assign Phlebotomy Rider (optional)</option>
            {riders.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Schedule Specimen Pickup
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : samples.length === 0 ? (
          <EmptyState
            icon={FiActivity}
            title="No specimen pickups queued"
            description="Schedule patient blood or pathology specimen collections above."
          />
        ) : (
          <div className="space-y-3">
            {samples.map((s) => (
              <div
                key={s._id}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-300">{s.sampleCode}</span>
                    <h3 className="font-black text-white text-sm">
                      {s.patientName} — {s.testType}
                    </h3>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-cyan-200">
                      {s.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    From: {s.pickupAddress} → <strong>{s.targetLabName}</strong>{" "}
                    {s.biohazardSeal ? `• Seal: ${s.biohazardSeal}` : ""}
                    {s.assignedRider?.name ? ` • Rider: ${s.assignedRider.name}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {s.status === "Scheduled" && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(s._id, "Collected")}
                      className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1"
                    >
                      <FiTruck size={13} /> Mark Collected
                    </button>
                  )}
                  {s.status === "Collected" && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(s._id, "Lab Dropped")}
                      className="px-3 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1"
                    >
                      <FiCheckCircle size={13} /> Lab Dropped
                    </button>
                  )}
                  {s.status === "Lab Dropped" && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(s._id, "Report Ready")}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                    >
                      Report Ready
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeSample(s._id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                    aria-label="Delete lab sample"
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

export default LabSamplesPage;
