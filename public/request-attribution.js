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

// Offer a direct route to the dispatcher alongside the existing landing page CTA.
(() => {
  const heading = document.querySelector("main h1");
  if (!heading || !Array.from(document.links).some(link => link.origin === location.origin && link.pathname === "/" && new URLSearchParams(link.search).get("request") === "1")) return;
  const url = new URL("/", location.origin);
  url.searchParams.set("assistant", location.pathname.startsWith("/budmaterialy/") ? "materials" : "work");
  for (const [key,value] of new URLSearchParams(location.search)) {
    if (/^(gclid|gbraid|wbraid|utm_source|utm_medium|utm_campaign|utm_content|utm_term|utm_id)$/.test(key)) url.searchParams.set(key,value);
  }
  const link = document.createElement("a");
  link.href = url.href;
  link.className = "btn o";
  link.style.cssText = "white-space:normal;max-width:100%;margin:0 0 12px;box-sizing:border-box";
  link.textContent = url.searchParams.get("assistant") === "materials" ? "Підібрати матеріали з AI" : "Підібрати техніку з AI";
  heading.after(link);
})();
