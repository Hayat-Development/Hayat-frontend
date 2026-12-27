import { MESSAGES, canonicalCode } from "./constants/org";

export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "/api/v1" : "https://hayat-backend-lh8k.onrender.com/api/v1")
)
    .replace(/^\[|\]$/g, "")
    .trim().replace(/\/$/, "");

const DEFAULT_TIMEOUT_MS = 60000;

function clearExpiredSession() {
    localStorage.removeItem("hayat_token");
    localStorage.removeItem("hayat_user");
    sessionStorage.removeItem("hayat_challenge_id");
    sessionStorage.setItem("hayat_auth_notice", "انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجددًا.");
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.replace("/login");
    }
}

export async function apiRequest(path, options = {}) {
    const token = localStorage.getItem("hayat_token");

    const publicPaths = [
        "/auth/register",
        "/auth/login",
        "/auth/email",
        "/auth/email/verify",
        "/auth/email/resend",
        "/auth/forgot-password",
        "/auth/reset-password",
    ];

    const needsToken = token && !publicPaths.includes(path);
    const timeoutController = new AbortController();
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timer = setTimeout(() => timeoutController.abort(new DOMException("Request timed out", "TimeoutError")), timeoutMs);

    let signal = timeoutController.signal;
    if (options.signal && typeof AbortSignal.any === "function") {
        signal = AbortSignal.any([options.signal, timeoutController.signal]);
    } else if (options.signal) {
        if (options.signal.aborted) timeoutController.abort(options.signal.reason);
        else options.signal.addEventListener("abort", () => timeoutController.abort(options.signal.reason), { once: true });
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            signal,
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                ...(needsToken ? { Authorization: `Bearer ${token}` } : {}),
                ...(options.headers || {}),
            },
        });
    } finally {
        clearTimeout(timer);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401 && needsToken && path !== "/auth/me" && path !== "/auth/logout") {
            clearExpiredSession();
        }
        const error = new Error(data.message || "حدث خطأ أثناء الاتصال بالخادم");
        error.status = response.status;
        error.retryAfter = Number(response.headers.get("Retry-After"));
        error.data = data;
        throw error;
    }

    return data;
}


export async function registerUser(form) {
    const result = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
            name: form.fullName,
            email: form.email,
            phone: form.phone,
            national_id: form.nationalId,
            password: form.password,
            password_confirmation: form.confirmPassword,
            blood_type: form.bloodType || null,
            city: form.city,
            area: form.area,
        }),
    });

    const challengeId = result.data?.challenge_id;

    if (!challengeId) {
        throw new Error("لم يتم استلام رمز جلسة التحقق من الخادم");
    }

    sessionStorage.setItem("hayat_challenge_id", challengeId);

    return result;
}






export function getApiErrorMessages(error) {
    const errors = error.data?.errors;

    if (errors && typeof errors === "object") {
        const list = Object.values(errors).flat().map(String);
        if (list.length) return list;
    }

    if (error.status === 429) {
        return [
            error.retryAfter > 0
                ? `تم تجاوز حد الطلبات. حاول بعد ${error.retryAfter} ثانية.`
                : "تم تجاوز حد الطلبات. حاول مرة أخرى بعد فترة قصيرة.",
        ];
    }

    const code = canonicalCode(error.data?.code);
    if (code && MESSAGES[code]) {
        return [MESSAGES[code]];
    }

    if (error.name === "TimeoutError" || error.message === "Failed to fetch") {
        return ["تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مجددًا."];
    }

    return [error.message || "حدث خطأ غير متوقع"];
}



export async function verifyEmail(code) {
    const challengeId = sessionStorage.getItem("hayat_challenge_id");

    if (!challengeId) {
        throw new Error("جلسة التحقق غير موجودة. يرجى التسجيل مجددًا.");
    }

    return apiRequest("/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({
            challenge_id: challengeId,
            code: code,
        }),
    });
}

export async function resendVerificationCode() {
    const challengeId = sessionStorage.getItem("hayat_challenge_id");

    if (!challengeId) {
        throw new Error("جلسة التحقق غير موجودة. يرجى التسجيل مجددًا.");
    }

    const result = await apiRequest("/auth/email/resend", {
        method: "POST",
        body: JSON.stringify({
            challenge_id: challengeId,
        }),
    });

    if (result.data?.challenge_id) {
        sessionStorage.setItem(
            "hayat_challenge_id",
            result.data.challenge_id
        );
    }

    return result;
}




