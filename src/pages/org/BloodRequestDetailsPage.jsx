import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { CancelRequestModal, EditRequestModal, RequestNotFoundScreen } from "../../components/org/RequestModals";
import { ErrorScreen, TableSkeleton } from "../../components/org/ui";
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from "../../constants/org";
import useOrgRequest from "../../hooks/useOrgRequest";
import { getBloodRequest } from "../../services/requestsApi";
import { classifyError } from "../../utils/org";
import RequestResponsesSection from "../../components/org/RequestResponsesSection";

const STATUS_CLASS = { active: "ok", fulfilled: "wait", cancelled: "stop" };
const PRIORITY_CLASS = { normal: "wait", high: "warn", critical: "stop" };

export default function BloodRequestDetailsPage() {
  const { id } = useParams();
  const [modal, setModal] = useState("");
  const fetchRequest = useCallback((signal) => getBloodRequest(id, signal), [id]);
  const { data: response, loading, coldStart, error, reload } = useOrgRequest(fetchRequest);
  const request = response?.data;
  const errorKind = error && classifyError(error);

  return (
    <OrgShell
      title="تفاصيل طلب الدم"
      actions={
        <Link to="/org/requests" className="btn btn-outline-secondary">
          <i className="ti ti-arrow-right" />العودة للطلبات
        </Link>
      }
    >
      {loading && (
        <section className="org-card org-pad">
          {coldStart && <p className="org-sub" role="status">نجهّز الخادم…</p>}
          <TableSkeleton rows={5} />
        </section>
      )}

      {error && errorKind === "not_found" && <RequestNotFoundScreen />}

      {error && errorKind !== "not_found" && (
        <ErrorScreen
          kind={errorKind}
          detail={getApiErrorMessages(error).join(" ")}
          backTo="/org/requests"
          backText="العودة للطلبات"
          onRetry={errorKind === "forbidden" ? undefined : reload}
        />
      )}

      {request && (
        <>
          <section className="org-card org-pad">
            <div className="org-form-actions" style={{ marginTop: 0, marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h2 className="org-h2" style={{ margin: 0 }}>
                  طلب تبرع <bdi>{request.blood_type}</bdi>
                </h2>
                <span className={`org-chip org-chip-${PRIORITY_CLASS[request.priority] || "wait"}`}>
                  {REQUEST_PRIORITIES[request.priority] || request.priority}
                </span>
                <span className={`org-chip org-chip-${STATUS_CLASS[request.status] || "wait"}`}>
                  {REQUEST_STATUSES[request.status] || request.status}
                </span>
              </div>
            </div>

            <dl className="org-dl">
              <div>
                <dt>المؤسسة</dt>
                <dd>
                  {request.bank?.name || "—"}
                  {request.bank?.city ? ` · ${request.bank.city}` : ""}
                  {request.bank?.area ? `، ${request.bank.area}` : ""}
                </dd>
              </div>
              <div>
                <dt>الوحدات المطلوبة</dt>
                <dd>{request.units}</dd>
              </div>
              <div>
                <dt>تاريخ النشر</dt>
                <dd><bdi>{request.published_at || "—"}</bdi></dd>
              </div>
              <div>
                <dt>التبرعات المؤكدة</dt>
                <dd>{request.confirmed_donations ?? 0}</dd>
              </div>
              <div>
                <dt>القبولات الجارية</dt>
                <dd>{request.accepted_count ?? "—"}</dd>
              </div>
              {request.notes && (
                <div>
                  <dt>تعليمات الحضور</dt>
                  <dd>{request.notes}</dd>
                </div>
              )}
              {request.status === "cancelled" && (
                <>
                  {request.cancel_reason && (
                    <div>
                      <dt>سبب الإلغاء</dt>
                      <dd>{request.cancel_reason}</dd>
                    </div>
                  )}
                  {request.cancelled_at && (
                    <div>
                      <dt>تاريخ الإلغاء</dt>
                      <dd><bdi>{request.cancelled_at}</bdi></dd>
                    </div>
                  )}
                </>
              )}
            </dl>

            {(request.can_edit || request.can_cancel || request.can_view_candidates) && (
              <div className="org-form-actions">
                {request.can_edit && (
                  <button type="button" className="btn btn-outline-primary" onClick={() => setModal("edit")}>
                    <i className="ti ti-edit" /> تعديل الطلب
                  </button>
                )}
                {request.can_view_candidates && (
                  <Link to={`/org/requests/${request.id}/candidates`} className="btn btn-primary">
                    <i className="ti ti-users" /> المتبرعون المرشحون
                  </Link>
                )}
                {request.can_cancel && (
                  <button type="button" className="btn btn-outline-danger" onClick={() => setModal("cancel")}>
                    <i className="ti ti-x" /> إلغاء الطلب
                  </button>
                )}
              </div>
            )}
          </section>
          <RequestResponsesSection
            requestId={request.id}
            onRefresh={reload}
          />
          {modal === "edit" && (
            <EditRequestModal
              request={request}
              onSaved={() => {
                setModal("");
                reload();
              }}
              onClosedConflict={() => {
                setModal("");
                reload();
              }}
              onCancel={() => setModal("")}
            />
          )}

          {modal === "cancel" && (
            <CancelRequestModal
              request={request}
              onCancelled={() => {
                setModal("");
                reload();
              }}
              onClosedConflict={() => {
                setModal("");
                reload();
              }}
              onCancel={() => setModal("")}
            />
          )}
        </>
      )}
    </OrgShell>
  );
}
