import React from "react";
import { FiCamera, FiX } from "react-icons/fi";
import LiveCameraScanner from "./LiveCameraScanner";

function QrScannerModal({ isOpen, onClose, onScan }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[95dvh] overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <FiCamera size={17} />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                Live Parcel &amp; Product Scanner
              </h3>
              <p className="text-[11px] text-slate-400">
                Real-time camera barcode &amp; QR detection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={16} />
          </button>
        </div>

        <LiveCameraScanner
          active={isOpen}
          onScan={onScan}
          compact
          placeholder="Or type Order ID / SKU (e.g. MED-1004)"
          instructionText="Center QR or product barcode inside the frame"
        />
      </div>
    </div>
  );
}

export default QrScannerModal;