export async function loginUser(login, password) {
    const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
            login: login.trim(),
            password: password,
            device_name: "web",
        }),
    });

    const token = result.data?.token;
    const user = result.data?.user;

    if (!token || !user) {
        throw new Error("استجابة تسجيل الدخول غير مكتملة.");
    }

    localStorage.setItem("hayat_token", token);
    localStorage.setItem("hayat_user", JSON.stringify(user));

    return result;
}


export async function getCurrentUser({ signal } = {}) {
    const result = await apiRequest("/auth/me", {
        signal,
    });

    return result.data?.user ?? result.data;
}


export async function logoutUser() {
    await apiRequest("/auth/logout", {
        method: "POST",
    });

    localStorage.removeItem("hayat_token");
    localStorage.removeItem("hayat_user");
    sessionStorage.removeItem("hayat_challenge_id");
}



export async function forgotPassword(email) {
    return apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
    });
}

export function readResetLinkParameters() {
    const params = new URLSearchParams(window.location.search);

    return {
        token: params.get("token"),
        email: params.get("email"),
    };
}

export async function resetPassword(password, passwordConfirmation) {
    const { token, email } = readResetLinkParameters();

    return apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
            email,
            token,
            password,
            password_confirmation: passwordConfirmation,
        }),
    });
}

export async function updateVerificationEmail(email) {
    const challengeId = sessionStorage.getItem("hayat_challenge_id");
    if (!challengeId) throw new Error("جلسة التحقق غير موجودة. يرجى تسجيل الدخول مجددًا.");
    const result = await apiRequest("/auth/email", {
        method: "PATCH",
        body: JSON.stringify({ challenge_id: challengeId, email: email.trim() }),
    });
    sessionStorage.setItem("hayat_challenge_id", result.data.challenge_id);
    return result;
}





/* =========================================
         Donor Profile API
========================================= */

// Get donor profile
export const getDonorProfile = (signal) =>
    apiRequest("/donor/profile", signal ? { signal } : undefined);

// Get locations
export const getDonorLocations = (options) =>
    apiRequest("/lookups/locations", options);

// Get blood types
export const getDonorBloodTypes = () =>
    apiRequest("/lookups/blood-types");

// PATCH helper
const donorPatch = (path, payload) =>
    apiRequest(path, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

// Update donor profile
export const saveDonorProfile = (payload) =>
    donorPatch("/donor/profile", payload);

// Update donor preferences
export const saveDonorPreferences = (payload) =>
    donorPatch("/donor/preferences", payload);


/* =========================================
         Donor Email Change API
========================================= */

const donorEmail = (action, method, payload) =>
    apiRequest(`/donor/profile/email/${action}`, {
        method,
        ...(payload === undefined
            ? {}
            : { body: JSON.stringify(payload) }),
    });

// Start email change
export const startDonorEmail = (payload) =>
    donorEmail("change", "POST", payload);

// Verify new email
export const verifyDonorEmail = (code) =>
    donorEmail("verify", "POST", { code });

// Resend verification code
export const resendDonorEmail = () =>
    donorEmail("resend", "POST");

// Cancel email change
export const cancelDonorEmail = () =>
    donorEmail("change", "DELETE");

/* =========================================
         Sprint 5 - Donor Requests API
========================================= */

// Get active donor commitment
export function getDonorActiveCommitment(signal) {
    return apiRequest("/donor/active-commitment", {
        signal,
    });
}

// Get matched blood requests
export function listDonorRequests(filters = {}, signal) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            String(value) !== ""
        ) {
            params.set(key, String(value));
        }
    });

    const query = params.toString();

    return apiRequest(
        query ? `/donor/requests?${query}` : "/donor/requests",
        { signal }
    );
}

// Get blood request details
export function getDonorRequestDetails(id, signal) {
    return apiRequest(
        `/donor/requests/${encodeURIComponent(id)}`,
        { signal }
    );
}

// Accept, decline or withdraw a response
export function respondToDonorRequest(id, status) {
    return apiRequest(
        `/donor/requests/${encodeURIComponent(id)}/response`,
        {
            method: "PUT",
            body: JSON.stringify({ status }),
        }
    );
}