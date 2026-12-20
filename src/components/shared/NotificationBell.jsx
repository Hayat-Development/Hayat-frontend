import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../../api";
import useNotifications from "../../hooks/useNotifications";
import NotificationItem from "./NotificationItem";

export default function NotificationBell({ role }) {
    const navigate = useNavigate();
    const containerRef = useRef(null);
    const buttonRef = useRef(null);
    const [open, setOpen] = useState(false);
    const {
        notifications, loading, error, reload, busy, actionError,
        unreadCount, handleNotification, handleReadAll, clearError,
    } = useNotifications(role, 1, () => setOpen(false));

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
            clearError();
            reload();
        }

        setOpen(!open);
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
                                {notifications.slice(0, 5).map((notification) => (
                                    <NotificationItem
                                        key={notification.id}
                                        notification={notification}
                                        busy={busy}
                                        onOpen={handleNotification}
                                    />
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
