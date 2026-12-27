import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest, getApiErrorMessages, getDonorLocations } from "../../api";
import BloodTypeResultModal from "../../components/org/BloodTypeResultModal";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, Pagination, TextInput } from "../../components/org/ui";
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
  const [donor, setDonor] = useState(null);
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
    setDonor(null);
    setResults(null);
    setErrors({});
    setMessage("");
  }

  function selectDonor(record) {
    setDonor(record);
    setStatus(record.history_status === "unverified" ? "" : record.history_status);
    setDate(record.last_donation_date || "");
    setBloodType(record.blood_type_verified ? "" : record.blood_type || "");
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
    setDonor(null);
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

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setErrors({});
    setMessage("");

    if (!status && !(canVerifyBloodType && bloodType)) {
      setErrors({ history_status: "اختر حالة آخر تبرع." });
      return;
    }

    if (status === "recorded") {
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
        ...(status && { history_status: status }),
        ...(status === "recorded" && { last_donation_date: date }),
        ...(canVerifyBloodType && bloodType && { blood_type: bloodType }),
      };
      const result = await apiRequest(`/bank/donors/${donor.id}/donation-history`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      selectDonor(result.data);
      setResults((current) => current && { ...current, data: current.data.map((row) => row.id === result.data.id ? result.data : row) });
      if (tab === "new") {
        if (result.data.blood_type_verified) setDonor(null);
        if (pendingPage > 1 && displayed?.data.length === 1 && result.data.blood_type_verified) {
          setPendingPage(pendingPage - 1);
        } else pending.reload();
      }
      showFlashMessage(payload.blood_type ? "تم اعتماد فصيلة الدم." : "تم حفظ سجل آخر تبرع.");
    } catch (error) {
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
          {busy && !donor ? "جاري البحث…" : "بحث"}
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
            <td data-label="السجل"><button type="button" className="btn btn-outline-secondary btn-sm" disabled={busy} onClick={() => selectDonor(row)}>فتح السجل</button></td>
          </tr>)}</tbody>
        </table> : <p>{tab === "new" ? "ما في متبرعين بانتظار الاعتماد في مدينتك." : "ما في متبرعين مطابقين للبحث."}</p>}
        <Pagination meta={displayed.meta} onPage={tab === "new" ? setPendingPage : search} />
      </section>}

      {donor && (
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

          {donor.history_status === "unverified" && (
            <div className="org-notice org-notice-success" role="status">
              <i className="ti ti-clock" aria-hidden="true" />
              <span>سجل آخر تبرع في حالة «بانتظار تأكيد المؤسسة». اختر الحالة المؤكدة أدناه ثم احفظ.</span>
            </div>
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
          <Field id="history-status" label="حالة آخر تبرع" required={!canVerifyBloodType || !bloodType} error={errors.history_status}>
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

          {status === "recorded" && (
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

          <div className="org-form-actions" style={{ justifyContent: "flex-start" }}>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "جاري الحفظ…" : "حفظ السجل"}
            </button>
            {tab === "search" && canVerifyBloodType && (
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
      )}

      {showBloodResultModal && donor && canVerifyBloodType && (
        <BloodTypeResultModal
          donorName={donor.name}
          currentBloodType={donor.blood_type}
          onSubmit={(payload) =>
            submitIndependentBloodTypeResult(donor.id, {
              ...payload,
              expected_version: donor.profile_version ?? 1,
            })
          }
          onDone={(updated, conflictErr) => {
            setShowBloodResultModal(false);
            if (conflictErr) {
              setMessage(getApiErrorMessages(conflictErr).join(" "));
              return;
            }
            if (updated) {
              const nextDonor = {
                ...donor,
                blood_type: updated.blood_type ?? donor.blood_type,
                blood_type_verified: true,
                profile_version: updated.profile_version ?? donor.profile_version,
              };
              selectDonor(nextDonor);
              setResults((current) =>
                current && {
                  ...current,
                  data: current.data.map((row) =>
                    row.id === donor.id ? { ...row, ...nextDonor } : row
                  ),
                }
              );
            }
          }}
          onCancel={() => setShowBloodResultModal(false)}
        />
      )}
    </OrgShell>
  );
}
