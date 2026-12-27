import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessages } from "../api";
import useOrgRequest from "./useOrgRequest";
import {
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  NOTIFICATIONS_CHANGED_EVENT,
  notifyNotificationsChanged,
} from "../services/notificationsApi";

export default function useNotifications(role, page = 1, onOpen) {
  const navigate = useNavigate();
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const fetchNotifications = useCallback(
    (signal) => listNotifications(role, { sort: "latest", page }, signal),
    [role, page]
  );
  const { data, loading, error, reload } = useOrgRequest(fetchNotifications);

  useEffect(() => {
    function refresh(event) {
      if (event.detail?.role === role) reload();
    }
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
  }, [role, reload]);

  async function markRead(notification) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setActionError("");
    try {
      if (!notification?.read) {
        if (notification) await markNotificationAsRead(role, notification.id);
        else await markAllNotificationsAsRead(role);
        notifyNotificationsChanged(role);
      }
      if (notification) {
        const prefix = role === "donor" ? "/donor" : "/org";
        const voluntaryId =
          notification.voluntary_request_id ??
          notification.data?.voluntary_request_id;
        const requestId =
          notification.request_id ??
          notification.data?.request_id;
        const target = voluntaryId != null
          ? prefix + "/voluntary-requests/" + encodeURIComponent(voluntaryId)
          : requestId != null
            ? prefix + "/requests/" + encodeURIComponent(requestId)
            : prefix + "/profile";
        onOpen?.();
        navigate(target);
      }
    } catch (requestError) {
      setActionError(getApiErrorMessages(requestError).join(" "));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return {
    loading, error, reload, busy, actionError,
    notifications: data?.data ?? [],
    meta: data?.meta ?? {},
    unreadCount: Number(data?.meta?.unread_count ?? 0),
    handleNotification: markRead,
    handleReadAll: () => markRead(),
    clearError: () => setActionError(""),
  };
}
