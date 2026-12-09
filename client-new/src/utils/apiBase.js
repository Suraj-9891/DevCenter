export function resolveApiBaseUrl(rawUrl) {
  if (!rawUrl || !rawUrl.toString().trim()) return "/api";
  const cleaned = rawUrl.toString().trim().replace(/\/+$/, "");
  if (cleaned === "/api" || cleaned.endsWith("/api")) return cleaned;
  return `${cleaned}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
