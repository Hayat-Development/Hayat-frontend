import { useCallback, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  getApiErrorMessages,
  getDonorActiveCommitment,
  getDonorProfile,
} from "../../api";
import DonorShell from "../../components/donor/DonorShell";
import { ActionDialog } from "../../components/org/StatusDialog";
import { Pagination } from "../../components/org/ui";
import {
  AppointmentChangeModal,
  AppointmentStatusChip,
} from "../../components/shared/AppointmentModals";
import { VOLUNTARY_KINDS, VOLUNTARY_STATUSES } from "../../constants/org";
import { showFlashMessage } from "../../flashMessage";
import useOrgRequest from "../../hooks/useOrgRequest";
import {
  formatAppointmentDate,
  replyVoluntaryAppointment,
} from "../../services/appointmentApi";
import {
  cancelDonorVoluntaryRequest,
  createDonorVoluntaryRequest,
  getActiveDonorVoluntaryRequest,
  listDonorBanks,
  listDonorVoluntaryRequests,
  validateVoluntaryNotes,
} from "../../services/voluntaryApi";
import { mapFieldErrors } from "../../utils/org";
import "../../styles/donor.css";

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

export default function DonorVoluntaryPage() {
  const [searchParams] = useSearchParams();
  const initialKind =
    searchParams.get("kind") === "blood_type_check"
      ? "blood_type_check"
      : "donation";

  const [historyPage, setHistoryPage] = useState(1);
  const [bankQuery, setBankQuery] = useState("");
  const [selectedBank, setSelectedBank] = useState(null);
  const [kind, setKind] = useState(initialKind);
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  const [confirmAcceptAppt, setConfirmAcceptAppt] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [confirmCancelReq, setConfirmCancelReq] = useState(false);
  const [actionError, setActionError] = useState("");

  const profileReq = useOrgRequest(useCallback((signal) => getDonorProfile(signal), []));
  const activeVolReq = useOrgRequest(getActiveDonorVoluntaryRequest);
  const activeCampReq = useOrgRequest(getDonorActiveCommitment);
  const banksReq = useOrgRequest(listDonorBanks);
  const historyReq = useOrgRequest(
    useCallback((signal) => listDonorVoluntaryRequests({ page: historyPage }, signal), [historyPage])
  );

  const profile = profileReq.data?.data;
  const activeVoluntary = activeVolReq.data?.data;
  const activeCommitment = activeCampReq.data?.data;
  const banks = banksReq.data?.data ?? [];
  const historyList = historyReq.data?.data ?? [];
  const historyMeta = historyReq.data?.meta ?? {};

  const waitingBlocked = profile?.waiting?.is_blocked === true;
  const unknownBloodType = !profile?.blood_type;
  const effectiveKind =
    waitingBlocked && kind === "donation" ? "blood_type_check" : kind;

  const filteredBanks = banks.filter((bank) => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return true;
    return [bank.name, bank.city, bank.area]
      .filter(Boolean)
      .some((part) => String(part).toLowerCase().includes(q));
  });

  function reloadAll() {
    activeVolReq.reload();
    activeCampReq.reload();
    historyReq.reload();
  }

  async function handleCreate(event) {
    event.preventDefault();
    if (submitting.current) return;

    const nextErrors = {};
    if (!selectedBank?.id) {
      nextErrors.bank_id = "اختر مؤسسة من القائمة أولًا.";
    }
    const notesErr = validateVoluntaryNotes(notes);
    if (notesErr) {
      nextErrors.notes = notesErr;
    }
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }

    submitting.current = true;
    setBusy(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const payload = {
        bank_id: selectedBank.id,
        kind: effectiveKind,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };
      const result = await createDonorVoluntaryRequest(payload);
      showFlashMessage(
        result?.message || "تم إرسال الطلب للمؤسسة بنجاح."
      );
      setNotes("");
      setSelectedBank(null);
      reloadAll();
    } catch (error) {
      const mapped = mapFieldErrors(error);
      if (Object.keys(mapped).length) {
        setFieldErrors(mapped);
      }
      setSubmitError(getApiErrorMessages(error).join(" "));
      if (error?.status === 409) {
        reloadAll();
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function acceptAppointment() {
    setActionError("");
    try {
      return await replyVoluntaryAppointment(activeVoluntary.id, {
        status: "accepted",
        expected_version: activeVoluntary.appointment?.version ?? activeVoluntary.version,
      });
    } catch (error) {
      if (error?.status === 409) {
        setConfirmAcceptAppt(false);
        setActionError(getApiErrorMessages(error).join(" "));
        reloadAll();
      }
      throw error;
    }
  }

  async function cancelVoluntary() {
    setActionError("");
    try {
      return await cancelDonorVoluntaryRequest(
        activeVoluntary.id,
        activeVoluntary.version
      );
    } catch (error) {
      if (error?.status === 409) {
        setConfirmCancelReq(false);
        setActionError(getApiErrorMessages(error).join(" "));
        reloadAll();
      }
      throw error;
    }
  }

  const checkingCoordination = activeVolReq.loading || activeCampReq.loading;
  const coordinationError = activeVolReq.error || activeCampReq.error;
  const hasActiveCoordination = Boolean(activeCommitment || activeVoluntary);

  return (
    <DonorShell
      title="تبرع طوعي / فحص الفصيلة"
      heading="تبرع طوعي / فحص الفصيلة"
      description="اختر مؤسسة نشطة في مدينتك لطلب التبرع الطوعي أو فحص فصيلة الدم دون انتظار حملة."
    >
      {actionError && (
        <div className="donor-alert donor-alert-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {checkingCoordination ? (
        <section className="donor-panel" role="status" aria-label="جارٍ التحقق من التنسيق الجاري">
          <div className="donor-panel-body">
            <div className="donor-skeleton" style={{ height: 140 }} />
            <p className="donor-field-hint">جارٍ التحقق من حالة التنسيق الجاري...</p>
          </div>
        </section>
      ) : coordinationError ? (
        <section className="donor-panel">
          <div className="donor-panel-body">
            <div className="donor-alert donor-alert-error" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true" />
              <span>{getApiErrorMessages(coordinationError).join(" ")}</span>
            </div>
            <button
              type="button"
              className="donor-btn donor-btn-secondary"
              onClick={reloadAll}
            >
              <i className="ti ti-refresh" aria-hidden="true" />
              إعادة المحاولة
            </button>
          </div>
        </section>
      ) : activeCommitment ? (
        <section className="donor-panel">
          <div className="donor-panel-header">
            <h2>التنسيق الجاري</h2>
          </div>
          <div className="donor-panel-body">
            <div className="donor-alert donor-alert-info" role="status">
              <i className="ti ti-info-circle" aria-hidden="true" />
              <div>
                <strong>لديك تنسيق حملة دم جارٍ</strong>
                <p>
                  لا يمكن إنشاء طلب طوعي جديد أثناء وجود تنسيق حملة قائم.
                </p>
              </div>
            </div>
            <div className="donor-form-actions">
              <Link
                to={`/donor/requests/${activeCommitment.id}`}
                className="donor-btn donor-btn-primary"
              >
                <i className="ti ti-file-description" aria-hidden="true" />
                عرض تفاصيل الحملة
              </Link>
            </div>
          </div>
        </section>
      ) : activeVoluntary ? (
        <section className="donor-panel">
          <div className="donor-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h2>
              {VOLUNTARY_KINDS[activeVoluntary.kind] || activeVoluntary.kind} —{" "}
              {activeVoluntary.bank?.name || "المؤسسة"}
            </h2>
            <span className={`org-chip org-chip-${statusColor(activeVoluntary.status)}`}>
              {VOLUNTARY_STATUSES[activeVoluntary.status] || activeVoluntary.status}
            </span>
          </div>
          <div className="donor-panel-body">
            <p className="donor-field-hint" style={{ marginTop: 0 }}>
              {[activeVoluntary.bank?.city, activeVoluntary.bank?.area].filter(Boolean).join(" — ")}
              {activeVoluntary.created_at && ` • ${formatDate(activeVoluntary.created_at)}`}
            </p>

            {activeVoluntary.status === "pending" && (
              <div className="donor-alert donor-alert-info" role="status">
                <i className="ti ti-clock" aria-hidden="true" />
                <span>وصل طلبك للمؤسسة وبانتظار قبولها وإرسال موعد.</span>
              </div>
            )}

            {activeVoluntary.appointment && activeVoluntary.appointment.status !== "none" && (
              <div className="org-card org-pad mb-3" style={{ background: "#f8fafc", padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                  <AppointmentStatusChip status={activeVoluntary.appointment.status} />
                </div>
                {activeVoluntary.appointment.scheduled_at && (
                  <p style={{ margin: "4px 0", fontWeight: 600 }}>
                    <i className="ti ti-calendar-event" aria-hidden="true" />{" "}
                    <bdi>{formatAppointmentDate(activeVoluntary.appointment.scheduled_at)}</bdi>
                  </p>
                )}
                {activeVoluntary.appointment.requested_at && (
                  <p style={{ margin: "4px 0", color: "var(--hayat-red, #b91c1c)" }}>
                    الوقت الذي طلبته: <bdi>{formatAppointmentDate(activeVoluntary.appointment.requested_at)}</bdi>
                  </p>
                )}
                {activeVoluntary.appointment.status === "change_requested" && (
                  <p className="donor-field-hint" style={{ marginBottom: 0 }}>
                    أُرسل الوقت المطلوب للمؤسسة لمراجعته؛ لا يُعتبر الموعد مؤكدًا بعد.
                  </p>
                )}
              </div>
            )}

            <div className="donor-form-actions" style={{ flexWrap: "wrap" }}>
              {activeVoluntary.appointment?.status === "proposed" && (
                <>
                  <button
                    type="button"
                    className="donor-btn donor-btn-primary"
                    onClick={() => setConfirmAcceptAppt(true)}
                  >
                    <i className="ti ti-calendar-check" aria-hidden="true" />
                    أوافق على الموعد
                  </button>
                  <button
                    type="button"
                    className="donor-btn donor-btn-secondary"
                    onClick={() => setShowChangeModal(true)}
                  >
                    <i className="ti ti-calendar-time" aria-hidden="true" />
                    طلب وقت آخر
                  </button>
                </>
              )}

              <Link
                to={`/donor/voluntary-requests/${activeVoluntary.id}`}
                className="donor-btn donor-btn-secondary"
              >
                <i className="ti ti-file-description" aria-hidden="true" />
                متابعة الطلب
              </Link>

              {activeVoluntary.can_cancel !== false && (
                <button
                  type="button"
                  className="donor-btn donor-btn-secondary"
                  onClick={() => setConfirmCancelReq(true)}
                >
                  <i className="ti ti-arrow-back-up" aria-hidden="true" />
                  التراجع عن الطلب
                </button>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {!checkingCoordination && !coordinationError && !hasActiveCoordination && (
        <>
          {unknownBloodType && (
            <div className="donor-alert donor-alert-info" role="status">
              <i className="ti ti-info-circle" aria-hidden="true" />
              <div>
                <strong>فصيلة دمك غير معروفة</strong>
                <p>
                  يمكنك اختيار «فحص فصيلة الدم» لدى إحدى المؤسسات المعتمدة في مدينتك لتثبيت فصيلتك في ملفك.
                </p>
              </div>
            </div>
          )}

          {waitingBlocked && (
            <div className="donor-alert donor-alert-warning" role="status">
              <i className="ti ti-clock" aria-hidden="true" />
              <div>
                <strong>أنت ضمن فترة الانتظار (90 يومًا)</strong>
                <p>
                  لا يمكن إرسال طلب تبرع طوعي خلال فترة الانتظار، لكن يمكنك طلب فحص فصيلة الدم.
                </p>
              </div>
            </div>
          )}

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>اختيار المؤسسة في مدينتك</h2>
            </div>
            <div className="donor-panel-body">
              <div className="donor-field" style={{ marginBottom: 16 }}>
                <label htmlFor="voluntary-bank-search">البحث عن مؤسسة</label>
                <input
                  id="voluntary-bank-search"
                  type="search"
                  className="form-control"
                  placeholder="اسم المؤسسة أو المنطقة"
                  value={bankQuery}
                  onChange={(event) => setBankQuery(event.target.value)}
                />
              </div>

              {banksReq.loading ? (
                <div className="donor-skeleton" style={{ height: 120 }} />
              ) : banksReq.error ? (
                <div className="donor-alert donor-alert-error" role="alert">
                  <span>{getApiErrorMessages(banksReq.error).join(" ")}</span>
                  <button
                    type="button"
                    className="donor-btn donor-btn-secondary"
                    onClick={banksReq.reload}
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : filteredBanks.length === 0 ? (
                <p className="donor-field-hint">
                  لا توجد مؤسسات نشطة مطابقة في مدينتك حاليًا.
                </p>
              ) : (
                <div className="donor-grid">
                  {filteredBanks.map((bank) => {
                    const isSelected = selectedBank?.id === bank.id;
                    return (
                      <article
                        key={bank.id}
                        className="donor-stat"
                        style={{
                          border: isSelected
                            ? "2px solid var(--hayat-red, #b91c1c)"
                            : undefined,
                        }}
                      >
                        <div className="donor-stat-label">
                          {bank.city}
                          {bank.area ? ` — ${bank.area}` : ""}
                        </div>
                        <div className="donor-stat-value" style={{ fontSize: "1.05rem" }}>
                          {bank.name}
                        </div>
                        <div style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            className={`donor-btn ${
                              isSelected ? "donor-btn-primary" : "donor-btn-secondary"
                            }`}
                            onClick={() => {
                              setSelectedBank(bank);
                              setFieldErrors((prev) => ({ ...prev, bank_id: undefined }));
                            }}
                          >
                            <i className="ti ti-building-hospital" aria-hidden="true" />
                            {isSelected ? "تم اختيار المؤسسة" : "اختيار المؤسسة"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {fieldErrors.bank_id && (
                <span className="donor-field-error d-block mt-2" role="alert">
                  {fieldErrors.bank_id}
                </span>
              )}
            </div>
          </section>

          <section className="donor-panel">
            <div className="donor-panel-header">
              <h2>إرسال طلب للمؤسسة</h2>
            </div>
            <div className="donor-panel-body">
              {submitError && (
                <div className="donor-alert donor-alert-error" role="alert">
                  <i className="ti ti-alert-circle" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleCreate} noValidate>
                <div className="donor-form-grid">
                  <div className="donor-field">
                    <label htmlFor="voluntary-selected-bank">المؤسسة</label>
                    <input
                      id="voluntary-selected-bank"
                      type="text"
                      readOnly
                      value={
                        selectedBank
                          ? `${selectedBank.name}${selectedBank.city ? ` - ${selectedBank.city}` : ""}`
                          : "اختر مؤسسة من القائمة أعلاه"
                      }
                    />
                  </div>

                  <div className="donor-field">
                    <label htmlFor="voluntary-kind">نوع الطلب</label>
                    <select
                      id="voluntary-kind"
                      value={effectiveKind}
                      disabled={busy}
                      onChange={(event) => {
                        setKind(event.target.value);
                        setFieldErrors((prev) => ({ ...prev, kind: undefined }));
                      }}
                    >
                      <option value="donation" disabled={waitingBlocked}>
                        تبرع طوعي{waitingBlocked ? " (غير متاح أثناء فترة الانتظار)" : ""}
                      </option>
                      <option value="blood_type_check">فحص فصيلة الدم</option>
                    </select>
                    {fieldErrors.kind && (
                      <span className="donor-field-error" role="alert">
                        {fieldErrors.kind}
                      </span>
                    )}
                  </div>
                </div>

                <div className="donor-field" style={{ marginTop: 14 }}>
                  <label htmlFor="voluntary-notes">ملاحظة للمؤسسة (اختياري)</label>
                  <textarea
                    id="voluntary-notes"
                    rows={3}
                    maxLength={400}
                    disabled={busy}
                    placeholder="مثال: أرغب بتوضيح مكان استقبال المتبرعين."
                    value={notes}
                    onChange={(event) => {
                      setNotes(event.target.value);
                      setFieldErrors((prev) => ({ ...prev, notes: undefined }));
                    }}
                  />
                  <span className="donor-field-hint">
                    {notes.length} / 400 حرف • المؤسسة تراجع الطلب وترسل موعدًا لتوافق عليه أو تطلب تغييره.
                  </span>
                  {fieldErrors.notes && (
                    <span className="donor-field-error" role="alert">
                      {fieldErrors.notes}
                    </span>
                  )}
                </div>

                <div className="donor-form-actions">
                  <button
                    type="submit"
                    className="donor-btn donor-btn-primary"
                    disabled={busy}
                  >
                    <i className="ti ti-check" aria-hidden="true" />
                    {busy ? "جاري الإرسال…" : "إرسال الطلب للمؤسسة"}
                  </button>
                  <Link to="/dashboard" className="donor-btn donor-btn-secondary">
                    العودة للوحة
                  </Link>
                </div>
              </form>
            </div>
          </section>
        </>
      )}

      <section className="donor-panel">
        <div className="donor-panel-header">
          <h2>طلباتي الطوعية وطلبات الفحص</h2>
        </div>
        <div className="donor-panel-body">
          {historyReq.loading ? (
            <div className="donor-skeleton" style={{ height: 120 }} />
          ) : historyReq.error ? (
            <div className="donor-alert donor-alert-error" role="alert">
              <span>{getApiErrorMessages(historyReq.error).join(" ")}</span>
              <button
                type="button"
                className="donor-btn donor-btn-secondary"
                onClick={historyReq.reload}
              >
                إعادة المحاولة
              </button>
            </div>
          ) : historyList.length === 0 ? (
            <p className="donor-field-hint">لا توجد طلبات طوعية أو طلبات فحص سابقة.</p>
          ) : (
            <>
              <table className="org-table">
                <thead>
                  <tr>
                    <th>المؤسسة</th>
                    <th>النوع</th>
                    <th>الحالة</th>
                    <th>التاريخ</th>
                    <th>المتابعة</th>
                  </tr>
                </thead>
                <tbody>
                  {historyList.map((item) => (
                    <tr key={item.id}>
                      <td data-label="المؤسسة">
                        <strong>{item.bank?.name || "—"}</strong>
                      </td>
                      <td data-label="النوع">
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
                      <td data-label="المتابعة">
                        <Link
                          to={`/donor/voluntary-requests/${item.id}`}
                          className="btn btn-outline-secondary btn-sm"
                        >
                          متابعة
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination meta={historyMeta} onPage={setHistoryPage} />
            </>
          )}
        </div>
      </section>

      {confirmAcceptAppt && activeVoluntary && (
        <ActionDialog
          title="الموافقة على الموعد؟"
          text="سيُرسل قبولك للمؤسسة لتأكيد وقت الحضور فقط، ولا يُسجّل تبرعًا أو يمنح نقاطًا."
          confirmText="أوافق"
          success="تم تأكيد الموعد بنجاح."
          danger={false}
          save={acceptAppointment}
          onDone={() => {
            setConfirmAcceptAppt(false);
            reloadAll();
          }}
          onCancel={() => setConfirmAcceptAppt(false)}
        />
      )}

      {showChangeModal && activeVoluntary && (
        <AppointmentChangeModal
          appointment={activeVoluntary.appointment}
          onSubmit={(requestedAt) =>
            replyVoluntaryAppointment(activeVoluntary.id, {
              status: "change_requested",
              requested_at: requestedAt,
              expected_version:
                activeVoluntary.appointment?.version ?? activeVoluntary.version,
            })
          }
          onDone={() => {
            setShowChangeModal(false);
            reloadAll();
          }}
          onCancel={() => setShowChangeModal(false)}
        />
      )}

      {confirmCancelReq && activeVoluntary && (
        <ActionDialog
          title="التراجع عن الطلب؟"
          text="سيصل التراجع للمؤسسة وينتهي التنسيق الحالي."
          confirmText="تأكيد التراجع"
          success="تم التراجع عن الطلب بنجاح."
          danger
          save={cancelVoluntary}
          onDone={() => {
            setConfirmCancelReq(false);
            reloadAll();
          }}
          onCancel={() => setConfirmCancelReq(false)}
        />
      )}
    </DonorShell>
  );
}
