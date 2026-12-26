import { Metric, UnitsProgress } from "../../components/shared/Workspace";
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
      totalCount: latestRes.meta?.total ?? latestRes.data?.length ?? 0,
      activeCount: activeRes.meta?.total ?? activeRes.data?.length ?? 0,
      latest: (latestRes.data || []).slice(0, 5),
    };
  }, [profile]);

  const { data: overview, loading, error, reload } = useOrgRequest(fetchOverview);

  return (
    <OrgShell
      title={title}
      heading={!profile && ("أهلًا " + (name || "بك") + (new Date().getHours() < 12 ? "، صباح الخير" : "، مساء الخير"))}
      description={!profile && "إليك لمحة سريعة عن نشاط مؤسستك اليوم."}
      status={<>
        {bank?.status && <StatusChip status={bank.status} label={bank.status === "active" ? "الحساب فعال" : undefined} />}
      </>}
      actions={<>
        {!profile && (
          <Link to="/org/requests/new" className="btn btn-primary">
            <i className="ti ti-plus" aria-hidden="true" /> إنشاء طلب دم
          </Link>
        )}
      </>}
    >
      {!profile && (
        <>
          {error && (
            <div className="mb-3">
              <Notice type="error">تعذّر تحميل نشاط المؤسسة. {getApiErrorMessages(error).join(" ")}</Notice>
              <button type="button" className="btn btn-outline-secondary mt-2" onClick={reload}>إعادة المحاولة</button>
            </div>
          )}
          <section className="hy-metrics" aria-label="ملخص نشاط المؤسسة">
            <Metric title="الطلبات النشطة" icon="ti-droplet" rose hint="مفتوحة لاستقبال الاستجابات" value={loading ? "…" : overview?.activeCount ?? "—"} />
            <Metric title="إجمالي الطلبات" icon="ti-activity" hint="منذ تسجيل المؤسسة" value={loading ? "…" : overview?.totalCount ?? "—"} />
            <Link to="/org/donor-history?tab=search" className="hy-card hy-quick">
              <i className="ti ti-search hy-quick-icon" aria-hidden="true" />
              <h3>البحث عن متبرع</h3>
              <p>افتح سجل المتبرع وحدّث آخر تبرع بسهولة.</p>
              <span>البحث عن متبرع <i className="ti ti-arrow-left" aria-hidden="true" /></span>
            </Link>
          </section>

          <section className="org-card hy-recent mb-4">
            <div className="hy-section-header">
              <div><h2>آخر طلبات الدم</h2><p>متابعة الطلبات والتحديثات الأخيرة</p></div>
              <Link to="/org/requests" className="btn btn-outline-secondary btn-sm">كل الطلبات <i className="ti ti-arrow-left" aria-hidden="true" /></Link>
            </div>
            {loading && <TableSkeleton rows={3} />}
            {overview && (!overview.latest.length ? (
              <p className="org-sub" style={{ marginBottom: 0 }}>لا توجد طلبات دم مسجلة بعد.</p>
            ) : (
              <table className="org-table">
                <thead>
                  <tr>
                    <th>الفصيلة / الأولوية</th>
                    <th>الوحدات (المؤكد / المطلوب)</th>
                    <th>القبولات الجارية</th>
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
                          <bdi className="hy-type" dir="ltr">{row.blood_type}</bdi>
                          <span className={`org-chip org-chip-${PRIORITY_CLASS[row.priority] || "wait"}`}>
                            {REQUEST_PRIORITIES[row.priority] || row.priority}
                          </span>
                        </div>
                      </td>
                      <td data-label="المؤكد من المطلوب"><UnitsProgress confirmed={row.confirmed_donations} units={row.units} /></td>
                      <td data-label="القبولات الجارية">{row.accepted_count ?? 0}</td>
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

      <div className="org-form-two org-account-cards">
        <section className="org-card org-pad">
          <h2 className="org-h2"><i className="ti ti-building-hospital hy-soft-icon" aria-hidden="true" /> بيانات المؤسسة</h2>
          <dl className="org-dl">
            <div><dt>اسم المؤسسة</dt><dd>{bank?.name || "—"}</dd></div>
            <div><dt>رقم المؤسسة</dt><dd>{bank?.id ?? "—"}</dd></div>
            {bank?.city && <div><dt>المدينة</dt><dd>{bank.city}</dd></div>}
            {bank?.area && <div><dt>المنطقة</dt><dd>{bank.area}</dd></div>}
          </dl>
        </section>
        <section className="org-card org-pad">
          <h2 className="org-h2"><i className="ti ti-user hy-soft-icon" aria-hidden="true" /> بيانات الحساب</h2>
          <dl className="org-dl">
            <div><dt>الاسم</dt><dd>{name || "—"}</dd></div>
            <div><dt>البريد الإلكتروني</dt><dd dir="ltr" className="org-ltr">{email || "—"}</dd></div>
            <div><dt>رقم الهاتف</dt><dd dir="ltr" className="org-ltr">{phone || "—"}</dd></div>
            <div><dt>الدور</dt><dd>{isRepresentative ? "الممثل الرسمي" : "موظف بنك دم"}</dd></div>
          </dl>
        </section>
      </div>

      {profile && isRepresentative && (
        <section className="mt-4" aria-labelledby="institution-team">
          <h2 className="org-h2" id="institution-team">فريق المؤسسة</h2>
          <div className="org-ops">
            <Link to="/org/staff" className="org-op">
              <i className="ti ti-users" aria-hidden="true" /><strong>إدارة الموظفين</strong><span>عرض الفريق وإضافة موظف</span>
            </Link>
            <Link to="/org/staff/suspended" className="org-op">
              <i className="ti ti-ban" aria-hidden="true" /><strong>الموظفون الموقوفون</strong><span>عرض الحسابات الموقوفة وإعادة تفعيلها</span>
            </Link>
          </div>
        </section>
      )}
    </OrgShell>
  );
}
