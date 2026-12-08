import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import API from "../services/api";
import { setCredentials } from "../redux/authSlice";
import Swal from "sweetalert2";
import { FiLock, FiMapPin, FiPhone, FiTruck, FiUser, FiX } from "react-icons/fi";

function ProfileModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);

  const [form, setForm] = useState({
    name: userInfo?.name || "",
    phone: userInfo?.phone || "",
    vehicleType: userInfo?.vehicleType || "Bike",
    vehicleNumber: userInfo?.vehicleNumber || "",
    serviceZone: userInfo?.serviceZone || "",
    currentPassword: "",
    newPassword: "",
  });
  const [saving, setSaving] = useState(false);

  if (!isOpen || !userInfo) return null;

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { data } = await API.put("/users/profile", form);
      dispatch(
        setCredentials({
          ...userInfo,
          ...(data.user || {}),
        })
      );
      Swal.fire({
        icon: "success",
        title: "Profile Updated",
        timer: 1800,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      onClose();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.response?.data?.message || "Could not update profile.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submitHandler}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0b1120] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-violet-400 font-bold">
              Account &amp; Fleet Profile
            </p>
            <h3 className="text-lg font-black text-white">{userInfo.email}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <FiUser size={11} /> Full Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <FiPhone size={11} /> Phone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 9876543210"
              className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <FiTruck size={11} /> Vehicle Type
            </label>
            <select
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
              className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            >
              <option value="Bike">Bike</option>
              <option value="Scooter">Scooter</option>
              <option value="EV">EV</option>
              <option value="Van">Van</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400">
              Vehicle Number
            </label>
            <input
              type="text"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
              placeholder="e.g. BR-01-AB-1234"
              className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <FiMapPin size={11} /> Primary Zone / City
            </label>
            <input
              type="text"
              value={form.serviceZone}
              onChange={(e) => setForm({ ...form, serviceZone: e.target.value })}
              placeholder="e.g. Patna Central, 800001"
              className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 space-y-3">
          <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
            <FiLock size={11} /> Change Password (Optional)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              placeholder="Current Password"
              className="px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
            <input
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              placeholder="New Password"
              className="px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProfileModal;
