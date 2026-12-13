import { getServerBearerToken } from "@/lib/auth/server";

export function getRustApiBaseUrl(): string {
  const raw =
    process.env.RUST_API_URL ||
    process.env.NEXT_PUBLIC_RUST_API_URL ||
    "http://127.0.0.1:8080";
  return raw.replace(/\/$/, "");
}

export async function rustApiFetch<T = any>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    auth?: boolean;
    cache?: RequestCache;
  } = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  const url = `${getRustApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.auth) {
    const token = await getServerBearerToken();
    if (!token) {
      return { data: null, error: "Unauthorized", status: 401 };
    }
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: options.cache ?? "no-store",
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      return {
        data: null,
        error: parsed?.error || `API request failed (${res.status})`,
        status: res.status,
      };
    }

    return { data: parsed as T, error: null, status: res.status };
  } catch (err: any) {
    return {
      data: null,
      error: err?.message || "Gagal menghubungi backend Rust API",
      status: 503,
    };
  }
}
