export function openWhatsAppOrderMessage(order, note = "") {
  const digits = String(order.contact || "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const trackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/track/${encodeURIComponent(order.orderId)}`
      : "";

  const lines = [
    `Hello ${order.customerName || "Customer"},`,
    `Update from *HubCenter Delivery* for Order *#${order.orderId}*:`,
    `• Status: *${order.orderStatus}*`,
    `• Amount: *₹${(order.totalAmount || 0).toLocaleString()}* (${order.paymentMethod || "COD"})`,
    note ? `• Note: ${note}` : null,
    trackUrl ? `• Track live: ${trackUrl}` : null,
  ].filter(Boolean);

  const text = encodeURIComponent(lines.join("\n"));
  const url = phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;

  window.open(url, "_blank", "noopener,noreferrer");
}
