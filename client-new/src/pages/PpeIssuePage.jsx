import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiPlus, FiShield, FiTrash2 } from "react-icons/fi";

function PpeIssuePage() {
  const [items, setItems] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    riderId: "",
    itemName: "",
    size: "L",
    serialOrBatch: "",
    condition: "New",
  });

  const loadData = useCallback(() => {
    Promise.all([
      API.get("/ppe-issues"),
      API.get("/users/delivery-boys").catch(() => ({ data: [] })),
    ])
      .then(([res, boys]) => {
        setItems(Array.isArray(res.data) ? res.data : []);
        setRiders(Array.isArray(boys.data) ? boys.data : []);
      })
      .catch((err) => console.error("PPE load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/ppe-issues", form);
      setForm({ riderId: "", itemName: "", size: "L", serialOrBatch: "", condition: "New" });
      loadData();
      Swal.fire({
        icon: "success",
        title: "PPE Gear Issued",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not issue gear",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await API.put(`/ppe-issues/${id}`, { status });
      loadData();
    } catch (err) {
      console.error("Update PPE error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/ppe-issues/${id}`);
      loadData();
    } catch (err) {
      console.error("Delete PPE error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiShield className="text-amber-400" /> Rider Uniform, PPE &amp; Gear Custody
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue helmets, cold-room jackets, spill kits, raincoats, and tamper-seal kits to riders.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <select
            required
            value={form.riderId}
            onChange={(e) => setForm({ ...form, riderId: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="">Select Rider...</option>
            {riders.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Gear Item (e.g. ISI Helmet / Spill Kit)"
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Size (S / M / L / Std)"
            value={form.size}
            onChange={(e) => setForm({ ...form, size: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Serial / Kit Batch No."
            value={form.serialOrBatch}
            onChange={(e) => setForm({ ...form, serialOrBatch: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.condition}
            onChange={(e) => setForm({ ...form, condition: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="New">New</option>
            <option value="Good">Good</option>
            <option value="Worn">Worn</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus /> Issue Gear
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiShield}
            title="No PPE or uniform items issued yet"
            description="Assign safety gear and uniforms to fleet partners above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {items.map((it) => (
              <div
                key={it._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-amber-300">
                    {it.issueCode}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${it.issueCode}`}
                      value={it.status}
                      onChange={(e) => handleStatus(it._id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-white font-bold"
                    >
                      <option value="Issued">Issued</option>
                      <option value="Returned">Returned</option>
                      <option value="Replaced">Replaced</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDelete(it._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${it.issueCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-black text-white">{it.itemName}</h3>
                <p className="text-slate-300">
                  Rider: <span className="font-bold text-white">{it.riderName}</span> • Size{" "}
                  {it.size}
                </p>
                <p className="text-[11px] text-slate-400">
                  Condition: {it.condition}
                  {it.serialOrBatch ? ` • Ref ${it.serialOrBatch}` : ""} • Issued{" "}
                  {new Date(it.issuedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PpeIssuePage;
