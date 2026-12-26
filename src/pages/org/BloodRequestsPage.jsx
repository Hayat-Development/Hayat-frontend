import { UnitsProgress } from "../../components/shared/Workspace";
import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { EmptyState, ErrorScreen, Field, Pagination, TableSkeleton, TextInput } from "../../components/org/ui";
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from "../../constants/org";
import useDebounce from "../../hooks/useDebounce";
import useOrgRequest from "../../hooks/useOrgRequest";
import { listBloodRequests } from "../../services/requestsApi";
import { classifyError } from "../../utils/org";

const STATUS_CLASS = { active: "ok", fulfilled: "wait", cancelled: "stop" };
const PRIORITY_CLASS = { normal: "wait", high: "warn", critical: "stop" };

export default function BloodRequestsPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebounce(searchInput.trim(), 300);

  const fetchRequests = useCallback(
    (signal) => listBloodRequests({ q: debouncedQuery, status, sort, page }, signal),
    [debouncedQuery, status, sort, page],
  );
  const { data: list, loading, coldStart, error, reload } = useOrgRequest(fetchRequests);
  const errorKind = error && classifyError(error);
  const hasFilters = Boolean(debouncedQuery || status);

  return (
    <OrgShell
      title="إدارة الطلبات"
      actions={
        <Link to="/org/requests/new" className="btn btn-primary">
          <i className="ti ti-plus" /> طلب جديد
        </Link>
      }
    >
      <section className="org-card org-pad">
        <div className="org-form-two" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <Field id="requests-search" label="بحث">
            <TextInput
              id="requests-search"
              type="search"
              maxLength={120}
              placeholder="ابحث في الفصيلة أو الملاحظات…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field id="requests-status" label="الحالة">
            <select
              id="requests-status"
              className="form-select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">كل الحالات</option>
              {Object.entries(REQUEST_STATUSES).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field id="requests-sort" label="الترتيب">
            <select
              id="requests-sort"
              className="form-select"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="latest">الأحدث أولًا</option>
              <option value="oldest">الأقدم أولًا</option>
            </select>
          </Field>
        </div>

        {loading && (
          <div>
            {coldStart && <p className="org-sub" role="status">نجهّز الخادم…</p>}
            <TableSkeleton rows={5} />
          </div>
        )}

        {error && (
          <ErrorScreen
            kind={errorKind}
            detail={getApiErrorMessages(error).join(" ")}
            onRetry={errorKind === "forbidden" ? undefined : reload}
          />
        )}

        {list && (
          <>
            {!list.data?.length ? (
              <EmptyState
                title={hasFilters ? "لا توجد طلبات مطابقة" : "لا توجد طلبات دم بعد"}
                text={hasFilters ? "جرّب تغيير البحث أو فلتر الحالة." : "أنشئ طلب دم جديد ليظهر في قائمة مؤسستك."}
                actionText={hasFilters ? undefined : "طلب جديد"}
                onAction={hasFilters ? undefined : () => navigate("/org/requests/new")}
              />
            ) : (
              <>
                <table className="org-table">
                  <thead>
                    <tr>
                      <th>الفصيلة / الأولوية</th>
                      <th>المؤسسة</th>
                      <th>الوحدات (المؤكد / المطلوب)</th>
                      <th>القبولات الجارية</th>
                      <th>الحالة</th>
                      <th>تاريخ النشر</th>
                      <th>الإجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.map((row) => (
                      <tr key={row.id}>
                        <td data-label="الفصيلة / الأولوية">
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <bdi className="hy-type" dir="ltr">{row.blood_type}</bdi>
                            <span className={`org-chip org-chip-${PRIORITY_CLASS[row.priority] || "wait"}`}>
                              {REQUEST_PRIORITIES[row.priority] || row.priority}
                            </span>
                          </div>
                        </td>
                        <td data-label="المؤسسة">{row.bank?.name || "—"}</td>
                        <td data-label="المؤكد من المطلوب"><UnitsProgress confirmed={row.confirmed_donations} units={row.units} /></td>
                        <td data-label="القبولات الجارية">{row.accepted_count ?? 0}</td>
                        <td data-label="الحالة">
                          <span className={`org-chip org-chip-${STATUS_CLASS[row.status] || "wait"}`}>
                            {REQUEST_STATUSES[row.status] || row.status}
                          </span>
                        </td>
                        <td data-label="تاريخ النشر"><bdi>{row.published_at}</bdi></td>
                        <td data-label="الإجراء">
                          <Link to={`/org/requests/${row.id}`} className="btn btn-outline-secondary btn-sm">
                            تفاصيل
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination meta={list.meta} onPage={(nextPage) => setPage(nextPage)} />
              </>
            )}
          </>
        )}
      </section>
    </OrgShell>
  );
}
