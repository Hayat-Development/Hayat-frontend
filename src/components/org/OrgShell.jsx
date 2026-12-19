import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useSession } from "../../context/SessionContext";
import { ROLES, normalizeRole } from "../../constants/org";
import { clearAuth } from "../../utils/org";
import { logoutUser } from "../../api";
import { ActionDialog } from "./StatusDialog";
import { ErrorScreen } from "./ui";
import NotificationBell from "../shared/NotificationBell";

export default function OrgShell({ title, actions, children }) {
  const s = useSession() || {};
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const userRole = normalizeRole(s?.role);
  const suspended = userRole !== ROLES.ADMIN && s?.bank?.status === "suspended";

  async function logout() {
    try { await logoutUser(); } catch {
      // The browser session can still be cleared if the server is unavailable.
    }
    clearAuth();
    return { message: "تم تسجيل الخروج بنجاح." };
  }

  const links = userRole === ROLES.ADMIN
    ? [
      { to: "/admin/banks", icon: "ti-building-hospital", text: "بنوك الدم" },
      { to: "/admin/users", icon: "ti-users", text: "المستخدمون" },
      { to: "/admin/suspended", icon: "ti-ban", text: "الموقوفون" },
    ]
    : suspended ? [] : [
      { to: "/org", icon: "ti-layout-dashboard", text: "نظرة عامة", end: true },
      { to: "/org/requests", icon: "ti-droplet", text: "إدارة الطلبات", end: true },
      { to: "/org/requests/new", icon: "ti-circle-plus", text: "إنشاء طلب دم" },
      { to: "/org/donor-history", icon: "ti-history", text: "سجل آخر تبرع" },
      { to: "/org/profile", icon: "ti-building-hospital", text: "الملف المؤسسي" },
      ...(userRole === ROLES.REP ? [
        { to: "/org/staff", icon: "ti-users", text: "إدارة الموظفين", end: true },
        { to: "/org/staff/suspended", icon: "ti-ban", text: "الموظفون الموقوفون" },
      ] : []),
    ];

  if (!suspended) links.push({ to: "/settings", icon: "ti-settings", text: "الإعدادات" });

  return (
    <div className="org-app">
      <aside className={`org-side${open ? " is-open" : ""}`}>
        <div className="org-side-head">
          <span className="org-brand"><img src="/assets/img/hayat-logo-symbol.png" alt="" width="26" height="32" />حياة</span>
          <button type="button" className="org-burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="القائمة">
            <i className={`ti ${open ? "ti-x" : "ti-menu-2"}`} />
          </button>
        </div>
        <nav className="org-nav" aria-label="التنقل الرئيسي">
          {links.map((l) => l.soon
            ? <span key={l.text} className="org-nav-item is-soon" aria-disabled="true"><i className={`ti ${l.icon}`} />{l.text}<small>قريبًا</small></span>
            : <NavLink key={l.to} to={l.to} end={l.end} className="org-nav-item" onClick={() => setOpen(false)}><i className={`ti ${l.icon}`} />{l.text}</NavLink>)}
        </nav>
        <button type="button" className="org-nav-item org-logout" onClick={() => setConfirmingLogout(true)}><i className="ti ti-logout" />خروج</button>
      </aside>
      <main className="org-main" id="main-content">
        {suspended
          ? <ErrorScreen kind="org_suspended" reason={s?.bank?.suspension_reason} />
          : <>
            <header className="org-head">
              <h1>{title}</h1>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                {actions}

                {(userRole === ROLES.REP ||
                  userRole === ROLES.STAFF) && (
                    <NotificationBell role="bank" />
                  )}
              </div>
            </header>
            {children}
          </>}
      </main>
      {confirmingLogout && (
        <ActionDialog title="تسجيل الخروج" text="هل تريد تسجيل الخروج من منصة حياة؟"
          confirmText="تأكيد تسجيل الخروج" save={logout}
          onDone={() => navigate("/login", { replace: true })} onCancel={() => setConfirmingLogout(false)} />
      )}
    </div>
  );
}
