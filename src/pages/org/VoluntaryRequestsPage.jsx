import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import {
  EmptyState,
  Field,
  Notice,
  Pagination,
  TableSkeleton,
  TextInput,
} from "../../components/org/ui";
import { VOLUNTARY_KINDS, VOLUNTARY_STATUSES } from "../../constants/org";
import useDebounce from "../../hooks/useDebounce";
import useOrgRequest from "../../hooks/useOrgRequest";
import { listBankVoluntaryRequests } from "../../services/voluntaryApi";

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
  return date.toLocaleDateString("ar-PS", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function VoluntaryRequestsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(searchInput.trim(), 350);

  const fetchRequests = useCallback(
    (signal) =>
      listBankVoluntaryRequests(
        {
          q: debouncedQuery,
          kind,
          status,
          sort,
          page,
        },
        signal
      ),
    [debouncedQuery, kind, status, sort, page]
  );

  const { data: list, loading, coldStart, error, reload } = useOrgRequest(fetchRequests);

  return (
    <OrgShell
      title="الطلبات الطوعية والفحوص"
      heading="الطلبات الطوعية والفحوص"
      description="طلبات التبرع الطوعي وفحص فصيلة الدم الواردة إلى مؤسستك."
    >
      <section className="org-card org-pad">
        <div
          className="org-form-actions"
          style={{ marginTop: 0, marginBottom: 14, justifyContent: "space-between" }}
        >
          <h2 className="org-h2" style={{ margin: 0 }}>
            طلبات التبرع الطوعي وفحص الفصيلة
          </h2>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={reload}
            disabled={loading}
          >
            <i className="ti ti-refresh" aria-hidden="true" /> تحديث
          </button>
        </div>

        <div className="org-form-two" style={{ marginBottom: 16 }}>
          <Field id="vol-search" label="البحث عن متبرع">
            <TextInput
              id="vol-search"
              type="search"
              maxLength={120}
              placeholder="ابحث باسم المتبرع..."
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
              }}
            />
          </Field>

          <Field id="vol-kind" label="نوع الطلب">
            <select
              id="vol-kind"
              className="form-select"
              value={kind}
              onChange={(event) => {
                setKind(event.target.value);
                setPage(1);
              }}
            >
              <option value="">جميع الأنواع</option>
              <option value="donation">تبرع طوعي</option>
              <option value="blood_type_check">فحص فصيلة الدم</option>
            </select>
          </Field>

          <Field id="vol-status" label="الحالة">
            <select
              id="vol-status"
              className="form-select"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">كل الحالات</option>
              <option value="pending">بانتظار الرد</option>
              <option value="accepted">مقبول</option>
              <option value="completed">مكتمل</option>
              <option value="declined">معتذر عنه</option>
              <option value="cancelled">ملغى</option>
            </select>
          </Field>

          <Field id="vol-sort" label="الترتيب">
            <select
              id="vol-sort"
              className="form-select"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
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
            {coldStart && (
              <p className="org-sub" role="status">نجهّز الخادم…</p>
            )}
            <TableSkeleton rows={5} />
          </div>
        )}

        {error && (
          <>
            <Notice type="error">
              {getApiErrorMessages(error).join(" ")}
            </Notice>
            {error.status !== 403 && error.status !== 404 && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={reload}
              >
                إعادة المحاولة
              </button>
            )}
          </>
        )}

        {!loading && !error && list && (
          !list.data?.length ? (
            <EmptyState
              title="لا توجد طلبات طوعية"
              text={
                debouncedQuery || kind || status
                  ? "لا توجد نتائج مطابقة. جرّب تعديل البحث أو الفلتر."
                  : "لم تصل طلبات تبرع طوعي أو فحص فصيلة إلى مؤسستك حتى الآن."
              }
            />
          ) : (
            <>
              <table className="org-table">
                <thead>
                  <tr>
                    <th>المتبرع</th>
                    <th>الفصيلة</th>
                    <th>نوع الطلب</th>
                    <th>الحالة</th>
                    <th>التاريخ</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.map((item) => (
                    <tr key={item.id}>
                      <td data-label="المتبرع">
                        <strong>{item.donor?.name || "—"}</strong>
                      </td>
                      <td data-label="الفصيلة">
                        <bdi>{item.donor?.blood_type || "غير معروفة"}</bdi>
                      </td>
                      <td data-label="نوع الطلب">
                        {VOLUNTARY_KINDS[item.kind] || item.kind}
                      </td>
                      <td data-label="الحالة">
                        <span className={`org-chip org-chip-${statusColor(item.status)}`}>
                          {VOLUNTARY_STATUSES[item.status] || item.status}
                        </span>
                      </td>
                      <td data-label="التاريخ">
                        <bdi>{formatDate(item.created_at)}</bdi>
                      </td>
                      <td data-label="الإجراء">
                        <Link
                          to={`/org/voluntary-requests/${item.id}`}
                          className="btn btn-outline-secondary btn-sm"
                        >
                          عرض الطلب
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination meta={list.meta} onPage={setPage} />
            </>
          )
        )}
      </section>
    </OrgShell>
  );
}
