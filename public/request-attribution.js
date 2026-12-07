(() => {
  const keys = [
    "gclid", "gbraid", "wbraid",
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  ];
  const store = "tm_attribution";
  const current = new URLSearchParams(window.location.search);
  let saved = {};
  if (keys.some((key) => current.get(key))) {
    for (const key of keys) if (current.get(key)) saved[key] = current.get(key).slice(0, 200);
    try { sessionStorage.setItem(store, JSON.stringify(saved)); } catch {}
  } else {
    // Відвідувач перейшов між сторінками: беремо мітки з цієї ж вкладки.
    try { saved = JSON.parse(sessionStorage.getItem(store)) || {}; } catch {}
  }

  for (const link of document.querySelectorAll('a[href^="/?request=1&quote=1"]')) {
    const destination = new URL(link.href);
    for (const key of keys) {
      if (saved[key]) destination.searchParams.set(key, saved[key]);
    }
    link.href = destination.href;
  }
})();
