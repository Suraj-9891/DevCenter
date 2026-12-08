import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { useLiveEvents } from "../hooks/useLiveEvents";
import Swal from "sweetalert2";
import { FiCheckCircle, FiLifeBuoy, FiMessageSquare } from "react-icons/fi";

function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [creditDrafts, setCreditDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const loadTickets = useCallback(() => {
    API.get("/tickets")
      .then(({ data }) => {
        setTickets(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Tickets load error:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useLiveEvents((ev) => {
    if (ev?.type === "ticket:updated") loadTickets();
  }, true);

  const handleUpdate = async (ticket, nextStatus) => {
    try {
      const adminReply = replyDrafts[ticket._id] ?? ticket.adminReply ?? "";
      const creditAmount =
        nextStatus === "Credit Issued" ? Number(creditDrafts[ticket._id] || 0) : ticket.creditAmount || 0;
      if (nextStatus === "Credit Issued" && creditAmount <= 0) {
        return Swal.fire({
          icon: "warning",
          title: "Enter Store Credit Amount",
          text: "Provide a positive rupee credit amount before issuing wallet credit.",
          background: "#0f172a",
          color: "#fff",
        });
      }
      await API.put(`/tickets/${ticket._id}`, {
        status: nextStatus,
        adminReply,
        creditAmount,
      });
      Swal.fire({
        icon: "success",
        title: `Ticket ${nextStatus}`,
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadTickets();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.response?.data?.message || "Could not update ticket.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const filtered = tickets.filter((t) => statusFilter === "All" || t.status === statusFilter);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiLifeBuoy className="text-violet-400" /> Support &amp; Dispute Desk
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Triage customer delivery issues, cold-chain breaches, and store wallet credits.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-white"
          >
            {["All", "Open", "Investigating", "Resolved", "Credit Issued", "Closed"].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <PageSkeleton cards={2} rows={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiLifeBuoy}
            title="No Support Tickets"
            description="No customer issues or disputes match this filter."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((t) => (
              <div
                key={t._id}
                className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-violet-300 text-sm">
                        {t.ticketCode}
                      </span>
                      <span className="text-xs font-mono text-slate-400">#{t.orderId}</span>
                    </div>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {t.customerName || "Customer"} • {t.contact}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase">
                    {t.status}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 space-y-1">
                  <p className="text-[10px] uppercase font-black tracking-wider text-rose-300">
                    {t.category}
                  </p>
                  <p className="text-xs text-slate-200">{t.description}</p>
                  {t.photoUrl && (
                    <img
                      src={t.photoUrl}
                      alt={t.ticketCode}
                      className="mt-2 max-h-36 rounded-xl border border-white/10"
                    />
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <FiMessageSquare size={13} /> Resolution Reply &amp; Optional Store Credit
                  </div>
                  <input
                    type="text"
                    value={replyDrafts[t._id] ?? t.adminReply ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t._id]: e.target.value }))
                    }
                    placeholder="Reply note to customer (visible on TrackOrder)..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="Wallet ₹ Credit"
                      value={creditDrafts[t._id] ?? (t.creditAmount || "")}
                      onChange={(e) =>
                        setCreditDrafts((prev) => ({ ...prev, [t._id]: e.target.value }))
                      }
                      className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdate(t, "Investigating")}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                    >
                      Investigating
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(t, "Resolved")}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                    >
                      <FiCheckCircle size={12} /> Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(t, "Credit Issued")}
                      className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                    >
                      Issue Wallet Credit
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

export default TicketsPage;
