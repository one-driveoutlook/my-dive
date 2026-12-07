
import { checkBotId } from "botid/server";

const METHODS_TO_PROTECT = new Set([
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

async function proxy(request) {
  const backendUrl = process.env.BACKEND_URL;
  const proxySecret = process.env.BACKEND_PROXY_SECRET;

  if (!backendUrl || !proxySecret) {
    return Response.json(
      { error: "Backend proxy is not configured." },
      { status: 500 }
    );
  }

  // Verify browser traffic before forwarding sensitive requests.
  if (METHODS_TO_PROTECT.has(request.method.toUpperCase())) {
    try {
      const { isBot } = await checkBotId();

      if (isBot) {
        return Response.json(
          { error: "Automated traffic blocked." },
          { status: 403 }
        );
      }
    } catch (error) {
      console.error("BotID verification failed:", error);

      return Response.json(
        { error: "Bot verification unavailable." },
        { status: 500 }
      );
    }
  }

  const incomingUrl = new URL(request.url);
  const apiPath = incomingUrl.pathname.replace(/^\/api/, "");
  const targetUrl = new URL(
    `/api${apiPath}${incomingUrl.search}`,
    backendUrl
  );

  const headers = new Headers(request.headers);

  // This secret is only added server-side. Never expose it in the browser.
  headers.set("x-my-drive-proxy-secret", proxySecret);

  headers.delete("host");
  headers.delete("content-length");
  headers.delete("connection");
  headers.delete("transfer-encoding");

  const hasBody = !["GET", "HEAD"].includes(
    request.method.toUpperCase()
  );

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
      ...(hasBody ? { duplex: "half" } : {}),
    });

    const responseHeaders = new Headers(upstream.headers);

    // The fetch response body may have been decompressed.
    responseHeaders.delete("content-length");
    responseHeaders.delete("content-encoding");

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Backend proxy error:", error);

    return Response.json(
      { error: "Could not connect to the backend." },
      { status: 502 }
    );
  }
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
