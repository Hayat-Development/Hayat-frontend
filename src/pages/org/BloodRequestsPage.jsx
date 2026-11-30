import { useCallback, useState } from "react";
import { apiRequest, getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, Pagination, TextInput } from "../../components/org/ui";
import { showFlashMessage } from "../../flashMessage";
import useOrgRequest from "../../hooks/useOrgRequest";
import { mapFieldErrors } from "../../utils/org";

const path = "/bank/requests";
const bloodTypes = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const statuses = { active: "نشط", fulfilled: "مكتمل", cancelled: "ملغى" };
const priorities = { normal: "عادي", high: "عاجل", critical: "حرج" };
const empty = { blood_type: "", units: "", priority: "normal", notes: "", reason: "" };

export default function BloodRequestsPage() {
  const [filter, setFilter] = useState({ q: "", status: "", sort: "latest", page: 1 });
  const [view, setView] = useState(null);
  const [mode, setMode] = useState("");
  const [draft, setDraft] = useState(empty);
  const [candidateFilter, setCandidateFilter] = useState({ q: "", blood_type: "", page: 1 });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useCallback((signal) => {
    const params = new URLSearchParams(Object.entries(filter).filter(([, value]) => value !== ""));
    return apiRequest(`${path}?${params}`, { signal });
  }, [filter]);
  const { data: list, loading, error, reload } = useOrgRequest(request);
  const candidateId = mode === "candidates" ? view?.id : null;
  const requestCandidates = useCallback((signal) => {
    if (!candidateId) return Promise.resolve(null);
    const params = new URLSearchParams(Object.entries(candidateFilter).filter(([, value]) => value !== ""));
    return apiRequest(`${path}/${candidateId}/candidates?${params}`, { signal });
  }, [candidateFilter, candidateId]);
  const candidates = useOrgRequest(requestCandidates);

  function open(next, row = null) {
    setView(row);
    setDraft(row ? { blood_type: row.blood_type, units: row.units, priority: row.priority, notes: row.notes || "", reason: "" } : empty);
    setMode(next);
    setErrors({});
    setMessage("");
    if (next === "candidates") setCandidateFilter({ q: "", blood_type: "", page: 1 });
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setErrors({});
    try {
      const modifying = mode === "edit";
      const cancelling = mode === "cancel";
      const url = mode === "create" ? path : `${path}/${view.id}${cancelling ? "/cancel" : ""}`;
      const payload = cancelling ? { reason: draft.reason } : {
        blood_type: draft.blood_type, units: Number(draft.units), priority: draft.priority,
        notes: draft.notes.trim() || null, ...(modifying && { reason: draft.reason }),
      };
      const { data } = await apiRequest(url, { method: modifying ? "PATCH" : "POST", body: JSON.stringify(payload) });
      open("details", data);
      reload();
      showFlashMessage(cancelling ? "تم إلغاء طلب الدم." : modifying ? "تم تعديل طلب الدم." : "تم نشر طلب الدم.");
    } catch (failure) {
      const fields = mapFieldErrors(failure);
      setErrors(fields);
      if (!Object.keys(fields).length) setMessage(getApiErrorMessages(failure).join(" "));
    } finally {
      setBusy(false);
    }
  }

  function field(name) {
    return { id: `blood-request-${name}`, value: draft[name], onChange: (event) => {
      setDraft({ ...draft, [name]: event.target.value });
      setErrors({ ...errors, [name]: "" });
    } };
  }

  return (
    <OrgShell title="طلبات الدم" actions={<button className="btn btn-primary" onClick={() => open("create")} disabled={busy}>طلب دم جديد</button>}>
      {mode && <section className="org-card org-pad mb-3">
        <div className="org-form-actions">
          <h2 className="org-h2">{({ create: "طلب دم جديد", details: "تفاصيل الطلب", edit: "تعديل الطلب", cancel: "إلغاء الطلب", candidates: "المتبرعون المرشحون" })[mode]}</h2>
          <button className="btn btn-outline-secondary" disabled={busy} onClick={() => open("")}>إغلاق</button>
        </div>
        <Notice type="error">{message}</Notice>
        {mode === "details" && <>
          <dl className="org-dl">
            <div><dt>الفصيلة</dt><dd><bdi>{view.blood_type}</bdi></dd></div>
            <div><dt>الوحدات المطلوبة</dt><dd>{view.units}</dd></div>
            <div><dt>الأولوية</dt><dd>{priorities[view.priority]}</dd></div>
            <div><dt>الحالة</dt><dd>{statuses[view.status]}</dd></div>
            <div><dt>المؤسسة</dt><dd>{view.bank.name} {view.bank.city} {view.bank.area}</dd></div>
            <div><dt>تاريخ النشر</dt><dd><bdi>{view.published_at}</bdi></dd></div>
            <div><dt>التبرعات المؤكدة</dt><dd>{view.confirmed_donations}</dd></div>
            {view.notes && <div><dt>الملاحظات</dt><dd>{view.notes}</dd></div>}
            {view.cancel_reason && <div><dt>سبب الإلغاء</dt><dd>{view.cancel_reason}</dd></div>}
          </dl>
          <div className="org-form-actions">
            {view.can_edit && <button className="btn btn-outline-primary" onClick={() => open("edit", view)}>تعديل</button>}
            {view.can_view_candidates && <button className="btn btn-outline-primary" onClick={() => open("candidates", view)}>عرض المرشحين</button>}
            {view.can_cancel && <button className="btn btn-outline-danger" onClick={() => open("cancel", view)}>إلغاء الطلب</button>}
          </div>
        </>}
        {["create", "edit", "cancel"].includes(mode) && <form onSubmit={save}>
          <fieldset disabled={busy}>
            {mode !== "cancel" && <>
              <Field id="blood-request-blood_type" label="الفصيلة" required error={errors.blood_type}>
                <select className="form-select" required {...field("blood_type")}>
                  <option value="">اختر الفصيلة</option>
                  {bloodTypes.map((type) => <option key={type} dir="ltr">{type}</option>)}
                </select>
              </Field>
              <Field id="blood-request-units" label="عدد الوحدات" required error={errors.units}>
                <TextInput type="number" min={1} max={100} required {...field("units")} />
              </Field>
              <Field id="blood-request-priority" label="الأولوية" required error={errors.priority}>
                <select className="form-select" required {...field("priority")}>
                  {Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </Field>
              <Field id="blood-request-notes" label="ملاحظات" error={errors.notes}>
                <textarea className="form-control" maxLength={400} {...field("notes")} />
              </Field>
            </>}
            {mode !== "create" && <Field id="blood-request-reason" label={mode === "cancel" ? "سبب الإلغاء" : "سبب التعديل"} required error={errors.reason}>
              <textarea className="form-control" required minLength={5} maxLength={400} {...field("reason")} />
            </Field>}
            <button className={mode === "cancel" ? "btn btn-danger" : "btn btn-primary"}>{mode === "cancel" ? "تأكيد الإلغاء" : "حفظ الطلب"}</button>
          </fieldset>
        </form>}
        {mode === "candidates" && <>
          <p>الترشيح أولي لأغراض التنسيق.</p>
          <div className="org-form-two">
            <Field id="candidate-search" label="بحث عن مرشح">
              <TextInput id="candidate-search" type="search" value={candidateFilter.q} onChange={(event) => setCandidateFilter({ ...candidateFilter, q: event.target.value, page: 1 })} />
            </Field>
            <Field id="candidate-type" label="فصيلة المرشح">
              <select id="candidate-type" className="form-select" value={candidateFilter.blood_type} onChange={(event) => setCandidateFilter({ ...candidateFilter, blood_type: event.target.value, page: 1 })}>
                <option value="">كل الفصائل المتوافقة</option>
                {bloodTypes.map((type) => <option key={type} dir="ltr">{type}</option>)}
              </select>
            </Field>
          </div>
          {candidates.loading && <p role="status">جاري تحميل المرشحين…</p>}
          {candidates.error && <Notice type="error">{getApiErrorMessages(candidates.error).join(" ")}</Notice>}
          {candidates.data && <>
            {!candidates.data.data.length && <p>لا يوجد مرشحون مطابقون.</p>}
            <ul>{candidates.data.data.map((donor) => <li key={donor.id}>{donor.name} · <bdi>{donor.blood_type}</bdi> · <bdi>{donor.phone}</bdi> · {donor.city} {donor.area}</li>)}</ul>
            <Pagination meta={candidates.data.meta} onPage={(page) => setCandidateFilter({ ...candidateFilter, page })} />
          </>}
        </>}
      </section>}
      <section className="org-card org-pad">
        <div className="org-form-two">
          <Field id="requests-search" label="بحث">
            <TextInput id="requests-search" type="search" value={filter.q} onChange={(event) => setFilter({ ...filter, q: event.target.value, page: 1 })} />
          </Field>
          <Field id="requests-status" label="الحالة">
            <select id="requests-status" className="form-select" value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value, page: 1 })}>
              <option value="">كل الحالات</option>
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field id="requests-sort" label="الترتيب">
            <select id="requests-sort" className="form-select" value={filter.sort} onChange={(event) => setFilter({ ...filter, sort: event.target.value, page: 1 })}>
              <option value="latest">الأحدث أولًا</option>
              <option value="oldest">الأقدم أولًا</option>
            </select>
          </Field>
        </div>
        {loading && <p role="status">جاري تحميل الطلبات…</p>}
        {error && <Notice type="error">{getApiErrorMessages(error).join(" ")}</Notice>}
        {list && <>
          {!list.data.length && <p>لا توجد طلبات مطابقة.</p>}
          {!!list.data.length && <div>
            <table className="org-table">
              <thead><tr><th>الفصيلة</th><th>الوحدات</th><th>الأولوية</th><th>الحالة</th><th>تاريخ النشر</th><th>الإجراء</th></tr></thead>
              <tbody>{list.data.map((row) => <tr key={row.id}>
                <td data-label="الفصيلة"><bdi>{row.blood_type}</bdi></td>
                <td data-label="الوحدات"><span>{row.units}</span></td>
                <td data-label="الأولوية"><span>{priorities[row.priority]}</span></td>
                <td data-label="الحالة"><span>{statuses[row.status]}</span></td>
                <td data-label="تاريخ النشر"><bdi>{row.published_at}</bdi></td>
                <td data-label="الإجراء"><button className="btn btn-outline-secondary" disabled={busy} onClick={() => open("details", row)}>عرض</button></td>
              </tr>)}</tbody>
            </table>
          </div>}
          <Pagination meta={list.meta} onPage={(page) => setFilter({ ...filter, page })} />
        </>}
      </section>
    </OrgShell>
  );
}
