import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiDollarSign, FiPlus } from "react-icons/fi";

const TYPES = ["Bonus", "SLA Penalty", "Damage Recovery", "Festival Incentive"];

function RiderAdjustmentsPage() {
  const [list, setList] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    riderId: "",
    type: "Bonus",
    amount: "",
    reason: "",
    linkedOrderId: "",
  });

  const loadData = useCallback(() => {
    Promise.all([
      API.get("/rider-adjustments"),
      API.get("/users/delivery-boys").catch(() => ({ data: [] })),
    ])
      .then(([adjRes, rRes]) => {
        setList(Array.isArray(adjRes.data) ? adjRes.data : []);
        const boys = Array.isArray(rRes.data) ? rRes.data : [];
        setRiders(boys);
      })
      .catch((err) => console.error("Adjustments load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/rider-adjustments", form);
      setForm({
        riderId: "",
        type: "Bonus",
        amount: "",
        reason: "",
        linkedOrderId: "",
      });
      loadData();
      Swal.fire({
        icon: "success",
        title: "Adjustment Applied",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create adjustment",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggleWaive = async (id) => {
    try {
      await API.put(`/rider-adjustments/${id}/waive`);
      loadData();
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
            <FiDollarSign className="text-amber-400" /> Rider Bonus &amp; SLA Penalty Ledger
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Record transparent festival incentives, performance bonuses, SLA breach deductions, or waivers against courier payouts.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <select
            required
            value={form.riderId}
            onChange={(e) => setForm({ ...form, riderId: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">Select Delivery Partner</option>
            {riders.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            placeholder="Amount (₹)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.linkedOrderId}
            onChange={(e) => setForm({ ...form, linkedOrderId: e.target.value })}
            placeholder="Order ID (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase cursor-pointer"
          >
            <FiPlus /> Apply Entry
          </button>
          <input
            required
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Reason / Supervisor Note"
            className="sm:col-span-2 lg:col-span-5 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
        </form>

        {loading ? (
          <PageSkeleton />
        ) : list.length === 0 ? (
          <EmptyState
            title="No Rider Adjustments"
            description="Apply transparent payout bonuses or deductions above."
          />
        ) : (
          <div className="space-y-3">
            {list.map((adj) => (
              <div
                key={adj._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-amber-300">
                      {adj.adjustmentCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        adj.type.includes("Bonus") || adj.type.includes("Incentive")
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {adj.type}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/5 text-slate-300 text-[10px] font-bold uppercase">
                      {adj.status}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    {adj.riderName} — ₹{Number(adj.amount || 0).toLocaleString()}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {adj.reason} {adj.linkedOrderId ? `• Order: ${adj.linkedOrderId}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWaive(adj._id)}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer self-start sm:self-center"
                >
                  {adj.status === "Applied" ? "Waive / Revert" : "Re-Apply"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RiderAdjustmentsPage;
