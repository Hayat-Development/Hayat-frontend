
import { useCallback, useState } from "react";

import {
  getDonorActiveCommitment,
  getDonorProfile,
  listDonorRequests,
  getApiErrorMessages,
} from "../../api";
import { getActiveDonorVoluntaryRequest } from "../../services/voluntaryApi";

import useOrgRequest from "../../hooks/useOrgRequest";
import useDebounce from "../../hooks/useDebounce";

import DonorActiveCommitment from "./DonorActiveCommitment";
import DonorMatchedRequests from "./DonorMatchedRequests";

/* =========================================
   Sprint 5 - Donor Requests Section
========================================= */

function getMatchingBlockers(profile) {
  if (!profile) return [];

  const reasons = [];
  if (!profile.city) reasons.push("حدّد مدينتك في الملف الشخصي.");
  if (profile.blood_type_source !== "institution") reasons.push("اعتماد فصيلة الدم من المؤسسة مطلوب.");
  if (profile.donation_history_status === "unverified") {
    reasons.push("سجل آخر تبرع بانتظار تأكيد المؤسسة، حتى لو فحصت فصيلتك. تواصل مع المؤسسة لتسجيل تاريخ آخر تبرع أو تأكيد أنك لم تتبرع سابقًا.");
  }
  if (profile.waiting?.is_blocked) {
    reasons.push("أنت ضمن فترة الانتظار حتى " + profile.waiting.next_allowed_date + ".");
  }
  if (!profile.is_available) reasons.push("فعّل حالة التوفر من تفضيلات الملف الشخصي.");
  if (!profile.visible_to_banks) reasons.push("فعّل ظهور حسابك لبنوك الدم من تفضيلات الملف الشخصي.");
  return reasons;
}

function MatchedRequestsSection({ preview }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(query, 350);

  const loadRequests = useCallback(
    (signal) =>
      listDonorRequests(
        {
          q: debouncedQuery.trim(),
          sort,
          page,
        },
        signal
      ),
    [debouncedQuery, sort, page]
  );

  const requests = useOrgRequest(loadRequests);
  const needsProfile = !requests.loading && !requests.error && requests.data?.data?.length === 0;
  const loadProfile = useCallback((signal) => needsProfile
    ? getDonorProfile(signal)
    : Promise.resolve(null), [needsProfile]);
  const profile = useOrgRequest(loadProfile);

  function handleQueryChange(value) {
    setQuery(value);
    setPage(1);
  }

  function handleSortChange(value) {
    setSort(value);
    setPage(1);
  }

  return (
    <DonorMatchedRequests
      preview={preview}
      emptyReasons={getMatchingBlockers(profile.data?.data)}
      requests={requests.data?.data ?? []}
      loading={
        requests.loading ||
        query !== debouncedQuery
      }
      error={requests.error}
      onRetry={requests.reload}
      query={query}
      onQueryChange={handleQueryChange}
      sort={sort}
      onSortChange={handleSortChange}
      page={requests.data?.meta?.page ?? page}
      lastPage={requests.data?.meta?.last_page ?? 1}
      onPageChange={setPage}
    />
  );
}

export default function DonorRequestsSection({ preview = false }) {
  const commitment = useOrgRequest(
    getDonorActiveCommitment
  );
  const voluntary = useOrgRequest(
    getActiveDonorVoluntaryRequest
  );

  if (commitment.loading || voluntary.loading) {
    return (
      <section className="donor-panel">
        <div className="donor-panel-header">
          <h2>طلبات التبرع بالدم</h2>
        </div>

        <div
          className="donor-panel-body"
          role="status"
          aria-label="جارٍ التحقق من التنسيق الجاري"
        >
          <div
            className="donor-skeleton"
            style={{ height: 140 }}
          />

          <p className="donor-field-hint">
            {commitment.coldStart
              ? "قد يستغرق الاتصال بالخادم بعض الوقت..."
              : "جارٍ تحميل بيانات التنسيق..."}
          </p>
        </div>
      </section>
    );
  }

  const loadError = commitment.error || voluntary.error;

  if (loadError) {
    return (
      <section className="donor-panel">
        <div className="donor-panel-header">
          <h2>طلبات التبرع بالدم</h2>
        </div>

        <div className="donor-panel-body">
          <div
            className="donor-alert donor-alert-error"
            role="alert"
          >
            <i className="ti ti-alert-circle" />

            <div>
              <strong>
                تعذر التحقق من التنسيق الجاري
              </strong>

              {getApiErrorMessages(loadError).map(
                (message, index) => (
                  <p key={index}>{message}</p>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            className="donor-btn donor-btn-secondary"
            onClick={() => {
              commitment.reload();
              voluntary.reload();
            }}
          >
            <i className="ti ti-refresh" />
            إعادة المحاولة
          </button>
        </div>
      </section>
    );
  }

  const activeCommitment = commitment.data?.data;
  const activeVoluntary = voluntary.data?.data;

  if (activeCommitment) {
    return (
      <DonorActiveCommitment
        commitment={activeCommitment}
      />
    );
  }

  if (activeVoluntary) {
    return (
      <DonorActiveCommitment
        voluntary={activeVoluntary}
      />
    );
  }

  return <MatchedRequestsSection preview={preview} />;
}
