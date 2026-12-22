// 3D-робот помічника (моргає, махає рукою): готовий рендер (public/ai). Спершу легкий кадр, анімація — коли сторінка вже завантажилась.
import React, { useEffect, useState } from "react";
import "./aiOrb.css";

export function AiOrb() {
  const [src, setSrc] = useState("/ai/robot.webp");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    let timer, alive = true;
    const load = () => {
      timer = setTimeout(() => {
        const img = new Image();
        img.onload = () => { if (alive) setSrc(img.src); };
        img.src = "/ai/robot-live.webp";
      }, 1200);
    };
    if (document.readyState === "complete") load();
    else window.addEventListener("load", load, { once: true });
    return () => { alive = false; clearTimeout(timer); window.removeEventListener("load", load); };
  }, []);
  return <img className="ai-orb" data-ready={ready || undefined} src={src} alt="" width="72" height="72" draggable="false"
    onLoad={() => setReady(true)} onError={() => setReady(false)} />;
}
