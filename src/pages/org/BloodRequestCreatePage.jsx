import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { Field, Notice, TextInput } from "../../components/org/ui";
import { BLOOD_TYPES, REQUEST_PRIORITIES } from "../../constants/org";
import { useSession } from "../../context/SessionContext";
import { showFlashMessage } from "../../flashMessage";
import { createBloodRequest, validateBloodRequestForm } from "../../services/requestsApi";
import { mapFieldErrors } from "../../utils/org";

const FIELD_ORDER = ["blood_type", "units", "priority", "notes"];

function focusFirstError(fieldErrors) {
  const firstKey = FIELD_ORDER.find((key) => fieldErrors[key]);
  if (!firstKey) return;
  document.getElementById(`create-req-${firstKey}`)?.focus();
}

export default function BloodRequestCreatePage() {
  const navigate = useNavigate();
  const session = useSession() || {};
  const bank = session.bank;
  const [draft, setDraft] = useState({
    blood_type: "",
    units: "1",
    priority: "high",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  const missingLocation = bank && (!bank.city || !bank.area);

  function updateField(name, value) {
    setDraft((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setBanner("");
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;

    const check = validateBloodRequestForm(draft);
    if (!check.valid) {
      setErrors(check.errors);
      setBanner(check.banner);
      focusFirstError(check.errors);
      return;
    }

    submitting.current = true;
    setSaving(true);
    setErrors({});
    setBanner("");
    try {
      const result = await createBloodRequest({
        blood_type: draft.blood_type,
        units: Number(draft.units),
        priority: draft.priority,
        notes: draft.notes.trim() || null,
      });
      showFlashMessage("تم نشر طلب الدم.");
      navigate(`/org/requests/${result.data.id}`, { replace: true });
    } catch (error) {
      const fieldErrors = mapFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length) {
        focusFirstError(fieldErrors);
      }
      setBanner(getApiErrorMessages(error).join(" "));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <OrgShell
      title="إنشاء طلب دم"
      actions={
        <Link to="/org/requests" className="btn btn-outline-secondary">
          <i className="ti ti-arrow-right" />العودة للطلبات
        </Link>
      }
    >
      <section className="org-card org-pad">
        <h2 className="org-h2">نداء جديد من مؤسستك</h2>
        <p className="org-sub">
          <strong>المؤسسة:</strong> {bank?.name || "—"}
          {bank?.city ? ` · ${bank.city}` : ""}
          {bank?.area ? `، ${bank.area}` : ""}
        </p>

        {missingLocation && (
          <Notice type="error">
            بيانات الموقع لهذه المؤسسة غير مكتملة (المدينة أو المنطقة). يحتاج مدير النظام إلى تحديد المدينة والمنطقة قبل نشر الطلب.
          </Notice>
        )}

        <Notice type="error">{banner}</Notice>

        <form onSubmit={submit} noValidate>
          <fieldset disabled={saving}>
            <div className="org-form-two">
              <Field id="create-req-blood_type" label="فصيلة الدم" required error={errors.blood_type}>
                <select
                  id="create-req-blood_type"
                  className={`form-select${errors.blood_type ? " is-invalid" : ""}`}
                  required
                  value={draft.blood_type}
                  onChange={(e) => updateField("blood_type", e.target.value)}
                >
                  <option value="">اختر الفصيلة</option>
                  {BLOOD_TYPES.map((type) => (
                    <option key={type} value={type} dir="ltr">{type}</option>
                  ))}
                </select>
              </Field>

              <Field
                id="create-req-units"
                label="الوحدات المطلوبة"
                required
                error={errors.units}
                hint="عدد صحيح من 1 إلى 100"
              >
                <TextInput
                  id="create-req-units"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  required
                  error={errors.units}
                  value={draft.units}
                  onChange={(e) => updateField("units", e.target.value)}
                />
              </Field>
            </div>

            <Field id="create-req-priority" label="الأولوية" required error={errors.priority}>
              <select
                id="create-req-priority"
                className={`form-select${errors.priority ? " is-invalid" : ""}`}
                required
                value={draft.priority}
                onChange={(e) => updateField("priority", e.target.value)}
              >
                {Object.entries(REQUEST_PRIORITIES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>

            <Field
              id="create-req-notes"
              label="تعليمات الحضور (اختياري)"
              error={errors.notes}
              hint={`${draft.notes.length}/400 · تظهر للمتبرع في تفاصيل الطلب، اكتب تعليمات الوصول دون أسماء مرضى أو بياناتهم.`}
            >
              <textarea
                id="create-req-notes"
                className={`form-control${errors.notes ? " is-invalid" : ""}`}
                rows={3}
                maxLength={400}
                placeholder="مثال: الحضور إلى بنك الدم في الطابق الأرضي، من المدخل الشرقي."
                value={draft.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </Field>
          </fieldset>

          <p className="org-sub">
            سيُحفظ الطلب ويظهر ضمن طلبات المؤسسة. لا تُرسل إشعارات للمتبرعين في هذه المرحلة.
          </p>

          <div className="org-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "جاري النشر…" : "نشر الطلب"}
            </button>
            <Link
              to="/org/requests"
              className="btn btn-outline-secondary"
              aria-disabled={saving}
              onClick={(e) => { if (saving) e.preventDefault(); }}
            >
              العودة للطلبات
            </Link>
          </div>
        </form>
      </section>
    </OrgShell>
  );
}
