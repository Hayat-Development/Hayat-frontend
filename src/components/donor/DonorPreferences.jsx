import { useState } from "react";
import { getDonorProfile, saveDonorPreferences } from "../../api";
import { mapFieldErrors } from "../../utils/org";
import { showFlashMessage } from "../../flashMessage";

const preferences = [
  { key: "is_available", label: "التوفر للتبرع", description: "السماح بالتنسيق معك عند استيفاء شروط التبرع." },
  { key: "visible_to_banks", label: "الظهور لبنوك الدم", description: "السماح لبنوك الدم في مدينتك بالعثور على حسابك." },
  { key: "notify_enabled", label: "الإشعارات", description: "استقبال إشعارات منصة حياة." },
];

export default function DonorPreferences({ profile, disabled, setSaving, onProfileUpdate, onAuthError }) {
  const [draft, setDraft] = useState({});
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const changes = Object.fromEntries(Object.entries(draft).filter(([key, value]) => value !== profile[key]));
  const dirty = Object.keys(changes).length > 0;

  async function submit(event) {
    event.preventDefault();
    if (disabled || !dirty) return;
    setSaving(true);
    setErrors({});
    setNotice("");
    try {
      const { data, message } = await saveDonorPreferences({ profile_version: profile.profile_version, ...changes });
      onProfileUpdate(data);
      setDraft({});
      showFlashMessage(message || "تم حفظ تفضيلات التبرع.");
    } catch (error) {
      if ([401, 403].includes(error.status)) {
        onAuthError(error);
      } else if (error.status === 409) {
        try {
          const latest = await getDonorProfile();
          onProfileUpdate(latest.data);
          setNotice("تغيّرت بيانات حسابك. راجع اختياراتك واحفظ مجددًا.");
        } catch (refreshError) {
          if ([401, 403].includes(refreshError.status)) onAuthError(refreshError);
          else setNotice("تعذّر تحميل أحدث التفضيلات. حاول مرة أخرى.");
        }
      } else {
        const fields = mapFieldErrors(error);
        setErrors(fields);
        if (!Object.keys(fields).length) setNotice(error.message || "تعذّر حفظ التفضيلات.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="donor-panel">
      <div className="donor-panel-header"><h2>تفضيلات التبرع</h2></div>
      <div className="donor-panel-body">
        {notice && <p className="donor-alert donor-alert-warning" role="alert">{notice}</p>}
        <form onSubmit={submit}>
          {preferences.map(({ key, label, description }) => (
            <div key={key} className="donor-preference">
              <div>
                <h3><label htmlFor={key}>{label}</label></h3>
                <p id={`${key}-description`}>{description}</p>
                {errors[key] && <div role="alert" id={`${key}-error`} className="donor-field-error">{errors[key]}</div>}
              </div>
              <input id={key} type="checkbox" role="switch" className="donor-switch"
                checked={draft[key] ?? profile[key]} disabled={disabled} aria-invalid={!!errors[key]}
                aria-describedby={`${key}-description${errors[key] ? ` ${key}-error` : ""}`}
                onChange={(event) => {
                  const { checked } = event.target;
                  setDraft((current) => {
                    const next = { ...current };
                    if (checked === profile[key]) delete next[key];
                    else next[key] = checked;
                    return next;
                  });
                  setErrors({ ...errors, [key]: "" });
                }} />
            </div>
          ))}
          <div className="donor-form-actions">
            <button className="donor-btn donor-btn-primary" disabled={disabled || !dirty}>حفظ التفضيلات</button>
            <button type="button" className="donor-btn donor-btn-secondary" disabled={disabled || !dirty}
              onClick={() => { setDraft({}); setNotice(""); setErrors({}); }}>إلغاء التعديلات</button>
          </div>
        </form>
      </div>
    </section>
  );
}
