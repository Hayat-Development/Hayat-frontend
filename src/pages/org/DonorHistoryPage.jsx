import { useState } from "react";
import { apiRequest, getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, TextInput } from "../../components/org/ui";
import { showFlashMessage } from "../../flashMessage";
import { mapFieldErrors } from "../../utils/org";

export default function DonorHistoryPage() {
  const [phone, setPhone] = useState("");
  const [donor, setDonor] = useState(null);
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event, lookup) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    if (lookup) setDonor(null);
    try {
      const result = lookup
        ? await apiRequest(`/bank/donors?${new URLSearchParams({ phone })}`)
        : await apiRequest(`/bank/donors/${donor.id}/donation-history`, {
            method: "PATCH",
            body: JSON.stringify({ history_status: status, ...(status === "recorded" && { last_donation_date: date }) }),
          });
      setDonor(result.data);
      setStatus(result.data.history_status === "unverified" ? "" : result.data.history_status);
      setDate(result.data.last_donation_date || "");
      if (!lookup) showFlashMessage("تم حفظ سجل آخر تبرع.");
    } catch (error) {
      const fields = mapFieldErrors(error);
      setErrors(fields);
      if (!Object.keys(fields).length) setMessage(lookup && error.status === 404
        ? "تعذّر العثور على متبرع متاح للمؤسسة بهذا الرقم." : getApiErrorMessages(error).join(" "));
    } finally {
      setBusy(false);
    }
  }

  return (
    <OrgShell title="سجل آخر تبرع">
      <Notice type="error">{message}</Notice>
      <form className="org-card org-pad" onSubmit={(event) => submit(event, true)}>
        <Field id="history-phone" label="جوال المتبرع" required error={errors.phone}>
          <TextInput id="history-phone" ltr required type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setDonor(null); }} disabled={busy} />
        </Field>
        <button className="btn btn-primary" disabled={busy}>بحث</button>
      </form>
      {donor && <form className="org-card org-pad mt-3" onSubmit={(event) => submit(event, false)}>
        <h2 className="org-h2">{donor.name}</h2>
        {donor.history_status === "unverified" && <p>سجل آخر تبرع بحاجة لتأكيد من المؤسسة.</p>}
        {donor.waiting.is_blocked && donor.history_status === "recorded" && <p>غير متاح حتى <bdi>{donor.waiting.next_allowed_date}</bdi></p>}
        <Field id="history-status" label="حالة آخر تبرع" required error={errors.history_status}>
          <select id="history-status" className="form-select" required value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">اختر الحالة</option>
            <option value="recorded">تبرع سابقًا</option>
            <option value="never_donated">لم يتبرع سابقًا</option>
          </select>
        </Field>
        {status === "recorded" && <Field id="history-date" label="تاريخ آخر تبرع" required error={errors.last_donation_date}>
          <TextInput id="history-date" ltr type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>}
        <button className="btn btn-primary" disabled={busy}>حفظ السجل</button>
      </form>}
    </OrgShell>
  );
}
