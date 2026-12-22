import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { AuthResponse, AuthUser, OnboardingPayload } from "../types/auth";
import { tokenStorage } from "./storage";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = await tokenStorage.getRefreshToken();
  if (!refresh) return null;

  try {
    const response = await axios.post<{ access: string; refresh?: string }>(
      `${API_BASE_URL}/auth/refresh/`,
      { refresh }
    );
    const nextAccess = response.data.access;
    const nextRefresh = response.data.refresh || refresh;
    await tokenStorage.saveTokens(nextAccess, nextRefresh);
    return nextAccess;
  } catch {
    await tokenStorage.clearTokens();
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/register") &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newAccess = await refreshPromise;
      if (newAccess && originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  async healthCheck(): Promise<{ status: string; service: string }> {
    const res = await apiClient.get("/health/");
    return res.data;
  },
  async register(payload: {
    email: string;
    full_name: string;
    password: string;
  }): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>("/auth/register/", payload);
    return res.data;
  },
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>("/auth/login/", payload);
    return res.data;
  },
  async logout(refresh: string): Promise<void> {
    await apiClient.post("/auth/logout/", { refresh });
  },
  async getMe(): Promise<AuthUser> {
    const res = await apiClient.get<AuthUser>("/auth/me/");
    return res.data;
  },
  async submitOnboarding(payload: OnboardingPayload): Promise<AuthUser> {
    const res = await apiClient.post<AuthUser>("/auth/onboarding/", payload);
    return res.data;
  },
  async requestPasswordReset(email: string): Promise<{ detail: string }> {
    const res = await apiClient.post<{ detail: string }>("/auth/password-reset/", { email });
    return res.data;
  },
};

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Record<string, unknown> | undefined;
    if (data) {
      if (typeof data.detail === "string") return data.detail;
      if (Array.isArray(data.non_field_errors) && typeof data.non_field_errors[0] === "string") {
        return data.non_field_errors[0];
      }
      const firstKey = Object.keys(data)[0];
      const firstVal = data[firstKey];
      if (Array.isArray(firstVal) && typeof firstVal[0] === "string") {
        return `${firstKey}: ${firstVal[0]}`;
      }
      if (typeof firstVal === "string") return firstVal;
    }
    if (error.message === "Network Error") {
      return `Cannot reach backend at ${API_BASE_URL}. Check server & network.`;
    }
    return error.message;
  }
  return "An unexpected error occurred.";
}
