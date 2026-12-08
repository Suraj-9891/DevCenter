import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { FiCamera, FiUpload, FiX } from "react-icons/fi";

function QrScannerModal({ isOpen, onClose, onScan }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [manualId, setManualId] = useState("");
  const cameraSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => {
    if (!isOpen || !cameraSupported) return;
    let stream = null;
    let rafId = null;
    let cancelled = false;

    const scanFrame = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        if ("BarcodeDetector" in window) {
          try {
            const detector = new window.BarcodeDetector({
              formats: ["qr_code", "code_128", "ean_13"],
            });
            const codes = await detector.detect(canvas);
            if (codes.length > 0 && codes[0].rawValue) {
              onScan(codes[0].rawValue.trim());
              return;
            }
          } catch {
            // fallback to jsQR below
          }
        }

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height);
        if (decoded?.data) {
          onScan(decoded.data.trim());
          return;
        }
      }
      rafId = requestAnimationFrame(scanFrame);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
        rafId = requestAnimationFrame(scanFrame);
      })
      .catch(() => {
        setErrorMsg(
          "Camera access unavailable. Upload a QR photo or enter Order ID below."
        );
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [isOpen, cameraSupported, onScan]);

  if (!isOpen) return null;

  const displayError =
    errorMsg ||
    (!cameraSupported
      ? "Camera API not supported in this browser. Upload QR image below."
      : "");

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height);
        if (decoded?.data) {
          onScan(decoded.data.trim());
        } else {
          setErrorMsg("No QR code detected in the uploaded image.");
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-3xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <FiCamera className="text-amber-400" size={18} />
            <h3 className="text-lg font-black text-white">Scan Parcel QR</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={16} />
          </button>
        </div>

        {!displayError ? (
          <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10 aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-6 border-2 border-amber-400/70 rounded-2xl pointer-events-none"></div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
            {displayError}
          </div>
        )}

        <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 border border-white/10 text-slate-200 hover:bg-slate-800 text-xs font-bold cursor-pointer">
          <FiUpload size={15} />
          <span>Scan from QR Photo</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
          />
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualId.trim()) onScan(manualId.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            placeholder="Or type Order ID (e.g. MED-1004)"
            className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-amber-500/40"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase cursor-pointer"
          >
            Find
          </button>
        </form>
      </div>
    </div>
  );
}

export default QrScannerModal;
