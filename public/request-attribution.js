// Google Tag Manager: GA4. Google Ads remains configured by the existing gtag.
(() => {
  if (!['www.tehmaydan.com', 'tehmaydan.com'].includes(location.hostname)) return;
  const id = 'GTM-WN5Q8ZTW';
  if (document.getElementById(id)) return;
  const layer = window.dataLayer = window.dataLayer || [];
  layer.push({'gtm.start': Date.now(), event: 'gtm.js'});
  const tag = document.createElement('script');
  tag.id = id;
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.appendChild(tag);
})();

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
