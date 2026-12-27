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
        case "voluntary_request_created":
            return "ti-droplet";

        case "response_accepted":
        case "voluntary_request_accepted":
        case "voluntary_request_completed":
        case "appointment_accepted":
            return "ti-circle-check";

        case "appointment_proposed":
        case "appointment_change_requested":
            return "ti-calendar-event";

        case "response_declined":
        case "response_withdrawn":
        case "request_cancelled":
        case "voluntary_request_declined":
        case "voluntary_request_cancelled":
        case "appointment_cancelled":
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

export default function NotificationItem({ notification, busy, onOpen }) {
    return (
        <button
            type="button"
            disabled={busy}
            className={notification.read ? "hayat-notification-item" : "hayat-notification-item is-unread"}
            onClick={() => onOpen(notification)}
        >
            <span className="hayat-notification-icon">
                <i className={`ti ${getNotificationIcon(notification.type)}`} aria-hidden="true" />
            </span>
            <span className="hayat-notification-content">
                <strong>{notification.title}</strong>
                <span dir="auto">{notification.body}</span>
                <small><time dateTime={notification.created_at}>{formatDate(notification.created_at)}</time></small>
            </span>
            {!notification.read && <span className="hayat-notification-dot" aria-label="غير مقروء" />}
        </button>
    );
}
