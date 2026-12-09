import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiHeart, FiPlus, FiTrash2 } from "react-icons/fi";

const TIERS = ["Silver Chronic", "Gold Cold-Chain", "Platinum Family"];

function MembershipsPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    patientName: "",
    patientPhone: "",
    planTier: "Gold Cold-Chain",
    freeDeliveryLimit: "6",
    discountPct: "10",
    validUntil: "",
  });

  const loadPlans = useCallback(() => {
    API.get("/memberships")
      .then(({ data }) => setPlans(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Memberships load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/memberships", form);
      setForm({
        patientName: "",
        patientPhone: "",
        planTier: "Gold Cold-Chain",
        freeDeliveryLimit: "6",
        discountPct: "10",
        validUntil: "",
      });
      loadPlans();
      Swal.fire({
        icon: "success",
        title: "Membership Activated",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create membership",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggle = async (id) => {
    try {
      await API.put(`/memberships/${id}/toggle`);
      loadPlans();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/memberships/${id}`);
      loadPlans();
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
            <FiHeart className="text-fuchsia-400" /> Chronic Patient Wellness Memberships
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Enroll chronic-care households for cold-chain delivery fee waivers, tier discounts, and monthly benefit quotas.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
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
          <select
            value={form.planTier}
            onChange={(e) => setForm({ ...form, planTier: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            value={form.freeDeliveryLimit}
            onChange={(e) => setForm({ ...form, freeDeliveryLimit: e.target.value })}
            placeholder="Free Delivery Quota"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            max="50"
            value={form.discountPct}
            onChange={(e) => setForm({ ...form, discountPct: e.target.value })}
            placeholder="Discount %"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Valid Until
            </label>
            <input
              type="date"
              required
              value={form.validUntil}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="lg:col-span-3 sm:justify-self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black text-xs uppercase cursor-pointer"
          >
            <FiPlus /> Enroll Member
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : plans.length === 0 ? (
          <EmptyState
            title="No Chronic Memberships"
            description="Enroll patients above to manage priority cold-chain delivery memberships."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((m) => (
              <div
                key={m._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black text-fuchsia-300">
                    {m.memberCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      m.status === "Active"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">
                  {m.patientName} ({m.patientPhone})
                </h3>
                <p className="text-xs text-slate-300">
                  {m.planTier} &bull; {m.discountPct}% Off &bull; {m.usedDeliveries}/
                  {m.freeDeliveryLimit} Free Drops
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                  <span className="text-slate-400">
                    Exp: {new Date(m.validUntil).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggle(m._id)}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      {m.status === "Active" ? "Pause" : "Activate"}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete membership"
                      onClick={() => remove(m._id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <FiTrash2 size={13} />
                    </button>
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

export default MembershipsPage;
