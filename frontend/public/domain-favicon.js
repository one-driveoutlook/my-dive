(() => {
  const fallbackIcon = "/favicon.svg";
  const storageKey = "mydrive_brand_email";

  function getEmail() {
    const params = new URLSearchParams(location.search);
    const email = (params.get("email") || "").trim().toLowerCase();

    if (email) {
      try { sessionStorage.setItem(storageKey, email); } catch (_) {}
      return email;
    }

    try { return sessionStorage.getItem(storageKey) || ""; }
    catch (_) { return ""; }
  }

  function getBrand(domain) {
    const labels = domain.toLowerCase().split(".");
    const commonTwoPartSuffixes = [
      "co.nz", "com.au", "co.uk", "com.br", "co.za",
      "com.sg", "com.my", "co.in", "com.mx", "com.tr"
    ];

    const lastTwo = labels.slice(-2).join(".");
    const lastThree = labels.slice(-3).join(".");
    let brand;

    if (commonTwoPartSuffixes.includes(lastTwo) && labels.length >= 3) {
      brand = labels[labels.length - 3];
    } else if (labels.length >= 2) {
      brand = labels[labels.length - 2];
    } else {
      brand = labels[0];
    }

    brand = brand.replace(/[^a-z0-9-]/g, "").replace(/-/g, " ");
    brand = brand.replace(/\b\w/g, c => c.toUpperCase());

    // A .co domain identifies the company style in names such as Xtra Co.
    if (labels.length >= 3 && labels[labels.length - 2] === "co") {
      return brand + " Co";
    }

    return brand;
  }

  function setIcon(url, type) {
    let link = document.querySelector('link[rel~="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.type = type || "";
    link.href = url;
  }

  async function updateBranding() {
    const email = getEmail();
    const match = email.match(/^[^@\s]+@([a-z0-9.-]+\.[a-z]{2,})$/i);

    if (!match) {
      document.title = "My Drive";
      setIcon(fallbackIcon, "image/svg+xml");
      return;
    }

    const domain = match[1].toLowerCase();
    const company = getBrand(domain);

    document.title = company;
    setIcon(
      "https://www.google.com/s2/favicons?domain=" +
      encodeURIComponent(domain) + "&sz=128",
      "image/png"
    );

    // Use the website's published page title when available.
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const response = await fetch(
        "https://r.jina.ai/https://" + domain,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (response.ok) {
        const page = await response.text();
        const titleMatch = page.match(/^Title:\s*(.+)$/mi);
        if (titleMatch && titleMatch[1].trim()) {
          let siteName = titleMatch[1].trim()
            .replace(/\s*[|–—-]\s*.*$/, "")
            .replace(/\s+/g, " ");
          if (siteName.length > 0 && siteName.length <= 60) {
            document.title = siteName;
          }
        }
      }
    } catch (_) {
      // Keep the domain-derived company name if lookup is unavailable.
    }
  }

  updateBranding();
  window.addEventListener("popstate", updateBranding);

  // Also handle client-side URL changes made with pushState/replaceState.
  for (const method of ["pushState", "replaceState"]) {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      updateBranding();
      return result;
    };
  }
})();
