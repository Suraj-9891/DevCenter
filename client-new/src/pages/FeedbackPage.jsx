import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { FiMessageCircle, FiStar } from "react-icons/fi";

function FeedbackPage() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(() => {
    API.get("/dashboard/feedback-analytics")
      .then(({ data: res }) => setData(res))
      .catch((err) => console.error("Feedback analytics error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const saveFollowup = async (orderId) => {
    const val = (notes[orderId] || "").trim();
    if (!val) return;
    try {
      await API.put(`/dashboard/feedback/${encodeURIComponent(orderId)}/followup`, {
        followUpNote: val,
      });
      Swal.fire({
        icon: "success",
        title: "Follow-up Saved",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadAnalytics();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Could not save follow-up.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const reviews = (data?.reviews || []).filter((r) => {
    if (filter === "PROMOTERS") return r.score >= 4;
    if (filter === "DETRACTORS") return r.score <= 2;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiStar className="text-amber-400" /> Customer Feedback &amp; NPS Console
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Live customer satisfaction ratings, star distribution, and low-score recovery follow-ups.
            </p>
          </div>
          <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1 text-xs font-bold">
            {[
              { id: "ALL", label: "All Reviews" },
              { id: "PROMOTERS", label: "Promoters (4-5★)" },
              { id: "DETRACTORS", label: "Low Score (≤2★)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl cursor-pointer ${
                  filter === tab.id ? "bg-violet-600 text-white" : "text-slate-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading || !data ? (
          <PageSkeleton cards={4} rows={4} />
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] uppercase font-bold text-slate-400">Average Rating</p>
                <p className="text-3xl font-black text-amber-400 mt-1">{data.avgScore} / 5</p>
              </div>
              <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] uppercase font-bold text-slate-400">Total Ratings</p>
                <p className="text-3xl font-black text-white mt-1">{data.totalRatings}</p>
              </div>
              <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] uppercase font-bold text-slate-400">Promoters (4-5★)</p>
                <p className="text-3xl font-black text-emerald-400 mt-1">{data.promotersPct}%</p>
              </div>
              <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] uppercase font-bold text-slate-400">Detractors (≤2★)</p>
                <p className="text-3xl font-black text-rose-400 mt-1">{data.detractorsPct}%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10">
                <h3 className="text-base font-black text-white mb-4">Star Rating Distribution</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="star" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3">
                <h3 className="text-base font-black text-white">Rider Sentiment Ranking</h3>
                {data.riderBreakdown?.length === 0 ? (
                  <p className="text-xs text-slate-400">No rated deliveries yet.</p>
                ) : (
                  data.riderBreakdown.map((rb) => (
                    <div
                      key={rb.riderName}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/5 text-xs"
                    >
                      <span className="font-bold text-white">{rb.riderName}</span>
                      <span className="text-amber-300 font-black">
                        {rb.avg} ★ ({rb.count} reviews)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {reviews.length === 0 ? (
              <EmptyState
                icon={FiMessageCircle}
                title="No Customer Reviews In This Filter"
                description="Customers can rate completed deliveries directly on their public tracking page."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.orderId}
                    className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-violet-300">#{rev.orderId}</span>
                        <p className="font-bold text-white text-sm mt-0.5">{rev.customerName}</p>
                        <p className="text-[11px] text-slate-400">
                          Rider: {rev.riderName} • {new Date(rev.ratedAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-black">
                        {rev.score} / 5 ★
                      </span>
                    </div>
                    <p className="text-slate-200 italic">
                      &ldquo;{rev.feedback || "No written comment provided"}&rdquo;
                    </p>
                    {rev.followUpNote && (
                      <p className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                        <strong>Follow-up ({rev.followedUpBy}):</strong> {rev.followUpNote}
                      </p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add recovery / thank-you follow-up note..."
                        value={notes[rev.orderId] ?? rev.followUpNote ?? ""}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [rev.orderId]: e.target.value }))
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => saveFollowup(rev.orderId)}
                        className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default FeedbackPage;
