import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest, getApiErrorMessages } from "../../api";
import DonorShell from "../../components/donor/DonorShell";
import { Notice, Pagination, TextInput } from "../../components/org/ui";
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from "../../constants/org";
import { showFlashMessage } from "../../flashMessage";
import useOrgRequest from "../../hooks/useOrgRequest";
import { coordinationAction, coordinationList, RESPONSE_LABELS } from "../../services/coordinationApi";

export function DonorRequestsPanel({ preview = false }) {
  const [filter, setFilter] = useState({ q: "", sort: "latest", page: 1 });
  const [query, setQuery] = useState("");
  const load = useCallback(async (signal) => {
    const { data: active } = await apiRequest("/donor/active-commitment", { signal });
    if (active) return { active };
    return coordinationList("/donor/requests", filter, signal);
  }, [filter]);
  const { data, loading, error, reload } = useOrgRequest(load);
  const rows = data?.data ?? [];

  return (
    <section className="donor-panel">
      <div className="donor-panel-header">
        <h2>{data?.active ? "التنسيق الجاري" : "طلبات الدم المناسبة"}</h2>
      </div>
      <div className="donor-panel-body">
        {!preview && !data?.active && <form className="d-flex flex-wrap gap-2 mb-3" onSubmit={(event) => {
          event.preventDefault();
          setFilter({ ...filter, q: query.trim(), page: 1 });
        }}>
          <TextInput id="donor-request-search" aria-label="بحث في الطلبات" type="search" maxLength={120} value={query}
            placeholder="المؤسسة أو الفصيلة أو المنطقة" onChange={(event) => setQuery(event.target.value)} />
          <select className="form-select w-auto" aria-label="الترتيب" value={filter.sort}
            onChange={(event) => setFilter({ ...filter, sort: event.target.value, page: 1 })}>
            <option value="latest">الأحدث</option><option value="oldest">الأقدم</option>
          </select>
          <button className="donor-btn donor-btn-primary">بحث</button>
        </form>}
        {loading && <p role="status">جاري تحميل الطلبات…</p>}
        {error && <Notice type="error">{getApiErrorMessages(error).join(" ")} <button type="button" className="donor-btn donor-btn-secondary" onClick={reload}>إعادة المحاولة</button></Notice>}
        {data?.active && <RequestCard row={data.active} />}
        {data?.data && (rows.length
          ? <div className="donor-grid">{(preview ? rows.slice(0, 3) : rows).map((row) => <RequestCard key={row.id} row={row} />)}</div>
          : <p>ما في طلبات مطابقة حاليًا.</p>)}
        {data?.data && (preview
          ? <Link className="donor-btn donor-btn-secondary mt-3" to="/donor/requests">كل الطلبات</Link>
          : <Pagination meta={data.meta} onPage={(page) => setFilter({ ...filter, page })} />)}
      </div>
    </section>
  );
}

function RequestCard({ row }) {
  return <article className="donor-stat donor-stat-blue">
    <h3>{row.bank.name}</h3>
    <p>{[row.bank.city, row.bank.area].filter(Boolean).join("، ")}</p>
    <p><bdi>{row.blood_type}</bdi> · {row.units} وحدة · {REQUEST_PRIORITIES[row.priority]}</p>
    {row.my_response && <p>{RESPONSE_LABELS[row.my_response.status]}</p>}
    <Link className="donor-btn donor-btn-secondary" to={`/donor/requests/${row.id}`}>تفاصيل الطلب</Link>
  </article>;
}

export default function DonorRequestsPage() {
  return <DonorShell title="طلبات الدم"><DonorRequestsPanel /></DonorShell>;
}

export function DonorRequestDetailsPage() {
  const { id } = useParams();
  return <DonorRequestDetails key={id} id={id} />;
}

