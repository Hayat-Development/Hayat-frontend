import { useEffect, useRef, useState } from "react";
import { getApiErrorMessages } from "../../api";
import { APPOINTMENT_STATUSES } from "../../constants/org";
import { showFlashMessage } from "../../flashMessage";
import {
  formatAppointmentDate,
  toIso8601,
  toLocalInputValue,
  validateAppointmentInput,
} from "../../services/appointmentApi";

export function AppointmentStatusChip({ status, className = "org-chip" }) {
  const label = APPOINTMENT_STATUSES[status] || status || "—";
  let color = "wait";
  if (status === "accepted" || status === "completed") color = "ok";
  else if (status === "proposed" || status === "change_requested") color = "warn";
  else if (status === "cancelled") color = "stop";

  return <span className={`${className} ${className}-${color}`}>{label}</span>;
}

export function AppointmentProposeModal({
  title = "تحديد موعد الحضور",
  donorName,
  appointment,
  onSubmit,
  onDone,
  onCancel,
}) {
  const [dateTime, setDateTime] = useState(() =>
    toLocalInputValue(appointment?.requested_at || appointment?.scheduled_at)
  );
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const validationError = validateAppointmentInput(dateTime);
    if (validationError) {
      setFieldError(validationError);
      inputRef.current?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError("");
    setFieldError("");

    try {
      const result = await onSubmit(toIso8601(dateTime));
      showFlashMessage(result?.message || "تم إرسال الموعد للمتبرع للمراجعة.");
      onDone?.(result?.data);
    } catch (requestError) {
      const msg = requestError?.data?.errors?.scheduled_at;
      if (msg) {
        setFieldError([].concat(msg).join(" "));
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
        aria-labelledby="appt-propose-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 id="appt-propose-title" style={{ margin: 0 }}>{title}</h2>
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

        {donorName && (
          <p className="org-sub" style={{ marginBottom: 12 }}>
            المتبرع: <strong>{donorName}</strong>
          </p>
        )}

        {appointment?.status && appointment.status !== "none" && (
          <div className="org-card org-pad mb-3" style={{ background: "#f8fafc", padding: "12px" }}>
            <div style={{ marginBottom: 6 }}>
              <AppointmentStatusChip status={appointment.status} />
            </div>
            {appointment.scheduled_at && (
              <div className="org-sub" style={{ margin: "4px 0" }}>
                {appointment.status === "change_requested" && !appointment.requested_at ? "الوقت الذي طلبه المتبرع" : "الموعد"}: <bdi>{formatAppointmentDate(appointment.scheduled_at)}</bdi>
              </div>
            )}
            {appointment.requested_at && (
              <div className="org-sub" style={{ margin: "4px 0", color: "var(--hayat-red, #b91c1c)" }}>
                الوقت الذي طلبه المتبرع: <bdi>{formatAppointmentDate(appointment.requested_at)}</bdi>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="org-notice org-notice-error mb-3" role="alert">
            <i className="ti ti-alert-circle" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="appt-propose-input" className="form-label">
            التاريخ والوقت <span aria-hidden="true">*</span>
          </label>
          <input
            ref={inputRef}
            id="appt-propose-input"
            type="datetime-local"
            className={`form-control${fieldError ? " is-invalid" : ""}`}
            dir="ltr"
            value={dateTime}
            disabled={busy}
            onChange={(event) => {
              setDateTime(event.target.value);
              setFieldError("");
              setError("");
            }}
          />
          {fieldError && (
            <div className="invalid-feedback d-block" role="alert">
              {fieldError}
            </div>
          )}
          <small className="form-text text-muted d-block mt-1">
            الأوقات حسب توقيت الجهاز. يُرسل الموعد للطرف الآخر للمراجعة.
          </small>
        </div>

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
            {busy ? "جاري الإرسال…" : "إرسال الموعد للمتبرع"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AppointmentChangeModal({
  title = "طلب وقت آخر",
  appointment,
  onSubmit,
  onDone,
  onCancel,
}) {
  const [dateTime, setDateTime] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const validationError = validateAppointmentInput(dateTime, {
      differentFrom: appointment?.scheduled_at,
    });
    if (validationError) {
      setFieldError(validationError);
      inputRef.current?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError("");
    setFieldError("");

    try {
      const result = await onSubmit(toIso8601(dateTime));
      showFlashMessage(result?.message || "تم إرسال الوقت البديل للمؤسسة للمراجعة.");
      onDone?.(result?.data);
    } catch (requestError) {
      const msg = requestError?.data?.errors?.requested_at;
      if (msg) {
        setFieldError([].concat(msg).join(" "));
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
        aria-labelledby="appt-change-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 id="appt-change-title" style={{ margin: 0 }}>{title}</h2>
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

        {appointment?.scheduled_at && (
          <div className="org-card org-pad mb-3" style={{ background: "#f8fafc", padding: "12px" }}>
            <div style={{ marginBottom: 6 }}>
              <AppointmentStatusChip status={appointment.status} />
            </div>
            <div className="org-sub" style={{ margin: 0 }}>
              الموعد المقترح حاليًا: <bdi>{formatAppointmentDate(appointment.scheduled_at)}</bdi>
            </div>
          </div>
        )}

        {error && (
          <div className="org-notice org-notice-error mb-3" role="alert">
            <i className="ti ti-alert-circle" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="appt-change-input" className="form-label">
            التاريخ والوقت البديل <span aria-hidden="true">*</span>
          </label>
          <input
            ref={inputRef}
            id="appt-change-input"
            type="datetime-local"
            className={`form-control${fieldError ? " is-invalid" : ""}`}
            dir="ltr"
            value={dateTime}
            disabled={busy}
            onChange={(event) => {
              setDateTime(event.target.value);
              setFieldError("");
              setError("");
            }}
          />
          {fieldError && (
            <div className="invalid-feedback d-block" role="alert">
              {fieldError}
            </div>
          )}
          <small className="form-text text-muted d-block mt-1">
            الأوقات حسب توقيت الجهاز. يُرسل الموعد للطرف الآخر للمراجعة.
          </small>
        </div>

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
            {busy ? "جاري الإرسال…" : "إرسال الوقت للمؤسسة"}
          </button>
        </div>
      </form>
    </div>
  );
}
