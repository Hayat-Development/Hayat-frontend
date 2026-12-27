export const ROLES = {
  ADMIN: "system_admin",
  REP: "rep_bank",
  STAFF: "staff_bank",
  BANK_REP: "bank_rep",
  BANK_STAFF: "bank_staff",
  DONOR: "donor",
};

export function normalizeRole(role) {
  if (role === "bank_rep") return "rep_bank";
  if (role === "bank_staff") return "staff_bank";
  if (role === "admin") return "system_admin";
  return role;
}

export function roleHome(role) {
  const r = normalizeRole(role);
  if (r === ROLES.ADMIN) return "/admin/banks";
  if (r === ROLES.REP || r === ROLES.STAFF) return "/org";
  return "/dashboard";
}

const ALIASES = {
  VALIDATION: ["VALIDATION_FAILED", "FAILED_VALIDATION"],
  EMAIL_TAKEN: ["EMAIL_TAKEN", "TAKEN_EMAIL"],
  PHONE_TAKEN: ["PHONE_TAKEN", "TAKEN_PHONE"],
  ROLE_FORBIDDEN: ["ROLE_FORBIDDEN", "FORBIDDEN_ROLE"],
  ACCOUNT_PENDING: ["PENDING_ACCOUNT", "ACCOUNT_PENDING"],
  ACCOUNT_SUSPENDED: ["SUSPENDED_ACCOUNT", "ACCOUNT_SUSPENDED"],
  ORG_SUSPENDED: ["SUSPENDED_ORG", "ORG_SUSPENDED", "ORGANIZATION_SUSPENDED", "BANK_SUSPENDED"],
  NOT_FOUND: ["NOT_FOUND", "FOUND_NOT", "REQUEST_NOT_FOUND"],
  REQUEST_CLOSED: ["REQUEST_CLOSED", "CLOSED_REQUEST"],
  REQUEST_BLOOD_TYPE_LOCKED: ["REQUEST_BLOOD_TYPE_LOCKED", "LOCKED_TYPE_BLOOD_REQUEST"],
  UNITS_BELOW_CONFIRMED: ["UNITS_BELOW_CONFIRMED", "CONFIRMED_BELOW_UNITS"],
  NO_CHANGES: ["NO_CHANGES", "CHANGES_NO"],
  BANK_PROFILE_INCOMPLETE: ["BANK_PROFILE_INCOMPLETE"],
  STALE_REQUEST: ["STALE_REQUEST", "REQUEST_STALE"],
  ACTIVE_COMMITMENT: ["ACTIVE_COMMITMENT", "COMMITMENT_ACTIVE"],
  DONATION_WAITING_PERIOD: ["DONATION_WAITING_PERIOD", "WAITING_PERIOD"],
  STALE_VOLUNTARY_REQUEST: ["STALE_VOLUNTARY_REQUEST", "VOLUNTARY_REQUEST_STALE"],
  STALE_APPOINTMENT: ["STALE_APPOINTMENT", "APPOINTMENT_STALE"],
  INVALID_CREDENTIALS: ["CREDENTIALS_INVALID", "INVALID_CREDENTIALS"],
  SELF_SUSPEND: ["CANNOT_SUSPEND_SELF", "SELF_SUSPEND_CANNOT", "SUSPEND_SELF_CANNOT"],
  LAST_REP: ["LAST_REP_PROTECTED", "PROTECTED_LAST_REP"],
};
const LOOKUP = Object.fromEntries(
  Object.entries(ALIASES).flatMap(([k, list]) => list.map((c) => [c, k]))
);
export const canonicalCode = (code) => LOOKUP[code] || code || "";

