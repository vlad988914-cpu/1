// VisualViewport differs from the layout viewport when a keyboard is open.
// Missing/invalid readings should leave the CSS viewport fallback in place.
export function chatViewportProperties(viewport) {
  if (!Number.isFinite(viewport?.height) || viewport.height <= 0) return {};
  const y = Number.isFinite(viewport.offsetTop) ? Math.max(0, Math.round(viewport.offsetTop)) : 0;
  return {
    "--chat-visible-top": y + "px",
    "--chat-visible-height": Math.floor(viewport.height) + "px",
  };
}

export function watchChatViewport(viewport, apply, frames) {
  if (!viewport) return () => {};
  let queued = null;
  const update = () => {
    queued = null;
    apply(chatViewportProperties(viewport));
  };
  const schedule = () => {
    if (queued === null) queued = frames.request(update);
  };
  update();
  viewport.addEventListener("resize", schedule);
  viewport.addEventListener("scroll", schedule);
  return () => {
    viewport.removeEventListener("resize", schedule);
    viewport.removeEventListener("scroll", schedule);
    if (queued !== null) frames.cancel(queued);
  };
}
