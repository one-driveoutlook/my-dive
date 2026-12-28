(() => {
  const fallback = "/favicon.svg";

  function updateDomainBranding() {
    const params = new URLSearchParams(window.location.search);
    const email = (params.get("email") || "").trim().toLowerCase();
    const parts = email.split("@");
    const domain = parts.length === 2 ? parts[1] : "";

    const validDomain =
      /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(domain);

    let icon = document.querySelector('link[rel="icon"]');

    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }

    if (validDomain) {
      icon.type = "image/png";
      icon.href =
        "https://www.google.com/s2/favicons?domain=" +
        encodeURIComponent(domain) +
        "&sz=128";

      document.title = "My Drive · " + domain;
    } else {
      icon.type = "image/svg+xml";
      icon.href = fallback;
      document.title = "My Drive";
    }
  }

  updateDomainBranding();

  window.addEventListener("popstate", updateDomainBranding);
})();
