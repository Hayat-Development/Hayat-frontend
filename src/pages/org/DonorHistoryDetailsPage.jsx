import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { apiRequest, getApiErrorMessages } from "../../api";
import BloodTypeResultModal from "../../components/org/BloodTypeResultModal";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, TextInput } from "../../components/org/ui";
import { BLOOD_TYPES, normalizeRole, ROLES } from "../../constants/org";
import { useSession } from "../../context/SessionContext";
import { showFlashMessage } from "../../flashMessage";
import useOrgRequest from "../../hooks/useOrgRequest";
import { submitIndependentBloodTypeResult } from "../../services/voluntaryApi";
import { getTodayInGaza, mapFieldErrors } from "../../utils/org";

const HISTORY_LABELS = {
  recorded: "تبرع سابقًا (مسجل)",
  never_donated: "لم يتبرع سابقًا",
  unverified: "بانتظار تأكيد المؤسسة",
};

export default function DonorHistoryDetailsPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const returnTo = params.get("tab") === "search" ? "/org/donor-history?tab=search" : "/org/donor-history";
  const load = useCallback((signal) => apiRequest(`/bank/donors/${id}/donation-history`, { signal }), [id]);
  const record = useOrgRequest(load);
  return (
    <OrgShell title="سجل آخر تبرع" actions={<Link className="btn btn-outline-secondary" to={returnTo}>العودة للمتبرعين</Link>}>
      {record.loading && <p role="status">جارٍ تحميل السجل…</p>}
      {record.error && <Notice type="error">{getApiErrorMessages(record.error).join(" ")}</Notice>}
      {record.data?.data && <DonorRecord key={id} donor={record.data.data} reload={record.reload} />}
    </OrgShell>
  );
}

