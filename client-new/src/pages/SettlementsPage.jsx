import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import Swal from "sweetalert2";
import {
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiPlusCircle,
  FiPrinter,
  FiUsers,
  FiX,
  FiXCircle,
} from "react-icons/fi";

function SettlementsPage() {
  const { userInfo } = useSelector((state) => state.auth);
  const isAdmin = userInfo?.role === "admin";

  const [records, setRecords] = useState([]);
  const [riders, setRiders] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [claims, setClaims] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [claimForm, setClaimForm] = useState({
    category: "Fuel",
    amount: "",
    description: "",
  });
  const [loading, setLoading] = useState(true);
  const [voucher, setVoucher] = useState(null);
  const [vault, setVault] = useState({ entries: [], drawerBalance: 0, totalCodSettled: 0 });
  const [vaultForm, setVaultForm] = useState({
    type: "Opening Float",
    amount: "",
    reference: "",
    note: "",
  });
  const [codDeposits, setCodDeposits] = useState([]);
  const [depositForm, setDepositForm] = useState({
    amount: "",
    method: "Hub Cash Counter",
    reference: "",
  });
  const [floatRequests, setFloatRequests] = useState([]);
  const [floatForm, setFloatForm] = useState({
    amount: "",
    purpose: "Emergency Fuel",
    notes: "",
  });
  const [adjustments, setAdjustments] = useState({
    items: [],
    bonusTotal: 0,
    deductionTotal: 0,
    netAdjustment: 0,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [expRes, shiftRes, depRes, fltRes] = await Promise.all([
        API.get("/delivery/expenses"),
        API.get("/users/shifts"),
        API.get("/delivery/cod-deposits").catch(() => ({ data: [] })),
        API.get("/delivery/float-requests").catch(() => ({ data: [] })),
      ]);
      setClaims(Array.isArray(expRes.data) ? expRes.data : []);
      setShifts(Array.isArray(shiftRes.data) ? shiftRes.data : []);
      setCodDeposits(Array.isArray(depRes.data) ? depRes.data : []);
      setFloatRequests(Array.isArray(fltRes.data) ? fltRes.data : []);

      if (isAdmin) {
        const [{ data }, vRes] = await Promise.all([
          API.get("/delivery/settlements"),
          API.get("/delivery/vault").catch(() => ({ data: null })),
        ]);
        setRecords(Array.isArray(data?.records) ? data.records : []);
        setRiders(Array.isArray(data?.riders) ? data.riders : []);
        if (vRes?.data) setVault(vRes.data);
      } else {
        const [recRes, sumRes, adjRes] = await Promise.all([
          API.get("/delivery/records"),
          API.get("/delivery/earnings-summary"),
          API.get("/delivery/my-adjustments").catch(() => ({
            data: { items: [], bonusTotal: 0, deductionTotal: 0, netAdjustment: 0 },
          })),
        ]);
        setRecords(Array.isArray(recRes.data) ? recRes.data : []);
        setEarnings(sumRes.data || null);
        if (adjRes?.data) setAdjustments(adjRes.data);
      }
    } catch (err) {
      console.error("Failed to load settlement records:", err);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  const submitClaim = async (e) => {
    e.preventDefault();
    try {
      await API.post("/delivery/expenses", {
        ...claimForm,
        amount: Number(claimForm.amount) || 0,
      });
      setClaimForm({ category: "Fuel", amount: "", description: "" });
      loadData();
      Swal.fire({
        icon: "success",
        title: "Claim Submitted",
        timer: 1500,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: err.response?.data?.message || "Could not submit claim.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const reviewClaim = async (id, status) => {
    try {
      await API.put(`/delivery/expenses/${id}`, { status });
      loadData();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Action Failed",
        text: err.response?.data?.message || "Failed to review claim.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const settleOne = async (rec) => {
    const prompt = await Swal.fire({
      title: `Settle Order #${rec.order?.orderId || "COD"}?`,
      input: "text",
      inputLabel: "Deposit Reference / Handover Note",
      inputValue: "Cash handed over at hub desk",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      background: "#0f172a",
      color: "#fff",
    });
    if (!prompt.isConfirmed) return;
    try {
      const { data } = await API.put(`/delivery/settle/${rec._id}`, {
        note: prompt.value || "Cash handed over at hub desk",
      });
      setVoucher({
        settlementRef: data?.settlementRef || data?.record?.settlementRef || "STL-SETTLED",
        riderName: rec.deliveryBoy?.name || "Rider",
        orderIds: [rec.order?.orderId || "N/A"],
        amount: Number(rec.amount) || 0,
        note: prompt.value || "Cash handed over at hub desk",
        settledAt: new Date().toISOString(),
      });
      loadData();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Failed to settle record",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const settleAllRider = async (riderId, riderName) => {
    const confirm = await Swal.fire({
      title: `Settle all COD for ${riderName}?`,
      text: "This marks all pending COD collections from this rider as deposited.",
      input: "text",
      inputLabel: "Batch Deposit Note",
      inputValue: `Batch COD handover by ${riderName}`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      background: "#0f172a",
      color: "#fff",
    });
    if (!confirm.isConfirmed) return;

    try {
      const { data } = await API.put(`/delivery/settle-all/${riderId}`, {
        note: confirm.value || `Batch COD handover by ${riderName}`,
      });
      setVoucher({
        settlementRef: data?.settlementRef || "STL-BATCH",
        riderName,
        orderIds: [`${data?.settledCount || 0} COD Orders`],
        amount: Number(data?.settledAmount) || 0,
        note: confirm.value || `Batch COD handover by ${riderName}`,
        settledAt: new Date().toISOString(),
      });
      loadData();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Failed to settle rider COD",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const codPendingTotal = records
    .filter(
      (r) => (r.paymentMethod || "").toUpperCase() === "COD" && !r.settled
    )
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const codSettledTotal = records
    .filter((r) => (r.paymentMethod || "").toUpperCase() === "COD" && r.settled)
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const onlineTotal = records
    .filter((r) => (r.paymentMethod || "").toUpperCase() !== "COD")
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-[1400px] mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {isAdmin ? "COD Settlement & Payouts" : "My Earnings & COD Ledger"}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {isAdmin
              ? "Reconcile rider cash-in-hand collections and digital settlements."
              : "Track your completed deliveries, COD cash to deposit, and online collections."}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-6 rounded-3xl bg-amber-950/30 border border-amber-500/30">
            <div className="flex items-center gap-3 text-amber-400 text-xs font-black uppercase tracking-wider">
              <FiClock size={18} /> Pending COD Cash
            </div>
            <p className="text-3xl font-black text-white mt-3">
              ₹{codPendingTotal.toLocaleString()}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-emerald-950/30 border border-emerald-500/30">
            <div className="flex items-center gap-3 text-emerald-400 text-xs font-black uppercase tracking-wider">
              <FiDollarSign size={18} /> Settled COD
            </div>
            <p className="text-3xl font-black text-white mt-3">
              ₹{codSettledTotal.toLocaleString()}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-blue-950/30 border border-blue-500/30">
            <div className="flex items-center gap-3 text-blue-400 text-xs font-black uppercase tracking-wider">
              <FiCreditCard size={18} /> Online Collected
            </div>
            <p className="text-3xl font-black text-white mt-3">
              ₹{onlineTotal.toLocaleString()}
            </p>
          </div>

          {!isAdmin && earnings && (
            <div className="p-6 rounded-3xl bg-violet-950/30 border border-violet-500/30">
              <div className="flex items-center gap-3 text-violet-300 text-xs font-black uppercase tracking-wider">
                <FiDollarSign size={18} /> Net Payout Estimate
              </div>
              <p className="text-3xl font-black text-white mt-3">
                ₹{(earnings.netPayable || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Comm ₹{earnings.commissionEarned} + Bonus ₹{earnings.urgentBonuses} + Claims ₹
                {earnings.approvedExpenses}
              </p>
              {earnings.overCodLimit && (
                <p className="mt-2 inline-block px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-black uppercase">
                  Hold Limit Exceeded (₹{earnings.codPending?.toLocaleString()} / ₹
                  {earnings.maxCodHoldLimit?.toLocaleString()})
                </p>
              )}
            </div>
          )}
        </div>

        {/* Admin Rider Breakdown */}
        {isAdmin && riders.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FiUsers className="text-violet-400" /> Rider-Wise Reconciliation
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {riders.map((rider) => (
                <div
                  key={rider.deliveryBoyId}
                  className="p-6 rounded-3xl bg-slate-900/60 border border-white/10 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-lg">{rider.name}</h4>
                      <p className="text-xs text-slate-400">{rider.email}</p>
                    </div>
                    {rider.overCodLimit && (
                      <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300">
                        COD Cap Exceeded
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-950/60">
                      <p className="text-slate-400">Pending COD</p>
                      <p className="text-amber-400 font-black text-base">
                        ₹{rider.codPending.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950/60">
                      <p className="text-slate-400">Settled COD</p>
                      <p className="text-emerald-400 font-black text-base">
                        ₹{rider.codSettled.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950/60">
                      <p className="text-slate-400">Comm + Bonus + Exp</p>
                      <p className="text-blue-300 font-bold text-sm">
                        ₹{(
                          (rider.commissionEarned || 0) +
                          (rider.urgentBonuses || 0) +
                          (rider.approvedExpenses || 0)
                        ).toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950/60">
                      <p className="text-slate-400">Net Payable</p>
                      <p className="text-violet-300 font-black text-base">
                        ₹{(rider.netPayable ?? 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {rider.codPending > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        settleAllRider(rider.deliveryBoyId, rider.name)
                      }
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Settle All COD (₹{rider.codPending.toLocaleString()})
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hub Counter Cash Vault & Petty-Cash Drawer */}
        {isAdmin && (
          <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FiDollarSign className="text-cyan-400" /> Hub Counter Cash Vault &amp; Safe-Drop Drawer
                </h3>
                <p className="text-xs text-slate-400">
                  Manual counter float, bank deposits &amp; petty cash outgoings (Settled Rider COD Total: ₹
                  {(vault.totalCodSettled || 0).toLocaleString()})
                </p>
              </div>
              <span className="px-4 py-2 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-sm font-black">
                Drawer Balance: ₹{(vault.drawerBalance || 0).toLocaleString()}
              </span>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await API.post("/delivery/vault", {
                    ...vaultForm,
                    amount: Number(vaultForm.amount),
                  });
                  setVaultForm({ type: "Opening Float", amount: "", reference: "", note: "" });
                  loadData();
                } catch (err) {
                  Swal.fire({
                    icon: "error",
                    title: "Vault Error",
                    text: err.response?.data?.message || "Could not record vault entry.",
                    background: "#0f172a",
                    color: "#fff",
                  });
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs"
            >
              <select
                value={vaultForm.type}
                onChange={(e) => setVaultForm({ ...vaultForm, type: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              >
                <option value="Opening Float">Opening Float (+)</option>
                <option value="COD Deposit In">COD Deposit In (+)</option>
                <option value="Bank Deposit">Bank Deposit (-)</option>
                <option value="Rider Change Issue">Rider Change Issue (-)</option>
                <option value="Petty Cash Out">Petty Cash Out (-)</option>
              </select>
              <input
                type="number"
                required
                min="1"
                placeholder="Amount ₹"
                value={vaultForm.amount}
                onChange={(e) => setVaultForm({ ...vaultForm, amount: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="Ref / Bank Slip #"
                value={vaultForm.reference}
                onChange={(e) => setVaultForm({ ...vaultForm, reference: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <input
                type="text"
                placeholder="Note"
                value={vaultForm.note}
                onChange={(e) => setVaultForm({ ...vaultForm, note: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase cursor-pointer"
              >
                Log Vault
              </button>
            </form>

            {vault.entries?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                {vault.entries.slice(0, 6).map((ent) => (
                  <div
                    key={ent._id}
                    className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-white">{ent.type}</p>
                      <p className="text-[11px] text-slate-400">
                        {ent.reference ? `#${ent.reference} • ` : ""}
                        {ent.note || ent.recordedBy}
                      </p>
                    </div>
                    <span
                      className={`font-black ${
                        ent.type === "Opening Float" || ent.type === "COD Deposit In"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {ent.type === "Opening Float" || ent.type === "COD Deposit In" ? "+" : "-"}₹
                      {(ent.amount || 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Rider Incentives, Bonuses & Adjustments Breakdown */}
        {!isAdmin && (
          <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FiDollarSign className="text-violet-400" />
                  Bonuses, Incentives &amp; Ledger Adjustments
                </h3>
                <p className="text-xs text-slate-400">
                  Admin-posted bonuses, festival incentives, and SLA/damage deductions
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                  +₹{Number(adjustments.bonusTotal || 0).toLocaleString()} Bonus
                </span>
                <span className="px-3 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
                  -₹{Number(adjustments.deductionTotal || 0).toLocaleString()} Deductions
                </span>
                <span className="px-3 py-1 rounded-xl bg-violet-500/20 border border-violet-500/30 text-violet-200 font-black">
                  Net: ₹{Number(adjustments.netAdjustment || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {adjustments.items?.length === 0 ? (
              <p className="text-xs text-slate-500">
                No bonus or adjustment entries posted on your ledger yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
                {adjustments.items.map((adj) => {
                  const isDeduction =
                    adj.type === "SLA Penalty" || adj.type === "Damage Recovery";
                  return (
                    <div
                      key={adj._id}
                      className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white">
                          {adj.type}{" "}
                          <span className="font-mono text-[10px] text-slate-400">
                            • {adj.adjustmentCode}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {adj.reason}
                          {adj.linkedOrderId ? ` (${adj.linkedOrderId})` : ""}
                        </p>
                      </div>
                      <span
                        className={`font-black shrink-0 ${
                          isDeduction ? "text-rose-400" : "text-emerald-400"
                        }`}
                      >
                        {isDeduction ? "-" : "+"}₹{Number(adj.amount || 0).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Rider Expense Claims & Shift Attendance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FiPlusCircle className="text-emerald-400" />
              {isAdmin ? "Rider Expense & Fuel Claims" : "Submit Expense / Fuel Claim"}
            </h3>

            {!isAdmin && (
              <form onSubmit={submitClaim} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <select
                  value={claimForm.category}
                  onChange={(e) => setClaimForm({ ...claimForm, category: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                >
                  <option value="Fuel">Fuel</option>
                  <option value="Cold-Pack">Cold-Pack</option>
                  <option value="Toll">Toll</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="₹ Amount"
                  value={claimForm.amount}
                  onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
                <input
                  type="text"
                  placeholder="Note"
                  value={claimForm.description}
                  onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Submit
                </button>
              </form>
            )}

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {claims.length === 0 ? (
                <p className="text-xs text-slate-400">No expense claims submitted yet.</p>
              ) : (
                claims.map((c) => (
                  <div
                    key={c._id}
                    className="p-3 rounded-2xl bg-slate-950/60 border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">
                        {c.category} — ₹{c.amount}
                      </span>
                      {isAdmin && c.rider?.name && (
                        <span className="text-violet-300"> ({c.rider.name})</span>
                      )}
                      {c.description && <p className="text-slate-400">{c.description}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          c.status === "Approved"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : c.status === "Rejected"
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {c.status}
                      </span>
                      {isAdmin && c.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => reviewClaim(c._id, "Approved")}
                            className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 cursor-pointer"
                          >
                            <FiCheckCircle size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewClaim(c._id, "Rejected")}
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                          >
                            <FiXCircle size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FiClock className="text-indigo-400" />{" "}
              {isAdmin ? "Shift Attendance Logs" : "My Worked Shift Duty Hours"}
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {shifts.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Shift logs record automatically whenever a rider clocks in or toggles Online/Offline.
                </p>
              ) : (
                shifts.slice(0, 15).map((s) => (
                  <div
                    key={s._id}
                    className="p-3 rounded-2xl bg-slate-950/60 border border-white/5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{s.rider?.name || "Rider"}</p>
                      <p className="text-slate-400">
                        In: {new Date(s.startedAt).toLocaleString()}
                      </p>
                      {s.clockInGeo?.lat != null && (
                        <p className="text-[10px] text-emerald-300 font-mono mt-0.5">
                          Geo Clock-In Verified
                        </p>
                      )}
                      {s.preShiftChecklist?.completedAt && (
                        <p className="text-[10px] text-cyan-300 font-bold mt-0.5">
                          Kit OK • {s.preShiftChecklist.icePacksCount || 0} Ice Packs •{" "}
                          {s.preShiftChecklist.odometerStartKm || 0} km
                        </p>
                      )}
                    </div>
                    <span className="font-mono font-bold text-indigo-300">
                      {s.endedAt ? `${s.durationMinutes} min` : "Active Shift"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Rider COD Cash Deposit Handover Requests */}
        <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-white">
                {isAdmin ? "Pending & Verified Rider COD Cash Handovers" : "Submit COD Cash Handover Deposit"}
              </h3>
              <p className="text-xs text-slate-400">
                Log cash counter deposits or UPI hub transfers for instant reconciliation ({codDeposits.length}).
              </p>
            </div>
          </div>
          {!isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await API.post("/delivery/cod-deposits", {
                    ...depositForm,
                    amount: Number(depositForm.amount) || 0,
                  });
                  setDepositForm({ amount: "", method: "Hub Cash Counter", reference: "" });
                  loadData();
                  Swal.fire({
                    icon: "success",
                    title: "COD Deposit Logged",
                    timer: 1300,
                    showConfirmButton: false,
                    background: "#0f172a",
                    color: "#fff",
                  });
                } catch (err) {
                  Swal.fire({
                    icon: "error",
                    title: "Failed",
                    text: err.response?.data?.message || "Could not submit deposit",
                    background: "#0f172a",
                    color: "#fff",
                  });
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
            >
              <input
                type="number"
                min="1"
                required
                placeholder="₹ Deposit Amount"
                value={depositForm.amount}
                onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <select
                value={depositForm.method}
                onChange={(e) => setDepositForm({ ...depositForm, method: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              >
                <option value="Hub Cash Counter">Hub Cash Counter</option>
                <option value="UPI Bank Deposit">UPI Bank Deposit</option>
              </select>
              <input
                type="text"
                placeholder="Receipt / UTR Ref (optional)"
                value={depositForm.reference}
                onChange={(e) => setDepositForm({ ...depositForm, reference: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold cursor-pointer"
              >
                Submit Handover
              </button>
            </form>
          )}
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {codDeposits.length === 0 ? (
              <p className="text-xs text-slate-500">No COD deposit handover entries yet.</p>
            ) : (
              codDeposits.map((d) => (
                <div
                  key={d._id}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-violet-300 mr-2">{d.depositCode}</span>
                    <strong className="text-white">₹{Number(d.amount || 0).toLocaleString()}</strong> • {d.method}{" "}
                    {isAdmin ? `(${d.riderName})` : ""} {d.reference ? `• Ref: ${d.reference}` : ""}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        d.status === "Verified"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {d.status}
                    </span>
                    {isAdmin && d.status === "Pending" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await API.put(`/delivery/cod-deposits/${d._id}/verify`);
                          loadData();
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Verify Deposit
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Emergency Field Float & Advance Recovery Ledger */}
        <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-white">
                Field Emergency Float &amp; Advance Ledger
              </h3>
              <p className="text-xs text-slate-400">
                Request instant petty field cash advance for emergency fuel, tolls, or change float ({floatRequests.length}).
              </p>
            </div>
          </div>

          {!isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await API.post("/delivery/float-requests", floatForm);
                  setFloatForm({ amount: "", purpose: "Emergency Fuel", notes: "" });
                  loadData();
                } catch (err) {
                  console.error(err);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                type="number"
                min="1"
                required
                value={floatForm.amount}
                onChange={(e) => setFloatForm({ ...floatForm, amount: e.target.value })}
                placeholder="Advance Amount (₹)"
                className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <select
                value={floatForm.purpose}
                onChange={(e) => setFloatForm({ ...floatForm, purpose: e.target.value })}
                className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                {["Emergency Fuel", "Change Cash Float", "Toll / Parking", "Tyre Puncture"].map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  )
                )}
              </select>
              <input
                value={floatForm.notes}
                onChange={(e) => setFloatForm({ ...floatForm, notes: e.target.value })}
                placeholder="Note (Optional)"
                className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase cursor-pointer"
              >
                Request Float
              </button>
            </form>
          )}

          <div className="space-y-2">
            {floatRequests.length === 0 ? (
              <p className="text-xs text-slate-500">No field advance float requests logged.</p>
            ) : (
              floatRequests.map((f) => (
                <div
                  key={f._id}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <strong className="text-white">₹{Number(f.amount || 0).toLocaleString()}</strong> &bull;{" "}
                    {f.purpose} {isAdmin && f.rider?.name ? `(${f.rider.name})` : ""}{" "}
                    {f.notes ? `• ${f.notes}` : ""}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        f.status === "Recovered"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : f.status === "Approved"
                          ? "bg-cyan-500/20 text-cyan-300"
                          : f.status === "Rejected"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {f.status}
                    </span>
                    {isAdmin && (f.status === "Pending" || f.status === "Approved") && (
                      <>
                        {f.status === "Pending" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await API.put(`/delivery/float-requests/${f._id}/resolve`, {
                                status: "Approved",
                              });
                              loadData();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await API.put(`/delivery/float-requests/${f._id}/resolve`, {
                              status: "Recovered",
                            });
                            loadData();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Mark Recovered
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-slate-900/50 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
          <div className="p-5 sm:p-6 border-b border-white/10">
            <h3 className="text-lg font-bold text-white">Delivery Ledger</h3>
          </div>

          {/* Mobile Ledger Cards */}
          <div className="md:hidden p-4 space-y-3">
            {loading ? (
              <PageSkeleton cards={0} rows={4} />
            ) : records.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No completed delivery records yet.
              </p>
            ) : (
              records.map((rec) => {
                const isCod = (rec.paymentMethod || "").toUpperCase() === "COD";
                return (
                  <div
                    key={rec._id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-violet-300">
                          {rec.order?.orderId || "N/A"}
                        </p>
                        {isAdmin && (
                          <p className="font-bold text-white mt-0.5">
                            {rec.deliveryBoy?.name || "Unknown"}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          {rec.paymentMethod} • {new Date(rec.date || rec.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-black text-white">
                          ₹{(Number(rec.amount) || 0).toLocaleString()}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            rec.settled || !isCod
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {rec.settled || !isCod ? "Settled" : "Cash Pending"}
                        </span>
                      </div>
                    </div>
                    {isAdmin && isCod && !rec.settled && (
                      <button
                        type="button"
                        onClick={() => settleOne(rec)}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                      >
                        Mark Settled
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left min-w-[720px]">
              <thead>
                <tr className="bg-white/5 text-slate-400 text-[10px] uppercase tracking-widest font-black">
                  <th className="px-6 py-4">Order ID</th>
                  {isAdmin && <th className="px-6 py-4">Rider</th>}
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Amount</th>
                  {isAdmin && <th className="px-6 py-4 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 7 : 5}
                      className="px-6 py-10 text-center text-slate-400"
                    >
                      Loading ledger...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 7 : 5}
                      className="px-6 py-10 text-center text-slate-400"
                    >
                      No completed delivery records yet.
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => {
                    const isCod =
                      (rec.paymentMethod || "").toUpperCase() === "COD";
                    return (
                      <tr key={rec._id} className="hover:bg-white/[0.02]">
                        <td className="px-6 py-4 font-mono font-bold text-violet-300">
                          {rec.order?.orderId || "N/A"}
                        </td>
                        {isAdmin && (
                          <td className="px-6 py-4 font-medium text-white">
                            {rec.deliveryBoy?.name || "Unknown"}
                          </td>
                        )}
                        <td className="px-6 py-4">{rec.paymentMethod}</td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {new Date(rec.date || rec.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          {rec.settled || !isCod ? (
                            <div>
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-black uppercase">
                                <FiCheckCircle size={12} /> Settled
                              </span>
                              {rec.settlementRef && (
                                <p className="text-[10px] font-mono text-emerald-400 mt-1">
                                  {rec.settlementRef}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-black uppercase">
                              <FiClock size={12} /> Cash Pending
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-white">
                          ₹{(Number(rec.amount) || 0).toLocaleString()}
                        </td>
                        {isAdmin && (
                          <td className="px-6 py-4 text-center">
                            {isCod && !rec.settled ? (
                              <button
                                type="button"
                                onClick={() => settleOne(rec)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                              >
                                Mark Settled
                              </button>
                            ) : isCod && rec.settled ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setVoucher({
                                    settlementRef: rec.settlementRef || "STL-RECORD",
                                    riderName: rec.deliveryBoy?.name || "Rider",
                                    orderIds: [rec.order?.orderId || "N/A"],
                                    amount: Number(rec.amount) || 0,
                                    note: rec.settlementNote || "Deposited at Hub Desk",
                                    settledAt: rec.settledAt || rec.updatedAt || rec.createdAt,
                                  })
                                }
                                title="Print Deposit Voucher"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer"
                              >
                                <FiPrinter size={12} /> Voucher
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {voucher && (
        <div
          className="fixed inset-0 z-[270] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setVoucher(null)}
        >
          <div
            className="w-full max-w-md bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="print:hidden px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider">
                COD Deposit Receipt
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  <FiPrinter size={13} /> Print Voucher
                </button>
                <button
                  type="button"
                  onClick={() => setVoucher(null)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  <FiX size={15} />
                </button>
              </div>
            </div>
            <div id="printable-payout-voucher" className="p-6 space-y-4 text-sm">
              <div className="border-b-2 border-slate-900 pb-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-500">
                    HUBCENTER TREASURY VOUCHER
                  </p>
                  <h3 className="text-lg font-black font-mono text-slate-950">
                    {voucher.settlementRef}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  VERIFIED SETTLED
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Delivery Partner</p>
                  <p className="font-bold text-slate-900">{voucher.riderName}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Timestamp</p>
                  <p className="text-slate-700">
                    {new Date(voucher.settledAt).toLocaleString()}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Orders / Scope</p>
                  <p className="font-mono font-bold text-slate-900">
                    {voucher.orderIds.join(", ")}
                  </p>
                </div>
                <div className="col-span-2 bg-slate-100 p-3 rounded-xl">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Handover Note</p>
                  <p className="text-slate-800">{voucher.note}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-300 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Amount Deposited</span>
                <span className="text-2xl font-black text-slate-950">
                  ₹{voucher.amount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SettlementsPage;
