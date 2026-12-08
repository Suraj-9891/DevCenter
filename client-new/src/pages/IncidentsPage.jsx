import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { useLiveEvents } from "../hooks/useLiveEvents";
import Swal from "sweetalert2";
import { FiAlertOctagon, FiCheckCircle, FiExternalLink, FiTruck } from "react-icons/fi";

function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const loadIncidents = useCallback(() => {
    API.get("/incidents")
      .then(({ data }) => setIncidents(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Incidents load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  useLiveEvents((ev) => {
    if (ev?.type === "incident:updated") loadIncidents();
  }, true);

  const handleUpdate = async (inc, status) => {
    try {
      await API.put(`/incidents/${inc._id}`, {
        status,
        adminNote: noteDrafts[inc._id] ?? inc.adminNote ?? "",
      });
      Swal.fire({
        icon: "success",
        title: `Incident ${status}`,
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadIncidents();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.response?.data?.message || "Could not update incident.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const filtered = incidents.filter((i) => filterStatus === "All" || i.status === filterStatus);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiAlertOctagon className="text-rose-400" /> Field Incidents &amp; SOS Desk
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time rider SOS panic alerts, vehicle breakdowns, and thermal box rescue dispatch.
            </p>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-white"
          >
            {["All", "Open", "Acknowledged", "Dispatched Rescue", "Resolved"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiAlertOctagon}
            title="No Active Field Incidents"
            description="All riders on the road are operating normally without pending SOS alerts."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((inc) => (
              <div
                key={inc._id}
                className={`p-5 rounded-3xl border space-y-4 ${
                  inc.severity === "Critical" && inc.status !== "Resolved"
                    ? "bg-rose-950/25 border-rose-500/40"
                    : "bg-white/[0.03] border-white/10"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-rose-300 text-sm">
                        {inc.incidentCode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[10px] font-black uppercase">
                        {inc.severity}
                      </span>
                      {inc.orderId && (
                        <span className="font-mono text-xs text-slate-400">#{inc.orderId}</span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-white mt-1">
                      {inc.riderName || inc.rider?.name} • {inc.type}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {inc.vehiclePlate || inc.rider?.vehicleNumber || "No plate"} •{" "}
                      {new Date(inc.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-black uppercase text-amber-300">
                    {inc.status}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 text-xs text-slate-200 space-y-2">
                  <p>{inc.description}</p>
                  {inc.geo?.lat != null && inc.geo?.lng != null && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${inc.geo.lat},${inc.geo.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-cyan-300 font-bold hover:underline"
                    >
                      Open SOS GPS Pin ({inc.geo.lat.toFixed(4)}, {inc.geo.lng.toFixed(4)}){" "}
                      <FiExternalLink size={12} />
                    </a>
                  )}
                  {inc.photoUrl && (
                    <img
                      src={inc.photoUrl}
                      alt={inc.incidentCode}
                      className="max-h-36 rounded-xl border border-white/10 mt-2"
                    />
                  )}
                </div>

                <div className="space-y-2.5 text-xs">
                  <input
                    type="text"
                    value={noteDrafts[inc._id] ?? inc.adminNote ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [inc._id]: e.target.value }))
                    }
                    placeholder="Dispatch instruction / rescue vehicle note..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdate(inc, "Acknowledged")}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                    >
                      Acknowledge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(inc, "Dispatched Rescue")}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                    >
                      <FiTruck size={12} /> Dispatch Rescue
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(inc, "Resolved")}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      <FiCheckCircle size={12} /> Mark Resolved
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default IncidentsPage;
