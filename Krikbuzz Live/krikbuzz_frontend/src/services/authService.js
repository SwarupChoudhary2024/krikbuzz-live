import { api } from "./api";

export function signup(payload) {
  return api("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) });
}

export function login(payload) {
  return api("/api/auth/login", { method: "POST", body: JSON.stringify(payload) });
}

export const forgotPassword = email => api("/api/auth/forgot", { method: "POST", body: JSON.stringify({ email }) });
export const resetPassword = payload => api("/api/auth/reset", { method: "POST", body: JSON.stringify(payload) });
