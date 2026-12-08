import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiBriefcase, FiDollarSign, FiPlus, FiTrash2 } from "react-icons/fi";

function B2BAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({
    clinicName: "",
    contact: "",
    email: "",
    gstNumber: "",
    address: "",
    city: "",
    zipCode: "",
    creditLimit: 50000,
  });

  const loadAccounts = useCallback(async () => {
    try {
      const { data } = await API.get("/b2b");
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch B2B accounts:", err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    API.get("/b2b")
      .then(({ data }) => {
        if (active) setAccounts(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const createHandler = async (e) => {
    e.preventDefault();
    try {
      await API.post("/b2b", {
        ...form,
        creditLimit: Number(form.creditLimit) || 50000,
      });
      setForm({
        clinicName: "",
        contact: "",
        email: "",
        gstNumber: "",
        address: "",
        city: "",
        zipCode: "",
        creditLimit: 50000,
      });
      loadAccounts();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Could not create clinic account.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const recordPayment = async (acc) => {
    const res = await Swal.fire({
      title: `Receive Credit Payment — ${acc.clinicName}`,
      input: "number",
      inputValue: acc.currentBalance || 0,
      inputLabel: `Current Outstanding: ₹${(acc.currentBalance || 0).toLocaleString()}`,
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      background: "#0f172a",
      color: "#fff",
    });
    if (!res.isConfirmed || !res.value) return;

    try {
      await API.post(`/b2b/${acc._id}/payment`, { amount: Number(res.value) });
      loadAccounts();
      Swal.fire({
        icon: "success",
        title: "Payment Recorded",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Payment recording failed.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div className="border-b border-white/10 pb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiBriefcase className="text-cyan-400" /> B2B Clinic &amp; Hospital Credit Accounts
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Manage partner clinics, Net-30 credit limits, GST numbers, and lump-sum invoice payments
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-black uppercase">
            {accounts.length} Partner Clinics
          </span>
        </div>

        <form
          onSubmit={createHandler}
          className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 space-y-4 text-sm"
        >
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FiPlus className="text-emerald-400" /> Add Partner Hospital / Clinic
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Clinic / Hospital Name *"
              value={form.clinicName}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              required
              placeholder="Contact Phone *"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              placeholder="GSTIN (Optional)"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono uppercase"
            />
            <input
              type="number"
              min="0"
              placeholder="Credit Limit (₹)"
              value={form.creditLimit}
              onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              placeholder="Address"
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
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black uppercase cursor-pointer"
          >
            Create B2B Account
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map((acc) => (
            <div
              key={acc._id}
              className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-lg font-black text-white">{acc.clinicName}</h4>
                  <p className="text-xs text-slate-400">
                    {acc.contact} {acc.gstNumber ? `• GST: ${acc.gstNumber}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await API.delete(`/b2b/${acc._id}`);
                    loadAccounts();
                  }}
                  className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10">
                <div>
                  <p className="text-slate-500 uppercase font-bold text-[10px]">Outstanding Due</p>
                  <p className="text-xl font-black text-amber-400">
                    ₹{(acc.currentBalance || 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase font-bold text-[10px]">Credit Limit</p>
                  <p className="text-base font-bold text-slate-200">
                    ₹{(acc.creditLimit || 0).toLocaleString()}
                  </p>
                </div>
              </div>
              {acc.currentBalance > 0 && (
                <button
                  type="button"
                  onClick={() => recordPayment(acc)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FiDollarSign size={14} /> Record Settlement Payment
                </button>
              )}

              <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Contract Formulary ({acc.contractRates?.length || 0})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const { value } = await Swal.fire({
                        title: `Add Contract Rate — ${acc.clinicName}`,
                        html:
                          '<input id="rate-sku" class="swal2-input" placeholder="SKU (e.g. MED-01)">' +
                          '<input id="rate-med" class="swal2-input" placeholder="Medicine Name">' +
                          '<input id="rate-price" type="number" class="swal2-input" placeholder="Agreed Unit Price ₹">',
                        showCancelButton: true,
                        background: "#0f172a",
                        color: "#fff",
                        preConfirm: () => ({
                          sku: document.getElementById("rate-sku").value,
                          medicineName: document.getElementById("rate-med").value,
                          agreedUnitPrice: Number(document.getElementById("rate-price").value) || 0,
                        }),
                      });
                      if (!value?.sku || !value?.medicineName) return;
                      await API.post(`/b2b/${acc._id}/rates`, value);
                      loadAccounts();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 text-[10px] font-bold cursor-pointer"
                  >
                    + Add Rate
                  </button>
                </div>
                {(acc.contractRates || []).slice(0, 3).map((r) => (
                  <div
                    key={r.sku}
                    className="flex items-center justify-between text-[11px] bg-slate-950/60 px-2.5 py-1.5 rounded-lg"
                  >
                    <span className="text-slate-300">
                      <strong className="font-mono text-cyan-300">{r.sku}</strong> • {r.medicineName}
                    </span>
                    <span className="font-bold text-emerald-300">₹{r.agreedUnitPrice}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default B2BAccountsPage;
