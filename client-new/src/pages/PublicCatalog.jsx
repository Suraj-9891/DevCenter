import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import EmptyState from "../components/ui/EmptyState";
import {
  FiArrowLeft,
  FiArrowRight,
  FiMinus,
  FiPackage,
  FiPlus,
  FiSearch,
  FiShoppingBag,
  FiThermometer,
} from "react-icons/fi";

function PublicCatalog() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [cart, setCart] = useState({});
  const [consultForm, setConsultForm] = useState({
    patientName: "",
    patientPhone: "",
    topic: "Dosage",
    question: "",
  });
  const [consultStatus, setConsultStatus] = useState("");

  useEffect(() => {
    API.get("/inventory/public")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Catalog load error:", err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === "COLD" && !it.requiresColdChain) return false;
      if (filter === "RX" && !it.requiresPrescription) return false;
      if (!q) return true;
      return (
        (it.name || "").toLowerCase().includes(q) ||
        (it.sku || "").toLowerCase().includes(q) ||
        (it.category || "").toLowerCase().includes(q) ||
        (it.manufacturer || "").toLowerCase().includes(q)
      );
    });
  }, [items, search, filter]);

  const updateCart = (item, delta) => {
    setCart((prev) => {
      const current = prev[item._id]?.qty || 0;
      const next = Math.max(0, Math.min(item.stockQty || 999, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[item._id];
        return copy;
      }
      return {
        ...prev,
        [item._id]: { item, qty: next },
      };
    });
  };

  const cartLines = Object.values(cart);
  const cartTotal = cartLines.reduce(
    (s, line) => s + (Number(line.item.unitPrice) || 0) * line.qty,
    0
  );
  const cartQty = cartLines.reduce((s, line) => s + line.qty, 0);

  const proceedToOrder = () => {
    if (cartLines.length === 0) return;
    const prefillItems = cartLines.map(({ item, qty }) => ({
      name: item.name,
      qty,
      price: Number(item.unitPrice) || 0,
    }));
    const requiresColdChain = cartLines.some((l) => l.item.requiresColdChain);
    const requiresPrescription = cartLines.some((l) => l.item.requiresPrescription);
    navigate("/request-order", {
      state: { prefillItems, requiresColdChain, requiresPrescription },
    });
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-white/10 rounded-3xl px-5 py-4">
          <div className="flex items-center gap-3">
            <img src={HubCenterLogo} alt="HubCenter" className="w-9 h-9 rounded-xl" />
            <div>
              <h1 className="text-lg sm:text-2xl font-black text-white">
                Public Medicine Catalog & Rate Card
              </h1>
              <p className="text-xs text-slate-400">
                Verified in-stock pharmacy formulations — zero markup direct dispatch
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/track"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:text-white"
            >
              Track Order
            </Link>
            <Link
              to="/login"
              className="px-3 py-2 rounded-xl bg-violet-500/20 border border-violet-500/40 text-xs font-bold text-violet-200 flex items-center gap-1"
            >
              <FiArrowLeft /> Staff Login
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine name, SKU, category, manufacturer..."
              className="w-full bg-slate-900/70 border border-white/10 rounded-2xl pl-10 pr-4 py-3 text-sm text-white outline-none focus:border-violet-500/60"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "All Active SKUs" },
              { id: "COLD", label: "Cold-Chain (2–8°C)" },
              { id: "RX", label: "Rx Required" },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  filter === chip.id
                    ? "bg-violet-600 text-white"
                    : "bg-slate-900/70 border border-white/10 text-slate-300 hover:bg-white/10"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-44 rounded-3xl bg-slate-900/60 border border-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiPackage}
            title="No matching medicines available"
            description="Try clearing search filters or request a custom order directly."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const inCart = cart[item._id]?.qty || 0;
              return (
                <div
                  key={item._id}
                  className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-violet-500/40 transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        {item.sku} • {item.category}
                      </span>
                      <span className="text-xs font-black text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                        ₹{Number(item.unitPrice || 0).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="text-base font-black text-white mt-2">{item.name}</h2>
                    {item.manufacturer && (
                      <p className="text-xs text-slate-400 mt-0.5">{item.manufacturer}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.requiresColdChain && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
                          <FiThermometer size={10} /> Cold Chain
                        </span>
                      )}
                      {item.requiresPrescription && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Rx Required
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-slate-300">
                        {item.stockQty} units left
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    {inCart === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCart(item, 1)}
                        className="w-full py-2.5 rounded-xl bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <FiPlus /> Add to Order Bag
                      </button>
                    ) : (
                      <div className="w-full flex items-center justify-between bg-violet-600/20 border border-violet-500/40 rounded-xl px-3 py-1.5">
                        <button
                          type="button"
                          onClick={() => updateCart(item, -1)}
                          className="p-1.5 rounded-lg bg-slate-900/70 text-white hover:bg-slate-800"
                          aria-label="Decrease quantity"
                        >
                          <FiMinus size={14} />
                        </button>
                        <span className="text-xs font-black text-white">{inCart} in bag</span>
                        <button
                          type="button"
                          onClick={() => updateCart(item, 1)}
                          className="p-1.5 rounded-lg bg-slate-900/70 text-white hover:bg-slate-800"
                          aria-label="Increase quantity"
                        >
                          <FiPlus size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Public Pharmacist Consult Quick Form */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const { data } = await API.post("/consults/public", consultForm);
              setConsultForm({
                patientName: "",
                patientPhone: "",
                topic: "Dosage",
                question: "",
              });
              setConsultStatus(
                `Request ${data.consultId} queued. Our clinical pharmacist will call you shortly.`
              );
            } catch (err) {
              setConsultStatus(err.response?.data?.message || "Could not submit question.");
            }
          }}
          className="bg-slate-900/60 border border-emerald-500/25 rounded-3xl p-5 sm:p-6 space-y-3"
        >
          <p className="text-xs font-black uppercase tracking-widest text-emerald-300">
            Need Dosage or Substitute Guidance? Ask a Hub Pharmacist
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              value={consultForm.patientName}
              onChange={(e) =>
                setConsultForm({ ...consultForm, patientName: e.target.value })
              }
              placeholder="Your Name"
              className="px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white outline-none"
            />
            <input
              required
              value={consultForm.patientPhone}
              onChange={(e) =>
                setConsultForm({ ...consultForm, patientPhone: e.target.value })
              }
              placeholder="Phone Number"
              className="px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white outline-none"
            />
            <select
              value={consultForm.topic}
              onChange={(e) => setConsultForm({ ...consultForm, topic: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white outline-none"
            >
              {["Dosage", "Substitute", "Cold-Chain", "Interaction", "General"].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
            >
              Ask Pharmacist
            </button>
          </div>
          <input
            required
            value={consultForm.question}
            onChange={(e) => setConsultForm({ ...consultForm, question: e.target.value })}
            placeholder="Describe your medicine dosage or substitute question..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white outline-none"
          />
          {consultStatus && <p className="text-xs text-emerald-300">{consultStatus}</p>}
        </form>
      </div>

      {cartQty > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-4xl mx-auto">
          <div className="bg-slate-900/95 backdrop-blur-xl border border-violet-500/40 rounded-2xl px-5 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-600/30 border border-violet-500/40 flex items-center justify-center text-violet-200">
                <FiShoppingBag size={18} />
              </div>
              <div>
                <p className="text-sm font-black text-white">
                  {cartQty} item{cartQty > 1 ? "s" : ""} selected • ₹{cartTotal.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-400">
                  Prefills directly into Patient Delivery Request
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={proceedToOrder}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold text-xs flex items-center gap-2 shadow-lg hover:brightness-110 transition"
            >
              Proceed to Request Delivery <FiArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PublicCatalog;
