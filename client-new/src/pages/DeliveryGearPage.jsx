import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiActivity, FiArchive, FiCheckCircle, FiShield, FiTruck } from "react-icons/fi";

function DeliveryGearPage() {
  const [vehicles, setVehicles] = useState([]);
  const [assets, setAssets] = useState([]);
  const [samples, setSamples] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [creds, setCreds] = useState({ profile: null, certificates: [] });
  const [loading, setLoading] = useState(true);
  const [nowTs] = useState(() => Date.now());
  const [assetConditions, setAssetConditions] = useState({});
  const [returningAssetId, setReturningAssetId] = useState("");

  const loadGear = useCallback(() => {
    Promise.all([
      API.get("/vehicles/my").catch(() => ({ data: [] })),
      API.get("/assets/my").catch(() => ({ data: [] })),
      API.get("/lab-samples").catch(() => ({ data: [] })),
      API.get("/delivery/my-rentals").catch(() => ({ data: [] })),
      API.get("/delivery/my-credentials").catch(() => ({ data: { profile: null, certificates: [] } })),
    ])
      .then(([vRes, aRes, sRes, rRes, cRes]) => {
        setVehicles(Array.isArray(vRes.data) ? vRes.data : []);
        setAssets(Array.isArray(aRes.data) ? aRes.data : []);
        setSamples(Array.isArray(sRes.data) ? sRes.data : []);
        setRentals(Array.isArray(rRes.data) ? rRes.data : []);
        setCreds(cRes.data || { profile: null, certificates: [] });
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

  const markRentalPickedUp = async (id) => {
    try {
      await API.put(`/delivery/my-rentals/${id}/pickup`, {
        conditionOnReturn: "Picked up from patient cleanly",
      });
      Swal.fire({
        icon: "success",
        title: "Rental Equipment Collected",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadGear();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReturnAsset = async (asset) => {
    const condition = assetConditions[asset._id] || asset.condition || "Good";
    setReturningAssetId(asset._id);
    try {
      await API.put(`/assets/${asset._id}/rider-return`, { condition });
      Swal.fire({
        icon: "success",
        title: `${asset.assetTag} Returned to Hub`,
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadGear();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Return Failed",
        text: err.response?.data?.message || "Could not return thermal asset",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setReturningAssetId("");
    }
  };

  const daysUntil = (dt) => {
    if (!dt) return null;
    return Math.ceil((new Date(dt).getTime() - nowTs) / 86400000);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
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
                      className="p-4 rounded-2xl bg-slate-900/60 border border-cyan-500/25 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-sm font-black text-cyan-300">{a.assetTag}</p>
                          <p className="text-xs text-white font-bold">{a.assetType}</p>
                          <p className="text-[11px] text-slate-400">Condition: {a.condition}</p>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
                          Held by Rider
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                        <select
                          aria-label={`Condition for ${a.assetTag}`}
                          value={assetConditions[a._id] || a.condition || "Good"}
                          onChange={(e) =>
                            setAssetConditions((prev) => ({ ...prev, [a._id]: e.target.value }))
                          }
                          className="flex-1 min-w-[130px] px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                        >
                          <option value="Good">Good Condition</option>
                          <option value="Needs Cleaning">Needs Cleaning</option>
                          <option value="Damaged">Damaged</option>
                        </select>
                        <button
                          type="button"
                          disabled={returningAssetId === a._id}
                          onClick={() => handleReturnAsset(a)}
                          className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer"
                        >
                          {returningAssetId === a._id ? "Returning..." : "Return to Hub"}
                        </button>
                      </div>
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

            {/* Assigned Medical Rental Equipment Pickups */}
            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FiActivity className="text-amber-400" /> Assigned Home-Care Rental Pickups ({rentals.length})
              </h2>
              {rentals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No medical rental equipment pickups assigned to you right now.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rentals.map((r) => (
                    <div
                      key={r._id}
                      className="p-4 rounded-2xl bg-slate-900/60 border border-amber-500/25 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-amber-300">
                          {r.rentalCode} &bull; {r.serialNumber}
                        </span>
                        <p className="text-sm font-black text-white">
                          {r.assetName} — {r.patientName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {r.address || r.patientPhone} &bull; Due:{" "}
                          {new Date(r.dueReturnAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => markRentalPickedUp(r._id)}
                        className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                      >
                        Mark Picked Up
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rider Compliance & Document Expiry Vault */}
            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FiShield className="text-violet-400" /> Compliance &amp; Document Expiry Vault
              </h2>
              <div className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5">
                    <p className="text-[10px] uppercase text-slate-400 font-bold">Driver License</p>
                    <p className="text-sm font-black text-white mt-0.5">
                      {creds.profile?.licenseNumber || "Not On File"}
                    </p>
                    <p className="text-[11px] text-cyan-300 mt-0.5">
                      {creds.profile?.licenseExpiry
                        ? `${daysUntil(creds.profile.licenseExpiry)} days left`
                        : "Update via Profile"}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5">
                    <p className="text-[10px] uppercase text-slate-400 font-bold">Insurance Validity</p>
                    <p className="text-sm font-black text-white mt-0.5">
                      {creds.profile?.insuranceExpiry
                        ? new Date(creds.profile.insuranceExpiry).toLocaleDateString()
                        : "Pending Upload"}
                    </p>
                    <p className="text-[11px] text-amber-300 mt-0.5">
                      {creds.profile?.insuranceExpiry
                        ? `${daysUntil(creds.profile.insuranceExpiry)} days remaining`
                        : "Contact Hub Admin"}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5">
                    <p className="text-[10px] uppercase text-slate-400 font-bold">BGV &amp; Safety</p>
                    <p className="text-sm font-black text-emerald-300 mt-0.5">
                      {creds.profile?.backgroundVerified ? "BGV Verified ✓" : "Verification Pending"}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Safety Score: {creds.profile?.safetyScore ?? 100}/100
                    </p>
                  </div>
                </div>

                {creds.certificates?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/5">
                    {creds.certificates.map((c) => (
                      <div
                        key={c._id}
                        className="p-3 rounded-2xl bg-slate-950/70 border border-white/5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{c.credentialType}</p>
                          <p className="text-[11px] text-slate-400">
                            {c.licenseNumber} &bull; Exp: {new Date(c.expiryDate).toLocaleDateString()}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            c.verified ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {c.verified ? "Verified" : "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DeliveryGearPage;
