import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiBox, FiPlus, FiTrash2 } from "react-icons/fi";

function PackagingProfilesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    boxType: "",
    tempRangeC: "2°C to 8°C",
    icePackQty: "4",
    linerSpec: "VIP + Foil Thermal Liner",
    maxHoldHours: "24",
    ambientLimitC: "42",
    seasonMode: "Standard",
  });

  const loadItems = useCallback(() => {
    API.get("/packaging-profiles")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Packaging profiles error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/packaging-profiles", form);
      setForm({
        boxType: "",
        tempRangeC: "2°C to 8°C",
        icePackQty: "4",
        linerSpec: "VIP + Foil Thermal Liner",
        maxHoldHours: "24",
        ambientLimitC: "42",
        seasonMode: "Standard",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Pack-Out Profile Saved",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create profile",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleToggle = async (item) => {
    try {
      await API.put(`/packaging-profiles/${item._id}`, { isActive: !item.isActive });
      loadItems();
    } catch (err) {
      console.error("Toggle profile error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/packaging-profiles/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete profile error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiBox className="text-cyan-400" /> Cold-Chain Packaging &amp; Hold-Time Profiles
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Standardize ice-pack counts, thermal liner specifications, and validated hold durations by season.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
        >
          <input
            required
            placeholder="Box Type (e.g. 12L VIP Vaccine Shipper)"
            value={form.boxType}
            onChange={(e) => setForm({ ...form, boxType: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Target Temp Range (e.g. 2°C to 8°C)"
            value={form.tempRangeC}
            onChange={(e) => setForm({ ...form, tempRangeC: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            placeholder="Ice Pack / PCM Bricks Qty"
            value={form.icePackQty}
            onChange={(e) => setForm({ ...form, icePackQty: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Thermal Liner Spec"
            value={form.linerSpec}
            onChange={(e) => setForm({ ...form, linerSpec: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="1"
            placeholder="Validated Hold Hours"
            value={form.maxHoldHours}
            onChange={(e) => setForm({ ...form, maxHoldHours: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            placeholder="Ambient Limit (°C)"
            value={form.ambientLimitC}
            onChange={(e) => setForm({ ...form, ambientLimitC: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.seasonMode}
            onChange={(e) => setForm({ ...form, seasonMode: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Standard">Standard Season</option>
            <option value="Summer Peak">Summer Peak</option>
            <option value="Monsoon">Monsoon</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black uppercase cursor-pointer"
          >
            <FiPlus /> Add Profile
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiBox}
            title="No packaging profiles defined"
            description="Create standardized cooler box pack-out profiles above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {items.map((p) => (
              <div
                key={p._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-cyan-300">
                    {p.profileCode} • {p.seasonMode}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(p)}
                      className={`px-2 py-0.5 rounded-lg font-bold cursor-pointer ${
                        p.isActive ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {p.isActive ? "Active" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${p.profileCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-black text-white">{p.boxType}</h3>
                <p className="text-slate-400">{p.linerSpec}</p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Range</p>
                    <p className="font-bold text-cyan-200">{p.tempRangeC}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Gel Packs</p>
                    <p className="font-bold text-white">{p.icePackQty} Units</p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-white/5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Hold Max</p>
                    <p className="font-bold text-emerald-300">{p.maxHoldHours}h</p>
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

export default PackagingProfilesPage;
