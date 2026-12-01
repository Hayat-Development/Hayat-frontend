import { useCallback } from "react";
import { Link } from "react-router-dom";
import OrgShell from "../../components/org/OrgShell";
import { getApiErrorMessages } from "../../api";
import { Notice, StatusChip, TableSkeleton } from "../../components/org/ui";
import { REQUEST_PRIORITIES, REQUEST_STATUSES, ROLES, normalizeRole } from "../../constants/org";
import { useSession } from "../../context/SessionContext";
import useOrgRequest from "../../hooks/useOrgRequest";
import { listBloodRequests } from "../../services/requestsApi";

const STATUS_CLASS = { active: "ok", fulfilled: "wait", cancelled: "stop" };
const PRIORITY_CLASS = { normal: "wait", high: "warn", critical: "stop" };

export default function OrgDashboardPage({ profile = false }) {
  const session = useSession() || {};
  const { bank, name, email, phone, role } = session;
  const isRepresentative = normalizeRole(role) === ROLES.REP;
  const title = profile ? "الملف المؤسسي" : "نظرة عامة";

  const fetchOverview = useCallback(async (signal) => {
    if (profile) return null;
    const [activeRes, latestRes] = await Promise.all([
      listBloodRequests({ status: "active", page: 1 }, signal),
      listBloodRequests({ sort: "latest", page: 1 }, signal),
    ]);
    return {
      activeCount: activeRes.meta?.total ?? activeRes.data?.length ?? 0,
      latest: (latestRes.data || []).slice(0, 5),
    };
  }, [profile]);

  const { data: overview, loading, error, reload } = useOrgRequest(fetchOverview);

  return (
    <OrgShell
      title={title}
      actions={
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {bank?.status && (
            <StatusChip status={bank.status} label={bank.status === "active" ? "الحساب فعال" : undefined} />
          )}
          {!profile && (
            <Link to="/org/requests/new" className="btn btn-primary">
              <i className="ti ti-plus" /> إنشاء طلب دم
            </Link>
          )}
        </div>
      }
    >
      {!profile && (
        <>
          <p className="org-sub mb-3">أهلًا {name || "بك"}، هذه نظرة عامة على نشاط مؤسستك.</p>
          {error && (
            <div className="mb-3">
              <Notice type="error">تعذّر تحميل نشاط المؤسسة. {getApiErrorMessages(error).join(" ")}</Notice>
              <button type="button" className="btn btn-outline-secondary mt-2" onClick={reload}>إعادة المحاولة</button>
            </div>
          )}
          <section className="org-card org-pad mb-3" style={{ maxWidth: "340px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <div className="org-sub" style={{ marginBottom: "4px" }}>طلبات نشطة</div>
                <strong style={{ fontSize: "1.9rem", lineHeight: 1.2 }}>
                  {loading ? "…" : overview?.activeCount ?? "—"}
                </strong>
                <div className="org-sub" style={{ fontSize: ".8rem", marginTop: "4px" }}>في نطاق مؤسستك</div>
              </div>
              <span className="org-chip org-chip-ok" style={{ padding: "10px" }}>
                <i className="ti ti-droplet" aria-hidden="true" style={{ fontSize: "1.4rem" }} />
              </span>
            </div>
          </section>

          <section className="org-card org-pad mb-4">
            <div className="org-form-actions" style={{ marginTop: 0, marginBottom: "12px", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="org-h2" style={{ margin: 0 }}>آخر طلبات الدم</h2>
              <Link to="/org/requests" className="btn btn-outline-secondary btn-sm">كل الطلبات</Link>
            </div>
            {loading && <TableSkeleton rows={3} />}
            {overview && (!overview.latest.length ? (
              <p className="org-sub" style={{ marginBottom: 0 }}>لا توجد طلبات دم مسجلة بعد.</p>
            ) : (
              <table className="org-table">
                <thead>
                  <tr>
                    <th>الفصيلة / الأولوية</th>
                    <th>الوحدات</th>
                    <th>الحالة</th>
                    <th>تاريخ النشر</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.latest.map((row) => (
                    <tr key={row.id}>
                      <td data-label="الفصيلة / الأولوية">
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong><bdi>{row.blood_type}</bdi></strong>
                          <span className={`org-chip org-chip-${PRIORITY_CLASS[row.priority] || "wait"}`}>
                            {REQUEST_PRIORITIES[row.priority] || row.priority}
                          </span>
                        </div>
                      </td>
                      <td data-label="الوحدات">{row.confirmed_donations ?? 0} / {row.units}</td>
                      <td data-label="الحالة">
                        <span className={`org-chip org-chip-${STATUS_CLASS[row.status] || "wait"}`}>
                          {REQUEST_STATUSES[row.status] || row.status}
                        </span>
                      </td>
                      <td data-label="تاريخ النشر"><bdi>{row.published_at}</bdi></td>
                      <td data-label="الإجراء">
                        <Link to={`/org/requests/${row.id}`} className="btn btn-outline-secondary btn-sm">تفاصيل</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </section>
        </>
      )}

      <div className="org-form-two">
        <section className="org-card org-pad">
          <h2 className="org-h2">بيانات المؤسسة</h2>
          <dl className="org-dl">
            <div><dt>اسم المؤسسة</dt><dd>{bank?.name || "—"}</dd></div>
            <div><dt>رقم المؤسسة</dt><dd>{bank?.id ?? "—"}</dd></div>
            {bank?.city && <div><dt>المدينة</dt><dd>{bank.city}</dd></div>}
            {bank?.area && <div><dt>المنطقة</dt><dd>{bank.area}</dd></div>}
          </dl>
        </section>
        <section className="org-card org-pad">
          <h2 className="org-h2">بيانات الحساب</h2>
          <dl className="org-dl">
            <div><dt>الاسم</dt><dd>{name || "—"}</dd></div>
            <div><dt>البريد الإلكتروني</dt><dd dir="ltr" className="org-ltr">{email || "—"}</dd></div>
            <div><dt>رقم الهاتف</dt><dd dir="ltr" className="org-ltr">{phone || "—"}</dd></div>
            <div><dt>الدور</dt><dd>{isRepresentative ? "الممثل الرسمي" : "موظف بنك دم"}</dd></div>
          </dl>
        </section>
      </div>

      {!profile && (
        <>
          <h2 className="org-h2 mt-4">وظائف المؤسسة</h2>
          <div className="org-ops">
            <Link to="/org/requests" className="org-op">
              <i className="ti ti-droplet" /><strong>إدارة الطلبات</strong><span>متابعة الطلبات وعرض المرشحين</span>
            </Link>
            <Link to="/org/requests/new" className="org-op">
              <i className="ti ti-circle-plus" /><strong>إنشاء طلب دم</strong><span>نشر طلب جديد من مؤسستك</span>
            </Link>
            <Link to="/org/donor-history" className="org-op">
              <i className="ti ti-history" /><strong>سجل آخر تبرع</strong><span>تسجيل التاريخ بعد مراجعة المتبرع</span>
            </Link>
            {isRepresentative && (
              <Link to="/org/staff" className="org-op">
                <i className="ti ti-users" /><strong>إدارة الموظفين</strong><span>إضافة الفريق وإيقافه وإعادة تفعيله</span>
              </Link>
            )}
          </div>
        </>
      )}
    </OrgShell>
  );
}
