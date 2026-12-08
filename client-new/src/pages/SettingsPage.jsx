import React, { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Swal from "sweetalert2";
import { FiGlobe, FiMapPin, FiPlus, FiRadio, FiSave, FiSend, FiSettings, FiTrash2 } from "react-icons/fi";

function SettingsPage() {
  const [form, setForm] = useState({
    hubName: "HubCenter Logistics",
    hubAddress: "",
    supportPhone: "",
    gstPercent: 5,
    normalSlaHours: 6,
    urgentSlaHours: 2,
    defaultCommission: 30,
    defaultUrgentBonus: 15,
    maxCodHoldLimit: 25000,
    surgeConfig: { enabled: false, label: "Weather / Peak Surge", fee: 0 },
    dailyCutoffHour: 20,
    holidayDates: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notices, setNotices] = useState([]);
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    message: "",
    severity: "info",
    audience: "all",
  });
  const [postingNotice, setPostingNotice] = useState(false);
  const [branches, setBranches] = useState([]);
  const [branchForm, setBranchForm] = useState({ code: "", name: "", city: "" });
  const [webhooks, setWebhooks] = useState([]);
  const [hookForm, setHookForm] = useState({
    name: "",
    targetUrl: "",
    events: ["order:created", "order:delivered"],
  });

  const loadNotices = async () => {
    try {
      const { data } = await API.get("/notices/active");
      setNotices(Array.isArray(data) ? data : []);
    } catch {
      // ignore optional notices load error
    }
  };

  useEffect(() => {
    Promise.allSettled([
      API.get("/settings"),
      API.get("/notices/active"),
      API.get("/branches"),
      API.get("/webhooks"),
    ])
      .then(([settingsRes, noticesRes, brRes, whRes]) => {
        if (settingsRes.status === "fulfilled" && settingsRes.value?.data) {
          const data = settingsRes.value.data;
          setForm({
            hubName: data.hubName || "HubCenter Logistics",
            hubAddress: data.hubAddress || "",
            supportPhone: data.supportPhone || "",
            gstPercent: data.gstPercent ?? 5,
            normalSlaHours: data.normalSlaHours ?? 6,
            urgentSlaHours: data.urgentSlaHours ?? 2,
            defaultCommission: data.defaultCommission ?? 30,
            defaultUrgentBonus: data.defaultUrgentBonus ?? 15,
            maxCodHoldLimit: data.maxCodHoldLimit ?? 25000,
            surgeConfig: {
              enabled: Boolean(data.surgeConfig?.enabled),
              label: data.surgeConfig?.label || "Weather / Peak Surge",
              fee: Number(data.surgeConfig?.fee) || 0,
            },
            dailyCutoffHour: data.dailyCutoffHour ?? 20,
            holidayDates: Array.isArray(data.holidayDates) ? data.holidayDates.join(", ") : "",
          });
        }
        if (noticesRes.status === "fulfilled" && Array.isArray(noticesRes.value?.data)) {
          setNotices(noticesRes.value.data);
        }
        if (brRes.status === "fulfilled" && Array.isArray(brRes.value?.data)) {
          setBranches(brRes.value.data);
        }
        if (whRes.status === "fulfilled" && Array.isArray(whRes.value?.data)) {
          setWebhooks(whRes.value.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const postNoticeHandler = async (e) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.message.trim()) return;
    try {
      setPostingNotice(true);
      await API.post("/notices", noticeForm);
      setNoticeForm({ title: "", message: "", severity: "info", audience: "all" });
      await loadNotices();
      Swal.fire({
        icon: "success",
        title: "Broadcast Sent",
        timer: 1500,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Broadcast Failed",
        text: err.response?.data?.message || "Could not post notice.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setPostingNotice(false);
    }
  };

  const deleteNoticeHandler = async (id) => {
    try {
      await API.delete(`/notices/${id}`);
      await loadNotices();
    } catch {
      // ignore delete failure
    }
  };

  const saveHandler = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await API.put("/settings", form);
      Swal.fire({
        icon: "success",
        title: "Hub Settings Saved",
        timer: 1500,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.response?.data?.message || "Could not save settings.",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-4xl mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        <div className="border-b border-white/10 pb-6">
          <h2 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-3">
            <FiSettings className="text-violet-400" /> Hub Settings &amp; SLA Rules
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Configure hub branding, GST percentage, SLA deadlines, and default rider payout rates
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading settings...</p>
        ) : (
          <form
            onSubmit={saveHandler}
            className="bg-slate-900/50 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 text-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Hub Brand Name</label>
                <input
                  type="text"
                  required
                  value={form.hubName}
                  onChange={(e) => setForm({ ...form, hubName: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Support Phone / WhatsApp</label>
                <input
                  type="text"
                  value={form.supportPhone}
                  onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-400">Warehouse Address</label>
                <input
                  type="text"
                  value={form.hubAddress}
                  onChange={(e) => setForm({ ...form, hubAddress: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">GST Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  max="28"
                  value={form.gstPercent}
                  onChange={(e) => setForm({ ...form, gstPercent: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Normal SLA (Hours)</label>
                <input
                  type="number"
                  min="1"
                  value={form.normalSlaHours}
                  onChange={(e) => setForm({ ...form, normalSlaHours: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Urgent SLA (Hours)</label>
                <input
                  type="number"
                  min="1"
                  value={form.urgentSlaHours}
                  onChange={(e) => setForm({ ...form, urgentSlaHours: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Default Commission (₹/Drop)</label>
                <input
                  type="number"
                  min="0"
                  value={form.defaultCommission}
                  onChange={(e) => setForm({ ...form, defaultCommission: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">
                  Max COD Hold Cap / Rider (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.maxCodHoldLimit}
                  onChange={(e) => setForm({ ...form, maxCodHoldLimit: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-amber-300 uppercase">
                      Dynamic Surge / Weather Surcharge
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Adds optional flat emergency surcharge during heavy rain or night rush.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.surgeConfig?.enabled)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          surgeConfig: {
                            ...form.surgeConfig,
                            enabled: e.target.checked,
                          },
                        })
                      }
                    />
                    Enable Surge
                  </label>
                </div>
                {form.surgeConfig?.enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={form.surgeConfig.label}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          surgeConfig: { ...form.surgeConfig, label: e.target.value },
                        })
                      }
                      placeholder="Surcharge Label"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-white text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      value={form.surgeConfig.fee}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          surgeConfig: { ...form.surgeConfig, fee: e.target.value },
                        })
                      }
                      placeholder="Fee (₹)"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-white text-xs"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">
                  Same-Day Dispatch Cutoff Hour (0–23)
                </label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={form.dailyCutoffHour}
                  onChange={(e) => setForm({ ...form, dailyCutoffHour: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">
                  Hub Holiday Dates (YYYY-MM-DD comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="2026-01-26, 2026-08-15"
                  value={form.holidayDates}
                  onChange={(e) => setForm({ ...form, holidayDates: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              <FiSave size={15} /> {saving ? "Saving..." : "Save Configuration"}
            </button>
          </form>
        )}

        <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FiRadio className="text-amber-400" /> Hub Broadcast Announcements
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Push real-time operational alerts (weather, cutoffs, vaccine dispatch) across portals.
            </p>
          </div>

          <form onSubmit={postNoticeHandler} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Notice title (e.g. Heavy Rain Delay)"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noticeForm.severity}
                onChange={(e) => setNoticeForm({ ...noticeForm, severity: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm text-white"
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="urgent">Urgent / Critical</option>
              </select>
              <select
                value={noticeForm.audience}
                onChange={(e) => setNoticeForm({ ...noticeForm, audience: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm text-white"
              >
                <option value="all">All Staff</option>
                <option value="delivery">Riders Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Announcement message..."
              value={noticeForm.message}
              onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })}
              className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-sm text-white"
            />
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={postingNotice}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase cursor-pointer"
              >
                <FiRadio size={14} /> {postingNotice ? "Broadcasting..." : "Send Broadcast"}
              </button>
            </div>
          </form>

          {notices.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              {notices.map((n) => (
                <div
                  key={n._id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/70 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-white">{n.title}</span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-white/10 text-slate-300">
                        {n.severity} • {n.audience}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{n.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteNoticeHandler(n._id)}
                    title="Retire Notice"
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer shrink-0"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Multi-Hub Branches */}
        <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <FiMapPin className="text-emerald-400" /> Multi-Hub Branches
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const { data } = await API.post("/branches", branchForm);
                setBranches((prev) => [...prev, data]);
                setBranchForm({ code: "", name: "", city: "" });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Branch Error",
                  text: err.response?.data?.message || "Failed to add branch.",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
          >
            <input
              type="text"
              required
              placeholder="Code (e.g. NORTH)"
              value={branchForm.code}
              onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white uppercase font-mono"
            />
            <input
              type="text"
              required
              placeholder="Branch Name"
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="text"
              placeholder="City"
              value={branchForm.city}
              onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase cursor-pointer"
            >
              <FiPlus size={14} /> Add Branch
            </button>
          </form>
          {branches.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => (
                <div
                  key={b._id}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs"
                >
                  <span className="font-mono font-black text-emerald-300">{b.code}</span>
                  <span className="text-white">{b.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await API.delete(`/branches/${b._id}`);
                      setBranches((prev) => prev.filter((x) => x._id !== b._id));
                    }}
                    className="text-rose-400 cursor-pointer"
                  >
                    <FiTrash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Outbound ERP Webhooks */}
        <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <FiGlobe className="text-cyan-400" /> Outbound HMAC Webhooks
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const { data } = await API.post("/webhooks", hookForm);
                setWebhooks((prev) => [data, ...prev]);
                setHookForm({ name: "", targetUrl: "", events: ["order:created", "order:delivered"] });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Webhook Error",
                  text: err.response?.data?.message || "Failed to add webhook.",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <input
              type="text"
              required
              placeholder="Integration Name (e.g. Clinic ERP)"
              value={hookForm.name}
              onChange={(e) => setHookForm({ ...hookForm, name: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <input
              type="url"
              required
              placeholder="https://erp.example.com/webhook"
              value={hookForm.targetUrl}
              onChange={(e) => setHookForm({ ...hookForm, targetUrl: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase cursor-pointer"
            >
              <FiPlus size={14} /> Add Webhook
            </button>
          </form>
          {webhooks.length > 0 && (
            <div className="space-y-2">
              {webhooks.map((w) => (
                <div
                  key={w._id}
                  className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white">{w.name}</p>
                    <p className="font-mono text-[11px] text-slate-400 truncate">{w.targetUrl}</p>
                    <p className="text-[10px] font-mono text-cyan-300 mt-0.5">
                      Secret: {w.secret} {w.lastStatus ? `• Last: ${w.lastStatus}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const { data } = await API.post(`/webhooks/${w._id}/test`);
                        setWebhooks((prev) =>
                          prev.map((x) => (x._id === w._id ? data.webhook : x))
                        );
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                    >
                      <FiSend size={12} /> Test Ping
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await API.delete(`/webhooks/${w._id}`);
                        setWebhooks((prev) => prev.filter((x) => x._id !== w._id));
                      }}
                      className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
