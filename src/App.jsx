
import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useMatch,
} from "react-router-dom";

import Login from "./pages/org/Login";
import LandingPage, { HowItWorksPage } from "./pages/LandingPage";
import Register from "./pages/org/Register";
import VerifyEmail from "./pages/org/VerifyEmail";
import ForgotPasswordPage from "./pages/org/ForgotPasswordPage";
import ResetPasswordPage from "./pages/org/ResetPasswordPage";
import "./App.css";
import "./styles/org.css";
import "./styles/notifications.css";
import { ErrorScreen } from "./components/org/ui";
import RoleRoute from "./components/org/RoleRoute";
import { ROLES } from "./constants/org";
import FlashMessage from "./components/org/FlashMessage";
import BanksAdminPage from "./pages/org/BanksAdminPage";
import BankFormPage from "./pages/org/BankFormPage";
import BankDetailsPage from "./pages/org/BankDetailsPage";
import SettingsPage from "./pages/org/SettingsPage";
import OrgDashboardPage from "./pages/org/OrgDashboardPage";
import StaffPage from "./pages/org/StaffPage";
import BloodRequestsPage from "./pages/org/BloodRequestsPage";
import BloodRequestCreatePage from "./pages/org/BloodRequestCreatePage";
import BloodRequestDetailsPage from "./pages/org/BloodRequestDetailsPage";
import BloodRequestCandidatesPage from "./pages/org/BloodRequestCandidatesPage";
import DonorHistoryPage from "./pages/org/DonorHistoryPage";
import DonorHistoryDetailsPage from "./pages/org/DonorHistoryDetailsPage";
import SuspendedPage from "./pages/org/SuspendedPage";
import DonorDashboardPage from "./pages/donor/DonorDashboardPage";
import DonorRequestsPage from "./pages/donor/DonorRequestsPage";
import DonorRequestDetailsPage from "./pages/donor/DonorRequestDetailsPage";
import DonorVoluntaryPage from "./pages/donor/DonorVoluntaryPage";
import DonorVoluntaryDetailsPage from "./pages/donor/DonorVoluntaryDetailsPage";
import NotificationsPage from "./pages/shared/NotificationsPage";
import DonorProfilePage from "./pages/donor/DonorProfilePage";
import VoluntaryRequestsPage from "./pages/org/VoluntaryRequestsPage";
import VoluntaryDetailsPage from "./pages/org/VoluntaryDetailsPage";


function PageTitle() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    const titles = {
      "/": "عطاؤك حياة",
      "/how-it-works": "كيف تعمل حياة؟",
      "/login": "تسجيل الدخول",
      "/register": "إنشاء حساب",
      "/verify-email": "تأكيد البريد الإلكتروني",
      "/dashboard": "نظرة عامة",
      "/forgot-password": "استعادة كلمة المرور",
      "/reset-password": "تعيين كلمة مرور جديدة",
      "/admin/users": "إدارة المستخدمين",
      "/admin/suspended": "الموقوفون",
      "/org/staff/suspended": "الموظفون الموقوفون",
      "/admin/banks": "إدارة بنوك الدم",
      "/admin/banks/new": "إضافة بنك دم",
      "/org": "لوحة المؤسسة",
      "/org/profile": "الملف المؤسسي",
      "/org/staff": "إدارة الموظفين",
      "/org/requests": "إدارة الطلبات",
      "/org/requests/new": "إنشاء طلب دم",
      "/org/voluntary-requests": "الطلبات الطوعية والفحوص",
      "/org/donor-history": new URLSearchParams(search).get("tab") === "search" ? "البحث عن متبرع" : "سجل آخر تبرع",
      "/org/notifications": "الإشعارات",
      "/settings": "الإعدادات",
      "/donor/profile": "الملف الشخصي",
      "/donor/requests": "طلبات الدم",
      "/donor/voluntary-requests": "تبرع طوعي / فحص الفصيلة",
      "/donor/notifications": "الإشعارات",
    };

    const dynamicTitle = pathname.startsWith("/admin/banks/")
      ? "تفاصيل المؤسسة"
      : /^\/org\/requests\/[^/]+\/candidates$/.test(pathname)
        ? "المتبرعون المرشحون"
        : /^\/(org|donor)\/voluntary-requests\/[^/]+$/.test(pathname)
          ? "تفاصيل الطلب الطوعي"
          : /^\/(org|donor)\/requests\/[^/]+$/.test(pathname)
            ? "تفاصيل طلب الدم"
            : "الصفحة غير موجودة";

    document.title = `حياة | ${titles[pathname] || dynamicTitle}`;
  }, [pathname, search]);

  return null;
}

