import { apiRequest } from "../api";

export const RESPONSE_LABELS = { accepted: "مقبول", declined: "اعتذر", withdrawn: "تراجع" };

export function coordinationList(path, filters, signal) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
  return apiRequest(`${path}?${params}`, { signal });
}

export function coordinationAction(path, method, data) {
  return apiRequest(path, { method, ...(data && { body: JSON.stringify(data) }) });
}
