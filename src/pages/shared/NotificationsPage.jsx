import { useState } from "react";
import DonorShell from "../../components/donor/DonorShell";
import OrgShell from "../../components/org/OrgShell";
import NotificationItem from "../../components/shared/NotificationItem";
import useNotifications from "../../hooks/useNotifications";
import { getApiErrorMessages } from "../../api";

export default function NotificationsPage({ role }) {
    const [page, setPage] = useState(1);
    const Shell = role === "donor" ? DonorShell : OrgShell;
    const {
        notifications, meta, loading, error, reload, busy, actionError,
        unreadCount, handleNotification, handleReadAll, clearError,
    } = useNotifications(role, page);
    const total = Number(meta.total ?? 0);
    const lastPage = Number(meta.last_page ?? 1);

    function changePage(nextPage) {
        clearError();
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
                                    <NotificationItem
                                        key={notification.id}
                                        notification={notification}
                                        busy={busy}
                                        onOpen={handleNotification}
                                    />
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
