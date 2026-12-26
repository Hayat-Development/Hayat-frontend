import { Link } from "react-router-dom";
import { useSession } from "../../context/SessionContext";
import { normalizeRole, ROLES, roleHome } from "../../constants/org";
import NotificationBell from "./NotificationBell";

const spaces = {
  [ROLES.ADMIN]: ["مدير النظام", "إدارة المنصة", "ti-shield-check"],
  [ROLES.REP]: ["الممثل الرسمي", "لوحة المؤسسة", "ti-building-hospital"],
  [ROLES.STAFF]: ["موظف بنك الدم", "لوحة المؤسسة", "ti-building-hospital"],
  [ROLES.DONOR]: ["متبرع", "مساحة المتبرع", "ti-heart-handshake"],
};

export function Brand() {
  return <span className="org-brand">
    <img src="/assets/img/hayat-logo-symbol.png" alt="" width="32" height="40" />
    <span>حياة<small>منصة التبرع بالدم</small></span>
  </span>;
}

export function WorkspaceIdentity() {
  const session = useSession();
  const [label, space, icon] = spaces[normalizeRole(session.role)];
  return <div className="hy-tenant">
    <i className={"ti hy-tenant-icon " + icon} aria-hidden="true" />
    <div><b>{session.bank?.name || space}</b><small>{label}</small></div>
  </div>;
}

export function WorkspaceHeader({ title, heading, description, status, actions }) {
  const session = useSession();
  const role = normalizeRole(session.role);
  const [label, space] = spaces[role];
  const donor = role === ROLES.DONOR;
  const initials = session.name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("");
  return <>
    <div className="hy-topbar">
      <nav className="hy-breadcrumb" aria-label="مسار الصفحة">
        <Link to={roleHome(role)}>{space}</Link>
        <i className="ti ti-chevron-left" aria-hidden="true" />
        <b aria-current="page">{title}</b>
      </nav>
      <div className="hy-top-actions">
        {role !== ROLES.ADMIN && <NotificationBell role={donor ? "donor" : "bank"} />}
        <Link className="hy-user" to={donor ? "/donor/profile" : "/settings"} aria-label={donor ? "الملف الشخصي" : "الإعدادات"}>
          <span className="hy-avatar" aria-hidden="true">{initials || <i className="ti ti-user" />}</span>
          <span className="hy-user-copy"><b>{session.name}</b><small>{label}</small></span>
        </Link>
      </div>
    </div>
    <header className="org-head">
      <div>{status}<h1>{heading || title}</h1>{description && <p>{description}</p>}</div>
      {actions && <div className="org-head-actions">{actions}</div>}
    </header>
  </>;
}

export function Metric({ icon, title, value, hint, rose }) {
  return <div className="hy-card hy-metric">
    <div className="hy-metric-top">{title}<i aria-hidden="true" className={"ti hy-metric-icon " + icon + (rose ? " rose" : " mint")} /></div>
    <strong>{value}</strong>
    <div className="hy-metric-bottom">{rose && <span className="hy-dot" />}{hint}</div>
  </div>;
}

export function UnitsProgress({ confirmed = 0, units }) {
  const count = confirmed ?? 0;
  return <div className="hy-units">
    <span>{count} من {units} وحدات</span>
    {units > 0 && <progress value={count} max={units} aria-label="الوحدات المؤكدة" />}
  </div>;
}
