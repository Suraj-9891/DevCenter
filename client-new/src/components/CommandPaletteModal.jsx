import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { FiArrowRight, FiCommand, FiSearch, FiX } from "react-icons/fi";

const ADMIN_ROUTES = [
  { label: "Dashboard", path: "/admin", group: "Navigation" },
  { label: "Orders Dispatch", path: "/admin/orders", group: "Navigation" },
  { label: "Create New Order", path: "/admin/create", group: "Navigation" },
  { label: "Inventory Catalog", path: "/admin/inventory", group: "Navigation" },
  { label: "Suppliers & Purchase Orders", path: "/admin/suppliers", group: "Navigation" },
  { label: "Customer CRM", path: "/admin/customers", group: "Navigation" },
  { label: "Zones & Delivery Fees", path: "/admin/zones", group: "Navigation" },
  { label: "COD Settlements & Payroll", path: "/admin/settlements", group: "Navigation" },
  { label: "Returns & Reverse Pickups", path: "/admin/returns", group: "Navigation" },
  { label: "Promo Coupons & Discounts", path: "/admin/coupons", group: "Navigation" },
  { label: "Recurring Subscriptions & Refills", path: "/admin/subscriptions", group: "Navigation" },
  { label: "B2B Hospital & Clinic Credit", path: "/admin/b2b", group: "Navigation" },
  { label: "7-Day Dispatch Capacity Planner", path: "/admin/planner", group: "Navigation" },
  { label: "Smart Dispatch Auto-Routing Rules", path: "/admin/automation", group: "Navigation" },
  { label: "Inter-Hub Stock Transfers", path: "/admin/transfers", group: "Navigation" },
  { label: "Rider Leave & Week-Off Scheduler", path: "/admin/leaves", group: "Navigation" },
  { label: "Prescription (Rx) Inspector Vault", path: "/admin/rx-vault", group: "Navigation" },
  { label: "Daily EOD Shift Handover Sign-Off", path: "/admin/eod", group: "Navigation" },
  { label: "Controlled Substance Register (Schedule-X)", path: "/admin/controlled-log", group: "Navigation" },
  { label: "Cold Storage Fridge Temp Monitor", path: "/admin/cold-storage", group: "Navigation" },
  { label: "Diagnostic Lab Specimen Pickups", path: "/admin/lab-samples", group: "Navigation" },
  { label: "Verified Doctor & Prescriber Directory", path: "/admin/doctors", group: "Navigation" },
  { label: "Medication Adherence & Refill Reminders", path: "/admin/adherence", group: "Navigation" },
  { label: "Product Recall & Batch Quarantine Desk", path: "/admin/recalls", group: "Navigation" },
  { label: "Bio-Medical Safe Disposal Manifests", path: "/admin/disposal", group: "Navigation" },
  { label: "Urgent STAT & Emergency Relay Board", path: "/admin/stat-relay", group: "Navigation" },
  { label: "Narcotics Safe & Key Custody Log", path: "/admin/key-custody", group: "Navigation" },
  { label: "Hub Equipment Calibration Registry", path: "/admin/calibrations", group: "Navigation" },
  { label: "Medical Equipment & Home-Care Rentals", path: "/admin/rentals", group: "Navigation" },
  { label: "Pharmacovigilance ADR Desk", path: "/admin/adr", group: "Navigation" },
  { label: "Pharmacist Tele-Consult Queue", path: "/admin/consults", group: "Navigation" },
  { label: "Staff Pharmacy Licenses & Credentials", path: "/admin/credentials", group: "Navigation" },
  { label: "Gel-Pack & PCM Conditioning Prep", path: "/admin/cooling-prep", group: "Navigation" },
  { label: "Monthly Consolidated GST Statements", path: "/admin/statements", group: "Navigation" },
  { label: "Hub Power Backup & Generator Monitor", path: "/admin/power-log", group: "Navigation" },
  { label: "Quality & GDP CAPA Desk", path: "/admin/capa", group: "Navigation" },
  { label: "Out-of-Stock Backorders & Patient Waitlist", path: "/admin/backorders", group: "Navigation" },
  { label: "Supplier AP Invoices & Settlement", path: "/admin/vendor-bills", group: "Navigation" },
  { label: "Zone-Wise SLA & Cold-Chain Analytics", path: "/admin/zone-sla", group: "Navigation" },
  { label: "Hub Handover & Shift Readiness Checklist", path: "/admin/shift-audit", group: "Navigation" },
  { label: "Patient Care Plans & Memberships", path: "/admin/memberships", group: "Navigation" },
  { label: "Narcotics Safe Physical Balance Audits", path: "/admin/vault-audits", group: "Navigation" },
  { label: "Fleet Ledger Adjustments & Bonus/Deduction Desk", path: "/admin/rider-adjustments", group: "Navigation" },
  { label: "Clinical Drug-to-Drug Interaction Registry", path: "/admin/interactions", group: "Navigation" },
  { label: "Hospital & Clinic Institutional Rate Contracts", path: "/admin/contracts", group: "Navigation" },
  { label: "Cold-Chain Packaging & Hold-Time Profiles", path: "/admin/packaging-profiles", group: "Navigation" },
  { label: "Rider Uniform, PPE & Gear Custody", path: "/admin/ppe-issue", group: "Navigation" },
  { label: "Transit Spoilage & Carrier Insurance Claims", path: "/admin/spoilage-claims", group: "Navigation" },
  { label: "WHO-GDP Hub Hygiene & Sanitation Audits", path: "/admin/hygiene-audits", group: "Navigation" },
  { label: "Clinic & ICU Controlled-Drug Monthly Quotas", path: "/admin/quotas", group: "Navigation" },
  { label: "Hub Holidays & Rain/Peak Surge Calendar", path: "/admin/holidays", group: "Navigation" },
  { label: "Staff Cold-Chain & SOP Training Scores", path: "/admin/training", group: "Navigation" },
  { label: "Executive Net P&L & Unit Economics Margin", path: "/admin/pnl", group: "Navigation" },
  { label: "Public Medicine Catalog Storefront", path: "/catalog", group: "Public" },
  { label: "Public Help Center & Cold-Chain FAQ", path: "/help", group: "Public" },
  { label: "Live Fleet Radar & Zones", path: "/admin/live-map", group: "Navigation" },
  { label: "Field Incidents & SOS Alerts", path: "/admin/incidents", group: "Navigation" },
  { label: "Support Tickets & Disputes", path: "/admin/tickets", group: "Navigation" },
  { label: "Customer Feedback & NPS", path: "/admin/feedback", group: "Navigation" },
  { label: "Reusable Cold-Chain Assets", path: "/admin/assets", group: "Navigation" },
  { label: "Pharmaceutical SOP Library", path: "/admin/sop", group: "Navigation" },
  { label: "Vehicles & Maintenance", path: "/admin/vehicles", group: "Navigation" },
  { label: "Executive SLA Reports", path: "/admin/reports", group: "Navigation" },
  { label: "Fleet, KYC & Users", path: "/admin/users", group: "Navigation" },
  { label: "Hub Settings & GST", path: "/admin/settings", group: "Navigation" },
];

