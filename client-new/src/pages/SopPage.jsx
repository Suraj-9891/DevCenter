import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiBookOpen, FiCheckCircle, FiPlus, FiTrash2 } from "react-icons/fi";

function SopPage() {
  const { userInfo } = useSelector((state) => state.auth);
  const isAdmin = userInfo?.role === "admin";
  const [docs, setDocs] = useState([]);
  const [totalRiders, setTotalRiders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    category: "Cold-Chain SOP",
    summary: "",
    stepsText: "",
    mandatoryForRiders: true,
  });

  const loadSops = useCallback(() => {
    API.get("/sops")
      .then(({ data }) => {
        setDocs(Array.isArray(data?.docs) ? data.docs : []);
        setTotalRiders(Number(data?.totalRiders) || 0);
      })
      .catch((err) => console.error("SOP fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadSops();
  }, [loadSops]);

  const createSopHandler = async (e) => {
    e.preventDefault();
    try {
      const steps = form.stepsText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      await API.post("/sops", { ...form, steps });
      setForm({
        title: "",
        category: "Cold-Chain SOP",
        summary: "",
        stepsText: "",
        mandatoryForRiders: true,
      });
      loadSops();
      Swal.fire({
        icon: "success",
        title: "SOP Published",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not create SOP.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const acknowledgeHandler = async (id) => {
    try {
      await API.post(`/sops/${id}/acknowledge`);
      loadSops();
    } catch (err) {
      console.error("Ack failed:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiBookOpen className="text-cyan-400" /> Pharmaceutical SOP &amp; Handling Protocols
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {isAdmin
              ? "Publish Cold-Chain, Rx verification & Emergency handling checklists and track rider compliance."
              : "Review mandatory medical handling protocols and sign off your reading acknowledgement."}
          </p>
        </div>

        {isAdmin && (
          <form
            onSubmit={createSopHandler}
            className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="SOP Title (e.g. 2-8°C Insulin Packaging SOP)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
              >
                {[
                  "Cold-Chain SOP",
                  "Rx Compliance",
                  "Rider Safety",
                  "COD & Payment Policy",
                  "Emergency",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Short summary..."
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <textarea
              rows={3}
              placeholder="Checklist steps (one step per line)..."
              value={form.stepsText}
              onChange={(e) => setForm({ ...form, stepsText: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={form.mandatoryForRiders}
                  onChange={(e) => setForm({ ...form, mandatoryForRiders: e.target.checked })}
                />
                Mandatory Rider Sign-Off
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase cursor-pointer"
              >
                <FiPlus size={14} /> Publish SOP
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <PageSkeleton cards={2} rows={3} />
        ) : docs.length === 0 ? (
          <EmptyState
            icon={FiBookOpen}
            title="No SOP Documents Published Yet"
            description="Admins can publish step-by-step cold-chain, safety, and Rx handling SOPs above."
          />
        ) : (
          <div className="space-y-4">
            {docs.map((doc) => {
              const myAck = doc.acknowledgedBy?.some((a) => a.rider === userInfo?._id);
              return (
                <div
                  key={doc._id}
                  className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase">
                        {doc.category}
                      </span>
                      <h3 className="text-lg font-black text-white mt-1.5">{doc.title}</h3>
                      {doc.summary && <p className="text-xs text-slate-400 mt-0.5">{doc.summary}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      {isAdmin ? (
                        <>
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black">
                            {doc.acknowledgedBy?.length || 0} / {totalRiders} Riders Signed
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await API.delete(`/sops/${doc._id}`);
                              loadSops();
                            }}
                            className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </>
                      ) : myAck ? (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black">
                          <FiCheckCircle size={14} /> Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => acknowledgeHandler(doc._id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer"
                        >
                          <FiCheckCircle size={14} /> Acknowledge SOP
                        </button>
                      )}
                    </div>
                  </div>

                  {doc.steps?.length > 0 && (
                    <ol className="space-y-1.5 pl-4 list-decimal text-xs text-slate-300">
                      {doc.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default SopPage;
