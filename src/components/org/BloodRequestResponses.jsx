import { useCallback, useState } from "react";
import { getApiErrorMessages } from "../../api";
import { coordinationList, RESPONSE_LABELS } from "../../services/coordinationApi";
import useOrgRequest from "../../hooks/useOrgRequest";
import { Field, Notice, Pagination } from "./ui";

export default function BloodRequestResponses({ id }) {
  const [filter, setFilter] = useState({ status: "", page: 1 });
  const load = useCallback((signal) => coordinationList(`/bank/requests/${id}/responses`, filter, signal), [id, filter]);
  const { data, loading, error, reload } = useOrgRequest(load);

  return <section className="org-card org-pad mt-3">
    <h2 className="org-h2">استجابات المتبرعين</h2>
    <Field id="response-filter" label="نوع الاستجابة">
      <select id="response-filter" className="form-select w-auto" value={filter.status}
        onChange={(event) => setFilter({ status: event.target.value, page: 1 })}>
        <option value="">الكل</option>
        {Object.entries(RESPONSE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </Field>
    {loading && <p role="status">جاري تحميل الاستجابات…</p>}
    {error && <Notice type="error">{getApiErrorMessages(error).join(" ")} <button type="button" className="btn btn-outline-secondary" onClick={reload}>إعادة المحاولة</button></Notice>}
    {data && (data.data.length ? <>
      <table className="org-table"><thead><tr><th>المتبرع</th><th>الاستجابة</th><th>التاريخ</th></tr></thead>
        <tbody>{data.data.map((row) => <tr key={row.id}>
          <td data-label="المتبرع"><span>{row.donor.name}</span></td>
          <td data-label="الاستجابة"><span>{RESPONSE_LABELS[row.status]}{row.status === "accepted" ? (row.is_active ? " · تنسيق جارٍ" : " · انتهى التنسيق") : ""}</span></td>
          <td data-label="التاريخ"><time dateTime={row.responded_at}>{new Date(row.responded_at).toLocaleString("ar-PS")}</time></td>
        </tr>)}</tbody>
      </table>
      <Pagination meta={data.meta} onPage={(page) => setFilter({ ...filter, page })} />
    </> : <p>ما في استجابات بهذه القائمة.</p>)}
  </section>;
}
