import { apiRequest } from "../api";
import { BLOOD_TYPES } from "../constants/org";

function buildParams(obj) {
  const params = new URLSearchParams();
  Object.entries(obj || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value) !== "") {
      params.set(key, String(value));
    }
  });
  return params;
}

/* =========================================
   Sprint 6 - Donor Voluntary Requests API
========================================= */

export function listDonorBanks(signal) {
  return apiRequest("/lookups/blood-banks", { signal });
}

export function listDonorVoluntaryRequests(filters = {}, signal) {
  const query = buildParams(filters).toString();
  return apiRequest(
    query ? `/donor/voluntary-requests?${query}` : "/donor/voluntary-requests",
    { signal }
  );
}

export function getActiveDonorVoluntaryRequest(signal) {
  return apiRequest("/donor/voluntary-requests/active", { signal });
}

export function getDonorVoluntaryRequest(id, signal) {
  return apiRequest(`/donor/voluntary-requests/${encodeURIComponent(id)}`, { signal });
}

export function createDonorVoluntaryRequest(payload) {
  return apiRequest("/donor/voluntary-requests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cancelDonorVoluntaryRequest(id, expectedVersion) {
  const body =
    expectedVersion === undefined || expectedVersion === null
      ? {}
      : { expected_version: expectedVersion };
  return apiRequest(`/donor/voluntary-requests/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/* =========================================
   Sprint 6 - Bank Voluntary Requests API
========================================= */

export function listBankVoluntaryRequests(filters = {}, signal) {
  const query = buildParams(filters).toString();
  return apiRequest(
    query ? `/bank/voluntary-requests?${query}` : "/bank/voluntary-requests",
    { signal }
  );
}

export function getBankVoluntaryRequest(id, signal) {
  return apiRequest(`/bank/voluntary-requests/${encodeURIComponent(id)}`, { signal });
}

export function declineBankVoluntaryRequest(id, { reason, expected_version }) {
  return apiRequest(`/bank/voluntary-requests/${encodeURIComponent(id)}/decline`, {
    method: "POST",
    body: JSON.stringify({
      reason: String(reason ?? "").trim(),
      expected_version,
    }),
  });
}

/* =========================================
   Sprint 6 - Blood Type Verification API
========================================= */

export function submitVoluntaryBloodTypeResult(id, payload) {
  return apiRequest(`/bank/voluntary-requests/${encodeURIComponent(id)}/blood-type-result`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitIndependentBloodTypeResult(donorId, payload) {
  return apiRequest(`/bank/donors/${encodeURIComponent(donorId)}/blood-type-results`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitBloodTypeVerification(payload) {
  return apiRequest("/blood-type-verifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* =========================================
   Sprint 6 - Validation Helpers
========================================= */

export function validateVoluntaryNotes(notes) {
  const value = notes ?? "";
  if (value.length > 400) {
    return "يجب ألا تتجاوز الملاحظة 400 حرف.";
  }
  return "";
}

export function validateDeclineReason(reason) {
  const trimmed = String(reason ?? "").trim();
  if (trimmed.length < 5 || trimmed.length > 400) {
    return "سبب الاعتذار مطلوب ويجب أن يكون بين 5 و 400 حرف.";
  }
  return "";
}

export function validateBloodTypeResultForm(draft, { currentBloodType = "" } = {}) {
  const errors = {};

  if (!BLOOD_TYPES.includes(draft.blood_type)) {
    errors.blood_type = "اختر فصيلة دم صالحة من القائمة.";
  }

  const ref = String(draft.reference ?? "").trim();
  if (ref.length < 3 || ref.length > 80) {
    errors.reference = "مرجع نتيجة الفحص مطلوب ويجب أن يكون بين 3 و 80 حرفًا.";
  }

  const needsReason = Boolean(currentBloodType) && draft.blood_type !== currentBloodType;
  const reason = String(draft.reason ?? "").trim();
  if (needsReason && (reason.length < 5 || reason.length > 400)) {
    errors.reason = "سبب التصحيح مطلوب عند تغيير فصيلة مسجلة (5–400 حرف).";
  } else if (reason && (reason.length < 5 || reason.length > 400)) {
    errors.reason = "يجب أن يكون سبب التصحيح بين 5 و 400 حرف.";
  }

  if (!draft.exam_confirmed) {
    errors.exam_confirmed = "يجب تأكيد إجراء الفحص الفعلي لدى المؤسسة.";
  }

  return {
    errors,
    valid: Object.keys(errors).length === 0,
    needsReason,
  };
}
