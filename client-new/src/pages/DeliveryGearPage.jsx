import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiActivity, FiArchive, FiCheckCircle, FiTruck } from "react-icons/fi";

function DeliveryGearPage() {
  const [vehicles, setVehicles] = useState([]);
  const [assets, setAssets] = useState([]);
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadGear = useCallback(() => {
    Promise.all([
      API.get("/vehicles/my").catch(() => ({ data: [] })),
      API.get("/assets/my").catch(() => ({ data: [] })),
      API.get("/lab-samples").catch(() => ({ data: [] })),
    ])
      .then(([vRes, aRes, sRes]) => {
        setVehicles(Array.isArray(vRes.data) ? vRes.data : []);
        setAssets(Array.isArray(aRes.data) ? aRes.data : []);
        setSamples(Array.isArray(sRes.data) ? sRes.data : []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadGear();
  }, [loadGear]);

  const advanceSample = async (id, status) => {
    try {
      await API.put(`/lab-samples/${id}/status`, { status });
      Swal.fire({
        icon: "success",
        title: `Specimen Marked ${status}`,
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadGear();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-8">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiArchive className="text-cyan-400" /> My Gear, Vehicle &amp; Lab Pickups
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect assigned fleet vehicles, issued thermal cooler boxes, and diagnostic specimen pickups.
          </p>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FiTruck className="text-violet-400" /> Assigned Hub Vehicle ({vehicles.length})
              </h2>
              {vehicles.length === 0 ? (
                <EmptyState
                  icon={FiTruck}
                  title="No vehicle assigned in system"
                  description="Contact your Hub Manager if you are riding a pool vehicle."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {vehicles.map((v) => (
                    <div
                      key={v._id}
                      className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-black text-lg text-cyan-300">{v.plateNumber}</span>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                          {v.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white">
                        {v.vehicleType} {v.modelName ? `• ${v.modelName}` : ""}
                      </p>
                      <p className="text-xs text-slate-400">
                        Odometer: {v.currentOdometerKm || 0} km • Insurance:{" "}
                        {v.insuranceExpiry ? new Date(v.insuranceExpiry).toLocaleDateString() : "N/A"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FiArchive className="text-cyan-400" /> Issued Reusable Thermal Gear ({assets.length})
              </h2>
              {assets.length === 0 ? (
                <p className="text-xs text-slate-500">No cooler boxes currently checked out under your name.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {assets.map((a) => (
                    <div
                      key={a._id}
                      className="p-4 rounded-2xl bg-slate-900/60 border border-cyan-500/25 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-mono text-sm font-black text-cyan-300">{a.assetTag}</p>
                        <p className="text-xs text-white font-bold">{a.assetType}</p>
                        <p className="text-[11px] text-slate-400">Condition: {a.condition}</p>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
                        Held by Rider
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FiActivity className="text-emerald-400" /> Assigned Diagnostic Lab Pickups ({samples.length})
              </h2>
              {samples.length === 0 ? (
                <p className="text-xs text-slate-500">No pathology specimen pickups assigned today.</p>
              ) : (
                <div className="space-y-3">
                  {samples.map((s) => (
                    <div
                      key={s._id}
                      className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-emerald-300">{s.sampleCode}</span>
                        <p className="text-sm font-black text-white">
                          {s.patientName} — {s.testType}
                        </p>
                        <p className="text-xs text-slate-400">
                          {s.pickupAddress} → {s.targetLabName} • {s.status}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {s.status === "Scheduled" && (
                          <button
                            type="button"
                            onClick={() => advanceSample(s._id, "Collected")}
                            className="px-3 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold"
                          >
                            Mark Collected
                          </button>
                        )}
                        {s.status === "Collected" && (
                          <button
                            type="button"
                            onClick={() => advanceSample(s._id, "Lab Dropped")}
                            className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <FiCheckCircle size={13} /> Lab Dropped
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DeliveryGearPage;
