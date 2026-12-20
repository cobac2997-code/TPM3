/**
 * Klien REST API TerraPulse (fetch + async/await).
 * Mendukung JWT Bearer token serta upload multipart/form-data.
 */

const API_BASE =
  window.TERRAPULSE_API_BASE ||
  (window.location.port === "3000" ? "/api" : "http://localhost:3000/api");

const TOKEN_STORAGE_KEY = "terrapulse_jwt_token";

export const getAuthToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

export class ApiRequestError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.errors = errors;
  }
}

const request = async (path, { method = "GET", body, auth = true } = {}) => {
  const headers = {};
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiRequestError(
      "Tidak dapat terhubung ke server. Pastikan backend (npm start) dan MySQL sedang berjalan."
    );
  }

  if (response.status === 204) return null;

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Respons bukan JSON; ditangani di bawah.
  }

  if (!response.ok) {
    throw new ApiRequestError(
      payload?.message || `Server mengembalikan status ${response.status}.`,
      response.status,
      payload?.errors || null
    );
  }

  return payload?.data ?? null;
};

export const loginUser = (credentials) =>
  request("/auth/login", { method: "POST", body: credentials, auth: false });

export const registerUser = (data) =>
  request("/auth/register", { method: "POST", body: data, auth: false });

export const fetchCurrentUser = () => request("/auth/me");

export const fetchBiomes = () => request("/biomes", { auth: false });
export const fetchSpecimens = () => request("/specimens");
export const createSpecimen = (data) => request("/specimens", { method: "POST", body: data });
export const updateSpecimen = (id, data) =>
  request(`/specimens/${id}`, { method: "PUT", body: data });
export const deleteSpecimen = (id) => request(`/specimens/${id}`, { method: "DELETE" });
