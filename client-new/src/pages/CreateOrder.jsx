import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import { downloadSampleOrdersCsv, parseOrdersCsv } from "../utils/csv";
import { compressImageFile } from "../utils/imageCompress";
import Swal from "sweetalert2";
import {
  User,
  Phone,
  MapPin,
  Building,
  Hash,
  CreditCard,
  Send,
  ShoppingBag,
  Map,
  ChevronRight,
  CheckCircle,
  Sparkles,
  Upload,
  Download,
  Plus,
  Trash2,
} from "lucide-react";

const INITIAL_FORM = {
  orderId: "",
  verificationCode: "",
  customerName: "",
  contact: "",
  address: "",
  city: "",
  zipCode: "",
  location: "",
  totalAmount: "",
  paymentMethod: "COD",
};

function CreateOrder() {
  const routerLocation = useLocation();
  const prefill = routerLocation.state?.prefillCustomer;
  const clone = routerLocation.state?.cloneOrder;
  const seed = clone || prefill;

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(seed
      ? {
          customerName: seed.customerName || "",
          contact: seed.contact || "",
          address: seed.address || "",
          city: seed.city || "",
          zipCode: seed.zipCode || "",
          location: seed.location || "",
          totalAmount: clone?.totalAmount ?? "",
          paymentMethod: clone?.paymentMethod || "COD",
        }
      : {}),
  }));
  const [priority, setPriority] = useState(clone?.priority || "Normal");
  const [clinicalUrgency, setClinicalUrgency] = useState(clone?.clinicalUrgency || "Routine");
  const [urgencyNotes, setUrgencyNotes] = useState(clone?.urgencyNotes || "");
  const [requiresColdChain, setRequiresColdChain] = useState(Boolean(clone?.requiresColdChain));
  const [dispatchTempC, setDispatchTempC] = useState("");
  const [requiresPrescription, setRequiresPrescription] = useState(Boolean(clone?.requiresPrescription));
  const [items, setItems] = useState(() =>
    Array.isArray(clone?.items) ? clone.items.map((it) => ({ ...it })) : []
  );
  const [prescriptionRef, setPrescriptionRef] = useState(clone?.prescriptionRef || "");
  const [promisedBy, setPromisedBy] = useState("");
  const [zoneLookup, setZoneLookup] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchCode, setBranchCode] = useState(clone?.branchCode || "MAIN");
  const [scheduledFor, setScheduledFor] = useState("");
  const [clinicAccount, setClinicAccount] = useState("");
  const [deliverySlot, setDeliverySlot] = useState(clone?.deliverySlot || "Anytime");
  const [rxImageUrl, setRxImageUrl] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [applyWallet, setApplyWallet] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [gstPercent, setGstPercent] = useState(0);
  const [showMedicalExtras, setShowMedicalExtras] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    Promise.all([
      API.get("/orders/customers"),
      API.get("/inventory"),
      API.get("/settings"),
      API.get("/b2b").catch(() => ({ data: [] })),
      API.get("/branches").catch(() => ({ data: [] })),
    ])
      .then(([custRes, invRes, setRes, b2bRes, branchRes]) => {
        setCustomers(Array.isArray(custRes.data) ? custRes.data : []);
        setCatalog(Array.isArray(invRes.data) ? invRes.data : []);
        setGstPercent(Number(setRes.data?.gstPercent) || 0);
        setClinics(Array.isArray(b2bRes.data) ? b2bRes.data : []);
        setBranches(Array.isArray(branchRes.data) ? branchRes.data : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cleanPhone = form.contact.replace(/\D/g, "").slice(-10);
    if (cleanPhone.length < 7) {
      return;
    }
    API.get(`/wallets/by-contact/${encodeURIComponent(cleanPhone)}`)
      .then(({ data }) => {
        setWalletBalance(Number(data?.balance) || 0);
      })
      .catch(() => setWalletBalance(0));
  }, [form.contact]);

  const applyCouponHandler = async () => {
    if (!couponCode.trim()) return;
    try {
      const subtotal = Number(form.totalAmount) || 0;
      const { data } = await API.post("/coupons/validate", {
        code: couponCode.trim(),
        orderAmount: subtotal,
      });
      setAppliedCoupon(data);
    } catch (err) {
      setAppliedCoupon(null);
      Swal.fire({
        icon: "error",
        title: "Invalid Coupon",
        text: err.response?.data?.message || "Could not apply coupon.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  useEffect(() => {
    const zip = form.zipCode.trim();
    if (zip.length < 4) {
      setZoneLookup(null);
      return;
    }
    const t = setTimeout(() => {
      API.get(`/zones/check/${encodeURIComponent(zip)}`)
        .then(({ data }) => setZoneLookup(data))
        .catch(() => setZoneLookup(null));
    }, 350);
    return () => clearTimeout(t);
  }, [form.zipCode]);

  const icons = {
    orderId: <Hash size={18} />,
    verificationCode: <Send size={18} />,
    customerName: <User size={18} />,
    contact: <Phone size={18} />,
    address: <MapPin size={18} />,
    city: <Building size={18} />,
    zipCode: <Map size={18} />,
    location: <MapPin size={18} />,
    totalAmount: <CreditCard size={18} />,
    paymentMethod: <ShoppingBag size={18} />,
  };

  const getInputProps = (key) => {
    if (key === "totalAmount") return { type: "number", min: "0", step: "any" };
    if (key === "contact") return { type: "tel" };
    return { type: "text" };
  };

  const autoGenerateIds = () => {
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setForm((prev) => ({
      ...prev,
      orderId: prev.orderId.trim() ? prev.orderId : `MED-${randSuffix}`,
      verificationCode: otp,
    }));
  };

  const addMedicineItem = () => {
    setItems((prev) => [...prev, { name: "", qty: 1, price: "" }]);
  };

  const updateMedicineItem = (idx, field, val) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const removeMedicineItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseOrdersCsv(text);
      if (parsed.length === 0) {
        Swal.fire({
          title: "Empty CSV",
          text: "No valid order rows were found in the uploaded CSV file.",
          icon: "warning",
          background: "#0f172a",
          color: "#fff",
        });
        return;
      }

      const { data } = await API.post("/orders/bulk", { orders: parsed });
      Swal.fire({
        title: "CSV Import Complete",
        html: `Created: <b>${data.createdCount}</b> • Skipped Duplicates: <b>${data.skippedCount}</b> • Errors: <b>${data.errors?.length || 0}</b>`,
        icon: "success",
        background: "#0f172a",
        color: "#fff",
        confirmButtonColor: "#2563eb",
      });
    } catch (err) {
      Swal.fire({
        title: "Import Failed",
        text: err.response?.data?.message || "Failed to import CSV orders.",
        icon: "error",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setImporting(false);
    }
  };

  const submitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const rawSubtotal = Number(form.totalAmount) || 0;
      const discount = appliedCoupon?.discountAmount || 0;
      const afterDiscount = Math.max(0, rawSubtotal - discount);
      const gstAmt = Math.round((afterDiscount * gstPercent) / 100);
      const beforeWallet = afterDiscount + gstAmt;
      const walletUsed = applyWallet && walletBalance > 0 ? Math.min(walletBalance, beforeWallet) : 0;
      const finalPayable = Math.max(0, beforeWallet - walletUsed);

      const { data: created } = await API.post("/orders", {
        ...form,
        subtotal: rawSubtotal,
        discountAmount: discount,
        walletUsed,
        gstAmount: gstAmt,
        couponCode: appliedCoupon?.code || "",
        totalAmount: finalPayable,
        deliverySlot,
        branchCode,
        ...(scheduledFor ? { scheduledFor } : {}),
        priority,
        clinicalUrgency,
        urgencyNotes: urgencyNotes.trim(),
        requiresColdChain,
        ...(dispatchTempC !== "" && !Number.isNaN(Number(dispatchTempC))
          ? { dispatchTempC: Number(dispatchTempC) }
          : {}),
        ...(form.paymentMethod === "B2B_CREDIT" && clinicAccount
          ? { clinicAccount }
          : {}),
        requiresPrescription,
        prescriptionRef: prescriptionRef.trim(),
        rxImageUrl,
        ...(promisedBy ? { promisedBy } : {}),
        items: items
          .filter((it) => it.name.trim())
          .map((it) => ({
            name: it.name.trim(),
            qty: Number(it.qty) || 1,
            price: Number(it.price) || 0,
          })),
      });

      Swal.fire({
        title: "Order Placed!",
        text:
          created?.stockWarnings?.length > 0
            ? `Order created! Low-stock notice: ${created.stockWarnings.join(", ")}`
            : "Your order has been created successfully.",
        icon: "success",
        background: "#0f172a",
        color: "#fff",
        iconColor: "#3b82f6",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-[2rem] border border-white/10",
        },
      });

      setForm(INITIAL_FORM);
      setPriority("Normal");
      setClinicalUrgency("Routine");
      setUrgencyNotes("");
      setDeliverySlot("Anytime");
      setBranchCode("MAIN");
      setScheduledFor("");
      setRequiresColdChain(false);
      setDispatchTempC("");
      setClinicAccount("");
      setRequiresPrescription(false);
      setPrescriptionRef("");
      setRxImageUrl("");
      setWalletBalance(0);
      setApplyWallet(false);
      setPromisedBy("");
      setZoneLookup(null);
      setAppliedCoupon(null);
      setCouponCode("");
      setItems([]);
    } catch (err) {
      Swal.fire({
        title: "Error!",
        text:
          err.response?.data?.message ||
          "Something went wrong while creating the order.",
        icon: "error",
        background: "#0f172a",
        color: "#fff",
        confirmButtonColor: "#ef4444",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] selection:bg-blue-500/30">
      <Navbar />

      <div className="flex items-center justify-center p-4 sm:p-6 md:p-10 relative">
        <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="w-full max-w-6xl bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[2rem] md:rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Side Info */}
            <div className="hidden lg:flex lg:col-span-4 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 p-12 flex-col justify-between text-white relative">
              <div className="relative z-10">
                <div className="h-14 w-14 bg-white/20 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md border border-white/20">
                  <ShoppingBag size={32} />
                </div>
                <h2 className="text-4xl font-bold leading-tight tracking-tight">
                  HubCenter <br /> Dispatch
                </h2>
                <p className="mt-6 text-blue-100/70 font-light leading-relaxed text-lg">
                  Experience the gold standard in order management. Secure, fast,
                  and reliable.
                </p>
              </div>

              <div className="space-y-5 relative z-10">
                <div className="flex items-center gap-4 text-sm font-medium text-blue-50">
                  <div className="bg-blue-400/20 p-2 rounded-full">
                    <CheckCircle size={20} className="text-blue-300" />
                  </div>
                  <span>End-to-End Encryption</span>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium text-blue-50">
                  <div className="bg-blue-400/20 p-2 rounded-full">
                    <CheckCircle size={20} className="text-blue-300" />
                  </div>
                  <span>Instant Confirmation</span>
                </div>
              </div>
            </div>

            {/* Right Side Form */}
            <div className="lg:col-span-8 p-5 sm:p-8 md:p-12">
              <div className="mb-8 md:mb-10 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="h-1.5 w-8 bg-blue-500 rounded-full"></div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Create Order
                    </h2>
                  </div>
                  <p className="text-slate-400 text-sm sm:ml-11">
                    Fill in the details or bulk import orders via CSV.
                  </p>
                </div>

                {/* Quick Actions: Auto-ID/OTP & Bulk CSV */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={autoGenerateIds}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-200 hover:bg-violet-500/25 text-xs font-bold cursor-pointer"
                  >
                    <Sparkles size={14} /> Auto ID &amp; OTP
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-200 hover:bg-blue-500/25 text-xs font-bold cursor-pointer">
                    <Upload size={14} />
                    <span>{importing ? "Importing..." : "Import CSV"}</span>
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      disabled={importing}
                      onChange={handleCsvUpload}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={downloadSampleOrdersCsv}
                    title="Download Sample CSV"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white text-xs font-bold cursor-pointer"
                  >
                    <Download size={14} /> Sample
                  </button>
                </div>
              </div>

              <form onSubmit={submitHandler} className="space-y-6 md:space-y-8">
                {(customers.length > 0 || catalog.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/10">
                    {customers.length > 0 && (
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                          Quick Fill Returning Customer
                        </label>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const found = customers.find((c) => c.key === e.target.value);
                            if (found) {
                              setForm((prev) => ({
                                ...prev,
                                customerName: found.customerName,
                                contact: found.contact,
                                address: found.address,
                                city: found.city,
                                zipCode: found.zipCode,
                                location: found.location || prev.location,
                              }));
                            }
                          }}
                          className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                        >
                          <option value="">Choose repeat customer...</option>
                          {customers.slice(0, 30).map((c) => (
                            <option key={c.key} value={c.key}>
                              {c.customerName} ({c.contact || c.city})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {catalog.length > 0 && (
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                          Quick Add Medicine from Inventory
                        </label>
                        <select
                          value=""
                          onChange={(e) => {
                            const med = catalog.find((m) => m._id === e.target.value);
                            if (!med) return;
                            setShowMedicalExtras(true);
                            if (med.requiresColdChain) setRequiresColdChain(true);
                            if (med.requiresPrescription) setRequiresPrescription(true);
                            setItems((prev) => {
                              const next = [...prev, { name: med.name, qty: 1, price: med.unitPrice }];
                              const sum = next.reduce(
                                (s, it) => s + (Number(it.qty) || 1) * (Number(it.price) || 0),
                                0
                              );
                              setForm((f) => ({ ...f, totalAmount: String(sum) }));
                              return next;
                            });
                          }}
                          className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                        >
                          <option value="">Add catalog SKU...</option>
                          {catalog.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name} — ₹{m.unitPrice} ({m.stockQty} left)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 md:gap-y-7">
                  {Object.keys(form).map((key) => (
                    <div key={key} className="relative group">
                      <label className="block text-[11px] uppercase tracking-[0.22em] text-slate-400 mb-2.5 ml-1 font-bold group-focus-within:text-blue-400 transition-colors">
                        {key.replace(/([A-Z])/g, " $1").trim()}
                      </label>

                      <div className="relative flex items-center">
                        <span className="absolute left-4 text-slate-500 group-focus-within:text-blue-400 transition-all duration-300">
                          {icons[key]}
                        </span>

                        {key === "paymentMethod" ? (
                          <select
                            className="w-full bg-white/[0.03] border border-white/10 text-white rounded-2xl py-3.5 sm:py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none appearance-none transition-all cursor-pointer hover:bg-white/[0.05]"
                            value={form[key]}
                            onChange={(e) =>
                              setForm({ ...form, [key]: e.target.value })
                            }
                          >
                            <option className="bg-[#0f172a]" value="COD">
                              Cash on Delivery
                            </option>
                            <option className="bg-[#0f172a]" value="ONLINE">
                              Online Payment
                            </option>
                            <option className="bg-[#0f172a]" value="B2B_CREDIT">
                              Hospital / B2B Monthly Credit
                            </option>
                          </select>
                        ) : (
                          <input
                            required
                            {...getInputProps(key)}
                            placeholder={`Enter ${key
                              .replace(/([A-Z])/g, " $1")
                              .toLowerCase()}`}
                            className="w-full bg-white/[0.03] border border-white/10 text-white rounded-2xl py-3.5 sm:py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none transition-all placeholder:text-slate-600 hover:bg-white/[0.05]"
                            value={form[key]}
                            onChange={(e) =>
                              setForm({ ...form, [key]: e.target.value })
                            }
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {form.paymentMethod === "B2B_CREDIT" && (
                  <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 space-y-2">
                    <label className="block text-[11px] uppercase tracking-wider text-indigo-300 font-black">
                      Partner Hospital / Clinic Credit Account
                    </label>
                    <select
                      required
                      value={clinicAccount}
                      onChange={(e) => setClinicAccount(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                    >
                      <option value="">Select Registered B2B Account...</option>
                      {clinics.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.clinicName} — Used ₹{(c.currentBalance || 0).toLocaleString()} / ₹
                          {(c.creditLimit || 0).toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {walletBalance > 0 && (
                  <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 cursor-pointer">
                    <span className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={applyWallet}
                        onChange={(e) => setApplyWallet(e.target.checked)}
                        className="accent-emerald-500"
                      />
                      Redeem Store Wallet Credit (Available: ₹{walletBalance.toLocaleString()})
                    </span>
                    <span className="font-mono font-black text-emerald-300">
                      {applyWallet ? `-₹${Math.min(walletBalance, Number(form.totalAmount) || 0)}` : "Optional"}
                    </span>
                  </label>
                )}

                {zoneLookup && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                      zoneLookup.serviceable
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-200"
                    }`}
                  >
                    {zoneLookup.serviceable ? (
                      <>
                        <span>
                          <strong>Zone Matched:</strong> {zoneLookup.zone.name} ({zoneLookup.zone.city}) • Est. {zoneLookup.zone.etaMinutes}m
                          {zoneLookup.surgeConfig?.enabled && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                              +{zoneLookup.surgeConfig.label || "Surge"} ₹{zoneLookup.surgeConfig.fee}
                            </span>
                          )}
                        </span>
                        <span className="font-mono font-bold text-white">
                          Suggested Fee: ₹
                          {zoneLookup.zone.baseFee +
                            (requiresColdChain ? zoneLookup.zone.coldChainFee : 0) +
                            (priority === "Urgent" ? zoneLookup.zone.urgentFee : 0) +
                            (zoneLookup.surgeConfig?.enabled ? Number(zoneLookup.surgeConfig.fee || 0) : 0)}
                        </span>
                      </>
                    ) : (
                      <span>
                        No zone rule matched for PIN <strong>{zoneLookup.zipCode}</strong> (manual fee applies)
                      </span>
                    )}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Promo / Coupon Code (optional)"
                      className="flex-1 min-w-[180px] bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={applyCouponHandler}
                      className="px-4 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-300 text-xs font-bold cursor-pointer"
                    >
                      Apply Coupon
                    </button>
                  </div>
                  {(appliedCoupon || gstPercent > 0) && (
                    <div className="text-xs text-slate-300 flex flex-wrap gap-4">
                      <span>Subtotal: ₹{Number(form.totalAmount) || 0}</span>
                      {appliedCoupon && (
                        <span className="text-emerald-300 font-bold">
                          Discount ({appliedCoupon.code}): -₹{appliedCoupon.discountAmount}
                        </span>
                      )}
                      {gstPercent > 0 && (
                        <span>
                          GST ({gstPercent}%): +₹
                          {Math.round(
                            (Math.max(
                              0,
                              (Number(form.totalAmount) || 0) - (appliedCoupon?.discountAmount || 0)
                            ) *
                              gstPercent) /
                              100
                          )}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Medical Store & Priority Options (Optional Collapsible) */}
                <div className="border border-white/10 rounded-2xl p-4 sm:p-5 bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setShowMedicalExtras((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-blue-300 cursor-pointer"
                  >
                    <span>Medical Store Priority &amp; Medicine Items (Optional)</span>
                    <span>{showMedicalExtras ? "Hide −" : "Expand +"}</span>
                  </button>

                  {showMedicalExtras && (
                    <div className="mt-5 space-y-5 pt-4 border-t border-white/10">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Delivery Priority
                          </label>
                          <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 text-white rounded-xl py-2.5 px-3 text-xs outline-none"
                          >
                            <option className="bg-[#0f172a]" value="Normal">
                              Normal
                            </option>
                            <option className="bg-[#0f172a]" value="Urgent">
                              Urgent Medical
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Clinical Urgency Tier
                          </label>
                          <select
                            value={clinicalUrgency}
                            onChange={(e) => setClinicalUrgency(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 text-white rounded-xl py-2.5 px-3 text-xs outline-none"
                          >
                            {["Routine", "Post-Surgery", "ICU / Emergency", "Maternity / Pediatric"].map(
                              (tier) => (
                                <option key={tier} className="bg-[#0f172a]" value={tier}>
                                  {tier}
                                </option>
                              )
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Urgency Note (Optional)
                          </label>
                          <input
                            type="text"
                            value={urgencyNotes}
                            onChange={(e) => setUrgencyNotes(e.target.value)}
                            placeholder="Ward / ICU Wing / Note"
                            className="w-full bg-slate-950/60 border border-white/10 text-white rounded-xl py-2.5 px-3 text-xs outline-none"
                          />
                        </div>

                        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950/50 border border-white/10 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requiresColdChain}
                            onChange={(e) =>
                              setRequiresColdChain(e.target.checked)
                            }
                            className="accent-cyan-500"
                          />
                          <span>Cold-Chain Required</span>
                        </label>

                        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950/50 border border-white/10 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requiresPrescription}
                            onChange={(e) =>
                              setRequiresPrescription(e.target.checked)
                            }
                            className="accent-amber-500"
                          />
                          <span>Rx / Prescription Check</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Rx Reference / Doctor Note
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. RX-2026-8842"
                            value={prescriptionRef}
                            onChange={(e) => setPrescriptionRef(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                          />
                        </div>
                        {requiresColdChain && (
                          <div>
                            <label className="block text-[11px] uppercase tracking-wider text-cyan-300 font-bold mb-1.5">
                              Dispatch Temp (°C, 2–8°C safe)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              placeholder="e.g. 4.2"
                              value={dispatchTempC}
                              onChange={(e) => setDispatchTempC(e.target.value)}
                              className="w-full bg-slate-950/60 border border-cyan-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            SLA Promised By (Optional)
                          </label>
                          <input
                            type="datetime-local"
                            value={promisedBy}
                            onChange={(e) => setPromisedBy(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none [color-scheme:dark]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Preferred Delivery Slot
                          </label>
                          <select
                            value={deliverySlot}
                            onChange={(e) => setDeliverySlot(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                          >
                            {[
                              "Anytime",
                              "Morning (8AM-12PM)",
                              "Afternoon (12PM-4PM)",
                              "Evening (4PM-8PM)",
                              "Night Emergency (8PM-11PM)",
                            ].map((s) => (
                              <option key={s} value={s} className="bg-[#0f172a]">
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-amber-300 font-bold mb-1.5">
                            Upload Prescription (Rx) Image
                          </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (f) setRxImageUrl(await compressImageFile(f).catch(() => ""));
                              }}
                              className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-600/20 file:text-amber-300"
                            />
                        </div>
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Origin Hub Branch
                          </label>
                          <select
                            value={branchCode}
                            onChange={(e) => setBranchCode(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                          >
                            <option value="MAIN" className="bg-[#0f172a]">MAIN — Central Hub</option>
                            {branches.map((b) => (
                              <option key={b._id} value={b.code} className="bg-[#0f172a]">
                                {b.code} — {b.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                            Schedule Future Dispatch (Optional)
                          </label>
                          <input
                            type="date"
                            value={scheduledFor}
                            onChange={(e) => setScheduledFor(e.target.value)}
                            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none [color-scheme:dark]"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-300">
                            Medicine Line Items
                          </span>
                          <button
                            type="button"
                            onClick={addMedicineItem}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-bold cursor-pointer"
                          >
                            <Plus size={13} /> Add Item
                          </button>
                        </div>

                        {items.map((item, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-12 gap-2 items-center"
                          >
                            <input
                              type="text"
                              placeholder="Medicine name"
                              value={item.name}
                              onChange={(e) =>
                                updateMedicineItem(idx, "name", e.target.value)
                              }
                              className="col-span-6 bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                            <input
                              type="number"
                              min="1"
                              placeholder="Qty"
                              value={item.qty}
                              onChange={(e) =>
                                updateMedicineItem(idx, "qty", e.target.value)
                              }
                              className="col-span-2 bg-slate-950/60 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                            />
                            <input
                              type="number"
                              min="0"
                              placeholder="₹ Price"
                              value={item.price}
                              onChange={(e) =>
                                updateMedicineItem(idx, "price", e.target.value)
                              }
                              className="col-span-3 bg-slate-950/60 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeMedicineItem(idx)}
                              className="col-span-1 p-2 text-rose-400 hover:text-rose-300 flex justify-center cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 sm:pt-4">
                  <button
                    disabled={loading}
                    className="group relative w-full overflow-hidden rounded-[1.5rem] bg-blue-600 py-4 sm:py-5 font-bold text-white transition-all duration-300 hover:bg-blue-500 hover:shadow-[0_0_50px_rgba(37,99,235,0.4)] active:scale-[0.97] disabled:opacity-70 cursor-pointer"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-3 tracking-[0.2em] text-sm">
                      {loading ? "PROCESSING..." : "CONFIRM ORDER"}
                      {!loading && (
                        <ChevronRight
                          size={20}
                          className="group-hover:translate-x-1 transition-transform"
                        />
                      )}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateOrder;
