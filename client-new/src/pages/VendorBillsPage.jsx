import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiFileText, FiPlus, FiTrash2 } from "react-icons/fi";

function VendorBillsPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    invoiceNo: "",
    supplierName: "",
    gstin: "",
    poNumber: "",
    dueDate: "",
    baseAmount: "",
    gstAmount: "",
  });

  const loadBills = useCallback(() => {
    API.get("/vendor-bills")
      .then(({ data }) => setBills(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Vendor bills error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/vendor-bills", form);
      setForm({
        invoiceNo: "",
        supplierName: "",
        gstin: "",
        poNumber: "",
        dueDate: "",
        baseAmount: "",
        gstAmount: "",
      });
      loadBills();
      Swal.fire({
        icon: "success",
        title: "Vendor Bill Recorded",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not record invoice",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const markPaid = async (bill) => {
    const { value: utrRef } = await Swal.fire({
      title: `Pay Vendor Invoice ${bill.invoiceNo}`,
      input: "text",
      inputLabel: "NEFT / RTGS / UPI UTR Reference",
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
    });
    if (utrRef === undefined) return;
    try {
      await API.put(`/vendor-bills/${bill._id}/pay`, {
        paymentStatus: "Paid",
        utrRef,
        itcMatched: true,
      });
      loadBills();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/vendor-bills/${id}`);
      loadBills();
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
            <FiFileText className="text-emerald-400" /> Vendor Invoices &amp; GST ITC Ledger
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Reconcile wholesale medicine invoices, GST input-tax credit flags, due dates, and bank UTR settlements.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.invoiceNo}
            onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })}
            placeholder="Invoice No. (e.g. SUP-8821)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.supplierName}
            onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
            placeholder="Distributor / Supplier Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.gstin}
            onChange={(e) => setForm({ ...form, gstin: e.target.value })}
            placeholder="Supplier GSTIN (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.poNumber}
            onChange={(e) => setForm({ ...form, poNumber: e.target.value })}
            placeholder="PO Reference"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.baseAmount}
            onChange={(e) => setForm({ ...form, baseAmount: e.target.value })}
            placeholder="Taxable Amount (₹)"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.gstAmount}
            onChange={(e) => setForm({ ...form, gstAmount: e.target.value })}
            placeholder="GST Amount (₹)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Payment Due Date
            </label>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
          >
            <FiPlus /> Add Invoice
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : bills.length === 0 ? (
          <EmptyState
            title="No Vendor Bills Recorded"
            description="Add distributor invoices above to monitor GST ITC and payment deadlines."
          />
        ) : (
          <div className="space-y-3">
            {bills.map((b) => (
              <div
                key={b._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-emerald-300">
                      {b.invoiceNo}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        b.paymentStatus === "Paid"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {b.paymentStatus}
                    </span>
                    {b.itcMatched && (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[10px] font-bold">
                        GST ITC OK
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    {b.supplierName} — ₹{Number(b.totalAmount || 0).toLocaleString()}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Taxable: ₹{b.baseAmount} + GST: ₹{b.gstAmount} &bull; Due:{" "}
                    {new Date(b.dueDate).toLocaleDateString()}
                    {b.utrRef ? ` • UTR: ${b.utrRef}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {b.paymentStatus !== "Paid" && (
                    <button
                      type="button"
                      onClick={() => markPaid(b)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-xs font-bold text-emerald-300 cursor-pointer"
                    >
                      <FiCheckCircle size={13} /> Mark Paid
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete vendor invoice"
                    onClick={() => remove(b._id)}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default VendorBillsPage;
