import { useEffect, useRef, useState } from "react";
import { getApiErrorMessages } from "../../api";
import { BLOOD_TYPES } from "../../constants/org";
import { showFlashMessage } from "../../flashMessage";
import { validateBloodTypeResultForm } from "../../services/voluntaryApi";
import { getTodayInGaza, mapFieldErrors } from "../../utils/org";

export default function BloodTypeResultModal({
  donorName,
  currentBloodType,
  canConfirmHistory = false,
  onSubmit,
  onDone,
  onCancel,
}) {
  const [bloodType, setBloodType] = useState(currentBloodType || "");
  const submissionKey = useRef(null);
  const [reason, setReason] = useState("");
  const [examConfirmed, setExamConfirmed] = useState(false);
  const [historyStatus, setHistoryStatus] = useState("");
  const [lastDonationDate, setLastDonationDate] = useState("");
  const today = getTodayInGaza();
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const needsReason = Boolean(currentBloodType) && bloodType && bloodType !== currentBloodType;

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const validation = validateBloodTypeResultForm(
      {
        blood_type: bloodType,
        reason,
        exam_confirmed: examConfirmed,
      },
      { currentBloodType }
    );

    if (historyStatus === "recorded" && (!lastDonationDate || lastDonationDate > today)) {
      validation.errors.last_donation_date = "اختر تاريخ آخر تبرع، على أن يكون اليوم أو قبله.";
    }

    if (Object.keys(validation.errors).length > 0) {
      setErrors(validation.errors);
      return;
    }

    submitting.current = true;
    setBusy(true);
    setErrors({});
    setError("");

    try {
      submissionKey.current ??= crypto.randomUUID();
      const result = await onSubmit({
        blood_type: bloodType,
        submission_key: submissionKey.current,
        exam_confirmed: true,
        reason: reason.trim() || null,
        ...(canConfirmHistory && historyStatus && { history_status: historyStatus }),
        ...(canConfirmHistory && historyStatus === "recorded" && { last_donation_date: lastDonationDate }),
      });
      const labReference = result?.data?.reference;
      showFlashMessage(labReference
        ? `تم اعتماد الفصيلة. مرجع الفحص: ${labReference}`
        : "تم اعتماد فصيلة الدم.");
      onDone?.(result?.data);
    } catch (requestError) {
      const mapped = mapFieldErrors(requestError);
      if (Object.keys(mapped).length) {
        setErrors(mapped);
      } else {
        setError(getApiErrorMessages(requestError).join(" "));
      }
      if (requestError?.status === 409) {
        onDone?.(null, requestError);
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div
      className="org-overlay"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) onCancel();
      }}
    >
      <form
        className="org-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bt-result-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 id="bt-result-title" style={{ margin: 0 }}>تسجيل نتيجة فصيلة الدم</h2>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={onCancel}
            disabled={busy}
            aria-label="إغلاق"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        </div>

        <p className="org-sub" style={{ marginBottom: 12 }}>
          <strong>{donorName || "المتبرع"}</strong>
          {" : "}
          الفصيلة الحالية {currentBloodType || "غير معروفة"}
        </p>

        {error && (
          <div className="org-notice org-notice-error mb-3" role="alert">
            <i className="ti ti-alert-circle" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="bt-result-type" className="form-label">
            الفصيلة من نتيجة الفحص <span aria-hidden="true">*</span>
          </label>
          <select
            ref={firstRef}
            id="bt-result-type"
            className={`form-select${errors.blood_type ? " is-invalid" : ""}`}
            dir="ltr"
            value={bloodType}
            disabled={busy}
            onChange={(event) => {
              setBloodType(event.target.value);
              setErrors((prev) => ({ ...prev, blood_type: undefined, reason: undefined }));
            }}
          >
            <option value="">اختر فصيلة الدم</option>
            {BLOOD_TYPES.map((bt) => (
              <option key={bt} value={bt}>{bt}</option>
            ))}
          </select>
          {errors.blood_type && (
            <div className="invalid-feedback d-block" role="alert">{errors.blood_type}</div>
          )}
        </div>

        <p className="org-sub">يظهر مرجع الفحص بعد حفظ النتيجة.</p>

        <div className="mb-3">
          <label htmlFor="bt-result-reason" className="form-label">
            سبب التصحيح {needsReason ? <span aria-hidden="true">*</span> : "(عند تغيير فصيلة مسجلة)"}
          </label>
          <input
            id="bt-result-reason"
            type="text"
            maxLength={400}
            placeholder={needsReason ? "اكتب سبب تغيير الفصيلة (5–400 حرف)" : "اختياري"}
            className={`form-control${errors.reason ? " is-invalid" : ""}`}
            value={reason}
            disabled={busy}
            onChange={(event) => {
              setReason(event.target.value);
              setErrors((prev) => ({ ...prev, reason: undefined }));
            }}
          />
          {errors.reason && (
            <div className="invalid-feedback d-block" role="alert">{errors.reason}</div>
          )}
        </div>

        {canConfirmHistory && (
          <div className="mb-3">
            <label htmlFor="bt-result-history" className="form-label">سجل آخر تبرع</label>
            <select
              id="bt-result-history"
              className="form-select"
              value={historyStatus}
              disabled={busy}
              onChange={(event) => {
                setHistoryStatus(event.target.value);
                setErrors((previous) => ({ ...previous, history_status: undefined, last_donation_date: undefined }));
              }}
            >
              <option value="">اترك السجل كما هو</option>
              <option value="recorded">تأكيد تاريخ آخر تبرع</option>
              <option value="never_donated">لم يتبرع سابقًا</option>
            </select>
            {errors.history_status && <div className="invalid-feedback d-block" role="alert">{errors.history_status}</div>}
          </div>
        )}

        {canConfirmHistory && historyStatus === "recorded" && (
          <div className="mb-3">
            <label htmlFor="bt-result-last-donation" className="form-label">تاريخ آخر تبرع</label>
            <input
              className={`form-control${errors.last_donation_date ? " is-invalid" : ""}`}
              id="bt-result-last-donation"
              type="date"
              max={today}
              required
              value={lastDonationDate}
              disabled={busy}
              aria-invalid={Boolean(errors.last_donation_date)}
              onChange={(event) => {
                setLastDonationDate(event.target.value);
                setErrors((previous) => ({ ...previous, last_donation_date: undefined }));
              }}
            />
            {errors.last_donation_date && <div className="invalid-feedback d-block" role="alert">{errors.last_donation_date}</div>}
          </div>
        )}

        <div className="form-check mb-3">
          <input
            id="bt-result-confirm"
            type="checkbox"
            className={`form-check-input${errors.exam_confirmed ? " is-invalid" : ""}`}
            checked={examConfirmed}
            disabled={busy}
            onChange={(event) => {
              setExamConfirmed(event.target.checked);
              setErrors((prev) => ({ ...prev, exam_confirmed: undefined }));
            }}
          />
          <label htmlFor="bt-result-confirm" className="form-check-label">
            أؤكد أنني أسجل نتيجة فحص مخبري فعلي لدى المؤسسة
          </label>
          {errors.exam_confirmed && (
            <div className="invalid-feedback d-block" role="alert">{errors.exam_confirmed}</div>
          )}
        </div>

        <p className="org-sub" style={{ fontSize: "0.85rem", marginBottom: 14 }}>
          تسجيل الفصيلة لا يسجل تبرعًا ولا يمنح نقاطًا؛ تبقى التبرعات السابقة بفصيلتها المسجلة وقت التوثيق.
        </p>

        <div className="org-modal-actions">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            تراجع
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? "جاري الحفظ…" : "حفظ نتيجة الفحص"}
          </button>
        </div>
      </form>
    </div>
  );
}
