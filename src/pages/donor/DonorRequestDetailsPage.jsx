import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getDonorRequestDetails,
  getDonorActiveCommitment,
  respondToDonorRequest,
  getApiErrorMessages,
} from "../../api";

import DonorShell from "../../components/donor/DonorShell";
import { ActionDialog } from "../../components/org/StatusDialog";
import {
  AppointmentChangeModal,
  AppointmentStatusChip,
} from "../../components/shared/AppointmentModals";
import useOrgRequest from "../../hooks/useOrgRequest";
import {
  formatAppointmentDate,
  replyCampaignAppointment,
} from "../../services/appointmentApi";

import { REQUEST_PRIORITIES, REQUEST_STATUSES } from "../../constants/org";
import "../../styles/donor.css";

const ACTIONS = {
  accepted: {
    title: "قبول طلب التبرع",
    text: "هل أنت متأكد من رغبتك في قبول طلب التبرع والتنسيق مع المؤسسة؟",
    confirmText: "تأكيد القبول",
    success: "تم قبول طلب التبرع بنجاح.",
    danger: false,
  },

  declined: {
    title: "الاعتذار عن الطلب",
    text: "هل أنت متأكد من رغبتك في الاعتذار عن طلب التبرع؟",
    confirmText: "تأكيد الاعتذار",
    success: "تم تسجيل اعتذارك بنجاح.",
    danger: false,
  },

  withdrawn: {
    title: "التراجع عن القبول",
    text: "سيتم إنهاء التنسيق الجاري مع المؤسسة. هل تريد المتابعة؟",
    confirmText: "تأكيد",
    success: "تم التراجع عن القبول بنجاح.",
    danger: true,
  },
};

function responseLabel(response) {
  switch (response?.status) {
    case "accepted":
      return response.is_active
        ? "قبول جارٍ"
        : "قبول منتهٍ";

    case "declined":
      return "تم الاعتذار";

    case "withdrawn":
      return "تم التراجع عن القبول";

    default:
      return "لم تتم الاستجابة";
  }
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("ar-PS");
}

export default function DonorRequestDetailsPage() {
  const { id } = useParams();

  return <DonorRequestDetails key={id} id={id} />;
}

