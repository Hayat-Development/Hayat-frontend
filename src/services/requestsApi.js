import { apiRequest } from "../api";
import { BLOOD_TYPES, REQUEST_PRIORITIES } from "../constants/org";

const BASE = "/bank/requests";

function buildParams(obj) {
  const params = new URLSearchParams();
  Object.entries(obj || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value) !== "") {
      params.set(key, String(value));
    }
  });
  return params;
}

export function listBloodRequests(filters = {}, signal) {
  const params = buildParams(filters);
  const query = params.toString();
  return apiRequest(query ? `${BASE}?${query}` : BASE, { signal });
}

export function getBloodRequest(id, signal) {
  return apiRequest(`${BASE}/${encodeURIComponent(id)}`, { signal });
}

export function createBloodRequest(payload) {
  return apiRequest(BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateBloodRequest(id, payload) {
  return apiRequest(`${BASE}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function cancelBloodRequest(id, reason) {
  return apiRequest(`${BASE}/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function listRequestCandidates(id, filters = {}, signal) {
  const params = buildParams(filters);
  const query = params.toString();
  return apiRequest(
    query ? `${BASE}/${encodeURIComponent(id)}/candidates?${query}` : `${BASE}/${encodeURIComponent(id)}/candidates`,
    { signal },
  );
}

export function validateBloodRequestForm(draft, { isEdit = false, original = null, confirmedDonations = 0 } = {}) {
  const errors = {};
  let banner = "";

  if (!BLOOD_TYPES.includes(draft.blood_type)) {
    errors.blood_type = "اختر فصيلة دم صالحة من القائمة.";
  }

  const rawUnits = String(draft.units ?? "").trim();
  const minUnits = Math.max(1, Number(confirmedDonations) || 0);
  if (!/^\d+$/.test(rawUnits)) {
    errors.units = "أدخل عددًا صحيحًا للوحدات بين 1 و 100.";
  } else {
    const parsedUnits = Number(rawUnits);
    if (parsedUnits < 1 || parsedUnits > 100) {
      errors.units = "يجب أن يكون عدد الوحدات بين 1 و 100.";
    } else if (parsedUnits < minUnits) {
      errors.units = `لا يمكن خفض الوحدات إلى أقل من التبرعات المؤكدة (${minUnits}).`;
    }
  }

  if (!Object.keys(REQUEST_PRIORITIES).includes(draft.priority)) {
    errors.priority = "اختر أولوية صالحة للطلب.";
  }

  const notes = draft.notes ?? "";
  if (notes.length > 400) {
    errors.notes = "يجب ألا تتجاوز تعليمات الحضور 400 حرف.";
  }

  if (isEdit) {
    const reason = (draft.reason ?? "").trim();
    if (reason.length < 5 || reason.length > 400) {
      errors.reason = "سبب التعديل مطلوب ويجب أن يكون بين 5 و 400 حرف.";
    }

    if (original) {
      const normalizedNotes = notes.trim() || "";
      const originalNotes = (original.notes ?? "").trim() || "";
      const unchanged =
        draft.blood_type === original.blood_type &&
        Number(rawUnits) === Number(original.units) &&
        draft.priority === original.priority &&
        normalizedNotes === originalNotes;
      if (unchanged) {
        banner = "لا توجد تغييرات لحفظها. عدّل حقلًا واحدًا على الأقل.";
      }
    }
  }

  return { errors, banner, valid: !banner && Object.keys(errors).length === 0 };
}

export function validateCancelReason(reason) {
  const trimmed = (reason ?? "").trim();
  if (trimmed.length < 5 || trimmed.length > 400) {
    return "سبب الإلغاء مطلوب ويجب أن يكون بين 5 و 400 حرف.";
  }
  return "";
}

/* =========================================
   Sprint 5 - Invitations and Responses API
========================================= */

// Invite a matched donor
export function inviteDonor(requestId, donorId) {
  return apiRequest(
    `${BASE}/${encodeURIComponent(requestId)}/invitations`,
    {
      method: "POST",
      body: JSON.stringify({
        donor_id: donorId,
      }),
    }
  );
}

// Get donor responses for a blood request
export function listRequestResponses(
  requestId,
  filters = {},
  signal
) {
  const params = buildParams(filters);
  const query = params.toString();

  const path =
    `${BASE}/${encodeURIComponent(requestId)}/responses`;

  return apiRequest(
    query ? `${path}?${query}` : path,
    { signal }
  );
}