import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiAward, FiCheckCircle, FiPlus, FiTrash2 } from "react-icons/fi";

const ROLES = ["Pharmacist", "Dispatcher", "Rider", "Supervisor"];
const CRED_TYPES = [
  "D.Pharm / B.Pharm License",
  "GDP Cold-Chain",
  "Narcotics Handling",
  "Rider HAZMAT",
  "First Aid",
];

function CredentialsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    staffName: "",
    staffRole: "Pharmacist",
    licenseNumber: "",
    issuingCouncil: "State Pharmacy Council",
    credentialType: "D.Pharm / B.Pharm License",
    expiryDate: "",
    notes: "",
  });

  const loadDocs = useCallback(() => {
    API.get("/credentials")
      .then(({ data }) => setDocs(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Credentials load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/credentials", form);
      setForm({
        staffName: "",
        staffRole: "Pharmacist",
        licenseNumber: "",
        issuingCouncil: "State Pharmacy Council",
        credentialType: "D.Pharm / B.Pharm License",
        expiryDate: "",
        notes: "",
      });
      loadDocs();
      Swal.fire({
        icon: "success",
        title: "Credential Registered",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not add credential",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggleVerify = async (id) => {
    try {
      await API.put(`/credentials/${id}/verify`);
      loadDocs();
    } catch (err) {
      console.error(err);
    }
  };

  const remove = async (id) => {
    try {
      await API.delete(`/credentials/${id}`);
      loadDocs();
    } catch (err) {
      console.error(err);
    }
  };

  const [thirtyDaysFromNow] = useState(
    () => Date.now() + 30 * 24 * 60 * 60 * 1000
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiAward className="text-violet-400" /> Staff Pharmacy Licenses &amp; GDP Training
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Verify D.Pharm/B.Pharm registrations, narcotics clearances, and cold-chain handling certifications before expiry.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            value={form.staffName}
            onChange={(e) => setForm({ ...form, staffName: e.target.value })}
            placeholder="Staff Full Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <select
            value={form.staffRole}
            onChange={(e) => setForm({ ...form, staffRole: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={form.credentialType}
            onChange={(e) => setForm({ ...form, credentialType: e.target.value })}
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {CRED_TYPES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            value={form.licenseNumber}
            onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
            placeholder="Registration / Certificate No."
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.issuingCouncil}
            onChange={(e) => setForm({ ...form, issuingCouncil: e.target.value })}
            placeholder="Issuing Council / Authority"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              required
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Compliance Notes (Optional)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            <FiPlus /> Add Credential
          </button>
        </form>

        {loading ? (
          <PageSkeleton />
        ) : docs.length === 0 ? (
          <EmptyState
            title="No Staff Credentials Added"
            description="Register pharmacist licenses and training certificates above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {docs.map((doc) => {
              const expTs = new Date(doc.expiryDate).getTime();
              const isExpiringSoon = expTs <= thirtyDaysFromNow;
              return (
                <div
                  key={doc._id}
                  className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black font-mono text-violet-300">
                      {doc.licenseNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        doc.verified
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {doc.verified ? "Verified" : "Pending Review"}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">{doc.staffName}</h3>
                    <p className="text-xs text-slate-400">
                      {doc.staffRole} &bull; {doc.credentialType}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Issuer: {doc.issuingCouncil}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                    <span className={isExpiringSoon ? "text-rose-400 font-bold" : "text-slate-300"}>
                      Exp: {new Date(doc.expiryDate).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleVerify(doc._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-xs font-bold text-emerald-300 cursor-pointer"
                      >
                        <FiCheckCircle size={12} /> {doc.verified ? "Unverify" : "Verify"}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete credential"
                        onClick={() => remove(doc._id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default CredentialsPage;
