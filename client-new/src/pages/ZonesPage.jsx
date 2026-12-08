import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiEdit2, FiMapPin, FiPlus, FiTrash2, FiUpload, FiX } from "react-icons/fi";

const EMPTY_FORM = {
  name: "",
  city: "",
  zipCodes: "",
  baseFee: 40,
  coldChainFee: 25,
  urgentFee: 35,
  etaMinutes: 90,
  isActive: true,
};

function ZonesPage() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importingCsv, setImportingCsv] = useState(false);

  const bulkImportHandler = async () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = lines
      .filter((l, idx) => !(idx === 0 && l.toLowerCase().includes("zipcode")))
      .map((l) => {
        const [zipCode, zoneName, city, deliveryFee, coldChainFee] = l.split(",").map((s) => s?.trim());
        return {
          zipCode,
          zoneName,
          city,
          deliveryFee: Number(deliveryFee) || 40,
          coldChainFee: Number(coldChainFee) || 25,
        };
      })
      .filter((r) => r.zipCode);

    if (parsed.length === 0) {
      return Swal.fire({
        icon: "warning",
        title: "No Rows Found",
        text: "Format: zipCode, zoneName, city, deliveryFee, coldChainFee",
        background: "#0f172a",
        color: "#fff",
      });
    }
    try {
      setImportingCsv(true);
      const { data } = await API.post("/zones/bulk-import", { zones: parsed });
      setCsvText("");
      await loadZones();
      Swal.fire({
        icon: "success",
        title: data?.message || "PIN Codes Imported",
        timer: 1600,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Import Failed",
        text: err.response?.data?.message || "Failed to bulk import zones.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setImportingCsv(false);
    }
  };

  const loadZones = useCallback(async () => {
    try {
      const { data } = await API.get("/zones");
      setZones(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch zones", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        baseFee: Number(form.baseFee) || 0,
        coldChainFee: Number(form.coldChainFee) || 0,
        urgentFee: Number(form.urgentFee) || 0,
        etaMinutes: Number(form.etaMinutes) || 90,
      };
      if (editId) {
        await API.put(`/zones/${editId}`, payload);
      } else {
        await API.post("/zones", payload);
      }
      setForm(EMPTY_FORM);
      setEditId(null);
      await loadZones();
      Swal.fire({
        icon: "success",
        title: editId ? "Zone Updated" : "Zone Created",
        timer: 1600,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Could not save delivery zone.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (zone) => {
    setEditId(zone._id);
    setForm({
      name: zone.name || "",
      city: zone.city || "",
      zipCodes: (zone.zipCodes || []).join(", "),
      baseFee: zone.baseFee ?? 40,
      coldChainFee: zone.coldChainFee ?? 25,
      urgentFee: zone.urgentFee ?? 35,
      etaMinutes: zone.etaMinutes ?? 90,
      isActive: zone.isActive !== false,
    });
  };

  const handleDelete = async (id) => {
    const res = await Swal.fire({
      title: "Delete Zone?",
      text: "This pincode zone rule will be removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      background: "#0f172a",
      color: "#fff",
    });
    if (!res.isConfirmed) return;
    try {
      await API.delete(`/zones/${id}`);
      loadZones();
    } catch (err) {
      console.error("Delete zone failed", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="border-b border-white/10 pb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiMapPin className="text-violet-400" /> Delivery Zones &amp; Fee Rules
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Configure serviceable ZIP codes, base delivery fees, cold-chain surcharges, and express SLAs
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-black uppercase">
            {zones.length} Active Rules
          </span>
        </div>

        {/* Form */}
        <form
          onSubmit={submitHandler}
          className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-white flex items-center gap-2">
              {editId ? <FiEdit2 className="text-amber-400" /> : <FiPlus className="text-emerald-400" />}
              {editId ? "Edit Delivery Zone" : "Add Serviceable Zone"}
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
                <FiX size={14} /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Zone Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Central Medical Belt"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">City</label>
              <input
                type="text"
                required
                placeholder="e.g. Patna"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-bold uppercase text-slate-400">
                ZIP / Pincodes (comma separated)
              </label>
              <input
                type="text"
                required
                placeholder="800001, 800002, 800003"
                value={form.zipCodes}
                onChange={(e) => setForm({ ...form, zipCodes: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Base Fee (₹)</label>
              <input
                type="number"
                min="0"
                value={form.baseFee}
                onChange={(e) => setForm({ ...form, baseFee: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Cold-Chain Fee (₹)</label>
              <input
                type="number"
                min="0"
                value={form.coldChainFee}
                onChange={(e) => setForm({ ...form, coldChainFee: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Urgent Fee (₹)</label>
              <input
                type="number"
                min="0"
                value={form.urgentFee}
                onChange={(e) => setForm({ ...form, urgentFee: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">ETA (Minutes)</label>
              <input
                type="number"
                min="10"
                value={form.etaMinutes}
                onChange={(e) => setForm({ ...form, etaMinutes: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Zone is active for delivery calculation
            </label>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {saving ? "Saving..." : editId ? "Update Zone" : "Create Zone"}
            </button>
          </div>
        </form>

        {/* Bulk PIN Code CSV Importer */}
        <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <FiUpload size={14} /> Bulk Import Serviceable PIN Codes (CSV)
              </h3>
              <p className="text-[11px] text-slate-400">
                Paste lines as: <code className="text-slate-300">zipCode, zoneName, city, deliveryFee, coldChainFee</code>
              </p>
            </div>
            <button
              type="button"
              disabled={importingCsv}
              onClick={bulkImportHandler}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              {importingCsv ? "Importing..." : "Import CSV Zones"}
            </button>
          </div>
          <textarea
            rows={3}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={"400001, South Mumbai Hub, Mumbai, 40, 25\n400050, Bandra West Express, Mumbai, 50, 30"}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-white/10 text-xs font-mono text-white"
          />
        </div>

        {/* Zone Cards */}
        {loading ? (
          <PageSkeleton cards={2} rows={2} />
        ) : zones.length === 0 ? (
          <EmptyState
            icon={FiMapPin}
            title="No Delivery Zones Configured"
            description="Add your first PIN code group above or use the Bulk CSV Importer."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {zones.map((z) => (
              <div
                key={z._id}
                className="p-5 rounded-3xl bg-slate-900/50 border border-white/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-black text-white">{z.name}</h4>
                      {z.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] font-bold">
                          <FiCheckCircle size={10} /> Active
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">
                          Paused
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{z.city} • Est. ETA {z.etaMinutes} mins</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(z)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 cursor-pointer"
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(z._id)}
                      className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(z.zipCodes || []).map((zip) => (
                    <span
                      key={zip}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-xs font-mono text-violet-300"
                    >
                      {zip}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs">
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-bold">Base Fee</p>
                    <p className="font-bold text-white">₹{z.baseFee}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-bold">Cold-Chain</p>
                    <p className="font-bold text-cyan-300">+₹{z.coldChainFee}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-bold">Urgent</p>
                    <p className="font-bold text-rose-300">+₹{z.urgentFee}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ZonesPage;
