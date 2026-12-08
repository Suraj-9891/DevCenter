import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { FiPrinter, FiX } from "react-icons/fi";

function BatchManifestModal({ orders = [], isOpen, onClose }) {
  const [qrMap, setQrMap] = useState({});

  useEffect(() => {
    if (!isOpen || orders.length === 0) return;
    let active = true;
    Promise.all(
      orders.map(async (o) => {
        const qr = await QRCode.toDataURL(o.orderId, { width: 96, margin: 1 });
        return [o.orderId, qr];
      })
    )
      .then((pairs) => {
        if (active) setQrMap(Object.fromEntries(pairs));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, orders]);

  if (!isOpen || orders.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[92dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
          <h3 className="text-lg font-black">
            Batch Dispatch Manifest ({orders.length} Orders)
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              <FiPrinter size={14} /> Print All
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
            >
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div id="printable-batch-manifest" className="space-y-4">
          <div className="flex justify-between items-center border-b border-slate-300 pb-2">
            <div>
              <h2 className="text-xl font-black">HUBCENTER BATCH MANIFEST</h2>
              <p className="text-xs text-slate-500">Generated {new Date().toLocaleString()}</p>
            </div>
            <p className="font-mono text-sm font-bold">{orders.length} Parcels</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {orders.map((o) => (
              <div
                key={o._id}
                className="p-3 rounded-xl border border-slate-300 flex items-center justify-between gap-3 break-inside-avoid"
              >
                <div className="text-xs space-y-0.5 min-w-0">
                  <p className="font-mono font-black text-sm">{o.orderId}</p>
                  <p className="font-bold truncate">{o.customerName}</p>
                  <p className="text-slate-600 truncate">
                    {o.address}, {o.city} {o.zipCode}
                  </p>
                  <p className="font-semibold">
                    {o.paymentMethod} • ₹{o.totalAmount} •{" "}
                    {o.assignedDeliveryBoy?.name || "Unassigned"}
                  </p>
                </div>
                {qrMap[o.orderId] && (
                  <img src={qrMap[o.orderId]} alt={o.orderId} className="w-16 h-16 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default BatchManifestModal;
