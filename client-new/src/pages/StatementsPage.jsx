import React, { useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiFileText, FiPrinter, FiSearch } from "react-icons/fi";

function StatementsPage() {
  const [phone, setPhone] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(false);
  const [statement, setStatement] = useState(null);

  const handleFetch = async (e) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    try {
      const { data } = await API.get("/orders/patient-statement", {
        params: { phone: phone.trim(), month },
      });
      setStatement(data);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Lookup Failed",
        text: err.response?.data?.message || "Could not generate statement",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiFileText className="text-amber-400" /> Monthly Consolidated GST &amp; TPA Statement
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Aggregate monthly orders, tax breakdowns, and cold-chain compliance receipts per patient or clinic phone for insurance claims.
            </p>
          </div>
          {statement && statement.orders?.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer print:hidden"
            >
              <FiPrinter /> Print Statement
            </button>
          )}
        </div>

        <form
          onSubmit={handleFetch}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden"
        >
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Patient / Clinic Phone Number"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            <FiSearch /> {loading ? "Loading..." : "Generate Statement"}
          </button>
        </form>

        {statement && (
          <div
            id="printable-monthly-statement"
            className="bg-slate-900/70 border border-white/10 rounded-3xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  HubCenter Consolidated Pharmacy Tax Statement
                </p>
                <h2 className="text-xl font-black text-white mt-1">
                  {statement.customerName || "Patient / Clinic Account"} ({statement.query.phone})
                </h2>
                <p className="text-xs text-slate-400">Billing Period: {statement.query.month}</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-right">
                <div className="p-3 rounded-2xl bg-white/5">
                  <p className="text-[10px] text-slate-400 uppercase">Orders</p>
                  <p className="text-lg font-black text-white">{statement.totals.orderCount}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5">
                  <p className="text-[10px] text-slate-400 uppercase">Subtotal</p>
                  <p className="text-lg font-black text-slate-200">₹{statement.totals.subtotal.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5">
                  <p className="text-[10px] text-slate-400 uppercase">GST Tax</p>
                  <p className="text-lg font-black text-amber-300">₹{statement.totals.gstAmount.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5">
                  <p className="text-[10px] text-slate-400 uppercase">Net Billed</p>
                  <p className="text-lg font-black text-emerald-300">₹{statement.totals.netTotal.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {statement.orders.length === 0 ? (
              <EmptyState
                title="No Matching Orders Found"
                description="No non-cancelled orders matched that phone number in the selected month."
              />
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {statement.orders.map((o) => (
                    <div
                      key={o.orderId}
                      className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-black text-white">{o.orderId}</span>
                        <span className="font-bold text-emerald-300">
                          ₹{Number(o.totalAmount || 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                        <span>{new Date(o.createdAt).toLocaleDateString()}</span>
                        <span>
                          {o.paymentMethod} ({o.paymentStatus})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5">
                        <span className="text-cyan-300">
                          {o.requiresColdChain ? "2–8°C" : "Ambient"}{" "}
                          {o.sealNumber ? `• Seal ${o.sealNumber}` : ""}
                        </span>
                        <span className="text-slate-300">
                          GST: ₹{Number(o.gstAmount || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 uppercase">
                        <th className="py-2.5 pr-4">Order ID</th>
                        <th className="py-2.5 pr-4">Date</th>
                        <th className="py-2.5 pr-4">Payment</th>
                        <th className="py-2.5 pr-4">Cold-Chain / Seal</th>
                        <th className="py-2.5 text-right">GST</th>
                        <th className="py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {statement.orders.map((o) => (
                        <tr key={o.orderId}>
                          <td className="py-3 pr-4 font-mono font-bold text-white">{o.orderId}</td>
                          <td className="py-3 pr-4 text-slate-300">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 pr-4 text-slate-300">
                            {o.paymentMethod} ({o.paymentStatus})
                          </td>
                          <td className="py-3 pr-4 text-cyan-300">
                            {o.requiresColdChain ? "2–8°C" : "Ambient"}{" "}
                            {o.sealNumber ? `• Seal ${o.sealNumber}` : ""}
                          </td>
                          <td className="py-3 text-right text-slate-300">
                            ₹{Number(o.gstAmount || 0).toFixed(2)}
                          </td>
                          <td className="py-3 text-right font-bold text-white">
                            ₹{Number(o.totalAmount || 0).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatementsPage;
