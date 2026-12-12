import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAlertOctagon, FiPlus, FiTrash2 } from "react-icons/fi";

function SpoilageClaimsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    orderId: "",
    medicineName: "",
    estimatedLossInr: "",
    cause: "Temp Excursion",
    insurerRef: "",
    notes: "",
  });

  const loadItems = useCallback(() => {
    API.get("/spoilage-claims")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Spoilage claims error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/spoilage-claims", form);
      setForm({
        orderId: "",
        medicineName: "",
        estimatedLossInr: "",
        cause: "Temp Excursion",
        insurerRef: "",
        notes: "",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Spoilage Claim Filed",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not file spoilage claim",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleStatusUpdate = async (claim, status) => {
    const settledAmountInr =
      status === "Settled" && !claim.settledAmountInr
        ? claim.estimatedLossInr
        : claim.settledAmountInr;
    try {
      await API.put(`/spoilage-claims/${claim._id}`, { status, settledAmountInr });
      loadItems();
    } catch (err) {
      console.error("Update claim error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/spoilage-claims/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete claim error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiAlertOctagon className="text-rose-400" /> Cold-Chain Spoilage &amp; Insurance Claims
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track transit spoilage, excursion losses, carrier insurance claim filings, and net settlements.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            placeholder="Order ID (Optional)"
            value={form.orderId}
            onChange={(e) => setForm({ ...form, orderId: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            required
            placeholder="Affected Medicine / Batch"
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="1"
            required
            placeholder="Estimated Loss (₹)"
            value={form.estimatedLossInr}
            onChange={(e) => setForm({ ...form, estimatedLossInr: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.cause}
            onChange={(e) => setForm({ ...form, cause: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Temp Excursion">Temp Excursion</option>
            <option value="Breakage">Breakage</option>
            <option value="Water Damage">Water Damage</option>
            <option value="Accident">Accident</option>
            <option value="Other">Other</option>
          </select>
          <input
            placeholder="Insurer Claim Ref"
            value={form.insurerRef}
            onChange={(e) => setForm({ ...form, insurerRef: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> File Claim
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiAlertOctagon}
            title="Zero spoilage claims recorded"
            description="File transit excursion or breakage insurance claims above when needed."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {items.map((c) => (
              <div
                key={c._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-rose-300">
                      {c.claimCode}
                    </span>
                    <h3 className="text-base font-black text-white">{c.medicineName}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Claim status for ${c.claimCode}`}
                      value={c.status}
                      onChange={(e) => handleStatusUpdate(c, e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-white font-bold"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Filed">Filed</option>
                      <option value="Surveyed">Surveyed</option>
                      <option value="Settled">Settled</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDelete(c._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${c.claimCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Cause</p>
                    <p className="font-bold text-white truncate">{c.cause}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Loss Est.</p>
                    <p className="font-black text-rose-300">
                      ₹{Number(c.estimatedLossInr || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Settled</p>
                    <p className="font-black text-emerald-300">
                      ₹{Number(c.settledAmountInr || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  {c.orderId ? `Order #${c.orderId} • ` : ""}
                  {c.insurerRef ? `Ref ${c.insurerRef} • ` : ""}
                  Filed {new Date(c.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SpoilageClaimsPage;
