import { useEffect, useRef, useState } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let turnstileScriptPromise;

function loadTurnstileScript() {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }

  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise((resolve, reject) => {
    let script = document.querySelector(
      'script[src*="challenges.cloudflare.com/turnstile/v0/api.js"]'
    );

    let settled = false;

    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);

      if (error) {
        turnstileScriptPromise = null;
        reject(error);
      } else if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        turnstileScriptPromise = null;
        reject(new Error("Cloudflare Turnstile did not initialize."));
      }
    };

    const timeout = setTimeout(() => {
      finish(new Error("Cloudflare Turnstile script timed out."));
    }, 15000);

    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.dataset.turnstileManaged = "true";
    }

    script.addEventListener("load", () => finish(), { once: true });
    script.addEventListener(
      "error",
      () => finish(new Error("Unable to load Cloudflare Turnstile.")),
      { once: true }
    );

    if (window.turnstile) {
      finish();
    } else if (!script.isConnected) {
      document.head.appendChild(script);
    }
  });

  return turnstileScriptPromise;
}

export default function TurnstileWidget({ onToken }) {
  const containerRef = useRef(null);
  const onTokenRef = useRef(onToken);
  const widgetIdRef = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let cancelled = false;

    if (!SITE_KEY) {
      setError("Cloudflare Turnstile site key is missing.");
      onTokenRef.current("");
      return undefined;
    }

    setError("");

    loadTurnstileScript()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;

        containerRef.current.innerHTML = "";

        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          size: "flexible",
          theme: "light",
          callback: (token) => {
            if (!cancelled) {
              setError("");
              onTokenRef.current(token);
            }
          },
          "expired-callback": () => {
            if (!cancelled) onTokenRef.current("");
          },
          "error-callback": (errorCode) => {
            console.error("Cloudflare Turnstile error code:", errorCode);
            if (!cancelled) {
              onTokenRef.current("");
              setError(
                `Cloudflare verification failed (code: ${errorCode || "unknown"}). Please refresh and try again.`
              );
            }
            return false;
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          onTokenRef.current("");
          setError(
            err.message ||
              "Cloudflare verification is unavailable. Please refresh and try again."
          );
        }
      });

    return () => {
      cancelled = true;

      if (
        widgetIdRef.current !== null &&
        window.turnstile &&
        typeof window.turnstile.remove === "function"
      ) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div ref={containerRef} style={{ width: "100%", maxWidth: "340px", display: "flex", justifyContent: "center" }} />
      {error && (
        <p role="alert" style={{ color: "#d93025", fontSize: 12 }}>
          {error}
        </p>
      )}
    </div>
  );
}
