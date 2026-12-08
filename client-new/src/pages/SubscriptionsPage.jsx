import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiPlay, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";

function SubscriptionsPage() {
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({
    customerName: "",
    contact: "",
    address: "",
    city: "",
    zipCode: "",
    totalAmount: "",
    frequency: "Monthly",
    priority: "Normal",
    requiresColdChain: false,
    requiresPrescription: false,
  });

  const loadPlans = useCallback(async () => {
    try {
      const { data } = await API.get("/subscriptions");
      setPlans(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch subscriptions:", err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    API.get("/subscriptions")
      .then(({ data }) => {
        if (active) setPlans(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const createPlan = async (e) => {
    e.preventDefault();
    try {
      await API.post("/subscriptions", {
        ...form,
        totalAmount: Number(form.totalAmount) || 0,
      });
      setForm({
        customerName: "",
        contact: "",
        address: "",
        city: "",
        zipCode: "",
        totalAmount: "",
        frequency: "Monthly",
        priority: "Normal",
        requiresColdChain: false,
        requiresPrescription: false,
      });
      loadPlans();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Create Failed",
        text: err.response?.data?.message || "Failed to save subscription plan.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const runDueNow = async () => {
    try {
      const { data } = await API.post("/subscriptions/run-due");
      loadPlans();
      Swal.fire({
        icon: "success",
        title: "Auto-Refill Run Complete",
        text: data?.message || "Processed due plans.",
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Run Failed",
        text: err.response?.data?.message || "Failed to process due refills.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const triggerOne = async (id) => {
    try {
      const { data } = await API.post(`/subscriptions/${id}/run`);
      loadPlans();
      Swal.fire({
        icon: "success",
        title: "Refill Generated",
        text: data?.message || "Order created cleanly.",
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not generate refill.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiRefreshCw className="text-violet-400" /> Medicine Auto-Refill Subscriptions
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Manage recurring Weekly, Bi-Weekly, and Monthly patient refill schedules
            </p>
          </div>
          <button
            type="button"
            onClick={runDueNow}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase cursor-pointer"
          >
            <FiPlay size={14} /> Run Due Refills Now
          </button>
        </div>

        <form
          onSubmit={createPlan}
          className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4 text-sm"
        >
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FiPlus className="text-emerald-400" /> New Recurring Refill Plan
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Patient / Clinic Name *"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              required
              placeholder="Phone *"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              required
              placeholder="Delivery Address *"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              placeholder="ZIP Code"
              value={form.zipCode}
              onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Refill Amount (₹)"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <select
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            >
              <option value="Weekly">Weekly (Every 7 Days)</option>
              <option value="BiWeekly">Bi-Weekly (14 Days)</option>
              <option value="Monthly">Monthly (30 Days)</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresColdChain}
                  onChange={(e) => setForm({ ...form, requiresColdChain: e.target.checked })}
                />
                Cold-Chain
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresPrescription}
                  onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
                />
                Rx Refill
              </label>
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              Save Plan
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((p) => (
            <div
              key={p._id}
              className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-base font-black text-white">{p.customerName}</h4>
                  <p className="text-xs text-slate-400">
                    {p.contact} &bull; {p.address}, {p.city} {p.zipCode}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 text-[10px] font-black uppercase">
                  {p.frequency}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                <div>
                  <span className="font-bold text-emerald-400">₹{p.totalAmount}</span>
                  <span className="text-slate-400">
                    {" "}
                    &bull; Next Run: {new Date(p.nextRunAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerOne(p._id)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Spawn Order
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await API.delete(`/subscriptions/${p._id}`);
                      loadPlans();
                    }}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SubscriptionsPage;
