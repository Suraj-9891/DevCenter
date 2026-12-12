import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCalendar, FiPlus, FiTrash2 } from "react-icons/fi";

function HolidaysPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    eventDate: "",
    impactType: "Emergency Only",
    surgeFeeInr: "0",
    affectedZones: "All Zones",
  });

  const loadItems = useCallback(() => {
    API.get("/holidays")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Holidays load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/holidays", form);
      setForm({
        title: "",
        eventDate: "",
        impactType: "Emergency Only",
        surgeFeeInr: "0",
        affectedZones: "All Zones",
      });
      loadItems();
      Swal.fire({
        icon: "success",
        title: "Schedule Override Added",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not add schedule",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const handleToggle = async (id) => {
    try {
      await API.put(`/holidays/${id}/toggle`);
      loadItems();
    } catch (err) {
      console.error("Toggle holiday error:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/holidays/${id}`);
      loadItems();
    } catch (err) {
      console.error("Delete holiday error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiCalendar className="text-cyan-400" /> Hub Holidays &amp; Peak Surge Calendar
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure holiday closures, emergency-only windows, and monsoon/festival delivery surge fees.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            required
            placeholder="Event Title (e.g. Heavy Rain Alert)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="date"
            required
            aria-label="Event Date"
            value={form.eventDate}
            onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <select
            value={form.impactType}
            onChange={(e) => setForm({ ...form, impactType: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            <option value="Hub Closed">Hub Closed</option>
            <option value="Emergency Only">Emergency Only</option>
            <option value="Peak / Rain Surge">Peak / Rain Surge</option>
          </select>
          <input
            type="number"
            min="0"
            placeholder="Surge Fee (₹)"
            value={form.surgeFeeInr}
            onChange={(e) => setForm({ ...form, surgeFeeInr: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            placeholder="Affected Zones"
            value={form.affectedZones}
            onChange={(e) => setForm({ ...form, affectedZones: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black uppercase cursor-pointer"
          >
            <FiPlus /> Add Event
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={2} rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiCalendar}
            title="No holiday or surge rules scheduled"
            description="Add dispatch calendar overrides or surge fee windows above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {items.map((ev) => (
              <div
                key={ev._id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-cyan-300">
                    {ev.eventCode}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(ev._id)}
                      className={`px-2 py-0.5 rounded-lg font-bold cursor-pointer ${
                        ev.isActive ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {ev.isActive ? "Active" : "Disabled"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ev._id)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 cursor-pointer"
                      aria-label={`Delete ${ev.eventCode}`}
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-black text-white">{ev.title}</h3>
                <p className="text-slate-300">
                  {new Date(ev.eventDate).toLocaleDateString()} • {ev.impactType}
                </p>
                <p className="text-[11px] text-slate-400">
                  Zones: {ev.affectedZones} • Surge: ₹{Number(ev.surgeFeeInr || 0)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default HolidaysPage;
