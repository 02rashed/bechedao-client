import { authClient } from "./auth-client";

const API_BASE = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5000").replace(/\/$/, "");

// In-memory JWT cache only (15m tokens from the Better Auth JWT plugin).
// IMPORTANT: the cache is bound to the current session. It is cleared on
// every Better Auth session change (sign-in / sign-out / account switch),
// otherwise switching accounts in the same tab would keep sending the
// previous user's token and resolve to the wrong account/role.
let cached = null; // { token, exp, sub }

export function clearTokenCache() {
  cached = null;
}

function decodePayload(token) {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch { return {}; }
}

// Clear the cached JWT whenever Better Auth notifies a session change.
try {
  authClient.$sessionSignal?.subscribe(() => { cached = null; });
} catch { /* older/newer client without the signal: explicit clears below cover it */ }

async function fetchToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - now > 30) {
    // Defence in depth: only reuse the cached token if it still belongs to
    // the signed-in session user.
    try {
      const s = await authClient.getSession();
      const currentUserId = s?.data?.user?.id;
      if (!currentUserId || currentUserId === cached.sub) return cached.token;
      cached = null; // account switched — fall through and fetch a fresh token
    } catch {
      return cached.token;
    }
  }
  // authClient.token() if the installed client exposes it; otherwise the
  // JWT plugin's GET /token endpoint (session cookie required).
  let token = null;
  if (typeof authClient.token === "function") {
    const res = await authClient.token();
    token = res?.data?.token || null;
  }
  if (!token) {
    const base = authClient.options?.baseURL || (typeof window !== "undefined" ? window.location.origin : "");
    const res = await fetch(`${base.replace(/\/$/, "")}/api/auth/token`, { credentials: "include" });
    if (!res.ok) throw new Error("Could not obtain an access token. Please sign in again.");
    const json = await res.json().catch(() => ({}));
    token = json.token;
  }
  if (!token) throw new Error("Could not obtain an access token. Please sign in again.");
  const payload = decodePayload(token);
  cached = { token, exp: payload.exp || now + 600, sub: payload.sub || null };
  return token;
}

export async function api(path, { method = "GET", body, auth = true, formData } = {}) {
  const headers = {};
  if (auth) headers.Authorization = `Bearer ${await fetchToken()}`;
  let payload;
  if (formData) payload = formData;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: payload, credentials: "omit" });
  } catch {
    throw new Error("Could not reach the Bechedaw server. Check your connection and try again.");
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) cached = null;
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json;
}

export const apiGet = (path, opts) => api(path, opts);
export const apiPost = (path, body, opts) => api(path, { method: "POST", body, ...opts });
export const apiPatch = (path, body, opts) => api(path, { method: "PATCH", body, ...opts });
export const apiDelete = (path, opts) => api(path, { method: "DELETE", ...opts });

export function uploadImage(file) {
  const fd = new FormData();
  fd.append("file", file);
  return api("/api/uploads/image", { method: "POST", formData: fd }).then((j) => j.data.url);
}
export function uploadDocument(file) {
  const fd = new FormData();
  fd.append("file", file);
  return api("/api/uploads/document", { method: "POST", formData: fd }).then((j) => j.data.documentId);
}

export { API_BASE };
