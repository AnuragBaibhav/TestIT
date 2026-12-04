import { ENDPOINTS } from "@/constants/routes";
import { clearAccessToken, getAccessToken, setAccessToken } from "./auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function getCsrfToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith("csrf_token="))
      ?.split("=")[1] || ""
  );
}

async function request(endpoint, options = {}, retry = true) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || 15000);
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  if (getAccessToken())
    headers.set("Authorization", `Bearer ${getAccessToken()}`);
  const csrf = getCsrfToken();
  if (
    csrf &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(
      (options.method || "GET").toUpperCase(),
    )
  )
    headers.set("X-CSRF-Token", csrf);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: "include",
      signal: controller.signal,
    });
    if (
      response.status === 401 &&
      retry &&
      endpoint !== ENDPOINTS.AUTH.REFRESH &&
      endpoint !== ENDPOINTS.AUTH.LOGIN
    ) {
      const refresh = await fetch(`${API_BASE_URL}${ENDPOINTS.AUTH.REFRESH}`, {
        method: "POST",
        credentials: "include",
      });
      if (refresh.ok) {
        const data = await refresh.json();
        if (data.accessToken) setAccessToken(data.accessToken);
        return request(endpoint, options, false);
      }
      if (refresh.status === 401 || refresh.status === 403) {
        clearAccessToken();
      }
    }
    if (options.responseType === "blob") {
      if (!response.ok)
        throw new ApiError("Failed to download file", response.status);
      return response.blob();
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new ApiError(
        data.message || "Request failed",
        response.status,
        data,
      );
    return data;
  } catch (error) {
    if (error.name === "AbortError")
      throw new ApiError("Request timed out. Check your connection.", 408);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: (endpoint, options) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options) =>
    request(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body || {}),
    }),
  put: (endpoint, body, options) =>
    request(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body || {}),
    }),
  delete: (endpoint, options) =>
    request(endpoint, { ...options, method: "DELETE" }),
};
