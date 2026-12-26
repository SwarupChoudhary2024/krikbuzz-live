const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

export function getToken() {
  return localStorage.getItem("krikbuzz_token");
}
export function setSession(token, user) {
  localStorage.setItem("krikbuzz_token", token);
  localStorage.setItem("krikbuzz_user", JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem("krikbuzz_token");
  localStorage.removeItem("krikbuzz_user");
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem("krikbuzz_user") || "null"); }
  catch { return null; }
}
export function endSession() {
  clearSession();
  window.location.assign("/login");
}
export async function api(path, options = {}) {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    // an expired or revoked login; wrong passwords on /api/auth are not that
    if (response.status === 401 && token && !path.startsWith("/api/auth/")) endSession();
    const message = typeof data === "object" && data
      ? (data.message || data.error || `Request failed (${response.status})`)
      : (data || `Request failed (${response.status})`);
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}
export { API_BASE };
