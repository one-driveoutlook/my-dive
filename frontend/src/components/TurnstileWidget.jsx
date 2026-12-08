import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function TurnstileWidget() {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;

    let widgetId;
    let cancelled = false;

    const renderCaptcha = () => {
      if (cancelled || !window.turnstile || !containerRef.current) return;

      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: "light",
      });
    };

    if (window.turnstile) {
      renderCaptcha();
    } else {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = renderCaptcha;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (widgetId !== undefined && window.turnstile) {
        window.turnstile.remove(widgetId);
      }
    };
  }, []);

  if (!SITE_KEY) return <p>CAPTCHA site key is missing.</p>;

  return <div ref={containerRef} />;
}
