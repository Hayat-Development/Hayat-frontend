import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSession } from "../../context/SessionContext";
import { ROLES, normalizeRole } from "../../constants/org";
import { clearAuth } from "../../utils/org";
import { logoutUser } from "../../api";
import { ActionDialog } from "./StatusDialog";
import { ErrorScreen } from "./ui";
import { Brand, WorkspaceIdentity, WorkspaceHeader } from "../shared/Workspace";

function NavGroup({ id, title, icon, links, onNavigate }) {
  const active = links.some((link) => link.active);
  const [expanded, setExpanded] = useState(true);

  return <div>
    <button type="button" className={`org-nav-item${active ? " active" : ""}`}
      aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      <i className={`ti ${icon}`} aria-hidden="true" />{title}
      <i className={`ti ti-chevron-${expanded ? "up" : "down"} org-nav-chevron`} aria-hidden="true" />
    </button>
    <div id={id} className="org-nav-submenu" hidden={!expanded}>
      {links.map(({ to, text, icon, active }) => (
        <Link key={to} to={to} className={`org-nav-item${active ? " active" : ""}`}
          aria-current={active ? "page" : undefined} onClick={onNavigate}>
          <i className={`ti ${icon}`} aria-hidden="true" />{text}
        </Link>
      ))}
    </div>
  </div>;
}

export default function OrgShell({ title, heading, description, status, actions, children }) {
  const s = useSession() || {};
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const inRequests = pathname === "/org/requests" || pathname.startsWith("/org/requests/");
  const inVoluntary = pathname === "/org/voluntary-requests" || pathname.startsWith("/org/voluntary-requests/");
  const inDonorHistory = pathname === "/org/donor-history";
  const inDonorSearch = inDonorHistory && new URLSearchParams(search).get("tab") === "search";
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

  const adminLinks = [
    { to: "/admin/banks", icon: "ti-building-hospital", text: "بنوك الدم" },
    { to: "/admin/users", icon: "ti-users", text: "المستخدمون" },
    { to: "/admin/suspended", icon: "ti-ban", text: "الموقوفون" },
    { to: "/settings", icon: "ti-settings", text: "الإعدادات" },
  ];
  const institutionLinks = [
    { to: "/org/notifications", icon: "ti-bell", text: "الإشعارات" },
    { to: "/org/profile", icon: "ti-building-hospital", text: "الملف المؤسسي" },
    { to: "/settings", icon: "ti-settings", text: "الإعدادات" },
  ].map((link) => ({
    ...link,
    active: link.to === pathname || (link.to === "/org/profile" && (pathname === "/org/staff" || pathname.startsWith("/org/staff/"))),
  }));

  const requestLinks = [
    { to: "/org/voluntary-requests", text: "الطلبات الطوعية والفحوص", icon: "ti-heart-handshake", active: inVoluntary },
    { to: "/org/requests", text: "الطلبات", icon: "ti-list", active: inRequests && pathname !== "/org/requests/new" },
    { to: "/org/requests/new", text: "إنشاء طلب دم", icon: "ti-circle-plus", active: pathname === "/org/requests/new" },
    { to: "/org/donor-history?tab=search", text: "البحث عن متبرع", icon: "ti-search", active: inDonorSearch },
    { to: "/org/donor-history", text: "سجل آخر تبرع", icon: "ti-history", active: inDonorHistory && !inDonorSearch },
  ];

  return (
    <div className="org-app">
      <aside className={`org-side${open ? " is-open" : ""}`}>
        <div className="org-side-head">
          <Brand />
          <button type="button" className="org-burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="org-navigation" aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}>
            <i className={`ti ${open ? "ti-x" : "ti-menu-2"}`} />
          </button>
        </div>
        <WorkspaceIdentity />
        <nav id="org-navigation" className="org-nav" aria-label="التنقل الرئيسي">
          {userRole === ROLES.ADMIN
            ? adminLinks.map((link) => <NavLink key={link.to} to={link.to} className="org-nav-item" onClick={() => setOpen(false)}>
                <i className={`ti ${link.icon}`} aria-hidden="true" />{link.text}
              </NavLink>)
            : !suspended && <>
                <NavLink to="/org" end className="org-nav-item" onClick={() => setOpen(false)}>
                  <i className="ti ti-layout-dashboard" aria-hidden="true" />نظرة عامة
                </NavLink>
                <NavGroup id="org-request-links" title="إدارة الطلبات" icon="ti-droplet" links={requestLinks} onNavigate={() => setOpen(false)} />
                <NavGroup id="org-institution-links" title="إدارة المؤسسة" icon="ti-building-hospital" links={institutionLinks} onNavigate={() => setOpen(false)} />
              </>}
        </nav>
        <button type="button" className="org-nav-item org-logout" onClick={() => setConfirmingLogout(true)}><i className="ti ti-logout" /> تسجيل الخروج</button>
      </aside>
      <main className="org-main" id="main-content">
        {suspended
          ? <ErrorScreen kind="org_suspended" reason={s?.bank?.suspension_reason} />
          : <>
              <WorkspaceHeader title={title} actions={actions} heading={heading} description={description} status={status} />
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
