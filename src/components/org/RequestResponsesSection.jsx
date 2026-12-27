
import { useCallback, useState } from "react";
import { getApiErrorMessages } from "../../api";

import {
    EmptyState,
    Field,
    Notice,
    Pagination,
    TableSkeleton,
    TextInput,
} from "./ui";

import useDebounce from "../../hooks/useDebounce";
import useOrgRequest from "../../hooks/useOrgRequest";

import {
    listRequestResponses,
} from "../../services/requestsApi";
import {
    formatAppointmentDate,
    proposeCampaignAppointment,
} from "../../services/appointmentApi";
import {
    AppointmentProposeModal,
    AppointmentStatusChip,
} from "../shared/AppointmentModals";

function getResponseStatus(response) {
    switch (response.status) {
        case "accepted":
            return response.is_active
                ? {
                    label: "قبول جارٍ",
                    color: "ok",
                }
                : {
                    label: "قبول منتهٍ",
                    color: "wait",
                };

        case "declined":
            return {
                label: "اعتذر عن الطلب",
                color: "stop",
            };

        case "withdrawn":
            return {
                label: "تراجع عن القبول",
                color: "warn",
            };

        default:
            return {
                label: response.status || "—",
                color: "wait",
            };
    }
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("ar-PS");
}

export default function RequestResponsesSection({
    requestId,
    onRefresh,
}) {
    const [searchInput, setSearchInput] = useState("");
    const [status, setStatus] = useState("");
    const [sort, setSort] = useState("latest");
    const [page, setPage] = useState(1);
    const [selectedResponse, setSelectedResponse] = useState(null);
    const [actionError, setActionError] = useState("");

    const debouncedQuery = useDebounce(
        searchInput.trim(),
        300
    );

    const fetchResponses = useCallback(
        (signal) =>
            listRequestResponses(
                requestId,
                {
                    q: debouncedQuery,
                    status,
                    sort,
                    page,
                },
                signal
            ),
        [requestId, debouncedQuery, status, sort, page]
    );

    const {
        data: list,
        loading,
        coldStart,
        error,
        reload,
    } = useOrgRequest(fetchResponses);

    return (
        <section className="org-card org-pad mt-3">
            <div
                className="org-form-actions"
                style={{
                    marginTop: 0,
                    marginBottom: "12px",
                    justifyContent: "space-between",
                }}
            >
                <h2
                    className="org-h2"
                    style={{ margin: 0 }}
                >
                    <i
                        className="ti ti-users"
                        aria-hidden="true"
                    />
                    {" "}
                    استجابات المتبرعين
                </h2>

                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                        reload();
                        onRefresh?.();
                    }}
                    disabled={loading}
                >
                    <i
                        className="ti ti-refresh"
                        aria-hidden="true"
                    />
                    {" "}
                    تحديث الاستجابات
                </button>
            </div>

            <p className="org-sub">
                تابع استجابات المتبرعين وحالة التنسيق
                المرتبطة بطلب الدم الحالي.
            </p>

            <Notice type="error">{actionError}</Notice>

            <div className="org-form-two org-response-fields">
                <Field
                    id="response-search"
                    label="البحث عن متبرع"
                >
                    <TextInput
                        id="response-search"
                        type="search"
                        maxLength={120}
                        placeholder="ابحث عن متبرع..."
                        value={searchInput}
                        onChange={(event) => {
                            setSearchInput(event.target.value);
                            setPage(1);
                        }}
                    />
                </Field>

                <Field
                    id="response-status"
                    label="حالة الاستجابة"
                >
                    <select
                        id="response-status"
                        className="form-select"
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">جميع الاستجابات</option>
                        <option value="accepted">القبول</option>
                        <option value="declined">الاعتذار</option>
                        <option value="withdrawn">التراجع</option>
                    </select>
                </Field>

                <Field
                    id="response-sort"
                    label="ترتيب الاستجابات"
                >
                    <select
                        id="response-sort"
                        className="form-select"
                        value={sort}
                        onChange={(event) => {
                            setSort(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="latest">الأحدث أولًا</option>
                        <option value="oldest">الأقدم أولًا</option>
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

            {error && (
                <>
                    <Notice type="error">
                        {getApiErrorMessages(error).join(" ")}
                    </Notice>

                    {error.status !== 403 &&
                        error.status !== 404 && (
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={reload}
                            >
                                إعادة المحاولة
                            </button>
                        )}
                </>
            )}

            {!loading && !error && list && (
                <>
                    {!list.data?.length ? (
                        <EmptyState
                            title="لا توجد استجابات"
                            text={
                                debouncedQuery || status
                                    ? "لا توجد نتائج مطابقة. جرّب تعديل البحث أو الفلتر."
                                    : "لم يسجل المتبرعون أي استجابات لهذا الطلب حتى الآن."
                            }
                        />
                    ) : (
                        <>
                            <table className="org-table">
                                <thead>
                                    <tr>
                                        <th>اسم المتبرع</th>
                                        <th>حالة الاستجابة</th>
                                        <th>الموعد</th>
                                        <th>تاريخ الاستجابة</th>
                                        <th>تاريخ انتهاء التنسيق</th>
                                        <th>الإجراء</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {list.data.map((response) => {
                                        const state =
                                            getResponseStatus(response);
                                        const appt = response.appointment;
                                        const canSchedule =
                                            response.status === "accepted" &&
                                            response.is_active &&
                                            (response.can_schedule !== false) &&
                                            appt?.status !== "accepted" &&
                                            appt?.status !== "completed" &&
                                            appt?.status !== "cancelled";

                                        return (
                                            <tr key={response.id}>
                                                <td data-label="اسم المتبرع">
                                                    <strong>
                                                        {response.donor?.name || "—"}
                                                    </strong>
                                                </td>

                                                <td data-label="حالة الاستجابة">
                                                    <span
                                                        className={`org-chip org-chip-${state.color}`}
                                                    >
                                                        {state.label}
                                                    </span>
                                                </td>

                                                <td data-label="الموعد">
                                                    {appt && appt.status !== "none" ? (
                                                        <div>
                                                            <AppointmentStatusChip status={appt.status} />
                                                            {appt.scheduled_at && (
                                                                <small className="d-block mt-1">
                                                                    <bdi>{formatAppointmentDate(appt.scheduled_at)}</bdi>
                                                                </small>
                                                            )}
                                                            {appt.requested_at && appt.status === "change_requested" && (
                                                                <small className="d-block text-danger">
                                                                    طلب بديل: <bdi>{formatAppointmentDate(appt.requested_at)}</bdi>
                                                                </small>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span>—</span>
                                                    )}
                                                </td>

                                                <td data-label="تاريخ الاستجابة">
                                                    <bdi>
                                                        {formatDate(
                                                            response.responded_at
                                                        )}
                                                    </bdi>
                                                </td>

                                                <td data-label="تاريخ انتهاء التنسيق">
                                                    <bdi>
                                                        {formatDate(
                                                            response.released_at
                                                        )}
                                                    </bdi>
                                                </td>

                                                <td data-label="الإجراء">
                                                    {canSchedule ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary btn-sm"
                                                            onClick={() => {
                                                                setActionError("");
                                                                setSelectedResponse(response);
                                                            }}
                                                        >
                                                            {appt?.status === "change_requested"
                                                                ? "مراجعة الوقت"
                                                                : appt?.status === "proposed"
                                                                    ? "تعديل الموعد"
                                                                    : "تحديد موعد"}
                                                        </button>
                                                    ) : (
                                                        <span>—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            <Pagination
                                meta={list.meta}
                                onPage={setPage}
                            />
                        </>
                    )}
                </>
            )}

            {selectedResponse && (
                <AppointmentProposeModal
                    title="تحديد موعد حضور المتبرع"
                    donorName={selectedResponse.donor?.name}
                    appointment={selectedResponse.appointment}
                    onSubmit={(scheduledAt) =>
                        proposeCampaignAppointment(requestId, selectedResponse.id, {
                            scheduled_at: scheduledAt,
                            expected_version: selectedResponse.appointment?.appointment_version ?? 0,
                        })
                    }
                    onDone={(updated, conflictErr) => {
                        setSelectedResponse(null);
                        if (conflictErr) {
                            setActionError(getApiErrorMessages(conflictErr).join(" "));
                        }
                        if (updated || conflictErr) {
                            reload();
                            onRefresh?.();
                        }
                    }}
                    onCancel={() => setSelectedResponse(null)}
                />
            )}
        </section>
    );
}