// Keep the same form mounted until the destination has checked the session.
function LoginScreen({ target, setTarget }) {
  const { pathname } = useLocation();
  const atLogin = useMatch("/login");
  useEffect(() => {
    if (target && !atLogin && pathname !== target) setTarget(null);
  }, [target, atLogin, pathname, setTarget]);
  return atLogin || pathname === target
    ? <Login onRedirect={setTarget} pending={Boolean(target)} />
    : null;
}

function App() {
  const [loginTarget, setLoginTarget] = useState(null);
  return (
    <BrowserRouter>
      <PageTitle />
      <FlashMessage />
      <LoginScreen target={loginTarget} setTarget={setLoginTarget} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/login" element={null} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/activate" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<RoleRoute loginTarget={loginTarget} setLoginTarget={setLoginTarget} allow={[ROLES.DONOR]} redirectUnauthorizedRole />}>
          <Route path="/dashboard" element={<DonorDashboardPage />} />
          <Route path="/donor/profile" element={<DonorProfilePage />} />
          <Route path="/donor/requests" element={<DonorRequestsPage />} />
          <Route path="/donor/requests/:id" element={<DonorRequestDetailsPage />} />
          <Route path="/donor/voluntary-requests" element={<DonorVoluntaryPage />} />
          <Route path="/donor/voluntary-requests/:id" element={<DonorVoluntaryDetailsPage />} />
          <Route path="/donor/notifications" element={<NotificationsPage role="donor" />} />
          <Route path="/donor/eligibility" element={<Navigate to="/donor/profile" replace />} />
        </Route>
        <Route element={<RoleRoute loginTarget={loginTarget} setLoginTarget={setLoginTarget} allow={[ROLES.ADMIN]} />}>
          <Route path="/admin/banks" element={<BanksAdminPage />} />
          <Route path="/admin/banks/new" element={<BankFormPage />} />
          <Route path="/admin/banks/:bankId" element={<BankDetailsPage />} />
          <Route path="/admin/users" element={<StaffPage key="users" administration />} />
          <Route path="/admin/suspended" element={<SuspendedPage administration />} />
          <Route path="/admin/trash" element={<Navigate to="/admin/suspended" replace />} />
          <Route path="/admin/dashboard" element={<Navigate to="/admin/banks" replace />} />
          <Route path="/admin/blood-banks" element={<Navigate to="/admin/banks" replace />} />
          <Route path="/admin/blood-banks/create" element={<Navigate to="/admin/banks/new" replace />} />
        </Route>
        <Route element={<RoleRoute loginTarget={loginTarget} setLoginTarget={setLoginTarget} allow={[ROLES.REP, ROLES.STAFF]} />}>
          <Route path="/org" element={<OrgDashboardPage />} />
          <Route path="/org/profile" element={<OrgDashboardPage profile />} />
          <Route path="/org/requests" element={<BloodRequestsPage />} />
          <Route path="/org/requests/new" element={<BloodRequestCreatePage />} />
          <Route path="/org/requests/:id" element={<BloodRequestDetailsPage />} />
          <Route path="/org/requests/:id/candidates" element={<BloodRequestCandidatesPage />} />
          <Route path="/org/voluntary-requests" element={<VoluntaryRequestsPage />} />
          <Route path="/org/voluntary-requests/:id" element={<VoluntaryDetailsPage />} />
          <Route path="/org/donor-history" element={<DonorHistoryPage />} />
          <Route path="/org/donor-history/:id" element={<DonorHistoryDetailsPage />} />
          <Route path="/org/notifications" element={<NotificationsPage role="bank" />} />
          <Route path="/institution/dashboard" element={<Navigate to="/org" replace />} />
          <Route path="/institution/profile" element={<Navigate to="/org/profile" replace />} />
        </Route>
        <Route element={<RoleRoute loginTarget={loginTarget} setLoginTarget={setLoginTarget} allow={[ROLES.ADMIN, ROLES.REP, ROLES.STAFF]} />}>
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route element={<RoleRoute loginTarget={loginTarget} setLoginTarget={setLoginTarget} allow={[ROLES.REP]} />}>
          <Route path="/org/staff" element={<StaffPage key="staff" />} />
          <Route path="/org/staff/suspended" element={<SuspendedPage />} />
          <Route path="/institution/employees" element={<Navigate to="/org/staff" replace />} />
        </Route>
        <Route path="*" element={<ErrorScreen full kind="not_found" backTo="/" backText="العودة للرئيسية" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
