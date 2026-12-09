import React, { useRef, useState } from "react";
import { FiCamera, FiCheckCircle, FiTrash2, FiX } from "react-icons/fi";
import { compressImageFile } from "../utils/imageCompress";

function PodCaptureForm({
  orderId,
  mode = "COD",
  totalAmount = 0,
  requiresPrescription = false,
  requiresColdChain = false,
  prescriptionRef = "",
  sealNumber = "",
  onClose,
  onConfirm,
}) {
  const [proofImageUrl, setProofImageUrl] = useState("");
  const [hasSignature, setHasSignature] = useState(false);
  const [rxVerified, setRxVerified] = useState(false);
  const [coldChainIntact, setColdChainIntact] = useState(false);
  const [sealVerified, setSealVerified] = useState(false);
  const [deliveryTempC, setDeliveryTempC] = useState("");
  const [dropMode, setDropMode] = useState("Hand-to-Recipient");
  const [enableSplit, setEnableSplit] = useState(false);
  const [cashAmount, setCashAmount] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [complianceError, setComplianceError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const canvasRef = useRef(null);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
    setHasSignature(true);
  };

  const moveDraw = (e) => {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const stopDraw = () => {
    setDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProofImageUrl(compressed);
    } catch (err) {
      console.error("Failed to process image:", err);
    }
  };

  const handleSubmit = (skipProof = false) => {
    if (sealNumber && !sealVerified) {
      setComplianceError(`Please verify Tamper-Evident Security Seal (${sealNumber}) first.`);
      return;
    }
    if (requiresPrescription && !rxVerified) {
      setComplianceError("Please confirm Prescription (Rx) check before completing delivery.");
      return;
    }
    if (requiresColdChain && !coldChainIntact) {
      setComplianceError("Please confirm Cold-Chain gel pack temperature integrity.");
      return;
    }

    let splitPayment = null;
    if (mode === "COD" && enableSplit) {
      const cashNum = Math.max(0, Number(cashAmount) || 0);
      const upiNum = Math.max(0, Number(upiAmount) || 0);
      if (cashNum + upiNum <= 0) {
        setComplianceError("Enter valid Cash and UPI split amounts.");
        return;
      }
      splitPayment = {
        cashAmount: cashNum,
        upiAmount: upiNum,
        upiRef: upiRef.trim(),
      };
    }

    setComplianceError("");
    const complianceChecks = {
      rxVerified,
      coldChainIntact,
    };
    const parsedTemp =
      deliveryTempC === "" || Number.isNaN(Number(deliveryTempC))
        ? null
        : Number(deliveryTempC);

    const finalize = (deliveryGeo = null) => {
      const sig =
        !skipProof && hasSignature && canvasRef.current
          ? canvasRef.current.toDataURL("image/png")
          : "";
      onConfirm({
        proofImageUrl: skipProof ? "" : proofImageUrl,
        signatureData: sig,
        complianceChecks,
        deliveryTempC: parsedTemp,
        dropMode,
        deliveryGeo,
        ...(sealNumber ? { sealVerifiedAtDelivery: Boolean(sealVerified) } : {}),
        ...(splitPayment ? { splitPayment } : {}),
      });
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          finalize({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyM: Math.round(pos.coords.accuracy || 0),
          }),
        () => finalize(null),
        { enableHighAccuracy: false, timeout: 1500 }
      );
    } else {
      finalize(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-violet-400 font-bold">
              Proof of Delivery (Optional)
            </p>
            <h3 className="text-lg font-black text-white">Order #{orderId}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close POD modal"
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={16} />
          </button>
        </div>

        {/* Photo Proof */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 block">
            Handover / Prescription Photo
          </label>
          <label className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 border border-dashed border-violet-500/40 text-violet-300 hover:bg-slate-800 cursor-pointer text-xs font-bold">
            <FiCamera size={16} />
            <span>{proofImageUrl ? "Retake / Change Photo" : "Capture or Upload Photo"}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </label>
          {proofImageUrl && (
            <div className="relative rounded-2xl overflow-hidden border border-white/10">
              <img
                src={proofImageUrl}
                alt="Delivery Proof"
                className="w-full max-h-40 object-cover"
              />
              <button
                type="button"
                onClick={() => setProofImageUrl("")}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-rose-400 hover:text-white cursor-pointer"
              >
                <FiTrash2 size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Digital Signature */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-300">
              Customer Digital Signature
            </label>
            <button
              type="button"
              onClick={clearSignature}
              className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
            >
              Clear Signature
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={380}
            height={140}
            onMouseDown={startDraw}
            onMouseMove={moveDraw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
            onTouchStart={startDraw}
            onTouchMove={moveDraw}
            onTouchEnd={stopDraw}
            className="w-full h-32 rounded-2xl bg-slate-950 border border-white/15 touch-none cursor-crosshair"
          />
        </div>

        {/* Drop Mode */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-300 block">
            Drop Mode &amp; Geo-Stamp Verification
          </label>
          <select
            value={dropMode}
            onChange={(e) => setDropMode(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-white/15 text-xs text-white"
          >
            <option value="Hand-to-Recipient">Hand-to-Recipient (Standard)</option>
            <option value="Pharmacy Reception">Pharmacy / Hospital Reception</option>
            <option value="Security Gate">Security Gate Desk</option>
            <option value="Left at Door">Contactless — Left at Door</option>
          </select>
        </div>

        {/* Optional Split Cash + UPI Collection (for COD) */}
        {mode === "COD" && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2.5">
            <label className="flex items-center justify-between text-xs font-bold text-amber-200 cursor-pointer">
              <span>Split Cash + UPI Collection (Order: ₹{totalAmount})</span>
              <input
                type="checkbox"
                checked={enableSplit}
                onChange={(e) => setEnableSplit(e.target.checked)}
                className="accent-amber-400"
              />
            </label>
            {enableSplit && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Cash ₹"
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="UPI ₹"
                  value={upiAmount}
                  onChange={(e) => setUpiAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="UPI Ref / UTR (Optional)"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
                />
              </div>
            )}
          </div>
        )}

        {sealNumber && (
          <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-violet-500/10 border border-violet-500/30 text-xs text-violet-200 cursor-pointer">
            <input
              type="checkbox"
              checked={sealVerified}
              onChange={(e) => {
                setSealVerified(e.target.checked);
                setComplianceError("");
              }}
            />
            <span>
              Confirmed Tamper-Evident Security Seal (<strong className="font-mono">{sealNumber}</strong>) intact at handover
            </span>
          </label>
        )}

        {(requiresPrescription || requiresColdChain) && (
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-cyan-300 font-black">
              Medical Compliance Checklist
            </p>
            {prescriptionRef && (
              <p className="text-[11px] text-slate-300 font-mono">
                Rx Ref: {prescriptionRef}
              </p>
            )}
            {requiresPrescription && (
              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rxVerified}
                  onChange={(e) => {
                    setRxVerified(e.target.checked);
                    setComplianceError("");
                  }}
                />
                Verified original prescription (Rx) at handover
              </label>
            )}
            {requiresColdChain && (
              <div className="space-y-2">
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={coldChainIntact}
                    onChange={(e) => {
                      setColdChainIntact(e.target.checked);
                      setComplianceError("");
                    }}
                  />
                  Confirmed Cold-Chain ice/gel pack temperature intact (2–8°C)
                </label>
                <div>
                  <label className="text-[11px] font-bold text-cyan-200 block">
                    Recorded Delivery Temp (°C, safe range 2–8°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 4.8"
                    value={deliveryTempC}
                    onChange={(e) => setDeliveryTempC(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-cyan-500/30 text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {complianceError && (
          <p className="text-xs text-rose-400 font-semibold">{complianceError}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            Skip &amp; Complete
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            className="py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
          >
            <FiCheckCircle size={15} /> Save &amp; Complete
          </button>
        </div>
      </div>
    </div>
  );
}

function PodCaptureModal(props) {
  if (!props.isOpen) return null;
  return <PodCaptureForm key={props.orderId} {...props} />;
}

export default PodCaptureModal;
