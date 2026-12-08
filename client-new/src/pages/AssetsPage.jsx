import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Swal from "sweetalert2";
import { FiArchive, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";

function AssetsPage() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    assetTag: "",
    assetType: "Insulated Cooler Box",
    condition: "Good",
  });

  const loadAssets = useCallback(() => {
    API.get("/assets")
      .then(({ data }) => setAssets(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Assets load error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const createAsset = async (e) => {
    e.preventDefault();
    try {
      await API.post("/assets", form);
      setForm({ assetTag: "", assetType: "Insulated Cooler Box", condition: "Good" });
      loadAssets();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Asset Error",
        text: err.response?.data?.message || "Could not register asset.",
        background: "#0f172a",
        color: "#fff",
      });
    }
  };

  const transferHandler = async (asset) => {
    const isOut = asset.status !== "In Hub";
    if (isOut) {
      await API.put(`/assets/${asset._id}/transfer`, {
        status: "In Hub",
        note: "Returned & inspected at hub desk",
      });
      loadAssets();
      return;
    }

    const { value } = await Swal.fire({
      title: `Issue Asset ${asset.assetTag}`,
      html:
        '<select id="ast-status" class="swal2-select"><option value="Issued to Rider">Issue to Rider</option><option value="At Clinic">Deploy At Clinic</option></select>' +
        '<input id="ast-holder" class="swal2-input" placeholder="Rider or Clinic Name">' +
        '<input id="ast-ord" class="swal2-input" placeholder="Order ID (optional)">',
      showCancelButton: true,
      background: "#0f172a",
      color: "#fff",
      preConfirm: () => ({
        status: document.getElementById("ast-status").value,
        currentHolderName: document.getElementById("ast-holder").value,
        currentOrderId: document.getElementById("ast-ord").value,
      }),
    });
    if (!value?.currentHolderName) return;
    await API.put(`/assets/${asset._id}/transfer`, value);
    loadAssets();
  };

  const inHubCount = assets.filter((a) => a.status === "In Hub").length;
  const outCount = assets.filter((a) => ["Issued to Rider", "At Clinic"].includes(a.status)).length;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-16">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white flex items-center gap-3">
              <FiArchive className="text-cyan-400" /> Reusable Cold-Chain Assets
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Track insulated vaccine cooler boxes, gel bricks, and USB loggers across riders &amp; clinics.
            </p>
          </div>
          <div className="flex gap-2 text-xs font-black">
            <span className="px-3.5 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
              In Hub: {inHubCount}
            </span>
            <span className="px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
              Out in Field: {outCount}
            </span>
          </div>
        </div>

        <form
          onSubmit={createAsset}
          className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input
            type="text"
            required
            placeholder="Serial Tag (e.g. BOX-101)"
            value={form.assetTag}
            onChange={(e) => setForm({ ...form, assetTag: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white uppercase font-mono"
          />
          <select
            value={form.assetType}
            onChange={(e) => setForm({ ...form, assetType: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            {["Insulated Cooler Box", "Gel Ice Brick", "Data Logger", "Secure Tote"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={form.condition}
            onChange={(e) => setForm({ ...form, condition: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          >
            {["Good", "Needs Cleaning", "Damaged"].map((c) => (
              <option key={c} value={c}>
                Condition: {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase cursor-pointer"
          >
            <FiPlus size={14} /> Register Asset
          </button>
        </form>

        {loading ? (
          <PageSkeleton cards={3} rows={3} />
        ) : assets.length === 0 ? (
          <EmptyState
            icon={FiArchive}
            title="No Reusable Packaging Assets"
            description="Register serialized insulated cooler boxes or data loggers above to track custody."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((a) => (
              <div
                key={a._id}
                className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-base font-black text-cyan-300">
                      {a.assetTag}
                    </span>
                    <p className="text-white font-bold mt-0.5">{a.assetType}</p>
                    <p className="text-[11px] text-slate-400">Condition: {a.condition}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      a.status === "In Hub"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {a.status}
                  </span>
                </div>

                {a.currentHolderName && (
                  <p className="p-2.5 rounded-xl bg-slate-950/70 border border-white/5 text-slate-200">
                    Holder: <strong>{a.currentHolderName}</strong>{" "}
                    {a.currentOrderId ? `(#${a.currentOrderId})` : ""}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => transferHandler(a)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                      a.status === "In Hub"
                        ? "bg-violet-600 hover:bg-violet-500 text-white"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white"
                    }`}
                  >
                    <FiRefreshCw size={12} /> {a.status === "In Hub" ? "Issue Out" : "Check In Hub"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await API.delete(`/assets/${a._id}`);
                      loadAssets();
                    }}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-400 cursor-pointer"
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

export default AssetsPage;
