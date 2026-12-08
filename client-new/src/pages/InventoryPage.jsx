import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAlertTriangle, FiBox, FiEdit2, FiLock, FiPlus, FiTrash2, FiUnlock, FiX } from "react-icons/fi";

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "Medicine",
  unitPrice: "",
  stockQty: 50,
  lowStockThreshold: 10,
  expiryDate: "",
  batchNumber: "",
  hsnCode: "3004",
  requiresColdChain: false,
  requiresPrescription: false,
};

function InventoryPage() {
  const [items, setItems] = useState([]);
  const [expiryRisk, setExpiryRisk] = useState({ expired: [], expiringSoon: [], quarantined: [] });
  const [restockHistory, setRestockHistory] = useState([]);
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockForm, setRestockForm] = useState({
    addedQty: 20,
    supplierName: "",
    batchNo: "",
    purchaseCost: "",
  });
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      const [invRes, histRes, expRes] = await Promise.all([
        API.get("/inventory"),
        API.get("/inventory/restock-history"),
        API.get("/inventory/expiring").catch(() => ({ data: { expired: [], expiringSoon: [], quarantined: [] } })),
      ]);
      setItems(Array.isArray(invRes.data) ? invRes.data : []);
      setRestockHistory(Array.isArray(histRes.data) ? histRes.data : []);
      if (expRes?.data) setExpiryRisk(expRes.data);
    } catch (err) {
      console.error("Failed to fetch inventory", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleQuarantine = async (id) => {
    try {
      await API.put(`/inventory/${id}/quarantine`);
      loadItems();
    } catch (err) {
      console.error("Quarantine toggle failed", err);
    }
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockTarget) return;
    try {
      await API.post(`/inventory/${restockTarget._id}/restock`, {
        ...restockForm,
        addedQty: Number(restockForm.addedQty) || 1,
        purchaseCost: Number(restockForm.purchaseCost) || 0,
      });
      setRestockTarget(null);
      setRestockForm({ addedQty: 20, supplierName: "", batchNo: "", purchaseCost: "" });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Stock Replenished",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Restock Failed",
        text: err.response?.data?.message || "Could not restock SKU.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        unitPrice: Number(form.unitPrice) || 0,
        stockQty: Number(form.stockQty) || 0,
        lowStockThreshold: Number(form.lowStockThreshold) || 10,
      };
      if (editId) {
        await API.put(`/inventory/${editId}`, payload);
      } else {
        await API.post("/inventory", payload);
      }
      setForm(EMPTY_FORM);
      setEditId(null);
      await loadItems();
      Swal.fire({
        icon: "success",
        title: editId ? "Item Updated" : "Medicine Added",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Could not save inventory item.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (it) => {
    setEditId(it._id);
    setForm({
      name: it.name || "",
      sku: it.sku || "",
      category: it.category || "Medicine",
      unitPrice: it.unitPrice ?? 0,
      stockQty: it.stockQty ?? 0,
      lowStockThreshold: it.lowStockThreshold ?? 10,
      expiryDate: it.expiryDate ? new Date(it.expiryDate).toISOString().slice(0, 10) : "",
      batchNumber: it.batchNumber || "",
      hsnCode: it.hsnCode || "3004",
      requiresColdChain: Boolean(it.requiresColdChain),
      requiresPrescription: Boolean(it.requiresPrescription),
    });
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/inventory/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const lowStockCount = items.filter((i) => (i.stockQty || 0) <= (i.lowStockThreshold || 10)).length;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiBox className="text-emerald-400" /> Medical Inventory Catalog
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Manage pharmacy stock SKUs, unit pricing, expiry tracking &amp; quick Create-Order autocomplete
            </p>
          </div>
          <div className="flex gap-3">
            <span className="px-4 py-2 rounded-2xl bg-slate-900 border border-white/10 text-xs font-black text-white">
              {items.length} SKUs
            </span>
            {lowStockCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black">
                <FiAlertTriangle size={14} /> {lowStockCount} Low Stock
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={submitHandler}
          className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-white flex items-center gap-2">
              {editId ? <FiEdit2 className="text-amber-400" /> : <FiPlus className="text-emerald-400" />}
              {editId ? "Edit Inventory SKU" : "Add Medicine / Product"}
            </h3>
            {editId && (
              <button
                type="button"
                onClick={() => {
                  setEditId(null);
                  setForm(EMPTY_FORM);
                }}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <FiX size={14} /> Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Item Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Paracetamol 650mg"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">SKU *</label>
              <input
                type="text"
                required
                placeholder="e.g. MED-PARA-650"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Unit Price (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Stock Qty</label>
              <input
                type="number"
                min="0"
                value={form.stockQty}
                onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Low Stock Alert At</label>
              <input
                type="number"
                min="0"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Expiry Date</label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Batch # / HSN</label>
              <div className="flex gap-1.5 mt-1">
                <input
                  type="text"
                  placeholder="BATCH"
                  value={form.batchNumber}
                  onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
                  className="w-1/2 px-2.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono uppercase"
                />
                <input
                  type="text"
                  placeholder="HSN"
                  value={form.hsnCode}
                  onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
                  className="w-1/2 px-2.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresColdChain}
                  onChange={(e) => setForm({ ...form, requiresColdChain: e.target.checked })}
                />
                Cold-Chain Storage
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresPrescription}
                  onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
                />
                Requires Rx
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              {saving ? "Saving..." : editId ? "Update SKU" : "Add Medicine"}
            </button>
          </div>
        </form>

        {(expiryRisk.expired?.length > 0 || expiryRisk.expiringSoon?.length > 0 || expiryRisk.quarantined?.length > 0) && (
          <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex flex-wrap items-center gap-4 text-xs">
            <span className="font-black uppercase text-amber-300">FEFO Compliance Alert:</span>
            <span className="text-rose-300 font-bold">Expired: {expiryRisk.expired?.length || 0}</span>
            <span className="text-amber-300 font-bold">Expiring ≤30d: {expiryRisk.expiringSoon?.length || 0}</span>
            <span className="text-slate-300 font-bold">Quarantined: {expiryRisk.quarantined?.length || 0}</span>
          </div>
        )}

        {loading ? (
          <PageSkeleton cards={0} rows={5} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiBox}
            title="No Medicines In Catalog"
            description="Add your first medicine SKU above or receive a Purchase Order from Suppliers."
          />
        ) : (
          <>
          {/* Mobile SKU Cards */}
          <div className="md:hidden space-y-3">
            {items.map((it) => {
              const isLow = (it.stockQty || 0) <= (it.lowStockThreshold || 10);
              return (
                <div
                  key={it._id}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-violet-300">{it.sku}</p>
                      <h4 className="font-bold text-white text-sm">{it.name}</h4>
                      <p className="text-[11px] text-slate-400">
                        Exp: {it.expiryDate ? new Date(it.expiryDate).toLocaleDateString() : "N/A"}
                        {it.batchNumber ? ` • Batch ${it.batchNumber}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-black text-emerald-300">₹{it.unitPrice}</p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLow ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {it.stockQty} left
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => toggleQuarantine(it._id)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      {it.isQuarantined ? "Release" : "Quarantine"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRestockTarget(it)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      + Restock
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(it)}
                      className="p-2 rounded-lg bg-slate-800 text-amber-300 cursor-pointer"
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(it._id)}
                      className="p-2 rounded-lg bg-rose-500/10 text-rose-400 cursor-pointer"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-3xl border border-white/10 bg-slate-900/40">
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="bg-slate-800/50 text-[10px] uppercase tracking-widest text-slate-400">
                <tr>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Medicine</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Stock</th>
                  <th className="px-5 py-4">Expiry</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {items.map((it) => {
                  const isLow = (it.stockQty || 0) <= (it.lowStockThreshold || 10);
                  return (
                    <tr key={it._id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-mono text-xs text-violet-300">{it.sku}</td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-white">{it.name}</p>
                        <div className="flex gap-1.5 mt-1">
                          {it.requiresColdChain && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] font-black uppercase">
                              Cold-Chain
                            </span>
                          )}
                          {it.requiresPrescription && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-black uppercase">
                              Rx
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-emerald-300 font-bold">₹{it.unitPrice}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            isLow
                              ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                              : "bg-emerald-500/10 text-emerald-300"
                          }`}
                        >
                          {it.stockQty} units
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        <p>{it.expiryDate ? new Date(it.expiryDate).toLocaleDateString() : "N/A"}</p>
                        {(it.batchNumber || it.hsnCode) && (
                          <p className="text-[10px] font-mono text-slate-500">
                            {it.batchNumber ? `Batch ${it.batchNumber}` : ""} {it.hsnCode ? `• HSN ${it.hsnCode}` : ""}
                          </p>
                        )}
                        {it.isQuarantined && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[9px] font-black uppercase">
                            Quarantined
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => toggleQuarantine(it._id)}
                          title={it.isQuarantined ? "Release from Quarantine" : "Quarantine Batch"}
                          className={`p-2 rounded-lg cursor-pointer ${
                            it.isQuarantined
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/10 text-rose-300"
                          }`}
                        >
                          {it.isQuarantined ? <FiUnlock size={14} /> : <FiLock size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRestockTarget(it)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                        >
                          + Restock
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(it)}
                          className="p-2 rounded-lg bg-slate-800 text-amber-300 cursor-pointer"
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(it._id)}
                          className="p-2 rounded-lg bg-rose-500/10 text-rose-400 cursor-pointer"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}

        {restockHistory.length > 0 && (
          <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-6 space-y-3">
            <h3 className="text-base font-black text-white">Recent Supplier Restock Receipts</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {restockHistory.map((h) => (
                <div
                  key={h._id}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-white/5 flex flex-wrap justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{h.itemName}</span>
                    <span className="text-emerald-400 font-bold"> +{h.addedQty} units</span>
                    <span className="text-slate-400">
                      {" "}
                      &bull; {h.supplierName}
                      {h.batchNo ? ` (Batch ${h.batchNo})` : ""}
                    </span>
                  </div>
                  <span className="font-mono text-slate-400">
                    ₹{h.purchaseCost || 0} &bull; {new Date(h.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {restockTarget && (
        <div
          className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRestockTarget(null)}
        >
          <form
            onSubmit={handleRestockSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-3xl p-6 space-y-4 text-sm"
          >
            <h3 className="text-lg font-black text-white">Restock: {restockTarget.name}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Quantity Added *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockForm.addedQty}
                  onChange={(e) => setRestockForm({ ...restockForm, addedQty: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Supplier Name</label>
                <input
                  type="text"
                  placeholder="e.g. MedPlus Pharma Wholesale"
                  value={restockForm.supplierName}
                  onChange={(e) => setRestockForm({ ...restockForm, supplierName: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Batch No.</label>
                  <input
                    type="text"
                    placeholder="BATCH-09"
                    value={restockForm.batchNo}
                    onChange={(e) => setRestockForm({ ...restockForm, batchNo: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Total Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={restockForm.purchaseCost}
                    onChange={(e) => setRestockForm({ ...restockForm, purchaseCost: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 text-xs font-black text-white uppercase cursor-pointer"
              >
                Confirm Restock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default InventoryPage;
