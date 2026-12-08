import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiKey, FiPlus, FiTrash2 } from "react-icons/fi";

function KeyCustodyPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    keyName: "Narcotics Safe Master Key #1",
    keyCode: "KEY-NARC-01",
    handedFrom: "Outgoing Supervisor",
    handedTo: "",
    sealTag: "",
  });

  const loadLogs = useCallback(() => {
    API.get("/key-custody")
      .then(({ data }) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Key custody load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    try {
      await API.post("/key-custody", form);
      setForm({ ...form, handedTo: "", sealTag: "" });
      loadLogs();
      Swal.fire({
        icon: "success",
        title: "Key Handover Recorded",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not log handover",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const markReturned = async (id) => {
    try {
      await API.put(`/key-custody/${id}/return`);
      loadLogs();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/key-custody/${id}`);
      loadLogs();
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
            <FiKey className="text-amber-400" /> Narcotics Vault &amp; Shift Key Custody Log
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit chain-of-custody for vault master keys, narcotics cabinet access, and fridge lock seals.
          </p>
        </div>

        <form
          onSubmit={handleCheckout}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            value={form.keyName}
            onChange={(e) => setForm({ ...form, keyName: e.target.value })}
            placeholder="Key / Lock Asset Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none lg:col-span-2"
          />
          <input
            value={form.handedFrom}
            onChange={(e) => setForm({ ...form, handedFrom: e.target.value })}
            placeholder="Issued By"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.handedTo}
            onChange={(e) => setForm({ ...form, handedTo: e.target.value })}
            placeholder="Recipient Supervisor"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <FiPlus /> Checkout Key
          </button>
        </form>

        {loading ? (
          <PageSkeleton count={4} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={FiKey}
            title="No key custody handovers logged"
            description="Record vault or narcotics safe key checkouts above."
          />
        ) : (
          <div className="space-y-3">
            {logs.map((k) => (
              <div
                key={k._id}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-amber-300 font-bold">{k.keyCode}</span>
                    <h3 className="font-black text-white text-sm">{k.keyName}</h3>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        k.status === "Returned"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {k.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    From: {k.handedFrom} → <strong>{k.handedTo}</strong> •{" "}
                    {new Date(k.checkedOutAt).toLocaleString()}
                    {k.returnedAt ? ` • Returned: ${new Date(k.returnedAt).toLocaleString()}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {k.status === "Checked Out" && (
                    <button
                      type="button"
                      onClick={() => markReturned(k._id)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <FiCheckCircle size={13} /> Confirm Return
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(k._id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                    aria-label="Delete key log"
                  >
                    <FiTrash2 size={14} />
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

export default KeyCustodyPage;