function DonorRecord({ donor, reload }) {
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showBloodResultModal, setShowBloodResultModal] = useState(false);
  const todayGaza = getTodayInGaza();
  const session = useSession();
  const canVerifyBloodType = normalizeRole(session?.role) === ROLES.REP;
  const canConfirmHistory = canVerifyBloodType && donor.history_status === "unverified";

  async function submit(event) {
    event.preventDefault();
    if (busy || !canVerifyBloodType) return;
    setErrors({});
    setMessage("");

    if (!status && !bloodType) {
      setErrors({ history_status: "اختر حالة آخر تبرع." });
      return;
    }

    if (canConfirmHistory && status === "recorded") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        setErrors({ last_donation_date: "أدخل تاريخ آخر تبرع بصيغة YYYY-MM-DD." });
        return;
      }
      if (date > todayGaza) {
        setErrors({ last_donation_date: "لا يمكن أن يكون تاريخ آخر تبرع في المستقبل (حسب توقيت غزة)." });
        return;
      }
    }

    setBusy(true);
    try {
      const payload = {
        ...(canConfirmHistory && status && { history_status: status }),
        ...(canConfirmHistory && status === "recorded" && { last_donation_date: date }),
        ...(canVerifyBloodType && bloodType && { blood_type: bloodType }),
      };
      await apiRequest(`/bank/donors/${donor.id}/donation-history`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      reload();
      showFlashMessage(payload.blood_type ? "تم اعتماد فصيلة الدم." : "تم حفظ سجل آخر تبرع.");
    } catch (error) {
      if (error?.data?.code === "DONATION_HISTORY_LOCKED") {
        showFlashMessage(getApiErrorMessages(error).join(" "), 5000, "error");
        reload();
        return;
      }
      const fields = mapFieldErrors(error);
      setErrors(fields);
      if (!Object.keys(fields).length) {
        setMessage(getApiErrorMessages(error).join(" "));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Notice type="error">{message}</Notice>
      <form className="org-card org-pad mt-3" onSubmit={submit} noValidate>
        <h2 className="org-h2">{donor.name}</h2>
        <dl className="org-dl mb-3">
          <div>
            <dt>رقم الجوال</dt>
            <dd dir="ltr" className="org-ltr">{donor.phone || "—"}</dd>
          </div>
          <div>
            <dt>الحالة الحالية</dt>
            <dd>{HISTORY_LABELS[donor.history_status] || donor.history_status}</dd>
          </div>
          {donor.last_donation_date && (
            <div>
              <dt>تاريخ آخر تبرع مسجل</dt>
              <dd><bdi>{donor.last_donation_date}</bdi></dd>
            </div>
          )}
        </dl>

        {canConfirmHistory && (
          <div className="org-notice org-notice-success" role="status">
            <i className="ti ti-clock" aria-hidden="true" />
            <span>سجل آخر تبرع في حالة «بانتظار تأكيد المؤسسة». اختر الحالة المؤكدة أدناه ثم احفظ.</span>
          </div>
        )}

        {donor.history_status !== "unverified" && (
          <p className="org-sub"><i className="ti ti-lock" aria-hidden="true" /> سجل آخر تبرع معتمد.</p>
        )}

        {donor.waiting?.is_blocked && (
          <div className="org-notice org-notice-error" role="status">
            <i className="ti ti-hourglass" aria-hidden="true" />
            <span>
              المتبرع ضمن فترة الانتظار: غير متاح للتنسيق حتى <bdi>{donor.waiting.next_allowed_date}</bdi>
              {donor.waiting.remaining_days !== undefined && donor.waiting.remaining_days !== null
                ? ` (المتبقي ${donor.waiting.remaining_days} يوم)`
                : ""}
              .
            </span>
          </div>
        )}

        {canVerifyBloodType && <Field id="history-blood-type" label="اعتماد فصيلة الدم" error={errors.blood_type}>
          <select id="history-blood-type" className="form-select" value={bloodType} disabled={busy} onChange={(event) => {
            setBloodType(event.target.value);
            setErrors((current) => ({ ...current, blood_type: "" }));
          }}>
            <option value="">{donor.blood_type_verified ? `الفصيلة المعتمدة ${donor.blood_type}` : "اختر الفصيلة بعد التحقق منها"}</option>
            {BLOOD_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </Field>}
        {canConfirmHistory && (
          <Field id="history-status" label="حالة آخر تبرع" required={!bloodType} error={errors.history_status}>
            <select
              id="history-status"
              className={`form-select${errors.history_status ? " is-invalid" : ""}`}
              required={!canVerifyBloodType || !bloodType}
              disabled={busy}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setErrors((prev) => ({ ...prev, history_status: "", last_donation_date: "" }));
              }}
            >
              <option value="">اختر الحالة</option>
              <option value="recorded">تبرع سابقًا</option>
              <option value="never_donated">لم يتبرع سابقًا</option>
            </select>
          </Field>
        )}

        {canConfirmHistory && status === "recorded" && (
          <Field
            id="history-date"
            label="تاريخ آخر تبرع"
            required
            error={errors.last_donation_date}
            hint="بصيغة YYYY-MM-DD (توقيت غزة)"
          >
            <TextInput
              id="history-date"
              ltr
              type="date"
              max={todayGaza}
              required
              disabled={busy}
              error={errors.last_donation_date}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setErrors((prev) => ({ ...prev, last_donation_date: "" }));
              }}
            />
          </Field>
        )}

        <div className="org-form-actions" >
          {canVerifyBloodType && (canConfirmHistory || bloodType) && <button className="btn btn-primary" disabled={busy}>
            {busy ? "جاري الحفظ…" : "حفظ السجل"}
          </button>}
          {canVerifyBloodType && (
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={busy}
              onClick={() => {
                setMessage("");
                setShowBloodResultModal(true);
              }}
            >
              <i className="ti ti-flask" aria-hidden="true" /> تسجيل نتيجة فحص فصيلة (مستقل)
            </button>
          )}
        </div>
      </form>

      {showBloodResultModal && canVerifyBloodType && (
        <BloodTypeResultModal
          donorName={donor.name}
          currentBloodType={donor.blood_type}
          canConfirmHistory={canConfirmHistory}
          onSubmit={(payload) =>
            submitIndependentBloodTypeResult(donor.id, {
              ...payload,
              profile_version: donor.profile_version,
            })
          }
          onDone={(_, conflictError) => {
            if (conflictError) showFlashMessage(getApiErrorMessages(conflictError).join(" "), 5000, "error");
            reload();
          }}
          onCancel={() => setShowBloodResultModal(false)}
        />
      )}
    </>
  );
}
