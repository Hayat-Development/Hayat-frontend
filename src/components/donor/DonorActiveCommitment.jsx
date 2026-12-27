import { Link } from "react-router-dom";
import { VOLUNTARY_KINDS, VOLUNTARY_STATUSES } from "../../constants/org";
import { formatAppointmentDate } from "../../services/appointmentApi";
import { AppointmentStatusChip } from "../shared/AppointmentModals";

export default function DonorActiveCommitment({
  commitment,
  voluntary,
}) {
  if (voluntary) {
    return (
      <section className="donor-panel">
        <div className="donor-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2>
            <i className="ti ti-heart-handshake" aria-hidden="true" />
            {" "}التنسيق الطوعي الجاري
          </h2>
          <span className={`org-chip org-chip-${voluntary.status === "accepted" ? "ok" : "warn"}`}>
            {VOLUNTARY_STATUSES[voluntary.status] || voluntary.status}
          </span>
        </div>

        <div className="donor-panel-body">
          <div className="donor-alert donor-alert-info" role="status">
            <i className="ti ti-calendar-event" aria-hidden="true" />
            <div>
              <strong>لديك {VOLUNTARY_KINDS[voluntary.kind] || "طلب طوعي"} جارٍ</strong>
              <p>
                {voluntary.status === "pending"
                  ? "وصل طلبك للمؤسسة وبانتظار قبولها وإرسال موعد."
                  : "تابعه مع المؤسسة من صفحة التفاصيل أو صفحة التبرع الطوعي."}
              </p>
            </div>
          </div>

          <div className="donor-form-grid">
            <div>
              <div className="donor-stat-label">المؤسسة</div>
              <strong>{voluntary.bank?.name || "غير محددة"}</strong>
            </div>

            <div>
              <div className="donor-stat-label">نوع الطلب</div>
              <strong>{VOLUNTARY_KINDS[voluntary.kind] || voluntary.kind || "—"}</strong>
            </div>

            <div>
              <div className="donor-stat-label">حالة الموعد</div>
              {voluntary.appointment?.status && voluntary.appointment.status !== "none" ? (
                <AppointmentStatusChip status={voluntary.appointment.status} />
              ) : (
                <strong>لم يُحدد بعد</strong>
              )}
            </div>

            {voluntary.appointment?.scheduled_at && (
              <div>
                <div className="donor-stat-label">وقت الموعد</div>
                <strong>
                  <bdi>{formatAppointmentDate(voluntary.appointment.scheduled_at)}</bdi>
                </strong>
              </div>
            )}
          </div>

          <div className="donor-form-actions">
            <Link
              to={`/donor/voluntary-requests/${voluntary.id}`}
              className="donor-btn donor-btn-primary"
            >
              <i className="ti ti-file-description" aria-hidden="true" />
              متابعة الطلب الطوعي
            </Link>
            <Link
              to="/donor/voluntary-requests"
              className="donor-btn donor-btn-secondary"
            >
              إدارة الطلب والموعد
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!commitment) return null;

  return (
    <section className="donor-panel">
      <div className="donor-panel-header">
        <h2>
          <i className="ti ti-heart-handshake" aria-hidden="true" />
          {" "}التنسيق الجاري
        </h2>
      </div>

      <div className="donor-panel-body">
        <div
          className="donor-alert donor-alert-success"
          role="status"
        >
          <i className="ti ti-circle-check" aria-hidden="true" />

          <div>
            <strong>لديك تنسيق تبرع جارٍ</strong>
            <p>
              لقد وافقت على طلب للتبرع بالدم.
              يمكنك متابعة تفاصيل الطلب وتعليمات الحضور.
            </p>
          </div>
        </div>

        <div className="donor-form-grid">
          <div>
            <div className="donor-stat-label">
              المؤسسة
            </div>

            <strong>
              {commitment.bank?.name || "غير محددة"}
            </strong>
          </div>

          <div>
            <div className="donor-stat-label">
              فصيلة الدم المطلوبة
            </div>

            <strong className="donor-blood-type">
              {commitment.blood_type || "—"}
            </strong>
          </div>

          <div>
            <div className="donor-stat-label">
              عدد الوحدات المطلوبة
            </div>

            <strong>
              {commitment.units ?? "—"}
            </strong>
          </div>

          <div>
            <div className="donor-stat-label">
              حالة التنسيق
            </div>

            <strong style={{ color: "var(--donor-success)" }}>
              قبول جارٍ
            </strong>
          </div>
        </div>

        <div className="donor-form-actions">
          <Link
            to={`/donor/requests/${commitment.id}`}
            className="donor-btn donor-btn-primary"
          >
            <i className="ti ti-file-description" aria-hidden="true" />
            عرض تفاصيل الطلب
          </Link>
        </div>
      </div>
    </section>
  );
}
