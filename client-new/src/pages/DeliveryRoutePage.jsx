import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { buildMultiStopMapsUrl, optimizeDeliveryRoute } from "../utils/routeOptimizer";
import Swal from "sweetalert2";
import { FiCheckCircle, FiExternalLink, FiMapPin, FiNavigation, FiPhone } from "react-icons/fi";

function DeliveryRoutePage() {
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRoute = useCallback(() => {
    API.get("/orders/my")
      .then(({ data }) => {
        const active = (Array.isArray(data) ? data : []).filter(
          (o) => o.orderStatus === "Assigned" || o.orderStatus === "Out for Delivery"
        );
        setStops(optimizeDeliveryRoute(active));
      })
      .catch((err) => console.error("Route load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRoute();
  }, [loadRoute]);

  const markArrived = async (orderId) => {
    try {
      await API.post(`/orders/${orderId}/notes`, {
        message: "Rider arrived at delivery location",
      });
      Swal.fire({
        icon: "success",
        title: `Arrived at ${orderId}`,
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadRoute();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not log stop arrival",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const mapsUrl = buildMultiStopMapsUrl(stops);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiNavigation className="text-amber-400" /> Daily Route &amp; Stop Runsheet
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Priority-sorted stops (Urgent Cold-Chain first, grouped by PIN code).
            </p>
          </div>
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black inline-flex items-center gap-2 shadow-lg"
            >
              <FiExternalLink size={14} /> Open Full Route in Maps
            </a>
          )}
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : stops.length === 0 ? (
          <EmptyState
            icon={FiNavigation}
            title="No active delivery stops on route"
            description="Assigned or Out-for-Delivery tasks appear here automatically in optimized stop sequence."
          />
        ) : (
          <div className="space-y-3">
            {stops.map((o, idx) => (
              <div
                key={o.orderId}
                className="bg-slate-900/70 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-violet-300">{o.orderId}</span>
                      <h2 className="text-base font-black text-white">{o.customerName}</h2>
                      {o.requiresColdChain && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">
                          COLD
                        </span>
                      )}
                      {o.priority === "Urgent" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                          URGENT
                        </span>
                      )}
                      {o.clinicalUrgency && o.clinicalUrgency !== "Routine" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/30">
                          {o.clinicalUrgency}
                        </span>
                      )}
                      {o.deliverySlot && o.deliverySlot !== "Anytime" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                          {o.deliverySlot}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-slate-300">
                        {o.paymentMethod}: ₹{Number(o.totalAmount || 0).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                      <FiMapPin className="text-slate-400 shrink-0" />
                      {[o.address, o.location, o.city, o.zipCode].filter(Boolean).join(", ")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                      [o.address, o.location, o.city, o.zipCode].filter(Boolean).join(", ")
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <FiNavigation size={13} /> Navigate
                  </a>
                  {o.contact && (
                    <a
                      href={`tel:${o.contact}`}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <FiPhone size={13} /> Call
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => markArrived(o.orderId)}
                    className="px-3 py-2 rounded-xl bg-violet-500/20 border border-violet-500/35 text-violet-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FiCheckCircle size={13} /> Arrived at Stop
                  </button>
                  <Link
                    to="/delivery/orders"
                    className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200"
                  >
                    Complete Task
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default DeliveryRoutePage;