export const MESSAGES = {
  VALIDATION: "أكمل الحقول المطلوبة، مع تحديد كل حقل.",
  EMAIL_TAKEN: "هذا البريد مستخدم، استخدم بيانات أخرى.",
  PHONE_TAKEN: "هذا الهاتف مستخدم، استخدم بيانات أخرى.",
  ROLE_FORBIDDEN: "لا تملك صلاحية تنفيذ هذا الإجراء.",
  ACCOUNT_PENDING: "حسابك بحاجة إلى تفعيل، ننقلك الآن لإكماله.",
  ACCOUNT_SUSPENDED: "حسابك موقوف، تواصل مع الممثل الرسمي.",
  ORG_SUSPENDED: "مؤسستك موقوفة حاليًا، تواصل مع إدارة حياة.",
  NOT_FOUND: "السجل المطلوب غير موجود.",
  SELF_SUSPEND: "لا يمكن إيقاف حسابك أو الممثل الأخير للمؤسسة.",
  LAST_REP: "لا يمكن إيقاف حسابك أو الممثل الأخير للمؤسسة.",
  INVALID_CREDENTIALS: "البريد الالكتروني أو كلمة المرور غير صحيحة.",
  NETWORK: "تعذّر الاتصال. ما أدخلته بقي في النموذج.",
  REQUEST_CLOSED: "تم إغلاق هذا الطلب مسبقًا ولا يمكن تعديله أو إلغاؤه.",
  REQUEST_BLOOD_TYPE_LOCKED: "أغلق الطلب وأنشئ طلبًا جديدًا عند الحاجة إلى تغيير الفصيلة بعد وجود استجابة جارية أو تبرع مؤكد.",
  UNITS_BELOW_CONFIRMED: "لا تُخفّض الوحدات إلى أقل من عدد التبرعات المؤكدة.",
  NO_CHANGES: "لا توجد تغييرات لحفظها. عدّل حقلًا واحدًا على الأقل.",
  BANK_PROFILE_INCOMPLETE: "بيانات المؤسسة ناقصة: يحتاج مدير النظام إلى تحديد المدينة والمنطقة قبل نشر الطلب.",
  STALE_REQUEST: "عدّل شخص آخر هذا الطلب بعد فتحه. تم تحديث البيانات لعرض أحدث حالة.",
  ACTIVE_COMMITMENT: "لديك تنسيق قائم حاليًا. أكمله أو تراجع عنه أولًا.",
  DONATION_WAITING_PERIOD: "لا يمكنك طلب تبرع طوعي خلال فترة الانتظار. يمكنك طلب فحص فصيلة الدم.",
  STALE_VOLUNTARY_REQUEST: "تم تحديث حالة الطلب الطوعي من طرف آخر. تم تحديث البيانات لعرض أحدث حالة.",
  STALE_APPOINTMENT: "تم تحديث حالة الموعد من طرف آخر. تم تحديث البيانات لعرض أحدث حالة.",
};

export const VOLUNTARY_KINDS = {
  donation: "تبرع طوعي",
  blood_type_check: "فحص فصيلة الدم",
};

export function voluntaryKindLabel(request) {
  if (request.wants_to_donate) return "فحص الفصيلة والتبرع";
  return VOLUNTARY_KINDS[request.kind] || request.kind;
}

export const VOLUNTARY_STATUSES = {
  pending: "بانتظار الرد",
  accepted: "مقبول",
  declined: "معتذر عنه",
  cancelled: "ملغى",
  completed: "مكتمل",
};

export const APPOINTMENT_STATUSES = {
  none: "لم يحدد بعد",
  proposed: "بانتظار موافقة المتبرع",
  change_requested: "طلب تغيير الموعد",
  accepted: "موعد مؤكد",
  completed: "مكتمل",
  cancelled: "ملغى",
};

export const BLOOD_TYPES = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export const REQUEST_STATUSES = {
  active: "نشط",
  fulfilled: "مستوفى",
  cancelled: "ملغى",
};

export const REQUEST_PRIORITIES = {
  normal: "اعتيادي",
  high: "عاجل",
  critical: "حرج",
};

export const SUCCESS = {
  bankCreated: "تم إنشاء بنك الدم بنجاح",
  repAdded: "تمت إضافة الممثل الرسمي",
  staffAdded: "تمت إضافة الموظف",
  staffSuspended: "تم إيقاف الموظف",
  staffReactivated: "تمت إعادة تفعيل الموظف",
  linkResent: "تم إرسال رابط التفعيل من جديد",
  bankSuspended: "تم إيقاف المؤسسة",
  bankActivated: "تمت إعادة تفعيل المؤسسة",
};

export const REGIONS = [
  "نابلس", "رام الله والبيرة", "الخليل", "القدس", "بيت لحم", "جنين",
  "طولكرم", "قلقيلية", "سلفيت", "طوباس", "أريحا والأغوار", "غزة",
];