function DonorRequestDetails({ id }) {
  const [action, setAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirmAppt, setConfirmAppt] = useState(false);
  const [showChangeAppt, setShowChangeAppt] = useState(false);

  const loadRequest = useCallback(
    (signal) => getDonorRequestDetails(id, signal),
    [id]
  );

  const details = useOrgRequest(loadRequest);

  const commitment = useOrgRequest(
    getDonorActiveCommitment
  );

  const request = details.data?.data;
  const activeCommitment = commitment.data?.data;
  const selectedAction = ACTIONS[action];

  async function saveResponse() {
    setActionError(null);

    try {
      return await respondToDonorRequest(id, action);
    } catch (error) {
      if (error.status === 409 || error.status === 403) {
        setAction(null);
        setActionError(error);
        details.reload();
        commitment.reload();
      }

      throw error;
    }
  }

  function handleSuccess() {
    setAction(null);
    setActionError(null);
    details.reload();
    commitment.reload();
  }

  const myAppointment = request?.my_response?.appointment;
  const canReplyAppointment =
    request?.my_response?.status === "accepted" &&
    request?.my_response?.is_active &&
    request.my_response.can_reply_appointment === true;

  async function acceptCampaignAppointment() {
    setActionError(null);
    try {
      return await replyCampaignAppointment(id, {
        status: "accepted",
        expected_version: myAppointment.appointment_version,
      });
    } catch (error) {
      if (error.status === 409 || error.status === 403) {
        setConfirmAppt(false);
        setActionError(error);
        details.reload();
        commitment.reload();
      }
      throw error;
    }
  }

  return (
    <DonorShell
      title="تفاصيل طلب الدم"
      actions={
        <Link
          to="/donor/requests"
          className="donor-btn donor-btn-secondary"
        >
          <i className="ti ti-arrow-right" />
          العودة إلى الطلبات
        </Link>
      }
    >
      {actionError && (
        <div
          className="donor-alert donor-alert-error"
          role="alert"
        >
          <i className="ti ti-alert-circle" />

          <div>
            {getApiErrorMessages(actionError).map(
              (message, index) => (
                <p key={index}>{message}</p>
              )
            )}

            {actionError.data?.data?.request_id && (
              <Link
                to={`/donor/requests/${actionError.data.data.request_id}`}
              >
                عرض التنسيق الجاري
              </Link>
            )}
          </div>
        </div>
      )}

      {details.loading ? (
        <section
          className="donor-panel"
          role="status"
          aria-label="جارٍ تحميل تفاصيل الطلب"
        >
          <div className="donor-panel-body">
            <div
              className="donor-skeleton"
              style={{ height: 220 }}
            />

            <p className="donor-field-hint">
              جارٍ تحميل تفاصيل الطلب...
            </p>
          </div>
        </section>
      ) : details.error || !request ? (
        <section className="donor-panel">
          <div className="donor-panel-body">
            <div
              className="donor-alert donor-alert-error"
              role="alert"
            >
              <i className="ti ti-alert-circle" />

              <div>
                <strong>
                  {details.error?.status === 404
                    ? "طلب الدم غير موجود أو غير متاح لك"
                    : "تعذر تحميل تفاصيل الطلب"}
                </strong>

                {details.error &&
                  getApiErrorMessages(details.error).map(
                    (message, index) => (
                      <p key={index}>{message}</p>
                    )
                  )}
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

              <Link
                to="/donor/requests"
                className="donor-btn donor-btn-primary"
              >
                العودة إلى الطلبات
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          {request.bank_available === false && (
            <div
              className="donor-alert donor-alert-warning"
              role="alert"
            >
              المؤسسة غير متاحة للتنسيق حاليًا.
            </div>
          )}

          {request.cancel_reason && (
            <div
              className="donor-alert donor-alert-warning"
              role="status"
            >
              <div>
                <strong>سبب إلغاء الطلب</strong>
                <p>{request.cancel_reason}</p>
              </div>
            </div>
          )}

          {activeCommitment &&
            String(activeCommitment.id) !== String(id) && (
              <div className="donor-alert donor-alert-info">
                <div>
                  <strong>لديك تنسيق آخر جارٍ</strong>

                  <p>
                    <Link
                      to={`/donor/requests/${activeCommitment.id}`}
                    >
                      عرض تفاصيل التنسيق الجاري
                    </Link>
                  </p>
                </div>
              </div>
            )}

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>بيانات طلب الدم</h2>
            </div>

            <div className="donor-panel-body">
              <div className="donor-grid">
                <article className="donor-stat donor-stat-red">
                  <div className="donor-stat-icon">
                    <i className="ti ti-droplet" />
                  </div>

                  <div className="donor-stat-label">
                    فصيلة الدم المطلوبة
                  </div>

                  <div className="donor-stat-value donor-blood-type">
                    {request.blood_type || "—"}
                  </div>
                </article>

                <article className="donor-stat donor-stat-blue">
                  <div className="donor-stat-icon">
                    <i className="ti ti-droplets" />
                  </div>

                  <div className="donor-stat-label">
                    الوحدات المطلوبة
                  </div>

                  <div className="donor-stat-value">
                    {request.units ?? "—"}
                  </div>
                </article>

                <article className="donor-stat donor-stat-yellow">
                  <div className="donor-stat-icon">
                    <i className="ti ti-alert-circle" />
                  </div>

                  <div className="donor-stat-label">
                    أولوية الطلب
                  </div>

                  <div className="donor-stat-value">
                    {REQUEST_PRIORITIES[request.priority] ||
                      request.priority ||
                      "—"}
                  </div>
                </article>

                <article className="donor-stat donor-stat-green">
                  <div className="donor-stat-icon">
                    <i className="ti ti-file-description" />
                  </div>

                  <div className="donor-stat-label">
                    حالة الطلب
                  </div>

                  <div className="donor-stat-value">
                    {REQUEST_STATUSES[request.status] ||
                      request.status ||
                      "—"}
                  </div>
                </article>
              </div>
            </div>
          </section>

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>بيانات المؤسسة</h2>
            </div>

            <div className="donor-panel-body">
              <div className="donor-form-grid">
                <div>
                  <div className="donor-stat-label">
                    اسم المؤسسة
                  </div>

                  <strong>
                    {request.bank?.name || "—"}
                  </strong>
                </div>

                <div>
                  <div className="donor-stat-label">
                    المدينة
                  </div>

                  <strong>
                    {request.bank?.city || "—"}
                  </strong>
                </div>

                <div>
                  <div className="donor-stat-label">
                    المنطقة
                  </div>

                  <strong>
                    {request.bank?.area || "—"}
                  </strong>
                </div>

                <div>
                  <div className="donor-stat-label">
                    رقم التواصل
                  </div>

                  {request.bank_available && request.bank?.phone ? (
                    <a
                      href={`tel:${request.bank.phone}`}
                      dir="ltr"
                    >
                      {request.bank.phone}
                    </a>
                  ) : (
                    <strong>غير متوفر</strong>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>تعليمات الحضور</h2>
            </div>

            <div className="donor-panel-body">
              <p
                style={{
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  lineHeight: 1.9,
                }}
              >
                {request.notes ||
                  "لا توجد تعليمات حضور إضافية."}
              </p>
            </div>
          </section>

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>استجابتك للطلب</h2>
            </div>

            <div className="donor-panel-body">
              <div className="donor-form-grid">
                <div>
                  <div className="donor-stat-label">
                    حالة الاستجابة
                  </div>

                  <strong>
                    {responseLabel(request.my_response)}
                  </strong>
                </div>

                <div>
                  <div className="donor-stat-label">
                    تاريخ الاستجابة
                  </div>

                  <strong>
                    {formatDate(
                      request.my_response?.responded_at
                    )}
                  </strong>
                </div>

                {request.my_response?.released_at && (
                  <div>
                    <div className="donor-stat-label">
                      تاريخ انتهاء التنسيق
                    </div>

                    <strong>
                      {formatDate(
                        request.my_response.released_at
                      )}
                    </strong>
                  </div>
                )}
              </div>

              {request.my_response?.status === "accepted" &&
                request.my_response?.is_active &&
                myAppointment &&
                myAppointment.status !== "none" && (
                  <div
                    className="org-card org-pad"
                    style={{ background: "#f8fafc", padding: 14, marginTop: 16 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                      <span className="donor-stat-label" style={{ margin: 0 }}>حالة الموعد:</span>
                      <AppointmentStatusChip status={myAppointment.status} />
                    </div>
                    {myAppointment.scheduled_at && (
                      <p style={{ margin: "4px 0", fontWeight: 600 }}>
                        {myAppointment.status === "change_requested" && !myAppointment.requested_at ? "الوقت الذي طلبته" : "الموعد"}:{" "}
                        <bdi>{formatAppointmentDate(myAppointment.scheduled_at)}</bdi>
                      </p>
                    )}
                    {myAppointment.requested_at && (
                      <p style={{ margin: "4px 0", color: "var(--hayat-red, #b91c1c)" }}>
                        الوقت الذي طلبته:{" "}
                        <bdi>{formatAppointmentDate(myAppointment.requested_at)}</bdi>
                      </p>
                    )}
                  </div>
                )}

              <div className="donor-form-actions" style={{ flexWrap: "wrap" }}>
                {canReplyAppointment && (
                  <>
                    <button
                      type="button"
                      className="donor-btn donor-btn-primary"
                      disabled={Boolean(action)}
                      onClick={() => setConfirmAppt(true)}
                    >
                      <i className="ti ti-calendar-check" />
                      أوافق على الموعد
                    </button>

                    <button
                      type="button"
                      className="donor-btn donor-btn-secondary"
                      disabled={Boolean(action)}
                      onClick={() => setShowChangeAppt(true)}
                    >
                      <i className="ti ti-calendar-time" />
                      طلب وقت آخر
                    </button>
                  </>
                )}

                {request.can_accept === true && (
                  <button
                    type="button"
                    className="donor-btn donor-btn-primary"
                    disabled={Boolean(action)}
                    onClick={() => setAction("accepted")}
                  >
                    <i className="ti ti-check" />
                    قبول الطلب
                  </button>
                )}

                {request.can_decline === true && (
                  <button
                    type="button"
                    className="donor-btn donor-btn-secondary"
                    disabled={Boolean(action)}
                    onClick={() => setAction("declined")}
                  >
                    <i className="ti ti-x" />
                    الاعتذار عن الطلب
                  </button>
                )}

                {request.can_withdraw === true && (
                  <button
                    type="button"
                    className="donor-btn donor-btn-primary"
                    disabled={Boolean(action)}
                    onClick={() => setAction("withdrawn")}
                  >
                    <i className="ti ti-arrow-back-up" />
                    التراجع عن القبول
                  </button>
                )}

                {!request.can_accept &&
                  !request.can_decline &&
                  !request.can_withdraw &&
                  !canReplyAppointment && (
                    <p className="donor-field-hint">
                      لا توجد إجراءات متاحة لهذا الطلب حاليًا.
                    </p>
                  )}
              </div>
            </div>
          </section>

          <div className="donor-medical-note">
            <i className="ti ti-stethoscope" />
            {" "}
            قبول الطلب يعني الموافقة على التنسيق الأولي
            فقط، وتبقى الأهلية الطبية النهائية والفحوصات
            مسؤولية المؤسسة المختصة.
          </div>
        </>
      )}

      {selectedAction && (
        <ActionDialog
          title={selectedAction.title}
          text={selectedAction.text}
          confirmText={selectedAction.confirmText}
          success={selectedAction.success}
          danger={selectedAction.danger}
          save={saveResponse}
          onDone={handleSuccess}
          onCancel={() => setAction(null)}
        />
      )}

      {confirmAppt && myAppointment && (
        <ActionDialog
          title="الموافقة على الموعد؟"
          text="سيُرسل قبولك للمؤسسة لتأكيد وقت الحضور فقط، ولا يُسجّل تبرعًا أو يمنح نقاطًا."
          confirmText="أوافق"
          success="تم تأكيد الموعد بنجاح."
          danger={false}
          save={acceptCampaignAppointment}
          onDone={() => {
            setConfirmAppt(false);
            handleSuccess();
          }}
          onCancel={() => setConfirmAppt(false)}
        />
      )}

      {showChangeAppt && myAppointment && (
        <AppointmentChangeModal
          appointment={myAppointment}
          onSubmit={(requestedAt) =>
            replyCampaignAppointment(id, {
              status: "change_requested",
              requested_at: requestedAt,
              expected_version: myAppointment.appointment_version,
            })
          }
          onDone={() => {
            setShowChangeAppt(false);
            handleSuccess();
          }}
          onCancel={() => setShowChangeAppt(false)}
        />
      )}
    </DonorShell>
  );
}
