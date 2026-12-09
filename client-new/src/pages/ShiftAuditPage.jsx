import React, { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { FiCheckCircle, FiUsers } from "react-icons/fi";

function ShiftAuditPage() {
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/dashboard/shift-audit")
      .then(({ data }) => setAudit(data || null))
      .catch((err) => console.error("Shift audit error:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiUsers className="text-violet-400" /> Staff Handover &amp; Live Shift Audit
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor real-time rider duty statuses (On Duty / On Break / Off Duty), active shift clock-ins, and today&apos;s EOD handovers.
          </p>
        </div>

        {loading ? (
          <PageSkeleton />
        ) : !audit ? (
          <EmptyState
            title="Unable to Load Shift Audit"
            description="Check hub connectivity and retry."
          />
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
                <p className="text-[10px] uppercase text-slate-400 font-bold">Total Riders</p>
                <p className="text-2xl font-black text-white mt-1">{audit.summary.totalRiders}</p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/25">
                <p className="text-[10px] uppercase text-emerald-300 font-bold">On Duty</p>
                <p className="text-2xl font-black text-emerald-200 mt-1">{audit.summary.onDuty}</p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/25">
                <p className="text-[10px] uppercase text-amber-300 font-bold">On Break</p>
                <p className="text-2xl font-black text-amber-200 mt-1">{audit.summary.onBreak}</p>
              </div>
              <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/25">
                <p className="text-[10px] uppercase text-cyan-300 font-bold">Clocked In Now</p>
                <p className="text-2xl font-black text-cyan-200 mt-1">{audit.summary.activeClockedIn}</p>
              </div>
              <div className="p-4 rounded-2xl bg-violet-950/30 border border-violet-500/25">
                <p className="text-[10px] uppercase text-violet-300 font-bold">Today EODs</p>
                <p className="text-2xl font-black text-violet-200 mt-1">{audit.summary.todayEodCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {audit.roster.map((r) => (
                <div
                  key={r._id}
                  className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-white text-base">{r.name}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        r.dutyStatus === "On Duty"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : r.dutyStatus === "On Break"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {r.dutyStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {r.phone || r.email} &bull; Zone: {r.serviceZone || "Any"}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/5">
                    <span className="text-slate-400">Vehicle: {r.vehicleNumber || "N/A"}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        r.clockedIn ? "text-cyan-300" : "text-slate-500"
                      }`}
                    >
                      <FiCheckCircle size={12} /> {r.clockedIn ? "Shift Open" : "Not Clocked In"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ShiftAuditPage;
