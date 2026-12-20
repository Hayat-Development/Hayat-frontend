
import { Link } from "react-router-dom";

export default function DonorActiveCommitment({
  commitment,
}) {
  if (!commitment) return null;

  return (
    <section className="donor-panel">
      <div className="donor-panel-header">
        <h2>
          <i className="ti ti-heart-handshake" />
          {" "}التنسيق الجاري
        </h2>
      </div>

      <div className="donor-panel-body">
        <div
          className="donor-alert donor-alert-success"
          role="status"
        >
          <i className="ti ti-circle-check" />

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
            <i className="ti ti-file-description" />
            عرض تفاصيل الطلب
          </Link>
        </div>
      </div>
    </section>
  );
}
