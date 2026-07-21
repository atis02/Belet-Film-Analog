import Constants from "expo-constants";
import { Platform } from "react-native";

const API_PORT = 3001;

/** Backend LAN hosts (same Wi‑Fi as Expo Go) */
const LAN_HOSTS = ["192.168.100.86", "10.0.87.1"] as const;

function getDevServerHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (!hostUri) {
    return null;
  }

  return hostUri.split(":")[0] ?? null;
}

function resolveApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  const devServerHost = getDevServerHost();

  if (
    devServerHost &&
    devServerHost !== "localhost" &&
    devServerHost !== "127.0.0.1"
  ) {
    return `http://${devServerHost}:${API_PORT}`;
  }

  if (Platform.OS === "android") {
    return `http://10.0.2.2:${API_PORT}`;
  }

  return `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export interface User {
  id: string;
  email: string;
  role?: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

export interface Movie {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  duration?: number;
  releaseYear?: number;
  category?: {
    id: string;
    name: string;
  };
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Cannot reach backend at ${API_BASE_URL}. Available: ${LAN_HOSTS.map((h) => `http://${h}:${API_PORT}`).join(", ")}`,
      0,
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || data.error || `Request failed (${response.status})`,
      response.status,
    );
  }

  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getMovies: (token?: string | null) =>
    request<Movie[]>("/movies", { method: "GET" }, token),

  getMovie: (id: string, token?: string | null) =>
    request<Movie>(`/movies/${id}`, { method: "GET" }, token),
};
