import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest, getApiErrorMessages, getDonorLocations } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, Pagination, TextInput } from "../../components/org/ui";
import { BLOOD_TYPES } from "../../constants/org";
import useOrgRequest from "../../hooks/useOrgRequest";
import { mapFieldErrors } from "../../utils/org";

const SEARCH_FIELDS = { all: "الكل", name: "الاسم", blood_type: "الفصيلة", phone: "الجوال", area: "المنطقة" };

export default function DonorHistoryPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "search" ? "search" : "new";
  return <DonorHistory key={tab} tab={tab} setTab={(value) => {
    const next = new URLSearchParams(params);
    if (value === "search") next.set("tab", "search");
    else next.delete("tab");
    setParams(next);
  }} />;
}

function DonorHistory({ tab, setTab }) {
  const [query, setQuery] = useState("");
  const [field, setField] = useState("all");
  const [pendingPage, setPendingPage] = useState(1);
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPending = useCallback((signal) => tab === "new"
    ? apiRequest(`/bank/donors?pending=1&page=${pendingPage}`, { signal })
    : Promise.resolve(null), [pendingPage, tab]);
  const pending = useOrgRequest(loadPending);
  const displayed = tab === "new" ? pending.data : results;
  const loadLocations = useCallback((signal) => field === "area" ? getDonorLocations({ signal }) : Promise.resolve(null), [field]);
  const locations = useOrgRequest(loadLocations);
  const areas = [...new Set((locations.data?.data ?? []).flatMap(({ areas }) => areas))];
  const options = field === "blood_type" ? BLOOD_TYPES : areas;

  function changeQuery(value) {
    setQuery(value);
    setResults(null);
    setErrors({});
    setMessage("");
  }

  async function search(page = 1) {
    if (busy) return;
    setErrors({});
    setMessage("");
    const q = query.trim();
    if (q.length < 2) {
      setErrors({ q: ["blood_type", "area"].includes(field) ? "اختر قيمة للبحث." : "أدخل حرفين أو رقمين على الأقل للبحث." });
      return;
    }
    setResults(null);
    setBusy(true);
    try {
      setResults(await apiRequest(`/bank/donors?${new URLSearchParams({ q, field, page })}`));
    } catch (error) {
      const fields = mapFieldErrors(error);
      setErrors(fields);
      if (!fields.q) setMessage(getApiErrorMessages(error).join(" "));
    } finally {
      setBusy(false);
    }
  }

  return (
    <OrgShell title={tab === "search" ? "البحث عن متبرع" : "سجل آخر تبرع"}>
      <Notice type="error">{message}</Notice>
      <div className="org-form-actions mb-3" aria-label="قوائم المتبرعين">
        {[["new", "المتبرعون الجدد"], ["search", "بحث عن متبرع"]].map(([value, label]) => (
          <button key={value} type="button" className={`btn btn-${tab === value ? "primary" : "outline-secondary"}`}
            aria-pressed={tab === value} disabled={busy} onClick={() => { if (tab !== value) setTab(value); }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "search" && <form className="org-card org-pad" onSubmit={(event) => { event.preventDefault(); search(); }} noValidate>
        <div className="org-form-two" style={{ maxWidth: "32rem" }}>
        <Field id="history-filter" label="البحث حسب">
          <select id="history-filter" className="form-select" value={field} disabled={busy} onChange={(event) => {
            setField(event.target.value);
            changeQuery("");
          }}>
            {Object.entries(SEARCH_FIELDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field
          id="history-search"
          label="ابحث عن متبرع"
          required
          error={errors.q}
        >
          {["blood_type", "area"].includes(field) ? (
            <select id="history-search" className="form-select" value={query} aria-invalid={!!errors.q}
              onChange={(event) => changeQuery(event.target.value)} disabled={busy || !options.length}>
              <option value="">{field === "area" && locations.loading ? "جاري تحميل المناطق…" : `اختر ${SEARCH_FIELDS[field]}`}</option>
              {options.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          ) : <TextInput
            id="history-search"
            dir="auto"
            required
            type={field === "phone" ? "tel" : "search"}
            maxLength={120}
            value={query}
            error={errors.q}
            placeholder={field === "all" ? "الاسم أو الفصيلة أو الجوال أو المنطقة" : SEARCH_FIELDS[field]}
            onChange={(event) => changeQuery(event.target.value)}
            disabled={busy}
          />}
        </Field>
        </div>
        {field === "area" && locations.error && <Notice type="error">
          تعذّر تحميل المناطق. <button type="button" className="btn btn-outline-secondary btn-sm" onClick={locations.reload}>إعادة المحاولة</button>
        </Notice>}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "جاري البحث…" : "بحث"}
        </button>
      </form>}

      {tab === "new" && pending.loading && <p role="status">جاري تحميل المتبرعين الجدد…</p>}
      {tab === "new" && pending.error && <Notice type="error">
        {pending.error.data?.code === "BANK_PROFILE_INCOMPLETE"
          ? pending.error.data.message
          : <>{getApiErrorMessages(pending.error).join(" ")} <button type="button" className="btn btn-outline-secondary btn-sm" onClick={pending.reload}>إعادة المحاولة</button></>}
      </Notice>}
      {displayed && <section className="org-card org-pad mt-3">
        <h2 className="org-h2">{tab === "new" ? "بانتظار الاعتماد في مدينتك" : "نتائج البحث"}</h2>
        {displayed.data.length ? <table className="org-table">
          <thead><tr><th>الاسم</th><th>الفصيلة</th><th>الجوال</th><th>المنطقة</th><th>السجل</th></tr></thead>
          <tbody>{displayed.data.map((row) => <tr key={row.id}>
            <td data-label="الاسم"><span>{row.name}</span></td>
            <td data-label="الفصيلة"><span><bdi>{row.blood_type || "—"}</bdi>{!row.blood_type_verified && <small className="d-block">غير معتمدة</small>}</span></td>
            <td data-label="الجوال"><bdi>{row.phone}</bdi></td>
            <td data-label="المنطقة"><span>{[row.city, row.area].filter(Boolean).join("، ") || "—"}</span></td>
            <td data-label="السجل"><Link className="btn btn-outline-secondary btn-sm" to={`/org/donor-history/${row.id}?tab=${tab}`}>فتح السجل</Link></td>
          </tr>)}</tbody>
        </table> : <p>{tab === "new" ? "ما في متبرعين بانتظار الاعتماد في مدينتك." : "ما في متبرعين مطابقين للبحث."}</p>}
        <Pagination meta={displayed.meta} onPage={tab === "new" ? setPendingPage : search} />
      </section>}

    </OrgShell>
  );
}
