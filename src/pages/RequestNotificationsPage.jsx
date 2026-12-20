import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../api";
import DonorShell from "../components/donor/DonorShell";
import OrgShell from "../components/org/OrgShell";
import { Notice, Pagination } from "../components/org/ui";
import useOrgRequest from "../hooks/useOrgRequest";
import { coordinationAction, coordinationList } from "../services/coordinationApi";

export default function RequestNotificationsPage({ bank = false }) {
  const base = bank ? "/bank/notifications" : "/donor/notifications";
  const Shell = bank ? OrgShell : DonorShell;
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = useCallback((signal) => coordinationList(base, { sort: "latest", page }, signal), [base, page]);
  const { data, loading, error, reload } = useOrgRequest(load);

  async function markRead(path, destination) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await coordinationAction(`${base}/${path}`, "PATCH");
      reload();
      if (destination) navigate(destination);
    } catch (failure) {
      setMessage(getApiErrorMessages(failure).join(" "));
    } finally {
      setBusy(false);
    }
  }

  return <Shell title="الإشعارات">
    <section className={bank ? "org-card org-pad" : "donor-panel donor-panel-body"}>
      <Notice type="error">{message}</Notice>
      {loading && <p role="status">جاري تحميل الإشعارات…</p>}
      {error && <Notice type="error">{getApiErrorMessages(error).join(" ")} <button type="button" className="btn btn-outline-secondary" onClick={reload}>إعادة المحاولة</button></Notice>}
      {data && <>
        <div className="org-form-actions mb-3">
          <span>غير مقروء {data.meta.unread_count}</span>
          <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busy || !data.meta.unread_count}
            onClick={() => markRead("read-all")}>تحديد الكل كمقروء</button>
        </div>
        {!data.data.length && <p>ما في إشعارات حاليًا.</p>}
        <ul className="list-unstyled">
          {data.data.map((notice) => {
            const destination = notice.request_id == null ? "/donor/profile"
              : `${bank ? "/org" : "/donor"}/requests/${notice.request_id}`;
            return <li key={notice.id} className="org-card org-pad mb-2">
              <h2 className="org-h2">
                <Link to={destination} className="org-notice-link"
                  onClick={(event) => {
                    if (notice.read || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    markRead(`${notice.id}/read`, destination);
                  }}>
                  {notice.title} <i className="ti ti-arrow-left" aria-hidden="true" />
                </Link>
                {!notice.read && <small className="ms-2">غير مقروء</small>}
              </h2>
              <p dir="auto">{notice.body}</p>
              <time dateTime={notice.created_at}>{new Date(notice.created_at).toLocaleString("ar-PS")}</time>
            </li>;
          })}
        </ul>
        <Pagination meta={data.meta} onPage={setPage} />
      </>}
    </section>
  </Shell>;
}
