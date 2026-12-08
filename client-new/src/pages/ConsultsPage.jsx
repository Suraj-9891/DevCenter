import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPhoneCall } from "react-icons/fi";

function ConsultsPage() {
  const [consults, setConsults] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConsults = useCallback(() => {
    API.get("/consults")
      .then(({ data }) => setConsults(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Consults load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadConsults();
  }, [loadConsults]);

  const handleResolve = async (item, status) => {
    const { value: pharmacistReply } = await Swal.fire({
      title: `${status}: ${item.consultId}`,
      input: "textarea",
      inputLabel: "Pharmacist Advice / Counseling Notes",
      inputValue: item.pharmacistReply || "",
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
    });
    if (pharmacistReply === undefined) return;
    try {
      await API.put(`/consults/${item._id}/resolve`, {
        status,
        pharmacistReply,
      });
      loadConsults();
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
            <FiPhoneCall className="text-emerald-400" /> Pharmacist Tele-Consult Queue
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review dosage, drug-interaction, cold-chain storage, and substitute questions requested by patients on /catalog and /track.
          </p>
        </div>

        {loading ? (
          <PageSkeleton />
        ) : consults.length === 0 ? (
          <EmptyState
            title="Tele-Consult Queue Empty"
            description="Patient callback questions submitted from the catalog or shipment tracker appear here."
          />
        ) : (
          <div className="space-y-3">
            {consults.map((c) => (
              <div
                key={c._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black font-mono text-emerald-300">
                      {c.consultId}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[10px] font-bold uppercase">
                      {c.topic}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        c.status === "Resolved"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.orderId && (
                      <span className="text-[11px] text-slate-400">Order: {c.orderId}</span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    {c.patientName} ({c.patientPhone})
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">{c.question}</p>
                  {c.pharmacistReply && (
                    <p className="text-xs text-emerald-300 font-semibold">
                      Reply ({c.handledBy || "Pharmacist"}): {c.pharmacistReply}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResolve(c, "In Call")}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-bold text-amber-300 cursor-pointer"
                  >
                    In Call
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(c, "Resolved")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    <FiCheckCircle size={13} /> Resolve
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

export default ConsultsPage;
