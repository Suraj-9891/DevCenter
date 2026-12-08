import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import API from "../services/api";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import InvoiceModal from "../components/InvoiceModal";
import { compressImageFile } from "../utils/imageCompress";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiExternalLink,
  FiLifeBuoy,
  FiMapPin,
  FiPackage,
  FiPrinter,
  FiSearch,
  FiShare2,
  FiStar,
  FiTruck,
  FiUser,
  FiXCircle,
} from "react-icons/fi";

const STEPS = [
  { key: "Pending", label: "Order Placed", icon: FiPackage },
  { key: "Assigned", label: "Partner Assigned", icon: FiUser },
  { key: "Out for Delivery", label: "Out for Delivery", icon: FiTruck },
  { key: "Delivered", label: "Delivered", icon: FiCheckCircle },
];

function getStepIndex(status) {
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

function TrackOrder() {
  const { orderId: paramId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(paramId || "");
  const [resultState, setResultState] = useState({ id: "", order: null, error: "" });
  const [searchMode, setSearchMode] = useState("orderId");
  const [phoneInput, setPhoneInput] = useState("");
  const [zipInput, setZipInput] = useState("");
  const [phoneMatches, setPhoneMatches] = useState([]);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState("");
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingNotice, setRatingNotice] = useState("");
  const [tickets, setTickets] = useState([]);
  const [ticketCategory, setTicketCategory] = useState("Missing Item");
  const [ticketDesc, setTicketDesc] = useState("");
  const [ticketPhoto, setTicketPhoto] = useState("");
  const [ticketNotice, setTicketNotice] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const [refContact, setRefContact] = useState("");
  const [refereeContact, setRefereeContact] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [referralMsg, setReferralMsg] = useState("");
  const [claimPackOrder, setClaimPackOrder] = useState(null);
  const [adrMedicine, setAdrMedicine] = useState("");
  const [adrSeverity, setAdrSeverity] = useState("Mild");
  const [adrSymptoms, setAdrSymptoms] = useState("");
  const [adrNotice, setAdrNotice] = useState("");
  const [consultTopic, setConsultTopic] = useState("Dosage");
  const [consultQuestion, setConsultQuestion] = useState("");
  const [consultNotice, setConsultNotice] = useState("");

  useEffect(() => {
    if (!paramId) return;
    let active = true;
    Promise.all([
      API.get(`/orders/track/${encodeURIComponent(paramId)}`),
      API.get(`/tickets/public/${encodeURIComponent(paramId)}`).catch(() => ({ data: [] })),
    ])
      .then(([{ data }, tRes]) => {
        if (active) {
          setResultState({ id: paramId, order: data, error: "" });
          setTickets(Array.isArray(tRes.data) ? tRes.data : []);
          if (data?.orderId) {
            QRCode.toDataURL(window.location.href, { width: 140, margin: 1 })
              .then((u) => {
                if (active) setQrUrl(u);
              })
              .catch(() => {});
          }
        }
      })
      .catch((err) => {
        if (active) {
          setResultState({
            id: paramId,
            order: null,
            error:
              err.response?.data?.message || "Could not find an order with that ID.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [paramId]);

  const loading = Boolean(paramId) && resultState.id !== paramId;
  const order = paramId && resultState.id === paramId ? resultState.order : null;
  const error = paramId && resultState.id === paramId ? resultState.error : "";

  const submitRating = async (e) => {
    e.preventDefault();
    if (!order) return;
    try {
      setRatingSubmitting(true);
      const { data } = await API.post(
        `/orders/track/${encodeURIComponent(order.orderId)}/rating`,
        { score: ratingScore, feedback: ratingFeedback }
      );
      setResultState((prev) => ({
        ...prev,
        order: prev.order ? { ...prev.order, customerRating: data.customerRating } : null,
      }));
      setRatingNotice(data.message || "Thank you for rating!");
    } catch (err) {
      setRatingNotice(err.response?.data?.message || "Could not submit feedback.");
    } finally {
      setRatingSubmitting(false);
    }
  };

  const [slotNotice, setSlotNotice] = useState("");
  const [callbackNote, setCallbackNote] = useState("");
  const [callbackNotice, setCallbackNotice] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [returnNotice, setReturnNotice] = useState("");

  const handleRequestReturn = async (e) => {
    e.preventDefault();
    if (!order || !returnReason.trim()) return;
    try {
      const { data } = await API.post(
        `/returns/public/${encodeURIComponent(order.orderId)}`,
        { reason: returnReason.trim() }
      );
      setReturnReason("");
      setReturnNotice(data.message || "Return request submitted.");
    } catch (err) {
      setReturnNotice(err.response?.data?.message || "Could not submit return request.");
    }
  };

  const handleSelfReschedule = async (slot) => {
    if (!order) return;
    try {
      const { data } = await API.post(
        `/orders/track/${encodeURIComponent(order.orderId)}/reschedule`,
        { slot }
      );
      setResultState((prev) => ({
        ...prev,
        order: prev.order
          ? {
              ...prev.order,
              orderStatus: data.orderStatus,
              rescheduledSlot: data.rescheduledSlot,
            }
          : null,
      }));
      setSlotNotice(data.message || "Delivery rescheduled!");
    } catch (err) {
      setSlotNotice(err.response?.data?.message || "Could not reschedule delivery.");
    }
  };

  const handleRequestCallback = async (e) => {
    e.preventDefault();
    if (!order) return;
    try {
      const { data } = await API.post(
        `/orders/track/${encodeURIComponent(order.orderId)}/callback`,
        { preferredTime: "Next 2 hours", note: callbackNote }
      );
      setResultState((prev) => ({
        ...prev,
        order: prev.order
          ? { ...prev.order, callbackRequested: data.callbackRequested }
          : null,
      }));
      setCallbackNote("");
      setCallbackNotice(data.message || "Callback request logged.");
    } catch (err) {
      setCallbackNotice(err.response?.data?.message || "Failed to send callback request.");
    }
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    navigate(`/track/${encodeURIComponent(clean)}`);
  };

  const submitPhoneLookup = async (e) => {
    e.preventDefault();
    if (!phoneInput.trim() || !zipInput.trim()) return;
    try {
      setPhoneLoading(true);
      setPhoneError("");
      const { data } = await API.post("/orders/track-by-phone", {
        contact: phoneInput.trim(),
        zipCode: zipInput.trim(),
      });
      setPhoneMatches(Array.isArray(data?.orders) ? data.orders : []);
      if (!data?.orders?.length) {
        setPhoneError("No orders matched that phone number and ZIP code.");
      }
    } catch (err) {
      setPhoneMatches([]);
      setPhoneError(
        err.response?.data?.message || "No matching orders found for Phone + ZIP."
      );
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!order || !ticketDesc.trim()) return;
    try {
      const { data } = await API.post(
        `/tickets/public/${encodeURIComponent(order.orderId)}`,
        {
          category: ticketCategory,
          description: ticketDesc.trim(),
          photoUrl: ticketPhoto,
        }
      );
      setTickets((prev) => [data, ...prev]);
      setTicketDesc("");
      setTicketPhoto("");
      setTicketNotice(`Ticket ${data.ticketCode} submitted to HubCenter support.`);
    } catch (err) {
      setTicketNotice(err.response?.data?.message || "Could not submit ticket.");
    }
  };

  const handleSubmitAdr = async (e) => {
    e.preventDefault();
    if (!order || !adrMedicine.trim() || !adrSymptoms.trim()) return;
    try {
      const { data } = await API.post("/adr/public", {
        orderId: order.orderId,
        patientName: order.customerName || "Patient",
        patientPhone: order.contact || "N/A",
        medicineName: adrMedicine.trim(),
        severity: adrSeverity,
        symptoms: adrSymptoms.trim(),
      });
      setAdrMedicine("");
      setAdrSymptoms("");
      setAdrNotice(`ADR Case ${data.reportCode} logged for pharmacist clinical review.`);
    } catch (err) {
      setAdrNotice(err.response?.data?.message || "Could not submit ADR report.");
    }
  };

  const handleSubmitConsult = async (e) => {
    e.preventDefault();
    if (!order || !consultQuestion.trim()) return;
    try {
      const { data } = await API.post("/consults/public", {
        orderId: order.orderId,
        patientName: order.customerName || "Patient",
        patientPhone: order.contact || "N/A",
        topic: consultTopic,
        question: consultQuestion.trim(),
      });
      setConsultQuestion("");
      setConsultNotice(`Callback queued (${data.consultId}). Our hub pharmacist will call you.`);
    } catch (err) {
      setConsultNotice(err.response?.data?.message || "Could not request callback.");
    }
  };

  const activeStep = order ? getStepIndex(order.orderStatus) : 0;
  const isStopped =
    order?.orderStatus === "Failed Attempt" ||
    order?.orderStatus === "Cancelled";

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 px-4 py-8 sm:py-12 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={HubCenterLogo}
              alt="HubCenter"
              className="w-10 h-10 rounded-2xl border border-white/15 p-0.5 bg-slate-950"
            />
            <div>
              <h1 className="text-lg font-black text-white leading-none">
                HUBCENTER <span className="text-violet-400">TRACK</span>
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">
                Live Shipment Status
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/help"
              className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-cyan-300 hover:text-white"
            >
              Help FAQ
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-colors"
            >
              <FiArrowLeft size={14} /> Portal Login
            </Link>
          </div>
        </div>

        {/* Search Box */}
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSearchMode("orderId")}
              className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer ${
                searchMode === "orderId"
                  ? "bg-violet-600 text-white"
                  : "bg-slate-950 text-slate-400 hover:text-white border border-white/10"
              }`}
            >
              Track by Order ID
            </button>
            <button
              type="button"
              onClick={() => setSearchMode("phone")}
              className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer ${
                searchMode === "phone"
                  ? "bg-violet-600 text-white"
                  : "bg-slate-950 text-slate-400 hover:text-white border border-white/10"
              }`}
            >
              Find by Phone + ZIP
            </button>
          </div>

          {searchMode === "orderId" ? (
            <form onSubmit={submitSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter Order ID (e.g. MED-1004)"
                  className="w-full bg-slate-950/70 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-widest cursor-pointer"
              >
                Track Order
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <form onSubmit={submitPhoneLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Customer Phone Number"
                  className="bg-slate-950/70 border border-white/10 rounded-2xl py-3.5 px-4 text-sm text-white placeholder:text-slate-600"
                />
                <input
                  type="text"
                  required
                  value={zipInput}
                  onChange={(e) => setZipInput(e.target.value)}
                  placeholder="Delivery ZIP Code"
                  className="bg-slate-950/70 border border-white/10 rounded-2xl py-3.5 px-4 text-sm text-white placeholder:text-slate-600"
                />
                <button
                  type="submit"
                  disabled={phoneLoading}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-widest cursor-pointer"
                >
                  {phoneLoading ? "Searching..." : "Find My Orders"}
                </button>
              </form>
              {phoneError && <p className="text-xs text-rose-400">{phoneError}</p>}
              {phoneMatches.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {phoneMatches.map((m) => (
                    <button
                      key={m.orderId}
                      type="button"
                      onClick={() => navigate(`/track/${encodeURIComponent(m.orderId)}`)}
                      className="text-left p-3.5 rounded-2xl bg-slate-950 border border-white/10 hover:border-violet-500/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-mono font-bold text-white text-sm">#{m.orderId}</p>
                        <p className="text-[11px] text-slate-400">
                          {m.orderStatus} • ₹{(m.totalAmount || 0).toLocaleString()}
                        </p>
                      </div>
                      <span className="text-[10px] font-black uppercase text-violet-400">
                        View →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="p-12 text-center bg-slate-900/40 border border-white/10 rounded-3xl">
            <div className="w-10 h-10 mx-auto rounded-full border-2 border-violet-500/20 border-t-violet-500 animate-spin mb-4" />
            <p className="text-sm text-slate-400">Locating your shipment...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="p-8 text-center bg-rose-950/20 border border-rose-500/30 rounded-3xl space-y-2">
            <FiXCircle className="mx-auto text-rose-400" size={32} />
            <h2 className="text-lg font-bold text-white">Order Not Found</h2>
            <p className="text-sm text-slate-400">{error}</p>
          </div>
        )}

        {/* Result Card */}
        {!loading && order && (
          <div className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-violet-400 font-black">
                  Tracking Reference
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-white font-mono mt-1">
                  #{order.orderId}
                </h2>
                <div className="flex flex-wrap gap-2 mt-3">
                  {order.priority === "Urgent" && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase">
                      Urgent Medical
                    </span>
                  )}
                  {order.requiresColdChain && (
                    <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase">
                      Cold-Chain
                    </span>
                  )}
                  {(order.dispatchTempC != null || order.deliveryTempC != null) && (
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-black uppercase ${
                        order.tempExcursion
                          ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                          : "bg-cyan-500/10 border-cyan-500/30 text-cyan-200"
                      }`}
                    >
                      Temp:{" "}
                      {order.dispatchTempC != null ? `Dispatch ${order.dispatchTempC}°C` : ""}
                      {order.dispatchTempC != null && order.deliveryTempC != null ? " → " : ""}
                      {order.deliveryTempC != null ? `Delivery ${order.deliveryTempC}°C` : ""}
                      {order.tempExcursion ? " (EXCURSION ALERT)" : ""}
                    </span>
                  )}
                  {order.requiresPrescription && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase">
                      Rx Verified
                    </span>
                  )}
                  {order.deliverySlot && order.deliverySlot !== "Anytime" && (
                    <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase">
                      Slot: {order.deliverySlot}
                    </span>
                  )}
                  {order.walletUsed > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
                      Wallet Applied: ₹{order.walletUsed}
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider border ${
                  order.orderStatus === "Delivered"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : isStopped
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                }`}
              >
                {order.orderStatus}
              </span>
            </div>

            {/* Share Tracking & Print E-Receipt Bar */}
            <div className="print:hidden flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/60 border border-white/10">
              <div className="flex items-center gap-3">
                {qrUrl && (
                  <img src={qrUrl} alt="Track QR" className="w-12 h-12 rounded-lg bg-white p-0.5" />
                )}
                <div className="text-xs">
                  <p className="font-bold text-white">Customer Tracking &amp; E-Receipt</p>
                  <p className="text-slate-400">
                    Branch: {order.branchCode || "MAIN"} • Drop Mode: {order.dropMode || "Hand-to-Recipient"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const url = window.location.href;
                    if (navigator.share) {
                      navigator.share({ title: `Track #${order.orderId}`, url }).catch(() => {});
                    } else if (navigator.clipboard) {
                      await navigator.clipboard.writeText(url);
                      setShareCopied(true);
                      setTimeout(() => setShareCopied(false), 1800);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                >
                  <FiShare2 size={13} /> {shareCopied ? "Link Copied!" : "Share Status"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                >
                  <FiPrinter size={13} /> E-Receipt
                </button>
              </div>
            </div>

            {/* Alternate Medicine Substitution Consent */}
            {order.substitution?.status === "Proposed" && (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/35 space-y-2.5 text-xs">
                <p className="font-black uppercase tracking-wider text-amber-300">
                  Pharmacist Alternate Medicine Proposal
                </p>
                <p className="text-slate-200">
                  Replace <strong>{order.substitution.originalItem}</strong> with{" "}
                  <strong className="text-white">{order.substitution.proposedItem}</strong>
                  {order.substitution.note ? ` — "${order.substitution.note}"` : ""}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const { data } = await API.post(
                        `/orders/track/${encodeURIComponent(order.orderId)}/substitution`,
                        { approved: true }
                      );
                      setResultState((p) => ({
                        ...p,
                        order: p.order ? { ...p.order, substitution: data.substitution } : null,
                      }));
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Approve Substitute
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const { data } = await API.post(
                        `/orders/track/${encodeURIComponent(order.orderId)}/substitution`,
                        { approved: false }
                      );
                      setResultState((p) => ({
                        ...p,
                        order: p.order ? { ...p.order, substitution: data.substitution } : null,
                      }));
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 font-bold cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {/* Print-Only Customer E-Receipt */}
            <div id="printable-customer-receipt" className="hidden print:block p-6 text-slate-900 space-y-3 text-xs">
              <h2 className="text-xl font-black">HUBCENTER E-RECEIPT — #{order.orderId}</h2>
              <p>
                Status: {order.orderStatus} • Payment: {order.paymentMethod} ({order.paymentStatus})
              </p>
              <p>Drop Mode: {order.dropMode || "Hand-to-Recipient"}</p>
              {Array.isArray(order.items) && order.items.length > 0 && (
                <ul className="border-t border-b border-slate-300 py-2 space-y-1">
                  {order.items.map((it, idx) => (
                    <li key={idx}>
                      {it.name} × {it.qty} — ₹{it.price}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-base font-black">
                Total: ₹{(order.totalAmount || 0).toLocaleString()} (GST ₹{order.gstAmount || 0})
              </p>
            </div>

            {isStopped ? (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-200 text-sm">
                <FiAlertTriangle className="text-rose-400 shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="font-bold text-white">{order.orderStatus}</p>
                  <p className="text-xs text-rose-200/80 mt-0.5">
                    {order.failureReason ||
                      order.cancelledReason ||
                      "Please contact HubCenter support for details."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {STEPS.map((step, i) => {
                  const Icon = step.icon;
                  const completed = i <= activeStep;
                  return (
                    <div
                      key={step.key}
                      className={`p-4 rounded-2xl border transition-all ${
                        completed
                          ? "bg-violet-500/15 border-violet-500/40 text-white"
                          : "bg-slate-950/50 border-white/5 text-slate-500"
                      }`}
                    >
                      <Icon
                        size={20}
                        className={completed ? "text-violet-400 mb-2" : "mb-2"}
                      />
                      <p className="text-xs font-bold">{step.label}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10 text-sm">
              <div className="flex items-start gap-3">
                <FiUser className="text-violet-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">Recipient</p>
                  <p className="font-bold text-white">{order.customerDisplay}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiMapPin className="text-emerald-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">Destination Area</p>
                  <p className="font-bold text-white">
                    {order.location ? `${order.location}, ` : ""}
                    {order.city || "Local Hub"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiTruck className="text-blue-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">Delivery Partner</p>
                  <p className="font-bold text-white">
                    {order.assignedPartnerName || "Assigning soon"}
                    {order.assignedPartnerVehicle ? ` (${order.assignedPartnerVehicle})` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiClock className="text-amber-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">
                    {order.promisedBy ? "Expected By (SLA)" : "Last Updated"}
                  </p>
                  <p className="font-bold text-white">
                    {new Date(order.promisedBy || order.updatedAt).toLocaleString()}
                  </p>
                  {order.sealNumber && (
                    <span className="mt-1.5 inline-block px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/35 text-violet-200 text-[10px] font-bold">
                      Tamper Seal: {order.sealNumber}{" "}
                      {order.sealVerifiedAtDelivery ? "✓ Handover Verified" : ""}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {order.riderLocation?.lat != null && order.riderLocation?.lng != null && (
              <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-cyan-300">
                    Live Rider Location Shared
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Updated{" "}
                    {order.riderLocation.updatedAt
                      ? new Date(order.riderLocation.updatedAt).toLocaleTimeString()
                      : "recently"}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${order.riderLocation.lat},${order.riderLocation.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                >
                  Open Live Map <FiExternalLink size={13} />
                </a>
              </div>
            )}

            {order.orderStatus === "Failed Attempt" &&
              (order.attemptCount || 0) < (order.maxAttempts || 3) && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
                  <p className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Missed Delivery? Pick a Re-Attempt Slot (Attempt {order.attemptCount || 1}/
                    {order.maxAttempts || 3})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Today Evening (4PM-8PM)",
                      "Tomorrow Morning (9AM-12PM)",
                      "Tomorrow Evening (4PM-8PM)",
                    ].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handleSelfReschedule(slot)}
                        className="px-3 py-2 rounded-xl bg-amber-600/25 hover:bg-amber-600/40 border border-amber-500/30 text-xs font-bold text-white cursor-pointer"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  {slotNotice && <p className="text-xs text-emerald-300">{slotNotice}</p>}
                </div>
              )}

            {order.timeline?.length > 0 && (
              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">
                  Shipment Audit Timeline
                </p>
                <div className="space-y-2">
                  {order.timeline.map((ev, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-slate-950/60 border border-white/5"
                    >
                      <div>
                        <span className="font-bold text-white">{ev.status}</span>
                        {ev.note && <span className="text-slate-400"> — {ev.note}</span>}
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {order.orderStatus === "Delivered" && (
              <div className="pt-4 border-t border-white/10">
                {order.customerRating?.score ? (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
                    <p className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                      <FiStar className="fill-amber-400 text-amber-400" /> Customer Rated:{" "}
                      {order.customerRating.score} / 5
                    </p>
                    {order.customerRating.feedback && (
                      <p className="text-xs text-slate-300">
                        &ldquo;{order.customerRating.feedback}&rdquo;
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={submitRating} className="space-y-3">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-300">
                      Rate Your Delivery Experience
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRatingScore(n)}
                          className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                            ratingScore >= n
                              ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                              : "bg-slate-950 border-white/10 text-slate-500"
                          }`}
                        >
                          <FiStar size={16} />
                        </button>
                      ))}
                      <span className="text-xs text-slate-400 ml-1 font-mono">
                        {ratingScore}/5
                      </span>
                    </div>
                    <input
                      type="text"
                      value={ratingFeedback}
                      onChange={(e) => setRatingFeedback(e.target.value)}
                      placeholder="Optional feedback about your delivery..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm text-white"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={ratingSubmitting}
                        className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer disabled:opacity-50"
                      >
                        {ratingSubmitting ? "Submitting..." : "Submit Feedback"}
                      </button>
                      {ratingNotice && (
                        <span className="text-xs text-emerald-300">{ratingNotice}</span>
                      )}
                    </div>
                  </form>
                )}

                <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-emerald-300">
                      Medical Insurance / GST Tax Pack
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Download itemized pharmacy receipt formatted for TPA &amp; tax claims.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setClaimPackOrder(order)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FiPrinter size={13} /> Open Insurance / GST Pack
                  </button>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-violet-300">
                    Refer a Friend &amp; Earn ₹50 Wallet Credit
                  </p>
                  {referralCode ? (
                    <p className="text-xs text-emerald-300 font-bold">
                      Share Code: <span className="font-mono text-sm px-2 py-0.5 rounded bg-emerald-500/20">{referralCode}</span> — {referralMsg}
                    </p>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setReferralMsg("");
                        try {
                          const { data } = await API.post("/referrals/public", {
                            orderId: order.orderId,
                            referrerContact: refContact,
                            refereeContact,
                          });
                          setReferralCode(data.code);
                          setReferralMsg("₹50 store credit unlocks after hub confirmation.");
                        } catch (err) {
                          setReferralMsg(err.response?.data?.message || "Could not generate referral code.");
                        }
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="tel"
                        value={refContact}
                        onChange={(e) => setRefContact(e.target.value)}
                        placeholder="Your phone (to receive credit)"
                        className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                      />
                      <input
                        type="tel"
                        value={refereeContact}
                        onChange={(e) => setRefereeContact(e.target.value)}
                        placeholder="Friend phone (optional)"
                        className="flex-1 min-w-[150px] px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Generate Referral Code
                      </button>
                      {referralMsg && (
                        <span className="w-full text-xs text-rose-300">{referralMsg}</span>
                      )}
                    </form>
                  )}
                </div>

                <form onSubmit={handleRequestReturn} className="mt-4 pt-4 border-t border-white/10 space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-rose-300">
                    Need Return or Refund Pickup?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      placeholder="Describe reason (damaged, wrong item, expired)..."
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/30 text-rose-200 text-xs font-bold cursor-pointer"
                    >
                      Request Return
                    </button>
                  </div>
                  {returnNotice && <p className="text-xs text-emerald-300">{returnNotice}</p>}
                </form>
              </div>
            )}
            <div className="pt-4 border-t border-white/10">
              {order.callbackRequested?.requested ? (
                <p className="text-xs text-indigo-300">
                  <strong>Hub Callback Requested:</strong>{" "}
                  {order.callbackRequested.preferredTime} — {order.callbackRequested.note}
                </p>
              ) : (
                <form onSubmit={handleRequestCallback} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={callbackNote}
                    onChange={(e) => setCallbackNote(e.target.value)}
                    placeholder="Need help? Ask HubCenter support to call you back..."
                    className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                  >
                    Request Hub Callback
                  </button>
                  {callbackNotice && (
                    <span className="w-full text-xs text-emerald-300">{callbackNotice}</span>
                  )}
                </form>
              )}
            </div>

            {/* Public Support Ticket / Dispute Form */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <p className="text-xs font-black uppercase tracking-wider text-violet-300 flex items-center gap-2">
                <FiLifeBuoy size={14} /> Support Ticket &amp; Dispute Resolution
              </p>
              <form onSubmit={handleSubmitTicket} className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  >
                    {[
                      "Missing Item",
                      "Damaged Seal",
                      "Cold-Chain Breach",
                      "Rider Issue",
                      "Billing / Overcharge",
                      "Other",
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={ticketDesc}
                    onChange={(e) => setTicketDesc(e.target.value)}
                    placeholder="Describe package or billing issue..."
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setTicketPhoto(await compressImageFile(f).catch(() => ""));
                    }}
                    className="text-[11px] text-slate-400"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                  >
                    Raise Support Ticket
                  </button>
                </div>
                {ticketNotice && <p className="text-xs text-emerald-300">{ticketNotice}</p>}
              </form>

              {tickets.length > 0 && (
                <div className="space-y-2 pt-2">
                  {tickets.map((tk) => (
                    <div
                      key={tk._id}
                      className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-violet-300">
                          {tk.ticketCode} • {tk.category}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-black uppercase text-amber-300">
                          {tk.status}
                        </span>
                      </div>
                      <p className="text-slate-300">{tk.description}</p>
                      {tk.adminReply && (
                        <p className="text-emerald-300 font-semibold">
                          Support Reply: {tk.adminReply}
                          {tk.creditAmount > 0 ? ` (₹${tk.creditAmount} Wallet Credit Issued)` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Public ADR & Pharmacist Tele-Consult Cards */}
            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <form
                onSubmit={handleSubmitAdr}
                className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-2.5"
              >
                <p className="text-xs font-black uppercase tracking-wider text-rose-300">
                  Report Medicine Side Effect (ADR)
                </p>
                <input
                  type="text"
                  required
                  value={adrMedicine}
                  onChange={(e) => setAdrMedicine(e.target.value)}
                  placeholder="Medicine Name"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={adrSeverity}
                    onChange={(e) => setAdrSeverity(e.target.value)}
                    className="px-2 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  >
                    {["Mild", "Moderate", "Severe", "Critical"].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={adrSymptoms}
                    onChange={(e) => setAdrSymptoms(e.target.value)}
                    placeholder="Symptoms observed..."
                    className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-xs font-bold text-rose-200 cursor-pointer"
                >
                  Log ADR Report
                </button>
                {adrNotice && <p className="text-[11px] text-emerald-300">{adrNotice}</p>}
              </form>

              <form
                onSubmit={handleSubmitConsult}
                className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-2.5"
              >
                <p className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  Ask Pharmacist Tele-Consult
                </p>
                <select
                  value={consultTopic}
                  onChange={(e) => setConsultTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                >
                  {["Dosage", "Substitute", "Cold-Chain", "Interaction", "General"].map((t) => (
                    <option key={t} value={t}>
                      Topic: {t}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={consultQuestion}
                  onChange={(e) => setConsultQuestion(e.target.value)}
                  placeholder="Ask dosage or storage question..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-xs font-bold text-emerald-200 cursor-pointer"
                >
                  Request Pharmacist Call
                </button>
                {consultNotice && <p className="text-[11px] text-emerald-300">{consultNotice}</p>}
              </form>
            </div>
          </div>
        )}
      </div>
      <InvoiceModal
        order={claimPackOrder}
        initialMode="insurance"
        onClose={() => setClaimPackOrder(null)}
      />
    </div>
  );
}

export default TrackOrder;
