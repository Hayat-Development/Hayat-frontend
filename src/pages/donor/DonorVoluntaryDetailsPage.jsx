import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import DonorShell from "../../components/donor/DonorShell";
import { ActionDialog } from "../../components/org/StatusDialog";
import {
  AppointmentChangeModal,
  AppointmentStatusChip,
} from "../../components/shared/AppointmentModals";
import { VOLUNTARY_KINDS, VOLUNTARY_STATUSES } from "../../constants/org";
import useOrgRequest from "../../hooks/useOrgRequest";
import {
  formatAppointmentDate,
  replyVoluntaryAppointment,
} from "../../services/appointmentApi";
import {
  cancelDonorVoluntaryRequest,
  getDonorVoluntaryRequest,
} from "../../services/voluntaryApi";
import "../../styles/donor.css";

function statusColor(status) {
  if (status === "accepted" || status === "completed") return "ok";
  if (status === "pending") return "warn";
  if (status === "declined" || status === "cancelled") return "stop";
  return "wait";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ar-PS");
}

export default function DonorVoluntaryDetailsPage() {
  const { id } = useParams();
  return <DonorVoluntaryDetails key={id} id={id} />;
}

function DonorVoluntaryDetails({ id }) {
  const [confirmAccept, setConfirmAccept] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [actionError, setActionError] = useState("");

  const loadDetails = useCallback(
    (signal) => getDonorVoluntaryRequest(id, signal),
    [id]
  );
  const details = useOrgRequest(loadDetails);
  const request = details.data?.data;

  async function acceptAppointment() {
    setActionError("");
    try {
      return await replyVoluntaryAppointment(id, {
        status: "accepted",
        expected_version: request.version ?? request.appointment?.version,
      });
    } catch (error) {
      if (error?.status === 409) {
        setConfirmAccept(false);
        setActionError(getApiErrorMessages(error).join(" "));
        details.reload();
      }
      throw error;
    }
  }

  async function cancelRequest() {
    setActionError("");
    try {
      return await cancelDonorVoluntaryRequest(id, request.version);
    } catch (error) {
      if (error?.status === 409) {
        setConfirmCancel(false);
        setActionError(getApiErrorMessages(error).join(" "));
        details.reload();
      }
      throw error;
    }
  }

  return (
    <DonorShell
      title="تفاصيل الطلب الطوعي"
      actions={
        <Link to="/donor/voluntary-requests" className="donor-btn donor-btn-secondary">
          <i className="ti ti-arrow-right" aria-hidden="true" />
          العودة للطلبات الطوعية
        </Link>
      }
    >
      {actionError && (
        <div className="donor-alert donor-alert-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {details.loading ? (
        <section className="donor-panel" role="status" aria-label="جارٍ تحميل تفاصيل الطلب">
          <div className="donor-panel-body">
            <div className="donor-skeleton" style={{ height: 220 }} />
            <p className="donor-field-hint">جارٍ تحميل تفاصيل الطلب...</p>
          </div>
        </section>
      ) : details.error || !request ? (
        <section className="donor-panel">
          <div className="donor-panel-body">
            <div className="donor-alert donor-alert-error" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true" />
              <div>
                <strong>
                  {details.error?.status === 404
                    ? "الطلب غير موجود أو خارج نطاق صلاحيتك"
                    : "تعذر تحميل تفاصيل الطلب"}
                </strong>
                {details.error &&
                  getApiErrorMessages(details.error).map((msg, idx) => (
                    <p key={idx}>{msg}</p>
                  ))}
              </div>
            </div>
            <div className="donor-form-actions">
              <button
                type="button"
                className="donor-btn donor-btn-secondary"
                onClick={details.reload}
              >
                إعادة المحاولة
              </button>
              <Link to="/donor/voluntary-requests" className="donor-btn donor-btn-primary">
                العودة للطلبات الطوعية
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="donor-panel">
            <div
              className="donor-panel-header"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}
            >
              <h2>{VOLUNTARY_KINDS[request.kind] || request.kind}</h2>
              <span className={`org-chip org-chip-${statusColor(request.status)}`}>
                {VOLUNTARY_STATUSES[request.status] || request.status}
              </span>
            </div>
            <div className="donor-panel-body">
              <div className="donor-form-grid">
                <div>
                  <div className="donor-stat-label">المؤسسة</div>
                  <strong>{request.bank?.name || "—"}</strong>
                </div>
                <div>
                  <div className="donor-stat-label">المدينة والمنطقة</div>
                  <strong>
                    {[request.bank?.city, request.bank?.area].filter(Boolean).join(" — ") || "—"}
                  </strong>
                </div>
                <div>
                  <div className="donor-stat-label">تاريخ الإرسال</div>
                  <strong><bdi>{formatDate(request.created_at)}</bdi></strong>
                </div>
                {request.bank?.phone && (
                  <div>
                    <div className="donor-stat-label">رقم التواصل</div>
                    <a href={`tel:${request.bank.phone}`} dir="ltr">
                      {request.bank.phone}
                    </a>
                  </div>
                )}
              </div>

              {request.notes && (
                <div style={{ marginTop: 16 }}>
                  <div className="donor-stat-label">ملاحظاتك</div>
                  <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "4px 0 0" }}>
                    {request.notes}
                  </p>
                </div>
              )}

              {request.status === "declined" && request.decline_reason && (
                <div className="donor-alert donor-alert-warning" style={{ marginTop: 16 }} role="status">
                  <i className="ti ti-info-circle" aria-hidden="true" />
                  <div>
                    <strong>سبب اعتذار المؤسسة</strong>
                    <p>{request.decline_reason}</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>حالة الموعد والتنسيق</h2>
            </div>
            <div className="donor-panel-body">
              {request.status === "pending" && (
                <div className="donor-alert donor-alert-info" role="status">
                  <i className="ti ti-clock" aria-hidden="true" />
                  <span>وصل طلبك للمؤسسة وبانتظار قبولها وإرسال موعد.</span>
                </div>
              )}

              {request.status === "completed" && (
                <div className="donor-alert donor-alert-success" role="status">
                  <i className="ti ti-circle-check" aria-hidden="true" />
                  <div>
                    <strong>تم الفحص وتسجيل الفصيلة</strong>
                    <p>تم إجراء الفحص واعتماد النتيجة في ملفك؛ لا يُحتسب هذا الطلب تبرعًا.</p>
                  </div>
                </div>
              )}

              {request.appointment && request.appointment.status !== "none" ? (
                <div className="org-card org-pad mb-3" style={{ background: "#f8fafc", padding: 14 }}>
                  <div style={{ marginBottom: 8 }}>
                    <AppointmentStatusChip status={request.appointment.status} />
                  </div>
                  {request.appointment.scheduled_at && (
                    <p style={{ margin: "4px 0", fontWeight: 600 }}>
                      الموعد المقترح:{" "}
                      <bdi>{formatAppointmentDate(request.appointment.scheduled_at)}</bdi>
                    </p>
                  )}
                  {request.appointment.requested_at && (
                    <p style={{ margin: "4px 0", color: "var(--hayat-red, #b91c1c)" }}>
                      الوقت الذي طلبته:{" "}
                      <bdi>{formatAppointmentDate(request.appointment.requested_at)}</bdi>
                    </p>
                  )}
                  {request.appointment.status === "change_requested" && (
                    <p className="donor-field-hint" style={{ marginBottom: 0 }}>
                      أُرسل الوقت المطلوب للمؤسسة لمراجعته؛ لا يُعتبر الموعد مؤكدًا بعد.
                    </p>
                  )}
                </div>
              ) : (
                request.status === "accepted" && (
                  <p className="donor-field-hint">لم تحدد المؤسسة موعدًا بعد.</p>
                )
              )}

              <div className="donor-form-actions" style={{ flexWrap: "wrap" }}>
                {request.appointment?.status === "proposed" &&
                  request.status === "accepted" && (
                    <>
                      <button
                        type="button"
                        className="donor-btn donor-btn-primary"
                        onClick={() => setConfirmAccept(true)}
                      >
                        <i className="ti ti-calendar-check" aria-hidden="true" />
                        أوافق على الموعد
                      </button>
                      <button
                        type="button"
                        className="donor-btn donor-btn-secondary"
                        onClick={() => setShowChangeModal(true)}
                      >
                        <i className="ti ti-calendar-time" aria-hidden="true" />
                        طلب وقت آخر
                      </button>
                    </>
                  )}

                {(request.can_cancel ??
                  (request.status === "pending" || request.status === "accepted")) && (
                  <button
                    type="button"
                    className="donor-btn donor-btn-secondary"
                    onClick={() => setConfirmCancel(true)}
                  >
                    <i className="ti ti-arrow-back-up" aria-hidden="true" />
                    التراجع عن الطلب
                  </button>
                )}
              </div>
            </div>
          </section>

          <div className="donor-medical-note">
            <i className="ti ti-stethoscope" aria-hidden="true" />{" "}
            الترشيح والتوقيت للتنسيق الأولي فقط. الأهلية النهائية والفحوصات والتوافق الطبي مسؤولية المؤسسة المختصة.
          </div>
        </>
      )}

      {confirmAccept && request && (
        <ActionDialog
          title="الموافقة على الموعد؟"
          text="سيُرسل قبولك للمؤسسة لتأكيد وقت الحضور فقط، ولا يُسجّل تبرعًا أو يمنح نقاطًا."
          confirmText="أوافق"
          success="تم تأكيد الموعد بنجاح."
          danger={false}
          save={acceptAppointment}
          onDone={() => {
            setConfirmAccept(false);
            details.reload();
          }}
          onCancel={() => setConfirmAccept(false)}
        />
      )}

      {showChangeModal && request && (
        <AppointmentChangeModal
          appointment={request.appointment}
          onSubmit={(requestedAt) =>
            replyVoluntaryAppointment(id, {
              status: "change_requested",
              requested_at: requestedAt,
              expected_version: request.version ?? request.appointment?.version,
            })
          }
          onDone={() => {
            setShowChangeModal(false);
            details.reload();
          }}
          onCancel={() => setShowChangeModal(false)}
        />
      )}

      {confirmCancel && request && (
        <ActionDialog
          title="التراجع عن الطلب؟"
          text="سيصل التراجع للمؤسسة وينتهي التنسيق الحالي."
          confirmText="تأكيد التراجع"
          success="تم التراجع عن الطلب بنجاح."
          danger
          save={cancelRequest}
          onDone={() => {
            setConfirmCancel(false);
            details.reload();
          }}
          onCancel={() => setConfirmCancel(false)}
        />
      )}
    </DonorShell>
  );
}
