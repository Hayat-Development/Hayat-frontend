import { useState } from "react";
import { apiRequest, getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, TextInput } from "../../components/org/ui";
import { showFlashMessage } from "../../flashMessage";
import { getTodayInGaza, mapFieldErrors } from "../../utils/org";

function normalizePhone(value) {
  return value
    .trim()
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s()-]/g, "");
}

const HISTORY_LABELS = {
  recorded: "تبرع سابقًا (مسجل)",
  never_donated: "لم يتبرع سابقًا",
  unverified: "بانتظار تأكيد المؤسسة",
};

export default function DonorHistoryPage() {
  const [phone, setPhone] = useState("");
  const [donor, setDonor] = useState(null);
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const todayGaza = getTodayInGaza();

  async function submit(event, lookup) {
    event.preventDefault();
    setErrors({});
    setMessage("");

    if (lookup) {
      const normalized = normalizePhone(phone);
      if (!/^\d{10}$/.test(normalized)) {
        setErrors({ phone: "أدخل رقم جوال كاملًا من 10 أرقام." });
        return;
      }
      setDonor(null);
      setBusy(true);
      try {
        const result = await apiRequest(`/bank/donors?${new URLSearchParams({ phone: normalized })}`);
        setDonor(result.data);
        setStatus(result.data.history_status === "unverified" ? "" : result.data.history_status || "");
        setDate(result.data.last_donation_date || "");
      } catch (error) {
        const fields = mapFieldErrors(error);
        setErrors(fields);
        if (!Object.keys(fields).length) {
          setMessage(
            error.status === 404
              ? "تعذّر العثور على متبرع ظاهر للمؤسسات بهذا الرقم."
              : getApiErrorMessages(error).join(" "),
          );
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!status) {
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
      const payload =
        status === "recorded"
          ? { history_status: "recorded", last_donation_date: date }
          : { history_status: "never_donated" };
      const result = await apiRequest(`/bank/donors/${donor.id}/donation-history`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setDonor(result.data);
      setStatus(result.data.history_status === "unverified" ? "" : result.data.history_status || "");
      setDate(result.data.last_donation_date || "");
      showFlashMessage("تم حفظ سجل آخر تبرع.");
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
    <OrgShell title="سجل آخر تبرع">
      <Notice type="error">{message}</Notice>

      <form className="org-card org-pad" onSubmit={(event) => submit(event, true)} noValidate>
        <Field
          id="history-phone"
          label="جوال المتبرع"
          required
          error={errors.phone}
          hint="أدخل رقم الجوال الكامل من 10 أرقام للتحقق من هوية المتبرع."
        >
          <TextInput
            id="history-phone"
            ltr
            required
            type="tel"
            maxLength={14}
            placeholder="0591234567"
            value={phone}
            error={errors.phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setDonor(null);
              setErrors((prev) => ({ ...prev, phone: "" }));
            }}
            disabled={busy}
          />
        </Field>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "جاري البحث…" : "بحث"}
        </button>
      </form>

      {donor && (
        <form className="org-card org-pad mt-3" onSubmit={(event) => submit(event, false)} noValidate>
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

          <Field id="history-status" label="حالة آخر تبرع" required error={errors.history_status}>
            <select
              id="history-status"
              className={`form-select${errors.history_status ? " is-invalid" : ""}`}
              required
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

          <button className="btn btn-primary" disabled={busy}>
            {busy ? "جاري الحفظ…" : "حفظ السجل"}
          </button>
        </form>
      )}
    </OrgShell>
  );
}
