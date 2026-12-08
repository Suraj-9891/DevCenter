import React, { useCallback, useEffect, useMemo, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiCheckCircle, FiPlus, FiSearch, FiTrash2, FiUserCheck } from "react-icons/fi";

function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    registrationNo: "",
    clinicName: "",
    specialty: "General Medicine",
    phone: "",
  });

  const loadDoctors = useCallback(() => {
    API.get("/doctors")
      .then(({ data }) => setDoctors(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Doctors directory error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post("/doctors", form);
      setForm({
        fullName: "",
        registrationNo: "",
        clinicName: "",
        specialty: "General Medicine",
        phone: "",
      });
      loadDoctors();
      Swal.fire({
        icon: "success",
        title: "Prescriber Verified & Added",
        timer: 1300,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Could not add doctor profile",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const toggleVerify = async (id) => {
    try {
      await API.put(`/doctors/${id}/verify`);
      loadDoctors();
    } catch (err) {
      console.error(err);
    }
  };

  const removeDoctor = async (id) => {
    try {
      await API.delete(`/doctors/${id}`);
      loadDoctors();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        (d.fullName || "").toLowerCase().includes(q) ||
        (d.registrationNo || "").toLowerCase().includes(q) ||
        (d.clinicName || "").toLowerCase().includes(q)
    );
  }, [doctors, search]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiUserCheck className="text-violet-400" /> Verified Doctor &amp; Prescriber Directory
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Maintain trusted prescribing physician MCI/NMC registration numbers for fast Schedule-H Rx approval.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Dr. Full Name"
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.registrationNo}
            onChange={(e) => setForm({ ...form, registrationNo: e.target.value })}
            placeholder="MCI / NMC Reg No."
            required
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white uppercase outline-none"
          />
          <input
            value={form.clinicName}
            onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
            placeholder="Hospital / Clinic Name"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <input
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            placeholder="Specialty (e.g. Endocrinology)"
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
          <button
            type="submit"
            className="py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FiPlus /> Add Prescriber
          </button>
        </form>

        <div className="relative">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor name, registration number, or clinic..."
            className="w-full bg-slate-900/70 border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
          />
        </div>

        {loading ? (
          <PageSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiUserCheck}
            title="No prescribers registered yet"
            description="Add verified doctors above to cross-check patient prescriptions rapidly."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((d) => (
              <div
                key={d._id}
                className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-violet-300">{d.registrationNo}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        d.isVerified
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {d.isVerified ? "VERIFIED" : "SUSPENDED"}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white mt-1">{d.fullName}</h3>
                  <p className="text-xs text-slate-400">
                    {d.specialty} • {d.clinicName || "Private Practice"}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => toggleVerify(d._id)}
                    className="px-3 py-1.5 rounded-xl bg-white/5 text-xs font-bold text-slate-200 flex items-center gap-1"
                  >
                    <FiCheckCircle size={13} /> {d.isVerified ? "Pause" : "Verify"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDoctor(d._id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                    aria-label="Delete prescriber"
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

export default DoctorsPage;
