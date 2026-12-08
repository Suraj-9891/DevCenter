import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheck, FiEye, FiFileText, FiPrinter, FiSearch, FiX } from "react-icons/fi";

function RxVaultPage() {
  const [orders, setOrders] = useState([]);
  const [safetyByContact, setSafetyByContact] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [previewOrder, setPreviewOrder] = useState(null);

  const loadVault = useCallback(() => {
    Promise.all([
      API.get("/orders/rx-vault"),
      API.get("/safety-notes").catch(() => ({ data: [] })),
    ])
      .then(([rxRes, safRes]) => {
        setOrders(Array.isArray(rxRes.data) ? rxRes.data : []);
        const map = {};
        if (Array.isArray(safRes.data)) {
          for (const n of safRes.data) map[n.contact] = n;
        }
        setSafetyByContact(map);
      })
      .catch((err) => console.error("Rx vault load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const verifyRx = async (orderId, approved) => {
    try {
      await API.put(`/orders/${orderId}/rx-verify`, { approved });
      Swal.fire({
        icon: approved ? "success" : "warning",
        title: approved ? "Rx Approved" : "Rx Rejected",
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadVault();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not update Rx decision",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter === "APPROVED" && o.rxApproved !== true) return false;
      if (statusFilter === "REJECTED" && o.rxApproved !== false) return false;
      if (statusFilter === "PENDING" && o.rxApproved != null) return false;
      if (!q) return true;
      return (
        (o.orderId || "").toLowerCase().includes(q) ||
        (o.customerName || "").toLowerCase().includes(q) ||
        (o.prescriptionRef || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiFileText className="text-emerald-400" /> Prescription (Rx) Inspector Vault
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Permanent pharmacy compliance archive of Schedule-H orders, uploaded Rx scans, and pharmacist review stamps.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/doctors"
              className="px-4 py-2.5 rounded-xl bg-violet-500/20 border border-violet-500/40 text-xs font-bold text-violet-200 hover:bg-violet-500/30"
            >
              Doctor Directory
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-2"
            >
              <FiPrinter /> Print Audit Register
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, patient name, or Rx Reference..."
              className="w-full bg-slate-900/70 border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "All Rx Orders" },
              { id: "PENDING", label: "Pending Review" },
              { id: "APPROVED", label: "Approved" },
              { id: "REJECTED", label: "Rejected" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                  statusFilter === tab.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900/70 border border-white/10 text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiFileText}
            title="No matching Rx archive entries"
            description="Orders flagged as Rx Required or carrying uploaded prescription scans appear here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((o) => (
              <div
                key={o._id || o.orderId}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-bold text-violet-300">{o.orderId}</span>
                    <h3 className="text-base font-black text-white">{o.customerName}</h3>
                    <p className="text-xs text-slate-400">
                      Rx Ref: {o.prescriptionRef || "Not Specified"} • Status: {o.orderStatus}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                      o.rxApproved === true
                        ? "bg-emerald-500/20 text-emerald-300"
                        : o.rxApproved === false
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {o.rxApproved === true
                      ? "APPROVED"
                      : o.rxApproved === false
                      ? "REJECTED"
                      : "PENDING REVIEW"}
                  </span>
                </div>

                {o.rxReviewedBy && (
                  <p className="text-[11px] text-slate-400">
                    Reviewed by {o.rxReviewedBy}{" "}
                    {o.rxReviewedAt ? `on ${new Date(o.rxReviewedAt).toLocaleString()}` : ""}
                  </p>
                )}

                {(() => {
                  const key = (o.contact || "").replace(/\D/g, "").slice(-10);
                  const saf = key ? safetyByContact[key] : null;
                  if (!saf) return null;
                  return (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-[11px] text-rose-200">
                      <strong>Patient Safety Advisory:</strong>{" "}
                      {saf.knownAllergies?.length > 0 ? `Allergies: ${saf.knownAllergies.join(", ")}. ` : ""}
                      {saf.interactionWarning || ""}
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                  {o.rxImageUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewOrder(o)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-cyan-300 flex items-center gap-1.5"
                    >
                      <FiEye size={13} /> View Rx Scan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => verifyRx(o.orderId, true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1"
                  >
                    <FiCheck size={13} /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyRx(o.orderId, false)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1"
                  >
                    <FiX size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {previewOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-slate-900 border border-white/10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                Rx Scan — {previewOrder.orderId}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="p-2 rounded-xl bg-white/5 text-slate-300"
              >
                <FiX />
              </button>
            </div>
            <img
              src={previewOrder.rxImageUrl}
              alt="Prescription scan"
              className="w-full max-h-[60vh] object-contain rounded-2xl bg-black/40"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default RxVaultPage;
