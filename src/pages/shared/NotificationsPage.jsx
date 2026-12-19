
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import DonorShell from "../../components/donor/DonorShell";
import OrgShell from "../../components/org/OrgShell";
import useOrgRequest from "../../hooks/useOrgRequest";
import { getApiErrorMessages } from "../../api";
import {
    listNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    NOTIFICATIONS_CHANGED_EVENT,
    notifyNotificationsChanged,
} from "../../services/notificationsApi";

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("ar-PS", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getNotificationIcon(type) {
    switch (type) {
        case "matching_request":
        case "donation_invitation":
            return "ti-droplet";

        case "response_accepted":
            return "ti-circle-check";

        case "response_declined":
        case "response_withdrawn":
        case "request_cancelled":
            return "ti-circle-x";

        case "blood_type_verified":
            return "ti-shield-check";

        case "account_activated":
            return "ti-user-check";

        case "bank_suspended":
            return "ti-ban";

        default:
            return "ti-bell";
    }
}

export default function NotificationsPage({ role }) {
    const navigate = useNavigate();
    const submitting = useRef(false);

    const [page, setPage] = useState(1);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState("");

    const Shell = role === "donor" ? DonorShell : OrgShell;

    const fetchNotifications = useCallback(
        (signal) =>
            listNotifications(
                role,
                {
                    sort: "latest",
                    page,
                },
                signal
            ),
        [role, page]
    );

    const {
        data: response,
        loading,
        error,
        reload,
    } = useOrgRequest(fetchNotifications);

    const notifications = Array.isArray(response?.data)
        ? response.data
        : [];

    const meta = response?.meta || {};

    const unreadCount = Number(meta.unread_count ?? 0);
    const total = Number(meta.total ?? 0);
    const lastPage = Number(meta.last_page ?? 1);
    useEffect(() => {
        function handleNotificationsChanged(event) {
            if (event.detail?.role === role) {
                reload();
            }
        }

        window.addEventListener(
            NOTIFICATIONS_CHANGED_EVENT,
            handleNotificationsChanged
        );

        return () => {
            window.removeEventListener(
                NOTIFICATIONS_CHANGED_EVENT,
                handleNotificationsChanged
            );
        };
    }, [role, reload]);
    async function handleNotification(notification) {
        if (submitting.current) return;

        submitting.current = true;
        setBusy(true);
        setActionError("");

        try {
            if (!notification.read) {
                await markNotificationAsRead(
                    role,
                    notification.id
                );

                notifyNotificationsChanged(role);
            }

            if (notification.request_id != null) {
                const id = encodeURIComponent(
                    notification.request_id
                );

                navigate(
                    role === "donor"
                        ? `/donor/requests/${id}`
                        : `/org/requests/${id}`
                );

                return;
            }

            if (
                role === "donor" &&
                (
                    notification.type === "account_activated" ||
                    notification.type === "blood_type_verified"
                )
            ) {
                navigate("/donor/profile");
            }
        } catch (requestError) {
            setActionError(
                getApiErrorMessages(requestError).join(" ")
            );
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    async function handleReadAll() {
        if (submitting.current) return;

        submitting.current = true;
        setBusy(true);
        setActionError("");

        try {
            await markAllNotificationsAsRead(role);
            notifyNotificationsChanged(role);
        } catch (requestError) {
            setActionError(
                getApiErrorMessages(requestError).join(" ")
            );
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    function changePage(nextPage) {
        setActionError("");
        setPage(nextPage);
    }

    return (
        <Shell title="الإشعارات">
            <div className="hayat-notifications-page" dir="rtl">

                <div className="hayat-notifications-intro">
                    <h2>جميع الإشعارات</h2>

                    <p>
                        تابع آخر المستجدات والتنبيهات المتعلقة
                        بحسابك على منصة حياة.
                    </p>
                </div>

                <div className="hayat-notifications-summary">
                    <div className="hayat-notifications-stat">
                        <i className="ti ti-bell" aria-hidden="true" />

                        <div>
                            <span>إجمالي الإشعارات</span>
                            <strong>{loading || error ? "—" : total}</strong>
                        </div>
                    </div>

                    <div className="hayat-notifications-stat">
                        <i
                            className="ti ti-mail"
                            aria-hidden="true"
                        />

                        <div>
                            <span>غير المقروءة</span>
                            <strong>
                                {loading || error ? "—" : unreadCount}
                            </strong>
                        </div>
                    </div>
                </div>

                <section className="hayat-notifications-panel">
                    <div className="hayat-notifications-toolbar">
                        <h3>سجل الإشعارات</h3>

                        <div className="hayat-notifications-actions">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={reload}
                                disabled={loading || busy}
                            >
                                <i
                                    className="ti ti-refresh"
                                    aria-hidden="true"
                                />
                                تحديث
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={handleReadAll}
                                disabled={
                                    busy ||
                                    loading ||
                                    Boolean(error) ||
                                    unreadCount === 0
                                }
                            >
                                <i
                                    className="ti ti-checks"
                                    aria-hidden="true"
                                />
                                تحديد الكل كمقروء
                            </button>
                        </div>
                    </div>

                    {actionError && (
                        <div
                            className="hayat-notification-error"
                            role="alert"
                        >
                            {actionError}
                        </div>
                    )}

                    {loading && (
                        <div
                            className="hayat-notification-empty"
                            role="status"
                        >
                            جاري تحميل الإشعارات...
                        </div>
                    )}

                    {!loading && error && (
                        <div className="hayat-notification-empty">
                            <i
                                className="ti ti-alert-circle"
                                aria-hidden="true"
                            />

                            <p>
                                {getApiErrorMessages(error).join(" ")}
                            </p>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={reload}
                            >
                                إعادة المحاولة
                            </button>
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        notifications.length === 0 && (
                            <div className="hayat-notification-empty">
                                <i
                                    className="ti ti-bell-off"
                                    aria-hidden="true"
                                />

                                <p>لا توجد إشعارات حاليًا.</p>
                            </div>
                        )}

                    {!loading &&
                        !error &&
                        notifications.length > 0 && (
                            <div className="hayat-notifications-page-list">
                                {notifications.map((notification) => (
                                    <button
                                        key={notification.id}
                                        type="button"
                                        disabled={busy}
                                        className={`hayat-notification-item${!notification.read
                                            ? " is-unread"
                                            : ""
                                            }`}
                                        onClick={() =>
                                            handleNotification(notification)
                                        }
                                    >
                                        <span className="hayat-notification-icon">
                                            <i
                                                className={`ti ${getNotificationIcon(
                                                    notification.type
                                                )}`}
                                                aria-hidden="true"
                                            />
                                        </span>

                                        <span className="hayat-notification-content">
                                            <strong>
                                                {notification.title}
                                            </strong>

                                            <span>{notification.body}</span>

                                            <small>
                                                {formatDate(
                                                    notification.created_at
                                                )}
                                            </small>
                                        </span>

                                        {!notification.read && (
                                            <span
                                                className="hayat-notification-dot"
                                                aria-label="غير مقروء"
                                            />
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}

                    {!loading && !error && lastPage > 1 && (
                        <div className="hayat-notifications-pagination">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={page <= 1 || busy}
                                onClick={() => changePage(page - 1)}
                            >
                                السابق
                            </button>

                            <span>
                                صفحة {page} من {lastPage}
                            </span>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={page >= lastPage || busy}
                                onClick={() => changePage(page + 1)}
                            >
                                التالي
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </Shell>
    );
}
