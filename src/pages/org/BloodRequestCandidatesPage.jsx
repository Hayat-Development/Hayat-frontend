
import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import OrgShell from "../../components/org/OrgShell";
import { ActionDialog } from "../../components/org/StatusDialog";
import { RequestNotFoundScreen } from "../../components/org/RequestModals";

import {
  EmptyState,
  ErrorScreen,
  Field,
  Notice,
  Pagination,
  TableSkeleton,
  TextInput,
} from "../../components/org/ui";

import {
  BLOOD_TYPES,
  canonicalCode,
} from "../../constants/org";

import useDebounce from "../../hooks/useDebounce";
import useOrgRequest from "../../hooks/useOrgRequest";

import {
  listRequestCandidates,
  inviteDonor,
} from "../../services/requestsApi";

import { classifyError } from "../../utils/org";

export default function BloodRequestCandidatesPage() {
  const { id } = useParams();

  const [searchInput, setSearchInput] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [page, setPage] = useState(1);

  const [selectedDonor, setSelectedDonor] = useState(null);
  const [invitationError, setInvitationError] = useState("");

  const debouncedQuery = useDebounce(
    searchInput.trim(),
    300
  );

  const fetchCandidates = useCallback(
    (signal) =>
      listRequestCandidates(
        id,
        {
          q: debouncedQuery,
          blood_type: bloodType,
          page,
        },
        signal
      ),
    [id, debouncedQuery, bloodType, page]
  );

  const {
    data: list,
    loading,
    coldStart,
    error,
    reload,
  } = useOrgRequest(fetchCandidates);

  const errorKind = error && classifyError(error);

  const isClosed =
    error?.status === 409 &&
    canonicalCode(error.data?.code) === "REQUEST_CLOSED";

  async function sendInvitation() {
    setInvitationError("");

    try {
      return await inviteDonor(id, selectedDonor.id);
    } catch (requestError) {
      if (
        requestError.status === 409 ||
        requestError.status === 403 ||
        requestError.status === 404
      ) {
        setInvitationError(
          getApiErrorMessages(requestError).join(" ")
        );

        setSelectedDonor(null);
        reload();
      }

      throw requestError;
    }
  }

  function handleInvitationSuccess() {
    setSelectedDonor(null);
    setInvitationError("");
    reload();
  }

  return (
    <OrgShell
      title="المتبرعون المرشحون"
      actions={
        <Link
          to={`/org/requests/${id}`}
          className="btn btn-outline-secondary"
        >
          <i className="ti ti-arrow-right" />
          العودة للطلب
        </Link>
      }
    >
      {invitationError && (
        <Notice type="error">
          {invitationError}
        </Notice>
      )}

      {error && errorKind === "not_found" && (
        <RequestNotFoundScreen />
      )}

      {error && isClosed && (
        <div className="org-card org-pad">
          <Notice type="error">
            {getApiErrorMessages(error).join(" ")}
          </Notice>

          <Link
            to={`/org/requests/${id}`}
            className="btn btn-primary"
          >
            العودة لتفاصيل الطلب
          </Link>
        </div>
      )}

      {error &&
        errorKind !== "not_found" &&
        !isClosed && (
          <ErrorScreen
            kind={errorKind}
            detail={getApiErrorMessages(error).join(" ")}
            backTo={`/org/requests/${id}`}
            backText="العودة للطلب"
            onRetry={
              errorKind === "forbidden"
                ? undefined
                : reload
            }
          />
        )}

      {!error && (
        <section className="org-card org-pad">
          <div
            className="org-notice org-notice-success"
            role="note"
            style={{ marginBottom: "14px" }}
          >
            <i
              className="ti ti-info-circle"
              aria-hidden="true"
            />

            <span>
              تظهر الحسابات المناسبة للترشيح الأولي
              حسب توافق الفصائل والأهلية. يمكنك إرسال
              دعوات التبرع للمرشحين المؤهلين، ويبقى
              الفحص الطبي النهائي مسؤولية المؤسسة.
            </span>
          </div>

          <div className="org-form-two">
            <Field
              id="candidate-search"
              label="بحث عن مرشح"
            >
              <TextInput
                id="candidate-search"
                type="search"
                maxLength={120}
                placeholder="الاسم أو الهاتف أو البريد"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
              />
            </Field>

            <Field
              id="candidate-type"
              label="فلتر الفصيلة (ضمن المرشحين)"
            >
              <select
                id="candidate-type"
                className="form-select"
                value={bloodType}
                onChange={(e) => {
                  setBloodType(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  كل الفصائل المتوافقة
                </option>

                {BLOOD_TYPES.map((type) => (
                  <option
                    key={type}
                    value={type}
                    dir="ltr"
                  >
                    {type}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {loading && (
            <div>
              {coldStart && (
                <p className="org-sub" role="status">
                  نجهّز الخادم…
                </p>
              )}

              <TableSkeleton rows={5} />
            </div>
          )}

          {list && (
            <>
              {!list.data?.length ? (
                <EmptyState
                  title="لا يوجد مرشحون مناسبون الآن"
                  text={
                    debouncedQuery || bloodType
                      ? "جرّب تعديل نص البحث أو فلتر الفصيلة."
                      : "لا توجد حسابات متبرعين مستوفية لشروط الترشيح الأولي حاليًا."
                  }
                />
              ) : (
                <>
                  <table className="org-table">
                    <thead>
                      <tr>
                        <th>الاسم</th>
                        <th>الجوال</th>
                        <th>الفصيلة المعتمدة</th>
                        <th>المدينة / المنطقة</th>
                        <th>التوفر</th>
                        <th>الإجراءات</th>
                      </tr>
                    </thead>

                    <tbody>
                      {list.data.map((donor) => (
                        <tr key={donor.id}>
                          <td data-label="الاسم">
                            <strong>{donor.name}</strong>
                          </td>

                          <td data-label="الجوال">
                            <bdi dir="ltr">
                              {donor.phone || "—"}
                            </bdi>
                          </td>

                          <td data-label="الفصيلة المعتمدة">
                            <bdi>{donor.blood_type}</bdi>
                          </td>

                          <td data-label="المدينة / المنطقة">
                            {donor.city || "—"}

                            {donor.area
                              ? `، ${donor.area}`
                              : ""}
                          </td>

                          <td data-label="التوفر">
                            <span
                              className={`org-chip org-chip-${
                                donor.coordination_status ===
                                "available"
                                  ? "ok"
                                  : "wait"
                              }`}
                            >
                              <i
                                className="ti ti-circle-check"
                                aria-hidden="true"
                              />

                              {donor.coordination_status ===
                              "available"
                                ? "متاح للتنسيق"
                                : donor.coordination_status ||
                                  "—"}
                            </span>
                          </td>

                          <td data-label="الإجراءات">
                            {donor.can_invite === true ? (
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={Boolean(selectedDonor)}
                                onClick={() => {
                                  setInvitationError("");
                                  setSelectedDonor(donor);
                                }}
                              >
                                <i
                                  className="ti ti-send"
                                  aria-hidden="true"
                                />

                                إرسال دعوة
                              </button>
                            ) : (
                              <span className="org-sub">
                                الدعوة غير متاحة
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <Pagination
                    meta={list.meta}
                    onPage={(nextPage) => setPage(nextPage)}
                  />
                </>
              )}
            </>
          )}
        </section>
      )}

      {selectedDonor && (
        <ActionDialog
          title="إرسال دعوة للتبرع"
          text={`هل تريد إرسال دعوة إلى المتبرع ${selectedDonor.name} للمشاركة في طلب الدم الحالي؟`}
          confirmText="تأكيد إرسال الدعوة"
          success="تم إرسال دعوة التبرع بنجاح."
          save={sendInvitation}
          onDone={handleInvitationSuccess}
          onCancel={() => setSelectedDonor(null)}
        />
      )}
    </OrgShell>
  );
}
