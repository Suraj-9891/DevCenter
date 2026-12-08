import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiPrinter, FiRepeat, FiTrash2, FiTruck } from "react-icons/fi";

function TransfersPage() {
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [printManifest, setPrintManifest] = useState(null);
  const [form, setForm] = useState({
    fromBranch: "MAIN",
    toBranch: "NORTH",
    driverName: "",
    vehiclePlate: "",
    note: "",
    itemSku: "",
    itemName: "",
    itemQty: 1,
  });

  const loadTransfers = useCallback(() => {
    API.get("/transfers")
      .then(({ data }) => setTransfers(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Transfers load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.itemName.trim()) return;
    try {
      await API.post("/transfers", {
        fromBranch: form.fromBranch,
        toBranch: form.toBranch,
        driverName: form.driverName,
        vehiclePlate: form.vehiclePlate,
        note: form.note,
        items: [
          {
            sku: form.itemSku.trim(),
            name: form.itemName.trim(),
            qty: Number(form.itemQty) || 1,
          },
        ],
      });
      setForm({
        ...form,
        driverName: "",
        vehiclePlate: "",
        note: "",
        itemSku: "",
        itemName: "",
        itemQty: 1,
      });
      loadTransfers();
      Swal.fire({
        icon: "success",
        title: "Transfer Manifest Created",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create transfer manifest",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const advanceStatus = async (id, status) => {
    try {
      await API.put(`/transfers/${id}/status`, { status });
      loadTransfers();
    } catch (err) {
      console.error(err);
    }
  };

  const removeTransfer = async (id) => {
    try {
      await API.delete(`/transfers/${id}`);
      loadTransfers();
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
            <FiRepeat className="text-cyan-400" /> Inter-Hub Stock & Parcel Transfers
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track cold-chain cartons and overflow parcel transfers between hub branches with printable gate passes.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.fromBranch}
            onChange={(e) => setForm({ ...form, fromBranch: e.target.value })}
            placeholder="From Branch (e.g. MAIN)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.toBranch}
            onChange={(e) => setForm({ ...form, toBranch: e.target.value })}
            placeholder="To Branch (e.g. NORTH)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.driverName}
            onChange={(e) => setForm({ ...form, driverName: e.target.value })}
            placeholder="Driver / Courier Name"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.vehiclePlate}
            onChange={(e) => setForm({ ...form, vehiclePlate: e.target.value })}
            placeholder="Vehicle Plate (optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.itemSku}
            onChange={(e) => setForm({ ...form, itemSku: e.target.value })}
            placeholder="SKU Code (optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            placeholder="Medicine Carton / Parcel Batch Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="1"
            value={form.itemQty}
            onChange={(e) => setForm({ ...form, itemQty: e.target.value })}
            placeholder="Quantity"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Gate Pass Note"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Generate Transfer Manifest
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : transfers.length === 0 ? (
          <EmptyState
            icon={FiRepeat}
            title="No inter-hub manifests yet"
            description="Create a branch-to-branch manifest above to dispatch stock across hubs."
          />
        ) : (
          <div className="space-y-3">
            {transfers.map((tr) => (
              <div
                key={tr._id}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-cyan-300">
                      {tr.transferCode}
                    </span>
                    <span className="text-sm font-black text-white">
                      {tr.fromBranch} → {tr.toBranch}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        tr.status === "Received"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : tr.status === "In Transit"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-slate-700/50 text-slate-300"
                      }`}
                    >
                      {tr.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Items: {(tr.items || []).map((it) => `${it.name} × ${it.qty}`).join(", ")}{" "}
                    {tr.driverName ? `• Driver: ${tr.driverName}` : ""}{" "}
                    {tr.vehiclePlate ? `(${tr.vehiclePlate})` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {tr.status === "Packed" && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(tr._id, "In Transit")}
                      className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5"
                    >
                      <FiTruck size={13} /> Mark In Transit
                    </button>
                  )}
                  {tr.status !== "Received" && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(tr._id, "Received")}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
                    >
                      <FiCheckCircle size={13} /> Confirm Received
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPrintManifest(tr)}
                    className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <FiPrinter size={13} /> Gate Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTransfer(tr._id)}
                    className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300"
                    aria-label="Delete manifest"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {printManifest && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white text-slate-900 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-black">Inter-Hub Gate Pass</h3>
                <p className="text-xs font-mono text-slate-600">{printManifest.transferCode}</p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100">
                {printManifest.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Origin Branch</span>
                <strong className="text-sm">{printManifest.fromBranch}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Destination Branch</span>
                <strong className="text-sm">{printManifest.toBranch}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Courier / Driver</span>
                <strong>{printManifest.driverName || "Hub Van"}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Vehicle Plate</span>
                <strong>{printManifest.vehiclePlate || "N/A"}</strong>
              </div>
            </div>
            <div className="border-t pt-3">
              <p className="text-xs font-bold uppercase text-slate-500 mb-2">Manifest Contents</p>
              {(printManifest.items || []).map((it, i) => (
                <div key={i} className="flex justify-between text-sm py-1 border-b border-slate-100">
                  <span>{it.sku ? `[${it.sku}] ` : ""}{it.name}</span>
                  <strong>× {it.qty}</strong>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrintManifest(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <FiPrinter /> Print Manifest
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TransfersPage;
