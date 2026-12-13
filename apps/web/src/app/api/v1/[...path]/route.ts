import { NextRequest, NextResponse } from "next/server";
import { getRustApiBaseUrl } from "@/lib/rust-api";
import { getServerBearerToken } from "@/lib/auth/server";

async function proxyToRust(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const search = req.nextUrl.search || "";
  const targetUrl = `${getRustApiBaseUrl()}/api/v1/${path.join("/")}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  headers.set("accept", "application/json");

  const incomingAuth = req.headers.get("authorization");
  if (incomingAuth) {
    headers.set("authorization", incomingAuth);
  } else {
    const serverToken = await getServerBearerToken();
    if (serverToken) {
      headers.set("authorization", `Bearer ${serverToken}`);
    }
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Rust API unavailable" },
      { status: 503 }
    );
  }
}

export const GET = proxyToRust;
export const POST = proxyToRust;
export const PUT = proxyToRust;
export const PATCH = proxyToRust;
export const DELETE = proxyToRust;
