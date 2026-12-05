import { checkBotId } from "botid/server";
import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "__Host-botid-verification";
const ISSUER = "my-drive";
const AUDIENCE = "my-drive-api";

function getCookie(request, name) {
  const cookies = request.headers.get("cookie") || "";

  for (const item of cookies.split(";")) {
    const [key, ...value] = item.trim().split("=");

    if (key === name) {
      return value.join("=");
    }
  }

  return null;
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;
  const secret = process.env.BOTID_COOKIE_SECRET;

  if (!origin || origin !== requestOrigin) {
    return Response.json({ error: "Invalid request origin" }, { status: 403 });
  }

  if (!secret || secret.length < 32) {
    return Response.json(
      { error: "Verification is not configured" },
      { status: 500 }
    );
  }

  const key = new TextEncoder().encode(secret);
  const existingToken = getCookie(request, COOKIE_NAME);

  if (existingToken) {
    try {
      await jwtVerify(existingToken, key, {
        algorithms: ["HS256"],
        issuer: ISSUER,
        audience: AUDIENCE,
        maxTokenAge: "5m"
      });

      return Response.json(
        { verified: true, cached: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch {
      // Invalid or expired cookie: perform a fresh BotID check.
    }
  }

  try {
    const result = await checkBotId();

    if (result.isBot) {
      return Response.json(
        { error: "Automated traffic blocked" },
        { status: 403 }
      );
    }

    const token = await new SignJWT({ purpose: "botid-verification" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);

    return new Response(
      JSON.stringify({ verified: true, cached: false }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": `${COOKIE_NAME}=${token}; Path=/; Max-Age=300; HttpOnly; Secure; SameSite=Strict`
        }
      }
    );
  } catch (error) {
    console.error("BotID verification failed:", error);

    return Response.json(
      { error: "Verification failed" },
      { status: 500 }
    );
  }
}
