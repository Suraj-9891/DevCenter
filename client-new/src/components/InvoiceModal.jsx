import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { FiPrinter, FiX } from "react-icons/fi";
import HubCenterLogo from "../assets/hubcenter-logo.svg";

function InvoiceModal({ order, initialMode = "a4", onClose }) {
  const [qrUrl, setQrUrl] = useState("");
  const [labelMode, setLabelMode] = useState(initialMode);

  useEffect(() => {
    if (!order?.orderId) return;
    let active = true;
    QRCode.toDataURL(order.orderId, {
      width: 180,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [order?.orderId]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Controls (hidden on print) */}
        <div className="print:hidden px-6 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <img src={HubCenterLogo} alt="HubCenter" className="w-7 h-7 rounded-lg" />
            <span className="font-bold text-sm">Delivery Slip &amp; QR Label</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLabelMode("a4")}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                  labelMode === "a4"
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                A4 Slip
              </button>
              <button
                type="button"
                onClick={() => setLabelMode("sticker")}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                  labelMode === "sticker"
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                4x6 Sticker
              </button>
              <button
                type="button"
                onClick={() => setLabelMode("insurance")}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                  labelMode === "insurance"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                TPA / Tax Pack
              </button>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
            >
              <FiPrinter size={15} /> Print {labelMode === "sticker" ? "Sticker" : "Slip"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <FiX size={16} />
            </button>
          </div>
        </div>

        {/* Printable Slip Body */}
        {labelMode === "sticker" ? (
          <div
            id="printable-invoice-slip"
            className="p-5 overflow-y-auto flex justify-center bg-slate-100 print:bg-white"
          >
            <div className="w-[384px] border-2 border-slate-900 rounded-xl bg-white p-4 space-y-3 text-xs text-slate-900">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    HUBCENTER EXPRESS
                  </p>
                  <p className="text-lg font-black font-mono">#{order.orderId}</p>
                </div>
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt={`QR ${order.orderId}`}
                    className="w-20 h-20 border border-slate-300 rounded p-0.5"
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 border border-slate-900 rounded font-black uppercase text-[10px]">
                  {order.priority || "Normal"}
                </span>
                <span className="px-2 py-0.5 border border-slate-900 rounded font-black uppercase text-[10px]">
                  {order.paymentMethod === "COD"
                    ? `COD: ₹${(order.totalAmount || 0).toLocaleString()}`
                    : `${order.paymentMethod} (${order.paymentStatus})`}
                </span>
                {order.requiresColdChain && (
                  <span className="px-2 py-0.5 bg-cyan-100 border border-cyan-700 text-cyan-900 rounded font-black uppercase text-[10px]">
                    COLD 2-8°C
                  </span>
                )}
                {order.requiresPrescription && (
                  <span className="px-2 py-0.5 bg-amber-100 border border-amber-700 text-amber-900 rounded font-black uppercase text-[10px]">
                    RX
                  </span>
                )}
              </div>

              <div className="border-t border-dashed border-slate-400 pt-2">
                <p className="text-[10px] font-bold uppercase text-slate-500">Deliver To</p>
                <p className="text-sm font-black text-slate-950">{order.customerName}</p>
                <p className="font-mono text-slate-700">{order.contact}</p>
                <p className="mt-1 font-medium leading-snug">
                  {order.address}, {order.location ? `${order.location}, ` : ""}
                  {order.city} — <span className="font-black">{order.zipCode}</span>
                </p>
              </div>

              <div className="border-t border-slate-900 pt-2 flex items-center justify-between text-[11px] font-bold">
                <span>Items: {Array.isArray(order.items) ? order.items.length : 0}</span>
                <span>Wt: {order.weightKg ? `${order.weightKg} kg` : "Std"}</span>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        ) : labelMode === "insurance" ? (
          <div className="p-6 sm:p-8 space-y-5 text-xs text-slate-900 overflow-y-auto print:p-4">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
              <div>
                <h3 className="text-base font-black uppercase">Consolidated Tax &amp; TPA Claim Receipt</h3>
                <p className="text-[11px] text-slate-600">
                  HubCenter Healthcare Logistics • Valid GST Pharmacy Reimbursement Copy
                </p>
              </div>
              <div className="text-right font-mono text-[11px]">
                <p className="font-bold">Order: {order.orderId}</p>
                <p>Date: {new Date(order.deliveredAt || order.createdAt).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-500">Patient / Insured</p>
                <p className="font-bold text-slate-900">{order.customerName || order.customerDisplay || "Patient"}</p>
                <p className="text-slate-600">{order.address || order.city || "Registered Hub Zone"}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-500">Rx &amp; Seal Verification</p>
                <p className="font-bold text-slate-900">
                  {order.requiresPrescription ? `Rx: ${order.prescriptionRef || "Verified"}` : "OTC / General Care"}
                </p>
                <p className="text-emerald-700 font-semibold">
                  {order.rxApproved ? `Approved by ${order.rxReviewedBy || "Pharmacist"}` : "Standard Pharmacy Issue"}
                </p>
              </div>
            </div>

            {Array.isArray(order.items) && order.items.length > 0 && (
              <table className="w-full border border-slate-300 text-xs">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="text-left px-3 py-2 border-b border-slate-300">Description (HSN 3004)</th>
                    <th className="text-right px-3 py-2 border-b border-slate-300">Qty</th>
                    <th className="text-right px-3 py-2 border-b border-slate-300">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-semibold">{it.name}</td>
                      <td className="px-3 py-2 text-right font-mono">{it.qty || 1}</td>
                      <td className="px-3 py-2 text-right font-mono">
                        ₹{((Number(it.price) || 0) * (Number(it.qty) || 1)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="flex justify-between items-end pt-3 border-t border-slate-300">
              <div className="text-[10px] text-slate-500 space-y-0.5 max-w-xs">
                <p className="font-bold text-slate-700">TPA Claim Declaration:</p>
                <p>Medicines supplied against valid prescription/clinical order. Certified for medical insurance claim.</p>
              </div>
              <div className="text-right space-y-0.5">
                <p className="text-[11px] text-slate-600">
                  Subtotal: ₹{(order.subtotal ?? order.totalAmount ?? 0).toLocaleString()} • GST: ₹{(order.gstAmount || 0).toLocaleString()}
                </p>
                <p className="text-lg font-black text-slate-950">
                  Net Claim Total: ₹{(order.totalAmount || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ) : (
        <div
          id="printable-invoice-slip"
          className="p-6 sm:p-8 overflow-y-auto space-y-5 text-sm"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <img src={HubCenterLogo} alt="HubCenter" className="w-9 h-9 rounded-lg" />
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-950">
                    HUBCENTER LOGISTICS
                  </h3>
                  <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
                    Medical &amp; Express Dispatch Slip
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {order.priority === "Urgent" && (
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-black uppercase">
                    URGENT
                  </span>
                )}
                {order.requiresColdChain && (
                  <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-700 text-[10px] font-black uppercase">
                    COLD-CHAIN
                  </span>
                )}
                {order.requiresPrescription && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                    RX REQUIRED
                  </span>
                )}
              </div>
            </div>

            {qrUrl && (
              <div className="text-center shrink-0">
                <img
                  src={qrUrl}
                  alt={`QR ${order.orderId}`}
                  className="w-24 h-24 border border-slate-200 rounded-lg p-1"
                />
                <p className="text-[10px] font-mono font-bold text-slate-600 mt-1">
                  {order.orderId}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500 uppercase font-bold text-[10px]">
                Customer / Pharmacy
              </p>
              <p className="font-bold text-slate-900 mt-0.5">{order.customerName}</p>
              <p className="text-slate-600 mt-0.5">{order.contact}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase font-bold text-[10px]">
                Order Info
              </p>
              <p className="font-mono font-bold text-slate-900 mt-0.5">
                #{order.orderId}
              </p>
              <p className="text-slate-600 mt-0.5">
                {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <p className="text-slate-500 uppercase font-bold text-[10px]">
                Delivery Address
              </p>
              <p className="text-slate-900 font-medium mt-0.5">
                {order.address}, {order.location ? `${order.location}, ` : ""}
                {order.city} - {order.zipCode}
              </p>
            </div>
          </div>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <div>
              <p className="text-slate-500 uppercase font-bold text-[10px] mb-2">
                Medicine / Package Items
              </p>
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="text-left px-3 py-2">Item</th>
                    <th className="text-center px-3 py-2">Qty</th>
                    <th className="text-right px-3 py-2">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.items.map((item, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-medium">{item.name}</td>
                      <td className="px-3 py-1.5 text-center">{item.qty}</td>
                      <td className="px-3 py-1.5 text-right">
                        ₹{(Number(item.price) || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500">
                Payment Mode
              </p>
              <p className="font-bold text-slate-900">
                {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
            <div className="text-right space-y-0.5">
              {(order.discountAmount > 0 || order.gstAmount > 0 || order.walletUsed > 0) && (
                <p className="text-[11px] text-slate-500">
                  Sub ₹{order.subtotal || order.totalAmount}
                  {order.discountAmount > 0
                    ? ` • Disc (${order.couponCode || "PROMO"}) -₹${order.discountAmount}`
                    : ""}
                  {order.walletUsed > 0 ? ` • Wallet -₹${order.walletUsed}` : ""}
                  {order.gstAmount > 0 ? ` • GST +₹${order.gstAmount}` : ""}
                </p>
              )}
              <p className="text-[10px] uppercase font-bold text-slate-500">
                Total Collectible
              </p>
              <p className="text-2xl font-black text-slate-950">
                ₹{(order.totalAmount || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

export default InvoiceModal;
