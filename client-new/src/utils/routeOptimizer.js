export function optimizeDeliveryRoute(orders = []) {
  const activeStatuses = new Set(["Assigned", "Out for Delivery", "Failed Attempt"]);

  const rankTier = (order) => {
    if (!activeStatuses.has(order.orderStatus)) return 9;
    const isUrgent = order.priority === "Urgent";
    const isCold = Boolean(order.requiresColdChain);
    if (isUrgent && isCold) return 0;
    if (isUrgent) return 1;
    if (isCold) return 2;
    if (order.orderStatus === "Out for Delivery") return 3;
    return 4;
  };

  return [...orders].sort((a, b) => {
    const tierDiff = rankTier(a) - rankTier(b);
    if (tierDiff !== 0) return tierDiff;

    const cityA = (a.city || "").toLowerCase();
    const cityB = (b.city || "").toLowerCase();
    if (cityA !== cityB) return cityA.localeCompare(cityB);

    const zipA = parseInt(String(a.zipCode || "").replace(/\D/g, ""), 10);
    const zipB = parseInt(String(b.zipCode || "").replace(/\D/g, ""), 10);
    if (!Number.isNaN(zipA) && !Number.isNaN(zipB) && zipA !== zipB) {
      return zipA - zipB;
    }

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export function buildMultiStopMapsUrl(orders = []) {
  const activeStops = optimizeDeliveryRoute(orders)
    .filter((o) => ["Assigned", "Out for Delivery"].includes(o.orderStatus))
    .map((o) =>
      [o.address, o.city, o.zipCode]
        .filter(Boolean)
        .join(", ")
        .trim()
    )
    .filter(Boolean);

  if (activeStops.length === 0) return "";

  if (activeStops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      activeStops[0]
    )}`;
  }

  // Google Maps supports up to 9 stops cleanly via waypoints
  const capped = activeStops.slice(0, 9);
  const destination = capped[capped.length - 1];
  const waypoints = capped.slice(0, -1).join("|");

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    destination
  )}&waypoints=${encodeURIComponent(waypoints)}&travelmode=driving`;
}
