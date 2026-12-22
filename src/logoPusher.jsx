// Робот у шапці: час від часу з зусиллям штовхає плитку логотипа до «Шукаю техніку», потім тягне назад.
// Кадри — готовий рендер (scripts/logo-pusher.py → public/ai/pusher.webp). Лише широкі екрани, без reduced-motion.
import React, { useEffect, useRef } from "react";
import "./logoPusher.css";
import M from "./logoPusher.json";

const SRC = "/ai/pusher.webp";
const FPS = 20;
const COLS = 12;
const SIZE = 1.35; // ріст: від лінії шапки трохи вище середини плитки
const START = {};
{ let i = 0; for (const [name, n] of M.clips) { START[name] = i; i += n; } }
const LEN = Object.fromEntries(M.clips);

export function LogoPusher() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const header = el?.parentElement;
    const plate = header?.querySelector(".tm-wordmark");
    if (!plate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    let raf = 0, alive = true, timer = 0;
    let dx = 0, jitter = 0, queue = [], step = null, t = 0, acc = 0, last = 0;

    const geo = () => {
      const h = header.getBoundingClientRect(), p = plate.getBoundingClientRect();
      const roles = header.querySelector(".steel-roles")?.getBoundingClientRect();
      const left = p.left - dx - jitter;
      const floor = h.bottom - 1;
      const height = floor - (p.top + p.height / 2);
      const s = SIZE * height / (M.floor - M.top);
      const gap = roles && roles.top < p.bottom ? roles.left - (left + p.width) : 0;
      return { h, left, floor, s, gap };
    };
    const ok = (g) => window.innerWidth >= 1000 && g.gap >= 120 && g.left - g.h.left >= M.contact[0] * g.s * 0.9;

    const idle = (sec) => ({ clip: "idle", loop: Math.round(sec * FPS) });
    const plan = () => {
      const g = geo();
      if (!ok(g)) { el.removeAttribute("data-on"); dx = 0; jitter = 0; plate.style.transform = ""; return [idle(3)]; }
      el.setAttribute("data-on", "");
      const target = Math.max(0, g.gap - 18);
      const perCycle = M.v * M.ppx * g.s * LEN.walk;
      const n = Math.max(1, Math.round(target / perCycle));
      const d = target / (n * LEN.walk);
      return [
        { clip: "toPush" }, { clip: "strain", loop: LEN.strain * 2, shake: 1 },
        { clip: "walk", loop: LEN.walk * n, move: d }, { clip: "fromPush" }, idle(6),
        { clip: "toPull" }, { clip: "pullStrain", loop: LEN.pullStrain * 2, shake: 1 },
        { clip: "pullWalk", loop: LEN.walk * n, move: -d, home: true }, { clip: "fromPull" }, idle(18),
      ];
    };

    const draw = () => {
      const g = geo();
      if (!el.hasAttribute("data-on")) return;
      const name = step?.clip || "idle";
      const f = START[name] + (t % LEN[name]);
      const fw = M.fw * g.s, fh = M.fh * g.s;
      plate.style.transform = dx || jitter ? `translateX(${(dx + jitter).toFixed(2)}px)` : "";
      el.style.width = `${fw}px`; el.style.height = `${fh}px`;
      el.style.backgroundSize = `${COLS * fw}px auto`;
      el.style.backgroundPosition = `${-(f % COLS) * fw}px ${-Math.floor(f / COLS) * fh}px`;
      el.style.transform = `translate(${(g.left + dx + jitter - g.h.left - M.contact[0] * g.s).toFixed(2)}px, ${(g.floor - g.h.top - M.floor * g.s).toFixed(2)}px)`;
    };

    const tick = (now) => {
      if (!alive) return;
      acc += Math.min(200, now - (last || now)); last = now;
      while (acc >= 1000 / FPS) {
        acc -= 1000 / FPS;
        if (!step) { if (!queue.length) queue = plan(); step = queue.shift(); t = 0; }
        if (step.move) dx += step.move;
        jitter = step.shake ? Math.sin(t * 1.9) * 0.9 + Math.sin(t * 0.7) * 0.5 : 0;
        t++;
        if (t >= (step.loop || LEN[step.clip])) { if (step.home) dx = 0; step = null; }
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    const reset = () => { queue = []; step = null; dx = 0; jitter = 0; plate.style.transform = ""; };
    window.addEventListener("resize", reset);

    const begin = () => {
      timer = setTimeout(() => {
        const img = new Image();
        img.onload = () => {
          if (!alive) return;
          el.style.backgroundImage = `url(${SRC})`;
          queue = [idle(2)];
          if (ok(geo())) el.setAttribute("data-on", "");
          raf = requestAnimationFrame(tick);
        };
        img.src = SRC;
      }, 2500);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      alive = false; clearTimeout(timer); cancelAnimationFrame(raf);
      window.removeEventListener("load", begin); window.removeEventListener("resize", reset);
      plate.style.transform = "";
    };
  }, []);
  return <span ref={ref} className="logo-pusher" aria-hidden="true" />;
}
