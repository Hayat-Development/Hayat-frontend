
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import useOrgRequest from "../../hooks/useOrgRequest";
import {
    listNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    NOTIFICATIONS_CHANGED_EVENT,
    notifyNotificationsChanged,
} from "../../services/notificationsApi";

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("ar-PS", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

export default function NotificationBell({ role }) {
    const navigate = useNavigate();
    const containerRef = useRef(null);
    const buttonRef = useRef(null);
    const submitting = useRef(false);

    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState("");

    const fetchNotifications = useCallback(
        (signal) =>
            listNotifications(
                role,
                {
                    sort: "latest",
                    page: 1,
                },
                signal
            ),
        [role]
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

    const unreadCount = Number(
        response?.meta?.unread_count ?? 0
    );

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

    useEffect(() => {
        if (!open) return;

        function handleOutsideClick(event) {
            if (!containerRef.current?.contains(event.target)) {
                setOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [open]);

    function toggleNotifications() {
        if (!open) {
            setActionError("");
            reload();
        }

        setOpen(!open);
    }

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
                const requestId = encodeURIComponent(
                    notification.request_id
                );

                const path =
                    role === "donor"
                        ? `/donor/requests/${requestId}`
                        : `/org/requests/${requestId}`;

                setOpen(false);
                navigate(path);
                return;
            }

            if (
                role === "donor" &&
                (
                    notification.type === "account_activated" ||
                    notification.type === "blood_type_verified"
                )
            ) {
                setOpen(false);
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

    return (
        <div
            className="hayat-notifications"
            ref={containerRef}
            dir="rtl"
        >
            <button
                ref={buttonRef}
                type="button"
                className="hayat-notification-bell"
                onClick={toggleNotifications}
                aria-label={`الإشعارات، ${unreadCount} غير مقروءة`}
                aria-expanded={open}
            >
                <i
                    className="ti ti-bell"
                    aria-hidden="true"
                />

                {unreadCount > 0 && (
                    <span className="hayat-notification-count">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <section
                    className="hayat-notification-dropdown"
                    aria-label="قائمة الإشعارات"
                >
                    <header className="hayat-notification-header">
                        <h2>الإشعارات</h2>

                        <button
                            type="button"
                            className="hayat-notification-read-all"
                            onClick={handleReadAll}
                            disabled={
                                busy ||
                                loading ||
                                unreadCount === 0
                            }
                        >
                            تحديد الكل كمقروء
                        </button>
                    </header>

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
                            <div className="hayat-notification-list">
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
                                                className="ti ti-bell"
                                                aria-hidden="true"
                                            />
                                        </span>

                                        <span className="hayat-notification-content">
                                            <strong>
                                                {notification.title}
                                            </strong>

                                            <span>
                                                {notification.body}
                                            </span>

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
                    <footer className="hayat-notification-footer">
                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);

                                navigate(
                                    role === "donor"
                                        ? "/donor/notifications"
                                        : "/org/notifications"
                                );
                            }}
                        >
                            عرض جميع الإشعارات

                            <i
                                className="ti ti-arrow-left"
                                aria-hidden="true"
                            />
                        </button>
                    </footer>
                </section>
            )}
        </div>
    );
}
