import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiCheckCircle, FiClipboard, FiPlus, FiTrash2, FiTruck } from "react-icons/fi";

const EMPTY_SUP = {
  name: "",
  drugLicenseNo: "",
  gstin: "",
  contactPerson: "",
  phone: "",
  city: "",
  paymentTerms: "Net 30",
};

function SuppliersPage() {
  const [tab, setTab] = useState("pos");
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [supForm, setSupForm] = useState(EMPTY_SUP);
  const [poForm, setPoForm] = useState({
    supplierId: "",
    supplierName: "",
    note: "",
    items: [{ medicineId: "", name: "", sku: "", qty: 20, unitCost: "", batchNumber: "", expiryDate: "" }],
  });

  const loadData = useCallback(() => {
    Promise.all([
      API.get("/suppliers"),
      API.get("/suppliers/pos"),
      API.get("/inventory"),
    ])
      .then(([sRes, pRes, iRes]) => {
        setSuppliers(Array.isArray(sRes.data) ? sRes.data : []);
        setPos(Array.isArray(pRes.data) ? pRes.data : []);
        setCatalog(Array.isArray(iRes.data) ? iRes.data : []);
      })
      .catch((err) => console.error("Suppliers load error:", err));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createSupplier = async (e) => {
    e.preventDefault();
    try {
      await API.post("/suppliers", supForm);
      setSupForm(EMPTY_SUP);
      loadData();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Supplier Error",
        text: err.response?.data?.message || "Failed to save supplier.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const createPO = async (e) => {
    e.preventDefault();
    try {
      await API.post("/suppliers/pos", poForm);
      setPoForm({
        supplierId: "",
        supplierName: "",
        note: "",
        items: [{ medicineId: "", name: "", sku: "", qty: 20, unitCost: "", batchNumber: "", expiryDate: "" }],
      });
      loadData();
      Swal.fire({
        icon: "success",
        title: "Purchase Order Created",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "PO Creation Failed",
        text: err.response?.data?.message || "Could not create purchase order.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const receivePO = async (id) => {
    try {
      await API.put(`/suppliers/pos/${id}/receive`);
      loadData();
      Swal.fire({
        icon: "success",
        title: "Stock Received!",
        text: "Inventory quantities & batch expiries have been updated.",
        timer: 1800,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Receive Failed",
        text: err.response?.data?.message || "Could not receive PO.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiClipboard className="text-emerald-400" /> Suppliers &amp; Purchase Orders
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage pharmaceutical distributors, batch purchase orders, and 1-click stock receiving.
            </p>
          </div>
          <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab("pos")}
              className={`px-4 py-2 rounded-xl cursor-pointer ${
                tab === "pos" ? "bg-violet-600 text-white" : "text-slate-400"
              }`}
            >
              Purchase Orders ({pos.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("suppliers")}
              className={`px-4 py-2 rounded-xl cursor-pointer ${
                tab === "suppliers" ? "bg-violet-600 text-white" : "text-slate-400"
              }`}
            >
              Vendors ({suppliers.length})
            </button>
          </div>
        </div>

        {tab === "suppliers" ? (
          <div className="space-y-6">
            <form
              onSubmit={createSupplier}
              className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Distributor / Pharma Name *"
                value={supForm.name}
                onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="Drug License No."
                value={supForm.drugLicenseNo}
                onChange={(e) => setSupForm({ ...supForm, drugLicenseNo: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="GSTIN"
                value={supForm.gstin}
                onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white uppercase"
              />
              <input
                type="text"
                placeholder="Contact Person"
                value={supForm.contactPerson}
                onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="Phone Number"
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="City"
                value={supForm.city}
                onChange={(e) => setSupForm({ ...supForm, city: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <select
                value={supForm.paymentTerms}
                onChange={(e) => setSupForm({ ...supForm, paymentTerms: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              >
                {["Net 15", "Net 30", "Advance", "COD"].map((pt) => (
                  <option key={pt} value={pt}>
                    Terms: {pt}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FiPlus size={14} /> Add Supplier
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.map((s) => (
                <div
                  key={s._id}
                  className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-black text-white">{s.name}</h3>
                      <p className="text-slate-400">{s.city || "Hub Distributor"} • {s.paymentTerms}</p>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        s.gdpStatus === "Suspended"
                          ? "bg-rose-500/20 text-rose-300"
                          : s.gdpStatus === "Probation"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      GDP {s.gdpStatus || "Approved"} ({s.lastAuditScore ?? 100}%)
                    </span>
                  </div>
                  <p className="text-slate-300">
                    DL: <span className="font-mono">{s.drugLicenseNo || "N/A"}</span> • GSTIN:{" "}
                    <span className="font-mono">{s.gstin || "N/A"}</span>
                  </p>
                  <p className="text-slate-400">
                    {s.contactPerson} {s.phone ? `• ${s.phone}` : ""}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={async () => {
                        const { value } = await Swal.fire({
                          title: `GDP Audit — ${s.name}`,
                          html:
                            '<input id="aud-score" type="number" min="0" max="100" value="95" class="swal2-input" placeholder="Score (0-100)">' +
                            '<select id="aud-status" class="swal2-select"><option value="Approved">Approved</option><option value="Probation">Probation</option><option value="Suspended">Suspended</option></select>' +
                            '<input id="aud-rem" class="swal2-input" placeholder="QA Remarks">',
                          showCancelButton: true,
                          background: "#0f172a",
                          color: "#fff",
                          preConfirm: () => ({
                            score: Number(document.getElementById("aud-score").value) || 95,
                            gdpStatus: document.getElementById("aud-status").value,
                            remarks: document.getElementById("aud-rem").value || "",
                          }),
                        });
                        if (!value) return;
                        await API.post(`/suppliers/${s._id}/audit`, value);
                        loadData();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold cursor-pointer"
                    >
                      Log GDP Audit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await API.delete(`/suppliers/${s._id}`);
                        loadData();
                      }}
                      className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={createPO}
              className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={poForm.supplierId}
                  onChange={(e) => {
                    const sel = suppliers.find((s) => s._id === e.target.value);
                    setPoForm({
                      ...poForm,
                      supplierId: e.target.value,
                      supplierName: sel?.name || "",
                    });
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                >
                  <option value="">Select Registered Supplier (or enter below)</option>
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.paymentTerms})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required={!poForm.supplierId}
                  placeholder="Supplier Name *"
                  value={poForm.supplierName}
                  onChange={(e) => setPoForm({ ...poForm, supplierName: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
                <input
                  type="text"
                  placeholder="PO Remarks / Ref"
                  value={poForm.note}
                  onChange={(e) => setPoForm({ ...poForm, note: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>

              {poForm.items.map((line, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                  <select
                    value={line.medicineId}
                    onChange={(e) => {
                      const med = catalog.find((c) => c._id === e.target.value);
                      setPoForm((prev) => ({
                        ...prev,
                        items: prev.items.map((it, i) =>
                          i === idx
                            ? {
                                ...it,
                                medicineId: e.target.value,
                                name: med?.name || it.name,
                                sku: med?.sku || it.sku,
                                unitCost: med?.unitPrice ?? it.unitCost,
                              }
                            : it
                        ),
                      }));
                    }}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                  >
                    <option value="">Link Catalog Medicine...</option>
                    {catalog.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.sku})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={line.qty}
                    onChange={(e) =>
                      setPoForm((prev) => ({
                        ...prev,
                        items: prev.items.map((it, i) =>
                          i === idx ? { ...it, qty: Number(e.target.value) } : it
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Unit Cost ₹"
                    value={line.unitCost}
                    onChange={(e) =>
                      setPoForm((prev) => ({
                        ...prev,
                        items: prev.items.map((it, i) =>
                          i === idx ? { ...it, unitCost: Number(e.target.value) } : it
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Batch #"
                    value={line.batchNumber}
                    onChange={(e) =>
                      setPoForm((prev) => ({
                        ...prev,
                        items: prev.items.map((it, i) =>
                          i === idx ? { ...it, batchNumber: e.target.value } : it
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white uppercase"
                  />
                  <input
                    type="date"
                    value={line.expiryDate}
                    onChange={(e) =>
                      setPoForm((prev) => ({
                        ...prev,
                        items: prev.items.map((it, i) =>
                          i === idx ? { ...it, expiryDate: e.target.value } : it
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white [color-scheme:dark]"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setPoForm((prev) => ({
                      ...prev,
                      items: [
                        ...prev.items,
                        { medicineId: "", name: "", sku: "", qty: 20, unitCost: "", batchNumber: "", expiryDate: "" },
                      ],
                    }))
                  }
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 font-bold cursor-pointer"
                >
                  + Add Line
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black uppercase cursor-pointer"
                >
                  Create Purchase Order
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {pos.map((po) => (
                <div
                  key={po._id}
                  className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-violet-300 text-sm">
                        {po.poNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          po.status === "Received"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {po.status}
                      </span>
                    </div>
                    <p className="text-white font-bold mt-1 flex items-center gap-1.5">
                      <FiTruck size={12} className="text-cyan-400" /> {po.supplierName} •{" "}
                      {po.items.length} SKU(s) • ₹{(po.totalCost || 0).toLocaleString()}
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      {po.items.map((it) => `${it.name} x${it.qty}${it.batchNumber ? ` (${it.batchNumber})` : ""}`).join(", ")}
                    </p>
                  </div>
                  {po.status !== "Received" && (
                    <button
                      type="button"
                      onClick={() => receivePO(po._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase cursor-pointer"
                    >
                      <FiCheckCircle size={14} /> Receive Stock
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SuppliersPage;
