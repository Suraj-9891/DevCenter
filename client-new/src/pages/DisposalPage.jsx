import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiPrinter, FiTrash2 } from "react-icons/fi";

function DisposalPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    agencyName: "CleanMed BioWaste Pvt Ltd",
    disposalMethod: "Incineration",
    witnessName: "",
    totalWeightKg: 2.5,
    certificateRef: "",
    itemName: "",
    batchNumber: "",
    qty: 1,
  });

  const loadList = useCallback(() => {
    API.get("/disposal")
      .then(({ data }) => setList(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Disposal load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/disposal", {
        agencyName: form.agencyName,
        disposalMethod: form.disposalMethod,
        witnessName: form.witnessName,
        totalWeightKg: Number(form.totalWeightKg) || 0,
        certificateRef: form.certificateRef,
        items: [
          {
            name: form.itemName.trim(),
            batchNumber: form.batchNumber.trim(),
            qty: Number(form.qty) || 1,
          },
        ],
      });
      setForm({
        ...form,
        witnessName: "",
        certificateRef: "",
        itemName: "",
        batchNumber: "",
        qty: 1,
      });
      loadList();
      Swal.fire({
        icon: "success",
        title: "Disposal Manifest Staged",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create manifest",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const advance = async (id, status) => {
    try {
      await API.put(`/disposal/${id}/status`, { status });
      loadList();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/disposal/${id}`);
      loadList();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiTrash2 className="text-amber-400" /> Bio-Medical &amp; Expired Stock Disposal
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Log safe incineration or manufacturer-return manifests for expired or quarantined stock.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-2"
          >
            <FiPrinter /> Print Manifest Sheet
          </button>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.agencyName}
            onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
            placeholder="Certified Bio-Waste Agency"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.disposalMethod}
            onChange={(e) => setForm({ ...form, disposalMethod: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="Incineration">Incineration</option>
            <option value="Autoclave">Autoclave</option>
            <option value="Manufacturer Return">Manufacturer Return</option>
          </select>
          <input
            value={form.witnessName}
            onChange={(e) => setForm({ ...form, witnessName: e.target.value })}
            placeholder="Pharmacist / QA Witness"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            value={form.totalWeightKg}
            onChange={(e) => setForm({ ...form, totalWeightKg: e.target.value })}
            placeholder="Total Weight (kg)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            placeholder="Expired Drug / Batch Description"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none sm:col-span-2"
          />
          <input
            value={form.batchNumber}
            onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
            placeholder="Batch No."
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            type="number"
            min="1"
            value={form.qty}
            onChange={(e) => setForm({ ...form, qty: e.target.value })}
            placeholder="Qty Units"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <FiPlus /> Stage Destruction Manifest
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={FiTrash2}
            title="No disposal manifests staged"
            description="Create a manifest above when handing over expired stock to disposal partners."
          />
        ) : (
          <div className="space-y-3">
            {list.map((d) => (
              <div
                key={d._id}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-amber-300">{d.manifestCode}</span>
                    <h3 className="font-black text-white text-sm">
                      {d.agencyName} ({d.disposalMethod})
                    </h3>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-300">
                      {d.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {(d.items || []).map((it) => `${it.name} × ${it.qty}`).join(", ")} • {d.totalWeightKg} kg • Witness: {d.witnessName}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {d.status === "Staged" && (
                    <button
                      type="button"
                      onClick={() => advance(d._id, "Handed Over")}
                      className="px-3 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold"
                    >
                      Mark Handed Over
                    </button>
                  )}
                  {d.status !== "Certified" && (
                    <button
                      type="button"
                      onClick={() => advance(d._id, "Certified")}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <FiCheckCircle size={13} /> Certify
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(d._id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                    aria-label="Delete disposal manifest"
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

export default DisposalPage;
