import { API_URL, getHeaders, extractErrorMessage } from "./api";

const parse = async (res, fallback) => {
    if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        const error = new Error(extractErrorMessage(errorData, fallback));
        error.status = res.status;
        throw error;
    }
    return res.json();
};

// ─── Mentor self-service (authenticated) ───────────────────────────────────────

export const getMyMentorProfile = async () => {
    const res = await fetch(`${API_URL}/my-mentor-profile/`, { method: "GET", headers: getHeaders() });
    return parse(res, "Error loading your availability");
};

export const saveMyMentorProfile = async (data) => {
    const res = await fetch(`${API_URL}/my-mentor-profile/`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) });
    return parse(res, "Error saving your availability");
};

// 409 = the mentor already has students booked in that time: the error carries them in `conflicts`
// so the screen can ask what to do. Nothing was saved in that case.
export const addMyTimeOff = async (data) => {
    const res = await fetch(`${API_URL}/my-mentor-profile/time-off/`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) });
    if (res.status === 409) {
        const body = await res.json().catch(() => ({}));
        const error = new Error(body.detail || "You already have bookings in that time.");
        error.status = 409;
        error.conflicts = body.conflicts || [];
        throw error;
    }
    return parse(res, "Error saving your time off");
};

export const deleteMyTimeOff = async (id) => {
    const res = await fetch(`${API_URL}/my-mentor-profile/time-off/${id}/`, { method: "DELETE", headers: getHeaders() });
    if (!res.ok) return parse(res, "Error removing your time off");
};

export const getMyMentorships = async () => {
    const res = await fetch(`${API_URL}/my-mentorships/`, { method: "GET", headers: getHeaders() });
    return parse(res, "Error loading your mentorships");
};

export const cancelMyMentorship = async (id) => {
    const res = await fetch(`${API_URL}/my-mentorships/${id}/cancel/`, { method: "POST", headers: getHeaders() });
    return parse(res, "Error cancelling the mentorship");
};

// How a session really went: { outcome: "completed" | "mentor_no_show" | "student_no_show", actual_minutes? }.
// Mentors report their own sessions; managers can report any session.
export const reportMyMentorshipOutcome = async (id, body) => {
    const res = await fetch(`${API_URL}/my-mentorships/${id}/outcome/`, { method: "POST", headers: getHeaders(), body: JSON.stringify(body) });
    return parse(res, "Error saving the session outcome");
};

export const reportSessionOutcome = async (id, body) => {
    const res = await fetch(`${API_URL}/mentoring-sessions/${id}/outcome/`, { method: "POST", headers: getHeaders(), body: JSON.stringify(body) });
    return parse(res, "Error saving the session outcome");
};

// ─── Public booking flow (no CRM session; uses the emailed-code session token) ─

const publicUrl = (path) => `${API_URL}/public/mentorship/${path}`;
const publicHeaders = (token) => ({
    "Content-Type": "application/json",
    ...(token ? { "X-Mentorship-Token": token } : {}),
});

export const requestMentorshipCode = async (email) => {
    const res = await fetch(publicUrl("request-code/"), { method: "POST", headers: publicHeaders(), body: JSON.stringify({ email }) });
    return parse(res, "Could not request the code");
};

export const verifyMentorshipCode = async (email, code) => {
    const res = await fetch(publicUrl("verify-code/"), { method: "POST", headers: publicHeaders(), body: JSON.stringify({ email, code }) });
    return parse(res, "Invalid or expired code.");
};

export const getBookingMe = async (token) => {
    const res = await fetch(publicUrl("me/"), { headers: publicHeaders(token) });
    return parse(res, "Could not load your information");
};

export const getBookableMentors = async (token) => {
    const res = await fetch(publicUrl("mentors/"), { headers: publicHeaders(token) });
    return parse(res, "Could not load mentors");
};

export const getMentorSlots = async (token, mentorId, from, to) => {
    const res = await fetch(publicUrl(`mentors/${mentorId}/slots/?from=${from}&to=${to}`), { headers: publicHeaders(token) });
    return parse(res, "Could not load available times");
};

export const createBooking = async (token, mentor, start, reason) => {
    const res = await fetch(publicUrl("bookings/"), {
        method: "POST", headers: publicHeaders(token), body: JSON.stringify({ mentor, start, reason }),
    });
    return parse(res, "Could not book this time");
};

export const getCancelInfo = async (cancelToken) => {
    const res = await fetch(publicUrl(`cancel/${encodeURIComponent(cancelToken)}/`), { headers: publicHeaders() });
    return parse(res, "Meeting not found");
};

export const confirmCancel = async (cancelToken) => {
    const res = await fetch(publicUrl(`cancel/${encodeURIComponent(cancelToken)}/`), { method: "POST", headers: publicHeaders() });
    return parse(res, "Could not cancel the meeting");
};

// ─── Manager overview (superusers / anyone who can change cohorts) ─────────────

export const getMentorOverview = async () => {
    const res = await fetch(`${API_URL}/mentor-overview/`, { method: "GET", headers: getHeaders() });
    return parse(res, "Error loading the mentors' availability");
};

// ─── Monthly reports ───────────────────────────────────────────────────────────

// Managers: every session students booked in `month` ("YYYY-MM"), optionally one mentor / status.
export const getMentoringSessionsReport = async ({ month, mentor, status } = {}) => {
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    if (mentor) params.set("mentor", mentor);
    if (status) params.set("status", status);
    const res = await fetch(`${API_URL}/mentoring-sessions/?${params}`, { method: "GET", headers: getHeaders() });
    return parse(res, "Error loading the mentoring sessions");
};

// Mentors: their own availability and sessions in `month` ("YYYY-MM").
export const getMyMentoringReport = async (month) => {
    const params = month ? `?month=${encodeURIComponent(month)}` : "";
    const res = await fetch(`${API_URL}/my-mentoring-report/${params}`, { method: "GET", headers: getHeaders() });
    return parse(res, "Error loading your monthly report");
};
