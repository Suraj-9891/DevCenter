import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiPackage, FiPlus, FiTrash2 } from "react-icons/fi";

const STAGES = ["Waiting Restock", "PO Placed", "Allocated", "Fulfilled"];

function BackordersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    orderId: "",
    medicineName: "",
    sku: "",
    requestedQty: "",
    availableQty: "0",
    patientName: "",
    patientPhone: "",
    supplierName: "",
    expectedRestockAt: "",
  });

  const loadItems = useCallback(() => {
    API.get("/backorders")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Backorders load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/backorders", form);
      setForm({
        orderId: "",
        medicineName: "",
        sku: "",
        requestedQty: "",
        availableQty: "0",
        patientName: "",
        patientPhone: "",
        supplierName: "",
        expectedRestockAt: "",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Backorder Queued",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create backorder",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const setStage = async (id, status) => {
    try {
      await API.put(`/backorders/${id}/stage`, { status });
      loadItems();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/backorders/${id}`);
      loadItems();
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
            <FiPackage className="text-amber-400" /> Medicine Backorder &amp; Shortfall Queue
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Queue out-of-stock prescription shortfalls against incoming distributor purchase orders so no patient demand drops.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
            placeholder="Medicine Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            placeholder="SKU Code (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            type="number"
            min="1"
            value={form.requestedQty}
            onChange={(e) => setForm({ ...form, requestedQty: e.target.value })}
            placeholder="Requested Qty"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            value={form.availableQty}
            onChange={(e) => setForm({ ...form, availableQty: e.target.value })}
            placeholder="Available Now Qty"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            placeholder="Patient Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.patientPhone}
            onChange={(e) => setForm({ ...form, patientPhone: e.target.value })}
            placeholder="Patient Phone"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.supplierName}
            onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
            placeholder="Supplier / Distributor"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Expected Restock
            </label>
            <input
              type="date"
              value={form.expectedRestockAt}
              onChange={(e) => setForm({ ...form, expectedRestockAt: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="lg:col-span-4 sm:justify-self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase cursor-pointer"
          >
            <FiPlus /> Queue Backorder
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : items.length === 0 ? (
          <EmptyState
            title="No Pending Backorders"
            description="Queue stock shortfalls above to track restock allocation."
          />
        ) : (
          <div className="space-y-3">
            {items.map((it) => (
              <div
                key={it._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-amber-300">
                      {it.ticketCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-slate-200 text-[10px] font-bold uppercase">
                      {it.status}
                    </span>
                    {it.sku && <span className="text-[11px] text-cyan-300">{it.sku}</span>}
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    {it.medicineName} — Shortfall: {it.shortfallQty} / {it.requestedQty} units
                  </h3>
                  <p className="text-xs text-slate-400">
                    Patient: {it.patientName} ({it.patientPhone || "N/A"}) &bull; Supplier:{" "}
                    {it.supplierName || "Pending Assignment"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStage(it._id, st)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                        it.status === st
                          ? "bg-amber-400 text-slate-950 border-amber-300"
                          : "bg-white/5 text-slate-300 border-white/10 hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Delete backorder"
                    onClick={() => remove(it._id)}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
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

export default BackordersPage;
