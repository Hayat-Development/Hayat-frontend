import { apiRequest } from "../api";

/* =========================================
   Sprint 6 - Appointment API
========================================= */

export function proposeVoluntaryAppointment(id, { scheduled_at, expected_version }) {
  return apiRequest(`/bank/voluntary-requests/${encodeURIComponent(id)}/appointment`, {
    method: "POST",
    body: JSON.stringify({
      scheduled_at,
      expected_version,
    }),
  });
}

export function replyVoluntaryAppointment(id, payload) {
  return apiRequest(`/donor/voluntary-requests/${encodeURIComponent(id)}/appointment/reply`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function proposeCampaignAppointment(requestId, responseId, { scheduled_at, expected_version }) {
  return apiRequest(
    `/bank/requests/${encodeURIComponent(requestId)}/responses/${encodeURIComponent(responseId)}/appointment`,
    {
      method: "POST",
      body: JSON.stringify({
        scheduled_at,
        expected_version,
      }),
    }
  );
}

export function replyCampaignAppointment(requestId, payload) {
  return apiRequest(`/donor/requests/${encodeURIComponent(requestId)}/appointment/reply`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* =========================================
   Date & Validation Helpers
========================================= */

export function toIso8601(localDateTime) {
  if (!localDateTime) return "";
  const date = new Date(localDateTime);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

export function isFutureDateTime(localDateTime) {
  if (!localDateTime) return false;
  const date = new Date(localDateTime);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() > Date.now();
}

export function toLocalInputValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatAppointmentDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ar-PS", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function validateAppointmentInput(localDateTime, { differentFrom } = {}) {
  if (!localDateTime) {
    return "يرجى اختيار تاريخ ووقت الموعد.";
  }
  const date = new Date(localDateTime);
  if (Number.isNaN(date.getTime())) {
    return "صيغة التاريخ والوقت غير صالحة.";
  }
  if (date.getTime() <= Date.now()) {
    return "يجب أن يكون الموعد في وقت مستقبلي.";
  }
  if (differentFrom) {
    const prev = new Date(differentFrom);
    if (!Number.isNaN(prev.getTime()) && Math.abs(date.getTime() - prev.getTime()) < 60000) {
      return "يرجى اختيار وقت بديل مختلف عن الموعد المقترح حاليًا.";
    }
  }
  return "";
}
