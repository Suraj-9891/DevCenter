import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import { useLiveEvents } from "../hooks/useLiveEvents";
import { FiExternalLink, FiMapPin, FiNavigation, FiRadio, FiRefreshCw } from "react-icons/fi";

function FleetRadarPage() {
  const [radar, setRadar] = useState({ fleet: [], zipClusters: [], totalActiveOrders: 0 });
  const [selectedRider, setSelectedRider] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRadar = useCallback(() => {
    API.get("/dashboard/live-radar")
      .then(({ data }) => {
        if (data) setRadar(data);
      })
      .catch((err) => console.error("Radar load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRadar();
  }, [loadRadar]);

  useLiveEvents((ev) => {
    if (ev?.type?.startsWith("order:") || ev?.type?.startsWith("location:")) {
      loadRadar();
    }
  }, true);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiRadio className="text-emerald-400" /> Live Fleet Radar &amp; Zone Load
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time rider GPS coordinates, active stop loads, and ZIP congestion heatmap.
            </p>
          </div>
          <button
            type="button"
            onClick={loadRadar}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white cursor-pointer"
          >
            <FiRefreshCw size={14} /> Refresh Radar ({radar.totalActiveOrders} Active)
          </button>
        </div>

        {loading ? (
          <PageSkeleton cards={4} rows={3} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Rider Fleet Telemetry */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">
                Active Delivery Fleet ({radar.fleet.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {radar.fleet.map((r) => {
                  const hasCoords = r.currentLocation?.lat != null && r.currentLocation?.lng != null;
                  return (
                    <div
                      key={r._id}
                      onClick={() => hasCoords && setSelectedRider(r)}
                      className={`p-5 rounded-3xl border transition-all space-y-3 ${
                        selectedRider?._id === r._id
                          ? "bg-emerald-950/30 border-emerald-500/50"
                          : "bg-white/[0.03] border-white/10 hover:border-white/25"
                      } ${hasCoords ? "cursor-pointer" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-white text-base">{r.name}</p>
                          <p className="text-xs text-slate-400">
                            {r.vehicleType} {r.vehicleNumber ? `• ${r.vehicleNumber}` : ""} • Zone{" "}
                            {r.serviceZone}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                            r.isAvailable
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {r.isAvailable ? "Online" : "Offline"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs bg-slate-950/70 p-3 rounded-2xl">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <FiNavigation className="text-cyan-400" /> Active Stops:{" "}
                          <strong className="text-white">{r.activeStops.length}</strong>
                        </span>
                        {hasCoords ? (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${r.currentLocation.lat},${r.currentLocation.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
                          >
                            GPS Map <FiExternalLink size={11} />
                          </a>
                        ) : (
                          <span className="text-slate-500">No GPS Ping</span>
                        )}
                      </div>

                      {r.activeStops.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {r.activeStops.slice(0, 4).map((st) => (
                            <span
                              key={st.orderId}
                              className="px-2 py-0.5 rounded bg-slate-900 border border-white/10 font-mono text-[10px] text-slate-300"
                            >
                              {st.orderId} ({st.zipCode || "N/A"})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedRider?.currentLocation?.lat != null && (
                <div className="p-4 rounded-3xl bg-white/[0.03] border border-emerald-500/30 space-y-2">
                  <p className="text-xs font-black uppercase text-emerald-300">
                    OpenStreetMap Live Focus — {selectedRider.name} (
                    {selectedRider.currentLocation.lat.toFixed(4)},{" "}
                    {selectedRider.currentLocation.lng.toFixed(4)})
                  </p>
                  <iframe
                    title="Rider Location Map"
                    className="w-full h-64 rounded-2xl border border-white/10 bg-slate-950"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                      selectedRider.currentLocation.lng - 0.02
                    }%2C${selectedRider.currentLocation.lat - 0.02}%2C${
                      selectedRider.currentLocation.lng + 0.02
                    }%2C${selectedRider.currentLocation.lat + 0.02}&layer=mapnik&marker=${
                      selectedRider.currentLocation.lat
                    }%2C${selectedRider.currentLocation.lng}`}
                  />
                </div>
              )}
            </div>

            {/* ZIP Zone Load Density Matrix */}
            <div className="space-y-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">
                ZIP / Zone Congestion ({radar.zipClusters.length})
              </h2>
              <div className="space-y-2.5">
                {radar.zipClusters.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-400">
                    All dispatch queues are currently clear.
                  </div>
                ) : (
                  radar.zipClusters.map((z) => (
                    <div
                      key={z.zipCode}
                      className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-black text-white flex items-center gap-1.5">
                          <FiMapPin className="text-violet-400" size={14} /> {z.zipCode}
                        </span>
                        <span className="text-xs font-black text-amber-300">
                          {z.total} Orders
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {z.city || "Hub Area"} • Pending: {z.pending} • Assigned: {z.assigned} •
                        OOD: {z.outForDelivery}
                        {z.coldChain > 0 ? ` • Cold-Chain: ${z.coldChain}` : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FleetRadarPage;
