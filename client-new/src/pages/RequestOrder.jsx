import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import API from "../services/api";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import { compressImageFile } from "../utils/imageCompress";
import { FiArrowLeft, FiCheckCircle, FiPackage, FiPlus, FiTrash2 } from "react-icons/fi";

function RequestOrder() {
  const location = useLocation();
  const prefill = location.state || {};
  const [form, setForm] = useState(() => ({
    customerName: "",
    contact: "",
    address: "",
    city: "",
    zipCode: "",
    location: "",
    paymentMethod: "COD",
    priority: "Normal",
    deliverySlot: "Anytime",
    requiresColdChain: Boolean(prefill.requiresColdChain),
    requiresPrescription: Boolean(prefill.requiresPrescription),
    prescriptionRef: "",
    rxImageUrl: "",
    totalAmount: "",
  }));
  const [items, setItems] = useState(() =>
    Array.isArray(prefill.prefillItems) && prefill.prefillItems.length > 0
      ? prefill.prefillItems
      : [{ name: "", qty: 1, price: "" }]
  );
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);
  const [error, setError] = useState("");
  const [hubSchedule, setHubSchedule] = useState(null);

  useEffect(() => {
    API.get("/settings/public-schedule")
      .then(({ data }) => setHubSchedule(data || null))
      .catch(() => {});
  }, []);

  const addItem = () => setItems((prev) => [...prev, { name: "", qty: 1, price: "" }]);
  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const cleanItems = items
        .filter((it) => it.name.trim())
        .map((it) => ({
          name: it.name.trim(),
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
        }));

      const calcTotal =
        Number(form.totalAmount) ||
        cleanItems.reduce((s, it) => s + it.qty * it.price, 0);

      const { data } = await API.post("/orders/public-request", {
        ...form,
        totalAmount: calcTotal,
        items: cleanItems,
      });
      setSubmittedOrder(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit order request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 px-4 py-8 sm:py-12 font-sans">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={HubCenterLogo}
              alt="HubCenter"
              className="w-10 h-10 rounded-2xl border border-white/15 bg-slate-950 p-0.5"
            />
            <div>
              <h1 className="text-lg font-black text-white leading-none">
                HUBCENTER <span className="text-emerald-400">REQUEST</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 mt-1">
                Patient &amp; Clinic Self-Service Portal
              </p>
            </div>
          </Link>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-300 hover:text-white"
          >
            <FiArrowLeft size={14} /> Login
          </Link>
        </div>

        {(() => {
          if (!hubSchedule) return null;
          const todayStr = new Date().toISOString().slice(0, 10);
          const isHoliday = (hubSchedule.holidayDates || []).includes(todayStr);
          const pastCutoff = new Date().getHours() >= Number(hubSchedule.dailyCutoffHour ?? 20);
          if (!isHoliday && !pastCutoff) return null;
          return (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200">
              <strong>{isHoliday ? "Hub Holiday Notice:" : "After-Hours Cutoff Notice:"}</strong>{" "}
              {isHoliday
                ? "Today is marked as a scheduled hub holiday — requests remain open and will dispatch next operational morning."
                : `Same-day cutoff (${hubSchedule.dailyCutoffHour}:00 hrs) has passed — normal requests dispatch in tomorrow's morning wave.`}
            </div>
          );
        })()}

        {submittedOrder ? (
          <div className="bg-slate-900/70 border border-emerald-500/30 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
              <FiCheckCircle size={32} />
            </div>
            <h2 className="text-2xl font-black text-white">Order Request Received!</h2>
            <p className="text-sm text-slate-300">
              Your tracking reference is{" "}
              <span className="font-mono font-black text-emerald-300">
                {submittedOrder.orderId}
              </span>
              . Our dispatch hub will review and approve it shortly.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/track/${encodeURIComponent(submittedOrder.orderId)}`}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider"
              >
                Track Request Status
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedOrder(null)}
                className="px-5 py-3 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <FiPackage className="text-emerald-400" size={22} />
              <div>
                <h2 className="text-xl font-black text-white">Request Medicine / Parcel Delivery</h2>
                <p className="text-xs text-slate-400">
                  Submit details directly to the HubCenter approval queue
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Your Name *</label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Phone *</label>
                <input
                  type="tel"
                  required
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-400">Delivery Address *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">ZIP / PIN Code *</label>
                <input
                  type="text"
                  required
                  value={form.zipCode}
                  onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Estimated Total (₹)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Optional if adding items"
                  value={form.totalAmount}
                  onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                >
                  <option value="Normal">Normal Delivery</option>
                  <option value="Urgent">Urgent Medical (Priority)</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Preferred Delivery Slot</label>
                <select
                  value={form.deliverySlot}
                  onChange={(e) => setForm({ ...form, deliverySlot: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                >
                  {[
                    "Anytime",
                    "Morning (8AM-12PM)",
                    "Afternoon (12PM-4PM)",
                    "Evening (4PM-8PM)",
                    "Night Emergency (8PM-11PM)",
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Rx Ref / Medical Note</label>
                <input
                  type="text"
                  placeholder="Prescription ID or special handling note"
                  value={form.prescriptionRef}
                  onChange={(e) => setForm({ ...form, prescriptionRef: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-amber-300">Upload Prescription Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const img = await compressImageFile(f).catch(() => "");
                      setForm((prev) => ({ ...prev, rxImageUrl: img }));
                    }
                  }}
                  className="w-full mt-1 text-xs text-slate-300"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresColdChain}
                  onChange={(e) => setForm({ ...form, requiresColdChain: e.target.checked })}
                />
                Requires Cold-Chain Gel Pack
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requiresPrescription}
                  onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
                />
                Prescription Verification Needed
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Requested Items</span>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  <FiPlus size={12} /> Add Line
                </button>
              </div>
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Medicine / Item name"
                    value={it.name}
                    onChange={(e) => updateItem(idx, "name", e.target.value)}
                    className="col-span-6 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={it.qty}
                    onChange={(e) => updateItem(idx, "qty", e.target.value)}
                    className="col-span-2 px-2 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="₹"
                    value={it.price}
                    onChange={(e) => updateItem(idx, "price", e.target.value)}
                    className="col-span-3 px-2 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="col-span-1 text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-widest cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Submitting Request..." : "Submit Order Request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default RequestOrder;
