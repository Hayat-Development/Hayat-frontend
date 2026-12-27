import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import BloodTypeResultModal from "../../components/org/BloodTypeResultModal";
import OrgShell from "../../components/org/OrgShell";
import { EmptyState, Field, Notice } from "../../components/org/ui";
import {
  AppointmentProposeModal,
  AppointmentStatusChip,
} from "../../components/shared/AppointmentModals";
import {
  normalizeRole,
  ROLES,
  voluntaryKindLabel,
  VOLUNTARY_STATUSES,
} from "../../constants/org";
import { useSession } from "../../context/SessionContext";
import { showFlashMessage } from "../../flashMessage";
import useOrgRequest from "../../hooks/useOrgRequest";
import {
  formatAppointmentDate,
  proposeVoluntaryAppointment,
} from "../../services/appointmentApi";
import {
  declineBankVoluntaryRequest,
  getBankVoluntaryRequest,
  submitVoluntaryBloodTypeResult,
  validateDeclineReason,
} from "../../services/voluntaryApi";

function statusColor(status) {
  if (status === "accepted" || status === "completed") return "ok";
  if (status === "pending") return "warn";
  if (status === "declined" || status === "cancelled") return "stop";
  return "wait";
}

function DeclineVoluntaryModal({ onSubmit, onDone, onCancel }) {
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const validationError = validateDeclineReason(reason);
    if (validationError) {
      setFieldError(validationError);
      ref.current?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    setFieldError("");
    setError("");

    try {
      const result = await onSubmit(reason.trim());
      showFlashMessage(result?.message || "تم تسجيل الاعتذار عن الطلب.");
      onDone?.(result?.data);
    } catch (requestError) {
      const msg = requestError?.data?.errors?.reason;
      if (msg) setFieldError([].concat(msg).join(" "));
      else setError(getApiErrorMessages(requestError).join(" "));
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
        className="org-modal org-modal-danger"
        role="dialog"
        aria-modal="true"
        aria-labelledby="decline-vol-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 id="decline-vol-title">الاعتذار عن الطلب</h2>
        <p>أدخل سبب الاعتذار للمتبرع (5–400 حرف).</p>
        <Notice type="error">{error}</Notice>
        <Field id="decline-vol-reason" label="سبب الاعتذار" required error={fieldError}>
          <textarea
            ref={ref}
            id="decline-vol-reason"
            rows={3}
            maxLength={400}
            className={`form-control${fieldError ? " is-invalid" : ""}`}
            value={reason}
            disabled={busy}
            onChange={(event) => {
              setReason(event.target.value);
              setFieldError("");
            }}
          />
        </Field>
        <div className="org-modal-actions">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            تراجع
          </button>
          <button type="submit" className="btn btn-danger" disabled={busy}>
            {busy ? "جاري التنفيذ…" : "تأكيد الاعتذار"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VoluntaryDetailsPage() {
  const { id } = useParams();
  return <VoluntaryDetails key={id} id={id} />;
}

function VoluntaryDetails({ id }) {
  const session = useSession();
  const isRep = normalizeRole(session?.role) === ROLES.REP;

  const [showProposeModal, setShowProposeModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [actionError, setActionError] = useState("");

  const loadDetails = useCallback(
    (signal) => getBankVoluntaryRequest(id, signal),
    [id]
  );
  const { data, loading, coldStart, error, reload } = useOrgRequest(loadDetails);
  const request = data?.data;

  const appt = request?.appointment;
  const isBloodCheck = request?.kind === "blood_type_check";

  return (
    <OrgShell
      title="تفاصيل الطلب الطوعي"
      actions={
        <Link to="/org/voluntary-requests" className="btn btn-outline-secondary">
          <i className="ti ti-arrow-right" aria-hidden="true" /> العودة للطلبات الطوعية
        </Link>
      }
    >
      <Notice type="error">{actionError}</Notice>

      {loading ? (
        <section className="org-card org-pad" role="status">
          {coldStart && <p className="org-sub">نجهّز الخادم…</p>}
          <p>جارٍ تحميل تفاصيل الطلب…</p>
        </section>
      ) : error || !request ? (
        <section className="org-card org-pad">
          {error?.status === 404 ? (
            <EmptyState
              title="الطلب غير موجود"
              text="الطلب غير موجود أو لا يتبع لمؤسستك."
            />
          ) : (
            <Notice type="error">
              {error ? getApiErrorMessages(error).join(" ") : "تعذر تحميل تفاصيل الطلب."}
            </Notice>
          )}
          <div className="org-form-actions">
            {error?.status !== 404 && (
              <button type="button" className="btn btn-outline-secondary" onClick={reload}>
                إعادة المحاولة
              </button>
            )}
            <Link to="/org/voluntary-requests" className="btn btn-primary">
              العودة للطلبات الطوعية
            </Link>
          </div>
        </section>
      ) : (
        <section className="org-card org-pad">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <h2 className="org-h2" style={{ margin: 0 }}>
              {voluntaryKindLabel(request)}
            </h2>
            <span className={`org-chip org-chip-${statusColor(request.status)}`}>
              {VOLUNTARY_STATUSES[request.status] || request.status}
            </span>
          </div>

          <dl className="org-dl mb-3">
            <div>
              <dt>اسم المتبرع</dt>
              <dd><strong>{request.donor?.name || "—"}</strong></dd>
            </div>
            <div>
              <dt>فصيلة الدم الحالية</dt>
              <dd><bdi>{request.donor?.blood_type || "غير معروفة"}</bdi></dd>
            </div>
            <div>
              <dt>المدينة والمنطقة</dt>
              <dd>{[request.donor?.city, request.donor?.area].filter(Boolean).join(" — ") || "—"}</dd>
            </div>
            {request.donor?.phone && (
              <div>
                <dt>رقم الجوال</dt>
                <dd dir="ltr" className="org-ltr">{request.donor.phone}</dd>
              </div>
            )}
          </dl>

          {request.notes && (
            <div className="mb-3">
              <div className="org-sub" style={{ marginBottom: 4 }}>ملاحظة المتبرع:</div>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>
                {request.notes}
              </p>
            </div>
          )}

          {request.status === "pending" && (
            <>
              <p className="org-sub">لم تحدد المؤسسة موعدًا بعد.</p>
              {isBloodCheck && !request.wants_to_donate && (
                <p className="org-sub">هذا طلب فحص فصيلة، ولا يُحتسب تبرعًا.</p>
              )}
              <div className="org-form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowProposeModal(true)}
                >
                  <i className="ti ti-calendar-plus" aria-hidden="true" /> قبول الطلب وتحديد موعد
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => setShowDeclineModal(true)}
                >
                  <i className="ti ti-x" aria-hidden="true" /> الاعتذار عن الطلب
                </button>
              </div>
            </>
          )}

          {request.status === "accepted" && (
            <>
              <div className="org-card org-pad mb-3" style={{ background: "#f8fafc", padding: 14 }}>
                <div style={{ marginBottom: 8 }}>
                  <AppointmentStatusChip status={appt?.status || "none"} />
                </div>
                {appt?.scheduled_at && (
                  <p style={{ margin: "4px 0", fontWeight: 600 }}>
                    {appt.status === "change_requested" && !appt.requested_at ? "الوقت الذي طلبه المتبرع" : "الموعد"}: <bdi>{formatAppointmentDate(appt.scheduled_at)}</bdi>
                  </p>
                )}
                {appt?.requested_at && (
                  <p style={{ margin: "4px 0", color: "var(--hayat-red, #b91c1c)" }}>
                    الوقت الذي طلبه المتبرع: <bdi>{formatAppointmentDate(appt.requested_at)}</bdi>
                  </p>
                )}
                {isBloodCheck && !request.wants_to_donate && (
                  <p className="org-sub" style={{ margin: "6px 0 0" }}>
                    هذا طلب فحص فصيلة، ولا يُحتسب تبرعًا.
                  </p>
                )}
              </div>

              <div className="org-form-actions" style={{ flexWrap: "wrap" }}>
                {request.can_schedule && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowProposeModal(true)}
                  >
                    <i className="ti ti-calendar-time" aria-hidden="true" /> مراجعة الوقت وإرسال موعد
                  </button>
                )}

                {appt?.status === "accepted" && isBloodCheck && (
                  isRep ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setShowResultModal(true)}
                    >
                      <i className="ti ti-flask" aria-hidden="true" /> تسجيل النتيجة وإكمال الفحص
                    </button>
                  ) : (
                    <p className="org-sub" style={{ margin: 0 }}>
                      اعتماد نتيجة فصيلة الدم متاح للممثل الرسمي فقط.
                    </p>
                  )
                )}
              </div>
            </>
          )}

          {request.status === "completed" && (
            <div className="org-notice org-notice-success" role="status">
              <i className="ti ti-circle-check" aria-hidden="true" />
              <div>
                <strong>تم الفحص وتسجيل الفصيلة</strong>
                {request.lab_reference && <p>مرجع الفحص <bdi>{request.lab_reference}</bdi></p>}
                <p style={{ margin: "4px 0 0" }}>
                  {request.wants_to_donate
                    ? "تم اعتماد الفصيلة. رغبة المتبرع بالتبرع محفوظة، وسجل التبرع يتطلب توثيق التبرع الفعلي."
                    : "تم إجراء الفحص وتسجيل الفصيلة. لا يُحتسب هذا الطلب تبرعًا ولا يمنح نقاطًا."}
                </p>
              </div>
            </div>
          )}

          {request.status === "declined" && request.decision_reason && (
            <div className="org-notice org-notice-error" role="status">
              <i className="ti ti-info-circle" aria-hidden="true" />
              <div>
                <strong>سبب الاعتذار</strong>
                <p style={{ margin: "4px 0 0" }}>{request.decision_reason}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {showProposeModal && request && (
        <AppointmentProposeModal
          title={
            appt?.status === "change_requested"
              ? "مراجعة الوقت وإرسال موعد"
              : request.status === "pending"
                ? "قبول الطلب وإرسال موعد"
                : "تعديل الموعد"
          }
          donorName={request.donor?.name}
          appointment={appt}
          onSubmit={(scheduledAt) =>
            proposeVoluntaryAppointment(request.id, {
              scheduled_at: scheduledAt,
              expected_version: request.version,
            })
          }
          onDone={(updated, conflictErr) => {
            setShowProposeModal(false);
            if (conflictErr) {
              setActionError(getApiErrorMessages(conflictErr).join(" "));
            }
            if (updated || conflictErr) reload();
          }}
          onCancel={() => setShowProposeModal(false)}
        />
      )}

      {showDeclineModal && request && (
        <DeclineVoluntaryModal
          onSubmit={(reason) =>
            declineBankVoluntaryRequest(request.id, {
              reason,
              expected_version: request.version,
            })
          }
          onDone={(updated, conflictErr) => {
            setShowDeclineModal(false);
            if (conflictErr) {
              setActionError(getApiErrorMessages(conflictErr).join(" "));
            }
            if (updated || conflictErr) reload();
          }}
          onCancel={() => setShowDeclineModal(false)}
        />
      )}

      {showResultModal && request && isRep && (
        <BloodTypeResultModal
          donorName={request.donor?.name}
          currentBloodType={request.donor?.blood_type}
          canConfirmHistory={request.donor?.donation_history_locked === false}
          onSubmit={(payload) =>
            submitVoluntaryBloodTypeResult(request.id, {
              ...payload,
              expected_version: request.version,
            })
          }
          onDone={(updated, conflictErr) => {
            setShowResultModal(false);
            if (conflictErr) {
              setActionError(getApiErrorMessages(conflictErr).join(" "));
            }
            if (updated || conflictErr) reload();
          }}
          onCancel={() => setShowResultModal(false)}
        />
      )}
    </OrgShell>
  );
}
