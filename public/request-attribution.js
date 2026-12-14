(() => {
  const attribution = new URLSearchParams(window.location.search);
  const keys = [
    "gclid", "gbraid", "wbraid",
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  ];

  for (const link of document.querySelectorAll('a[href^="/?request=1"]')) {
    const destination = new URL(link.href);
    if (destination.origin !== window.location.origin || destination.searchParams.get("request") !== "1") continue;
    for (const key of keys) {
      const value = attribution.get(key);
      if (value) destination.searchParams.set(key, value);
    }
    link.href = destination.href;
  }
})();
