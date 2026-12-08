import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiPlus, FiTag, FiTrash2 } from "react-icons/fi";

function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [form, setForm] = useState({
    code: "",
    discountType: "PERCENT",
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscount: 200,
    expiresAt: "",
  });

  const loadCoupons = useCallback(async () => {
    try {
      const [cRes, rRes] = await Promise.all([
        API.get("/coupons"),
        API.get("/referrals").catch(() => ({ data: [] })),
      ]);
      setCoupons(Array.isArray(cRes.data) ? cRes.data : []);
      setReferrals(Array.isArray(rRes.data) ? rRes.data : []);
    } catch (err) {
      console.error("Coupons error:", err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      API.get("/coupons"),
      API.get("/referrals").catch(() => ({ data: [] })),
    ])
      .then(([cRes, rRes]) => {
        if (active) {
          setCoupons(Array.isArray(cRes.data) ? cRes.data : []);
          setReferrals(Array.isArray(rRes.data) ? rRes.data : []);
        }
      })
      .catch((err) => console.error("Coupons error:", err));
    return () => {
      active = false;
    };
  }, []);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await API.post("/coupons", form);
      setForm({
        code: "",
        discountType: "PERCENT",
        discountValue: 10,
        minOrderAmount: 0,
        maxDiscount: 200,
        expiresAt: "",
      });
      loadCoupons();
      Swal.fire({
        icon: "success",
        title: "Coupon Created",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create coupon.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggleActive = async (c) => {
    await API.put(`/coupons/${c._id}`, { isActive: !c.isActive });
    loadCoupons();
  };

  const removeCoupon = async (id) => {
    await API.delete(`/coupons/${id}`);
    loadCoupons();
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="border-b border-white/10 pb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiTag className="text-amber-400" /> Promo Coupons &amp; Discounts
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Create percentage or flat discount codes usable inside Create Order
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black uppercase">
            {coupons.length} Codes
          </span>
        </div>

        <form
          onSubmit={submitHandler}
          className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4 text-sm"
        >
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FiPlus className="text-emerald-400" /> New Discount Coupon
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. CARE10"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono uppercase"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Type</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FLAT">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Value</label>
              <input
                type="number"
                min="1"
                required
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Min Order (₹)</label>
              <input
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Max Cap (₹)</label>
              <input
                type="number"
                min="0"
                value={form.maxDiscount}
                onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Expires At</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white [color-scheme:dark]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase cursor-pointer"
          >
            Create Coupon
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {coupons.map((c) => (
            <div
              key={c._id}
              className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono font-black text-lg text-amber-300">{c.code}</p>
                <p className="text-xs text-white font-semibold mt-0.5">
                  {c.discountType === "PERCENT" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                  {c.minOrderAmount > 0 ? ` • Min ₹${c.minOrderAmount}` : ""}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Used {c.usedCount || 0} times</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase cursor-pointer ${
                    c.isActive
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {c.isActive ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={() => removeCoupon(c._id)}
                  className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-white">
              Patient Referrals &amp; Wallet Rewards ({referrals.length})
            </h2>
          </div>
          {referrals.length === 0 ? (
            <p className="text-xs text-slate-500">
              No referral codes issued yet. Customers can generate referral codes on delivery tracking pages.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {referrals.map((refRec) => (
                <div
                  key={refRec._id}
                  className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-mono font-black text-violet-300 text-sm">{refRec.code}</p>
                    <p className="text-xs text-white font-bold mt-0.5">
                      {refRec.referrerName} ({refRec.referrerContact})
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Reward: ₹{refRec.rewardAmount || 50} • Status: {refRec.status}
                    </p>
                  </div>
                  {refRec.status === "Credited" ? (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                      Wallet Credited
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await API.post(`/referrals/${refRec._id}/credit`);
                          loadCoupons();
                          Swal.fire({
                            icon: "success",
                            title: `₹${refRec.rewardAmount || 50} Credited to Wallet`,
                            timer: 1400,
                            showConfirmButton: false,
                            background: "#0f172a",
                            color: "#fff",
                          });
                        } catch (err) {
                          Swal.fire({
                            icon: "error",
                            title: "Failed",
                            text: err.response?.data?.message || "Could not credit wallet",
                            background: "#0f172a",
                            color: "#fff",
                          });
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Credit ₹{refRec.rewardAmount || 50}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CouponsPage;