function CommandPaletteModal({ isOpen, onClose }) {
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    API.get("/orders")
      .then(({ data }) => {
        setOrders(Array.isArray(data) ? data.slice(0, 60) : []);
      })
      .catch(() => {});
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedRoutes = ADMIN_ROUTES.filter(
      (r) => !q || r.label.toLowerCase().includes(q) || r.path.toLowerCase().includes(q)
    );

    const matchedOrders = q
      ? orders
          .filter(
            (o) =>
              o.orderId?.toLowerCase().includes(q) ||
              o.customerName?.toLowerCase().includes(q) ||
              o.city?.toLowerCase().includes(q)
          )
          .slice(0, 8)
          .map((o) => ({
            label: `${o.orderId} — ${o.customerName} (${o.orderStatus})`,
            path: `/track/${encodeURIComponent(o.orderId)}`,
            group: "Orders",
          }))
      : [];

    return [...matchedRoutes, ...matchedOrders];
  }, [query, orders]);

  if (!isOpen) return null;

  const go = (path) => {
    onClose();
    setQuery("");
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-[280] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-24 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0b1120] border border-white/15 rounded-3xl shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <FiSearch className="text-violet-400 shrink-0" size={18} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page or search Order ID / Customer..."
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400">
            <FiCommand size={10} /> K
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={15} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">No matching commands or orders.</p>
          ) : (
            results.map((item, idx) => (
              <button
                key={`${item.path}-${idx}`}
                type="button"
                onClick={() => go(item.path)}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-violet-600/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-violet-400 font-bold block">
                    {item.group}
                  </span>
                  <span className="text-xs font-semibold">{item.label}</span>
                </div>
                <FiArrowRight size={14} className="text-slate-500 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default CommandPaletteModal;
