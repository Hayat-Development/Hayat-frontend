import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import { BLOOD_TYPES, REQUEST_PRIORITIES, canonicalCode } from "../../constants/org";
import { showFlashMessage } from "../../flashMessage";
import {
  cancelBloodRequest,
  updateBloodRequest,
  validateBloodRequestForm,
  validateCancelReason,
} from "../../services/requestsApi";
import { mapFieldErrors } from "../../utils/org";
import { Field, Notice, TextInput } from "./ui";

const FIELD_ORDER = ["blood_type", "units", "priority", "notes", "reason"];

function focusFirstError(fieldErrors, idPrefix) {
  const firstKey = FIELD_ORDER.find((key) => fieldErrors[key]);
  if (!firstKey) return;
  const el = document.getElementById(`${idPrefix}-${firstKey}`);
  el?.focus();
}

export function EditRequestModal({ request, onSaved, onClosedConflict, onCancel }) {
  const [draft, setDraft] = useState({
    blood_type: request.blood_type || "",
    units: String(request.units ?? ""),
    priority: request.priority || "high",
    notes: request.notes || "",
    reason: "",
  });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  const lockedBloodType =
    Number(request.confirmed_donations || 0) > 0 ||
    Number(request.accepted_count || 0) > 0;
  const minUnits = Math.max(1, Number(request.confirmed_donations || 0));
  const hasChanges =
    draft.blood_type !== request.blood_type ||
    Number(draft.units) !== Number(request.units) ||
    draft.priority !== request.priority ||
    (draft.notes.trim() || "") !== ((request.notes || "").trim() || "");

  function updateField(name, value) {
    setDraft((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setBanner("");
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const check = validateBloodRequestForm(draft, {
      isEdit: true,
      original: request,
      confirmedDonations: request.confirmed_donations,
    });
    if (!check.valid) {
      setErrors(check.errors);
      setBanner(check.banner);
      focusFirstError(check.errors, "edit-req");
      return;
    }

    submitting.current = true;
    setSaving(true);
    setErrors({});
    setBanner("");
    try {
      const payload = {
        reason: draft.reason.trim(),
        ...(draft.blood_type !== request.blood_type && { blood_type: draft.blood_type }),
        ...(Number(draft.units) !== Number(request.units) && { units: Number(draft.units) }),
        ...(draft.priority !== request.priority && { priority: draft.priority }),
        ...((draft.notes.trim() || "") !== ((request.notes || "").trim() || "") && {
          notes: draft.notes.trim() || null,
        }),
        ...(request.updated_at ? { updated_at: request.updated_at } : {}),
      };
      const result = await updateBloodRequest(request.id, payload);
      showFlashMessage("تم تعديل طلب الدم بنجاح.");
      onSaved(result.data);
    } catch (error) {
      const code = canonicalCode(error.data?.code);
      if (error.status === 409 && (code === "REQUEST_CLOSED" || code === "STALE_REQUEST")) {
        showFlashMessage(getApiErrorMessages(error).join(" "), 5000, "error");
        onClosedConflict();
        return;
      }
      const fieldErrors = mapFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length) {
        focusFirstError(fieldErrors, "edit-req");
      } else {
        setBanner(getApiErrorMessages(error).join(" "));
      }
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="org-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-req-title">
      <form className="org-modal" onSubmit={submit} noValidate>
        <div className="org-form-actions" style={{ marginTop: 0, marginBottom: "12px" }}>
          <h2 id="edit-req-title" style={{ margin: 0 }}>تعديل طلب الدم</h2>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel} disabled={saving} aria-label="إغلاق">
            <i className="ti ti-x" />
          </button>
        </div>
        <Notice type="error">{banner}</Notice>
        <fieldset disabled={saving}>
          <Field
            id="edit-req-blood_type"
            label="الفصيلة المطلوبة"
            required
            error={errors.blood_type}
            hint={lockedBloodType ? "الفصيلة لا تتغير بعد استجابة جارية أو تبرع مؤكد." : undefined}
          >
            <select
              id="edit-req-blood_type"
              className={`form-select${errors.blood_type ? " is-invalid" : ""}`}
              value={draft.blood_type}
              disabled={lockedBloodType}
              onChange={(e) => updateField("blood_type", e.target.value)}
            >
              {BLOOD_TYPES.map((type) => (
                <option key={type} value={type} dir="ltr">{type}</option>
              ))}
            </select>
          </Field>
          <div className="org-form-two">
            <Field
              id="edit-req-units"
              label="الوحدات المطلوبة"
              required
              error={errors.units}
              hint={minUnits > 1 ? `الحد الأدنى ${minUnits} (لا يقل عن المؤكد)` : "عدد صحيح من 1 إلى 100"}
            >
              <TextInput
                id="edit-req-units"
                type="number"
                min={minUnits}
                max={100}
                step={1}
                required
                error={errors.units}
                value={draft.units}
                onChange={(e) => updateField("units", e.target.value)}
              />
            </Field>
            <Field id="edit-req-priority" label="الأولوية" required error={errors.priority}>
              <select
                id="edit-req-priority"
                className={`form-select${errors.priority ? " is-invalid" : ""}`}
                value={draft.priority}
                onChange={(e) => updateField("priority", e.target.value)}
              >
                {Object.entries(REQUEST_PRIORITIES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            id="edit-req-notes"
            label="تعليمات الحضور (اختياري)"
            error={errors.notes}
            hint={`${draft.notes.length}/400 · دون أسماء مرضى أو بيانات شخصية`}
          >
            <textarea
              id="edit-req-notes"
              className={`form-control${errors.notes ? " is-invalid" : ""}`}
              rows={3}
              maxLength={400}
              value={draft.notes}
              onChange={(e) => updateField("notes", e.target.value)}
            />
          </Field>
          <Field
            id="edit-req-reason"
            label="سبب التعديل"
            required
            error={errors.reason}
            hint={`${draft.reason.trim().length}/400 · مطلوب من 5 إلى 400 حرف ويُحفظ في سجل التدقيق`}
          >
            <textarea
              id="edit-req-reason"
              className={`form-control${errors.reason ? " is-invalid" : ""}`}
              rows={2}
              required
              minLength={5}
              maxLength={400}
              value={draft.reason}
              onChange={(e) => updateField("reason", e.target.value)}
            />
          </Field>
        </fieldset>
        <div className="org-modal-actions">
          <button type="submit" className="btn btn-primary" disabled={saving || !hasChanges}>
            {saving ? "جاري الحفظ…" : "حفظ تعديلات الطلب"}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={saving}>
            تراجع
          </button>
        </div>
      </form>
    </div>
  );
}

export function CancelRequestModal({ request, onCancelled, onClosedConflict, onCancel }) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const validationError = validateCancelReason(reason);
    if (validationError) {
      setReasonError(validationError);
      inputRef.current?.focus();
      return;
    }

    submitting.current = true;
    setSaving(true);
    setReasonError("");
    setBanner("");
    try {
      const result = await cancelBloodRequest(request.id, reason.trim());
      showFlashMessage("تم إلغاء طلب الدم.");
      onCancelled(result.data);
    } catch (error) {
      const code = canonicalCode(error.data?.code);
      if (error.status === 409 && code === "REQUEST_CLOSED") {
        showFlashMessage(getApiErrorMessages(error).join(" "), 5000, "error");
        onClosedConflict();
        return;
      }
      const fieldErrors = mapFieldErrors(error);
      if (fieldErrors.reason) {
        setReasonError(fieldErrors.reason);
        inputRef.current?.focus();
      } else {
        setBanner(getApiErrorMessages(error).join(" "));
      }
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="org-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-req-title">
      <form className="org-modal" onSubmit={submit} noValidate>
        <div className="org-form-actions" style={{ marginTop: 0, marginBottom: "12px" }}>
          <h2 id="cancel-req-title" style={{ margin: 0 }}>إلغاء طلب الدم</h2>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel} disabled={saving} aria-label="إغلاق">
            <i className="ti ti-x" />
          </button>
        </div>
        <Notice type="error">{banner}</Notice>
        <Field
          id="cancel-req-reason"
          label="سبب الإلغاء"
          required
          error={reasonError}
          hint={`${reason.trim().length}/400 · مطلوب من 5 إلى 400 حرف (يُحفظ في سجل التدقيق)`}
        >
          <textarea
            ref={inputRef}
            id="cancel-req-reason"
            className={`form-control${reasonError ? " is-invalid" : ""}`}
            rows={3}
            required
            minLength={5}
            maxLength={400}
            disabled={saving}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError("");
              setBanner("");
            }}
          />
        </Field>
        <div className="org-modal-actions">
          <button type="submit" className="btn btn-danger" disabled={saving}>
            {saving ? "جاري الإلغاء…" : "تأكيد الإلغاء"}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={saving}>
            تراجع
          </button>
        </div>
      </form>
    </div>
  );
}

export function RequestNotFoundScreen() {
  return (
    <div className="org-state org-block">
      <i className="ti ti-file-search org-state-icon" aria-hidden="true" />
      <h2>الطلب غير متاح</h2>
      <p>هذا الطلب غير موجود ضمن نطاق حسابك.</p>
      <Link className="btn btn-primary" to="/org/requests">العودة للطلبات</Link>
    </div>
  );
}
