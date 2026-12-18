import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  "set-cookie",
]);

function isAbsoluteHttpUrl(value: string | undefined): value is string {
  return Boolean(value && /^https?:\/\//i.test(value.trim()));
}

function resolveKernelBaseUrl(requestUrl: string): string {
  const candidates = [process.env.KERNEL_API_URL, process.env.NEXT_PUBLIC_API_URL];
  const reqOrigin = new URL(requestUrl).origin;

  for (const raw of candidates) {
    if (!isAbsoluteHttpUrl(raw)) continue;
    const normalized = raw.trim().replace(/\/+$/, "");
    if (normalized !== reqOrigin) {
      return normalized;
    }
  }

  return process.env.NODE_ENV === "production"
    ? "https://api.tharo.tech"
    : "http://localhost:5000";
}

function getSetCookieHeaders(headers: Headers): string[] {
  const headersWithGetSetCookie = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headersWithGetSetCookie.getSetCookie === "function") {
    return headersWithGetSetCookie.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
): Promise<NextResponse> {
  const { path = [] } = await context.params;
  if (!path.length) {
    return NextResponse.json({ error: "Missing API path." }, { status: 400 });
  }

  const baseUrl = resolveKernelBaseUrl(req.url);
  const incomingUrl = new URL(req.url);
  const cleanSegments = path.map((seg) => encodeURIComponent(seg)).join("/");
  const targetUrl = `${baseUrl}/api/${cleanSegments}${incomingUrl.search}`;

  const forwardHeaders = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });
  if (!forwardHeaders.has("x-forwarded-host")) {
    forwardHeaders.set("x-forwarded-host", incomingUrl.host);
  }

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });

    const setCookies = getSetCookieHeaders(upstream.headers);
    for (const cookieHeader of setCookies) {
      responseHeaders.append("set-cookie", cookieHeader);
    }

    const payload = await upstream.arrayBuffer();
    return new NextResponse(payload, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Tharo core backend is currently unreachable. Verify KERNEL_API_URL or DNS configuration.",
        code: "CORE_API_UNREACHABLE",
      },
      { status: 503 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function OPTIONS(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  return handleProxy(req, context);
}
