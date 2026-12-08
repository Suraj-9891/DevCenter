import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiSend, FiZap } from "react-icons/fi";

function StatRelayPage() {
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRider, setSelectedRider] = useState({});

  const loadData = useCallback(() => {
    Promise.all([API.get("/orders"), API.get("/users/delivery-boys")])
      .then(([oRes, rRes]) => {
        const allOrders = Array.isArray(oRes.data) ? oRes.data : [];
        const stat = allOrders.filter(
          (o) =>
            o.orderStatus !== "Delivered" &&
            o.orderStatus !== "Cancelled" &&
            (o.priority === "Urgent" || o.requiresColdChain)
        );
        setOrders(stat);
        setRiders(Array.isArray(rRes.data) ? rRes.data : []);
      })
      .catch((err) => console.error("STAT relay error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const assignStat = async (orderId) => {
    const boyId = selectedRider[orderId] || riders.find((r) => r.isAvailable)?._id;
    if (!boyId) {
      Swal.fire({
        icon: "warning",
        title: "Select an available rider",
        background: "#0f172a",
        color: "#fff",
      });
      return;
    }
    try {
      await API.put("/orders/assign", { orderId, deliveryBoyId: boyId });
      loadData();
      Swal.fire({
        icon: "success",
        title: "STAT Rider Dispatched",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Dispatch Failed",
        text: err.response?.data?.message || "Could not assign order",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiZap className="text-rose-400" /> Urgent STAT &amp; Hospital Emergency Relay
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live priority war-room filtering active Urgent &amp; Cold-Chain shipments for rapid rider handoff ({orders.length} active).
          </p>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={FiZap}
            title="All Urgent & Cold-Chain shipments clear"
            description="No pending or in-transit STAT critical orders right now."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((o) => (
              <div
                key={o.orderId}
                className="bg-slate-900/70 border border-rose-500/30 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-black text-rose-300">{o.orderId}</span>
                    <h3 className="text-base font-black text-white">{o.customerName}</h3>
                    <p className="text-xs text-slate-400">
                      {o.address || o.location || o.city} • ₹{Number(o.totalAmount || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                      {o.priority} {o.requiresColdChain ? "• COLD CHAIN" : ""}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{o.orderStatus}</span>
                  </div>
                </div>

                {o.assignedDeliveryBoy?.name && (
                  <p className="text-xs text-emerald-300 font-semibold">
                    Assigned: {o.assignedDeliveryBoy.name} ({o.assignedDeliveryBoy.vehicleType || "Rider"})
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  <select
                    value={selectedRider[o.orderId] || ""}
                    onChange={(e) => setSelectedRider({ ...selectedRider, [o.orderId]: e.target.value })}
                    className="flex-1 min-w-[160px] bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="">Fastest Online Rider...</option>
                    {riders.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name} ({r.vehicleType || "Bike"}) {r.isAvailable ? "●" : "○"}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => assignStat(o.orderId)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <FiSend size={13} /> STAT Dispatch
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

export default StatRelayPage;
