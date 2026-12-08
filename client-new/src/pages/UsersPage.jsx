import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import {
  FaUser,
  FaTrash,
  FaEdit,
  FaPlus,
  FaUserShield,
  FaMotorcycle,
  FaEnvelope,
  FaKey,
  FaTimes,
  FaStar,
} from "react-icons/fa";

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [scorecard, setScorecard] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "delivery",
    phone: "",
    vehicleType: "Bike",
    vehicleNumber: "",
    serviceZone: "",
    licenseNumber: "",
    licenseExpiry: "",
    insuranceExpiry: "",
    backgroundVerified: false,
    emergencyContact: "",
    kycVerified: false,
  });
  const [editId, setEditId] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      const [usersRes, perfRes] = await Promise.all([
        API.get("/users"),
        API.get("/users/performance"),
      ]);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setScorecard(Array.isArray(perfRes.data) ? perfRes.data : []);
    } catch (error) {
      console.error("Error fetching users", error);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([API.get("/users"), API.get("/users/performance")])
      .then(([usersRes, perfRes]) => {
        if (!active) return;
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
        setScorecard(Array.isArray(perfRes.data) ? perfRes.data : []);
      })
      .catch((error) => {
        console.error("Error fetching users", error);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitHandler = async (e) => {
    if (e) e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Info",
        text: "Please fill name and email.",
        background: "#1e293b",
        color: "#fff",
      });
      return;
    }

    if (!editId && !form.password.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Password Required",
        text: "Please enter a password for the new user.",
        background: "#1e293b",
        color: "#fff",
      });
      return;
    }

    try {
      if (editId) {
        await API.put(`/users/${editId}`, form);
        Swal.fire({
          icon: "success",
          title: "Profile Updated",
          text: "User details have been successfully modified.",
          timer: 2000,
          showConfirmButton: false,
          background: "#0f172a",
          color: "#f8fafc",
        });
      } else {
        await API.post("/users", form);
        Swal.fire({
          icon: "success",
          title: "User Created",
          text: "New user added to the system.",
          timer: 2000,
          showConfirmButton: false,
          background: "#0f172a",
          color: "#f8fafc",
        });
      }

      cancelEdit();
      loadUsers();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: err.response?.data?.message || "Something went wrong!",
        background: "#1e293b",
        color: "#fff",
      });
    }
  };

  const deleteHandler = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#334155",
      confirmButtonText: "Yes, delete it!",
      background: "#0f172a",
      color: "#f8fafc",
    });

    if (result.isConfirmed) {
      try {
        await API.delete(`/users/${id}`);
        loadUsers();
        Swal.fire({
          title: "Deleted!",
          text: "User has been removed.",
          icon: "success",
          background: "#0f172a",
          color: "#f8fafc",
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          title: "Delete Failed",
          text: err.response?.data?.message || "Could not delete this user.",
          icon: "error",
          background: "#0f172a",
          color: "#f8fafc",
        });
      }
    }
  };

  const editHandler = (u) => {
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      phone: u.phone || "",
      vehicleType: u.vehicleType || "Bike",
      vehicleNumber: u.vehicleNumber || "",
      serviceZone: u.serviceZone || "",
      licenseNumber: u.licenseNumber || "",
      licenseExpiry: u.licenseExpiry ? new Date(u.licenseExpiry).toISOString().slice(0, 10) : "",
      insuranceExpiry: u.insuranceExpiry ? new Date(u.insuranceExpiry).toISOString().slice(0, 10) : "",
      backgroundVerified: Boolean(u.backgroundVerified),
      emergencyContact: u.emergencyContact || "",
      kycVerified: Boolean(u.kycVerified),
    });
    setEditId(u._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditId(null);
    setForm({
      name: "",
      email: "",
      password: "",
      role: "delivery",
      phone: "",
      vehicleType: "Bike",
      vehicleNumber: "",
      serviceZone: "",
      licenseNumber: "",
      licenseExpiry: "",
      insuranceExpiry: "",
      backgroundVerified: false,
      emergencyContact: "",
      kycVerified: false,
    });
  };

  const admins = users.filter((u) => u.role === "admin");
  const delivery = users.filter((u) => u.role === "delivery");

  return (
    <div className="min-h-screen bg-[#0b0f1a] text-slate-200 font-sans">
      <Navbar />

      <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto">
        <header className="mb-8 md:mb-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
              Control Panel
            </h2>
            <p className="text-slate-400 mt-1">
              Manage system access &amp; fleet roles
            </p>
          </div>
          <div className="bg-slate-800/50 px-6 py-2.5 rounded-2xl border border-slate-700 backdrop-blur-sm">
            <span className="text-xs block text-slate-400 uppercase font-bold tracking-widest">
              Global Users
            </span>
            <span className="text-2xl font-mono text-blue-400">{users.length}</span>
          </div>
        </header>

        {/* Form */}
        <form
          onSubmit={submitHandler}
          className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-5 md:p-8 rounded-3xl mb-10 md:mb-12 shadow-2xl overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl rounded-full pointer-events-none"></div>

          <div className="flex items-center justify-between gap-3 mb-6 md:mb-8">
            <div className="flex items-center gap-3">
              <div className="h-6 w-1.5 bg-blue-500 rounded-full"></div>
              <h3 className="text-lg sm:text-xl font-bold text-white uppercase tracking-wider">
                {editId ? "Edit Access Credentials" : "Register New Account"}
              </h3>
            </div>
            {editId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700"
              >
                <FaTimes /> Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                NAME
              </label>
              <div className="relative">
                <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  placeholder="e.g. John Doe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                EMAIL
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  placeholder="email@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                PASSWORD {editId ? "(OPTIONAL)" : ""}
              </label>
              <div className="relative">
                <FaKey className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  placeholder={editId ? "Leave blank to keep same" : "••••••••"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                ACCESS ROLE
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none cursor-pointer appearance-none text-white"
              >
                <option className="bg-slate-900 text-white" value="delivery">
                  Delivery Partner
                </option>
                <option className="bg-slate-900 text-white" value="admin">
                  System Admin
                </option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                PHONE
              </label>
              <input
                type="text"
                placeholder="+91 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                VEHICLE TYPE
              </label>
              <select
                value={form.vehicleType}
                onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none cursor-pointer appearance-none text-white"
              >
                <option className="bg-slate-900 text-white" value="Bike">Bike</option>
                <option className="bg-slate-900 text-white" value="Scooter">Scooter</option>
                <option className="bg-slate-900 text-white" value="EV">EV</option>
                <option className="bg-slate-900 text-white" value="Van">Van</option>
                <option className="bg-slate-900 text-white" value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                VEHICLE NO.
              </label>
              <input
                type="text"
                placeholder="BR-01-AB-1234"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                ASSIGNED ZONE / CITY
              </label>
              <input
                type="text"
                placeholder="Patna Central, 800001"
                value={form.serviceZone}
                onChange={(e) => setForm({ ...form, serviceZone: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                DRIVING LICENSE NO.
              </label>
              <input
                type="text"
                placeholder="DL-01-20260012"
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                LICENSE EXPIRY DATE
              </label>
              <input
                type="date"
                value={form.licenseExpiry}
                onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none text-white [color-scheme:dark]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                EMERGENCY CONTACT
              </label>
              <input
                type="text"
                placeholder="+91 9000012345"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none placeholder:text-slate-600"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-bold text-slate-300 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.kycVerified}
                onChange={(e) => setForm({ ...form, kycVerified: e.target.checked })}
              />
              KYC Verified Rider
            </label>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 ml-1">
                VEHICLE INSURANCE EXPIRY
              </label>
              <input
                type="date"
                value={form.insuranceExpiry}
                onChange={(e) => setForm({ ...form, insuranceExpiry: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-950/50 border border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 outline-none text-white [color-scheme:dark]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-bold text-slate-300 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.backgroundVerified}
                onChange={(e) => setForm({ ...form, backgroundVerified: e.target.checked })}
              />
              Police / Background Checked
            </label>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-between items-center border-t border-slate-800/50 pt-6">
            <p className="text-xs text-slate-400 italic font-medium">
              Ensure all details are accurate before saving.
            </p>
            <button
              type="submit"
              className={`w-full sm:w-auto flex items-center justify-center gap-2 px-10 py-3.5 rounded-2xl font-bold transition-all active:scale-95 shadow-2xl cursor-pointer ${
                editId
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              }`}
            >
              {editId ? <FaEdit /> : <FaPlus />}
              {editId ? "Update User" : "Add Member"}
            </button>
          </div>
        </form>

        <div className="space-y-12 md:space-y-16">
          <UserSection
            title="Administrators"
            icon={<FaUserShield className="text-amber-500" />}
            users={admins}
            editHandler={editHandler}
            deleteHandler={deleteHandler}
            accentColor="border-t-amber-500"
          />

          <UserSection
            title="Delivery Fleet"
            icon={<FaMotorcycle className="text-emerald-500" />}
            users={delivery}
            editHandler={editHandler}
            deleteHandler={deleteHandler}
            accentColor="border-t-emerald-500"
          />

          {scorecard.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-6">
                <FaStar className="text-amber-400 text-xl" />
                <h3 className="text-2xl font-bold text-white tracking-wide">
                  Rider Performance Scorecard
                </h3>
                <div className="h-px flex-1 bg-gradient-to-r from-slate-800 to-transparent ml-4"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {scorecard.map((r) => (
                  <div
                    key={r._id}
                    className="p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-base font-black text-white">{r.name}</h4>
                        <p className="text-xs text-slate-400">
                          {r.vehicleType}
                          {r.vehicleNumber ? ` • ${r.vehicleNumber}` : ""}
                          {r.serviceZone ? ` • ${r.serviceZone}` : ""}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                          r.isAvailable
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {r.isAvailable ? "Online" : "Offline"}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center pt-2 border-t border-white/10">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Done</p>
                        <p className="text-sm font-black text-emerald-400">{r.deliveredCount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">SLA %</p>
                        <p className="text-sm font-black text-blue-400">{r.onTimeRate}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Rating</p>
                        <p className="text-sm font-black text-amber-400">
                          {r.avgRating ? `${r.avgRating}★` : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">COD Due</p>
                        <p className="text-sm font-black text-rose-300">₹{r.unsettledCod}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function UserSection({
  title,
  icon,
  users,
  editHandler,
  deleteHandler,
  accentColor,
}) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <span className="text-2xl drop-shadow-[0_0_8px_rgba(0,0,0,0.5)]">
          {icon}
        </span>
        <h3 className="text-2xl font-bold text-white tracking-wide">{title}</h3>
        <div className="h-px flex-1 bg-gradient-to-r from-slate-800 to-transparent ml-4"></div>
      </div>

      {users.length === 0 ? (
        <div className="text-slate-400 italic p-10 border-2 border-dashed border-slate-800/50 rounded-3xl text-center bg-slate-900/20">
          No active profiles found in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {users.map((u) => (
            <div
              key={u._id}
              className={`group bg-[#111827] border border-slate-800/80 hover:border-blue-500/30 p-6 rounded-[2rem] transition-all duration-500 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-t-4 ${accentColor}`}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 bg-slate-800/50 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all duration-500">
                  <FaUser className="text-xl" />
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${u.name}`}
                    onClick={() => editHandler(u)}
                    className="p-2.5 hover:bg-amber-500/10 text-slate-400 hover:text-amber-500 rounded-xl transition-colors"
                  >
                    <FaEdit size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${u.name}`}
                    onClick={() => deleteHandler(u._id)}
                    className="p-2.5 hover:bg-red-500/10 text-slate-400 hover:text-red-500 rounded-xl transition-colors"
                  >
                    <FaTrash size={16} />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-lg text-white group-hover:text-blue-400 transition-colors truncate">
                  {u.name}
                </h4>
                <p className="text-sm text-slate-400 flex items-center gap-2 truncate">
                  <FaEnvelope className="text-xs opacity-60 shrink-0" />
                  <span className="truncate">{u.email}</span>
                </p>
                {(u.phone || u.vehicleType || u.serviceZone) && (
                  <p className="text-xs text-slate-400 pt-1">
                    {u.vehicleType || "Bike"}
                    {u.vehicleNumber ? ` (${u.vehicleNumber})` : ""}
                    {u.serviceZone ? ` • ${u.serviceZone}` : ""}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-slate-800/50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`text-[10px] uppercase tracking-[0.15em] font-black px-2.5 py-1 rounded-full ${
                      u.kycVerified
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {u.kycVerified ? "KYC Verified" : "KYC Pending"}
                  </span>
                  {u.backgroundVerified && (
                    <span className="text-[10px] font-black uppercase px-2 py-1 rounded-full bg-cyan-500/15 text-cyan-300">
                      BGV OK
                    </span>
                  )}
                  {u.licenseExpiry && (new Date(u.licenseExpiry) - new Date()) / 86400000 < 30 && (
                    <span className="text-[10px] font-black uppercase px-2 py-1 rounded-full bg-rose-500/20 text-rose-300">
                      {new Date(u.licenseExpiry) < new Date() ? "DL Expired" : "DL Expiring"}
                    </span>
                  )}
                </div>
                {u.licenseNumber && (
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-[110px]">
                    {u.licenseNumber}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default UsersPage;
