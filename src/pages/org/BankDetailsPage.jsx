import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import OrgShell from "../../components/org/OrgShell";
import BankLocationFields from "../../components/org/BankLocationFields";
import { getApiErrorMessages } from "../../api";
import { showFlashMessage } from "../../flashMessage";
import BankStatusDialog from "../../components/org/BankStatusDialog";
import { ErrorScreen, Notice, StatusChip, TableSkeleton } from "../../components/org/ui";
import useOrgRequest from "../../hooks/useOrgRequest";
import { getBank, updateBankLocation } from "../../services/orgApi";
import { classifyError, mapFieldErrors } from "../../utils/org";

export default function BankDetailsPage() {
  const { bankId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirm, setConfirm] = useState(false);
  const [location, setLocation] = useState(null);
  const [errors, setErrors] = useState({});
  const [locationError, setLocationError] = useState("");
  const [saving, setSaving] = useState(false);
  const request = useCallback((signal) => getBank(bankId, signal), [bankId]);
  const { data: bank, loading, error, reload } = useOrgRequest(request);
  const back = <Link to="/admin/banks" className="btn btn-outline-secondary"><i className="ti ti-arrow-right" />القائمة</Link>;
  const kind = error && classifyError(error);
  const editingLocation = searchParams.get("edit") === "location";
  const locationValues = location ?? { city: bank?.city || "", area: bank?.area || "" };

  function closeLocation() {
    setLocation(null);
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      next.delete("edit");
      return next;
    }, { replace: true });
  }

  async function saveLocation(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setLocationError("");
    try {
      await updateBankLocation(bankId, locationValues);
      closeLocation();
      reload();
      showFlashMessage("تم تحديث موقع المؤسسة.");
    } catch (failure) {
      const fields = mapFieldErrors(failure);
      setErrors(fields);
      if (!Object.keys(fields).length) setLocationError(getApiErrorMessages(failure).join(" "));
    } finally {
      setSaving(false);
    }
  }

  return (
    <OrgShell title={bank?.name || "تفاصيل المؤسسة"} actions={back}>
      {loading ? <section className="org-card"><TableSkeleton /></section>
        : error ? <ErrorScreen kind={kind} backTo="/admin/banks" backText="العودة للقائمة"
            onRetry={kind === "not_found" ? undefined : reload} />
        : <div className="org-form-two">
            <section className="org-card org-pad">
              <h2 className="org-h2">بيانات المؤسسة</h2>
              <dl className="org-dl">
                <div><dt>الحالة</dt><dd><StatusChip status={bank.status} /></dd></div>
                {bank.suspension_reason && <div><dt>سبب التوقيف</dt><dd>{bank.suspension_reason}</dd></div>}
                <div><dt>البريد</dt><dd dir="ltr" className="org-ltr">{bank.email}</dd></div>
                <div><dt>الهاتف</dt><dd dir="ltr" className="org-ltr">{bank.phone}</dd></div>
                <div><dt>المدينة</dt><dd>{bank.city || "تحتاج إلى تحديد"}</dd></div>
                <div><dt>المنطقة</dt><dd>{bank.area || bank.region}</dd></div>
                {bank.address && <div><dt>العنوان</dt><dd>{bank.address}</dd></div>}
              </dl>
              {editingLocation ? <form onSubmit={saveLocation}>
                <Notice type="error">{locationError}</Notice>
                <fieldset disabled={saving}>
                  <BankLocationFields values={locationValues} errors={errors} onChange={(key, value) => {
                    setLocation({ ...locationValues, [key]: value, ...(key === "city" && { area: "" }) });
                    setErrors({});
                  }} />
                  <div className="org-form-actions">
                    <button className="btn btn-primary">حفظ الموقع</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={closeLocation}>إلغاء</button>
                  </div>
                </fieldset>
              </form> : <button type="button" className="btn btn-outline-primary" onClick={() => {
                setErrors({});
                setLocationError("");
                setSearchParams({ edit: "location" }, { replace: true });
              }}>تعديل موقع المؤسسة</button>}
              <div className="org-form-actions">
                {bank.status === "suspended"
                  ? <Link className="btn btn-outline-secondary" to="/admin/suspended">إدارة المؤسسات الموقوفة</Link>
                  : <button type="button" className="btn btn-outline-danger" onClick={() => setConfirm(true)}>إيقاف المؤسسة</button>}
              </div>
            </section>
            <section className="org-card org-pad">
              <h2 className="org-h2">الممثل الرسمي</h2>
              {bank.representative ? <p className="mb-0"><i className="ti ti-user-check" /> {bank.representative.name}</p>
                : <div className="org-warn"><i className="ti ti-alert-triangle" />لم يُعيّن ممثل لهذه المؤسسة.</div>}
            </section>
          </div>}
      {confirm && bank && <BankStatusDialog bank={bank} onCancel={() => setConfirm(false)}
        onDone={() => { setConfirm(false); reload(); }} />}
    </OrgShell>
  );
}
