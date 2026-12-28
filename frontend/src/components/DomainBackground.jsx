import { useEffect, useState } from "react";

export default function DomainBackground({ email }) {
  const [domain, setDomain] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const value = String(email || "").trim().toLowerCase();
      const match = value.match(/^[^@\s]+@([a-z0-9.-]+\.[a-z]{2,})$/i);
      const nextDomain = match ? match[1].replace(/\.$/, "") : "";

      setDomain(nextDomain);
      setImageFailed(false);
    }, 800);

    return () => window.clearTimeout(timer);
  }, [email]);

  const screenshotUrl = domain
    ? `https://image.thum.io/get/width/1600/crop/900/noanimate/https://${domain}`
    : "";

  return (
    <div className="domain-background" aria-hidden="true">
      {screenshotUrl && !imageFailed && (
        <img
          className="domain-background-image"
          src={screenshotUrl}
          alt=""
          loading="eager"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      )}
      <div className="domain-background-overlay" />
      <div className="domain-background-glow" />
    </div>
  );
}
