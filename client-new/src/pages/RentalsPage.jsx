import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiActivity, FiCheckCircle, FiClock, FiPlus } from "react-icons/fi";

const CATEGORIES = [
  "Oxygen Concentrator",
  "Nebulizer",
  "BP Monitor",
  "Wheelchair",
  "Infusion Pump",
];

function RentalsPage() {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    assetName: "",
    serialNumber: "",
    category: "Oxygen Concentrator",
    patientName: "",
    patientPhone: "",
    address: "",
    depositAmount: "",
    dailyRate: "",
    dueReturnAt: "",
    assignedRider: "",
  });

  const loadRentals = useCallback(() => {
    API.get("/rentals")
      .then(({ data }) => setRentals(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Rentals load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRentals();
  }, [loadRentals]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/rentals", form);
      setForm({
        assetName: "",
        serialNumber: "",
        category: "Oxygen Concentrator",
        patientName: "",
        patientPhone: "",
        address: "",
        depositAmount: "",
        dailyRate: "",
        dueReturnAt: "",
        assignedRider: "",
      });
      loadRentals();
      Swal.fire({
        icon: "success",
        title: "Medical Rental Issued",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Issue Failed",
        text: err.response?.data?.message || "Could not issue rental",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const markReturned = async (id, damaged = false) => {
    try {
      await API.put(`/rentals/${id}/return`, {
        status: damaged ? "Damaged" : "Returned",
        conditionOnReturn: damaged ? "Needs Inspection" : "Clean / Functional",
      });
      loadRentals();
    } catch (err) {
      console.error(err);
    }
  };

  const [nowTs] = useState(() => Date.now());

  const extendBy7Days = async (item) => {
    try {
      const nextDue = new Date(item.dueReturnAt || nowTs);
      nextDue.setDate(nextDue.getDate() + 7);
      await API.put(`/rentals/${item._id}/extend`, {
        dueReturnAt: nextDue.toISOString(),
      });
      loadRentals();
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
            <FiActivity className="text-cyan-400" /> Medical Equipment &amp; Home-Care Rentals
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue home-care medical devices, track refundable security deposits, manage due-date extensions, and clear returns.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.assetName}
            onChange={(e) => setForm({ ...form, assetName: e.target.value })}
            placeholder="Equipment Name (e.g. 5L Concentrator)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.serialNumber}
            onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
            placeholder="Serial Number"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            value={form.depositAmount}
            onChange={(e) => setForm({ ...form, depositAmount: e.target.value })}
            placeholder="Deposit (₹)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            value={form.dailyRate}
            onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
            placeholder="Daily Rate (₹)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Return Due Date
            </label>
            <input
              type="date"
              required
              value={form.dueReturnAt}
              onChange={(e) => setForm({ ...form, dueReturnAt: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Patient Address"
            className="sm:col-span-2 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.assignedRider}
            onChange={(e) => setForm({ ...form, assignedRider: e.target.value })}
            placeholder="Assigned Rider (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Issue Rental
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : rentals.length === 0 ? (
          <EmptyState
            title="No Medical Rentals Issued"
            description="Issue home-care medical equipment above to start tracking deposits and return deadlines."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rentals.map((r) => {
              const isOverdue =
                r.status === "Active" && new Date(r.dueReturnAt).getTime() < nowTs;
              return (
                <div
                  key={r._id}
                  className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black font-mono text-cyan-300">
                        {r.rentalCode}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          r.status === "Returned"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : isOverdue || r.status === "Damaged"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {isOverdue ? "Overdue" : r.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white">{r.assetName}</h3>
                    <p className="text-xs text-slate-400">
                      {r.category} &bull; SN: <span className="text-slate-200">{r.serialNumber}</span>
                    </p>
                    <p className="text-xs text-slate-300">
                      Patient: <span className="font-bold text-white">{r.patientName}</span> ({r.patientPhone})
                    </p>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 pt-1">
                      <span>Deposit: ₹{r.depositAmount}</span>
                      <span>Rate: ₹{r.dailyRate}/day</span>
                      <span className="flex items-center gap-1">
                        <FiClock size={11} /> Due: {new Date(r.dueReturnAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {r.status === "Active" || r.status === "Overdue" ? (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() => extendBy7Days(r)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        +7 Days
                      </button>
                      <button
                        type="button"
                        onClick={() => markReturned(r._id, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer"
                      >
                        <FiCheckCircle size={13} /> Mark Returned
                      </button>
                      <button
                        type="button"
                        onClick={() => markReturned(r._id, true)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs font-bold text-rose-300 cursor-pointer"
                      >
                        Damaged
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 pt-2 border-t border-white/5">
                      Condition: {r.conditionOnReturn || "Verified"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default RentalsPage;
