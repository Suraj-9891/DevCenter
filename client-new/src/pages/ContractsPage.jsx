import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiBriefcase, FiPlus, FiTrash2 } from "react-icons/fi";

function ContractsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    clientName: "",
    categoryScope: "All Medicines & Biologics",
    discountPct: "10",
    creditTermDays: "30",
    slaTargetMins: "60",
    validUntil: "",
    notes: "",
  });

  const loadItems = useCallback(() => {
    API.get("/contracts")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Contracts load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/contracts", form);
      setForm({
        clientName: "",
        categoryScope: "All Medicines & Biologics",
        discountPct: "10",
        creditTermDays: "30",
        slaTargetMins: "60",
        validUntil: "",
        notes: "",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Contract Created",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create contract",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await API.put(`/contracts/${id}`, { status });
      loadItems();
    } catch (err) {
      console.error("Update contract error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/contracts/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete contract error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiBriefcase className="text-indigo-400" /> Hospital &amp; Clinic Rate Contracts
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage negotiated institutional discount tiers, payment net terms, and SLA guarantees.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
        >
          <input
            required
            placeholder="Hospital / Clinic Name"
            value={form.clientName}
            onChange={(e) => setForm({ ...form, clientName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Catalog Scope"
            value={form.categoryScope}
            onChange={(e) => setForm({ ...form, categoryScope: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            max="60"
            placeholder="Contract Discount %"
            value={form.discountPct}
            onChange={(e) => setForm({ ...form, discountPct: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            placeholder="Credit Term (Days)"
            value={form.creditTermDays}
            onChange={(e) => setForm({ ...form, creditTermDays: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="15"
            placeholder="SLA Target (Mins)"
            value={form.slaTargetMins}
            onChange={(e) => setForm({ ...form, slaTargetMins: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="date"
            required
            aria-label="Valid Until Date"
            value={form.validUntil}
            onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Contract Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Create Contract
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiBriefcase}
            title="No institutional rate contracts"
            description="Create hospital or clinic rate agreements above."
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
                    <span className="font-mono text-[11px] font-bold text-indigo-300">
                      {c.contractCode}
                    </span>
                    <h3 className="text-base font-black text-white">{c.clientName}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${c.contractCode}`}
                      value={c.status}
                      onChange={(e) => handleStatusChange(c._id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-white font-bold"
                    >
                      <option value="Active">Active</option>
                      <option value="Expiring Soon">Expiring Soon</option>
                      <option value="Suspended">Suspended</option>
                      <option value="Expired">Expired</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDelete(c._id)}
                      className="p-2 rounded-xl bg-slate-800 text-rose-400 hover:bg-slate-700 cursor-pointer"
                      aria-label={`Delete ${c.contractCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <p className="text-slate-300">{c.categoryScope}</p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Discount</p>
                    <p className="font-black text-emerald-300">{c.discountPct}%</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Net Credit</p>
                    <p className="font-black text-white">{c.creditTermDays} Days</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">SLA Target</p>
                    <p className="font-black text-cyan-300">{c.slaTargetMins}m</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Valid Until: {new Date(c.validUntil).toLocaleDateString()}
                  {c.notes ? ` • ${c.notes}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ContractsPage;
