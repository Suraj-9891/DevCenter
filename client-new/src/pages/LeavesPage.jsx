import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCalendar, FiCheck, FiX } from "react-icons/fi";

function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  const loadLeaves = useCallback(() => {
    API.get("/leaves")
      .then(({ data }) => setLeaves(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Leaves load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleReview = async (id, status) => {
    try {
      await API.put(`/leaves/${id}`, { status });
      Swal.fire({
        icon: "success",
        title: `Leave ${status}`,
        timer: 1200,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadLeaves();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Could not update leave request",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const filtered = leaves.filter((l) => (filter === "ALL" ? true : l.status === filter));
  const pendingCount = leaves.filter((l) => l.status === "Pending").length;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiCalendar className="text-amber-400" /> Rider Leave & Week-Off Scheduler
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Review upcoming rider absences before assigning morning cold-chain routes ({pendingCount} pending).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["ALL", "Pending", "Approved", "Rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  filter === st
                    ? "bg-violet-600 text-white"
                    : "bg-slate-900/70 border border-white/10 text-slate-300"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiCalendar}
            title="No leave requests found"
            description="Riders can submit planned leave or week-off requests from their Delivery Portal."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filtered.map((lv) => (
                <div
                  key={lv._id}
                  className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-white text-sm">{lv.riderName}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        lv.status === "Approved"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : lv.status === "Rejected"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {lv.status}
                    </span>
                  </div>
                  <p className="text-xs text-cyan-300 font-semibold">
                    {lv.leaveType} • {new Date(lv.fromDate).toLocaleDateString()} →{" "}
                    {new Date(lv.toDate).toLocaleDateString()}
                  </p>
                  {lv.reason && <p className="text-xs text-slate-400">{lv.reason}</p>}
                  {lv.status === "Pending" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleReview(lv._id, "Approved")}
                        className="flex-1 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(lv._id, "Rejected")}
                        className="flex-1 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Rider</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Dates</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((lv) => (
                    <tr key={lv._id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-bold text-white">{lv.riderName}</td>
                      <td className="px-5 py-4 text-cyan-300 text-xs font-bold">{lv.leaveType}</td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        {new Date(lv.fromDate).toLocaleDateString()} →{" "}
                        {new Date(lv.toDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400 max-w-xs truncate">
                        {lv.reason || "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                            lv.status === "Approved"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : lv.status === "Rejected"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {lv.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {lv.status === "Pending" ? (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleReview(lv._id, "Approved")}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-500/30"
                            >
                              <FiCheck /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReview(lv._id, "Rejected")}
                              className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-500/30"
                            >
                              <FiX /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">
                            By {lv.reviewedBy || "Admin"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LeavesPage;
