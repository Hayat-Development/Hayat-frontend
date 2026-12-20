
import { apiRequest } from "../api";

export const NOTIFICATIONS_CHANGED_EVENT =
    "hayat:notifications-changed";

export function notifyNotificationsChanged(role) {
    window.dispatchEvent(
        new CustomEvent(NOTIFICATIONS_CHANGED_EVENT, {
            detail: { role },
        })
    );
}

function getBase(role) {
    if (role !== "donor" && role !== "bank") {
        throw new Error("نوع صندوق الإشعارات غير صالح.");
    }

    return `/${role}/notifications`;
}

/* =========================================
   Sprint 5 - Notifications API
========================================= */

// Get notifications
export function listNotifications(
    role,
    filters = {},
    signal
) {
    const params = new URLSearchParams();

    const values = {
        sort: "latest",
        page: 1,
        ...filters,
    };

    Object.entries(values).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            String(value) !== ""
        ) {
            params.set(key, String(value));
        }
    });

    const query = params.toString();
    const base = getBase(role);

    return apiRequest(
        query ? `${base}?${query}` : base,
        { signal }
    );
}

// Mark a notification as read
export function markNotificationAsRead(role, id) {
    return apiRequest(
        `${getBase(role)}/${encodeURIComponent(id)}/read`,
        {
            method: "PATCH",
        }
    );
}

// Mark all notifications as read
export function markAllNotificationsAsRead(role) {
    return apiRequest(
        `${getBase(role)}/read-all`,
        {
            method: "PATCH",
        }
    );
}
