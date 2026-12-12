import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import API from "../services/api";
import Navbar from "../components/Navbar";
import LiveCameraScanner from "../components/LiveCameraScanner";
import EmptyState from "../components/ui/EmptyState";
import {
  FiAlertTriangle,
  FiBox,
  FiCamera,
  FiCheckCircle,
  FiClock,
  FiExternalLink,
  FiLayers,
  FiPackage,
  FiPlay,
  FiSquare,
  FiThermometer,
  FiTruck,
  FiX,
} from "react-icons/fi";

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  background: "#0f172a",
  color: "#f8fafc",
});

function DeliveryScannerPage() {
  const [scannerActive, setScannerActive] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lastCode, setLastCode] = useState("");
  const [result, setResult] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [history, setHistory] = useState([]);
  const [pickingOrderId, setPickingOrderId] = useState("");
  const [scanMode, setScanMode] = useState("lookup"); // "lookup" | "batch"
  const [batchQueue, setBatchQueue] = useState([]);
  const [batchDispatching, setBatchDispatching] = useState(false);
  const [batchSummary, setBatchSummary] = useState(null);

  const handleBatchScan = useCallback((rawCode) => {
    const code = (rawCode || "").toString().trim();
    if (!code) return;
    setBatchQueue((prev) => {
      if (prev.some((c) => c.toUpperCase() === code.toUpperCase())) {
        Toast.fire({ icon: "info", title: `Already in batch: ${code}` });
        return prev;
      }
      Toast.fire({ icon: "success", title: `Added ${code} to Hub Bag` });
      return [code, ...prev];
    });
  }, []);

  const handleDispatchBatch = async () => {
    if (batchQueue.length === 0) return;
    setBatchDispatching(true);
    setBatchSummary(null);
    try {
      const { data } = await API.post("/delivery/pickup-scan-batch", {
        codes: batchQueue,
      });
      setBatchSummary(data);
      Toast.fire({
        icon: data?.updatedCount > 0 ? "success" : "warning",
        title: data?.message || "Batch processed",
      });
      if (data?.updatedCount > 0) {
        setBatchQueue((prev) =>
          prev.filter((c) => !data.updatedOrderIds?.includes(c))
        );
      }
    } catch (err) {
      Toast.fire({
        icon: "error",
        title: err.response?.data?.message || "Batch hub scan failed",
      });
    } finally {
      setBatchDispatching(false);
    }
  };

  const lookupCode = useCallback(async (rawCode) => {
    const code = (rawCode || "").toString().trim();
    if (!code) return;

    setLastCode(code);
    setLookupError("");
    setLookupLoading(true);

    try {
      const { data } = await API.get("/inventory/scan-lookup", {
        params: { code },
      });
      setResult(data);
      setHistory((prev) => {
        const next = [
          {
            code,
            matched: Boolean(data?.matched),
            title:
              data?.product?.name ||
              data?.matchedOrders?.[0]?.orderId ||
              "No database match",
            time: new Date().toLocaleTimeString(),
          },
          ...prev.filter((item) => item.code !== code),
        ];
        return next.slice(0, 8);
      });

      if (data?.matched) {
        Toast.fire({
          icon: "success",
          title: data.product
            ? `Found Product: ${data.product.name}`
            : `Found Order: ${data.matchedOrders?.[0]?.orderId || code}`,
        });
      } else {
        Toast.fire({
          icon: "warning",
          title: `No product or order matched "${code}"`,
        });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Network error looking up barcode. Check connection and try again.";
      setLookupError(msg);
      Toast.fire({ icon: "error", title: msg });
    } finally {
      setLookupLoading(false);
    }
  }, []);

  const handleToggleCamera = () => {
    if (scannerActive) {
      setScannerActive(false);
    } else {
      setSessionKey((k) => k + 1);
      setScannerActive(true);
    }
  };

  const handlePickupOrder = async (orderId) => {
    setPickingOrderId(orderId);
    try {
      const { data } = await API.post("/delivery/pickup-scan", { code: orderId });
      Toast.fire({
        icon: "success",
        title: data?.message || `${orderId} Out for Delivery`,
      });
      await lookupCode(orderId);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Hub Pickup Failed",
        text: err.response?.data?.message || "Could not update parcel status",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setPickingOrderId("");
    }
  };

  const product = result?.product || null;
  const extraProducts = Array.isArray(result?.products)
    ? result.products.filter((p) => p._id !== product?._id)
    : [];
  const matchedOrders = Array.isArray(result?.matchedOrders)
    ? result.matchedOrders
    : [];

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-24 lg:pb-12">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Header & Start/Close Camera Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase tracking-widest mb-2">
              <FiCamera size={12} /> Field Barcode &amp; Parcel Verification
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Product &amp; Parcel Scanner
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Point your rear camera at medicine SKU barcodes, batch codes, seal numbers, or parcel QR tags.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
              <button
                type="button"
                onClick={() => setScanMode("lookup")}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  scanMode === "lookup"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Single Lookup
              </button>
              <button
                type="button"
                onClick={() => setScanMode("batch")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  scanMode === "batch"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <FiLayers size={13} /> Batch Bag Scan ({batchQueue.length})
              </button>
            </div>
            <button
              type="button"
              onClick={handleToggleCamera}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider cursor-pointer transition shadow-lg ${
                scannerActive
                  ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20"
                  : "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 shadow-amber-500/25"
              }`}
            >
              {scannerActive ? (
                <>
                  <FiSquare size={14} /> Close Camera
                </>
              ) : (
                <>
                  <FiPlay size={14} /> Start Scanning
                </>
              )}
            </button>
            <Link
              to="/delivery/orders"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-bold"
            >
              <FiTruck size={14} /> My Tasks
            </Link>
          </div>
        </div>

        {/* Main 2-Column Mobile-First Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Camera Column */}
          <div className="lg:col-span-6 bg-slate-900/70 border border-white/10 rounded-3xl p-4 sm:p-5 shadow-2xl">
            <LiveCameraScanner
              key={sessionKey}
              active={scannerActive}
              onScan={scanMode === "batch" ? handleBatchScan : lookupCode}
              placeholder={
                scanMode === "batch"
                  ? "Scan or enter Order ID / Seal No. to queue..."
                  : "Search SKU, Batch No., Seal, or Order ID..."
              }
              instructionText={
                scanMode === "batch"
                  ? "Batch Mode: Scan multiple Hub Bag parcels continuously"
                  : "Scan medicine barcode or parcel QR code"
              }
              submitLabel={scanMode === "batch" ? "Queue" : "Search"}
            />
          </div>

          {/* Scanned Result & Batch Queue Column */}
          <div className="lg:col-span-6 space-y-5">
            {scanMode === "batch" && (
              <div className="bg-slate-900/70 border border-cyan-500/30 rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                    <FiLayers /> Batch Hub Bag Queue ({batchQueue.length})
                  </h2>
                  {batchQueue.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBatchQueue([])}
                      className="text-xs font-bold text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {batchQueue.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Scan multiple parcel QR codes or enter Order IDs / Seals to dispatch your whole delivery bag Out for Delivery at once.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {batchQueue.map((code) => (
                      <span
                        key={code}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-cyan-500/30 font-mono text-xs font-bold text-white"
                      >
                        {code}
                        <button
                          type="button"
                          aria-label={`Remove ${code}`}
                          onClick={() =>
                            setBatchQueue((prev) => prev.filter((c) => c !== code))
                          }
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <FiX size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  disabled={batchDispatching || batchQueue.length === 0}
                  onClick={handleDispatchBatch}
                  className="w-full min-h-[44px] py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer transition"
                >
                  {batchDispatching
                    ? "Dispatching Batch..."
                    : `Dispatch ${batchQueue.length} Parcel(s) Out for Delivery`}
                </button>

                {batchSummary && (
                  <div className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs space-y-1">
                    <p className="font-bold text-emerald-300">{batchSummary.message}</p>
                    {batchSummary.notFoundCount > 0 && (
                      <p className="text-amber-300">
                        {batchSummary.notFoundCount} code(s) did not match your assigned orders.
                      </p>
                    )}
                    {batchSummary.skipped?.length > 0 && (
                      <p className="text-slate-400">
                        Skipped: {batchSummary.skipped.map((s) => `${s.orderId} (${s.reason})`).join(", ")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="bg-slate-900/70 border border-white/10 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <FiBox className="text-violet-400" />
                  Scanned Lookup Result
                </h2>
                {lastCode && (
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-amber-300">
                    {lastCode}
                  </span>
                )}
              </div>

              {lookupLoading ? (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-400">
                  <div className="w-9 h-9 rounded-full border-2 border-violet-500/20 border-t-violet-400 animate-spin" />
                  <p className="text-xs font-bold">Looking up database record...</p>
                </div>
              ) : lookupError ? (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2.5">
                  <FiAlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <p className="font-bold">Lookup Request Failed</p>
                    <p className="text-rose-200/80 mt-0.5">{lookupError}</p>
                  </div>
                </div>
              ) : !result ? (
                <EmptyState
                  icon={FiCamera}
                  title="Ready to Scan"
                  description="Tap Start Scanning to open your camera preview, upload a barcode photo, or type a medicine SKU / Order ID."
                />
              ) : !result.matched ? (
                <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 text-sm font-black">
                    <FiAlertTriangle size={16} /> Product or Parcel Not Found
                  </div>
                  <p className="text-xs text-slate-300">
                    No inventory SKU, batch number, or assigned order matched{" "}
                    <span className="font-mono font-bold text-white">{result.code}</span>.
                    Verify the label or try manual search.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Matched Medicine Product */}
                  {product && (
                    <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                              <FiCheckCircle size={11} /> Product Found
                            </span>
                            <span className="font-mono text-[11px] font-bold text-cyan-300">
                              SKU: {product.sku}
                            </span>
                          </div>
                          <h3 className="text-lg font-black text-white">{product.name}</h3>
                          <p className="text-xs text-slate-400">
                            {product.category || "General"}
                            {product.manufacturer ? ` • ${product.manufacturer}` : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-black text-emerald-300">
                            ₹{Number(product.unitPrice || 0).toFixed(2)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Stock: <span className="font-bold text-white">{product.stockQty ?? 0}</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-white/5">
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Batch No.</p>
                          <p className="font-mono font-bold text-white mt-0.5">
                            {product.batchNumber || "—"}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-white/5">
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Expiry</p>
                          <p className="font-bold text-white mt-0.5">
                            {product.expiryDate
                              ? new Date(product.expiryDate).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-white/5 col-span-2 sm:col-span-1">
                          <p className="text-[10px] text-slate-400 uppercase font-bold">HSN Code</p>
                          <p className="font-mono font-bold text-white mt-0.5">
                            {product.hsnCode || "3004"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {product.requiresColdChain && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold">
                            <FiThermometer size={12} /> 2–8°C Cold Chain
                          </span>
                        )}
                        {product.requiresPrescription && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-[11px] font-bold">
                            Rx Required
                          </span>
                        )}
                        {product.isQuarantined && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-black">
                            <FiAlertTriangle size={12} /> QUARANTINED — DO NOT DELIVER
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Related Product Matches */}
                  {extraProducts.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Additional Matching Items ({extraProducts.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {extraProducts.slice(0, 4).map((it) => (
                          <button
                            key={it._id}
                            type="button"
                            onClick={() => lookupCode(it.sku)}
                            className="text-left p-3 rounded-xl bg-slate-950/70 border border-white/10 hover:border-violet-500/40 text-xs cursor-pointer"
                          >
                            <p className="font-bold text-white truncate">{it.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {it.sku} • ₹{Number(it.unitPrice || 0).toFixed(2)} • Qty {it.stockQty}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matched Delivery Orders */}
                  {matchedOrders.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <FiPackage size={12} /> Matched Delivery Parcel ({matchedOrders.length})
                      </p>
                      {matchedOrders.map((ord) => (
                        <div
                          key={ord.orderId}
                          className="p-4 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-sm font-black text-white">
                              #{ord.orderId}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-[11px]">
                              {ord.orderStatus}
                            </span>
                          </div>
                          <p className="font-bold text-slate-200">
                            {ord.customerName} • ₹{Number(ord.totalAmount || 0).toFixed(2)} ({ord.paymentMethod})
                          </p>
                          <p className="text-slate-400">
                            {ord.address}, {ord.city} {ord.zipCode}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {ord.orderStatus === "Assigned" && (
                              <button
                                type="button"
                                disabled={pickingOrderId === ord.orderId}
                                onClick={() => handlePickupOrder(ord.orderId)}
                                className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black text-[11px] uppercase cursor-pointer disabled:opacity-50"
                              >
                                {pickingOrderId === ord.orderId
                                  ? "Updating..."
                                  : "Mark Out for Delivery"}
                              </button>
                            )}
                            <Link
                              to="/delivery/orders"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px]"
                            >
                              Open in My Tasks <FiExternalLink size={12} />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Session Scan History */}
            {history.length > 0 && (
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-4 sm:p-5 space-y-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FiClock size={12} /> Recent Session Scans
                </p>
                <div className="space-y-2">
                  {history.map((item) => (
                    <button
                      key={`${item.code}-${item.time}`}
                      type="button"
                      onClick={() => lookupCode(item.code)}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-white/5 hover:border-white/20 text-left text-xs cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-white truncate">{item.code}</p>
                        <p className="text-[11px] text-slate-400 truncate">{item.title}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          item.matched
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {item.matched ? "Matched" : "Not Found"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeliveryScannerPage;
