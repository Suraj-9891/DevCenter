import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiRotateCcw } from "react-icons/fi";

function ReturnsPage() {
  const [returnsList, setReturnsList] = useState([]);
  const [riders, setRiders] = useState([]);
  const [selectedRiders, setSelectedRiders] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [retRes, boyRes] = await Promise.all([
        API.get("/returns"),
        API.get("/users/delivery-boys"),
      ]);
      setReturnsList(Array.isArray(retRes.data) ? retRes.data : []);
      setRiders(Array.isArray(boyRes.data) ? boyRes.data : []);
    } catch (err) {
      console.error("Failed to fetch returns", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateReturn = async (id, payload) => {
    try {
      await API.put(`/returns/${id}`, payload);
      Swal.fire({
        icon: "success",
        title: "Return Updated",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadData();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.response?.data?.message || "Could not update return.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiRotateCcw className="text-rose-400" /> Returns &amp; Reverse Pickups
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Review customer return requests, dispatch reverse pickup riders &amp; issue refunds
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-black uppercase">
            {returnsList.length} Requests
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading return queue...</p>
        ) : returnsList.length === 0 ? (
          <div className="p-8 rounded-3xl bg-slate-900/40 border border-white/10 text-center text-sm text-slate-400">
            No return or reverse pickup requests yet. Customers can submit returns from any delivered{" "}
            <span className="font-mono text-violet-300">/track/:orderId</span> page.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {returnsList.map((r) => (
              <div
                key={r._id}
                className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono font-black text-lg text-violet-300">{r.orderId}</p>
                    <p className="text-sm font-bold text-white">{r.customerName}</p>
                    <p className="text-xs text-slate-400 mt-1">Reason: {r.reason}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase">
                      {r.status}
                    </span>
                    <p className="text-sm font-black text-emerald-400 mt-2">
                      Refund ₹{(r.refundAmount || 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  <select
                    value={selectedRiders[r._id] ?? r.pickupRider?._id ?? ""}
                    onChange={(e) =>
                      setSelectedRiders((prev) => ({ ...prev, [r._id]: e.target.value }))
                    }
                    className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  >
                    <option value="">Select pickup rider...</option>
                    {riders.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateReturn(r._id, {
                        pickupRider: selectedRiders[r._id] ?? r.pickupRider?._id,
                        status: "Pickup Assigned",
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Assign Pickup
                  </button>
                  {r.status !== "Refunded" && (
                    <button
                      type="button"
                      onClick={() => updateReturn(r._id, { status: "Refunded" })}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                  )}
                  {r.status === "Requested" && (
                    <button
                      type="button"
                      onClick={() => updateReturn(r._id, { status: "Rejected" })}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ReturnsPage;
