import { useCallback } from "react";
import { getDonorLocations } from "../../api";
import useOrgRequest from "../../hooks/useOrgRequest";
import { Field, Notice } from "./ui";

export default function BankLocationFields({ values, errors, onChange }) {
  const load = useCallback(() => getDonorLocations(), []);
  const { data, loading, error, reload } = useOrgRequest(load);
  const locations = data?.data ?? [];
  const areas = locations.find((item) => item.city === values.city)?.areas ?? [];

  return <>
    {error && <Notice type="error">تعذّر تحميل المناطق. <button type="button" className="btn btn-outline-secondary" onClick={reload}>إعادة المحاولة</button></Notice>}
    <Field id="bank-city" label="المدينة" required error={errors.city}>
      <select id="bank-city" className="form-select" required value={values.city} disabled={loading || !!error}
        onChange={(event) => onChange("city", event.target.value)}>
        <option value="">اختر المدينة</option>
        {locations.map(({ city }) => <option key={city}>{city}</option>)}
      </select>
    </Field>
    <Field id="bank-area" label="المنطقة" required error={errors.area}>
      <select id="bank-area" className="form-select" required value={values.area} disabled={!areas.length}
        onChange={(event) => onChange("area", event.target.value)}>
        <option value="">اختر المنطقة</option>
        {areas.map((area) => <option key={area}>{area}</option>)}
      </select>
    </Field>
  </>;
}
