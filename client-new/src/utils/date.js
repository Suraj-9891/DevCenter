/**
 * Format a Date or date string into a local YYYY-MM-DD key so timezone offsets
 * do not shift midnight/early-morning orders into the previous day.
 */
export function toLocalDateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isOnlinePayment(paymentMethod) {
  return Boolean(paymentMethod && paymentMethod.toUpperCase().startsWith("ONLINE"));
}
