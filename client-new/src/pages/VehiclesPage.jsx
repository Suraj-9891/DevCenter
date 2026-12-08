import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiAlertTriangle, FiPlus, FiTool, FiTrash2, FiTruck } from "react-icons/fi";

const INITIAL_FORM = {
  plateNumber: "",
  vehicleType: "Bike",
  modelName: "",
  assignedRider: "",
  insuranceExpiry: "",
  pucExpiry: "",
  currentOdometerKm: "",
  nextServiceKm: 5000,
};

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (24 * 3600 * 1000));
};

function VehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [riders, setRiders] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const loadData = useCallback(() => {
    Promise.all([
      API.get("/vehicles"),
      API.get("/users/delivery-boys"),
      API.get("/vehicles/fuel-logs").catch(() => ({ data: [] })),
    ])
      .then(([vRes, rRes, fRes]) => {
        setVehicles(Array.isArray(vRes.data) ? vRes.data : []);
        setRiders(Array.isArray(rRes.data) ? rRes.data : []);
        setFuelLogs(Array.isArray(fRes.data) ? fRes.data : []);
      })
      .catch((err) => console.error("Vehicles fetch error:", err));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createVehicle = async (e) => {
    e.preventDefault();
    try {
      await API.post("/vehicles", form);
      setForm(INITIAL_FORM);
      loadData();
      Swal.fire({
        icon: "success",
        title: "Vehicle Registered",
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.response?.data?.message || "Failed to register vehicle.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const changeStatus = async (v, status) => {
    try {
      await API.put(`/vehicles/${v._id}`, { status });
      loadData();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const logService = async (v) => {
    const { value } = await Swal.fire({
      title: `Log Maintenance — ${v.plateNumber}`,
      html:
        '<input id="svc-note" class="swal2-input" placeholder="Service work (e.g. Oil + Brakes)">' +
        '<input id="svc-cost" type="number" class="swal2-input" placeholder="Cost ₹">' +
        `<input id="svc-odo" type="number" class="swal2-input" value="${v.currentOdometerKm || 0}" placeholder="Odometer km">`,
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
      preConfirm: () => ({
        note: document.getElementById("svc-note").value,
        cost: Number(document.getElementById("svc-cost").value) || 0,
        odometerKm: Number(document.getElementById("svc-odo").value) || v.currentOdometerKm,
      }),
    });
    if (!value?.note) return;
    try {
      await API.post(`/vehicles/${v._id}/service`, value);
      loadData();
    } catch (err) {
      console.error("Service log error:", err);
    }
  };

  const removeVehicle = async (id) => {
    try {
      await API.delete(`/vehicles/${id}`);
      loadData();
    } catch (err) {
      console.error("Delete vehicle error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiTruck className="text-cyan-400" /> Fleet Vehicle &amp; Maintenance Compliance
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor insurance/PUC expiry dates, odometer logs, and active maintenance status.
          </p>
        </div>

        <form
          onSubmit={createVehicle}
          className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Plate Number (e.g. MH12AB1234)"
            value={form.plateNumber}
            onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white uppercase"
          />
          <select
            value={form.vehicleType}
            onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          >
            {["Bike", "Scooter", "Van", "EV", "Other"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Model (e.g. Ather 450X / Activa)"
            value={form.modelName}
            onChange={(e) => setForm({ ...form, modelName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          />
          <select
            value={form.assignedRider}
            onChange={(e) => setForm({ ...form, assignedRider: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          >
            <option value="">Unassigned Rider</option>
            {riders.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400">Insurance Expiry</label>
            <input
              type="date"
              value={form.insuranceExpiry}
              onChange={(e) => setForm({ ...form, insuranceExpiry: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400">PUC Expiry</label>
            <input
              type="date"
              value={form.pucExpiry}
              onChange={(e) => setForm({ ...form, pucExpiry: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400">Odometer (km)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={form.currentOdometerKm}
              onChange={(e) => setForm({ ...form, currentOdometerKm: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              <FiPlus size={14} /> Add Vehicle
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {vehicles.map((v) => {
            const insDays = daysUntil(v.insuranceExpiry);
            const pucDays = daysUntil(v.pucExpiry);
            const expiringSoon =
              (insDays !== null && insDays <= 30) || (pucDays !== null && pucDays <= 30);

            return (
              <div
                key={v._id}
                className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-lg font-black text-white">{v.plateNumber}</p>
                    <p className="text-xs text-slate-400">
                      {v.vehicleType} {v.modelName ? `• ${v.modelName}` : ""}
                    </p>
                  </div>
                  <select
                    value={v.status}
                    onChange={(e) => changeStatus(v, e.target.value)}
                    className="px-2.5 py-1 rounded-xl bg-slate-950 border border-white/15 text-[11px] font-bold text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="In Service">In Service</option>
                    <option value="Grounded">Grounded</option>
                  </select>
                </div>

                {expiringSoon && (
                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                    <FiAlertTriangle size={14} /> Document renewal due within 30 days
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950/70">
                    <p className="text-[10px] text-slate-400">Assigned Rider</p>
                    <p className="font-bold text-white truncate">
                      {v.assignedRider?.name || "Pool Vehicle"}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70">
                    <p className="text-[10px] text-slate-400">Odometer</p>
                    <p className="font-bold text-cyan-300">
                      {(v.currentOdometerKm || 0).toLocaleString()} km
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70">
                    <p className="text-[10px] text-slate-400">Insurance</p>
                    <p className="font-semibold text-slate-200">
                      {v.insuranceExpiry ? new Date(v.insuranceExpiry).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70">
                    <p className="text-[10px] text-slate-400">PUC Valid</p>
                    <p className="font-semibold text-slate-200">
                      {v.pucExpiry ? new Date(v.pucExpiry).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => logService(v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-300 text-xs font-bold cursor-pointer"
                  >
                    <FiTool size={12} /> Log Service ({v.maintenanceLogs?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => removeVehicle(v._id)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-white/10 space-y-4">
          <h2 className="text-xl font-black text-white">
            Fleet Fuel &amp; EV Battery Swap Ledger ({fuelLogs.length})
          </h2>
          {fuelLogs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No fuel refills or EV battery swaps logged by riders yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {fuelLogs.map((fl) => (
                <div
                  key={fl._id}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      <span className="font-mono text-cyan-300 mr-1.5">{fl.vehiclePlate}</span>
                      • {fl.logType}
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      {fl.riderName} • {fl.odometerKm} km • ₹{Number(fl.amountPaid || 0).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await API.delete(`/vehicles/fuel-logs/${fl._id}`);
                      loadData();
                    }}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                    aria-label="Delete fuel log"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default VehiclesPage;
