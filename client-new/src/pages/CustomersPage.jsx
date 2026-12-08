import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCreditCard, FiMapPin, FiPhone, FiPlusCircle, FiSearch, FiUsers } from "react-icons/fi";

function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [safetyMap, setSafetyMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const loadCustomers = useCallback(() => {
    Promise.all([
      API.get("/orders/customers"),
      API.get("/safety-notes").catch(() => ({ data: [] })),
    ])
      .then(([cRes, sRes]) => {
        setCustomers(Array.isArray(cRes.data) ? cRes.data : []);
        const map = {};
        if (Array.isArray(sRes.data)) {
          for (const n of sRes.data) map[n.contact] = n;
        }
        setSafetyMap(map);
      })
      .catch((err) => console.error("Customers fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const adjustWalletHandler = async (c) => {
    const { value } = await Swal.fire({
      title: `Store Wallet — ${c.customerName}`,
      text: `Current Balance: ₹${(c.walletBalance || 0).toLocaleString()}`,
      html:
        '<select id="wal-type" class="swal2-select"><option value="Credit">Add Credit (+)</option><option value="Debit">Deduct (-)</option></select>' +
        '<input id="wal-amt" type="number" class="swal2-input" placeholder="Amount ₹">' +
        '<input id="wal-reason" class="swal2-input" placeholder="Reason (e.g. Loyalty Bonus)">',
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
      preConfirm: () => ({
        type: document.getElementById("wal-type").value,
        amount: Number(document.getElementById("wal-amt").value) || 0,
        reason: document.getElementById("wal-reason").value || "Admin Adjustment",
      }),
    });
    if (!value?.amount || value.amount <= 0) return;
    try {
      await API.post("/wallets/adjust", {
        contact: c.contact,
        customerName: c.customerName,
        ...value,
      });
      loadCustomers();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Wallet Error",
        text: err.response?.data?.message || "Failed to adjust wallet.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.customerName?.toLowerCase().includes(q) ||
        c.contact?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.zipCode?.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiUsers className="text-indigo-400" /> Customer CRM Directory
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Repeat customers aggregated from order history — click Repeat Order to pre-fill dispatch
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-black uppercase">
            {customers.length} Unique Customers
          </span>
        </div>

        <div className="relative max-w-md">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, city or PIN..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900 border border-white/10 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        {loading ? (
          <PageSkeleton cards={3} rows={2} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiUsers}
            title="No Matching Customers"
            description="Try searching with another phone number, city, or customer name."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((c) => (
              <div
                key={c.key}
                className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-white">{c.customerName}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <FiPhone size={11} /> {c.contact || "No phone"}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] font-black uppercase">
                      {c.orderCount} Orders
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 flex items-start gap-1.5 pt-1">
                    <FiMapPin size={12} className="mt-0.5 shrink-0 text-violet-400" />
                    <span>
                      {c.address}, {c.city} {c.zipCode}
                    </span>
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase text-slate-500 font-bold">Total Spend</p>
                    <p className="text-sm font-black text-white">₹{c.totalSpent.toLocaleString()}</p>
                    <p className="text-[10px] text-emerald-400 font-bold mt-0.5">
                      Wallet: ₹{(c.walletBalance || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {c.contact && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            const key = c.contact.replace(/\D/g, "").slice(-10);
                            const existing = safetyMap[key] || {};
                            const { value } = await Swal.fire({
                              title: `Allergy & Drug Safety — ${c.customerName}`,
                              html:
                                `<input id="saf-allergy" class="swal2-input" placeholder="Allergies (comma-separated)" value="${(existing.knownAllergies || []).join(", ")}">` +
                                `<input id="saf-cond" class="swal2-input" placeholder="Chronic Conditions" value="${(existing.chronicConditions || []).join(", ")}">` +
                                `<input id="saf-warn" class="swal2-input" placeholder="Interaction Warning" value="${existing.interactionWarning || ""}">`,
                              showCancelButton: true,
                              background: "#0f172a",
                              color: "#fff",
                              preConfirm: () => ({
                                contact: c.contact,
                                patientName: c.customerName,
                                knownAllergies: document.getElementById("saf-allergy").value,
                                chronicConditions: document.getElementById("saf-cond").value,
                                interactionWarning: document.getElementById("saf-warn").value,
                              }),
                            });
                            if (!value) return;
                            await API.post("/safety-notes", value);
                            loadCustomers();
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                            safetyMap[c.contact.replace(/\D/g, "").slice(-10)]?.knownAllergies?.length
                              ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                              : "bg-slate-800 border-white/10 text-slate-300"
                          }`}
                        >
                          Safety
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustWalletHandler(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold cursor-pointer"
                        >
                          <FiCreditCard size={12} /> Wallet
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate("/admin/create", {
                          state: {
                            prefillCustomer: {
                              customerName: c.customerName,
                              contact: c.contact,
                              address: c.address,
                              city: c.city,
                              zipCode: c.zipCode,
                              location: c.location,
                            },
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <FiPlusCircle size={13} /> Repeat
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

export default CustomersPage;
