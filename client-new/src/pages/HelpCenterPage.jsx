import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import { FiArrowLeft, FiHelpCircle, FiPhoneCall, FiSearch, FiShield } from "react-icons/fi";

const FAQ_ARTICLES = [
  {
    category: "Cold-Chain & Biologics",
    q: "How does HubCenter maintain 2–8°C during insulin or biologic deliveries?",
    a: "Every cold-chain shipment is packed with conditioned gel ice bricks inside an insulated thermal box, sealed at the hub, and verified by our rider via delivery temperature logging.",
  },
  {
    category: "Prescriptions (Rx)",
    q: "When is a pharmacist verification required before dispatch?",
    a: "Orders containing Schedule-H/Rx medicines or uploaded prescription scans undergo instant pharmacist review before rider handover or contactless drop.",
  },
  {
    category: "SLA & Tracking",
    q: "How can I track my rider or reschedule my delivery window?",
    a: "Open the Live Tracking page with your Order ID (e.g., MED-1001) or phone number to view live rider GPS coordinates, thermal logs, and slot rescheduling options.",
  },
  {
    category: "Payments & Insurance",
    q: "Can I get a GST & Insurance TPA claim receipt for my medicines?",
    a: "Yes! Delivered orders include a downloadable A4 Insurance / GST Tax Pack showing itemized SKUs, HSN details, and pharmacist stamp.",
  },
];

function HelpCenterPage() {
  const [search, setSearch] = useState("");
  const [schedule, setSchedule] = useState({
    hubName: "HubCenter Logistics",
    supportPhone: "",
    dailyCutoffHour: 20,
    holidayDates: [],
  });

  useEffect(() => {
    API.get("/settings/public-schedule")
      .then(({ data }) => {
        if (data) setSchedule(data);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FAQ_ARTICLES;
    return FAQ_ARTICLES.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-white/10 rounded-3xl px-5 py-4">
          <div className="flex items-center gap-3">
            <img src={HubCenterLogo} alt="HubCenter" className="w-9 h-9 rounded-xl" />
            <div>
              <h1 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
                <FiHelpCircle className="text-cyan-400" /> {schedule.hubName} Help Center
              </h1>
              <p className="text-xs text-slate-400">
                Daily same-day cutoff: {schedule.dailyCutoffHour}:00 hrs • Cold-chain &amp; Rx Care Guide
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/catalog"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300"
            >
              Catalog
            </Link>
            <Link
              to="/track"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300"
            >
              Track Order
            </Link>
            <Link
              to="/login"
              className="px-3 py-2 rounded-xl bg-violet-500/20 border border-violet-500/40 text-xs font-bold text-violet-200 flex items-center gap-1"
            >
              <FiArrowLeft /> Login
            </Link>
          </div>
        </div>

        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cold-chain, prescription, insurance receipts, delivery cutoffs..."
            className="w-full bg-slate-900/70 border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white outline-none"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.q}
              className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-2"
            >
              <span className="text-[10px] uppercase tracking-wider font-black text-cyan-300">
                {item.category}
              </span>
              <h2 className="text-base font-black text-white">{item.q}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>

        <div className="bg-violet-500/10 border border-violet-500/30 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FiShield className="text-violet-300 shrink-0" size={24} />
            <div>
              <p className="text-sm font-black text-white">Need Urgent Pharmacist Assistance?</p>
              <p className="text-xs text-slate-300">
                Support Desk: {schedule.supportPhone || "Available on your Order Tracking link"}
              </p>
            </div>
          </div>
          <Link
            to="/request-order"
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <FiPhoneCall size={14} /> Request Medicine Delivery
          </Link>
        </div>
      </div>
    </div>
  );
}

export default HelpCenterPage;