function DonorRequestDetails({ id }) {
  const path = `/donor/requests/${encodeURIComponent(id)}`;
  const load = useCallback((signal) => apiRequest(path, { signal }), [path]);
  const { data, error, loading, reload } = useOrgRequest(load);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [failure, setFailure] = useState(null);
  const row = data?.data;

  async function respond(status) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    try {
      await coordinationAction(`${path}/response`, "PUT", { status });
      setConfirm(false);
      reload();
      showFlashMessage(status === "withdrawn" ? "تم التراجع عن التنسيق." : status === "accepted" ? "تم قبول الطلب." : "تم تسجيل الاعتذار.");
    } catch (responseError) {
      setFailure(responseError);
      setConfirm(false);
      reload();
    } finally {
      setBusy(false);
    }
  }

  return <DonorShell title="تفاصيل طلب الدم">
    <Link className="donor-btn donor-btn-secondary mb-3" to="/donor/requests">العودة للطلبات</Link>
    {loading && <p role="status">جاري تحميل الطلب…</p>}
    {error && <Notice type="error">{getApiErrorMessages(error).join(" ")} {error.status !== 404 && <button type="button" className="donor-btn donor-btn-secondary" onClick={reload}>إعادة المحاولة</button>}</Notice>}
    {failure && <Notice type="error">{getApiErrorMessages(failure).join(" ")} {failure.data?.code === "ACTIVE_COMMITMENT" && failure.data?.data?.request_id &&
      <Link to={`/donor/requests/${failure.data.data.request_id}`}>عرض التنسيق الجاري</Link>}</Notice>}
    {row && <section className="donor-panel">
      <div className="donor-panel-header"><h2>{row.bank.name}</h2></div>
      <div className="donor-panel-body">
        <dl className="org-dl">
          <div><dt>الموقع</dt><dd>{[row.bank.city, row.bank.area].filter(Boolean).join("، ")}</dd></div>
          {row.bank.phone && row.bank_available && <div><dt>التواصل</dt><dd><a dir="ltr" href={`tel:${row.bank.phone}`}>{row.bank.phone}</a></dd></div>}
          <div><dt>الفصيلة</dt><dd><bdi>{row.blood_type}</bdi></dd></div>
          <div><dt>الوحدات المطلوبة</dt><dd>{row.units}</dd></div>
          <div><dt>الأولوية</dt><dd>{REQUEST_PRIORITIES[row.priority]}</dd></div>
          <div><dt>الحالة</dt><dd>{row.bank_available || row.status !== "active" ? REQUEST_STATUSES[row.status] : "المؤسسة غير متاحة حاليًا"}</dd></div>
          {row.notes && <div><dt>تعليمات الحضور</dt><dd>{row.notes}</dd></div>}
          {row.cancel_reason && <div><dt>سبب الإلغاء</dt><dd>{row.cancel_reason}</dd></div>}
          {row.my_response && <div><dt>استجابتك</dt><dd>{RESPONSE_LABELS[row.my_response.status]}{row.my_response.released_at && row.my_response.status === "accepted" ? " · انتهى التنسيق" : ""}</dd></div>}
        </dl>
        <div className="donor-form-actions">
          {row.can_accept && <button type="button" className="donor-btn donor-btn-primary" disabled={busy} onClick={() => respond("accepted")}>أستطيع الاستجابة</button>}
          {row.can_decline && <button type="button" className="donor-btn donor-btn-secondary" disabled={busy} onClick={() => respond("declined")}>أعتذر عن الطلب</button>}
          {row.can_withdraw && !confirm && <button type="button" className="donor-btn donor-btn-secondary" disabled={busy} onClick={() => setConfirm(true)}>التراجع عن التنسيق</button>}
        </div>
        {confirm && row.can_withdraw && <div className="donor-form-actions">
          <span>هل تريد إنهاء التنسيق على هذا الطلب؟</span>
          <button type="button" className="donor-btn donor-btn-primary" disabled={busy} onClick={() => respond("withdrawn")}>تأكيد التراجع</button>
          <button type="button" className="donor-btn donor-btn-secondary" disabled={busy} onClick={() => setConfirm(false)}>إلغاء</button>
        </div>}
      </div>
    </section>}
  </DonorShell>;
}
